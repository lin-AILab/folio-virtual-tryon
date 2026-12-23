'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const {randomUUID} = require('node:crypto');
const {createVault} = require('./vault.cjs');

const home = path.resolve(__dirname, '.test-output');
const windows = {skip:process.platform !== 'win32'};
const profile = () => ({services:[{name:'试穿·样例', apiKey:'synthetic-only-' + randomUUID()}],cost:1.2});
async function isolated(t) {
  await fs.mkdir(home,{recursive:true});
  const temp = await fs.mkdtemp(path.join(home,'vault9-'));
  t.after(async()=>{
    // Remove only regular files in this test's own temporary folder.
    assert.equal(path.dirname(temp),home);
    assert.match(path.basename(temp),/^vault9-[A-Za-z0-9_-]+$/);
    for (const f of await fs.readdir(temp, {withFileTypes:true})) {
      assert(f.isFile());
      await fs.unlink(path.join(temp,f.name));
    }
    await fs.rmdir(temp);
  });
  const file = path.join(temp,'密钥与模型.dat');
  return {file, temp, vault:()=>createVault({file})};
}

test('memory mode is explicit, isolated and disappears after restart',async t=>{
  const {file,temp}=await isolated(t);
  const v=createVault({memory:true,file});
  assert.equal(v.persistent,false);
  assert.match(v.notice,/内存/);
  await assert.rejects(v.save(profile()),{safe:true,status:409});
  assert.equal(await v.load(),null);
  const first=profile();
  await v.save(first);
  const copy=await v.load();
  copy.services[0].name='modified';
  assert.deepEqual(await v.load(),first);
  await assert.rejects(v.save({large:'x'.repeat(1024*1024)}),{safe:true,status:400});
  assert.deepEqual(await fs.readdir(temp),[]);
  assert.equal(await createVault({file,memory:true}).load(),null);
});
test('DPAPI stores only ciphertext, restarts and replaces atomically',windows,async t=>{
  const {file,temp,vault}=await isolated(t);
  const v=vault(),one=profile(),two=profile();
  assert.equal(await v.load(),null);
  assert.equal(v.persistent,true);
  await v.save(one);
  const bytes=await fs.readFile(file);
  const key=one.services[0].apiKey;
  assert(!bytes.includes(Buffer.from(key)));
  assert(!bytes.includes(Buffer.from(key,'utf16le')));
  assert(!bytes.includes(Buffer.from('试穿·样例')));
  assert.deepEqual(await vault().load(),one);
  await v.save(two);
  assert.deepEqual(await vault().load(),two);
  assert.deepEqual(await fs.readdir(temp),[path.basename(file)]);
});
test('a corrupted file cannot be silently overwritten',windows,async t=>{
  const {file,vault}=await isolated(t);
  const first=vault();
  await first.load(); await first.save(profile());
  const broken=await fs.readFile(file);
  broken[Math.floor(broken.length/2)]^=2;
  await fs.writeFile(file,broken);
  await assert.rejects(first.save(profile()),{safe:true,status:409});
  const reopened=vault();
  await assert.rejects(reopened.load(),{safe:true,status:500});
  await assert.rejects(reopened.save(profile()),{safe:true,status:409});
  assert.deepEqual(await fs.readFile(file),broken);
});
test('simultaneous saves from separate DPAPI workers preserve the winner and reject a stale snapshot',windows,async t=>{
  const {file,temp,vault}=await isolated(t);
  const a=vault(), b=vault();
  await Promise.all([a.load(),b.load()]);
  const choices=[profile(),profile()];
  const results=await Promise.allSettled([a.save(choices[0]),b.save(choices[1])]);
  const won=results.findIndex(x=>x.status==='fulfilled');
  assert.notEqual(won,-1);
  assert.equal(results[1-won].reason?.status,409);
  assert.equal(results[1-won].reason?.safe,true);
  const stale=[a,b][1-won];
  assert.deepEqual(await stale.load(),choices[won]);
  const newer=profile();
  await [a,b][won].save(newer);
  await assert.rejects(stale.save(profile()),{safe:true,status:409});
  assert.deepEqual(await vault().load(),newer);
  assert.deepEqual(await fs.readdir(temp),[path.basename(file)]);
});
test('an unavailable Windows crypto helper cannot produce a plaintext file',windows,async t=>{
  const {vault,temp}=await isolated(t);
  const current = process.env.SystemRoot;
  const v=vault();
  try {
    process.env.SystemRoot=path.join(temp,'unavailable-windows-runtime');
    assert.equal(await v.load(),null);
  } finally {
    if (current===undefined) delete process.env.SystemRoot;
    else process.env.SystemRoot=current;
  }
  assert.equal(v.persistent,false);
  assert.match(v.notice,/内存/);
  const value=profile();
  await v.save(value);
  assert.deepEqual(await v.load(),value);
  assert.deepEqual(await fs.readdir(temp),[]);
});
