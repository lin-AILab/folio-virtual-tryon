'use strict';
// node --test server-test.cjs. The only network traffic is loopback HTTP.
// No environment key, user photo, or external endpoint is used.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createServer } = require('./server.cjs');

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZsAAAAASUVORK5CYII=';
const sample = {
  photo: png, guide: png, garments: png, items: ['白衬衣', '牛仔裤'],
  values: [167, 39, 88, 68.5, 94, 77], gender: '女装'
};
const key = 'LOCAL_TEST_SECRET';
const success = () => Response.json({ data: [{ b64_json: png.split(',')[1] }] });

async function start(t, options = {}) {
  const attempts = [];
  const server = createServer({
    key, model: 'gpt-image-2.6-sunburst', startWithEnv:true, ...options,
    request: async (...args) => {
      attempts.push(args);
      return options.request ? options.request(...args) : success();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const origin = 'http://127.0.0.1:' + server.address().port;
  const get = (path = '/') => fetch(origin + path);
  const post = (data = sample, headers = {}, signal) => fetch(origin + '/api/tryon', {
    method: 'POST', signal, headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
    body: typeof data === 'string' ? data : JSON.stringify(data)
  });
  return { get, post, origin, attempts };
}

test('an existing foreign environment key is never selected by default',async t=>{
  const {get,post,attempts}=await start(t,{startWithEnv:false});
  const cfg=await (await get('/api/config')).json();
  assert(cfg.profiles.some(p=>p.id==='env'&&p.hasKey));
  for(const task of ['model','outfit','background'])assert.equal(cfg.tasks[task].primary,'cn-'+task);
  assert.equal((await post()).status,503);
  assert.equal(attempts.length,0);
});

test('public surface and missing-key handling', async t => {
  const { get, post, attempts } = await start(t, { key: '' });
  const page = await get();
  assert.equal(page.status, 200);
  assert.match(await page.text(), /<title>FOLIO/);
  assert.equal(page.headers.get('cache-control'), 'no-store');
  assert.equal((await get('/studio.css')).status, 200);
  assert.equal((await get('/assets/muse.png')).status, 200);
  assert.match(await (await get('/index.html')).text(),/data-folio="local"/);
  for (const route of ['/server.cjs', '/server-test.cjs', '/build.cjs', '/.env', '/assets/%2e%2e%2fserver.cjs']) {
    assert.equal((await get(route)).status, 404);
  }
  assert.equal((await get('/api/tryon')).status, 405);
  assert.equal((await (await get('/api/status')).json()).ready, false);
  assert.equal((await post()).status, 503);
  assert.equal(attempts.length, 0);
});

test('restrict edits to valid same-origin submissions with all six measurements', async t => {
  const { post, attempts } = await start(t);
  for (const origin of ['null', '', 'https://example.invalid', 'http://127.0.0.1:1']) {
    assert.equal((await post(sample, { Origin: origin })).status, 403);
  }
  assert.equal((await post(sample, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await post('{')).status, 400);
  assert.equal((await post({ ...sample, photo: 'A'.repeat(16777217) })).status, 413);
  for (const bad of [
    { photo: 'file:///tmp' }, { previous: 'https://example.invalid' }, { guide: 'data:image/svg+xml,<svg/>' },
    { garments: '' }, { gender: 'x' }, { items: [] }, { items: ['<script>'] },
    { values: [167] }, { values: ['167',39,88,68,94,77] }, { values: [167,39,88,68.55,94,77] },
    { values: [167,39,88,68,94,105] }
  ]) assert.equal((await post({ ...sample, ...bad })).status, 400);
  assert.equal(attempts.length, 0);
});

test('ordered image references, proportions, no unexpected fields and no leaked credentials', async t => {
  const { post, get, attempts } = await start(t);
  const status = await (await get('/api/status')).json();
  assert.deepEqual(status, { ready: true, model: 'gpt-image-2.6-sunburst' });
  const image = name => 'data:image/png;base64,' + require('node:fs').readFileSync(
    require('node:path').join(__dirname, 'assets', name + '.png')).toString('base64');
  const input = { ...sample, photo: image('owned'), guide: image('muse'), previous: png };
  const r = await post({ ...input, extra: 'unexpected-field' });
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { image: png });
  assert.equal(attempts.length, 1);
  const [[url, request]] = attempts;
  assert.equal(url, 'https://api.openai.com/v1/images/edits');
  assert.equal(request.redirect, 'error');
  assert.equal(request.headers.Authorization, 'Bearer ' + key);
  assert.ok(!request.body.includes('unexpected-field') && !request.body.includes(key));
  const edit = JSON.parse(request.body);
  assert.equal(edit.model, status.model);
  assert.equal(edit.quality, 'high');
  assert.equal(edit.output_format, 'png');
  assert.equal(edit.size, '1152x2048');
  assert.equal(edit.input_fidelity, undefined);
  assert.equal(edit.images.length, 4);
  for (const [index, field] of ['photo', 'guide', 'garments', 'previous'].entries())
    assert.ok(edit.images[index].image_url === input[field]);
  for (const value of [...sample.items, ...sample.values]) assert.ok(edit.prompt.includes(value));
  assert.equal((await post()).status, 200);
  assert.equal(JSON.parse(attempts[1][1].body).images.length, 3);
});

test('safe upstream errors and no silent billable retries', async t => {
  const failures = [401, 403, 429, 400, 500, 200];
  const { post, attempts } = await start(t, {
    request: () => Response.json({ error: key + png }, { status: failures.shift() })
  });
  for (const expected of [503, 503, 429, 422, 502, 502]) {
    const result = await post();
    assert.equal(result.status, expected);
    const text = await result.text();
    assert.ok(!text.includes(key) && !text.includes(png) && JSON.parse(text).error);
  }
  assert.equal(attempts.length, 6);
});

test('disallow overlapping edits and release the lock after timeout', async t => {
  let enter;
  const pending = new Promise(r => { enter = r; });
  const { post, attempts } = await start(t, { timeoutMs: 250, request: (_, { signal }) => {
    enter();
    return attempts.length > 1 ? success() :
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  }});
  const first = post();
  await pending;
  assert.equal((await post()).status, 409);
  assert.equal((await first).status, 504);
  assert.equal((await post()).status, 200);
  assert.equal(attempts.length, 2);
});

test('client disconnect aborts edit', { timeout: 3000 }, async t => {
  const controller = new AbortController();
  let stopped;
  const aborted = new Promise(r => { stopped = r; });
  const { post } = await start(t, { request: (_, { signal }) =>
    new Promise((_, reject) => {
      signal.addEventListener('abort', () => { stopped(); reject(signal.reason); });
      controller.abort();
    })
  });
  await assert.rejects(post(sample, {}, controller.signal), { name: 'AbortError' });
  await aborted;
});
