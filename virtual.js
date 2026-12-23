'use strict';
(()=>{
 const bases=[16,19,22,25],mens=[40,43,46];
 const galleryW=[349,301,314,16,20,21,28,17,18,22,24,23,10,14,13,19,...fitCollections.filter(l=>l.gender==='女'&&![349,301,314].includes(l.id)).map(l=>l.id)].filter(n=>n<29||findLook(n)?.studioPhoto),galleryM=[11,318,325,25,26,27,...fitCollections.filter(l=>l.gender==='男'&&![11,318,325].includes(l.id)).map(l=>l.id)].filter(n=>n>=25&&n<28||findLook(n)?.studioPhoto);
 const catalog=[28,29,32,30,31,34,35,36,33,37,38,39,...Array.from({length:12},(_,i)=>16+i),...Array.from({length:9},(_,i)=>40+i)].map(findProduct);
 const section=id=>id>=40?Math.floor((id-40)/3):id>=32?4:id>=28?(id-28)%2:Math.floor((id-16)/3);
 const styledOutfit=ids=>presetMatch(ids)||PairFit.match(ids);
 const male=ids=>FreeWear.get(ids)?.gender??(styledOutfit(ids)?styledOutfit(ids).gender==='男':ids[0]>=40);
 const isSet=ids=>ids[0]>=32&&ids[0]<40;
 let outfit=bases.slice(),scene='plain',history=[],future=[],unmount;
 const savedGender=[bases.slice(),mens.slice()];
 let personalLast=null;
 const assets=Object.fromEntries(['model','slim','silk0','silk1','noir','silk2','white','gent', 'lake','night',...outfitSamples.map((_,i)=>'seasonfit'+i).filter(k=>issueAtlas[k])].map(key=>{
  const pic=new Image();pic.assetKey=key;return [key,pic];
 }));
 const photo=assets.model,legs=assets.slim;
 const plainCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 function pick(list,id){
   if(styledOutfit(list)||FreeWear.get(list))list=id>=40?mens:bases;
   if(id>=40){const prev=male(list)?list:styledOutfit(savedGender[1])?mens:savedGender[1];return prev.map((v,i)=>i===section(id)?id:v)}
   if(id>=32)return [id];
   if(id>=28){
     const pair=list[0]>=28&&list[0]<=31?list:id>=30?[30,31]:[28,29];
     return pair.map((n,i)=>i===section(id)?id:n)
   }
   const prev=list[0]<28?list:bases;
   return prev.map((n,i)=>i===section(id)?id:n)
 }
 const chooseIds=(ids,previous=outfit)=>styledOutfit(ids)?ids.slice():ids.filter(n=>Number.isInteger(n)&&n>=16&&n<=48).reduce(pick,previous);
 function selectLook(n){
   const ids=findLook(n)?.items;
   return ids&&ids.length?chooseIds(ids,bases):bases.slice()
 }
 function remember(next){
   if(!next||next.join()===outfit.join())return false;
   if(!FreeWear.get(outfit))savedGender[+male(outfit)]=outfit.slice();
   history.push(outfit);if(history.length>60)history.shift();future=[];outfit=next;
   return true
 }
 const sheet=document.createElement('canvas'),W=440,H=1024;
 sheet.width=W;sheet.height=H;
 const pixels=sheet.getContext('2d',{willReadFrequently:true});
 let poses;
 function samples(){
   if(poses)return poses;
   // Align the hands and the centre of the waist in each photograph.
   poses=[104,546,980].map((x,index)=>{
    pixels.clearRect(0,0,W,H);
    pixels.drawImage(photo,x,0,W,H,0,0,W,H);
    // Switch below each skirt's curved hem, leaving hair, hands and clothing
    // on the first exposure. Use the same narrow-leg source for every shoe.
    const seam=[583,579,581][index];
    pixels.save();
    pixels.beginPath();pixels.moveTo(119,seam-6);pixels.quadraticCurveTo(220,seam+7,319,seam-6);
    pixels.lineTo(309,600);pixels.lineTo(303,625);pixels.lineTo(298,656);pixels.lineTo(298,671);
    pixels.lineTo(315,722);pixels.lineTo(315,H);pixels.lineTo(115,H);pixels.closePath();pixels.clip();
    pixels.clearRect(0,0,W,H);
    pixels.drawImage(legs,x,0,W,H,0,0,W,H);
    pixels.restore();
    return pixels.getImageData(0,0,W,H).data;
   });
   return poses;
 }
 const sat=x=>x<0?0:x>1?1:x;
 const smooth=t=>(t=sat(t),t*t*(3-2*t));
 // Transfer the hem between poses. Warp only the upper part of the selected
 // skirt to meet the chosen knit. Preserve the model's head, wrists and boots.
 function renderFashion(out,chosen){
   const [t,s,f,b]=chosen.map((n,i)=>n-bases[i]), bank=samples();
   const g=out.getContext('2d'),layer=g.createImageData(W,H),data=layer.data;
   const waist=[393,363,391],hip=[79,68,79];
   const top=bank[t],skirt=bank[s],shoe=bank[f],bag=bank[b];
   for(let y=0;y<H;y++){
     const off=y*W*4;
     if(y<357||y>721){
       const src=y<357?top:shoe;
       data.set(src.subarray(off,off+W*4),off);continue
     }
     const start=waist[t], progress=sat((y-start)/(500-start));
     const half=hip[t]+(106-hip[t])*progress*(1.52-.52*progress);
     const shifty=(waist[s]-start+(s!==t?(s===0?4.2:1.6):0))*(1-progress);
     const stretch=(hip[s]-hip[t])*(1-progress);
     const knee=smooth((y-665)/55),wrist=smooth((y-512)/16);
     for(let x=0;x<W;x++){
       const dx=x-220,abs=Math.abs(dx),i=off+x*4, curve=4.8*(1-(abs/hip[t])**2);
       // Map the side seams between left and right sleeve without disturbing the arms.
       const edge=smooth((half+3-abs)/5);
       const skirtWeight=Math.max(wrist,edge*smooth((y-start-curve+1.5)/3));
       let A=top,ia=i,B=skirt,ib=i,k=skirtWeight;
       if(y<500&&k&&s!==t){
         const xx=x+dx/half*stretch;
         const yy=y+shifty;
         ib=(Math.round(yy)*W+Math.round(xx))*4;
       }
       if(y>512&&x>69+220){
         const bound=y<553?329:y<602?329-(y-553)*.53:303;
         const bw=smooth((x-bound+2)/4)*wrist;
         if(bw){A=y>525?skirt:top;ia=i;B=bag;ib=i;k=bw}
       }
       if(knee&&x<311){A=skirt;B=shoe;ia=i;ib=i;k=knee}
       if(k===0){data[i]=A[ia];data[i+1]=A[ia+1];data[i+2]=A[ia+2];data[i+3]=A[ia+3]}
       else if(k===1){data[i]=B[ib];data[i+1]=B[ib+1];data[i+2]=B[ib+2];data[i+3]=B[ib+3]}
       else{
         const u=(1-k)*A[ia+3],v=k*B[ib+3],alpha=u+v;
         if(alpha){for(let z=0;z<3;z++)data[i+z]=(u*A[ia+z]+v*B[ib+z])/alpha;data[i+3]=alpha}
       }
     }
   }
   g.putImageData(layer,0,0);
   out.dataset.items=chosen.join('-');
   out.setAttribute('aria-label',chosen.map(id=>findProduct(id).name).join('、'));
 }
 // Anchor table stores the horizontal centre of each pose, its eye line
 // and the distance between the eyes in a common 1024px coordinate space.
 const fronts={
  28:['silk0',310,311,88,34],30:['silk0',766,765,88,34],
  32:['silk0',1225,1224,88,34],33:['noir',313,306,92,34],
  34:['silk1',768,766,92,33],35:['silk1',1217,1215,91,33],
  36:['silk2',301,298,92,34],37:['silk2',767,766,92,34],
  38:['silk2',1239,1236,92,34],39:['white',342,341,92,34]
 };
 function photoOutfit(out,ids){
   const paired=PairFit.match(ids);
   if(paired&&paired.top!==paired.bottom)return PairFit.draw(out,paired,photoOutfit);
   const anchor=unalignedOutfit(out,ids);
   return window.alignModel?window.alignModel(out,anchor,male(ids),ids):anchor;
 }
 window.mixReady=ids=>!!ids?.length&&(!!styledOutfit(ids)||ids.every(i=>i>=16&&i<=48));
 window.forMyPhoto=id=>{
   const g=id>=40&&id<=48||id>=201&&findProduct(id).gender==='男';
   const prev=PersonalModel.using(g)&&male(outfit)===g?outfit:g?mens:bases;
   return (prev.includes(id)?prev:FreeWear.choose(prev,id,g)).join('-')
 };
 window.personalOutfit=(ids,gender)=>{
   const base=gender?mens:bases;
   if(FreeWear.get(ids)?.gender===gender)return FreeWear.get(ids).ids.slice();
   const chosen=window.mixReady(ids)?chooseIds(ids,base):null;
   return chosen&&male(chosen)===!!gender?chosen:(male(outfit)===!!gender?outfit:savedGender[+gender]).slice()
 };
 function unalignedOutfit(out,ids){
   const t=ids[0],s=ids[1],g=out.getContext('2d');
   g.clearRect(0,0,W,H);
   const sample=presetMatch(ids);
   if(sample)return drawCollectionLook(out,sample,assets);
   if(t>=40){
     renderGent(out,ids,assets.gent);
     return [220,77.5,32.5]
   }
   if(t<28){
     renderFashion(out,ids);return [[217,91,34],[213,91,34],[214,91,34]][t-16];
   }
   const [name,center,face,y,dist]=fronts[t],base=assets[name],scale=base.height/H;
   g.imageSmoothingQuality='high';
   const draw=(x)=>g.drawImage(base,(x-220)*scale,0,W*scale,H*scale,0,0,W,H);
   draw(center);
   if((t===28&&s===31)||(t===30&&s===29)){
     // Keep the selected blouse's sleeves, swap the garment panel and legs.
     const silk=t===30,srcX=silk?310:766;
     const waist=silk?365:378,from=silk?378:365;
     g.save();g.beginPath();g.moveTo(158,waist);
     g.quadraticCurveTo(220,waist+7,282,waist);
     g.bezierCurveTo(296,405,322,440,326,495);
     g.lineTo(392,528);g.lineTo(410,H);g.lineTo(20,H);
     g.lineTo(51,528);g.lineTo(114,495);g.bezierCurveTo(120,440,144,405,158,waist);
     g.clip();g.clearRect(0,0,W,H);
     g.drawImage(base,srcX-220,from,W,510-from,0,waist,W,510-waist);
     g.drawImage(base,srcX-220,510,W,H-510,0,510,W,H-510);
     g.restore()
   }
   return [220+face-center,y,dist];
 }
 function modelDraw(canvas,ids){
   const custom=PersonalModel.using(male(ids));
   if(custom){
     PersonalModel.render(canvas,ids)
   }else{
     if(canvas.width!==W){canvas.width=W;canvas.height=H}
     photoOutfit(canvas,ids);
     BodyFit.apply(canvas,male(ids))
   }
   canvas.dataset.items=ids.join('-');canvas.dataset.personal=String(custom);
   canvas.setAttribute('aria-label',(custom?'我的模特':male(ids)?'男模':'女模')+' · '+ids.map(id=>findProduct(id).name).join('、'))
 }
 const usable=FolioFit.available;
 const sum=items=>items.filter(usable).reduce((n,p)=>n+p.price,0);
 const fits=ids=>sum(ids.map(findProduct));
 const cost=ids=>{
  const count=ids.filter(n=>usable(findProduct(n))).length;
  return !count?'暂时无货':(count<ids.length?'可购 '+count+' 件 · ':'')+money(fits(ids))
 };
 // Only the current outfit should be on the critical path to the mirror.
 const decoded=new WeakSet(),loading=new WeakMap();
 function loadSheet(img){
   if(decoded.has(img))return;
   if(!loading.has(img)){
     if(img.assetKey){
       img.fetchPriority='high';
       if(!img.src)img.src=issueAtlas[img.assetKey]||liveAtlas[img.assetKey];
     }
     loading.set(img,img.decode().then(()=>decoded.add(img)).catch(err=>{
       if(img.assetKey)img.removeAttribute('src');
       throw err
     }).finally(()=>loading.delete(img)));
   }
   return loading.get(img)
 }
 function currentSheets(ids){
   if(PersonalModel.using(male(ids)))return [...artSheets];
   const pair=PairFit.match(ids),sample=presetMatch(ids);
   if(pair)return [pair.top,pair.bottom].map(t=>assets[t.look.studioPhoto[0]]);
   if(sample)return [assets[sample.studioPhoto[0]]];
   if(ids[0]>=40)return [assets.gent];
   return ids[0]<28?[photo,legs]:[assets[fronts[ids[0]][0]]]
 }
 const warm=e=>{
   if(e.target.closest?.('a[href="#studio"]')&&!FreeWear.get(outfit))
     Promise.all(currentSheets(outfit).map(loadSheet)).catch(()=>{});
 };
 document.addEventListener('pointerover',warm,{passive:true});
 document.addEventListener('focusin',warm);
 // Only item ids survive a route change. Preview pixels stay inside the open mirror.
 const standardHistory=[];
 const thumb=p=>imgSlot(p.name+' · 单品图',p.tone,p.img,p.id);
 const action=(key,label,name,size=19)=>`<button type="button" data-v="${key}" title="${label}" aria-label="${label}">${icon(name,size)}</button>`;
 function advice(){
   if(FreeWear.get(outfit))return '可以单独换上装、下装和鞋履，再点已选的外套或配饰即可取下。';
   if(presetMatch(outfit)){
     const l=presetMatch(outfit);
     return '整套试穿，可分件购买。'+l.desc.split('。')[0]+'。'
   }
   if(PairFit.match(outfit))return '上下装已重新搭配。鞋履和配饰随对应单品一起切换，可分开选购。';
   if(male(outfit))return ['皮夹克敞开穿，留一道白色内搭。','针织领口松开一颗扣子，肩线更放松。','浅蓝衬衫收进裤腰，露出完整腰线。'][outfit[0]-40]+['深色牛仔适合夜景。','浅色牛仔适合湖边日光。','深蓝西裤适合通勤。'][outfit[1]-43];
   if(isSet(outfit))return season.find(l=>l.items[0]===outfit[0]).desc;
   if(outfit[0]>=28)return (outfit[0]===28?'把领带留在衬衣外，白色衬衣收进裙腰。':'缎面有柔和光泽，适合搭配细金饰。')+(outfit[1]===29?'格纹百褶裙配短袜更轻快。':'黑色包臀裙配尖头鞋，线条利落。');
   const [t,s,f,b]=outfit;
   return [
    t===16?'一字领露出锁骨，配一对小耳圈就够了。':t===17?'把高领衫下摆收进裙腰，拉长下半身比例。':'把开衫当上衣穿，金扣点亮领口。',
    f===23?'配双短袜，让鞋口露一点白。':s===20?'用长靴平衡浅牛仔的轻盈感。':f-22===b-25?'手袋和长靴同色，整身更利落。':'短裙配长靴，留一点膝上的空白。'
   ].join('');
 }
 function capture(canvas,forShare=false,place=scene){
   const file=forShare==='preview'?plainCanvas(576,972):forShare==='panel'?plainCanvas(1280,2160):plainCanvas(forShare?1600:2160,forShare?2000:3840),g=file.getContext('2d');
   const w=file.width,h=file.height,cx=w/2;
   g.imageSmoothingQuality='high';
   g.fillStyle='#eeece8';g.fillRect(0,0,w,h);
   if(place!=='plain'){
     const bg=place==='custom'?SceneLab.selected():assets[place],k=Math.max(w/bg.width,h/bg.height);
     if(bg.naturalWidth)g.drawImage(bg,(w-bg.width*k)/2,(h-bg.height*k)*.62,bg.width*k,bg.height*k)
   }else{
     g.fillStyle='#fffefa';g.beginPath();g.ellipse(cx,h*.894,h*.245,h*.034,0,0,Math.PI*2);g.fill()
   }
   g.save();g.translate(cx,h*.897);g.scale(1,.11);
   const rad=h*.16,gradient=g.createRadialGradient(0,0,0,0,0,rad);
   gradient.addColorStop(0,'#2c201b85');gradient.addColorStop(1,'#30221700');
   g.fillStyle=gradient;g.fillRect(-rad,-rad,rad*2,rad*2);g.restore();
   const ch=h*.85,cw=ch*W/H;
   if(place==='night')g.filter='brightness(.88) contrast(1.04) sepia(.13)';
   if(place==='lake')g.filter='brightness(1.035) saturate(1.04)';
   g.drawImage(canvas,cx-cw/2,.055*h,cw,ch);
   g.filter='none';
   if(!forShare){
     g.fillStyle=place==='plain'?'#211e1c':'#fff';g.shadowColor='#0003';g.shadowBlur=10;
     g.font='96px Georgia';g.fillText('FOLIO',106,161);
     g.font='54px Microsoft YaHei';g.textAlign='center';
     g.fillText(outfit.map(id=>findProduct(id).name).join('   ·   '),cx,h*.966,w*.88)
   }
   return file
 }
 function downloadLook(canvas){
   const a=document.createElement('a');a.download='穿搭-'+({plain:'影棚',night:'街夜',lake:'湖畔',custom:'自选背景'})[scene]+'-'+outfit.join('-')+'.jpg';
   a.href=capture(canvas).toDataURL('image/jpeg',.97);a.click()
 }
 window.usingMaleModel=()=>male(outfit);
 window.modelLeave=()=>{unmount?.();unmount=null;window.folioRoomState=null};
 window.modelPage=(sub,id,returning)=>{
   if(!sub){const entry=PersonalModel.takeEntry();if(entry)remember(entry.ids);}
   const root=document.getElementById('main');
   let tab=-1,store='',query='',zoom=1,dx=0,dy=0,drag,done=false,ready=false;
   if(sub==='fit'&&+id>=16&&+id<=48){
     window.studioPage('product',String(+id));return;
   }
   if(returning&&(!returning.personal||PersonalModel.has())){
     PersonalModel.enable(returning.personal);
     outfit=returning.outfit.slice();scene=returning.scene==='custom'&&!SceneLab.selected()?'plain':returning.scene;
   }else{
     if(sub==='model'&&+id>=16&&+id<=48&&Number.isInteger(+id))remember(pick(outfit,+id));
     if(sub==='model'&&(/^set(10|13|14|1[6-9]|2[0-8])$/.test(id)||(/^set\d+$/.test(id)&&findLook(+id.slice(3))?.studioPhoto)))remember(selectLook(+id.slice(3)));
   }
   if(presetMatch(outfit))tab=5;
   else if(PairFit.match(outfit))tab=0;
   let gender=male(outfit),cancelBody=null,recIndex=0,editorial=[];
   const categories=['上装','下装','鞋履','配饰','整套','造型','外套'];
   const own=()=>PersonalModel.using(gender);
   const slotFor=id=>own()?FreeWear.tab(id):section(id);
   const available=()=>catalog.filter(p=>(p.id>=40)===gender).concat(own()?FreeWear.collection(gender):[]);
   const categoryFor=id=>own()?categories[slotFor(id)]:id>=201||id===11||id===5||id===12?'造型':categories[section(id)];
   const productsForFit=()=>fitCollections.filter(l=>(l.gender==='男')===gender);
   const tabBar=()=>[[-1,'全部'],[5,'造型'],...(own()?[0,1,6,2,3,...(gender?[]:[4])]:[0,1,2,...(gender?[]:[3,4])]).map(i=>[i,!own()&&i===3?'包袋':categories[i]])].map(([i,name])=>`<button data-tab="${i}">${name}</button>`).join('');
   const storeOptions=()=>'<option value="">全部店铺</option>'+[...new Set([...available(),...productsForFit().flatMap(l=>l.items.map(findProduct))].map(n=>n.shop))].map(n=>`<option>${esc(n)}</option>`).join('');
   function recommend(){
      const pool=gender?galleryM:galleryW;
      const hasNext=pool.length>3;
      editorial=[0,1,2].map((_,i)=>pool[(recIndex+i)%pool.length]);
      $('.vr-recs').innerHTML=`<div class="vr-heading">${hasNext?`<button data-v="next">换一组 ${icon('rotate',14)}</button>`:`<a href="#discover">发现更多 ${icon('right',14)}</a>`}</div>
       <div class="vr-looks">${editorial.map(n=>{
          const l=findLook(n),label=({10:'学院日常',14:'轻松出街',13:'酒红复古'})[n]||l.en;
          return `<button data-look="${n}" aria-label="试穿${label}"><span>${imgSlot(l.title+' · 穿搭示例',l.tone)}</span><b>${label}</b></button>`;
       }).join('')}</div>`;mark();
   }
   const handset=matchMedia('(max-width: 800px), (max-width: 1050px) and (orientation: portrait), (max-width: 1050px) and (max-height: 500px)');
   const edge=FolioFit.back();
   const lastHref=edge&&!edge.href.startsWith('#studio')?edge:null;
   const tabNames=['单品','搭配','记录','灵感'];
   root.innerHTML=`<section class="vr" aria-label="虚拟试衣间">
    <div class="vr-pair">
     <aside class="vr-shop" aria-label="商品挑选">
      <div class="vr-heading"><h1>挑选单品</h1><a href="#studio/photo" class="vr-tryme">${icon('camera',16)} 创建个人模特</a></div>
      <div class="vr-tools"><label>${icon('search',16)}<input type="search" placeholder="搜索单品或风格" maxlength="30" aria-label="搜索试穿单品"></label>
      <select aria-label="筛选店铺">${storeOptions()}</select></div>
      <div class="vr-tabs" role="group" aria-label="单品分类">${tabBar()}</div>
      <div class="vr-grid"></div>
      <div class="vr-shopfoot">${lastHref?`<a data-origin-back href="${esc(lastHref.href)}">${icon('left',14)}${esc(lastHref.label)}</a>`:''}<span></span><button data-v="layers" title="在这套搭配上继续叠加单品">${icon('layers',15)} 自由叠搭</button><a href="#shop">逛商城 ${icon('arrow',14)}</a></div>
     </aside>
     <section class="vr-stage" aria-label="试衣镜">
      <div class="vr-view"><div class="vr-back"></div><div class="vr-turn"></div><div class="vr-surface"><canvas width="440" height="1024" role="img"></canvas><canvas width="440" height="1024" aria-hidden="true"></canvas><i></i></div></div>
      <div class="vr-wait" role="status"><span>FOLIO</span>正在准备试衣镜</div>
      <div class="vr-settings">
        <div class="vr-mode" role="group" aria-label="切换模特"><button data-gender="0">女模</button><button data-gender="1">男模</button><button data-v="mine" hidden>我的模特</button></div>
        <div class="vr-tools-top">
         <button data-v="measure" class="bf-start" aria-haspopup="dialog" disabled>${BodyFit.ruler} 调身形</button>
         ${action('focus','沉浸试穿','focus',19)}
        </div>
      </div>
      <button data-v="fold-left" class="vr-fold" title="收起单品栏" aria-label="收起单品栏">${icon('left',15)}</button>
      <button data-v="fold-right" class="vr-fold" title="收起搭配栏" aria-label="收起搭配栏">${icon('right',15)}</button>
      <div class="vr-rail">${action('in','放大','plus')}${action('out','缩小','minus')}${action('reset','还原视图','expand')}<i></i>${action('undo','撤销换装','undo')}${action('redo','重做换装','redo')}<i></i>${action('save','下载 4K 穿搭图','upload')}</div>
      <div class="vr-caption" role="status" aria-live="polite"></div><button class="vr-render" type="button" data-v="render" hidden></button>
      <div class="vr-current" aria-label="模特身上的单品"></div>
      <div class="vr-places">
        <div class="vr-mode" role="group" aria-label="切换试衣背景">
          <button data-scene="plain"><i></i>影棚</button><button data-scene="lake"><i></i>湖畔</button><button data-scene="night"><i></i>夜街</button>
          <button type="button" data-v="background" class="vr-create-bg" aria-label="${window.FolioDemo?'写实示例':'生成背景'}" aria-haspopup="dialog">${icon('star',15)}${window.FolioDemo?'<span>写实</span>示例':'<span>生成</span>背景'}</button>
        </div>
        <button class="vr-compare" data-v="trio">${icon('layers',15)}三景对比</button>
      </div>
     </section>
    </div>
    <aside class="vr-info" aria-label="搭配清单和灵感">
      <div class="vr-bill"></div>
      <section class="vr-bottom">
       <div class="vr-subtabs"><button data-v="suggestions" aria-pressed="true">灵感推荐</button><button data-v="recents" aria-pressed="false">试穿记录</button></div>
       <section class="vr-recs"></section>
       <section class="vr-history" hidden></section>
      </section>
    </aside>
    <section class="vr-grip" aria-label="调整商品面板">
      <button class="vr-lip" data-v="resize" aria-label="切换面板高度"><i></i></button>
      <div class="vr-mtabs">${tabNames.map((t,i)=>`<button data-pane="${i}">${t}</button>`).join('')}</div>
      <div class="vr-quick">${action('filter','搜索或筛选单品','search',17)}${action('height','展开面板','up',17)}</div>
    </section>
    <div class="vr-mobile">
      <a href="#studio/photo">创建个人模特</a>
      <button type="button" data-v="share">${icon('share',17)} 发布</button>
      <button data-v="buy"></button>
    </div>
    <dialog class="vr-dialog" aria-label="选择单品和尺码"></dialog>
   </section>`;
   const stage=root.querySelector('.vr'),$=sel=>stage.querySelector(sel),all=sel=>Array.from(stage.querySelectorAll(sel));
   const viewport=$('.vr-stage'),surface=$('.vr-surface'),[canvas,before]=all('canvas'),grid=$('.vr-grid'),input=$('input'),select=$('select'),dlg=$('dialog');
   const usersChoice=key=>$('[data-v="'+key+'"]');
   const motion=matchMedia('(prefers-reduced-motion:reduce)');
   const controller=new AbortController();
   const rail=$('.vr-grip');
   const shots=[];
   const keyFor=ids=>ids.join('-');
   let pane=returning?.pane||0,sheet=returning?.sheet||'mid';
   let showHistory=!!returning?.showHistory;
   if(returning&&own()===returning.personal&&$('.vr-tabs [data-tab="'+returning.tab+'"]')){
     tab=returning.tab;input.value=query=returning.query;
     select.value=returning.store;store=select.value;
   }
   window.folioRoomState=()=>({outfit:outfit.slice(),scene,personal:own(),tab,query,store,pane,sheet,showHistory,top:grid.scrollTop,left:grid.scrollLeft});
   unmount=()=>{done=true;controller.abort();SceneLab.close();PhotoLab.cancel();cancelBody?.();dlg.close();if(document.activeElement===input)input.blur()};
   function showDrawer(next=pane,height=sheet){
     pane=next;sheet=height;
     stage.dataset.pane=String(pane);stage.dataset.sheet=sheet;
     all('button[data-pane]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.pane===pane)));
     usersChoice('height').innerHTML=icon(sheet==='high'?'down':'up',18);
     const label=sheet==='high'?'收起面板':'展开面板';
     usersChoice('height').title=label;usersChoice('height').setAttribute('aria-label',label);
     usersChoice('resize').setAttribute('aria-expanded',String(sheet!=='low'));
     if(handset.matches){
       stage.classList.toggle('is-focus',sheet==='low');
       usersChoice('focus').setAttribute('aria-pressed',String(sheet==='low'));
     }
     syncHistory();
   }
   function syncHistory(){
     const visible=handset.matches?pane===2:showHistory;
     $('.vr-history').hidden=!visible;$('.vr-recs').hidden=visible;
     usersChoice('suggestions').setAttribute('aria-pressed',String(!visible));
     usersChoice('recents').setAttribute('aria-pressed',String(visible));
     if(visible)showRecent()
   }
   function focusMode(){
     if(handset.matches){showDrawer(pane,sheet==='low'?'mid':'low');return}
     usersChoice('focus').setAttribute('aria-pressed',String(stage.classList.toggle('is-focus')))
   }
   handset.addEventListener('change',()=>{
     stage.classList.remove('is-focus','fold-left','fold-right');
     usersChoice('focus').setAttribute('aria-pressed','false');
     for(const key of ['fold-left','fold-right'])usersChoice(key).setAttribute('aria-expanded','true');
     showDrawer();displayZoom()
   },{signal:controller.signal});
   document.addEventListener('keydown',e=>{
     if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&stage.classList.contains('is-focus'))focusMode()
   },{signal:controller.signal});
   // Only the grip captures dragging. Horizontal browsing and scroll stay native.
   let anchor=null,ignoreClick=false;
   rail.onpointerdown=e=>{
     if(!e.isPrimary||e.button!==0)return;
     ignoreClick=false;anchor={y:e.clientY,id:e.pointerId,target:e.target.closest('button')||rail,base:$('.vr-stage').offsetHeight};
     anchor.target.setPointerCapture(e.pointerId)
   };
   rail.onpointermove=e=>{
     if(anchor?.id!==e.pointerId)return;
     const delta=e.clientY-anchor.y;
     if(!ignoreClick&&Math.abs(delta)<7)return;
     ignoreClick=true;
     stage.classList.add('dragging');
     stage.style.setProperty('--drag',Math.min(anchor.base-82,Math.max(-anchor.base,-delta))+'px')
   };
   rail.onpointerup=rail.onpointercancel=e=>{
     if(anchor?.id!==e.pointerId)return;
     stage.classList.remove('dragging');stage.style.removeProperty('--drag');
     const d=anchor.y-e.clientY,stops=['low','mid','high'];
     if(ignoreClick&&Math.abs(d)>25&&e.type!=='pointercancel'){
       const amt=Math.abs(d)>innerHeight*.37?2:1;
       showDrawer(pane,stops[Math.max(0,Math.min(2,stops.indexOf(sheet)+Math.sign(d)*amt))])
     }
     anchor=null
   };
   rail.addEventListener('click',e=>{if(ignoreClick&&e.detail){ignoreClick=false;e.stopPropagation()}},true);
   function takeShot(){
     const ids=outfit.slice(),key=keyFor(ids),mine=own();
     const i=shots.findIndex(s=>s.key===key&&s.mine===mine);
     if(i>=0)shots.splice(i,1);
     // Keep the small, transparent thumbnail off persistent storage.
     const preview=plainCanvas(176,410);preview.getContext('2d').drawImage(canvas,0,0,176,410);
     shots.unshift({ids,key,mine,url:preview.toDataURL()});shots.length=Math.min(shots.length,14);
     if(!mine){
       const idx=standardHistory.findIndex(prev=>keyFor(prev)===key);
       if(idx>=0)standardHistory.splice(idx,1);
       standardHistory.unshift(ids);standardHistory.length=Math.min(standardHistory.length,12)
     }
     if(!$('.vr-history').hidden)showRecent()
   }
   function recent(){
     const entries=shots.filter(s=>s.mine===own());
     if(!own())for(const ids of standardHistory){
       if(entries.some(e=>e.key===keyFor(ids)))continue;
       const temp=plainCanvas(W,H);modelDraw(temp,ids);
       const mini=plainCanvas(176,410);mini.getContext('2d').drawImage(temp,0,0,176,410);
       const shot={ids,key:keyFor(ids),mine:false,url:mini.toDataURL()};entries.push(shot);shots.push(shot)
     }
     return entries.slice(0,12)
   }
   function showRecent(){
     if(!ready)return;
     const entries=recent();
     $('.vr-history').innerHTML=`<div class="vr-heading"><button data-v="compare" ${entries.length<2?'disabled':''}>${icon('compare',15)} 对比上套</button></div>
      <div class="vr-looks">${entries.map((item,i)=>`<button data-restore="${i}" aria-pressed="${i===0}" aria-label="${i===0?'当前搭配':'恢复搭配 '+i}"><span><img src="${item.url}" alt=""></span><b>${i?cost(item.ids):'当前搭配'}</b></button>`).join('')}${entries.length<2?'<p>换一件单品，就能对比两套效果。</p>':''}</div>`
   }
   function compare(){
     if(!ready)return;
     const items=recent().slice(0,2).reverse();
     if(items.length<2)return;
     dlg.classList.add('vr-trio');dlg.onchange=null;dlg.setAttribute('aria-label','对比两套搭配');
     dlg.innerHTML=`<section class="vr-comparison"><div class="vr-heading"><h2>对比搭配</h2>${action('close','关闭对比','close',21)}</div>
       <div class="vr-three vr-duo">${items.map((item,i)=>`<button data-restore="${1-i}" aria-pressed="${!!i}"><canvas role="img" aria-label="${i?'当前':'上套'}搭配"></canvas><span>${i?'当前':'上套'} · ${cost(item.ids)} ${icon('arrow',14)}</span></button>`).join('')}</div>
       <p>点选其中一套，继续搭配。</p></section>`;
     dlg.querySelectorAll('canvas').forEach((c,i)=>{
       const pic=plainCanvas(W,H);modelDraw(pic,items[i].ids);
       c.width=576;c.height=972;c.getContext('2d').drawImage(capture(pic,'preview'),0,0)
     });
     dlg.showModal()
   }
   function displayScene(){
     const custom=scene==='custom';
     const source=custom?SceneLab.selected().src:liveAtlas[scene];
     $('.vr-back').style.backgroundImage=scene==='plain'?'none':'url("'+source+'")';
     if(!window.FolioDemo)usersChoice('background').setAttribute('aria-pressed',String(custom));
     usersChoice('trio').innerHTML=icon('layers',15)+(custom?' 四景对比':' 三景对比');
     viewport.classList.toggle('vr-lit',scene!=='plain');
     viewport.dataset.scene=scene;
     all('[data-scene]').filter(el=>el.tagName==='BUTTON').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scene===scene))
   }
   function measure(){
     if(!ready||cancelBody)return;
     // The editor always starts with the unwarped dressed figure, so repeated
     // edits never accumulate sampling blur. The face area is kept invariant.
     if(PersonalModel.using(gender)){go('studio/profile/'+outfit.join('-'));return}
     const base=plainCanvas(W,H);photoOutfit(base,outfit);

     cancelBody=BodyFit.edit({base,gender,done(applied){
       cancelBody=null;
       if(!applied||done)return;
       refresh(false);
       toast(BodyFit.custom(gender)?'已应用我的身形，可继续换装':'已恢复参考身形')
     }})
   }
   function displayZoom(){
     const lim=viewport.clientHeight*(zoom-1)*.44;
     dy=Math.min(lim,Math.max(-lim,dy));dx=Math.min(lim*.48,Math.max(-lim*.48,dx));
     $('.vr-view').style.transform=`translate(${dx}px,${dy}px) scale(${zoom})`;
     viewport.classList.toggle('zoomed',zoom>1);
     usersChoice('out').disabled=usersChoice('reset').disabled=zoom===1;
     usersChoice('in').disabled=zoom>=2.5;
   }
   function gridView(){
     all('[data-tab]').forEach(btn=>btn.setAttribute('aria-pressed',+btn.dataset.tab===tab));
     const match=p=>[p.name,p.shop,p.color,categoryFor(p.id),p.cat,p.style,...(p.styles||[])].join("").toLowerCase().includes(query.toLowerCase());
     const show=available().filter(p=>(tab<0||slotFor(p.id)===tab)&&(!store||p.shop===store)&&match(p));
     const examples=tab<0||tab===5?productsForFit().filter(l=>{
       const goods=l.items.map(findProduct);
       return (!store||goods.some(p=>p.shop===store))&&(!query||goods.some(match)||[l.title,l.style].join(' ').toLowerCase().includes(query.toLowerCase()));
     }):[];
     const list=show.map(p=>`<button class="vr-card" data-id="${p.id}" aria-label="试穿${p.name}">
      <span>${thumb(p)}<i>${icon('check',13)}</i></span><b>${p.name}</b><small>${usable(p)?money(p.price):'暂时无货'}</small>
     </button>`);
     const styled=examples.map(l=>`<button class="vr-card vr-editorial" data-look="${l.id}" aria-label="试穿整套${esc(l.title)}">
       <span>${imgSlot(l.title+' · 穿搭示例',l.tone)}<em>${l.items.length} 件</em><i>${icon('check',13)}</i></span><b>${esc(l.title)}</b><small>${cost(l.items)}</small>
     </button>`);
     const rows=tab<0&&!query&&!store?[...list.slice(0,3),...styled.slice(0,3),...list.slice(3),...styled.slice(3)]:[...styled,...list];
     const more=own()?[]:tab===0||tab===1?[tab]:tab===-1?[0,1]:[];
     const combos=more.flatMap(side=>PairFit.sets[+gender].map(t=>{
       const bundle=side?t.lower:t.upper,p=findProduct(bundle[0]);
       if((store&&!bundle.some(n=>findProduct(n).shop===store))||!bundle.some(n=>match(findProduct(n))))return '';
       const title=bundle.map(n=>findProduct(n).name).join('、');
       return `<button class="vr-card vr-editorial vr-paired" data-pair="${t.id}" data-side="${side}" aria-label="换搭${title}" title="${title}"><span>${thumb(p)}<em>${side?'下装':'上装'}搭配</em><i>${icon('check',13)}</i></span><b>${esc(p.name)}</b><small>${cost(bundle)}</small></button>`
     }).filter(Boolean));
     const activePair=PairFit.match(outfit);
     rows.splice(tab===-1&&!query&&!store?6:activePair?0:rows.length,0,...combos);
     grid.innerHTML=rows.join('')||`<div class="vr-nodata">没有匹配的单品<button data-v="clear">查看全部</button></div>`;
     $('.vr-shopfoot span').textContent=[show.length?show.length+' 件单品':'',styled.length?styled.length+' 套造型':'',combos.length?combos.length+' 组':''].filter(Boolean).join(' · ')||'无匹配';
     grid.scrollTo(0,0);mark();
   }
   function mark(){
     const pair=PairFit.match(outfit);
     all('[data-pair]').forEach(b=>b.setAttribute('aria-pressed',pair?.[+b.dataset.side?'bottom':'top']?.id===+b.dataset.pair));
     all('[data-id]').forEach(btn=>btn.setAttribute('aria-pressed',outfit.includes(+btn.dataset.id)));
     all('[data-look]').forEach(btn=>btn.setAttribute('aria-pressed',outfit.join()===selectLook(+btn.dataset.look).join()));
   }
   let request=0,redirectToEditor=sub==='adjust';
   function changeView(animate=true){
     const token=++request,mask=$('.vr-wait');
     const sheets=currentSheets(outfit);
     if(scene==='night'||scene==='lake')sheets.push(assets[scene]);
     const missing=[...new Set(sheets)].filter(im=>!decoded.has(im));
     function setReady(value){
       ready=value;mask.hidden=value;
       if(!value)all('[data-v=compare]').forEach(b=>b.disabled=true);
       all('[data-v=save],[data-v=measure],[data-v=trio],[data-v=share],[data-v=layers]').forEach(b=>b.disabled=!value)
     }
     function paint(){
       if(done||token!==request)return;
       setReady(true);
       drawCurrent(animate);
       if(redirectToEditor){redirectToEditor=false;go('studio/profile/'+outfit.join('-'))}
     }
     if(!missing.length){paint();return}
     setReady(false);
     mask.innerHTML='<span>FOLIO</span>正在准备试衣镜';
     Promise.all(missing.map(loadSheet)).then(paint).catch(err=>{
       if(done||token!==request)return;
       console.error(err);
       setReady(false);
       mask.innerHTML='<span>FOLIO</span>图片载入失败<button data-v="retry">重新加载</button>'
     })
   }
   function drawCurrent(animate){
     surface.classList.remove('sweep');
     if(animate&&!motion.matches){
       const c=before.getContext('2d');c.clearRect(0,0,W,H);c.drawImage(canvas,0,0,W,H);
       void surface.offsetHeight;surface.classList.add('sweep')
     }
     modelDraw(canvas,outfit);takeShot()
   }
   let previousMode=own();
   function refresh(anim=true){
     if(FreeWear.get(outfit)&&!PersonalModel.using(male(outfit)))outfit=savedGender[+male(outfit)].slice();
     const nextMode=PersonalModel.using(male(outfit));
     if(gender!==male(outfit)||previousMode!==nextMode){
       previousMode=nextMode;
       gender=male(outfit);recIndex=0;tab=presetMatch(outfit)?5:-1;query=input.value=store='';
       select.innerHTML=storeOptions();$('.vr-tabs').innerHTML=tabBar();gridView();recommend();
     }
     const personalized=PersonalModel.using(gender),hasBody=personalized||BodyFit.custom(gender);
     if(personalized)personalLast=outfit.slice();
     usersChoice('mine').hidden=!PersonalModel.has();
     usersChoice('mine').setAttribute('aria-pressed',String(personalized));
     all('[data-gender]').forEach(b=>b.setAttribute('aria-pressed',!personalized&&Boolean(+b.dataset.gender)===gender));
     usersChoice('measure').classList.toggle('has-body',hasBody);
     usersChoice('measure').innerHTML=(hasBody?icon('check',15):BodyFit.ruler)+(personalized?' 编辑尺寸':' 调模特身形');
     usersChoice('measure').title=personalized?'更新本人的六项身材数据':'调整展示模特的比例';
     if(personalized)usersChoice('measure').removeAttribute('aria-haspopup');else usersChoice('measure').setAttribute('aria-haspopup','dialog');
     viewport.classList.toggle('has-face',personalized);
     const renderButton=usersChoice('render'),quality=PhotoLab.label(outfit);
     renderButton.hidden=!personalized;renderButton.dataset.active=String(quality==='写实成片');
     if(window.FolioDemo){
       usersChoice('background').hidden=personalized;
       renderButton.innerHTML=icon('star',15)+'写实示例';
       renderButton.setAttribute('aria-haspopup','dialog')
     }else renderButton.innerHTML=icon('star',15)+(quality==='写实成片'?'重新生成':'写实生成');
     $('.vr-caption').innerHTML=personalized?`<button data-v="adjust">${icon('edit',15)} ${quality}</button><button data-v="clearFace" aria-label="清除我的模特及数据" title="清除我的模特及数据">${icon('close',16)}</button>`:'';
     mark();changeView(anim);
     $('.vr-tryme').href=$('.vr-mobile a').href='#studio/profile/'+outfit.join('-');
     $('.vr-tryme').innerHTML=icon('camera',16)+(personalized?' 编辑我的模特':' 创建个人模特');
     $('.vr-mobile a').innerHTML=icon('camera',16)+(personalized?' 编辑我的模特':' 创建个人模特');
     for(const [k,arr] of [['undo',history],['redo',future]])usersChoice(k).disabled=!arr.length;
     FolioFit.wear(outfit);
     const pair=PairFit.match(outfit);
     const changeLabel=n=>pair?(pair.top.upper.includes(n)?'上装搭配':'下装搭配'):presetMatch(outfit)?'整套造型':categoryFor(n);
     $('.vr-current').innerHTML=outfit.map((n,i)=>`<button title="更换${changeLabel(n)}" aria-label="更换${changeLabel(n)}" data-change="${i}">${thumb(findProduct(n))}</button>`).join('');
     renderBill()
   }
   function renderBill(){
     const y=$('.vr-list')?.scrollTop||0;
     const items=outfit.map(findProduct),count=items.filter(usable).length;
     $('.vr-bill').innerHTML=`<div class="vr-heading"><h2>我的搭配<small>${outfit.length} 件</small></h2><button data-v="random">${icon('shuffle',16)} 随机搭配</button></div>
       <div class="vr-list">${items.map((p,i)=>{
         const size=FolioFit.size(p);
         return `<div><label><input type="checkbox" data-wanted="${p.id}" aria-label="选购${esc(p.name)}" ${!usable(p)?'disabled':FolioFit.selected(p)?'checked':''}></label>
          <a class="vr-mini" href="#product/${p.id}" aria-label="查看${esc(p.name)}">${thumb(p)}</a>
          <a href="#product/${p.id}"><b>${esc(p.name)}</b><small>${esc(p.color)} · ${usable(p)?esc(size)||'待选尺码':'暂时无货'}</small></a>
          <span>${usable(p)?money(p.price):'已售罄'}</span>
          <button data-change="${i}" aria-label="替换${esc(p.name)}" title="更换款式">${icon('shuffle',15)}</button></div>`
       }).join('')}</div>
       <div class="vr-note">${icon('star',15)}<p>${esc(advice())}</p></div>
       <div class="vr-total" aria-live="polite"></div>
       <button class="vr-primary" data-v="buy"></button>
       <div class="vr-other"><button data-v="layers">${icon('layers',15)} 自由叠搭</button><button data-v="share">${icon('share',15)} 发布预览</button></div>`;
     $('.vr-list').scrollTop=y;
     $('.vr-bill').onchange=e=>{
       if(!e.target.matches('input[data-wanted]'))return;
       FolioFit.include(findProduct(e.target.dataset.wanted),e.target.checked);
       updatePrice()
     };
     function updatePrice(){
       const picked=items.filter(FolioFit.selected),total=money(sum(picked)),n=picked.length;
       const label=!count?'暂时无货':!n?'选择单品':n===items.length&&n>1?'选购整套':'选购单品';
       $('.vr-bill .vr-total').innerHTML=`<span>已选 ${n} 件${count<items.length?`<small> · ${items.length-count} 件无货</small>`:''}</span><strong>${total}</strong>`;
       all('[data-v=buy]').forEach(b=>{
         b.disabled=!count;
         b.innerHTML=b.closest('.vr-mobile')?`${label}${n?`<strong>${total}</strong>`:''}`:icon('bag',17)+label
       });
       all('[data-v=share],[data-v=layers]').forEach(b=>b.disabled=!ready);
     }
     updatePrice()
   }
   function replace(next){if(remember(next))refresh()}
   function scenes(){
     const options=[['plain','影棚'],['lake','湖畔'],['night','夜街']];
     if(scene==='custom')options.push(['custom','自选背景']);
     return options
   }
   async function trio(){
     const token=request,button=usersChoice('trio');
     button.disabled=true;button.textContent='正在准备场景…';
     try{
       await Promise.all([assets.lake,assets.night].map(loadSheet))
     }catch{
       if(!done&&token===request)toast('场景图片加载失败，请重试');
       return
     }finally{
       if(!done){button.disabled=!ready;displayScene()}
     }
     if(done||token!==request||dlg.open)return;
     dlg.onchange=null;
     const options=scenes(),count=options.length===4?'四':'三';
     dlg.classList.add('vr-trio');dlg.setAttribute('aria-label',count+'景对比');
     dlg.innerHTML=`<section class="vr-comparison"><div class="vr-heading"><h2>${count}景对比</h2>${action('close','关闭对比','close',22)}</div>
       <div class="vr-three${options.length===4?' scene-four':''}">${options.map(([place,name])=>`<button data-preview="${place}" aria-pressed="${place===scene}"><canvas role="img" aria-label="${name}试穿照"></canvas><span>${name} ${icon('arrow',15)}</span></button>`).join('')}</div>
       <div class="vr-snap"><small>选一张图，回到这个场景继续试穿。</small><button class="vr-primary" data-v="saveTrio">${icon('upload',16)} 保存${count}景合照</button></div></section>`;
     dlg.querySelectorAll('canvas').forEach((c,i)=>{
       c.width=576;c.height=972;
       c.getContext('2d').drawImage(capture(canvas,'preview',options[i][0]),0,0)
     });
     dlg.showModal()
   }
   function saveTrio(){
     const options=scenes(),board=plainCanvas(options.length*1280,2160),g=board.getContext('2d');
     options.forEach(([place],i)=>g.drawImage(capture(canvas,'panel',place),1280*i,0));
     const a=document.createElement('a');a.download=(options.length===4?'四':'三')+'景对比-'+outfit.join('-')+'.jpg';
     a.href=board.toDataURL('image/jpeg',.97);a.click()
   }
   function buy(){
     dlg.classList.remove('vr-trio');dlg.setAttribute('aria-label','选择单品和尺码');
     const items=outfit.map(findProduct);
     dlg.innerHTML=`<form><div class="vr-heading"><h2>选购搭配</h2>${action('close','关闭','close')}</div><p>勾选想买的单品，分别选择尺码。</p>
     ${items.map((p,i)=>`<div class="vr-order">
      <input type="checkbox" id="v-order-${i}" value="${p.id}" ${!usable(p)?'disabled':FolioFit.selected(p)?'checked':''} aria-label="选购${p.name}">
      <label for="v-order-${i}">${thumb(p)}</label>
      <div><label for="v-order-${i}">${p.name}　${money(p.price)}</label>
      <small>${p.shop} · ${p.color}</small>
      <div>${usable(p)?p.sizes.map((size,s)=>`<label><input type="radio" name="size${i}" value="${esc(size)}" ${size===FolioFit.size(p)?'checked':''}><b>${esc(size)}${p.cat==='鞋履'?' 码':''}</b></label>`).join(''):'暂时无货'}</div></div>
     </div>`).join('')}
     <div class="vr-total"></div>
     <p class="vr-check" role="alert"></p>
     <button type="submit" class="vr-primary">加入购物袋</button>
      <p>${window.FolioDemo?'体验版模拟结算，不会扣款或寄送商品。':'各店铺分别发货，运费在购物袋中计算。'}</p></form>`;
     const rows=all('.vr-order'),checked=()=>rows.filter(r=>r.querySelector('input').checked);
     function tally(){
       const picked=checked();
       for(const r of rows)r.querySelectorAll('[type=radio]').forEach(b=>b.disabled=!r.querySelector('input').checked);
       dlg.querySelector('.vr-total').innerHTML=`<span>已选 ${picked.length} 件</span><strong>${money(fits(picked.map(r=>r.querySelector('input').value)))}</strong>`;
       dlg.querySelector('[type=submit]').disabled=!picked.length;
       $('.vr-check').textContent='';
     }
     dlg.onchange=e=>{
       const row=e.target.closest('.vr-order');if(!row)return;
       const box=row.querySelector('input'),p=findProduct(box.value);
       if(e.target===box)FolioFit.include(p,box.checked);
       else FolioFit.setSize(p,e.target.value);
       tally();renderBill()
     };tally();
     dlg.querySelector('form').onsubmit=e=>{
       e.preventDefault();
       const cart=[];
       for(const r of checked()){
         const p=findProduct(+r.querySelector('input').value),size=r.querySelector('[type=radio]:checked')?.value;
         if(!size){$('.vr-check').textContent='请选择「'+p.name+'」的尺码';r.querySelector('[type=radio]').focus();return}
         if(!usable(p)||p.stock<=S.bag.filter(entry=>entry.id===p.id).reduce((n,item)=>n+item.qty,0)){$('.vr-check').textContent='「'+p.name+'」库存不足，请取消勾选';return}
         cart.push([p.id,size])
       }
       for(const line of cart)addBag(...line);
       dlg.close();go('bag')
     };
     dlg.showModal();
   }
   function chooseTab(i){
     query=input.value=store=select.value='';tab=i;gridView();
     if(handset.matches)showDrawer(0,'mid');
     else if(stage.classList.contains('fold-left'))usersChoice('fold-left').click();
     const strip=$('.vr-tabs'),item=strip.querySelector('[aria-pressed=true]');
     if(item)strip.scrollLeft+=item.getBoundingClientRect().left-strip.getBoundingClientRect().left-strip.clientWidth/2+item.clientWidth/2
   }
   function showResult(){if(handset.matches&&(pane!==0||sheet==='high')){input.blur();showDrawer(0,'mid')}}
   input.oninput=()=>{query=input.value.trim();gridView()};
   select.onchange=()=>{store=select.value;gridView()};
   stage.onclick=async e=>{
     if(e.target===dlg){dlg.close();return}
     const btn=e.target.closest('button');
     if(!btn){
       if(ready&&zoom===1&&e.target.closest('.vr-view')){
         const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
         if(x>.09&&x<.91&&y>.14&&y<1){
           if(!handset.matches&&stage.classList.contains('is-focus'))focusMode();
           const cat=y>.82?2:y>.44?1:0;chooseTab(!own()&&isSet(outfit)?4:cat)
         }
       }
       return
     }
     const d=btn.dataset;
     if('pane' in d){
       const n=+d.pane;
       showDrawer(n,sheet==='low'?'mid':n===pane&&sheet==='mid'?'high':sheet);return
     }
     if('restore' in d){
       const choice=recent()[+d.restore];dlg.close();
       if(choice)replace(choice.ids.slice());showResult();return
     }
     if('pair' in d){
       const hadPair=PairFit.match(outfit);
       replace(PairFit.select(outfit,+d.pair,+d.side));showResult();
       if(!hadPair)toast('可继续选带「上装搭配」或「下装搭配」的款式，保留另一半穿搭');
       return
     }
     if('change' in d){
       if(!handset.matches&&stage.classList.contains('is-focus'))focusMode();
       const pair=PairFit.match(outfit),item=outfit[+d.change];
       chooseTab(own()?FreeWear.tab(item):pair?(pair.top.upper.includes(item)?0:1):presetMatch(outfit)?5:section(item));return
     }
     if('tab' in d){tab=+d.tab;gridView();return}
     if('preview' in d){scene=d.preview;displayScene();dlg.close();return}
     if('gender' in d){
       PersonalModel.enable(false);
       if(FreeWear.get(outfit))outfit=savedGender[+gender].slice();
       if(previousMode){history=[];future=[]}
       if(gender===!!+d.gender){refresh(false);return}
       zoom=1;displayZoom();replace(savedGender[+d.gender].slice());return
     }
     if('scene' in d){scene=d.scene;displayScene();changeView(false);return}
     if('look' in d){replace(selectLook(+d.look));if(btn.closest('.vr-recs'))chooseTab(presetMatch(outfit)?5:-1);showResult();return}
     if('id' in d){
       const n=+d.id;replace(own()?FreeWear.choose(outfit,n,gender):pick(outfit,n));showResult();return
     }
     switch(d.v){
       case 'focus':focusMode();break;
       case 'fold-left':case 'fold-right':{
         const fold=stage.classList.toggle(d.v),label=(fold?'展开':'收起')+(d.v==='fold-left'?'单品栏':'搭配栏');
         btn.title=label;btn.setAttribute('aria-label',label);btn.setAttribute('aria-expanded',String(!fold));break
       }
       case 'recents':case 'suggestions':showHistory=d.v==='recents';syncHistory();break;
       case 'compare':compare();break;
       case 'height':showDrawer(pane,sheet==='high'?'mid':'high');break;
       case 'resize':showDrawer(pane,({low:'mid',mid:'high',high:'low'})[sheet]);break;
       case 'filter':showDrawer(0,'high');input.focus({preventScroll:true});break;
       case 'retry':changeView(false);break;
       case 'clear':chooseTab(-1);break;
       case 'layers':if(ready){btn.disabled=true;try{await window.layerPersonalFit(capture(canvas,true),outfit.slice())}finally{btn.disabled=false}}break;
       case 'share':if(ready){btn.disabled=true;try{await window.publishPersonalFit(capture(canvas,true),outfit.slice())}finally{btn.disabled=false}}break;
       case 'mine':{
         if(!PersonalModel.has())break;
         const sex=PersonalModel.gender();
         PersonalModel.enable(true);
         zoom=1;displayZoom();history=[];future=[];
         outfit=(personalLast&&male(personalLast)===sex?personalLast:savedGender[+sex]).slice();refresh(false)
         break
       }
       case 'render':
         if(window.FolioDemo)window.FolioExample();
         else if(ready&&PersonalModel.using(gender))PersonalModel.generate(outfit,()=>{if(!done)refresh(false)});
         break;
       case 'adjust':go('studio/profile/'+outfit.join('-'));break;
       case 'measure':measure();break;
       case 'clearFace':shots.length=0;PersonalModel.clear();personalLast=null;history=[];future=[];refresh(false);toast('已清除我的模特和身材数据');break;
       case 'next':recIndex=(recIndex+3)%(gender?galleryM:galleryW).length;recommend();break;
       case 'in':case 'out':case 'reset':zoom=d.v==='reset'?1:Math.min(2.5,Math.max(1,zoom+(d.v==='in'?.5:-.5)));displayZoom();break;
       case 'undo':case 'redo':{
         const first=d.v==='undo'?history:future,second=d.v==='undo'?future:history;
         if(first.length){second.push(outfit);outfit=first.pop();refresh()}break
       }
       case 'random':{
         let next;
         do{
          if(gender&&Math.random()<.5)next=selectLook(galleryM[Math.floor(Math.random()*galleryM.length)]);
          else if(gender)next=mens.map(n=>n+Math.floor(Math.random()*3));
          else if(Math.random()<.42)next=selectLook(galleryW[Math.floor(Math.random()*galleryW.length)]);
          else next=bases.map(n=>n+Math.floor(Math.random()*3));
         }while(next.join()===outfit.join());
         replace(next);break
       }
       case 'background':
        if(window.FolioDemo){window.FolioExample();break}
        SceneLab.open(scene==='custom',()=>{
         if(done)return;
         scene='custom';displayScene();changeView(false)
       });break;
       case 'trio':if(ready)trio();break;
       case 'saveTrio':if(ready)saveTrio();break;
       case 'save':if(ready)downloadLook(canvas);break;
       case 'buy':buy();break;
       case 'close':dlg.close();break;
     }
   };
   viewport.onpointerdown=e=>{
     if(zoom===1||e.target.closest('a,button'))return;
     viewport.setPointerCapture(e.pointerId);
     drag={x:e.clientX-dx,y:e.clientY-dy};viewport.classList.add('panning')
   };
   viewport.onpointermove=e=>{
     if(!drag)return;dx=e.clientX-drag.x;dy=e.clientY-drag.y;displayZoom()
   };
   viewport.onlostpointercapture=()=>{drag=null;viewport.classList.remove('panning')};
   if(!FreeWear.get(outfit))Promise.all(currentSheets(outfit).map(loadSheet)).catch(()=>{});
   gridView();recommend();displayScene();displayZoom();showDrawer();
   if(returning)requestAnimationFrame(()=>grid.scrollTo(returning.left,returning.top));
   refresh(false);
 }
})();
