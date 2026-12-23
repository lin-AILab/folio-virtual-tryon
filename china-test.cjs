'use strict';

// node --test china-test.cjs. Loopback only. Neither keys nor photos leave this fixture.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {once} = require('node:events');
const {createServer} = require('./server.cjs');
const {createVault} = require('./vault.cjs');

const shared = 'https://dashscope.aliyuncs.com/api/v1';
const workspace = 'https://ws-abc123.cn-beijing.maas.aliyuncs.com/api/v1';
const models = {model:'qwen-image-3.0-pro', outfit:'wan2.7-image-pro', background:'wan2.7-image'};
const apiKey = 'MOCK_DASHSCOPE_KEY';
const signed = 'https://fixtures.oss-cn-beijing.aliyuncs.com/sample.png?Signature=PRIVATE_SAMPLE';
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZsAAAAASUVORK5CYII=';
const image = 'data:image/png;base64,' + png;
const sample = {
  photo:image, guide:image, garments:image, items:['白色衬衫'], gender:'女装',
  values:[168,39,86,65,92,76]
};

async function setup(t, responder) {
  const calls = [];
  const request = async (url, init) => {
    const call = {url:new URL(url), method:init.method, headers:new Headers(init.headers), body:init.body};
    calls.push(call);
    if (responder) return responder(call);
    if (url === signed) return new Response(Buffer.from(png,'base64'), {headers:{'Content-Type':'image/png'}});
    if (init.method === 'GET') {
      const model = call.url.searchParams.get('model');
      return Response.json({output:{models:[{model}],total:1}});
    }
    return Response.json({output:{choices:[{message:{role:'assistant',content:[{image:signed}]}}]}});
  };
  const server = createServer({key:'', request, vault:createVault({memory:true})});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(() => {server.close(); server.closeAllConnections()});
  const origin = 'http://127.0.0.1:' + server.address().port;
  const api = async (path, payload, status = 200) => {
    const response = await fetch(origin + '/api/' + path, payload && {
      method:'POST', headers:{Origin:origin, 'Content-Type':'application/json'}, body:JSON.stringify(payload)
    });
    const body = await response.text();
    assert.doesNotMatch(body, /MOCK_DASHSCOPE_KEY|MOCK_OLD_KEY|PRIVATE_SAMPLE/);
    assert.equal(response.status,status,body.slice(0,180));
    return JSON.parse(body);
  };
  const config = (payload,status) => api('config',payload,status);
  const generate = (cfg, task, status) => api('generate', {
    ...sample, task, revision:cfg.revision, profileId:cfg.tasks[task].primary,
    ...(task === 'outfit' ? {previous:image} : {}),
    ...(task === 'background' ? {prompt:'傍晚的街道'} : {})
  },status);
  return {calls,config,generate};
}

function verifyBindings(cfg, base, ready) {
  for (const [task,model] of Object.entries(models)) {
    const id = 'cn-' + task;
    assert.equal(cfg.tasks[task].primary, id);
    const p = cfg.profiles.find(p => p.id === id);
    assert.equal(p.protocol,'dashscope');
    assert.equal(p.baseUrl,base);
    assert.equal(p.model,model);
    assert.equal(p.hasKey,ready);
    assert.equal(p.ready,ready);
    assert(!Object.hasOwn(p,'apiKey'));
  }
}

test('Beijing presets are preassigned and require a key, with no automatic external traffic', async t => {
  const {calls,config,generate} = await setup(t);
  const initial = await config();
  assert.equal(initial.china.baseUrl,shared);
  assert.deepEqual(initial.china.profiles.map(({task,id,model}) => [task,id,model]),
    Object.entries(models).map(([task,model]) => [task,'cn-' + task,model]));
  verifyBindings(initial,shared,false);
  for (const task of Object.keys(models)) await generate(initial,task,503);
  for (const action of ['china-test','china-save']) {
    const body = {action, revision:initial.revision, apiKey};
    await config({...body, apiKey:''},400);
    for (const workspaceId of ['not.a.workspace','ws-id/extra','ws-id@host.invalid']) {
      await config({...body,workspaceId},400);
    }
  }
  assert.deepEqual(await config(),initial);
  assert.equal(calls.length,0);
});

test('one-key preflight only checks three model IDs and does not persist any settings', async t => {
  const {calls,config} = await setup(t);
  const initial = await config();
  const result = await config({action:'china-test', revision:initial.revision, apiKey, workspaceId:'ws-abc123'});
  assert.equal(result.ok,true,result.message);
  assert.equal(result.level,'success');
  assert.equal(calls.length,3);
  for (const {url,method,body,headers} of calls) {
    assert.equal(method,'GET');
    assert.equal(url.origin + url.pathname,workspace + '/models');
    assert(!url.href.includes(apiKey));
    assert.equal(headers.get('authorization'),'Bearer ' + apiKey);
    assert(!body);
  }
  assert.deepEqual(calls.map(c => c.url.searchParams.get('model')).sort(),Object.values(models).sort());
  assert.deepEqual(await config(),initial);
});

