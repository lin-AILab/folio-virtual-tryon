'use strict';
// A profile and its full photograph live in page memory until cleared or reloaded.
const PersonalModel=(()=>{
 let saved=null,entry=null,wearing=false;
 const has=()=>!!saved;
 const using=gender=>!!saved&&wearing&&saved.gender===!!gender;
 const clear=()=>{PhotoLab.clear();saved=null;wearing=false;entry=null};
 const gender=()=>saved?.gender;
 const enable=on=>wearing=!!on&&!!saved;
 const render=(canvas,ids)=>PhotoLab.display(canvas,saved,ids);
 const generate=(ids,refresh)=>PhotoLab.render(saved,ids.slice(),refresh);
 function fittingGuide(){
  return `<svg viewBox="0 0 240 414" class="pf-tape" aria-hidden="true">
    <g fill="#e6ded2" stroke="#998777" stroke-width="1" stroke-linejoin="round">
    <path d="M119 15c-22 0-22 23-17 34l8 12-1 8-29 10q-8 3-9 20l-8 60-12 44 1 21 4 4 6-14 8-7-3-8 16-46 7-34 8 40q-14 29-13 57l10 76 6 82-9 14 2 6 18-3 2-18 2-72 4-72 4 72 2 72 2 18 18 3 2-6-9-14 6-82 10-76q1-28-13-57l8-40 7 34 16 46-3 8 8 7 6 14 4-4 1-21-12-44-8-60q-1-17-9-20l-29-10-1-8 8-12c5-11 5-34-19-34Z"/>
    </g><g fill="none" stroke="#887665" opacity=".58" stroke-dasharray="2 4">
    <path d="M120 4v403M27 15h181M31 393h177M30 218h189M52 288h132"/></g>
    <g stroke-width="1.5" fill="none" stroke="#88414a">
     <path data-size="0" d="M31 15v378m-4 0h8M27 15h8"/><path data-size="1" d="M78 86h84m0-5v10M78 81v10"/>
     <ellipse data-size="2" cx="120" cy="114" rx="34" ry="5"/><ellipse data-size="3" cx="120" cy="154" rx="24" ry="4"/>
     <ellipse data-size="4" cx="120" cy="196" rx="36" ry="5"/><path data-size="5" d="M121 218v175m-5 0h10m-10-175h10"/>
    </g></svg>`
 }
 function setup(container,draft,options){
  if(!draft.started){
   draft.started=true;draft.params=saved?.params||null;
   draft.values=saved?.values.slice()||Array(6).fill(null);
   draft.checked=!!saved;if(saved)draft.photo={im:saved.original};
   if(saved&&!options.ids.length)draft.gender=saved.gender;
  }
  const fields=BodyFit.fields;
  container.innerHTML=`<section class="pf pf-seven" aria-label="我的个人模特">
   <div class="pf-head">
    <button type="button" data-st="cancel" class="pf-back">${icon('back',17)} 返回试衣间</button>
    <div class="pf-title">
     <h1>${saved?'编辑我的模特':'创建个人模特'}</h1>
     <div class="pf-method"><button type="button" data-st="method:model" aria-pressed="true">${icon('hanger',17)} 个人模特</button><button type="button" data-st="method:manual" aria-pressed="false">${icon('layers',17)} 手动叠图</button></div>
    </div>
   </div>
   <form class="pf-layout" novalidate autocomplete="off">
    <section class="pf-upload">
     <div class="pf-row"><h2>正面全身照</h2><span class="pf-stamp">01</span></div>
     <input type="file" accept="image/jpeg,image/png,image/webp" hidden id="st-file" aria-label="选择正面全身照">
     <div class="pf-drop">
      <div class="pf-empty">
       <div class="pf-icon">${icon('camera',28)}</div>
       <strong>上传我的全身照</strong>
       <small>单人正面站立，头顶和双脚拍全</small>
       <button type="button" data-st="photo" class="pf-pick">${icon('upload',16)} 选择照片</button>
       <small>可拖入 JPG、PNG、WebP<br>文件不超过 10 MB</small>
      </div>
      <img class="pf-original" hidden alt="本次选择的全身照">
      <div class="pf-verified" hidden>${icon('check',25)}<strong>已读取全身特征</strong><small>已保留本次上传的照片</small></div>
      <div class="pf-photo-buttons" hidden><button type="button" data-st="photo">${icon('rotate',14)} 重选</button><button type="button" data-st="remove" aria-label="移除照片">${icon('close',16)}</button></div>
     </div>
     <p class="pf-status" role="status"><span></span> <button type="button" data-st="retry-models" hidden><u>重新加载</u></button></p>
    </section>
    <section class="pf-body">
     <div class="pf-row"><h2>身材数据</h2><span class="pf-stamp">02</span></div>
     <div class="pf-row pf-sub"><span>必填 · 厘米</span><span id="pf-count" aria-live="polite"></span><button type="button" data-st="reset" disabled>清空</button></div>
     <div class="pf-progress" aria-hidden="true"><span></span></div>
     <div class="pf-fields">${fields.map(([label,min,max,desc],i)=>`<div class="pf-field">
      <label for="pf-value-${i}">${label}</label>
      <span id="pf-help-${i}">${desc}</span>
      <input id="pf-value-${i}" type="number" inputmode="decimal" enterkeyhint="${i===fields.length-1?'done':'next'}" min="${min}" max="${max}" step="0.1" placeholder="填写" required aria-label="${label}（厘米）" aria-describedby="pf-help-${i} pf-guide">
     </div>`).join('')}</div>
     <p id="pf-hint"></p>
     <p id="pf-guide" role="status"></p>
     <button type="submit" class="pf-create" data-st="generate" disabled>${saved?'更新并试穿':'创建并试穿'} ${icon('arrow',18)}</button>
     <small class="pf-privacy">${icon('lock',14)} 本机预览，刷新后清除照片和尺寸。</small>
    </section>
    <section class="pf-view">
     <div class="pf-row"><h2>模特预览</h2><div class="pf-pair" role="group" aria-label="试穿系列"><button type="button" data-st="sex:0">女装</button><button type="button" data-st="sex:1">男装</button></div></div>
     <div class="pf-stage">${fittingGuide()}<canvas class="pf-model" hidden width="880" height="2048" role="img" aria-label="生成的个人模特"></canvas>
      <span class="pf-badge">测量示意</span>
      <button type="button" data-st="enlarge" hidden aria-label="放大查看模特预览">${icon('expand',17)}</button>
     </div>
     <p class="pf-note">按照片和六项尺寸即时预览。写实生成在试衣间另行确认。</p>
    </section>
    <div class="pf-feedback" role="status"></div>
   </form>
   <dialog class="pf-zoom" aria-label="个人模特预览">
    <div class="pf-row"><h2>即时试穿</h2><button type="button" data-st="collapse" aria-label="关闭预览">${icon('close',21)}</button></div>
    <canvas width="880" height="2048" role="img" aria-label="放大的个人模特"></canvas>
   </dialog>
  </section>`;
  const root=container.querySelector('.pf'),q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
  const drop=q('.pf-drop'),status=q('.pf-status'),photo=q('.pf-original'),model=q('.pf-model'),fieldsUI=all('.pf-field input'),ok=q('.pf-create'),guide=q('#pf-guide');
  const hint=q('#pf-hint'),resetBtn=q('[data-st="reset"]'),zoom=q('.pf-zoom');
  let closed=false,busy=false,issue='',generation=0,frame=0,ready=false,ids=[],pending;
  let previousValues=null,artIssue='';
  const alive=()=>!closed&&root.isConnected;
  const validate=()=>{
   const vs=draft.values;
   for(let i=0;i<6;i++){
    if(vs[i]===null)continue;
    const [name,min,max]=fields[i];
    if(!Number.isFinite(vs[i])||vs[i]<min||vs[i]>max||Math.abs(vs[i]*10-Math.round(vs[i]*10))>1e-5)return [i,name+'请填 '+min+' 至 '+max+' 厘米，最多一位小数。']
   }
   if(vs.includes(null))return null;
   return BodyFit.check(vs)
  };
  if(window.FolioDemo)q('.pf-note').textContent='照片与尺寸仅在此页面处理。可在试衣间查看写实示例。';
  else PhotoLab.service.then(api=>{if(alive()){
    q('.pf-note').textContent=api?.ready?'按照片与尺寸即时预览。写实生成需另外确认发送照片。':'按照片与尺寸即时预览。写实生成需先连接服务。';
  }});
  let loading=null,recognition='loading';
  function prepareRecognition(){
   if(loading)return loading;
   if(recognition==='ready')return Promise.resolve(true);
   recognition='loading';displayStatus();
   loading=FolioRecognition.prepare().then(()=>true,()=>false).then(success=>{
    loading=null;
    recognition=success?'ready':'failed';
    if(alive())displayStatus();
    return success
   });
   return loading
  }
  function displayStatus(){
   const failed=recognition==='failed';
   status.classList.toggle('pf-error',failed||!!issue);
   status.querySelector('button').hidden=!failed;
   status.querySelector('span').textContent=failed?'本机识别组件未能加载，请检查网络或本地文件。':
    issue||(recognition==='loading'?'正在加载本机识别组件，可先填写尺寸。':
     busy?'正在本机识别全身轮廓，请稍候…':
     draft.checked?'已识别全身照，可修改尺寸或重选照片。':
     '头顶和双脚拍全，双臂自然垂放，避免遮挡面部。');
  }
  function display(){
   const valid=!!draft.params&&draft.checked,original=draft.photo?.im||pending;
   const shown=!!original;
   q('.pf-empty').hidden=shown||valid;
   q('.pf-verified').hidden=!valid||shown;
   photo.hidden=!shown;if(shown&&photo.src!==original.src)photo.src=original.src;
   if(!shown)photo.removeAttribute('src');
   q('.pf-photo-buttons').hidden=!shown&&!valid;
    drop.classList.toggle('is-busy',busy);
    drop.setAttribute('aria-busy',String(busy));
    displayStatus();
   all('[data-st^="sex:"]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===+draft.gender)));
   const problem=validate(),count=draft.values.filter(x=>x!==null).length;
    q('#pf-count').textContent='已填 '+count+' / 6';
    q('.pf-progress span').style.width=count/6*100+'%';
    resetBtn.disabled=!count&&!previousValues;
    resetBtn.textContent=previousValues?'撤销清空':'清空';
    const problemIndex=problem?.[0],editing=fieldsUI[problemIndex];
    // Allow an incomplete first digit while the user is still typing.
    const waiting=editing&&document.activeElement===editing&&draft.values[problemIndex]<fields[problemIndex][1]&&editing.value.length<fields[problemIndex][1].toString().length;
    guide.classList.toggle('pf-error',!!artIssue||!!problem&&!waiting);
    fieldsUI.forEach((input,i)=>input.setAttribute('aria-invalid',String(!waiting&&problemIndex===i)));
    guide.textContent=artIssue||(!waiting&&problem?.[1])||(count<6?'按实际尺寸填写，最多保留一位小数。':busy?'正在读取照片…':!valid?'请选择清晰的正面全身照。':!ready?'正在加载试穿单品…':waiting?'请继续填写尺寸。':'已生成即时预览，效果仅供参考。');
   const canDraw=valid&&!busy&&!issue&&!problem&&count===6&&ready;
   ok.disabled=true;
   model.hidden=!canDraw;
    q('[data-st="enlarge"]').hidden=true;
    q('.pf-tape').style.display=canDraw?'none':'block';
   q('.pf-badge').textContent=canDraw?'即时试穿':'测量示意';
   ids=window.personalOutfit(options.ids,draft.gender);
   const feedback=q('.pf-feedback');
    feedback.textContent=options.omitted||options.ids.some(id=>!ids.includes(id))?'部分款式无法用于这个系列，已换成可试穿款。原搭配可在手动叠图中查看。':'';
   feedback.hidden=!feedback.textContent;
   cancelAnimationFrame(frame);
   if(canDraw)frame=requestAnimationFrame(()=>{
    if(!alive())return;
    try{
     Figure.draw(model,draft,ids);ok.disabled=false;q('[data-st="enlarge"]').hidden=false;
    }catch(e){
     console.error(e);guide.textContent='衣物未能绘制，请重新选择系列。';
    }
   });
  }
  function reset(){
   if(previousValues){draft.values=previousValues;previousValues=null}
   else{previousValues=draft.values.slice();draft.values=Array(6).fill(null)}
   fieldsUI.forEach((el,i)=>el.value=draft.values[i]??'');display();
  }
  function remove(){
   generation++;pending=null;draft.photo=null;draft.params=null;draft.checked=false;issue='';busy=false;display()
  }
  async function decode(file,token){
    if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||!file.size||file.size>10485760)throw Error('请选择 10 MB 以内的 JPG、PNG 或 WebP 照片。');
    const url=URL.createObjectURL(file);
    let im=new Image();im.src=url;
    try{await im.decode()}catch{throw Error('照片读取失败，请换一张照片。')}finally{URL.revokeObjectURL(url)}
    if(token!==generation||!alive())return;
    const c=document.createElement('canvas'),k=Math.min(1,1920/Math.max(im.width,im.height));
    c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    im=new Image();im.src=c.toDataURL('image/png');await im.decode();
    return im
  }
  async function read(file,retryImage=null){
   if(!file&&!retryImage)return;
   const token=++generation;
   busy=true;pending=retryImage;issue='';draft.params=null;draft.photo=null;draft.checked=false;display();
   try{
    const im=retryImage||await decode(file,token);
    if(token!==generation||!alive())return;
    pending=im;display();
    // Keep the decoded photo in this form for a retry, never in the loader.
    if(!await prepareRecognition()||token!==generation||!alive())return;
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    if(token!==generation||!alive())return;
    const skeleton=await Posture.scan(im);
    if(token!==generation||!alive())return;
    const face=await PhotoFrame.extract(im,skeleton);
    const material=await SkinSurface.prepare(im,skeleton,face);
    delete face.classMask;
    if(token!==generation||!alive())return;
    draft.params=Figure.capture(skeleton,face,material);
    draft.photo={im};draft.checked=true;pending=null;
   }catch(e){
    if(token!==generation||!alive())return;
    const message=e.message||'';
    issue=/[一-龥]/.test(message)?message:'未能识别完整人像，请换一张正面全身照。';
    pending=null;draft.photo=null;draft.params=null;draft.checked=false;
   }finally{
    if(token===generation&&alive()){busy=false;display()}
   }
  }
  fieldsUI.forEach((el,i)=>{
   el.value=draft.values[i]??'';
   el.onfocus=()=>{
    all('[data-size]').forEach((p,j)=>p.classList.toggle('focus',i===j));
    all('.pf-field').forEach((row,j)=>row.classList.toggle('is-focused',i===j));
    hint.textContent=fields[i][0]+' · '+fields[i][3]
   };
   el.onblur=()=>{
    hint.textContent='';
    if(validate())display()
   };
   el.onkeydown=e=>{
    if(e.key!=='Enter'||e.isComposing)return;
    e.preventDefault();
    if(i<fieldsUI.length-1)fieldsUI[i+1].focus();
    else el.blur()
   };
   el.oninput=()=>{previousValues=null;draft.values[i]=el.value===''?null:el.valueAsNumber;display()};
  });
  const fileInput=q('#st-file');
  fileInput.onchange=()=>read(fileInput.files[0]);
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('is-over')};
  drop.ondragleave=()=>drop.classList.remove('is-over');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('is-over');read(e.dataTransfer.files[0])};
  root.onclick=e=>{
   const btn=e.target.closest('[data-st]');if(!btn)return;
   const [cmd,n]=btn.dataset.st.split(':');
   switch(cmd){
    case 'cancel':options.cancel();break;
    case 'method':if(n==='manual')options.manual();break;
    case 'photo':fileInput.value='';fileInput.click();break;
    case 'remove':remove();break;
    case 'retry-models':if(pending)read(null,pending);else prepareRecognition();break;
    case 'reset':reset();break;
    case 'enlarge':{
     const preview=q('.pf-zoom canvas');
     preview.width=model.width;preview.height=model.height;preview.getContext('2d').drawImage(model,0,0);
     zoom.showModal();break
    }
    case 'collapse':zoom.close();break;
    case 'sex':draft.gender=!!+n;display();break;
   }
  };
  q('form').onsubmit=e=>{
   e.preventDefault();if(ok.disabled||!alive()||busy||!draft.checked||!draft.params||validate()||draft.values.includes(null))return;
   const unchanged=saved&&saved.params===draft.params&&saved.gender===draft.gender&&draft.values.every((v,i)=>v===saved.values[i]);
   if(!unchanged)PhotoLab.clear();
   saved={original:draft.photo.im,gender:draft.gender,params:draft.params,values:draft.values.slice()};
   entry={ids:ids.slice()};wearing=true;
   draft.photo=null;pending=null;photo.removeAttribute('src');fileInput.value='';
   options.commit();go('studio')
  };
  Promise.all(artSheets.map(i=>i.decode())).then(()=>{if(alive()){ready=true;display()}}).catch(()=>{if(alive()){artIssue='未能读取试穿衣物，请重新打开。';display()}});
  display();prepareRecognition();
  return ()=>{closed=true;generation++;pending=null;cancelAnimationFrame(frame)}
 }
 return {setup,has,using,render,generate,enable,gender,clear,takeEntry(){const e=entry;entry=null;return e}}
})();
