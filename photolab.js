'use strict';
// Each result is scoped to a single confirmed body profile and outfit. The
// main preview and the comparison/export paths all read the same pixels.
const PhotoLab=(()=>{
 const cache=new Map();
 let reference='',run=null,modal=null;
 const key=ids=>ids.join('-');
 const taskName=t=>t==='model'?'生成本人模特':'更换穿搭';
 const panel=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
 const cancel=()=>{run?.abort();run=null;modal?.close();modal=null};
 const clear=()=>{cancel();cache.clear();reference=''};
 function display(canvas,model,ids){
  const result=cache.get(key(ids));
  canvas.dataset.quality=result?'studio':'instant';
  if(!result)return Figure.draw(canvas,model,ids);
  canvas.width=result.width;canvas.height=result.height;
  canvas.getContext('2d').drawImage(result,0,0)
 }
 function jpeg(im,w,h,contain=false){
  const c=panel(w,h),g=c.getContext('2d');
  g.fillStyle='#eeedea';g.fillRect(0,0,w,h);
  const k=Math.min(w/im.width,h/im.height)*(contain?.932:1);
  g.imageSmoothingQuality='high';g.drawImage(im,(w-im.width*k)*.5,(h-im.height*k)*.5,im.width*k,im.height*k);
  return c.toDataURL('image/jpeg',.956)
 }
 function pack(model,ids){
  const photo=model.original,guide=panel(880,2048);
  Figure.draw(guide,model,ids);
  const nx=ids.length===1?1:2,ny=Math.ceil(ids.length/nx);
  const c=panel(nx*660,ny*720),g=c.getContext('2d');
  g.fillStyle='#f6f5f2';g.fillRect(0,0,c.width,c.height);
  ids.forEach((id,i)=>{
   const im=Figure.product(id),k=Math.min(595/im.width,664/im.height);
   g.drawImage(im,(i%nx+.5)*660-im.width*k/2,(Math.floor(i/nx)+.5)*720-im.height*k/2,im.width*k,im.height*k)
  });
  return {photo:jpeg(photo,photo.width,photo.height),guide:jpeg(guide,1152,2048,true),
   garments:c.toDataURL('image/jpeg',.95),previous:reference||undefined,items:ids.map(id=>{const p=findProduct(id);return p.name+'（'+p.color+'）'}),
   gender:model.gender?'男装':'女装',values:model.values.slice()}
 }
 function remember(ids,out){
  if(cache.size>=8)cache.delete(cache.keys().next().value);
  cache.set(key(ids),out);
  if(!reference)reference=jpeg(out,1008,1792,true)
 }
 function label(ids){
  return cache.has(key(ids))?'写实成片':'即时试穿'
 }
 async function render(model,ids,refresh){
  if(window.FolioDemo){ window.FolioExample(); return }
  if(modal||!model)return;
  const dlg=document.createElement('dialog');modal=dlg;dlg.className='lab-dialog';dlg.setAttribute('aria-labelledby','lab-title');
  document.body.append(dlg);
  const done=cache.has(key(ids));
  let task=reference?'outfit':'model';
  const $=s=>dlg.querySelector(s);
  dlg.innerHTML=`<div class="lab-box">
   <header><span>FOLIO　/　个人试衣间</span><button type="button" data-exit aria-label="关闭">${icon('close',20)}</button></header>
   <h2 id="lab-title">${done?'这套写实成片已生成':'生成写实试穿照'}</h2>
   <div class="lab-reference"><div><img alt="本人原照"><small>本人全身照</small></div><div><canvas role="img" aria-label="我的搭配"></canvas><small>本套穿搭</small></div><div class="lab-data"><b>本人尺寸</b>${model.values.map((v,i)=>`<span>${BodyFit.fields[i][0]} <strong>${v}</strong></span>`).join('')}<small>单位为厘米</small></div></div>
   <div class="lab-route"><label>本次任务<select aria-label="本次生成任务" data-lab-task><option value="model">生成本人模特</option><option value="outfit">更换穿搭</option></select></label><a href="#ai" data-settings>AI 服务配置 ${icon('arrow',13)}</a><div class="lab-target"></div></div>
   <p class="lab-help" role="status">正在检查写实生成服务…</p>
   <div class="lab-progress" hidden></div>
   <div class="lab-keys"><button data-submit disabled>生成写实照</button><button data-back>返回试衣间</button></div>
   <small class="lab-tip"></small></div>`;
  const submit=$('[data-submit]'),status=$('.lab-help'),back=$('[data-back]'),tip=$('.lab-tip');
  $('img').src=model.original.src;display($('canvas'),model,ids);
  const close=()=>dlg.close();
  $('[data-exit]').onclick=back.onclick=close;
  dlg.onclose=()=>{if(modal===dlg){modal=null;run?.abort();run=null}dlg.remove()};
  dlg.showModal();
  let api,version=0;
  const select=$('[data-lab-task]');
  select.value=task;
  select.onchange=()=>{task=select.value;resolve()};
  $('[data-settings]').onclick=close;
  async function resolve(){
  const now=++version;submit.hidden=false;submit.disabled=true;
  $('.lab-target').textContent='';tip.textContent='';status.textContent='正在读取服务配置…';
  const current=await AIService.info(task);if(now!==version)return;
  api=current;
  if(!dlg.open)return;
  if(!api?.ready){
   submit.hidden=true;
   status.textContent=api.reason||'该任务尚未配置服务。';
   tip.textContent='未发送任何照片或尺寸。';return
  }
  $('.lab-target').textContent=[api.name,api.model,api.baseUrl].join('　·　');
  status.textContent='确认后，将向上方服务发送本人全身照、六项尺寸、穿搭参考与商品图'+(task==='outfit'&&reference?'及首套成片':'')+'。'+(api.price==null?'可能产生 API 费用。':'本次预计 ¥'+api.price+'，以服务商账单为准。');
  tip.textContent='画面会尽量保留本人的脸、发型和身材比例。衣服细节、人物长相和尺寸可能有偏差。';
  submit.disabled=false;submit.textContent=done?'确认并重新生成':'确认并'+taskName(task);
  }
  resolve();
  submit.onclick=async()=>{
   if(run||!dlg.open||!api?.ready||submit.disabled)return;
   const controller=new AbortController();run=controller;
   const shared=()=>run===controller&&dlg.open&&!controller.signal.aborted;
   submit.disabled=true;select.disabled=true;back.textContent='停止等待';
   $('.lab-progress').hidden=false;
   status.textContent='正在生成这套搭配的写实照片，请稍候…';
   tip.textContent='停止等待不会撤回已提交的请求，可能仍会消耗 API 额度。';
   try{
    const input=pack(model,ids);
    if(task==='model')delete input.previous;
    const payload=await AIService.generate(task,input,api,controller.signal);
    if(!shared())return;
    if(!/^data:image\/(?:png|jpeg|webp);base64,/.test(payload.image))throw Error('图片格式有误，没有替换试穿结果。');
    status.textContent='正在校正人物位置、提取全身轮廓…';
    const pic=new Image();pic.src=payload.image;await pic.decode();
    if(!shared())return;
    const out=await PrintCut.prepare(pic);
    if(!shared())return;
    if(task==='model'){reference='';cache.clear()}
    remember(ids,out);close();refresh();toast('已生成这套搭配的写实试穿照')
   }catch(e){
    if(!shared())return;
    status.textContent=/[一-龥]/.test(e.message)?e.message:'没有收到完整图片，请检查本机服务与网络。';
    tip.textContent='当前试穿效果已保留。重新提交会再次发送这些资料并使用 API 额度。';
    $('.lab-progress').hidden=true;
    submit.textContent='同意重新提交';submit.disabled=false;select.disabled=false;back.textContent='返回试衣间'
   }finally{if(run===controller)run=null}
  }
 }
 return {clear,render,display,label,cancel,get service(){return AIService.info('model')}}
})();
