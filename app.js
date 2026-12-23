'use strict';
const mast=document.getElementById('mast'), finder=document.getElementById('finder'), rootPage=document.getElementById('main');
window.addEventListener('folioprefs',()=>{const n=mast.querySelector('[href="#shop"]');if(n)n.title=S.wished.length?'想买清单 · '+S.wished.length+' 件':'单品商城'});
const sections={home:'首页',discover:'发现',shop:'商城',studio:'试衣间',bag:'购物袋',me:'我的',author:'作者主页',look:'穿搭详情',product:'单品详情',checkout:'确认订单',orders:'我的订单',merchant:'商家工作台',ai:'AI 服务配置'};
const navMap={look:'discover',author:'discover',product:'shop',checkout:'bag',orders:'me',merchant:'me',ai:'me'};
const wordmark='<a class="wordmark" aria-label="FOLIO 首页" href="#home">FOLIO</a>';
const demoInfo=window.FolioDemo?document.createElement('dialog'):null;
if(demoInfo){
 demoInfo.className='demo-info';
 demoInfo.setAttribute('aria-labelledby','demo-heading');
 demoInfo.innerHTML=`<form method="dialog">
  <div class="between"><h2 class="serif" id="demo-heading">体验版说明</h2><button class="iconbtn" aria-label="关闭说明">${icon('close',20)}</button></div>
  <p>直接选择一套穿搭，换件单品或切换场景。无需注册，也可以不上传照片。</p>
  <h3>照片与尺寸</h3><p>创建个人模特时，请使用已获授权的照片。照片与尺寸仅在本页处理，写实效果提供样例预览。</p>
  <h3>临时数据</h3><p>穿搭和评论只有你能看见。刷新或关闭页面后，本次数据会清空。喜欢的搭配请先保存到设备。</p>
  <h3>模拟购物</h3><p>下单、支付、发货和售后都在本页模拟。无需填写地址，不会扣款或寄送商品。</p>
  <p><a href="https://github.com/lin-AILab/folio-virtual-tryon" target="_blank" rel="noreferrer noopener" style="text-decoration:underline">查看开源项目与下载说明 ↗</a></p>
  <button class="btn">继续体验</button>
 </form>`;
 demoInfo.addEventListener('click',e=>{if(e.target===demoInfo)demoInfo.close()});
 document.body.append(demoInfo)
}
mast.innerHTML=`<div class="nav-shell">
  ${demoInfo?`<div class="demo-brand">${wordmark}<button type="button" data-nav="demo" aria-label="体验版说明，数据刷新后清空" aria-haspopup="dialog" title="体验版 · 数据刷新后清空"><span>体验版</span></button></div>`:wordmark}
  <nav class="main-nav" aria-label="主导航">${['home','discover','shop','studio'].map(k=>`<a href="#${k}">${sections[k]}</a>`).join('')}<a href="#me/wardrobe">我的衣橱</a></nav>
  <nav class="account-nav" aria-label="个人与搜索">
    <button aria-label="搜索穿搭或单品" data-nav="search">${icon('search',21)}</button><span class="nav-divider"></span>
    <a href="#bag" aria-label="购物袋">${icon('bag',20)}<span class="nav-label">购物袋</span><span class="nav-badge"></span></a>
    <a href="#me" aria-label="我的">${icon('user',20)}<span class="nav-label">我的</span></a>
    <button class="nav-menu" aria-expanded="false" aria-label="展开导航" data-nav="menu">${icon('menu',22)}</button>
  </nav></div>`;
document.getElementById('foot').innerHTML=`<div class="footer-main">
  <div class="foot-sign">${wordmark}<p>记录你的日常穿搭，遇见更多搭配灵感。</p></div>
  ${[['探索','home','discover','shop'],['个人空间','studio','me/saved','me/drafts'],['服务','orders','merchant','bag',...(demoInfo?[]:['ai'])]].map(([title,...links])=>`<div class="foot-group"><span>${title}</span>${links.map(k=>`<a href="#${k}">${sections[k]||({'me/saved':'我的收藏','me/drafts':'试衣草稿'})[k]}</a>`).join('')}</div>`).join('')}
  <button class="iconbtn" aria-label="回到顶部" data-top>${icon('up')}</button></div>
  <div class="between foot-info"><span>© FOLIO 工作室</span><span>${demoInfo?'体验版 · 发布与购物为本地模拟，刷新后数据清空。':'本地体验版 · 试穿资料刷新后重置。AI 服务配置由本机服务管理。'}</span></div>`;
