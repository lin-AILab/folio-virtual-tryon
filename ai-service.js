'use strict';
// The browser receives only service metadata. Secrets are write-only.
const AIService=(()=>{
 const online=!window.FolioDemo && location.protocol==='http:' && location.hostname==='127.0.0.1';
 const unavailable='请在项目目录双击「打开AI服务配置.cmd」，在本机服务中使用此功能。';
 async function api(route,body,signal){
  if(!online)throw Error(unavailable);
  let data,res;
  try{
   res=await fetch('/api/'+route,{method:body?'POST':'GET',cache:'no-store',signal,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
   data=await res.json()
  }catch(e){
   if(signal?.aborted)throw e;
   throw Error('未能连接本机服务，请确认启动窗口仍然打开。')
  }
  if(!res.ok)throw Object.assign(Error(data.error||'本机服务无法完成本次请求。'),{status:res.status});
  return data
 }
 const config=(body,signal)=>api('config',body,signal);
 async function info(task){
  try{
   const cfg=await config(),binding=cfg.tasks[task];
   const p=cfg.profiles.find(x=>x.id===binding.primary);
   if(!p?.ready)return {ready:false,reason:p?'当前服务缺少密钥，请在 AI 服务配置中更新。':'尚未指定此任务的主服务，请先在 AI 服务配置中选择。'};
   return {...p,task,revision:cfg.revision}
  }catch(e){return {ready:false,reason:e.message}}
 }
 async function generate(task,data,svc,signal){
  if(!svc?.ready||svc.task!==task)throw Error('请先选择并确认本次生成使用的服务。');
  const result=await api('generate',{...data,task,revision:svc.revision,profileId:svc.id},signal);
  if(result.notice)toast(result.notice);
  return result
 }
 return {online,info,config,generate}
})();
