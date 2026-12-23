'use strict';
const { randomUUID } = require('node:crypto');
const { normalizeBase, probe } = require('./providers.cjs');
const kinds = ['model','outfit','background'];
const standard = 'https://api.openai.com/v1';
const empty = () => ({count:0, subtotal:0, unpriced:0});
const china = {
 baseUrl:'https://dashscope.aliyuncs.com/api/v1',
 profiles:[
  {id:'cn-model',task:'model',name:'千问 · 本人模特',model:'qwen-image-3.0-pro'},
  {id:'cn-outfit',task:'outfit',name:'万相专业版 · 换装',model:'wan2.7-image-pro'},
  {id:'cn-background',task:'background',name:'万相 · 背景',model:'wan2.7-image'}
 ]
};
function domesticProfiles(workspaceId='',apiKey=''){
 check(typeof workspaceId==='string','请填写北京业务空间 ID，或留空使用共享地址。');
 const id=workspaceId.trim().toLowerCase();
 check(!id||/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/.test(id)&&!id.startsWith('sk-'),
  '业务空间 ID 只能包含字母、数字和中划线，请勿填写网址或密钥。');
 const baseUrl=id?'https://'+id+'.cn-beijing.maas.aliyuncs.com/api/v1':china.baseUrl;
 return china.profiles.map(({id,name,model})=>({
  id,name,model,baseUrl,protocol:'dashscope',size:'1152x2048',quality:'auto',apiKey,price:null,usage:empty()
 }))
}
function domesticTasks(){
 return Object.fromEntries(china.profiles.map(p=>[p.task,{primary:p.id,backup:''}]))
}
function check(ok, message, status=400) {
 if(!ok) throw Object.assign(new Error(message),{status,safe:true});
}
function clean(value,label,limit) {
 check(typeof value==='string' && value.trim() && value.length<=limit && !/[\x00-\x1f<>\x7f]/.test(value),'请正确填写'+label+'。');
 return value.trim()
}
const initial = (key,model,startWithEnv) => ({
 version:1, revision:randomUUID(),
 profiles:[...domesticProfiles(),...(key?[{id:'env',name:'OpenAI · 启动配置',protocol:'openai-json',model,baseUrl:standard,fromEnv:true,quality:'high',size:'1152x2048',price:null,usage:empty()}]:[])],
 tasks:key&&startWithEnv?Object.fromEntries(kinds.map(k=>[k,{primary:'env',backup:''}])):domesticTasks()
});
function registry({vault,key,model,request,startWithEnv}) {
 let state,loading,queue=Promise.resolve();
 async function loaded(){
  if(!loading)loading=(async()=>{
   const data=await vault.load();
   if(data)check(data.version===1&&Array.isArray(data.profiles)&&kinds.every(k=>typeof data.tasks?.[k]?.primary==='string'),'配置文件格式不正确，已停止写入。',500);
   state=data||initial(key,model,startWithEnv);
  })();
  await loading
 }
 function serial(fn){
  const job=queue.then(loaded).then(async()=>{
   if(await vault.changed?.()){
    loading=null;
    await loaded()
   }
   return fn()
  });
  queue=job.catch(()=>{});
  return job
 }
 const pick=(id,s=state)=>s.profiles.find(p=>p.id===id);
 function secret(p){
  if(!p.fromEnv)return p.apiKey||'';
  return p.baseUrl===standard&&p.protocol==='openai-json'?key||'':''
 }
 const local=url=>['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname);
 function ready(p){return !!p&&!!(secret(p)||local(p.baseUrl))}
 function publicProfile(p){
  const {id,name,model,protocol,baseUrl,size,quality,price,usage}=p;
  return {id,name,model,protocol,baseUrl,size,quality,price,usage,hasKey:!!secret(p),fromEnv:!!p.fromEnv,ready:ready(p)}
 }
 function snapshot(){
  return {revision:state.revision,persistent:vault.persistent,notice:vault.notice,profiles:state.profiles.map(publicProfile),tasks:state.tasks,china}
 }
 function draft(input){
  check(input&&typeof input==='object','请填写服务信息。');
  const old=pick(input.id),source=input.copyFrom?pick(input.copyFrom):old;
  if(input.id)check(old,'该服务已不存在，请刷新。',409);
  if(input.copyFrom)check(!old&&source,'请选择要复制的服务。');
  const name=clean(input.name,'服务名称',50),model=clean(input.model,'模型名称',160);
  check(!/\s|[?#\\&]/.test(model)&&!model.includes('..')&&!model.startsWith('/'),'请检查模型名称，不要填写完整网址。');
  const protocol=input.protocol;
  check(['dashscope','openai-json','openai-form','gemini'].includes(protocol),'请选择接口格式。');
  const baseUrl=normalizeBase(clean(input.baseUrl,'接口地址',512),protocol);
  check(normalizeBase(baseUrl,protocol)===baseUrl,'接口路径有歧义，请填写服务根地址。');
  if(protocol==='gemini')check(/^(?:models\/)?[\w-][\w.-]*$/.test(model),'请检查 Gemini 模型名称。');
  const quality=protocol==='dashscope'?'auto':input.quality||'auto',size=input.size||'auto';
  check(['auto','high','medium'].includes(quality),'请选择有效画质。');
  check(['auto','1024x1536','1152x2048','1024x1024','1536x1024'].includes(size),'请选择有效尺寸。');
  const price=input.price??null;
  check(price===null||Number.isFinite(price)&&price>=0&&price<=100000,'单价应为非负数字，未知可留空。');
  const item={id:old?.id||randomUUID(),name,model,protocol,baseUrl,quality,size,price,usage:old?.usage||empty()};
  check(input.apiKey==null||typeof input.apiKey==='string','请输入正确的密钥。');
  const apiKey=input.apiKey?.trim()||'';
  if(apiKey){
   check(apiKey.length<=4096&&/^[!-~]+$/.test(apiKey),'密钥中不能有空格、中文或换行。');
   item.apiKey=apiKey
  }else if(source&&!input.clearKey){
   check(source.baseUrl===baseUrl&&source.protocol===protocol||!secret(source),'更改地址或接口格式后需重新填写密钥。原密钥不会转发。');
   if(source.baseUrl===baseUrl&&source.protocol===protocol){
    if(source.fromEnv)item.fromEnv=true;else item.apiKey=secret(source)
   }
  }
  check(ready(item),'请填写 API 密钥。本机免鉴权服务可留空。');
  return item
 }
 function validateRevision(revision){
  check(state.revision===revision,'服务配置已更新，请刷新后重新确认。',409)
 }
 function chinaDraft(body){
  validateRevision(body.revision);
  const apiKey=body.apiKey;
  check(typeof apiKey==='string'&&/^[!-~]{1,4096}$/.test(apiKey.trim()),'请填写北京地域的百炼 API 密钥。');
  // Recreate the three trusted URLs here. Never reuse a user-edited host
  // or a key belonging to an existing service for the quick setup.
  return domesticProfiles(body.workspaceId,apiKey.trim()).map(p=>{
   const old=pick(p.id);
   if(old){
    p.usage=old.usage;
    if(old.model===p.model && old.protocol===p.protocol){
     p.price=old.price;p.size=old.size;p.name=old.name
    }
   }
   return p
  })
 }
 async function commit(next,touch=true){
  if(touch)next.revision=randomUUID();
  await vault.save(next);state=next
 }
 async function configure(body,signal){
  check(body&&typeof body==='object','配置请求无效。');
  if(body.action==='china-test'){
   const profiles=await serial(()=>chinaDraft(body));
   const results=await Promise.all(profiles.map(p=>probe(p,{request,signal})));
   const bad=results.findIndex(r=>r.level==='error');
   if(bad!==-1)return {ok:false,level:'error',message:profiles[bad].name+' · '+results[bad].message};
   const missing=profiles.filter((p,i)=>!results[i].ok);
   if(missing.length)return {ok:false,level:'warning',message:'未能核实 '+missing.map(p=>p.model).join('、')+'。'+
    results.find(r=>!r.ok).message+' 可填写北京业务空间 ID 后重试。'};
   return {ok:true,level:'success',message:'百炼连接成功，已查到全部 3 个模型。未生成图片，实际出图权限和额度请以试穿为准。'}
  }
  if(body.action==='test'){
   const item=await serial(()=>{
    validateRevision(body.revision);
    const p=body.profile?draft(body.profile):pick(body.id);
    check(ready(p),'请先输入服务地址、密钥和模型。');
    return {...p,apiKey:secret(p)}
   });
   return probe(item,{request,signal})
  }
  return serial(async()=>{
   validateRevision(body.revision);
   const next=structuredClone(state);
   let savedId;
   if(body.action==='china-save'){
    const presets=chinaDraft(body);
    const keep=next.profiles.filter(p=>!presets.some(f=>p.id===f.id));
    check(keep.length+presets.length<=64,'请先为国内预设留出三个服务位置。');
    check(new Set([...keep,...presets].map(p=>p.name)).size===keep.length+presets.length,'存在与预设同名的自定义服务，请先更名。');
    next.profiles=[...presets,...keep];
    next.tasks=domesticTasks();
    savedId=presets[0].id
   }else if(body.action==='save'){
    const item=draft(body.profile);
    const index=next.profiles.findIndex(p=>p.id===item.id);
    check(!next.profiles.some(p=>p.id!==item.id&&p.name===item.name),'服务名称已使用，请换一个便于区分的名称。');
    if(index<0){
     check(next.profiles.length<64,'最多保留 64 个服务。');
     next.profiles.push(item)
    }else next.profiles[index]=item;
    if(body.setDefault===true)for(const t of kinds)next.tasks[t]={primary:item.id,backup:''};
    savedId=item.id
   }else if(body.action==='delete'){
    check(pick(body.id),'找不到服务。',404);
    next.profiles=next.profiles.filter(p=>p.id!==body.id);
    for(const t of kinds){
     const rule=next.tasks[t];
     if(rule.primary===body.id)rule.primary='';
     if(rule.backup===body.id||!rule.primary)rule.backup=''
    }
   }else if(body.action==='assign'){
    for(const k of kinds){
     const {primary,backup}=body.tasks?.[k]||{};
     check((primary===''||pick(primary))&&(backup===''||pick(backup)),'请选择已保存的服务。');
     check(!backup||primary&&primary!==backup,'请先选主服务，备用服务不能和主服务相同。');
     next.tasks[k]={primary,backup}
    }
   }else check(false,'未知的配置操作。');
   await commit(next);return {...snapshot(),savedId}
  })
 }
 async function resolve(task,revision,id,legacy){
  check(kinds.includes(task),'请选择生成任务。');
  const rule=state.tasks[task],p=pick(rule.primary);
  check(ready(p),'请在 AI 服务配置中为该任务设置可用的主服务。',503);
  if(!legacy||revision!=null||id!=null){
   validateRevision(revision);check(id===rule.primary,'任务所用服务已更换，请重新确认。',409)
  }
  return {...p,apiKey:secret(p)}
 }
 function account(profile){
  return serial(async()=>{
   const next=structuredClone(state),p=pick(profile.id,next);
   check(p&&p.baseUrl===profile.baseUrl&&p.protocol===profile.protocol&&p.model===profile.model&&secret(p)===profile.apiKey,'服务已更改，用量未写入。',409);
   const u=p.usage;u.count++;
   if(profile.price==null)u.unpriced++;else u.subtotal=Math.round((u.subtotal+profile.price)*10000)/10000;
   await commit(next,false)
  })
 }
 async function status(){
  const p=pick(state.tasks.model.primary);
  return {ready:ready(p),model:p?.model||''}
 }
 return {snapshot:()=>serial(snapshot),configure,resolve:(...args)=>serial(()=>resolve(...args)),account,status:()=>serial(status)}
}
module.exports={registry};