document.querySelector('[data-top]').onclick=()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
let currentPage='', showingModel=false;
function updateNav(){
 const count=S.bag.reduce((sum,entry)=>sum+entry.qty,0);
 mast.querySelector('.nav-badge').textContent=count?count:'';
 mast.querySelectorAll('nav a').forEach(a=>{
  if(a.hash===(location.hash==='#me/wardrobe'?'#me/wardrobe':'#'+(navMap[currentPage]||currentPage)))a.setAttribute('aria-current','page');
  else a.removeAttribute('aria-current');
 });
}
function menu(set){
 mast.classList.toggle('menu-open',set);
 const b=mast.querySelector('.nav-menu');b.setAttribute('aria-expanded',String(set));
 b.setAttribute('aria-label',set?'收起导航':'展开导航');
 b.innerHTML=icon(set?'close':'menu',22)
}
function openSearch(){
 let scope=['shop','product'].includes(currentPage)?'shop':'discover';
 finder.innerHTML=`<form><div class="between"><h2 class="serif">搜索</h2><button type="button" aria-label="关闭搜索" class="iconbtn" data-close>${icon('close')}</button></div>
 <div class="row"><button type="button" data-scope="discover">穿搭</button><button type="button" data-scope="shop">单品</button></div>
 <div class="row find-row">${icon('search',24)}<input autofocus type="search" maxlength="45" required aria-label="搜索关键词"><button aria-label="开始搜索" class="iconbtn">${icon('arrow',25)}</button></div>
 <div class="row find-tags"></div></form>`;
 const input=finder.querySelector('input');
 function sync(){
  finder.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',String(scope===b.dataset.scope)));
  input.placeholder=scope==='shop'?'搜索单品、颜色或店铺':'搜索风格、穿搭或作者';
  finder.querySelector('.find-tags').innerHTML='<span class="muted">试试这些</span>'+(scope==='shop'?['针织','手袋','风衣','衬衫']:['通勤','小林','极简','复古']).map(t=>`<a href="#${scope}/${t}">${t}</a>`).join('');
 }
 sync();finder.showModal();
 finder.onclick=e=>{
  const b=e.target.closest('button');
  if(b?.dataset.scope){scope=b.dataset.scope;sync();input.focus()}
  if(b?.hasAttribute('data-close')||e.target.closest('a')||e.target===finder)finder.close();
 };
 finder.querySelector('form').onsubmit=e=>{e.preventDefault();if(input.value.trim()){finder.close();go(scope+'/'+encodeURIComponent(input.value.trim()))}};
}
mast.addEventListener('click',e=>{
 const b=e.target.closest('[data-nav]')?.dataset.nav;
 if(b==='menu')menu(!mast.classList.contains('menu-open'));
 else{menu(false);if(b==='search')openSearch();else if(b==='demo')demoInfo?.showModal()}
});
document.addEventListener('click',e=>{
 if(mast.classList.contains('menu-open')&&!e.composedPath().includes(mast))menu(false);
 const link=e.target.closest('a[href^="#"]');
 if(link&&link.hash===location.hash){e.preventDefault();if(showingModel){menu(false);return}route()}
});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&mast.classList.contains('menu-open'))menu(false)});
function tryLookPath(id){
 return (findLook(id)?.studioPhoto||[10,13,14].includes(Number(id))||(id>=16&&id<=28))?'#studio/model/set'+id:'#studio/look/'+id;
}
function go(path){const next='#'+path.replace(/^#/,'');if(location.hash===next)route();else location.hash=next}
const dock=document.getElementById('dock');
dock.innerHTML=[['home','home'],['discover','compass'],['studio','hanger'],['shop','store'],['me','user']].map(([k,symbol])=>
 `<a href="#${k}" data-section="${k}"><span>${icon(symbol,k==='studio'?23:20)}</span>${sections[k]}</a>`).join('');
const shade=()=>{
 mast.classList.toggle('over',currentPage==='home'&&scrollY<36);
 // Let the entrance run edge to edge. The dock appears below the gallery.
 dock.classList.toggle('in-gallery',currentPage==='home'&&scrollY<innerHeight*.74);
};
document.addEventListener('click',e=>{
 const back=e.target.closest('a[data-origin-back]');
 if(!back||!FolioFit.back()||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
 if(back.hash===FolioFit.back().href){e.preventDefault();history.back()}
});
window.addEventListener('scroll',shade,{passive:true});
function route(){
 let [page,sub='',id='']=location.hash.slice(1).split('/').map(v=>{try{return decodeURIComponent(v)}catch{return ''}});
 if(!Object.hasOwn(sections,page))page='home';
 if(page==='studio'&&sub==='fit'&&+id>=16&&+id<=48)sub='product';
 if(currentPage==='home')window.galleryLeave?.();
 if(currentPage==='ai')window.aiLeave?.();
 if(showingModel)window.modelLeave?.();
 else if(currentPage==='studio')window.studioLeave?.();
 if(finder.open)finder.close();
 if(demoInfo?.open)demoInfo.close();
 menu(false);
 currentPage=page;
 showingModel=page==='studio'&&(!sub||['model','fit','adjust'].includes(sub));
 document.body.className='at-'+page+(showingModel?' at-atelier':'')+(['home','shop','discover','author','me','orders'].includes(page)?' with-dock':'');
 for(const a of dock.children){
  if(a.dataset.section===(navMap[page]||page))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 window.scrollTo(0,0);
 shade();updateNav();
 document.title='FOLIO · '+(page==='home'?'穿搭展廊':sections[page]);
 rootPage.innerHTML='';
 if(page==='home')window.homePage();
 else if(page==='ai'&&!window.FolioDemo)window.aiPage();
 else if(showingModel)window.modelPage(sub,id,visits.get(activeEntry)?.room);
 else if(page==='studio')window.studioPage(sub,id);
 else if(['shop','product','bag','checkout','orders','merchant'].includes(page))window.shopPage(page,sub,id);
 else window.communityPage(page,sub,id);
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
// Back/forward restores the part of the gallery, product grid or feed the
// visitor was reading. The history entry contains an opaque key, never a photo.
const visitPositions=new Map();
const visits=new Map();
let visit=0,activeEntry=0;
function visitPage(){
 // Resolve local-only settings links before recording the navigation origin.
 if(window.FolioDemo){
  let key=location.hash.slice(1).split('/')[0];
  try{key=decodeURIComponent(key)}catch{}
  if(key==='ai')history.replaceState(history.state,'','#me')
 }
 const last=visits.get(activeEntry);
 if(last){
  visitPositions.set(activeEntry,window.scrollY);
  if(showingModel)last.room=window.folioRoomState?.();
 }
 const prior=history.state?.folioEntry;
 const y=prior?visitPositions.get(prior):undefined;
 activeEntry=y==null?++visit:prior;
 if(!visits.has(activeEntry)){
  const href=location.hash||'#home',key=href.slice(1).split('/')[0];
  const name=href==='#me/wardrobe'?'衣橱':sections[key]||'首页';
  const source=last?.href===href?last.source:last?{label:'返回'+last.name,href:last.href}:null;
  visits.set(activeEntry,{href,name,source});
 }
 FolioFit.from(visits.get(activeEntry).source);
 history.replaceState({folioEntry:activeEntry},'');
 route();
 if(y!=null){
  const entry=activeEntry;
  requestAnimationFrame(()=>{if(activeEntry===entry)window.scrollTo(0,y)});
 }
}
window.addEventListener('hashchange',visitPage);
visitPage();