test('unavailable models do not result in a successful preflight or implicit save', async t => {
  const {config,calls} = await setup(t, ({url}) => {
    const model = url.searchParams.get('model');
    return Response.json({output:{models:model === models.outfit ? [] : [{model}]}});
  });
  const initial = await config();
  const res = await config({action:'china-test',revision:initial.revision,apiKey});
  assert.equal(res.ok,false);
  assert.notEqual(res.level,'success');
  assert(calls.every(c => c.method === 'GET' && !c.body));
  assert.deepEqual(await config(),initial);
});

test('a manually entered DashScope profile may only use the official Beijing endpoints', async t => {
  const {config,calls} = await setup(t);
  const {revision} = await config();
  const profile = {name:'自选服务',protocol:'dashscope',apiKey,model:models.model};
  for (const baseUrl of ['https://dashscope-intl.aliyuncs.com/api/v1',
    'https://dashscope.aliyuncs.com.invalid/api/v1',shared + '/other']) {
    await config({action:'test',revision,profile:{...profile,baseUrl}},400);
  }
  assert.equal(calls.length,0);
  const baseUrl = workspace + '/services/aigc/multimodal-generation/generation';
  const saved = await config({action:'save',revision,profile:{...profile,baseUrl}});
  assert.equal(saved.profiles.find(p => p.id === saved.savedId).baseUrl,workspace);
});

test('quick save preserves manual profiles, rejects stale requests, and updates the same three services', async t => {
  const {calls,config,generate} = await setup(t);
  const initial = await config();
  const old = await config({action:'save',revision:initial.revision,setDefault:true,profile:{
    protocol:'openai-json', name:'原服务', model:'manual', baseUrl:'https://unused.example.com/v1', apiKey:'MOCK_OLD_KEY'
  }});
  const draft = {action:'china-save',revision:old.revision,apiKey};
  const saved = await config(draft);
  verifyBindings(saved,shared,true);
  assert.deepEqual(saved.profiles.find(p => p.id === old.savedId),old.profiles.find(p => p.id === old.savedId));
  await config(draft,409);
  await generate(old,'model',409);
  const updated = await config({...draft,revision:saved.revision,workspaceId:'ws-abc123'});
  verifyBindings(updated,workspace,true);
  assert.equal(updated.profiles.length,saved.profiles.length);
  assert.equal(calls.length,0);
});

test('all three tasks send native DashScope requests, isolate scene data and strip credentials on image fetch', async t => {
  const {config,calls,generate} = await setup(t);
  const {revision} = await config();
  const cfg = await config({action:'china-save',revision,apiKey,workspaceId:'ws-abc123'});
  for (const [task,model] of Object.entries(models)) {
    const before = calls.length;
    const result = await generate(cfg,task);
    assert.equal(result.image,image);
    assert.equal(calls.length,before + 2);
    const [post,download] = calls.slice(before);
    assert.equal(post.url.href,workspace + '/services/aigc/multimodal-generation/generation');
    assert.equal(post.method,'POST');
    assert.equal(post.headers.get('authorization'),'Bearer ' + apiKey);
    assert.match(post.headers.get('content-type'),/application\/json/);
    const request = JSON.parse(post.body);
    assert.equal(request.model,model);
    assert.equal(request.parameters.n,1);
    assert.equal(request.parameters.size,'1152*2048');
    assert.equal(request.input.messages.length,1);
    const {role,content} = request.input.messages[0];
    assert.equal(role,'user');
    assert(content.at(-1).text.length);
    if (task === 'background') {
      assert.equal(content.length,1);
      assert.match(content[0].text,/傍晚的街道/);
      assert(!post.body.includes(png));
      assert.doesNotMatch(post.body,/白色衬衫|胸围|内腿长/);
    } else {
      assert.deepEqual(content.slice(0,-1),Array(task === 'model' ? 3 : 4).fill({image}));
      assert.match(content.at(-1).text,/白色衬衫/);
      assert.match(content.at(-1).text,/身高168/);
    }
    assert.equal(download.method,'GET');
    assert.equal(download.url.href,signed);
    assert(!download.headers.has('authorization'));
    assert(!download.body);
  }
  const state = await config();
  for (const rule of Object.values(state.tasks)) {
    assert.equal(state.profiles.find(p => p.id === rule.primary).usage.count,1);
  }
});

test('failed generation is sanitized, never retried or counted, and cannot trigger a foreign fallback', async t => {
  const {config,calls,generate} = await setup(t, () =>
    Response.json({code:'InvalidApiKey',message:apiKey + ' ' + signed},{status:401}));
  const {revision} = await config();
  const cfg = await config({action:'china-save',revision,apiKey});
  const res = await generate(cfg,'model',503);
  assert(res.error);
  assert.equal(calls.length,1);
  assert.equal(calls[0].url.origin,new URL(shared).origin);
  assert((await config()).profiles.every(p => p.usage.count === 0));
});
