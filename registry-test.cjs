'use strict';
// node --test registry-test.cjs. Exercises the entire loopback HTTP service,
// with local upstream fixtures only, without reading any user configuration.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {createServer}=require('./server.cjs');
const {createVault}=require('./vault.cjs');
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZsAAAAASUVORK5CYII=';
const data='data:image/png;base64,'+png;
const photo={photo:data,guide:data,garments:data,items:['白衣'],gender:'男装',values:[180,46,100,85,98,83]};
const listen=async(t,s)=>{
 s.listen(0,'127.0.0.1');await once(s,'listening');
 t.after(()=>{s.close();s.closeAllConnections()});
 return 'http://127.0.0.1:'+s.address().port
};
async function local(t,vault=createVault({memory:true})){
 const base=await listen(t,createServer({vault,key:''}));
 const fetchApi=async(route,body,status=200)=>{
  const r=await fetch(base+'/api/'+route,!body?{}:{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const text=await r.text();
  assert(!text.includes('SAMPLEKEY'));
  assert.equal(r.status,status,text.slice(0,120));return JSON.parse(text)
 };
 const cfg=(b,s)=>fetchApi('config',b,s);
 return {base,cfg,create:(args,s)=>fetchApi('generate',args,s)}
}
async function fixture(t,events){
 return listen(t,http.createServer(async(req,res)=>{
  let body='';for await(const c of req)body+=c;
  events.push({url:req.url,body,headers:req.headers});
  const response=req.method==='GET'?{data:[{id:'one'}]}:req.url.includes(':generateContent')?{candidates:[{content:{parts:[{inlineData:{mimeType:'image/png',data:png}}]}}]}:{data:[{b64_json:png}]};
  res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(response))
 }))
}
const item=(baseUrl,model,protocol='openai-json')=>({name:model,model,protocol,baseUrl,price:.25,apiKey:'SAMPLEKEY'+model});
const route=(primary,backup='')=>({primary,backup});
test('manage services, bind tasks, test connection, switch, account and guard secrets',async t=>{
 const calls=[],mock=await fixture(t,calls),app=await local(t);
 let c=await app.cfg();
 assert.equal(c.profiles.length,3);
 assert(c.profiles.every(p=>p.protocol==='dashscope'&&!p.hasKey&&!p.ready));
 const manage=async b=>c=await app.cfg({...b,revision:c.revision});
 const base=item(mock+'/v1/images/edits','one');
 const {ok}=await app.cfg({revision:c.revision,action:'test',profile:base});
 assert(ok);assert.equal(calls[0].url,'/v1/models');assert.equal(calls[0].body,'');
 await manage({action:'save',profile:base,setDefault:true});
 const first=c.savedId;
 assert.equal(c.tasks.background.primary,first);assert(c.profiles.find(p=>p.id===first).hasKey);
 await manage({action:'save',profile:item(mock+'/compat','two','openai-form')});
 const second=c.savedId;
 await manage({action:'save',profile:item(mock+'/v1beta','three','gemini')});
 const third=c.savedId;
 await manage({action:'assign',tasks:{model:route(first,second),outfit:route(second),background:route(third)}});
 const revision=c.revision;
 const job=(task,profileId)=>({task,profileId,revision,...photo});
 await app.create(job('model',first));
 await app.create({...job('outfit',second),previous:data});
 await app.create({...job('background',third),prompt:'山间小径'});
 assert.deepEqual(calls.map(x=>x.url),['/v1/models','/v1/images/edits','/compat/images/edits','/v1beta/models/three:generateContent']);
 assert.equal(calls[1].headers.authorization,'Bearer SAMPLEKEYone');
 assert.equal(calls[2].headers.authorization,'Bearer SAMPLEKEYtwo');
 assert.match(calls[2].headers['content-type'],/^multipart/);
 assert.equal(calls[3].headers['x-goog-api-key'],'SAMPLEKEYthree');
 assert.equal(JSON.parse(calls[3].body).contents[0].parts.length,1);
 assert(!calls[3].body.includes(png));assert(!calls[3].body.includes('白衣'));
 const accounted=await app.cfg();
 for (const id of [first,second,third]) {
  const {usage}=accounted.profiles.find(p=>p.id===id);
  assert.equal(usage.count,1);assert.equal(usage.subtotal,.25)
 }
 assert(accounted.profiles.filter(p=>p.protocol==='dashscope').every(p=>p.usage.count===0));
 await app.cfg({action:'test',revision,profile:{...c.profiles.find(p=>p.id===first),baseUrl:mock+'/other'}},400);
 await app.create(job('model',second),409);
 await manage({action:'assign',tasks:{...c.tasks,model:route(second,first)}});
 await app.create(job('model',first),409);
 assert.equal(calls.length,4);
 await manage({action:'delete',id:second});
 assert.equal(c.tasks.model.primary,'');assert.equal(c.tasks.outfit.primary,'');
 await app.create({...job('outfit',second),revision:c.revision},503);
 assert.equal(calls.length,4)
});
test('configuration server rejects non-origin writes and never serves private files',async t=>{
 const {base}=await local(t);
 for(const file of ['vault.cjs','registry.cjs','providers.cjs','private/ai-config.dat'])assert.equal((await fetch(base+'/'+file)).status,404);
 const r=await fetch(base+'/api/config',{method:'POST',headers:{Origin:'null','Content-Type':'application/json'},body:'{}'});assert.equal(r.status,403)
});
test('two Windows instances honour encrypted changes and revoke a stale service before sending',{skip:process.platform!=='win32'},async t=>{
 const parent=path.resolve(__dirname,'.test-output');
 await fs.mkdir(parent,{recursive:true});
 const temp=await fs.mkdtemp(path.join(parent,'config-test-')),file=path.join(temp,'service.dat');
 t.after(async()=>{await fs.unlink(file).catch(()=>{});await fs.rmdir(temp)});
 const calls=[],mock=await fixture(t,calls),a=await local(t,createVault({file}));
 const initial=await a.cfg();assert(initial.persistent);
 const x=await a.cfg({revision:initial.revision,action:'save',profile:item(mock,'one'),setDefault:true});
 assert(!(await fs.readFile(file)).includes('SAMPLEKEY'));
 const b=await local(t,createVault({file}));
 const y=await b.cfg();assert.equal(y.tasks.model.primary,x.savedId);assert(y.profiles.some(p=>p.id===x.savedId&&p.hasKey));
 await b.cfg({action:'delete',id:x.savedId,revision:y.revision});
 await a.cfg({action:'test',id:x.savedId,revision:x.revision},409);
 await a.create({...photo,task:'model',profileId:x.savedId,revision:x.revision},503);
 assert.equal(calls.length,0)
});
