'use strict';
(()=>{
 // S.wallRows is curated independently from the feed, so a private photo can never join the tour.
 const rows=S.wallRows;
 const seq=[...new Set([rows[2][1],rows[2][2],rows[1][1],...rows.flat()])];
 let openingSeen=false,wallPhase=0;
 const shortName=['','旧牛仔','棉麻日','风衣与光','秋日叠穿','百褶周末','深灰调','短与长','黑西装','慢咖啡'];
 const ordinal=i=>String((i%seq.length)+1).padStart(2,'0');
 const num=n=>String(n).padStart(2,'0');
 let focusIndex=0, entered=false, highlight=0, category='推荐';
 const group=(idx=0)=>findLook(seq[(idx+seq.length)%seq.length]);
 const longArrow='<svg width="34" height="16" viewBox="0 0 34 16" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M0 8h32M24 1l8 7-8 7"/></svg>';
 function plate(index){
  const look=group(index),i=look.tone%swatches.length, [a,b]=swatches[i], name=look.id>=301?look.style:(shortName[look.id]||look.en||look.style);
  const goods=look.items.map(findProduct).filter(p=>p&&!p.off&&!p.img&&p.stock>0);
  const price=goods.reduce((total,p)=>total+p.price,0);
  return `<span class="ed-card" style="--ink1:${a};--ink2:${b}">
  <span class="ed-words"><span class="ed-head">FOLIO <small>${ordinal(index)} / ${num(seq.length)}</small></span>
  <span class="ed-core"><span class="ed-title${name.length>4?' ed-long':''}">${esc(name)}</span>
  <span class="ed-cn">${goods.length?`同款 ${goods.length} 件　${money(price)}`:'穿搭灵感'}</span>
  <span class="ed-dossier">${goods.map(p=>`<span>${productFrame(p.id,p.name)}</span>`).join('')}</span></span>
  <span class="ed-meta"><span>${esc(look.author)}</span> <small>本周精选</small></span></span>
  <span class="ed-study">${lookFrame(toneFrames[look.tone],look.title)}</span>
  </span>`;
 }
 function sectionHead(sub,title,desc,link,label){
  return `<div class="ga-head"><div><div class="eyebrow">${sub}</div><h2>${title}</h2><p>${desc}</p></div><a class="textlink" href="#${link}">${label} ${longArrow}</a></div>`
 }
 function weeklyCards(){
  return [0,1,2].map(offset=>{
   const l=group(highlight+offset);
   return `<article class="weekly-card"><a href="#look/${l.id}"><div class="ga-pic">${imgSlot('精选穿搭图 · '+l.title,l.tone,l.img)}<span class="ga-id">${ordinal(highlight+offset)}</span></div><div class="between"><h3>${esc(l.title)}</h3>${icon('arrow',22)}</div></a>
   <div class="between"><a href="#author/${encodeURIComponent(l.author)}">@${esc(l.author)}　 /　 ${esc(l.style)}</a><a href="${tryLookPath(l.id)}" class="textlink">试这套</a></div></article>`
  }).join('');
 }
 const collection=S.products.filter(p=>p.id>=201&&p.styles);
 const outfit=S.edits[0].items;
 const isTop=p=>['上衣','外套'].includes(p.cat);
 const isBottom=p=>p.cat==='下装';
 const isExtra=p=>['配饰','鞋履'].includes(p.cat);
 const categories=[isTop,isBottom,isExtra];
 const recipes=categories.map(test=>[
  ...collection.filter(test),...S.products.filter(p=>!collection.includes(p)&&test(p))
 ].map(p=>p.id));
 const names=['上装','下装','配饰和鞋履'];
 const picked=recipes.map(ids=>ids.find(id=>outfit.includes(id))||ids[0]);
 function mixOptions(){
  return recipes.map((ids,k)=>{
   const list=ids.map(findProduct).filter(p=>p&&!p.off&&p.stock>0);
   if(!list.some(p=>p.id===picked[k]))picked[k]=list[0]?.id;
   return list
  })
 }
 function mixer(changed=-1){
  const choices=mixOptions(),products=picked.map(findProduct);
  const ids=picked.filter(Boolean);
  const sum=products.reduce((n,p)=>n+(p?.price||0),0);
  return `<div class="ga-demo-art"><div class="mix-board">
   <div class="mix-sign">FOLIO <i>搭配室</i></div>
   ${products.map((p,i)=>p?`<button class="mix-item mix-${i} ${changed===i||changed===3?'mix-in':''}" data-step="${i}" data-direction="1" aria-label="更换${names[i]}，当前${esc(p.name)}" ${choices[i].length<2?'disabled':''}>
   <canvas class="picture-preview" data-piece="${p.id}" width="620" height="620"></canvas>
   <span class="mix-num">${num(i+1)}</span></button>`:'').join('')}
   <span class="mix-caption">${icon('rotate',16)} 点单品换一件</span>
   </div></div>
   <div class="ga-demo-info"><div class="eyebrow">02　/　试衣间</div><h2>自由搭一套</h2>
    <p>点击单品替换款式，选好后用自己的照片试搭。</p>
    <div class="mix-options" aria-live="polite">
     ${products.map((p,i)=>`<div class="mix-line">
      <i>${num(i+1)}</i>
      ${p?`<a href="#product/${p.id}">${esc(p.name)}</a><span>${money(p.price)}</span>`:`<span>${names[i]}暂时缺货</span><span></span>`}
      <div>${[-1,1].map(d=>`<button aria-label="${d<0?'上一件':'下一件'}${names[i]}" data-step="${i}" data-direction="${d}" ${choices[i].length<2?'disabled':''}>${icon(d<0?'left':'right',17)}</button>`).join('')}</div>
      </div>`).join('')}
    </div>
    <div class="mix-total"><span>${ids.length} 件单品合计</span><strong>${money(sum)}</strong></div>
    <div class="mix-actions"><a class="btn" href="#studio${ids.length?'/mix/'+ids.join('-'):''}">带进试衣间 ${longArrow}</a><button class="textlink" data-random>${icon('rotate',16)} 换一组</button></div>
   </div>`
 }
 function showPieces(){
   for(const canvas of document.querySelectorAll('.mix-item canvas')){
    if(canvas.dataset.ready)continue;
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,620,620);ctx.save();ctx.translate(310,310);
    if(drawSamplePiece(ctx,findProduct(canvas.dataset.piece),601,601))canvas.dataset.ready="true";
    ctx.restore()
   }
 }
 function merchandise(){
  const useful=[...collection,...S.products.filter(p=>!collection.includes(p))].filter(p=>!p.off&&p.stock>0);
  const isUpper=p=>isTop(p)||['连衣裙','连体衣','套装','泳衣'].includes(p.cat);
  const select=test=>useful.find(p=>test(p)&&outfit.includes(p.id))||useful.find(test);
  const items=category==='推荐'?[select(isUpper),select(isBottom),select(p=>p.cat==='鞋履'),select(p=>p.cat==='配饰')].filter(Boolean):useful.filter(category==='上装'?isUpper:category==='下装'?isBottom:isExtra);
  return `<div class="ga-filters">${['推荐','上装','下装','鞋包配饰'].map(c=>`<button aria-pressed="${c===category}" data-filter="${c}">${c}</button>`).join('')}</div>
  <div class="ga-products">${items.slice(0,4).map(p=>`<a href="#product/${p.id}"><div class="ga-pic">${imgSlot(p.name+' · 商品正面图',p.tone,p.img,p.id)}</div><div class="between"><h3>${esc(p.name)}</h3><span>${money(p.price)}</span></div><small>${esc(p.shop)}</small></a>`).join('')||'<p>本分类暂时没有在售单品。</p>'}</div>`;
 }
 function intro(){
  return `<section id="gallery" aria-label="穿搭展廊">
   <div class="ga-space"><div class="ga-wall"></div>
    <div class="ga-light"></div>
    <div class="ga-muse" role="img" aria-label="驻足欣赏穿搭的观众"><span class="art-muse"></span></div></div>
   <div class="ga-vignette"></div>
   <div class="ga-intro">
    <div class="ga-kicker">${icon('star',14)} 本周精选 <i></i> ${num(seq.length)} 套穿搭</div>
    <h1>穿搭展廊</h1><p>遇见喜欢的穿搭，用自己的模特试试。</p>
    <div class="ga-actions"><button class="ga-enter" data-ga="enter">进入展廊 ${longArrow}</button><button data-ga="skip" class="ga-skip">跳过动效</button></div>
   </div>
   <div class="ga-controls">
    <button class="ga-scroll" data-ga="scroll"><span>${icon('arrow',18)}</span>向下探索</button>
    <button class="ga-pause" data-ga="pause" aria-pressed="false">
     <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M5 4h2v10H5zm6 0h2v10h-2z"/><path d="M5 3l10 6-10 6z"/></svg>
     <span>暂停巡游</span>
    </button>
   </div>
   <button class="ga-pass" data-ga="pass" hidden>跳过动效 ${icon("right",16)}</button>
   <div class="ga-feature" hidden></div>
   <button data-ga="skip" class="ga-fast" hidden>跳过动效 ${icon('right',16)}</button>
  </section>`;
 }
 function panel(){
  const l=group(focusIndex),first=Math.max(0,Math.min(seq.length-9,9*Math.floor(focusIndex/9)));
  return `<div class="ga-pop">
    <button class="ga-exit" data-ga="exit">${icon('back',19)} 返回展廊</button>
    <a class="ga-cover" style="--profile:${Math.max(.25,photoIndex[l.id].ratio)}" href="#look/${l.id}" aria-label="查看${esc(l.title)}">${plate(focusIndex)}</a>
    <div class="ga-info">
     <div class="between"><span class="ga-kicker">本周精选 <i></i> ${ordinal(focusIndex)} / ${num(seq.length)}</span><div class="row">
      <button data-ga="prev" class="ga-round" aria-label="上一套">${icon('back')}</button>
      <button data-ga="next" class="ga-round" aria-label="下一套">${icon('arrow')}</button>
     </div></div>
     <div class="ga-bio${l.title.length>9?' ga-long':''}" aria-live="polite"><h2>${esc(l.title)}</h2><div class="ga-byline"><a href="#author/${encodeURIComponent(l.author)}">@${esc(l.author)}　 /　 ${esc(l.style)}</a><button aria-pressed="${S.saved.includes(l.id)}" data-ga="save">${icon('bookmark',17)}<span>${S.saved.includes(l.id)?'已收藏':'收藏'}</span></button></div><p>${esc(l.desc)}</p></div>
     <div class="ga-links"><a class="btn" href="#look/${l.id}">查看作品</a><a class="btn" href="${tryLookPath(l.id)}">试这套 ${icon('arrow',18)}</a></div>
     <div class="ga-ticks" aria-label="本周穿搭索引">${seq.slice(first,first+9).map((n,offset)=>{const i=first+offset;return `<button data-pick="${i}" aria-label="${esc(group(i).title)}" title="${esc(group(i).title)}" aria-pressed="${i===focusIndex}"><span class="ga-mini">${lookFrame(toneFrames[group(i).tone],group(i).title)}</span>${ordinal(i)}</button>`}).join('')}</div>
    </div>
   </div>`
 }
 // Each card is a plane bent into the same semicircular gallery. The
 // homography keeps adjoining edges parallel as the camera moves.
 function fit(tile,pts,W=540,H=360){
  const [[x,y],[a,b],[c,d],[e,f]]=pts;
  const u=a-c,v=e-c,w=x-a+c-e,m=b-d,n=f-d,k=y-b+d-f,den=u*n-v*m;
  const g=(w*n-v*k)/den,h=(u*k-w*m)/den;
  tile.style.transform=`matrix3d(${(a-x+g*a)/W},${(b-y+g*b)/W},0,${g/W},${(e-x+h*e)/H},${(f-y+h*f)/H},0,${h/H},0,0,1,0,${x},${y},0,1)`;
 }
 const spreads=[
  [2,1,0,3,4,2,0,1,4,2,0,3,1,4,2],
  [0,2,1,2,0,3,1,4,2,0,3,1,4,2,0],
  [2,0,1,0,3,1,4,2,0,3,1,4,2,0,3],
  [0,4,0,3,1,4,2,0,1,1,4,2,0,3,1],
  [3,1,0,2,4,1,0,3,1,4,2,0,3,1,4]
 ];
 const captions={10:'白与灰',11:'棒球白',12:'天青色',13:'一抹红'};
 function makeTile(key,row,col){
  const tile=document.createElement('button'),look=findLook(key),index=seq.indexOf(key);
  const variant=spreads[row][col],title=captions[key]||shortName[key]||look.en||look.title;
  const sub=look.style.endsWith('风')?look.style:look.style+'穿搭';
  tile.className='ga-tile'+(row===3&&col===1?' ga-portrait':'');
  tile.tabIndex=-1;
  tile.dataset.row=row+1;
  tile.dataset.tile=index;
  tile.setAttribute('aria-label','聚焦 · '+look.title);
  tile.innerHTML=`<span class="ed-card var-${variant}">
   <span class="ed-words"><span class="ed-head">FOLIO <small>${ordinal(index)} / ${num(seq.length)}</small></span>
   <span class="ed-core"><span class="ed-title${title.length>4?' ed-long':''}">${esc(title)}</span><span class="ed-cn">${esc(sub)}</span></span>
   <span class="ed-meta"><span>${esc(look.author)}</span><small>本周精选</small></span></span>
   <span class="ed-study">${lookFrame(toneFrames[look.tone],look.title)}</span>
  </span>`;
  return tile
 }
 function mountScene(el,signal){
  const wall=el.querySelector('.ga-wall'),light=el.querySelector('.ga-light'),muse=el.querySelector('.ga-muse');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const {sin,cos,PI}=Math;
  const tiles=rows.map((row,y)=>row.map((id,x)=>wall.appendChild(makeTile(id,y,x))));
  const columns=rows[0].length,step=PI/9;
  const introDuration=1440,cruise=1.2/18500;
  let flying=!openingSeen&&!entered&&!reduced.matches;
  // Only the approach needs the long side walls. Their prints are inert
  // and leave the scene before the 75 interactive exhibits start touring.
  const approach=[];
  function addAisle(j,offset){
   const strip=tiles.map((row,i)=>{
    const source=row[(j+offset+i*2+columns*2)%columns];
    const print=document.createElement('div');
    print.className='ga-tile ga-aisle';
    print.setAttribute('aria-hidden','true');
    print.append(source.firstChild.cloneNode(true));
    wall.append(print);
    return print
   });
   approach.push([j,strip])
  }
  if(flying){
   for(let i=0;i<12;i++){
    addAisle(-6-i,4);
    addAisle(10+i,8)
   }
  }
  let elapsed=0,zoom=entered?1:0,raf,animating=false;
  let width,height,mobile,lens,side,curves,idleFrame=0,last=0;
  let paused=false,hover=false,inView=true,touching=false,ready=!flying;
  openingSeen=true;
  function layout(){
   width=el.clientWidth;height=el.clientHeight;mobile=width/height<=1.15||width<=700;
   lens=mobile?Math.max(.655*height,Math.min(width*1.24,height*.84)):Math.max(.663*width,Math.min(width*.72,height*1.34));
   side=mobile?-12+(width*.198/lens+.121)*10:-6.728;
   const bend=v=>{
    const a=v*(mobile?.20:.222);
    return [12-10.25*(1-cos(a)),10.25*sin(a)]
   };
   curves=rows.map((_,i)=>[bend(2-i+.4625),bend(2-i-.4625)]);
   draw()
  }
  function draw(wallOnly=false){
   const w=width,h=height,t=zoom,bob=sin(PI*t)**2;
   // Straight dolly from the entrance to the visitor. The eye stays on
   // the illuminated figure while the nearest prints pass on both sides.
   const u=elapsed/introDuration,q=flying?(1-u)**2*(1+.45*u):0;
   const X=side*(1-t)-.45*t;
   const Z=(-24.7-(mobile?25:43)*q)*(1-t)-5.8*t;
   const Y=-.2-1.72*q+3.1*bob-2.38*t;
   const f=lens*(1+.18*t);
   const yaw=(mobile?-.12:-.104)*(1-q)*(1-t);
   const pitch=-.12*bob+.04*t;
   const cy=((mobile?.343:.402)*(1-q)*(1-t)+.47*(q+t))*h;
   const ca=cos(yaw),sa=sin(yaw),cp=cos(pitch),sp=sin(pitch);
   function project(x,y,z){
    const rx=ca*(x-X)-sa*(z-Z),rz=sa*(x-X)+ca*(z-Z);
    const ry=cp*(y-Y)-sp*rz,depth=sp*(y-Y)+cp*rz;
    return [w*.5+f*rx/depth,cy-f*ry/depth,depth]
   }
   function edge(j){
    const a=j*step,arc=Math.max(0,Math.min(PI,a));
    const x=-cos(arc),z=sin(arc),tail=12*Math.min(0,a,PI-a);
    return ([r,y])=>project(r*x,y,r*z+tail);
   }
   function strip(j,index,extra){
    const left=edge(j-.47),right=edge(j+.47);
    for(let row=0;row<tiles.length;row++){
     const tile=extra?extra[row]:tiles[row][index],[top,bottom]=curves[row];
     const pts=[left(top),right(top),right(bottom),left(bottom)];
     const visible=pts.every(p=>p[2]>.01)&&!pts.every(p=>p[0]<-8)&&!pts.every(p=>p[0]>w+8)&&!pts.every(p=>p[1]<-8)&&!pts.every(p=>p[1]>h+8);
     if(tile.hidden===visible)tile.hidden=!visible;
     if(visible)extra?fit(tile,pts,270,180):fit(tile,pts);
    }
   }
   for(let col=0;col<columns;col++){
    const j=(col+wallPhase+.78)%columns-5.78;
    strip(j,col)
   }
   if(flying)for(const [j,prints] of approach)strip(j,null,prints);
   if(wallOnly)return;
   const stageX=mobile?side+16.6*(.108*w/lens-.12):w<982?-7.75:-5.55;
   const [mx,my,depth]=project(stageX*(1-t),-5.7,mobile?-8.1:3.8);
   const mh=f*3.72/depth;
   light.style.cssText=`left:${mx}px;top:${my}px;width:${mh*(mobile?2.75:4.5)}px;height:${mh*1.03}px`;
   muse.style.cssText=`left:${mx}px;top:${my}px;height:${mh}px`;
   el.style.setProperty('--zoom',t);
  }
  function settle(){
   if(!flying)return;
   flying=false;ready=true;
   for(const [,prints] of approach)for(const print of prints)print.remove();
   approach.length=0;
   el.classList.remove('arriving','loading');
   el.querySelector('.ga-pass').hidden=true;
   el.querySelector('.ga-intro').inert=false;
   el.querySelector('.ga-controls').inert=false;
   wall.inert=false;
   draw();
  }
  function tick(now){
   if(last){
    const dt=Math.min(now-last,80);
    if(flying){
     elapsed=Math.min(elapsed+dt,introDuration);
     if(elapsed>=introDuration)settle();else draw();
    }else{
     wallPhase=(wallPhase+dt*cruise)%columns;
     draw(true);
    }
   }
   last=now;
   idleFrame=requestAnimationFrame(tick);
  }
  function syncPlayback(){
   const playing=ready&&!(paused||hover||touching||entered||animating||reduced.matches||document.hidden||!inView||finder.open||mast.classList.contains('menu-open')||signal.aborted);
   el.classList.toggle('touring',playing);
   if(playing&&!idleFrame)idleFrame=requestAnimationFrame(tick);
   else if(!playing){cancelAnimationFrame(idleFrame);last=idleFrame=0}
  }
  function setHover(value){
   if(hover!==value){hover=value;wall.classList.toggle("inspecting",value);syncPlayback()}
  }
  function finish(focus){
   animating=false;entered=focus;zoom=+focus;draw();
   el.classList.remove('moving');el.classList.toggle('focused',focus);
   el.querySelector('.ga-fast').hidden=true;
   const feature=el.querySelector('.ga-feature');feature.hidden=!focus;
   el.querySelector('.ga-intro').inert=focus||flying;
   el.querySelector('.ga-controls').inert=focus||flying;
   wall.inert=focus||flying;
   if(focus)feature.innerHTML=panel();
   syncPlayback();
   if(moveFocus)el.querySelector(focus?'[data-ga="exit"]':'.ga-enter').focus({preventScroll:true});
   moveFocus=false;
  }
  let moveFocus=false;
  function travel(focus,skip=false){
   settle();moveFocus=moveFocus||el.contains(document.activeElement);
   cancelAnimationFrame(raf);
   if(skip||reduced.matches)return finish(focus);
   const from=zoom,start=performance.now(),duration=(focus?800:660)*Math.abs(+focus-from);
   if(duration<10)return finish(focus);
   animating=true;setHover(false);syncPlayback();
   el.classList.add('moving');el.classList.remove('focused');
   el.querySelector('.ga-feature').hidden=true;el.querySelector('.ga-fast').hidden=!focus;
   function step(now){
    if(signal.aborted)return;
    const p=Math.max(0,Math.min((now-start)/duration,1));
    zoom=from+(+focus-from)*p*p*p*(p*(p*6-15)+10);
    draw();
    if(p<1)raf=requestAnimationFrame(step);else finish(focus)
   }
   raf=requestAnimationFrame(step)
  }
  function select(i){
   const forward=(i-focusIndex+seq.length)%seq.length<=seq.length/2;
   focusIndex=(seq.length+i)%seq.length;
   const b=document.activeElement?.dataset.ga;
   const byNumber=document.activeElement?.hasAttribute('data-pick');
   el.querySelector('.ga-feature').innerHTML=panel();
   el.querySelector('.ga-pop').classList.add(forward?'ga-forward':'ga-reverse');
   if(byNumber)el.querySelector('[data-pick="'+focusIndex+'"]').focus({preventScroll:true});
   if(b==='next'||b==='prev')el.querySelector('[data-ga="'+b+'"]').focus({preventScroll:true})
  }
  el.addEventListener('click',e=>{
   const btn=e.target.closest('button');if(!btn)return;
   const {ga,tile,pick}=btn.dataset;
   if(ga==="pass"){settle();syncPlayback();return}
   if(ga==='pause'){
    settle();paused=!paused;
    btn.setAttribute('aria-pressed',String(paused));
    btn.querySelector('span').textContent=paused?'继续巡游':'暂停巡游';
    syncPlayback();return;
   }
   if(ga==='scroll')return document.getElementById('ga-edits').scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
   if(ga==='save'){
    const id=group(focusIndex).id, saved=S.saved.includes(id);
    if(saved)S.saved=S.saved.filter(v=>v!==id);else S.saved.push(id);
    btn.setAttribute('aria-pressed',String(!saved));
    btn.querySelector('span').textContent=saved?'收藏':'已收藏';
    toast(saved?'已取消收藏':'已保存到「我的收藏」');
    return;
   }
   if(pick!=null)return select(+pick);
   if(ga==='prev'||ga==='next')return select(focusIndex+(ga==='next'?1:-1));
   if(tile!=null)focusIndex=+tile;
   if(['enter','skip','exit'].includes(ga)||tile!=null){
    if(scrollY>0)window.scrollTo(0,0);
    travel(ga!=='exit',ga==='skip')
   }
  },{signal});
  window.addEventListener('keydown',e=>{
   if(finder.open||mast.classList.contains('menu-open')||scrollY>height*.6)return;
   if(e.key==='Escape'&&flying){settle();syncPlayback();return}
   if(e.key==='Escape'&&(entered||animating))travel(false);
   if(entered&&!animating&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();select(focusIndex+(e.key==='ArrowLeft'?-1:1))}
  },{signal});
  let start;
  el.addEventListener('touchstart',e=>{
   start=e.touches.length===1?e.touches[0]:null;
   touching=true;syncPlayback()
  },{signal,passive:true});
  function releaseTouch(){touching=false;syncPlayback()}
  el.addEventListener('touchcancel',releaseTouch,{signal,passive:true});
  el.addEventListener('touchend',e=>{
   releaseTouch();
   if(!start||animating||flying)return;
   const d=e.changedTouches[0],dx=d.clientX-start.clientX;
   if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(d.clientY-start.clientY)*1.5){
    if(!entered){
     const picked=e.target.closest('[data-tile]');
     if(picked)focusIndex=+picked.dataset.tile;
     travel(true)
    }else select(focusIndex+(dx<0?1:-1))
   }
  },{signal,passive:true});
  // Browser pointerover also fires when a moving print reaches a still
  // cursor. Only real pointer movement after the fly-by should pause it.
  wall.addEventListener('pointermove',e=>{
   if(e.pointerType==='mouse'&&!flying){
    setHover(!!e.target.closest('.ga-tile'));
   }
  },{signal});
  wall.addEventListener('pointerleave',()=>setHover(false),{signal});
  const visibility=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;syncPlayback()});
  visibility.observe(el);
  const overlays=new MutationObserver(syncPlayback);
  overlays.observe(finder,{attributes:true,attributeFilter:['open']});
  overlays.observe(mast,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',syncPlayback,{signal});
  reduced.addEventListener('change',()=>{settle();syncPlayback()},{signal});
  const dimensions=new ResizeObserver(layout);
  dimensions.observe(el);
  signal.addEventListener('abort',()=>{
   cancelAnimationFrame(raf);cancelAnimationFrame(idleFrame);
   visibility.disconnect();overlays.disconnect();dimensions.disconnect();
  });
  if(flying){
   el.classList.add('arriving','loading');
   el.querySelector('.ga-pass').hidden=false;
   const prints=['muse',...new Set(seq.map(id=>photoIndex[id].key))];
   // Decode directly from the local atlases, including prints just beyond
   // the view frustum. No reading styles or fetching new data on each frame.
   const warm=prints.map(key=>{
    const img=new Image();
    img.src=window.FolioWall?.[key]||issueAtlas[key]||folioSources[key]||sampleAtlas[key]||liveAtlas[key];
    return img.decode()
   });
 
   Promise.allSettled(warm).then(()=>{
    if(signal.aborted||!flying)return;
    el.classList.remove('loading');
    requestAnimationFrame(()=>{if(!signal.aborted){ready=true;syncPlayback()}});
   });
  }
  layout();finish(entered)

 }
 window.homePage=()=>{
  const controller=new AbortController();
  window.galleryLeave=()=>controller.abort();
  rootPage.innerHTML=intro()+`<div class="ga-below">
  <section class="wrap ga-edits" id="ga-edits">${sectionHead('01　/　社区灵感','本周精选','从通勤白衬衫到街头工装，挑一套试试。','discover','去发现')}
    <div class="ga-weekly">${weeklyCards()}</div>
    <div class="ga-switch"><button aria-label="上一组精选" class="ga-round" data-slide="-1">${icon('back')}</button><span>${num(highlight+1)}　/　${num(seq.length)}</span><button aria-label="下一组精选" class="ga-round" data-slide="1">${icon('arrow')}</button></div>
  </section>
  <section class="ga-demo">${mixer()}</section>
  <section class="wrap ga-market">${sectionHead('03　/　同款商城','单品精选','照着搭一整套，或只挑一件加入你的衣橱。','shop','逛商城')}
    <div class="ga-shop">${merchandise()}</div>
  </section></div>`;
  mountScene(document.getElementById('gallery'),controller.signal);
  const mixObserver=new IntersectionObserver(entries=>{
   if(!entries.some(e=>e.isIntersecting)||controller.signal.aborted)return;
   mixObserver.disconnect();
   window.addEventListener('folioart',showPieces,{signal:controller.signal});
   showPieces()
  },{rootMargin:'320px'});
  mixObserver.observe(rootPage.querySelector('.ga-demo'));
  controller.signal.addEventListener('abort',()=>mixObserver.disconnect(),{once:true});
  rootPage.querySelector('.ga-below').addEventListener('click',e=>{
   const action=e.target.closest('button')?.dataset;if(!action)return;
   if(action.slide){highlight=(seq.length+highlight+Number(action.slide)*(innerWidth>700?3:1))%seq.length;rootPage.querySelector('.ga-weekly').innerHTML=weeklyCards();rootPage.querySelector('.ga-switch span').textContent=num(highlight+1)+'　/　'+num(seq.length)}
   if(action.step!=null||action.random!=null){
    const lists=mixOptions();
    const choice=action.random!=null?3:Number(action.step);
    lists.forEach((options,i)=>{
     if(options.length<2||(choice!==i&&choice!==3))return;
     const old=options.findIndex(p=>p.id===picked[i]);
     const delta=choice===3?1+Math.floor(Math.random()*(options.length-1)):Number(action.direction);
     picked[i]=options[(old+options.length+delta)%options.length].id;
    });
    const box=rootPage.querySelector('.ga-demo');
    const hadFocus=document.activeElement?.matches(':focus-visible');
    const fromBoard=document.activeElement?.matches('.mix-item');
    box.innerHTML=mixer(choice);showPieces();
    if(hadFocus)box.querySelector(choice===3?'[data-random]':(fromBoard?'.mix-item':'.mix-line button')+'[data-step="'+choice+'"][data-direction="'+action.direction+'"]')?.focus({preventScroll:true});
   }
   if(action.filter){category=action.filter;rootPage.querySelector('.ga-shop').innerHTML=merchandise()}
  });
 }
})();
