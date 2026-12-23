'use strict';
// These backgrounds are independent of any model, photo or measurements.
// Keep only a small, page-local gallery. Nothing is written to browser storage.
const SceneLab=(()=>{
 const examples=[
  ['海边落日','傍晚海边的白色露台，远处平静的海面映着橘杏色晚霞，夕阳从侧后方照进来，脚下是浅色石板。'],
  ['雨后街角','雨后的梧桐街角，奶油色咖啡店和深绿木门，路面微湿，柔和的阴天自然光，胶片街拍质感。'],
  ['白色美术馆','留白的现代美术馆，白色弧形墙面配浅灰水磨石地面，午后的阳光穿过高窗，斜向的光影落在墙角。'],
  ['山间木屋','山间木屋外的原木露台，远处松林与积雪山峰层层叠叠，清晨的冷色薄雾，侧面有温暖的阳光。']
 ];
 const recent=[];
 let picked=null,currentDialog=null,description='';
 const selected=()=>picked?.img;
 const close=()=>currentDialog?.close();
 function open(active,apply){
  if(window.FolioDemo)return window.FolioExample();
  if(currentDialog?.open)return;
  const dlg=document.createElement('dialog');
  currentDialog=dlg;
  const request=new AbortController();
  dlg.className='scene-lab';dlg.setAttribute('aria-labelledby','scene-heading');
  dlg.innerHTML=`<form>
   <div class="scene-bar"><span>FOLIO　/　试衣间</span><button type="button" data-scene-close aria-label="关闭">${icon('close',18)}</button></div>
   <h2 id="scene-heading">生成背景</h2>
   <div class="scene-gallery" hidden>
    <div class="scene-row"><strong>最近使用</strong><small>直接切换，不重复生成</small></div>
    <div class="scene-cards"></div>
   </div>
   <div class="scene-row"><label for="scene-prompt">场景描述</label><small data-scene-count></small></div>
   <textarea id="scene-prompt" required rows="3" maxlength="500" placeholder="例如，黄昏的海边露台，暖色夕阳和远处的海浪" aria-describedby="scene-privacy"></textarea>
   <div class="scene-examples">${examples.map(([title],i)=>`<button type="button" data-example="${i}">${title}</button>`).join('')}</div>
   <div class="scene-route" hidden>
    <div><span>背景生成</span><strong data-scene-service></strong></div>
    <div><span>接口地址</span><bdi data-scene-address></bdi></div>
    <div><span>模型名称</span><bdi data-scene-model></bdi></div>
   </div>
   <p id="scene-privacy">${icon('lock',15)}<span>只发送场景描述，不发送人物照片、穿搭或身材数据。</span></p>
   <p data-scene-status role="status" aria-live="polite">正在检查背景服务…</p>
   <div class="scene-progress" hidden></div>
   <div class="scene-footer">
    <button type="button" data-scene-back>返回试衣间</button>
    <a href="#ai" data-scene-config hidden>前往 AI 服务配置 ${icon('arrow',16)}</a>
    <button type="submit" data-scene-submit disabled>确认生成</button>
   </div>
  </form>`;
  document.body.append(dlg);
  const $=s=>dlg.querySelector(s);
  const prompt=$('#scene-prompt'),submit=$('[data-scene-submit]'),config=$('[data-scene-config]');
  const status=$('[data-scene-status]'),back=$('[data-scene-back]'),progress=$('.scene-progress');
  const alive=()=>dlg.open&&currentDialog===dlg&&!request.signal.aborted;
  let info=null,busy=false;
  function setStatus(text,error=false){
   status.classList.toggle('scene-alert',error);status.textContent=text
  }
  function choose(entry){
   if(!alive())return;
   picked=entry;dlg.close();apply()
  }
  if(recent.length){
   $('.scene-gallery').hidden=false;
   for(const [index,entry] of recent.entries()){
    const b=document.createElement('button'),img=new Image();
    b.type='button';b.dataset.recent=String(index);
    b.setAttribute('aria-label','切换背景，'+entry.prompt);b.title=entry.prompt;
    b.setAttribute('aria-pressed',String(active&&entry===picked));
    img.src=entry.img.src;img.alt='';b.append(img);
    b.onclick=()=>{description=entry.prompt;choose(entry)};
    $('.scene-cards').append(b)
   }
  }
  function update(){
   description=prompt.value;
   $('[data-scene-count]').textContent=description.length+' / 500';
   submit.disabled=busy||!info?.ready||!description.trim();
   for(const button of dlg.querySelectorAll('[data-example]')){
    button.disabled=busy;
    button.setAttribute('aria-pressed',String(examples[button.dataset.example][1]===description))
   }
   for(const button of dlg.querySelectorAll('[data-recent]'))button.disabled=busy;
   prompt.readOnly=busy;progress.hidden=!busy;
   back.textContent=busy?'停止等待':'返回试衣间';
   submit.textContent=busy?'正在生成…':'确认生成'
  }
  function unavailable(text){
   info=null;$('.scene-route').hidden=true;
   submit.hidden=true;config.hidden=false;setStatus(text,true);
  }
  prompt.value=description;prompt.oninput=update;
  for(const button of dlg.querySelectorAll('[data-example]')){
   button.onclick=()=>{prompt.value=examples[button.dataset.example][1];update();prompt.focus()}
  }
  back.onclick=$('[data-scene-close]').onclick=config.onclick=()=>dlg.close();
  dlg.onclose=()=>{
   request.abort();if(currentDialog===dlg)currentDialog=null;dlg.remove()
  };
  $('form').onsubmit=async e=>{
   e.preventDefault();
   if(!alive()||submit.disabled||!info?.ready||busy)return;
   const text=description.trim();
   if(!text||text.length>500)return;
   busy=true;update();
   setStatus('正在绘制空景。停止等待后，已经提交的请求仍可能计费。');
   try{
    // The server adds the standing-space and empty-scene composition guidance.
    const result=await AIService.generate('background',{prompt:text},info,request.signal);
    if(!alive())return;
    const src=result?.image;
    if(typeof src!=='string'||src.length>32*1024*1024||!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(src))
      throw Error('背景服务未返回可用的图片。');
    const img=new Image();img.src=src;
    try{await img.decode()}catch{throw Error('背景图无法读取，已保留原来的场景。')}
    if(!alive())return;
    const entry={img,prompt:text};recent.unshift(entry);recent.length=Math.min(recent.length,4);
    choose(entry);toast('背景已生成，可继续换装或下载穿搭图')
   }catch(error){
    if(!alive())return;
    busy=false;update();
    setStatus((error.message||'背景生成失败，原场景已保留。')+' 重新提交可能再次计费。',true);
    if(error.status===409){submit.hidden=true;config.hidden=false;setStatus(error.message||'配置已变更，请重新确认背景生成服务。',true)}
   }
  };
  update();dlg.showModal();
  (async()=>{
   if(location.protocol==='file:'){
    unavailable('离线版仅使用内置背景。请运行「打开AI服务配置.cmd」，在本机服务中配置背景模型。');return
   }
   try{
    const service=await AIService.info('background');
    if(!alive())return;
    if(!service?.ready){
     unavailable(service?.reason||'请先为背景生成选择可用的 API 和模型。');return
    }
    info=service;$('.scene-route').hidden=false;
    $('[data-scene-service]').textContent=info.name;
    $('[data-scene-address]').textContent=info.baseUrl;
    $('[data-scene-model]').textContent=info.model;
    const price=Number.isFinite(info.price)?'本次预估 ¥'+info.price+'，实际费用以服务商为准。':'生成将调用所选接口，可能产生费用。';
    setStatus(price);update();
   }catch(error){if(alive())unavailable(error.message||'暂时无法读取配置，请稍后重试。')}
  })()
 }
 return {open,selected,close}
})();
