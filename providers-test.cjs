'use strict';
// node --test providers-test.cjs. No API key, DNS or remote services needed.
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const http = require('node:http');
const { normalizeBase, generate, probe } = require('./providers.cjs');

const encoded = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZsAAAAASUVORK5CYII=';
const png = 'data:image/png;base64,' + encoded;
const profile = { protocol:'openai-json', apiKey:'LOCAL_FIXTURE_ONLY', model:'gpt-image-2.6-sunburst',
  baseUrl:'https://image.example/v1', size:'1152x2048', quality:'high' };
const job = { task:'model', prompt:'衣服测试', images:[png,png,png] };
const scene = { task:'background', prompt:'湖畔', images:[] };
const success = () => Response.json({ data:[{ b64_json: encoded }] });
const safe = err => err.safe && typeof err.status === 'number' && !err.message.includes(profile.apiKey);

test('normalize roots and complete operation paths, allow explicit loopback only', () => {
  for (const path of ['', '/', '/v1/', '/v1/images/edits', '/v1/images/generations/', '/v1/models'])
    assert.equal(normalizeBase(' https://image.example' + path + ' ', profile.protocol), profile.baseUrl);
  assert.equal(normalizeBase('https://image.example/compatible/v2/'), 'https://image.example/compatible/v2');
  assert.equal(normalizeBase('https://image.example/v1beta/models/photo:generateContent','gemini'),
    'https://image.example/v1beta');
  for (const host of ['127.0.0.1','[::1]','localhost'])
    assert.equal(normalizeBase('http://' + host + ':8123'), 'http://' + host + ':8123/v1');
  for (const addr of ['http://image.example', 'http://127.1', 'http://2130706433', 'https://secret@api.example/v1',
    'file:///local', 'https://api.example/v1?token=key', 'https://api.example#part', 'https://api.example/@x%2f',
    'https://foo.local', 'https://x.localhost', 'https://10.1.1.1', 'https://192.168.2.3', 'https://169.254.169.254',
    'https://[::ffff:127.0.0.1]', 'https://[fe80::1]', 'https://[fc00::1]', 'https://[2002:7f00:1::1]'])
    assert.throws(() => normalizeBase(addr), safe);
});

test('probe issues a single GET, verifies the model, no image request or credential output', async () => {
  let n = 0;
  const result = await probe(profile, { request: async (url, init) => {
    assert.equal(url, profile.baseUrl + '/models');
    assert.equal(init.method, 'GET');
    assert.equal(init.body, undefined);
    assert.equal(init.headers.Authorization, 'Bearer ' + profile.apiKey);
    n++;
    return Response.json({ data:[{ id:profile.model }] });
  }});
  assert.equal(n, 1);
  assert.equal(result.level, 'success');
  for (const [status,level] of [[200,'warning'], [404,'warning'], [401,'error'], [429,'error'], [500,'error']]) {
    const found = await probe(profile, { request: async () => Response.json({ data:[{ id:profile.apiKey }] }, {status}) });
    assert.equal(found.ok, false);
    assert.equal(found.level, level);
    assert.ok(!JSON.stringify(found).includes(profile.apiKey));
  }
});

test('OpenAI-compatible JSON, image edits, generation and guides never intermingle', async () => {
  const calls = [];
  const request = async (url, init) => { calls.push([url, JSON.parse(init.body)]);return success(); };
  for (const task of [job, { ...job, task:'outfit' }, scene]) {
    assert.equal((await generate(profile, task, {request})).image, png);
  }
  for (const [url,data] of calls.slice(0,2)) {
    assert.equal(url, profile.baseUrl + '/images/edits');
    assert.deepEqual(data.images, job.images.map(image_url => ({image_url})));
    assert.equal(data.quality, 'high');
    assert.equal(data.size, '1152x2048');
    assert.equal(data.output_format, 'png');
  }
  assert.equal(calls[2][0], profile.baseUrl + '/images/generations');
  assert.equal(calls[2][1].images, undefined);
  await assert.rejects(generate(profile, { ...scene, images:[png] }, {request}), safe);
  assert.equal(calls.length, 3);
});

test('Gemini protocol lists models, builds multimodal content and selects the final image', async () => {
  const p = { ...profile, protocol:'gemini', baseUrl:'https://g.example', model:'models/sample01' };
  const request = async (url, init) => {
    assert.equal(init.headers['x-goog-api-key'], profile.apiKey);
    assert.equal(init.headers.Authorization, undefined);
    if (init.method === 'GET') {
      assert.equal(url, 'https://g.example/v1beta/models?pageSize=1000');
      return Response.json({ models:[{ name:p.model }] });
    }
    assert.equal(url, 'https://g.example/v1beta/models/sample01:generateContent');
    const data = JSON.parse(init.body);
    const parts = data.contents[0].parts;
    assert.equal(parts[1].inlineData.data, encoded);
    assert.equal(data.generationConfig.imageConfig.aspectRatio,'9:16');
    return Response.json({ candidates:[{ content:{ parts:[{text:'ignored'}, {thought:true,inlineData:{}},
      {inlineData:{ mimeType:'image/png', data:encoded }}] } }] });
  };
  assert.equal((await probe(p,{request})).level, 'success');
  assert.equal((await generate(p,job,{request})).image, png);
});

