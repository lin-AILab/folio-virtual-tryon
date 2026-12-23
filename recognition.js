'use strict';
// The posture engine is also used by manual photo uploads. Those visitors
// don't need the face and hair models. Do not cache failed script loads.
const FolioRecognition=(()=>{
 const requests=new Map();
 const ready={
  face:()=>!!window.faceapi && typeof fitWeights!=='undefined',
  pose:()=>typeof window.loadPoseEngine==='function' && window.loadPoseEngine!==lazyPose,
  hair:()=>typeof window.loadHairEngine==='function'
 };
 function load(name){
  if(ready[name]())return Promise.resolve();
  if(requests.has(name))return requests.get(name);
  const request=new Promise((resolve,reject)=>{
   const original=document.getElementById('recognition-'+name).content.querySelector('script');
   const source=original.getAttribute('src');
   const script=document.createElement('script');
   const finish=()=>{
    script.remove();
    if(ready[name]())resolve();
    else reject(new Error('未能载入本机识别组件。'));
   };
   if(source){
    script.onload=script.onerror=finish;
    script.src=source;
    document.head.append(script);
   }else{
    // Inline classic scripts execute synchronously when inserted.
    script.textContent=original.textContent;
    document.head.append(script);finish();
   }
  }).finally(()=>requests.delete(name));
  requests.set(name,request);
  return request
 }
 async function lazyPose(...args){
  await load('pose');
  return window.loadPoseEngine(...args)
 }
 if(!window.loadPoseEngine)window.loadPoseEngine=lazyPose;
 return {prepare:()=>Promise.all(['pose','face','hair'].map(load))}
})();
