(() => {
  'use strict';
  const $=s=>document.querySelector('.st-root '+s), main=()=>document.getElementById('main');
  let state, source, selected, tab, kind, mode, drag, back=[], forward=[], ticket=0;
  // Only step back into a live mirror, never a different editor or a photo form.
  const originRoom=()=>{
    const href=FolioFit.back()?.href||'';
    return /^#studio(?:\/(?:model|adjust)(?:\/[^/]+)?)?$/.test(href)?href:''
  };
  const returnToRoom=()=>{if(originRoom())window.history.back();else go('studio')};
  const onePiece=['连衣裙','连体衣','泳衣','套装'];
  const allCats=['上衣','外套','下装',...onePiece,'鞋履','配饰'];
  const orderedIds=layers=>[...layers].sort((a,b)=>a.id-b.id).map(l=>l.pid);
  const matchingSet=()=>{
    const ids=orderedIds(state.layers);
    return ids.length&&state.layers.every(l=>!l.own)&&(presetMatch(ids)||window.mixReady?.(ids));
  };
  const modelReady=l=>!l.own&&((l.pid>=16&&l.pid<=48)||!!matchingSet()||!!window.mixReady?.([l.pid]));
  let profileForm=null,profileDraft=null;
  window.studioLeave=()=>{profileForm?.();profileForm=null;profileDraft=null};
  let fitSource=null,fitRequest=0;
  const imgCache=new Map(), w=800,h=1000;
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), at=(arr,id)=>arr.find(v=>v.id===Number(id));
  const layer=()=>at(state.layers,selected);
  const item=l=>l.own?l.own:findProduct(l.pid);
  const visible=l=>item(l);
  const live=()=>state.layers.filter(visible);
  // Base garments are already part of the captured photo. Keep their links out
  // of the draggable stack so they neither render twice nor intercept gestures.
  const uniqueIds=ids=>[...new Set(ids.map(Number))].filter(id=>findProduct(id));
  const related=(ls=live(),base=state.linkedIds)=>uniqueIds([...(base||[]),...ls.filter(l=>!l.own).map(l=>l.pid)]).map(findProduct);
  const buyable=(ls,base)=>related(ls,base).filter(p=>FolioFit.available(p));
  const countSum=(ls,base)=>buyable(ls,base).reduce((v,p)=>v+p.price,0);
  const counts=(ls,base)=>{
    const total=related(ls,base).length,n=buyable(ls,base).length,own=ls.filter(l=>l.own).length;
    return ['可购 '+n+' 件',own&&'自有 '+own+' 件',total>n&&'无货 '+(total-n)+' 件'].filter(Boolean).join(' · ');
  };
  const amount=(ls,base)=>money(countSum(ls,base));
  const hasFit=()=>!!(state.onModel||state.flat||live().length);
  const btn=(key,content,cls='',off=false,extra='')=>`<button type="button" class="${cls}" data-st="${key}" ${off?'disabled':''} ${extra}>${content}</button>`;
  const action=(key,name,ico,off=false)=>btn(key,icon(ico,17)+name,'st-tool',off);
  const thumb=(p,text=p.name?(/手袋|包/.test(p.name)?'手袋图':/墨镜/.test(p.name)?'墨镜图':p.cat+'图'):'单品图')=>`<span class="st-thumb">${p.cat?imgSlot(text,p.tone,p.img,p.id):imgSlot(text,p.tone,p.img)}</span>`;
  const oval=1.22;
  let blurBack=[],blurForward=[];
  function maskDefault(){
    const photo=imgCache.get(state.photo);
    if(state.flat||state.onModel)return {x:400,y:108,r:80,strength:80,active:false,review:false};
    if(photo?.fittingExample)return {x:397,y:103,r:66,strength:66,active:false,review:false};
    const span=photo?Math.min(h,w*photo.height/photo.width):h;
    return {x:w/2,y:Math.round((h-span)/2+span*.12),
      r:clamp(Math.round(span*.104),38,220),strength:80,active:false,review:false};
  }
  function placement(p){
    const pos={
      上衣:[400,330,310,310],外套:[400,376,344,424],下装:[400,686,250,460],
      连衣裙:[400,501,354,631],连体衣:[400,542,362,766],泳衣:[400,367,241,408],套装:[400,532,376,765],鞋履:[400,937,210,77],
      配饰:/眼镜|墨镜/.test(p.name)?[400,115,116,46]:[612,510,162,198]
    };
    // Align each sample's collar or waistband, while preserving its own cutout ratio.
    const samples={
      1:[400,366,350,386],3:[400,678,303,498],4:[400,476,393,645],
      5:[400,362,380,382],6:[400,645,346,444],7:[400,373,370,410],
      8:[400,904,148,120],10:[400,662,360,478],11:[400,353,397,381],
      12:[400,677,240,505],13:[400,354,397,356],14:[400,656,380,471],15:[400,359,360,382],
      16:[400,373,324,360],17:[400,370,321,410],18:[400,360,359,387],
      19:[400,538,318,235],20:[400,544,295,247],21:[400,542,295,231],
      22:[400,809,155,305],23:[400,896,152,152],24:[400,809,162,305],
      25:[581,628,166,155],26:[579,632,172,167],27:[585,633,163,165],
      28:[400,354,371,346],29:[400,529,309,229],30:[400,384,340,409],31:[400,585,227,334],
      32:[400,552,383,751],33:[400,385,261,378],34:[400,554,398,744],35:[400,573,443,795],
      36:[400,415,338,486],37:[400,566,407,759],38:[400,565,399,765],39:[400,507,384,677],
      40:[400,371,406,390],41:[400,366,390,375],42:[400,366,403,369],43:[400,671,275,515],
      44:[400,672,288,510],45:[400,673,287,516],46:[400,909,151,146],47:[400,920,160,135],48:[400,912,164,139]
    };
    if(p.id>=201&&p.id<=297){
      const male=p.gender==='男';
      let base={
        上衣:[400,324,male?340:305,322],外套:[400,340,male?362:338,375],
        下装:[400,661,male?256:271,529],连衣裙:[400,548,406,750],
        泳衣:[400,350,234,376],配饰:[552,594,139,155],鞋履:[400,927,155,131]
      }[p.cat];
      if([221,224,225].includes(p.id))base=[400,495,265,203];
      if([228,229,230].includes(p.id))base=[400,613,322,435];
      if([203,204,205,209].includes(p.id))base=[400,281,275,235];
      if(p.id===260||p.id===294)base=[400,482,384,643];
      if(p.id===236)base=[400,857,127,105];
      if(p.id===249||p.id===296)base=[400,858,172,218];
      if(p.id===283||p.id===292)base=[400,64,146,102];
      if(p.id===284)base=[435,333,137,187];
      if(p.id===285)base=[276,500,42,56];
      if(p.id===286)base=[400,427,156,66];
      if(p.id===287)base=[400,206,104,87];
      if(p.id===288)base=[400,102,103,37];
      if(p.id===290)base=[400,139,87,27];
      samples[p.id]=base;
    }
    samples[11]=[400,343,350,368];
    samples[101]=samples[3];samples[102]=samples[5];
    let [x,y,width,height]=samples[p.id]||pos[p.cat]||pos.配饰;
    // A full-length portrait typically has a higher waist and longer legs
    // than the dress form. Keep the same proportions when changing pieces.
    if(state.photo){
      if([28,30,40,41,42].includes(p.id))y-=23;
      if([29,31].includes(p.id))y-=42;
      if([43,44,45].includes(p.id)){y-=12;height+=54}
      if(p.id===17){y=323;width=296;height=377}
      if(p.id===18){y=331;width=331;height=358}
      if(p.id>=19&&p.id<=21){y=487;width=288;height=221}
      if(p.id===22||p.id===24){y=843;width=158;height=302}
      if(p.id===23){y=925;width=145;height=145}
      if(p.id>=25&&p.id<=27){x=536;y=588;width=136;height=136}
    }
    if(imgCache.get(state.photo)?.fittingExample){
      const match={
        1:[397,329,282,325],5:[397,331,293,330],7:[397,337,292,353],15:[397,335,289,337],
        3:[397,665,280,575],6:[397,587,302,403],8:[397,931,133,114],10:[397,621,327,461],12:[397,665,248,572],
        9:[397,101,104,39],16:[397,348,288,320],17:[397,322,257,334],18:[397,327,290,308],
        19:[397,473,270,210],20:[397,473,254,207],21:[397,473,266,209],22:[397,826,160,309],
        23:[397,911,140,140],24:[397,826,164,309],25:[539,612,133,124],26:[539,616,135,128],27:[538,614,129,131],
        28:[397,325,302,316],29:[397,467,260,199],30:[397,344,315,362],31:[397,516,228,304],
        32:[397,549,339,765],33:[397,335,225,365],34:[397,543,342,749],35:[397,568,428,799],
        36:[397,362,290,442],37:[397,552,365,771],38:[397,551,361,772],39:[397,491,345,694],
        40:[397,334,323,338],41:[397,330,321,332],42:[397,331,323,335],43:[397,647,238,562],
        44:[397,652,245,566],45:[397,649,245,562],46:[397,909,144,139],47:[397,917,151,129],48:[397,916,140,129]
      }[p.id];
      if(match)[x,y,width,height]=match;
    }
    // Fit to the photo itself, excluding any padding above or below a wider image.
    const photo=imgCache.get(state.photo);
    if(photo){
      const fit=Math.min(1,w*photo.height/(h*photo.width));
      x=w/2+(x-w/2)*fit;y=h/2+(y-h/2)*fit;
      width*=fit;height*=fit;
    }
    if(state.onModel){
      x=400+(x-400)*.72;y=55+y*.85;
      width*=.72;height*=.85;
      if(p.cat==='鞋履')y=850;
    }
    return {x,y,width,height,scale:1,angle:0};
  }
  const depth=l=>[19,20,21,29,31].includes(l.pid)?3.5:onePiece.includes(item(l).cat)?2:['鞋履','下装',null,'上衣','外套','配饰'].indexOf(item(l).cat);
  function prepare(p,own){
    return {id:++ticket,own:own?{...p}:null,pid:own?null:p.id,...placement(p)};
  }
  function start(sub,id){
    state={id:Date.now(),layers:[],baseIds:[],linkedIds:[],photo:'',title:'',desc:'',tag:'日常',source:null};
    selected=null; source=null; back=[];forward=[];blurBack=[];blurForward=[];tab='shop';kind='全部';mode='choose';
    if(sub==='draft'){
      const d=at(S.drafts,id);
      if(d){
        state=structuredClone(d.studio);
        state.baseIds=uniqueIds(state.baseIds||[]);
        state.linkedIds=state.baseIds.filter(pid=>(state.linkedIds||[]).includes(pid));
        source=findLook(state.source);
        state.layers=state.layers.filter(item);
        mode='edit';
      }else toast('找不到这份草稿');
    }else if(sub==='look'&&(source=findLook(Number(id)))){
      state.source=source.id;
      state.layers=uniqueIds(source.items).map(i=>prepare(findProduct(i),false)).sort((a,b)=>depth(a)-depth(b));
    }else if((sub==='mix'||sub==='profile')&&id){
      const ids=[...new Set(id.split('-').map(Number))];
      state.layers=ids.map(findProduct).filter(Boolean).slice(0,12).map(p=>prepare(p,false)).sort((a,b)=>depth(a)-depth(b));
      state.title='我的自由搭配';
      state.mixed=true;
    }else if(sub==='product'||sub==='own'){
      const own=sub==='own', p=own?at(S.wardrobe,id):findProduct(Number(id));
      if(p&&!p.off){state.layers=[prepare(p,own)];tab=own?'own':'shop'}
    }
    if(!state.mask)state.mask=maskDefault();
    if(state.flat)mode='publish';
    const needsManual=state.layers.some(l=>!modelReady(l))||(!state.layers.length&&source?.own.length);
    state.tryMode=sub==='profile'?'model':needsManual||state.active?'manual':'model';
    if(state.pinned)state.pinned=state.pinned.filter(item);
    selected=live().at(-1)?.id;
  }
  function render(){
    drag=null;
    profileForm?.();profileForm=null;
    if(mode==='choose'&&state.tryMode==='model'){
      const layers=FreeWear.get(state.layers.map(l=>l.pid))?state.layers:state.layers.filter(modelReady);
      profileDraft ||= {gender:maleSample()};
      profileForm=PersonalModel.setup(main(),profileDraft,{
        ids:orderedIds(layers),omitted:layers.length!==state.layers.length||!!source?.own.length,
        commit(){fitSource=source?.id??null},
        manual(){state.tryMode='manual';render()},
        cancel(){
          if(state.active){mode='edit';profileDraft=null;render()}
          else returnToRoom()
        }
      });
      return;
    }
    const catalog=$('.st-items'), catTabs=$('.st-cats'),stack=$('.st-layerstack');
    const scroll=[catalog?.scrollLeft||0,catalog?.scrollTop||0];
    const catX=catTabs?.scrollLeft||0,stackY=stack?.scrollTop||0;
    const focus=document.activeElement;
    main().innerHTML=`<div class="st-root"><input type="file" accept="image/png,image/jpeg,image/webp" hidden id="st-file">
      <div class="st-grid st-${mode}">${({choose,edit,publish})[mode]()}</div>
      <dialog id="st-dialog" class="st-dialog"></dialog></div>`;
    const root=document.querySelector('.st-root');
    if($('.st-items')){
      $('.st-items').scrollTo(...scroll);
      $('.st-cats').scrollLeft=catX;
      $('.st-layerstack').scrollTop=stackY;
    }
    if(focus?.id)document.getElementById(focus.id)?.focus({preventScroll:true});
    else if(focus?.dataset.st)Array.from(root.querySelectorAll('[data-st]')).find(b=>b.dataset.st===focus.dataset.st)?.focus({preventScroll:true});
    root.onclick=act;
    root.oninput=inputs;
    $('#st-file').onchange=e=>readFile(e.target.files[0]);
    const drop=$('.st-drop');
    if(drop){
      drop.ondragover=e=>{e.preventDefault();drop.classList.add('is-over')};
      drop.ondragleave=()=>drop.classList.remove('is-over');
      drop.ondrop=e=>{e.preventDefault();drop.classList.remove('is-over');readFile(e.dataTransfer.files[0])};
    }
    const c=$('#st-board');
    if(c){
      c.onpointerdown=begin;c.onpointermove=move;c.onpointerup=c.onpointercancel=c.onlostpointercapture=end;
      c.onkeydown=keys;
      draw();
    }
  }
  const maleSample=()=>profileDraft?profileDraft.gender:source?.gender?source.gender==='男':state.layers.length?state.layers.some(l=>item(l)?.gender==='男'&&!item(l)?.unisex):!!window.usingMaleModel?.();
  function choose(){
    const incompatible=state.layers.some(l=>!modelReady(l))||(!state.layers.length&&source?.own.length);
    const method=(key,name,iconName)=>btn('method:'+key,icon(iconName,18)+name,state.tryMode===key?'is-current':'',false,'aria-pressed="'+(state.tryMode===key)+'"');
    const first=state.layers[0], p=first&&item(first),title=state.mixed?'我的自由搭配':source?.title||p?.name||'从一张照片开始';
    const ref=source?'穿搭原作参考图':p?p.name+'参考图':'试衣间 · 人物示例图'+(maleSample()?' · 男模':'');
    return `<aside class="st-vstack st-intro">
      <div class="st-kicker">${source?'穿搭灵感':p?'所选单品':'照片试穿'} &nbsp;/&nbsp; 01</div>
      ${state.mixed&&state.layers.length>1?`<div class="st-hero st-combo">${state.layers.slice(0,4).reverse().map(item).map(piece=>`<span>${imgSlot(piece.name+'图',piece.tone,piece.img,piece.id)}</span>`).join('')}</div>`:`<div class="st-hero">${p&&!source?imgSlot(ref,p.tone,p.img,p.id):imgSlot(ref,source?.tone??3,source?.img||'')}</div>`}
      <h2>${esc(title)}</h2>
      <p>${state.mixed?'已选单品会带入试衣间。想加入自己的衣服，可切换到手动叠图。':source?'@'+esc(source.author)+' 的搭配。你可以替换每一件单品，保留喜欢的部分。':p?'选好试穿方式，再用你的照片看看搭配效果。':'选一张光线均匀、面部清晰的正面照片，看看喜欢的穿搭。'}</p>
      ${source?`<a class="st-link" href="#look/${source.id}">返回原帖</a>`:`<a class="st-link" href="#discover">去发现挑一套</a>`}
    </aside>
    <section class="st-start st-vstack">
      <a class="st-model-link" href="#studio">${icon('back',16)} 返回虚拟试衣间</a>
      <h1>${state.active?'更换试穿照片':'用我的照片试穿'}</h1>
      <div class="st-method" role="group" aria-label="试穿方式">
        ${method('model','个人模特','hanger')}${method('manual','手动叠图','layers')}
      </div>
      <p class="st-method-copy">保留照片中的身形与背景，亲手拖动、缩放每件衣服，也能加入自己的衣物。</p>
      ${incompatible?`<p class="st-notice">本次搭配含仅支持手动叠图的单品。切换到个人模特会改用可试款。</p>`:''}
      <p class="st-local">请使用头顶和双脚完整入镜的单人正面全身照。${window.FolioDemo?'照片仅在本页处理。':''}</p>
      ${state.onModel?'<p class="st-notice">更换底图后另存草稿，原搭配保留在旧草稿。手动添加的单品会跟随新照片。</p>':''}
      <div class="st-drop">
        ${icon('upload',30)}
        <h3>拖入全身照，或从设备上传</h3>
        <small>JPG、PNG、WebP · 10 MB 以内</small>
        ${btn('photo','选择照片','st-fill')}
        <div class="st-samples">${profileDraft?.photo&&!profileDraft.photo.sample?btn('useOriginal','使用刚才的原照','st-link'):''}${btn('portrait','用模特照片试穿','st-link')}${btn('demo','使用示例人台试穿','st-link')}</div>
      </div>
      <p class="st-local">${icon('lock',14)} 原照仅在本页处理，不会上传。刷新后照片和草稿清除。</p>
      ${state.active?btn('cancelPhoto','保留原照片，返回编辑','st-link'):''}
    </section>
    <aside class="st-vstack st-picks">
      <h2>${p?'带入试衣间':'手动叠图指南'}</h2>
      <p>${(p?'沿用已选尺码，调整画面大小不会改变购买尺码。':'进入画布后，选择商城单品，或上传自己的衣物。自有衣物不计价。')}</p>
      <div class="st-cut st-vstack">
      ${state.layers.map(l=>`<div class="st-row">${thumb(item(l))}<div class="st-grow"><b>${esc(item(l).name)}</b><small>${l.own?'自有':esc(item(l).shop)}</small></div><small>${l.own?'自有':!FolioFit.available(item(l))?'暂不可购':esc(FolioFit.size(item(l)))||'可试穿'}</small></div>`).join('')}
      ${source?.own.length?`<p>原作者自有的${esc(source.own.join('、'))}不会带入。你可以换成自己的衣物。</p>`:''}
      ${state.layers.some(l=>!l.own&&!FolioFit.available(item(l)))?'<p>缺货或下架的款式仅供试搭，不计入总价。</p>':''}
      ${p?'':`<div class="st-kicker">试穿步骤</div><h3>01　挑选单品</h3><p>切换商城和衣橱，试同一件衣服的不同搭法。</p><h3>02　调整位置</h3><p>拖动、缩放或旋转，让每件衣服和照片对齐。</p><h3>03　保存或发布</h3><p>先保留私密草稿，也可以模糊面部后分享。</p>`}
      </div>
      ${S.drafts.length?`<div class="st-cut"><h3>继续编辑草稿</h3>${S.drafts.slice(0,3).map(d=>`<a class="st-row st-draft" href="#studio/draft/${d.id}">${thumb(d,'草稿封面')}${esc(d.title)}${icon('arrow',18)}</a>`).join('')}</div>`:''}
    </aside>`;
  }
  function catalog(){
    const saved=S.looks.filter(l=>S.saved.includes(l.id)).flatMap(l=>l.items);
    const pool=tab==='own'?S.wardrobe:tab==='wish'?S.wished.map(findProduct):S.products;
    const list=pool.filter(p=>(tab==='own'||FolioFit.available(p))&&(tab!=='saved'||saved.includes(p.id))&&(kind==='全部'||kind===p.cat));
    const opt=(key,label,current)=>btn(key,label,current?'is-current':'',false,'aria-pressed="'+current+'"');
    return `<div class="st-tabs" role="group" aria-label="单品来源">${[['shop','商城'],['own','我的衣橱'],['wish','想买'],['saved','收藏']].map(([k,v])=>opt('tab:'+k,v,k===tab)).join('')}</div>
      <div class="st-cats" role="group" aria-label="单品分类">${['全部',...allCats].map(k=>opt('cat:'+k,k,k===kind)).join('')}</div>
      <div class="st-items">${list.map(p=>{
        const worn=state.layers.some(l=>(tab==='own'?l.own?.id:l.pid)===p.id)||(tab!=='own'&&state.linkedIds.includes(p.id));
        return btn('add:'+p.id,`<span class="st-art">${imgSlot(p.name+'图',p.tone,p.cutout||p.img,p.id)}${worn?'<span class="st-chip">已选</span>':''}</span><span>${esc(p.name)}</span><small>${tab==='own'?'自有':money(p.price)}</small>`,worn?'is-current':'');
      }).join('')||`<p>${tab==='own'?'这里还没有这类衣物。':tab==='wish'?'这里还没有对应的想买单品，可在商城点爱心加入。':tab==='saved'?'暂无对应收藏，去发现页收藏穿搭后再来。':'这个分类暂无可试穿商品。'}</p>`}</div>
      ${btn('import',icon('plus',18)+'上传我的衣服','st-border st-full')}`;
  }
  const board=()=>`<canvas id="st-board" width="800" height="1000" tabindex="0" aria-label="${mode==='edit'?'试衣画布，拖动或按方向键移动单品':'发布成图，开启面部模糊后可点选位置、拖动或用方向键微调范围'}"></canvas>`;
  function baseLinks(){
    if(!state.baseIds.length)return '';
    return btn('links',`<span>原搭配 · 关联 ${state.linkedIds.length}/${state.baseIds.length} 件</span><b>调整 ${icon('arrow',15)}</b>`,'st-row st-links');
  }
  function edit(){
    const l=layer(), lock=!l||l.lock, ls=live(), buying=buyable(ls);
    return `<aside class="st-catalog">${catalog()}</aside>
      <section class="st-vstack st-work${ls.length?'':' st-bare'}">
        <div class="st-row"><h1>手动叠图</h1>
         <div class="st-row">${action('undo','撤销','undo',!back.length)}${action('redo','重做','redo',!forward.length)}${btn('preview','预览','st-mobile-preview',!hasFit())}</div>
        </div>
        ${state.onModel?`<div class="st-model-basis"><a href="${esc(originRoom()||'#studio')}" data-origin-back>${icon('back',15)} 返回模特换装</a>${state.baseIds.length?btn('links','原搭配清单 '+state.linkedIds.length+'/'+state.baseIds.length+' '+icon('arrow',15),'st-basis-link'):''}</div>`:''}
        <div class="st-board-wrap">${board()}
         <div class="st-overlay st-row">
          ${ls.length?btn('compare','查看原照','',false,'aria-pressed="false"'):''}${btn('changePhoto','更换照片','st-right')}
         </div>
        </div>
        <div class="st-abstrip st-row">
          ${state.pinned?`<div>${btn('clearPin','方案一 '+icon('close',13),'st-pin',false,'aria-label="移除已固定的方案一"')}<small>编辑方案二</small></div>${btn('split','左右对比　'+icon('expand',14),'st-link')}`
          :`<small>${ls.length?'换件单品，对比前后效果':'选择单品叠加到照片上'}</small>${hasFit()?btn('pin',icon('layers',15)+'固定为方案一','st-link'):btn('import',icon('plus',15)+'上传衣物','st-link')}`}
        </div>
        <div class="st-tools">
         ${action('rotate','旋转','rotate',lock)}
         ${action('up','上移','up',lock||l===ls.at(-1))}
         ${action('down','下移','down',lock||l===ls[0])}
         ${action('lock',l?.lock?'解锁':'锁定','lock',!l)}
         ${action('delete','移除','trash',lock)}
        </div>
        <label class="st-row">缩放<input type="range" min="25" max="225" value="${Math.round((l?.scale||1)*100)}" id="st-scale" ${lock?'disabled':''}><output>${Math.round((l?.scale||1)*100)}%</output></label>
        <small class="st-tip">拖动单品调整位置，拖动右下角缩放。缩放不改变尺码。</small>
      </section>
      <aside class="st-summary">
        <div class="st-row"><h2>我的搭配</h2>${btn('save','保存草稿','st-link')}</div>
        ${source&&findLook(source.id)?`<div class="st-cut st-row">${thumb(source,'原作穿搭图')}<div class="st-grow"><b>灵感来自 @${esc(source.author)}</b><small>${esc(source.title)}</small></div><a class="st-link" href="#look/${source.id}">原帖</a></div>`:''}
        <div class="st-cut st-vstack st-layerlist">${baseLinks()}<h3>叠加单品</h3><div class="st-layerstack">
         ${state.layers.slice().reverse().map(v=>`<div class="st-worn st-row ${selected===v.id?'is-current':''}">
           ${btn('select:'+v.id,`${thumb(item(v))}<span class="st-grow">${v.lock?icon('lock',12):''}${esc(item(v).name)}<small>${!visible(v)?'换全身照预览':v.own?'我的衣橱':!FolioFit.available(item(v))?'暂不可购':esc(item(v).shop)}</small></span><span>${v.own?'自有':FolioFit.available(item(v))?money(item(v).price):'—'}</span>`,'st-row st-grow')}
           ${btn('remove:'+v.id,icon('close',16),'st-x',v.lock,'aria-label="移除单品"')}</div>`).join('')||'<p>点选一件衣物，把它加到画布上。</p>'}
        </div></div>
        <div class="st-cut st-vstack">
          <div class="st-row"><span>${counts(ls)}</span><h2>${amount(ls)}</h2></div>
          ${ls.length!==state.layers.length?'<p>未显示的单品仅保留在草稿里，不会随作品发布。</p>':''}
          ${btn('preview','发布预览'+icon('arrow',18),'st-fill',!hasFit())}
          ${buying.length?btn('buy','选购这 '+buying.length+' 件商品','st-border'):''}
          <small>${icon('lock',13)} 私密草稿自动保留到本次页面关闭或刷新。</small>
          ${btn('fresh','重新搭一套','st-link')}
        </div>
      </aside>`;
  }
  function publish(){
    const canBuy=buyable().length>0;
    const list=related().map(p=>esc(p.name)+(FolioFit.available(p)?'':'（暂不可购）')).concat(live().filter(l=>l.own).map(l=>esc(l.own.name)+'（自有）'));
    return `<section class="st-vstack">
      ${btn('resume',state.flat?'←　返回虚拟试衣间':'←　返回编辑','st-link')}
      <h1>发布预览</h1><p>${window.FolioDemo?'模拟发布只在本页展示，其他人看不到。刷新前请保存到设备。':'作品仅在本次浏览中可见。保存到设备后可长期保留。'}</p>
      <div class="st-cut st-vstack st-privacy">
        <label class="st-row"><b>面部模糊</b><input id="st-mask" type="checkbox" ${state.mask.active?'checked':''}></label>
        ${state.mask.active?`<p>点照片定位，拖动或按方向键微调。请检查五官是否完全模糊。</p>
          <label>覆盖范围<input type="range" id="st-radius" min="38" max="320" value="${state.mask.r}"><output id="st-radius-value">${state.mask.r}</output></label>
          <label>模糊强度<input type="range" id="st-strength" min="20" max="100" value="${state.mask.strength}"><output id="st-strength-value">${state.mask.strength}%</output></label>
          <div class="st-row st-blur-tools">${action('undoBlur','撤销','undo',!blurBack.length)}${action('redoBlur','重做','redo',!blurForward.length)}</div>
          ${state.mask.review?`<p class="st-review">已更换照片，请重新确认模糊位置。</p>${btn('checkBlur','确认覆盖范围','st-link')}`:'<small>仅保存和发布合成图。可返回私密草稿继续调整。</small>'}`
          :'<p>未开启模糊，保存或发布的图片会显示原有面部。</p>'}
      </div>
      <div class="st-cut st-vstack st-export">${btn('download',`<span class="st-dl-icon">${icon('upload',17)}</span>保存穿搭图`,'st-border')}<small>JPG　·　1600 × 2000　·　${state.mask.active?'已模糊面部':'未开启模糊'}</small></div>
    </section>
    <div class="st-board-wrap st-proof${state.mask.active?' st-protected':''}">${board()}<span aria-hidden="true" class="st-oval"></span></div>
    <section class="st-vstack">
     <h2>作品信息</h2>
     <label>标题<input id="st-title" type="text" maxlength="36" placeholder="给这套搭配起个名字" value="${esc(state.title)}"></label>
     <label>搭配说明<textarea id="st-desc" maxlength="240" rows="3" placeholder="分享你的穿搭思路…">${esc(state.desc)}</textarea></label>
     <label>风格标签<input id="st-tag" type="text" maxlength="10" value="${esc(state.tag)}"></label>
     <div class="st-cut st-vstack"><h3>${window.FolioDemo?'搭配清单':'公开清单'}</h3>${baseLinks()}<p>${list.join('、')||'仅展示穿搭图'}</p>
     ${source&&findLook(source.id)?`<p>灵感来自 @${esc(source.author)}</p>`:''}
     ${btn('post',window.FolioDemo?'模拟发布到发现页':'确认公开发布','st-fill')}
     ${btn('private','只保留私密草稿','st-border')}
     ${canBuy?btn('buy',icon('bag',16)+'选购这套单品','st-publish-buy'):''}
     </div>
    </section>`;
  }
  // All exports are flat composites, never a reference to the uploaded photo.
  function picture(src){
    if(!src)return;
    if(!imgCache.has(src)){
      const i=new Image();imgCache.set(src,i);i.onload=refreshArt;i.src=src;
    }
    const i=imgCache.get(src);
    return i.naturalWidth?i:null;
  }
  function refreshArt(){
    if(!$('#st-board'))return;
    draw();
    if($('#st-split')){
      draw($('#st-before'),true,state.pinned);
      draw($('#st-after'),true);
    }
  }
  window.addEventListener('folioart',refreshArt);
  function draw(target,flat=false,layers=null){
    const c=target||$('#st-board');if(!c||!state)return;
    const g=c.getContext('2d'), photo=picture(state.photo),cmp=!flat&&c.dataset.compare;
    g.setTransform(c.width/w,0,0,c.height/h,0,0);
    g.imageSmoothingQuality='high';
    g.fillStyle='#e6e1d9';g.fillRect(0,0,w,h);
    g.textAlign='center';g.textBaseline='middle';
    if(photo){
      const k=Math.min(w/photo.width,h/photo.height),a=photo.width*k,b=photo.height*k;
      g.drawImage(photo,(w-a)/2,(h-b)/2,a,b);
    }else{
      g.save();
      // A neutral dress form keeps the scale of the reference consistent for both photo modes.
      const shade=g.createRadialGradient(398,954,5,398,954,190);
      shade.addColorStop(0,'#68524455');shade.addColorStop(1,'#76695800');
      g.save();g.translate(0,867);g.scale(1,.09);g.fillStyle=shade;g.fillRect(150,730,500,450);g.restore();
      const linen=g.createLinearGradient(200,0,600,40);
      ['#b5aa9d','#d3c8ba','#dbd1c4','#c9bdaf','#a39689'].forEach((s,i)=>linen.addColorStop(i/4,s));g.fillStyle=linen;
      g.fill(new Path2D('M370 155H430V177L502 209Q525 217 531 343L553 561Q559 598 538 594L525 566L485 346L471 452Q502 521 464 692L449 907Q473 924 469 948H414L400 553L386 948H331Q327 924 351 907L336 692Q298 521 329 452L315 346L275 566L262 594Q241 598 247 561L269 343Q275 217 298 209L370 177Z'));
      g.strokeStyle='#85726485';g.lineWidth=1.5;
      g.stroke(new Path2D('M370 166Q398 184 430 166 M298 212Q287 251 302 324 M502 212Q513 251 498 324 M327 447Q400 456 473 447 M327 455Q400 464 473 455'));
      g.save();g.setLineDash([5,6]);g.stroke(new Path2D('M400 181V550M310 227Q400 234 490 227M315 539Q400 551 485 539'));g.restore();
      const face=g.createRadialGradient(373,87,8,396,100,93);
      face.addColorStop(0,'#eaded0');face.addColorStop(1,'#b2a392');
      g.fillStyle=face;
      g.beginPath();g.ellipse(400,114,59,74,0,0,7);g.fill();g.restore();
      g.fillStyle='#686056';g.font='22px sans-serif';
      g.fillText('全身示例人台',106,956);
    }
    if(cmp)return;
    for(const l of layers?layers.filter(visible):live()){
      const p=item(l),im=picture(p.cutout||p.img),a=l.width*l.scale,b=l.height*l.scale;
      g.save();g.translate(l.x,l.y);g.rotate(l.angle*Math.PI/180);
      if(im){
        const k=Math.min(a/im.width,b/im.height);
        g.drawImage(im,-im.width*k/2,-im.height*k/2,im.width*k,im.height*k);
      }else if(typeof drawSamplePiece!=='function'||!drawSamplePiece(g,p,a,b)){
        const shape={
          上衣:/衫/.test(p.name)?'M-9 94L6 15L38 1Q50 18 62 1L94 15L109 94L92 95L77 39L81 100H19L23 39L8 95Z':'M0 32L17 9L39 0Q50 19 61 0L83 9L100 32L80 45L76 39L80 100H20L24 39L20 45Z',
          外套:'M0 91L8 10L39 0L50 27L61 0L92 10L100 91L83 93L76 40L80 100H20L24 40L17 93Z',
          下装:/裙/.test(p.name)?'M20 0H80L100 100H0Z':'M8 0H92L100 100H55L50 30L45 100H0Z',
          连体衣:'M0 14L13 0H87L100 14L79 20L83 42L96 100H53L50 55L47 100H4L17 42L21 20Z',
          套装:'M0 32L7 3L38 0L50 12L62 0L93 3L100 32L85 34L78 15L79 42L87 100H54L50 55L46 100H13L21 42L22 15L15 34Z',
          泳衣:'M5 0H16L26 21Q50 41 74 21L84 0H95L94 32L82 50L96 73L58 100H42L4 73L18 50L6 32Z',
          连衣裙:'M0 17L12 3L39 0Q50 9 61 0L88 3L100 17L78 22L73 36L100 100H0L27 36L22 22Z',
          配饰:/眼镜|墨镜/.test(p.name)?'M0 15H100Q100 100 76 98Q50 98 52 38H48Q50 98 24 98Q0 100 0 15':'M0 38H24C24 -12 76 -12 76 38H100L95 100H5ZM31 38H69C69 0 31 0 31 38Z',
          鞋履:'M0 75L18 3H45V100H0ZM55 3H82L100 75V100H55Z'
        };
        g.save();g.translate(-a/2,-b/2);g.scale(a/100,b/100);g.fillStyle=swatches[p.tone%9]?.[2]||'#554640';g.fill(new Path2D(shape[p.cat]||shape.上衣),'evenodd');g.restore();
        g.fillStyle=p.tone===1?'#443e37':'#fff';g.font='24px sans-serif';g.fillText(p.cat==='配饰'?'配饰图':p.cat+'图',0,p.cat==='配饰'?b*.14:0,a*.67);
      }
      g.restore();
    }
    const l=layer();
    if(mode==='edit'&&!flat&&!state.flat&&l&&visible(l)){
      const a=l.width*l.scale,b=l.height*l.scale;
      g.save();g.translate(l.x,l.y);g.rotate(l.angle*Math.PI/180);g.lineWidth=2.5;g.strokeStyle='#752e3a';g.fillStyle='#fff';
      g.strokeRect(-a/2,-b/2,a,b);
      if(!l.lock){g.fillRect(a/2-10,b/2-10,20,20);g.strokeRect(a/2-10,b/2-10,20,20)}
      g.restore();
    }
    const m=state.mask;
    if((mode==='publish'||flat)&&m.active){
      soften(g,m);
      if(!flat)showBlurGuide(m);
    }
  }
  // Downsample before blurring. The public JPEG only contains the flattened pixels.
  // The two separable Gaussian passes also work in browsers without canvas filters.
  const sample=document.createElement('canvas'),patch=document.createElement('canvas');
  function soften(g,m){
    const rx=m.r,ry=m.r*oval;
    const x=Math.max(0,Math.floor(m.x-rx)),y=Math.max(0,Math.floor(m.y-ry));
    const a=Math.min(w,Math.ceil(m.x+rx))-x,b=Math.min(h,Math.ceil(m.y+ry))-y;
    const scale=16/(rx*2),nx=Math.ceil(a*scale),ny=Math.ceil(b*scale);
    sample.width=nx;sample.height=ny;
    const s=sample.getContext('2d',{willReadFrequently:true});
    s.imageSmoothingQuality='high';
    const pixel=g.canvas.width/w;
    s.drawImage(g.canvas,x*pixel,y*pixel,a*pixel,b*pixel,0,0,nx,ny);
    const tiny=s.getImageData(0,0,nx,ny),src=tiny.data,tmp=new Float32Array(src.length);
    const sigma=1.25+m.strength*.035,reach=Math.ceil(3*sigma);
    const weights=Array.from({length:reach*2+1},(_,i)=>Math.exp(-.5*((i-reach)/sigma)**2));
    function pass(from,to,axis){
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
        let r=0,green=0,blue=0,sum=0;
        for(let k=-reach;k<=reach;k++){
          const u=axis?i:i+k,v=axis?j+k:j;
          if(u<0||v<0||u>=nx||v>=ny)continue;
          const n=(v*nx+u)*4,q=weights[k+reach];
          sum+=q;r+=q*from[n];green+=q*from[n+1];blue+=q*from[n+2];
        }
        const n=(j*nx+i)*4;
        to[n]=r/sum;to[n+1]=green/sum;to[n+2]=blue/sum;to[n+3]=255;
      }
    }
    pass(src,tmp,0);pass(tmp,src,1);s.putImageData(tiny,0,0);
    patch.width=a;patch.height=b;
    const p=patch.getContext('2d');
    p.imageSmoothingQuality='high';p.drawImage(sample,0,0,a,b);
    // The entire central area is opaque. Only the perimeter fades back into the scene.
    p.globalCompositeOperation='destination-in';p.translate(m.x-x,m.y-y);p.scale(rx,ry);
    const fade=p.createRadialGradient(0,0,.76,0,0,1);
    fade.addColorStop(0,'#000');fade.addColorStop(.2,'#000e');fade.addColorStop(.8,'#0001');fade.addColorStop(1,'#0000');
    p.fillStyle=fade;p.fillRect(-2,-2,4,4);g.drawImage(patch,x,y);
  }
  function showBlurGuide(m){
    const guide=$('.st-oval');
    if(!guide)return;
    Object.assign(guide.style,{left:m.x/w*100+'%',top:m.y/h*100+'%',width:2*m.r/w*100+'%',height:2*m.r*oval/h*100+'%'});
    guide.classList.add('is-visible');
    clearTimeout(guide.hideTimer);
    guide.hideTimer=setTimeout(()=>guide.classList.remove('is-visible'),1000);
  }
  const blurStep=()=>{const {x,y,r,strength}=state.mask;return {x,y,r,strength}};
  function rememberBlur(){
    blurBack.push(blurStep());if(blurBack.length>40)blurBack.shift();blurForward=[];
    $('[data-st="undoBlur"]').disabled=false;
    $('[data-st="redoBlur"]').disabled=true;
  }
  function restoreBlur(from,to){
    if(!from.length)return;
    to.push(blurStep());Object.assign(state.mask,from.pop());save();render();
  }
  function canShare(){
    if(!state.mask.active||!state.mask.review)return true;
    toast('换照后请先检查面部模糊范围');
    $('[data-st="checkBlur"]').focus();return false;
  }
  function snapshot(factor=1){
    const c=document.createElement('canvas');c.width=w*factor;c.height=h*factor;draw(c,true);return c.toDataURL('image/jpeg',.9);
  }
  function model(factor=1){
    const ls=live();
    return {id:state.id,title:state.title.trim()||'我的搭配',img:snapshot(factor),items:related(ls).map(p=>p.id),own:ls.filter(l=>l.own).map(l=>l.own.name),tone:3};
  }
  function save(){
    const draft={...model(),studio:structuredClone(state)};
    const i=S.drafts.findIndex(d=>d.id===draft.id);
    if(i>=0)S.drafts.splice(i,1);
    S.drafts.unshift(draft);
  }
  function remember(){
    back.push({layers:structuredClone(state.layers),selected});
    if(back.length>50)back.shift();
    forward=[];
  }
  function undo(from,to){
    to.push({layers:state.layers,selected});const v=from.pop();state.layers=v.layers;selected=v.selected;
  }
  function point(e){
    const r=e.currentTarget.getBoundingClientRect();return {x:(e.clientX-r.left)*w/r.width,y:(e.clientY-r.top)*h/r.height};
  }
  function hit(l,x,y){
    const a=-l.angle*Math.PI/180,u=x-l.x,v=y-l.y;
    const dx=u*Math.cos(a)-v*Math.sin(a),dy=u*Math.sin(a)+v*Math.cos(a);
    const A=l.width*l.scale/2,B=l.height*l.scale/2;
    if(l.id===selected&&Math.hypot(dx-A,dy-B)<30)return 'scale';
    return Math.abs(dx)<A&&Math.abs(dy)<B?'move':'';
  }
  function begin(e){
    if(e.currentTarget.dataset.compare||drag)return;
    const {x,y}=point(e),m=state.mask;
    if(mode==='publish'){
      if(!m.active)return;
      drag={obj:m};
      if(Math.hypot(x-m.x,(y-m.y)/oval)>m.r){
        rememberBlur();drag.changed=true;m.x=x;m.y=y;
      }
    }else{
      const l=live().reverse().find(v=>hit(v,x,y));if(!l)return;
      const resize=hit(l,x,y)==='scale';selected=l.id;
      if(l.lock){render();return}
      drag={obj:l,resize,base:l.scale,dist:Math.max(1,Math.hypot(x-l.x,y-l.y))};
    }
    Object.assign(drag,{dx:x-drag.obj.x,dy:y-drag.obj.y,pointer:e.pointerId});
    e.currentTarget.setPointerCapture(e.pointerId);draw();
  }
  function move(e){
    if(!drag||e.pointerId!==drag.pointer)return;
    const l=drag.obj,{x,y}=point(e);
    if(!drag.changed){if(mode==='edit')remember();else rememberBlur()}
    drag.changed=true;
    if(drag.resize)l.scale=clamp(drag.base*Math.hypot(x-l.x,y-l.y)/drag.dist,.25,2.25);
    else {l.x=clamp(x-drag.dx,0,w);l.y=clamp(y-drag.dy,0,h)}
    draw();
  }
  function end(e){
    if(!drag||e.pointerId!==drag.pointer)return;
    drag=null;save();if(mode==='edit')render();
  }
  function keys(e){
    const l=mode==='publish'?state.mask:layer();
    if(!e.key.startsWith('Arrow')||!l||l.lock||(mode==='publish'&&!l.active))return;
    e.preventDefault();if(mode==='edit')remember();else if(!e.repeat)rememberBlur();
    l.x=clamp(l.x+({'ArrowLeft':-5,'ArrowRight':5}[e.key]||0),0,w);
    l.y=clamp(l.y+({'ArrowUp':-5,'ArrowDown':5}[e.key]||0),0,h);draw();save();
  }
  let isImport=false,photoSequence=0;
  function show(content){
    const d=$('dialog');d.classList.remove('st-duo');d.setAttribute('aria-labelledby','st-dialog-title');
    d.innerHTML=`<div class="st-row">${btn('dismiss',icon('close'),'st-right st-x',false,'aria-label="关闭"')}</div><div class="st-vstack">${content}</div>`;
    d.querySelector('h2').id='st-dialog-title';
    d.showModal();
  }
  // Model-mode uploads are already normalized in readFile(). The saved draft keeps
  // the finished composition, while the public post contains just the flattened JPEG.
  window.layerPersonalFit=async(src,ids=[])=>{
    const key=++fitRequest,route=location.hash;
    if(src instanceof HTMLCanvasElement)src=src.toDataURL('image/png');
    if(typeof src!=='string'||!/^data:image\/(png|jpe?g|webp);base64,/i.test(src)){
      toast('暂时无法生成模特底图');return false
    }
    const photo=new Image();photo.src=src;
    try{await photo.decode()}catch{toast('无法载入底图，请重新生成');return false}
    if(key!==fitRequest||location.hash!==route)return false;
    start();imgCache.set(src,photo);
    state.tryMode='manual';state.title='我的自由叠搭';
    state.baseIds=uniqueIds(Array.from(ids));state.linkedIds=state.baseIds.slice();
    setPhoto(src,true);return true
  };
  window.publishPersonalFit=async(src,ids=[])=>{
    const key=++fitRequest, route=location.hash;
    if(src instanceof HTMLCanvasElement)src=src.toDataURL('image/png');
    if(typeof src!=='string'||!/^data:image\/(png|jpe?g|webp);base64,/i.test(src)){
      toast('换装图还未生成，请稍后重试');return false;
    }
    const photo=new Image();photo.src=src;
    try{await photo.decode()}catch{toast('未能载入换装图，请重新生成');return false}
    if(key!==fitRequest||location.hash!==route)return false;
    const pieces=[...new Set(Array.from(ids,Number))].map(findProduct).filter(Boolean);
    const prior=state?.flat?state:null;
    const same=prior&&prior.photo===src;
    if(!same)start();
    imgCache.set(src,photo);
    state.flat=true;state.active=true;state.photo=src;
    state.baseIds=pieces.map(p=>p.id);
    state.linkedIds=same?state.baseIds.filter(id=>state.linkedIds.includes(id)):state.baseIds.slice();
    state.layers=[];
    const ref=findLook(fitSource);
    source=ref&&pieces.some(p=>ref.items.includes(p.id))?ref:null;
    state.source=source?.id??null;
    if(!same){
      state.title=source?'我的'+(source.style||'日常')+'穿搭':'今日穿搭';
      state.mask=maskDefault();
      if(prior?.mask?.active){state.mask.active=true;state.mask.review=true}
    }
    mode='publish';selected=null;save();go('studio/publish');
    return true;
  };
  function readFile(file){
    if(!file)return;
    if(file.size>10485760||!/^image\/(png|jpeg|webp)$/i.test(file.type)){toast('请选择 10 MB 以内的 JPG、PNG 或 WebP 图片');return}
    const seq=++photoSequence,url=URL.createObjectURL(file),im=new Image(),owner=state,entry=$('.st-grid');
    im.onload=async()=>{
      URL.revokeObjectURL(url);
      if(seq!==photoSequence||owner!==state||entry!==$('.st-grid'))return;
      // Browsers decode image orientation before drawImage. Rasterizing the oriented
      // image removes EXIF metadata and prevents a second rotation downstream.
      const c=document.createElement('canvas'),k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));
      c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
      c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      const src=c.toDataURL('image/png');
      if(mode==='choose'){
        try{await Posture.scan(c)}catch(err){if(seq===photoSequence&&entry===$('.st-grid'))toast(err.message||'请选择完整全身照');return}
        if(seq!==photoSequence||owner!==state||mode!=='choose'||entry!==$('.st-grid'))return
      }
      imgCache.set(src,im);
      if(mode==='choose')setPhoto(src);
      else if(isImport&&$('dialog[open] #st-cat')){
        const p={id:Date.now(),cat:$('#st-cat').value,name:$('#st-name').value.trim()||'自有'+$('#st-cat').value,tone:5,img:src};
        S.wardrobe.unshift(p);tab='own';kind='全部';$('dialog').close();wear(p,true);
      }
    };
    im.onerror=()=>{URL.revokeObjectURL(url);toast('无法读取图片，请重新选择')};
    im.src=url;
  }
  async function samplePortrait(){
    const owner=state,pic=new Image();pic.src=maleSample()?liveAtlas.fitman:liveAtlas.fitphoto;
    try{await pic.decode()}catch{toast('未能载入模特照片，请选择其他图片');return}
    if(state!==owner||mode!=='choose'||!$('.st-grid'))return;
    pic.fittingExample=true;imgCache.set(pic.src,pic);setPhoto(pic.src);
  }
  function setPhoto(src,onModel=false){
    if(state.onModel&&!onModel){
      state.id=Date.now();state.baseIds=[];state.linkedIds=[];
    }
    state.onModel=onModel;
    const protect=state.mask.active;
    state.photo=src;state.mask=maskDefault();state.active=true;blurBack=[];blurForward=[];
    if(protect){
      state.mask.active=true;state.mask.review=true;
      toast('已保留面部模糊，发布前请重新确认位置');
    }
    else if(state.pinned)toast('已更换照片，重新固定一套搭配即可对比');
    state.pinned=null;
    state.layers.forEach(l=>Object.assign(l,placement(item(l))));
    back=[];forward=[];mode='edit';selected=live().at(-1)?.id;save();if(location.hash==='#studio/edit')render();else go('studio/edit');window.scrollTo(0,0);
  }
  function revealSelection(){
    const canvas=$('#st-board');
    if(!selected||!canvas||!matchMedia('(max-width:975px)').matches)return;
    const y=canvas.getBoundingClientRect().top;
    const top=(document.getElementById('mast')?.offsetHeight||70)+8;
    if(y<top)window.scrollBy({top:y-top,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  }
  function wear(p,own){
    if(!p)return;
    if(!own&&state.baseIds.includes(p.id)){
      if(state.linkedIds.includes(p.id)){toast('原搭配已包含此单品，可在清单中调整');return}
      state.linkedIds.push(p.id);save();render();toast('已重新关联原搭配单品');return
    }
    const old=state.layers.find(l=>(own?l.own?.id:l.pid)===p.id);
    if(old){selected=visible(old)?old.id:null;if(!selected)toast('请更换全身照后预览');render();revealSelection();return}
    const next=prepare(p,own);
    const conflicts=state.layers.filter(l=>{
      const cat=item(l).cat;
      if(cat===p.cat)return cat!=='配饰';
      const base=['上衣','下装',...onePiece];
      if([cat,p.cat].includes('套装')&&[cat,p.cat].includes('外套'))return true;
      return base.includes(cat)&&base.includes(p.cat)&&(onePiece.includes(cat)||onePiece.includes(p.cat));
    });
    if(conflicts.some(l=>l.lock)){toast('请先解锁同类单品');render();return}
    if(conflicts.length&&!confirm('将替换'+conflicts.map(l=>item(l).name).join('、')+'，继续吗？')){render();return}
    remember();
    state.layers=state.layers.filter(l=>!conflicts.includes(l));
    const front=state.layers.findIndex(l=>depth(l)>depth(next));
    state.layers.splice(front<0?state.layers.length:front,0,next);
    selected=visible(next)?next.id:null;
    if(!selected)toast('已加入清单，更换全身照后可预览');
    save();render();revealSelection();
  }
  function inputs(e){
    const t=e.target,k=t.id.replace('st-','');
    if(t.closest('.st-purchase')){
      if(k.startsWith('size-'))FolioFit.setSize(findProduct(k.slice(5)),t.value);
      if(t.type==='checkbox')FolioFit.include(findProduct(Number(t.value)),t.checked);
      refreshPurchase();
    }
    if(k==='split'){
      $('.st-split').style.setProperty('--cut',t.value+'%');
      t.setAttribute('aria-valuetext','方案一 '+t.value+'%，方案二 '+(100-t.value)+'%');
    }
    if(k==='mask'){state.mask.active=t.checked;save();render()}
    if(k==='radius'||k==='strength'){
      if(!t.dataset.changed){rememberBlur();t.dataset.changed='yes'}
      state.mask[k==='radius'?'r':'strength']=Number(t.value);
      $('#st-'+k+'-value').textContent=t.value+(k==='strength'?'%':'');
      draw();t.onchange=()=>{delete t.dataset.changed;save()};
    }
    if(k==='scale'){
      if(!t.dataset.changed){remember();t.dataset.changed='yes'}
      layer().scale=Number(t.value)/100;$('output').textContent=t.value+'%';draw();
      t.onchange=()=>{save();render()};
    }
    if(['title','desc','tag'].includes(k)){
      state[k]=t.value;
      const d=at(S.drafts,state.id);
      if(d){d.studio[k]=t.value;if(k==='title')d.title=state.title.trim()||'我的搭配'}
    }
  }
  // Keep the pinned arrangement in the private draft. Never copy it to a public post.
  function openComparison(){
    const a=state.pinned.filter(visible),b=live(),diff=countSum(b)-countSum(a);
    const card=(name,ls)=>`<span><b>${name}　${amount(ls)}</b><small>${counts(ls)}</small></span>`;
    const same=a.length===b.length&&a.every((v,i)=>['id','scale','x','y','angle'].every(k=>v[k]===b[i][k]));
    const message=same?'两套搭配完全相同。替换或移动单品后，再来对比。':diff?'方案二比方案一'+(diff>0?'多 ':'少 ')+money(Math.abs(diff)):'两套搭配的商品总价相同';
    const d=$('dialog');d.classList.add('st-duo');d.setAttribute('aria-labelledby','st-duo-title');
    d.innerHTML=`<div class="st-row"><h2 id="st-duo-title">穿搭对比</h2>
      ${btn('dismiss',icon('close',22),'st-x',false,'aria-label="关闭对比"')}</div>
      <div class="st-split">
        <canvas id="st-after" width="800" height="1000" aria-label="方案二，当前搭配"></canvas>
        <canvas id="st-before" width="800" height="1000" aria-label="方案一，已固定的搭配"></canvas>
        <div class="st-row"><span>方案一</span><span>方案二</span></div>
        <div class="st-divider"><span>${icon('left',15)}${icon('right',15)}</span></div>
        <input type="range" min="0" max="100" value="50" id="st-split" aria-label="左右滑动，对比两套穿搭" aria-valuetext="方案一 50%，方案二 50%">
      </div>
      <div class="st-duo-cost st-row">${card('方案一',a)}${card('方案二',b)}</div>
      <p>${same?message:'左右拖动分隔线 · '+message}</p>
      <div class="st-row">
        ${btn('applyPin','恢复方案一','st-border',same)}
        ${btn('dismiss','继续编辑方案二','st-fill')}
      </div>`;
    d.showModal();refreshArt();$('#st-split').focus({preventScroll:true});
  }
  function download(){
    // Export only the flattened preview. Never include the source photo or blur controls.
    try{
      const link=document.createElement('a');
      link.href=snapshot(2);link.download='穿搭作品-'+state.id+'.jpg';
      document.body.appendChild(link);link.click();link.remove();
      toast(state.mask.active?'已准备好面部模糊的穿搭图':'已准备好未模糊的穿搭图');
    }catch(err){toast('暂时无法保存图片，请检查试穿素材后重试')}
  }
  function changeLinks(){
    show(`<h2>关联原搭配</h2><p>勾选要在清单中显示的同款。取消关联后不计价，底图保持不变。</p>
      <div class="st-linklist">${state.baseIds.map(findProduct).filter(Boolean).map(p=>`<label class="st-row">
        <input type="checkbox" value="${p.id}" ${state.linkedIds.includes(p.id)?'checked':''}>${thumb(p)}<span class="st-grow">${esc(p.name)}</span><small>${FolioFit.available(p)?money(p.price):'暂不可购'}</small></label>`).join('')}</div>
      ${btn('applyLinks','确认清单','st-fill')}`);
  }
  function buy(){
    const products=buyable();
    if(!products.length){toast('当前无可购商品');return}
    show(`<h2>选购单品</h2><p>勾选要购买的同款。自有衣物和缺货款不计价。</p>
      <div class="st-purchase">${products.map(p=>`<div class="st-row">
        <label class="st-row st-grow"><input type="checkbox" value="${p.id}" ${FolioFit.selected(p)?'checked':''}>${thumb(p)}<span class="st-grow">${esc(p.name)}<small>${money(p.price)}</small></span></label>
        <select id="st-size-${p.id}" aria-label="${esc(p.name)}尺码">${p.sizes.length>1?'<option value="">选尺码</option>':''}${p.sizes.map(s=>`<option ${FolioFit.size(p)===s?'selected':''}>${esc(s)}</option>`).join('')}</select></div>`).join('')}</div>
      <div class="st-row" id="st-subtotal" aria-live="polite"></div>
      <p id="st-err" role="alert"></p>${btn('cart',icon('bag',17)+'加入购物袋','st-fill')}`);
    refreshPurchase();
  }
  const checked=()=>Array.from($('dialog').querySelectorAll('input:checked'),i=>Number(i.value));
  function refreshPurchase(){
    const ids=checked();
    $('#st-subtotal').innerHTML=`<span>已选 ${ids.length} 件</span><b>${amount([],ids)}</b>`;
    $('#st-err').textContent='';
    $('[data-st="cart"]').disabled=!ids.length;
    $('.st-purchase').querySelectorAll('select').forEach(el=>el.disabled=!ids.includes(Number(el.id.slice(8))));
  }
  function cart(){
    const list=checked().map(id=>({p:findProduct(id),size:$('#st-size-'+id).value}));
    const err=$('#st-err');
    if(!list.length){err.textContent='请勾选一件商品';return}
    if(list.some(({p})=>!p||!FolioFit.available(p)||p.stock<=S.bag.filter(i=>i.id===p.id).reduce((a,v)=>a+v.qty,0))){err.textContent='所选商品已下架或加入数量超过库存，请重新选择。';return}
    const missing=list.find(({p,size})=>!p.sizes.includes(size));
    if(missing){err.textContent='请为「'+missing.p.name+'」选择尺码';$('#st-size-'+missing.p.id).focus();return}
    list.forEach(({p,size})=>{FolioFit.setSize(p,size);addBag(p.id,size)});
    $('dialog').close();go('bag');
  }
  function act(e){
    const b=e.target.closest('[data-st]');if(!b||b.disabled)return;
    const [key,arg]=b.dataset.st.split(':'),l=layer();
    switch(key){
      case 'method':state.tryMode=arg;render();return;
      case 'photo':case 'pick':isImport=key==='pick';$('#st-file').value='';$('#st-file').click();return;
      case 'useOriginal':{
        const pic=profileDraft?.photo?.im;
        if(pic){imgCache.set(pic.src,pic);setPhoto(pic.src)}
        return
      }
      case 'portrait':samplePortrait();return;
      case 'demo':setPhoto('');return;
      case 'cancelPhoto':profileDraft=null;mode='edit';render();return;
      case 'changePhoto':state.tryMode='manual';mode='choose';render();window.scrollTo(0,0);return;
      case 'compare':{
        const c=$('#st-board');c.dataset.compare=c.dataset.compare?'':'yes';
        b.setAttribute('aria-pressed',String(!!c.dataset.compare));b.textContent=c.dataset.compare?'查看搭配':'查看原照';draw();return;
      }
      case 'pin':{
        state.pinned=structuredClone(state.layers);
        save();render();toast('已固定方案一。换件单品，就能左右对比两套穿搭');return;
      }
      case 'clearPin':state.pinned=null;save();render();toast('已取消固定方案一');return;
      case 'split':openComparison();return;
      case 'applyPin':{
        remember();
        state.layers=structuredClone(state.pinned);
        selected=live().at(-1)?.id;
        $('dialog').close();
        save();render();toast('已恢复方案一，可撤销');return;
      }
      case 'undoBlur':restoreBlur(blurBack,blurForward);return;
      case 'redoBlur':restoreBlur(blurForward,blurBack);return;
      case 'checkBlur':state.mask.review=false;save();render();toast('已确认模糊范围');return;
      case 'download':if(canShare())download();return;
      case 'cat':kind=arg;render();$('.st-items').scrollTo(0,0);return;
      case 'tab':tab=arg;kind='全部';render();$('.st-items').scrollTo(0,0);$('.st-cats').scrollLeft=0;return;
      case 'import':show(`<h2>上传我的衣服</h2>
        <p>选择单品正面图，推荐使用透明背景 PNG。上传后放入私人衣橱，自有衣物不计价。</p>
        <label>衣物名称<input type="text" id="st-name" placeholder="如 深蓝直筒裤" maxlength="18"></label>
        <label>品类<select id="st-cat">${allCats.map(k=>`<option ${kind===k?'selected':''}>${k}</option>`).join('')}</select></label>
        ${btn('pick','选择衣物图片','st-fill')}`);return;
      case 'dismiss':$('dialog').close();return;
      case 'add':wear(tab==='own'?at(S.wardrobe,arg):findProduct(arg),tab==='own');return;
      case 'select':selected=Number(arg);if(!visible(layer())){toast('请更换全身照后预览');selected=null}render();revealSelection();return;
      case 'save':save();toast('私密草稿已保存至「我的」');return;
      case 'preview':
        if(!state.title)state.title=source?'我的'+(source.style||'日常')+'穿搭':'今日穿搭';
        save();go('studio/publish');return;
      case 'fresh':save();go('studio/photo');return;
      case 'resume':if(state.flat)returnToRoom();else go('studio/edit');return;
      case 'private':save();go('me/drafts');return;
      case 'post':{
        if(!state.title.trim()){toast('请填写作品标题');$('#st-title').focus();return}
        if(!hasFit()||!canShare())return;
        const post={...model(2),id:Date.now(),likes:0,author:'我',style:state.tag.trim()||'日常',desc:state.desc.trim(),source:state.source};
        S.looks.unshift(post);save();b.disabled=true;
        go('look/'+post.id);toast(window.FolioDemo?'已模拟发布，仅本页可见':'已在本次预览中发布');return;
      }
      case 'links':changeLinks();return;
      case 'applyLinks':
        state.linkedIds=checked();$('dialog').close();save();render();toast('已更新同款清单');return;
      case 'buy':buy();return;
      case 'cart':cart();return;
      case 'undo':undo(back,forward);break;
      case 'redo':undo(forward,back);break;
      default:{
        remember();
        if(key==='lock')l.lock=!l.lock;
        if(key==='rotate')l.angle=(l.angle+15)%360;
        if(key==='up'||key==='down'){
          const i=state.layers.indexOf(l),neighbor=live()[live().indexOf(l)+(key==='up'?1:-1)],j=state.layers.indexOf(neighbor);
          if(j!==-1)[state.layers[i],state.layers[j]]=[neighbor,l];
        }
        if(key==='delete'||key==='remove'){
          const gone=Number(arg)||selected;
          state.layers=state.layers.filter(v=>v.id!==gone);
          if(selected===gone)selected=live().at(-1)?.id;
        }
      }
    }
    save();render();
  }
  window.studioPage=(sub,id)=>{
    if(state?.active&&sub==='edit')mode=state.flat?'publish':'edit';
    else if(state?.active&&hasFit()&&sub==='publish')mode='publish';
    else start(sub,id);
    render();
  };
})();