test('URL download receives no credential and refuses internal and redirected destinations', async () => {
  const calls = [];
  const request = async (url, init) => {
    calls.push([url, init]);
    return calls.length === 1 ? Response.json({data:[{url:'https://cdn.example/r.png?sig=abc'}]}) :
      new Response(Buffer.from(encoded, 'base64'), {headers:{'Content-Type':'image/png'}});
  };
  assert.equal((await generate(profile, scene, {request})).image, png);
  assert.equal(calls.length,2);
  assert.equal(calls[1][0], 'https://cdn.example/r.png?sig=abc');
  assert.equal(calls[1][1].headers.Authorization, undefined);
  assert.equal(calls[1][1].redirect, 'error');
  for (const destination of ['http://127.0.0.1:4318/pic','https://192.168.1.3/r','https://localhost/r','data:img/png,foo']) {
    let n = 0;
    await assert.rejects(generate(profile, scene, { request:async () => {
      n++; return Response.json({data:[{ url:destination }]});
    }}),safe);
    assert.equal(n,1);
  }
});

test('reject non-images, huge responses, redirects, timeout, and untrusted errors without echoing provider text', async () => {
  for (const request of [
    async () => Response.json({error:profile.apiKey}),
    async () => Response.json({data:[{b64_json:Buffer.from(profile.apiKey).toString('base64')}]}),
    async () => Response.json({data:[]},{headers:{'content-length':String(68*1024*1024)}}),
    async () => new Response('<html>' + profile.apiKey),
    async () => Response.redirect('https://new.example/location'),
    async () => {throw Error(profile.apiKey);}
  ]) await assert.rejects(generate(profile, job, {request}),safe);
  await assert.rejects(generate(profile,job,{signal:AbortSignal.abort(),request:success}),err => safe(err) && err.status === 504);
});

test('native Node local transport handles GET, multipart edits and JSON backgrounds', async t => {
  const received = [];
  const server = http.createServer(async (req,res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    received.push([req.url, req.headers, Buffer.concat(chunks)]);
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify({ data:[{id:profile.model, b64_json:encoded}] }));
  });
  server.listen(0,'127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close();server.closeAllConnections(); });
  const p = {...profile, protocol:'openai-form',apiKey:'',baseUrl:'http://localhost:' + server.address().port};
  assert.equal((await probe(p)).level, 'success');
  assert.equal((await generate(p,job)).image,png);
  assert.equal((await generate(p,scene)).image,png);
  assert.deepEqual(received.map(row=>row[0]),['/v1/models','/v1/images/edits','/v1/images/generations']);
  const [,headers,body] = received[1];
  assert.match(headers['content-type'], /^multipart\/form-data; boundary=/);
  assert.equal(headers.authorization,undefined);
  assert.equal(body.toString('utf8').split('name="image[]"').length,4);
  assert.equal(JSON.parse(received[2][2].toString('utf8')).images,undefined);
});

test('mixed public and internal DNS answers are rejected before any socket opens', async t => {
  const dns = require('node:dns/promises');
  const https = require('node:https');
  const lookup = t.mock.method(dns, 'lookup', async () => [
    { address:'8.8.8.8', family:4 }, { address:'192.168.1.2', family:4 }
  ]);
  const send = t.mock.method(https, 'request', () => { throw Error('unexpected transport'); });
  await assert.rejects(generate(profile,job), error => safe(error) && error.status === 403);
  assert.equal(lookup.mock.callCount(), 1);
  assert.equal(send.mock.callCount(), 0);
});

test('the actual HTTPS connection is pinned to the validated DNS address', async t => {
  const dns = require('node:dns/promises');
  const https = require('node:https');
  const { EventEmitter } = require('node:events');
  const { Readable } = require('node:stream');
  const lookup = t.mock.method(dns,'lookup', async () => [{address:'8.8.8.8',family:4}]);
  let host, checked;
  t.mock.method(https, 'request', (url, options, respond) => {
    host=url.hostname;
    options.lookup(host, {}, (_, address, family) => { checked=[address,family]; });
    const request = new EventEmitter();
    request.end = () => {
      const stream=Readable.from([Buffer.from(JSON.stringify({data:[{b64_json:encoded}]}))]);
      stream.statusCode=200;
      stream.headers={};
      respond(stream);
    };
    return request;
  });
  assert.equal((await generate(profile,job)).image,png);
  assert.equal(host, 'image.example');
  assert.deepEqual(checked, ['8.8.8.8',4]);
  assert.equal(lookup.mock.callCount(), 1);
});
