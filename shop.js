(() => {
  'use strict';
  const categories = ['上衣','外套','下装','连衣裙','连体衣','泳衣','套装','鞋履','配饰'];
  const photoLabels = ['商品主图','商品细节图','试穿素材图','穿搭示范'];
  const demo = window.FolioDemo;
  const addresses = demo ? ['上海市徐汇区 · 示例收件点一','杭州市西湖区 · 示例收件点二'] :
    ['小禾　138 **** 6721　上海市徐汇区（示例地址）','小禾　138 **** 6721　杭州市西湖区（示例地址）'];
  const unique = xs => [...new Set(xs)];
  const stores = () => unique(S.products.map(p => p.shop));
  const sum = (xs, fn) => Math.round(xs.reduce((t,x) => t + fn(x),0)*100)/100;
  const price = n => `<span class="m-num">${money(n)}</span>`;
  const link = (url,label,cls='m-link') => `<a href="#${url}" class="${cls}">${label}</a>`;
  const back = (url,label) => link(url,icon('back',18)+label,'m-link m-back');
  const head = (title,description,action='') => `<div class="m-row m-head"><div><h1>${title}</h1><p>${description}</p></div>${action}</div>`;
  const empty = (title,description,action) => `<div class="m-empty m-border"><h2>${title}</h2><p>${description}</p>${action}</div>`;
  const opts = (xs, active) => xs.map(x=>`<option ${x===active?'selected':''}>${esc(x)}</option>`).join('');
  const tabs = (key,xs,current) => `<div class="m-tabs">${xs.map(x=>`<button data-market="${key}" data-value="${esc(x)}" aria-pressed="${current===x}">${esc(x)}</button>`).join('')}</div>`;
  const body = () => document.querySelector('#main .market');
  const availableForSale = p=>FolioFit.available(p);
  const preferredSize = p=>FolioFit.size(p);
  const fitLabel = (p,size)=>p.cat==='鞋履'&&/^\d+(\.\d+)?$/.test(size)?size+' 码':size;
  const sizeButtons = (p,size,quick=false)=>p.sizes.map((s,i)=>
    `<button class="m-size" ${quick?'data-pick="'+i+'"':'data-market="size" data-value="'+esc(s)+'"'} aria-pressed="${size===s}">${esc(fitLabel(p,s))}</button>`
  ).join('');

  // Keep the mix-and-match pieces on their original mannequin route.
  const directModel=p=>p.id>=16&&p.id<=48;
  const outfitPreset=p=>!directModel(p)&&typeof presetForProduct==='function'?presetForProduct(p.id):null;
  const modelAvailable=p=>directModel(p)||Boolean(outfitPreset(p));
  const trialPath=p=>{
    const preset=outfitPreset(p);
    if(preset)return tryLookPath(preset.id).replace(/^#/,'');
    return `studio/${directModel(p)?'model':'product'}/${p.id}`;
  };
  const trialTitle=p=>directModel(p)?'模特试穿':outfitPreset(p)?'试穿整套':'手动搭配';
  const artwork=(label,tone,src,id)=>{
    if(src)return imgSlot(label,tone,src,id);
    const photo=artPreview(label,tone,id);
    return photo?`<span class="slot has-art" role="img" aria-label="${esc(label)}">${photo}</span>`:imgSlot(label,tone,src,id);
  };
  const lookPhoto=l=>artwork('穿搭图 · '+l.title,l.tone,l.img);
  const productPhoto=(p,label,src)=>{
    if(p.uploaded && !src) return `<span class="m-absent">${icon('image',22)}暂无${esc(label)}</span>`;
    return artwork(p.name+' · '+label,p.tone,src,p.id);
  };
  const thumb = p => `<div class="m-thumb">${productPhoto(p,'商品主图',p.img)}</div>`;

  // File inputs stay keyboard accessible. Unsaved object URLs are released when the form closes.
  const uploadDraft=new Set();
  function clearUploadDraft(){
    for(const url of uploadDraft)URL.revokeObjectURL(url);
    uploadDraft.clear();
  }
  window.addEventListener('hashchange',clearUploadDraft);
  function uploadControl(key,label,brief){
    return `<div class="m-upload">
      <label>
        <input type="file" name="${key}" aria-label="上传${label}" accept="image/png,image/jpeg,image/webp" data-upload="${label}">
        <span class="m-upload-frame"><span class="m-pick">${icon('upload',22)}<span>点击上传</span></span></span>
        <strong>${label}</strong>
        <small>${brief}</small>
      </label>
      <button type="button" data-market="clear-file" class="m-clear-file" aria-label="移除${label}" hidden>${icon('close',16)}</button>
    </div>`;
  }
  function previewFile(input){
    const data=input.dataset, file=input.files[0];
    if(file&&(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>10*1024*1024)){
      input.value='';
      toast('请选择不超过 10 MB 的 JPG、PNG 或 WebP 图片');
      return;
    }
    if(data.src){
      URL.revokeObjectURL(data.src);
      uploadDraft.delete(data.src);
    }
    const box=input.closest('.m-upload');
    box.querySelector('img')?.remove();
    box.querySelector('.m-clear-file').hidden=!file;
    box.querySelector('.m-pick span').textContent=file?'更换图片':'点击上传';
    data.src=file?URL.createObjectURL(file):'';
    if(!file)return;
    uploadDraft.add(data.src);
    const preview=new Image();
    preview.alt=data.upload+'预览';
    preview.onerror=()=>{
      if(data.src===preview.src){
        input.value='';previewFile(input);toast('图片无法打开，请更换图片。');
      }
    };
    preview.src=data.src;
    box.querySelector('.m-upload-frame').prepend(preview);
  }

  let route, requested, previousShop='shop', filter = {}, selectedSize, view, shop, tab='商品与库存', address=0, showWorn=false;
  const marketViews=new Map();
  const currentView=()=>marketViews.get(window.history?.state?.folioEntry);
  function saveView(data){
    const entry=window.history?.state?.folioEntry;
    if(!entry)return;
    marketViews.set(entry,{route,...data});
    if(marketViews.size>100)marketViews.delete(marketViews.keys().next().value);
  }
  const reset = () => {filter={...defaults};railPosition=0;filterOpen=false};


  const wishes=()=>S.wished.map(findProduct).filter(p=>p&&!p.off);
  const isShelf=()=>route==='shop' && requested==='wished';
  const looksFor=p=>S.looks.filter(l=>l.items.includes(p.id));
  const wearing=p=>{
    const looks=looksFor(p);
    return looks.find(l=>!l.img&&l.style===filter.style)||looks.find(l=>!l.img)||looks[0];
  };
  const wishButton=(p,detail=false)=>{
    const active=S.wished.includes(p.id);
    const label=active?'移出想买清单':'加入想买清单';
    return `<button class="m-wish${detail?' m-wish-detail':''}" data-market="wish" data-value="${p.id}" aria-pressed="${active}" title="${label}" aria-label="${label}，${esc(p.name)}">
       ${icon('heart',19)}${detail?`<span>${active?'已加入清单':'想买'}</span>`:''}</button>`;
  };
  const shelfLink=()=>link('shop/wished',icon('heart',17)+`想买清单 <span data-wish-count>${wishes().length}</span>`,'m-link m-shelf-link');

  function grid(products) {
    const worn=route==='shop'&&showWorn&&products.some(wearing);
    const pairs=route==='shop'&&!worn&&products.length<=2&&products.every(p=>looksFor(p).some(l=>!l.img));
    return `<div class="m-grid${pairs?' m-pairs':''}">${products.map(p=>{
      const looks=looksFor(p), count=looks.length;
      const cover=wearing(p);
      const newPiece=isNew(p);
      return `<article class="m-card">
        ${pairs?`<a class="m-worn" href="#look/${cover.id}" aria-label="查看穿搭，${esc(cover.title)}">${lookPhoto(cover)}<span>看上身 ${icon('arrow',14)}</span></a>`:''}
        <div class="m-visual">
          <a class="m-picture${worn&&cover?' m-showcase':''}" aria-label="查看${esc(p.name)}" href="#product/${p.id}${worn&&cover?'/worn':''}">
            ${worn&&cover?lookPhoto(cover)+'<span class="m-inset">'+productPhoto(p,'商品主图',p.img)+'</span>':
              productPhoto(p,'商品主图',p.img)+(cover&&newPiece&&!pairs?`<span class="m-alt">${lookPhoto(cover)}</span>`:'')}
          </a>
          ${wishButton(p)}
          ${count&&(!pairs||count>1)?link('product/'+p.id+'/looks',count+' 套穿搭 '+icon('arrow',14),'m-matches'):''}
        </div>
        <div class="m-row m-cardhead"><h3><a href="#product/${p.id}">${esc(p.name)}</a></h3><span class="m-cost">${price(p.price)}${newPiece?'<span class="m-new">新品</span>':''}</span></div>
        <small class="m-product-line">${newPiece?'<span class="m-new">新品</span>':''}${esc(genderText(p))} · ${esc(stylesFor(p).includes(filter.style)?filter.style:styleFor(p))} · ${esc(p.color)}</small>
        ${availableForSale(p)?`<div class="m-card-actions">
          ${link(trialPath(p),icon('hanger',17)+trialTitle(p),modelAvailable(p)?'m-model':'')}
          <button data-market="quick" data-value="${p.id}" aria-label="加入购物袋，${esc(p.name)}">${icon('bag',15)}加购</button>
        </div>`:'<p class="m-card-actions">已售罄</p>'}
      </article>`;
    }).join('')}</div>`;
  }

  function quickShop(p) {
    if(!availableForSale(p))return toast('这件商品暂时无法购买');
    const onDetail=route==='product'&&Number(requested)===p.id;
    let size=preferredSize(p);
    const dialog=document.createElement('dialog');
    dialog.className='m-quick';
    dialog.setAttribute('aria-labelledby','m-quick-heading');
    dialog.innerHTML=`<div class="m-row"><h2 id="m-quick-heading">加入购物袋</h2><button class="iconbtn" data-close aria-label="关闭">${icon('close',22)}</button></div>
      <div class="m-item">${thumb(p)}<div class="m-fill"><h3>${esc(p.name)}</h3><p>${esc(p.color)} · ${esc(p.shop)}</p>${price(p.price)}</div></div>
      <div class="m-row m-border m-pad"><b>选择尺码</b>${onDetail?'<small>仅用于选购</small>':link('product/'+p.id,'查看商品详情 '+icon('arrow',16))}</div>
      <div class="m-flex m-size-row">${sizeButtons(p,size,true)}</div>
      ${p.measure?`<p class="m-measure">${esc(p.measure)}</p>`:''}
      <p class="m-wine" role="alert"></p>
      <button class="btn" data-confirm ${size?'':'disabled'}>确认加购 · ${money(p.price)}</button>`;
    body().append(dialog);
    dialog.onclick=e=>{
      const b=e.target.closest('button');
      if(e.target===dialog || b?.hasAttribute('data-close'))return dialog.close();
      if(!b)return;
      if(b.hasAttribute('data-pick')){
        size=p.sizes[Number(b.dataset.pick)];
        FolioFit.setSize(p,size);
        if(onDetail)updateSize(p,size);
        for(const el of dialog.querySelectorAll('[data-pick]'))el.setAttribute('aria-pressed',String(el===b));
        dialog.querySelector('[data-confirm]').disabled=false;
      }else if(b.hasAttribute('data-confirm')){
        if(addBag(p.id,size)){updateCartCount();dialog.close()}
        else dialog.querySelector('[role=alert]').textContent='库存不足，暂时无法加购。';
      }
    };
    dialog.onclose=()=>dialog.remove();
    dialog.showModal();
  }

  function updateSize(p,size){
    selectedSize=size;
    body().querySelectorAll('[data-market="size"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===size)));
    const status=body().querySelector('[data-size-label]');
    if(status)status.textContent='已选 '+fitLabel(p,size);
  }
  function updateCartCount(){
    const count=body()?.querySelector('[data-cart-count]');
    if(count)count.textContent=sum(S.bag,b=>b.qty)
  }


  // A style can share staples with another outfit. Index the actual outfit
  // links as well as each product's tags, retaining existing catalog entries.
  const collectionOrder=['学院','街头','新中式','通勤','运动','晚宴','牛仔','度假','休闲','复古','极简'];
  const coverIds=[16,25,20,23,22,21,18,28,26,13,14];
  const oldStyles='复古 休闲 牛仔 通勤 休闲 学院 通勤 复古 极简 新中式 街头 通勤 休闲 休闲 极简 学院 极简 复古 学院 牛仔 通勤 学院 运动 复古 通勤 休闲 复古'.split(' ');
  const styleFor=p=>p.style||oldStyles[p.id-1]||'休闲';
  const genderFor=p=>p.unisex?'通用':p.gender||([5,7,9,12,15,23].includes(p.id)?'通用':p.id===11||p.id>=40&&p.id<=48?'男':'女');
  const genderText=p=>({'男':'男装','女':'女装','通用':'男女同款'})[genderFor(p)]||'男女同款';
  const matchesGender=(p,gender)=>gender==='全部'||genderFor(p)==='通用'||genderText(p)===gender;
  const edits=S.edits||[];
  const womens=S.trendStyles?.女||[],mens=S.trendStyles?.男||[];
  const interleave=(a,b)=>Array.from({length:Math.max(a.length,b.length)},(_,i)=>[a[i],b[i]]).flat().filter(Boolean);
  const trends=unique(interleave(womens,mens));
  const styleFits=(name,gender)=>gender==='全部'||!trends.includes(name)||(gender==='女装'?womens:mens).includes(name);
  const stylesByItem=new Map();
  for(const l of edits){
    for(const id of l.items){
      if(!stylesByItem.has(id))stylesByItem.set(id,new Set());
      stylesByItem.get(id).add(l.style);
    }
  }
  const stylesFor=p=>unique([styleFor(p),...(p.styles||[]),...(stylesByItem.get(p.id)||[])]);
  const isNew=p=>p.uploaded||p.id>=201&&p.id<=300;
  const isBag=p=>p.kind==='包袋'||p.cat==='包袋'||p.cat==='配饰'&&/包|手袋/.test(p.name);
  const isShoe=p=>p.kind==='鞋履'||p.cat==='鞋履';
  const eveningDress=edits.find(l=>l.id===329)?.items[0];
  const shortcuts={
    女包:p=>matchesGender(p,'女装')&&isBag(p),
    女鞋:p=>matchesGender(p,'女装')&&isShoe(p),
    棒球服:p=>p.name.includes('棒球服'),
    泳衣:p=>p.cat==='泳衣'||/泳衣|泳装/.test(p.name),
    晚装:p=>p.id===eveningDress||/礼服|晚装/.test(p.name)||(['上衣','连衣裙','套装','连体衣'].includes(p.cat)&&stylesFor(p).some(s=>/晚装|晚宴/.test(s)))
  };
  const quickTags=p=>Object.keys(shortcuts).filter(name=>shortcuts[name](p));
  const highlights=unique([
    // Mix silhouettes, footwear and leather goods in the first row.
    204,259,234,240,279,260,235,201,228,257,214,250,233,223,238,261,207,215,208,245,
    ...interleave(edits.filter(l=>l.gender==='女'),edits.filter(l=>l.gender==='男')).flatMap(l=>l.items),
    ...S.products.filter(isNew).map(p=>p.id)
  ].filter(id=>id>=201&&id<=300&&findProduct(id)));
  const order=new Map([...highlights,28,40,34,35,36,42,32,29,41,37,39,46,38,30,47,33,43,31,48,44,45].map((id,i)=>[id,i]));
  const seasonRank=p=>p.uploaded?-1:order.get(p.id)??order.size;
  const ranked=items=>[...items].sort((a,b)=>seasonRank(a)-seasonRank(b));
  const allStyles='全部风格';
  const defaults={cat:'全部品类',store:'全部店铺',sort:'综合排序',color:'全部颜色',gender:'全部',style:allStyles,model:false,shortcut:''};
  let railPosition=0,filterOpen=false;
  reset();
  window.addEventListener('resize',()=>{if(route==='shop')configureRail()});

  function styleRail(products,styles){
    if(!styles.length)return '';
    const used=new Set();
    const images=styles.map(name=>{
      const ids=new Set(products.filter(p=>stylesFor(p).includes(name)).map(p=>p.id));
      const suitable=l=>!l.img&&!used.has(l.id)&&l.items.some(id=>ids.has(id));
      const cover=edits.find(l=>l.style===name&&suitable(l))
        ||S.looks.find(l=>l.id===coverIds[collectionOrder.indexOf(name)]&&suitable(l))
        ||S.looks.find(l=>l.style===name&&suitable(l))||S.looks.find(suitable);
      if(!cover)return '';
      used.add(cover.id);
      const label=name.replace(/(?:风格|风)$/,'').trim().replace('Clean Fit','Clean\u00a0Fit');
      const gender=edits.includes(cover)?`<small>${esc(cover.gender)}装</small>`:'<small>经典系列</small>';
      return `<button class="m-collection" data-market="collection" data-value="${esc(name)}" aria-label="${esc(name)}" aria-pressed="${name===filter.style}">
        ${lookPhoto(cover)}<span class="m-collection-name">${gender}${esc(label)}</span><span class="m-on">${icon('check',16)}</span></button>`;
    });
    if(!images.some(Boolean))return '';
    return `<section class="m-index" aria-label="按风格挑选">
      <div class="m-rail">${images.join('')}</div>
      ${['left','right'].map((key,i)=>`<button class="m-rail-nav" data-market="${key}" aria-label="${i?'下一组':'上一组'}风格" hidden>${icon(key,16)}</button>`).join('')}
    </section>`;
  }

  function styleStories(stories){
    if(!stories.length)return '';
    return `<section class="m-edits" aria-label="${esc(filter.style)}穿法">${stories.map(l=>{
      const pieces=l.items.map(findProduct).filter(availableForSale);
      const tiles=pieces.map(p=>`<a href="#product/${p.id}" class="m-piece" title="${esc(p.name)} ${money(p.price)}" aria-label="${esc(p.name)} ${money(p.price)}">${productPhoto(p,'商品主图',p.img)}</a>`).join('');
      return `<article class="m-edit">
        <a class="m-edit-cover" href="#look/${l.id}" aria-label="${esc(l.title)}">${lookPhoto(l)}</a>
        <div class="m-edit-copy">
          <h2>${link('look/'+l.id,esc(l.title),'')}</h2>
          <p>${esc(l.desc)}</p>
          <div class="m-companions">${tiles}</div>
          ${link('look/'+l.id,'选购这套穿搭 '+icon('arrow',16))}
        </div>
      </article>`;
    }).join('')}</section>`;
  }

  function configureRail(){
    const rail=body()?.querySelector('.m-rail');
    if(!rail)return;
    const prev=rail.nextElementSibling, next=prev.nextElementSibling;
    function sync(){
      prev.hidden=rail.scrollLeft<2;
      next.hidden=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;
      railPosition=rail.scrollLeft;
      const snapshot=currentView();
      if(snapshot?.route==='shop')snapshot.railPosition=railPosition;
    }
    rail.scrollLeft=railPosition;
    const active=rail.querySelector('[aria-pressed=true]');
    if(active&&(active.offsetLeft<rail.scrollLeft || active.offsetLeft+active.offsetWidth>rail.scrollLeft+rail.clientWidth)){
      rail.scrollLeft=active.offsetLeft-(rail.clientWidth-active.offsetWidth)/2;
    }
    rail.onscroll=sync;
    sync();
  }

  function catalog() {
    const {cat,store,sort,color,style,gender,model,shortcut}=filter;
    const shelf=isShelf(),keyword=shelf?'':String(requested||'').trim().toLowerCase().replace(/\s+/g,'');
    const source=(shelf?wishes():ranked(S.products)).filter(p=>!p.off);
    const matches=source.filter(p=>!keyword||[
      p.name,p.cat,p.kind,p.shop,p.color,...stylesFor(p),...quickTags(p),genderText(p),
      isBag(p)?'手袋 包袋 包包':'',isNew(p)?'新品':'',
      genderFor(p)==='通用'?'女装 男装 男士 女士 男款 女款':genderFor(p)==='男'?'男款 男士':'女款 女士',modelAvailable(p)?'模特试穿 虚拟试穿 照片试穿':'',outfitPreset(p)?'整套试穿 试穿整套 单件叠图':'',
      p.id===28||p.id===29?'JK 学院':''
    ].join(' ').toLowerCase().replace(/\s+/g,'').includes(keyword));
    const audience=matches.filter(p=>matchesGender(p,gender)&&(!model||modelAvailable(p)));
    const pool=shortcut?audience.filter(shortcuts[shortcut]):audience;
    const styleList=ps=>{
      const set=new Set(ps.flatMap(stylesFor));
      return unique([...trends,...edits.map(l=>l.style),...collectionOrder,...set]).filter(s=>set.has(s)&&styleFits(s,gender));
    };
    const items=pool.filter(p=>
      (style===allStyles||stylesFor(p).includes(style))&&(cat===defaults.cat||cat===p.cat)&&
      (store===defaults.store||store===p.shop)&&(color===defaults.color||color===p.color));
    if(sort!==defaults.sort)items.sort((a,b)=>(a.price-b.price)*(sort==='价格从低到高'?1:-1));
    const fields=[
      ['cat',unique([...categories,...pool.map(p=>p.cat)]).filter(c=>pool.some(p=>p.cat===c))],
      ['style',styleList(pool)],['store',unique(pool.map(p=>p.shop))],['color',unique(pool.map(p=>p.color))],
      ['sort',['价格从低到高','价格从高到低']]
    ];
    const selects=fields.map(([key,xs])=>{
      const active=filter[key]!==defaults[key];
      const list=unique([defaults[key],...xs,filter[key]]);
      return `<label class="m-select"><select class="${active?'is-selected':''}" aria-label="${defaults[key]}" data-filter="${key}">${opts(list,filter[key])}</select>${icon('down',13)}</label>`;
    }).join('');
    const contact=`<div class="m-flex m-head-links">${shelf?'':shelfLink()}${keyword||shelf?link('shop','返回全部单品 '+icon('arrow')):link('merchant',icon('store',17)+' 商家工作台')}</div>`;
    const title=shelf?'想买清单':keyword?'“'+esc(requested)+'”':'单品商城';
    const copy=shelf?'先存下来，试穿后再决定。':keyword?`找到 ${matches.length} 件相关单品`:
      trends.length?`${trends.length} 种风格，挑一套你想穿的。`:'挑一种风格，看看大家怎么穿。';
    const welcome=head(title,demo&&!shelf&&!keyword?'挑选单品试穿，结算仅作演示。':copy,contact);
    if(shelf&&!source.length)return welcome+empty('把中意的单品留在这里','点商品右上角的爱心，回来时更好找。',link('shop','逛逛商城 '+icon('arrow'),'btn'));
    if(!matches.length)return welcome+empty('没有匹配的单品','试试品类、颜色或店铺名。',link('shop','查看全部单品','btn'));
    const trending=!shelf&&!keyword;
    const visibleIds=new Set(items.map(p=>p.id));
    const examples=trending&&style!==allStyles?edits.filter(l=>l.style===style&&l.items.some(id=>visibleIds.has(id))).slice(0,2):[];
    const active=Object.keys(defaults).filter(k=>defaults[k]!==filter[k]);
    const extra=fields.filter(([k])=>active.includes(k)).length+Number(model);
    const result=active.length?`<div class="m-selection"><span role="status">${active.map(key=>esc(key==='model'?'模特试穿':filter[key])).join(' · ')}${examples.length?` · ${examples.length} 套穿法`:''}</span>
         <button class="m-link" data-market="clear">${icon('close',13)}清除筛选</button></div>`:'';
    const wornCount=items.filter(wearing).length;
    const hasWorn=showWorn&&wornCount>0;
    const displayMode=items.length?`<div class="m-grid-head">
      <span role="status">${items.length} 件单品${showWorn&&wornCount<items.length?' · '+wornCount+' 件有上身图':''}</span>
      <div role="group" aria-label="商品展示方式">
        <button data-market="display" data-value="product" aria-pressed="${!hasWorn}">${icon('hanger',16)}商品图</button>
        <button data-market="display" data-value="worn" aria-pressed="${hasWorn}" ${wornCount?'':'disabled title="暂无上身图"'}>${icon('user',16)}上身图</button>
      </div>
    </div>`:'';
    const shortcutsHere=Object.keys(shortcuts).filter(k=>k===shortcut||matches.some(shortcuts[k]));
    const index=trending?styleRail(audience,styleList(audience)):'';
    const jumps=trending&&shortcutsHere.length?tabs('shortcut',shortcutsHere,shortcut):'';
    return welcome+index+
      `<div class="m-catalog-controls">
       <div class="m-catalog-tabs">
         ${tabs('gender',['全部','女装','男装'],shortcut?'':gender)}
         ${jumps}
         <button class="m-filter-toggle" aria-expanded="${filterOpen}" aria-controls="m-options" data-market="more" aria-label="筛选">${icon('filter',16)}<span>筛选${extra?' ('+extra+')':''}</span></button>
       </div>
       <div id="m-options" class="m-options ${filterOpen?'is-open':''}">
         <button class="m-model-filter" data-market="model" data-value="模特试穿" aria-pressed="${model}"><span>${icon('check',12)}</span>模特试穿</button>
         ${selects}
       </div>
      </div>${result}`+styleStories(examples)+displayMode+
      (items.length?grid(items):empty('这组条件下还没有单品','换个风格，或清除筛选重新挑选。','<button class="btn" data-market="clear">清除筛选</button>'));
  }

  function outfitIdeas(p,looks) {
    const total=looks.length;
    if(!total) return availableForSale(p)?`<section class="m-styles m-row m-border">
      <div><h2>一衣多穿</h2><p>还没有人分享这件单品。来搭第一套吧。</p></div>
      ${link(trialPath(p),trialTitle(p)+' '+icon('arrow'),'btn line')}</section>`:'';
    return `<section class="m-styles m-border" aria-label="一衣多穿">
      <div class="m-row m-head"><div><h2>一衣多穿</h2><p>${esc(p.name)}，社区里的 ${total} 种穿法。</p></div>
        ${link('discover/'+encodeURIComponent(p.name),'查看全部穿搭 '+icon('arrow',18))}</div>
      <div class="m-outfits${total===1?' m-outfits-single':''}">
      ${looks.slice(0,3).map(l=>`<article>
        <a class="m-picture" href="#look/${l.id}" aria-label="查看作品，${esc(l.title)}">${lookPhoto(l)}</a>
        <div class="m-style-text">
          <small>${esc(l.author)}　/　${esc(l.style||'日常')}</small>
          <h3>${link('look/'+l.id,esc(l.title),'')}</h3>
          ${total===1?`<p>${esc(l.desc)}</p>`:''}
          <div class="m-row">${link('look/'+l.id,'查看作品 '+icon('arrow',17))}
          ${availableForSale(p)?link(typeof tryLookPath==='function'?tryLookPath(l.id).replace(/^#/,''):'studio/look/'+l.id,icon('hanger',16)+'试这套','btn line small'):''}</div>
        </div>
      </article>`).join('')}</div></section>`;
  }

  function galleryViews(p){
    return [0,3,1,2].filter(i=>{
      if(i===3)return !!wearing(p);
      if(i===0||!p.uploaded)return true;
      return !!(i===1?p.detail:p.cutout)
    })
  }
  function media(p,index){
    if(index===3)return lookPhoto(wearing(p));
    return productPhoto(p,photoLabels[index],[p.img,p.detail,p.cutout][index])
  }
  function mediaClass(index){
    return 'm-photo'+(index===2?' m-cutout':index===3?' m-showcase':'')
  }
  function gallery(p){
    const views=galleryViews(p);
    if(!views.includes(view))view=0;
    return `<div class="m-gallery">
      <button class="${mediaClass(view)}" data-market="enlarge" aria-label="放大查看${esc(p.name)}${photoLabels[view]}">
        ${media(p,view)}<span class="m-enlarge">${icon('expand',18)}</span>
      </button>
      ${views.length>1?`<div class="m-media-tabs" role="group" aria-label="查看商品图片">
        ${views.map(i=>`<button data-market="photo" data-value="${photoLabels[i]}" aria-pressed="${view===i}" aria-label="${photoLabels[i]}">
          <span class="m-swatch" aria-hidden="true">${media(p,i)}</span>${['单品','细节','试穿图','上身'][i]}</button>`).join('')}
      </div>`:''}
    </div>`
  }
  function swipePhotos(frame,step){
    let start;
    frame.addEventListener('touchstart',e=>{
      start=e.touches.length===1?e.touches[0]:null;
    },{passive:true});
    frame.addEventListener('touchend',e=>{
      if(!start||e.touches.length)return;
      const dx=e.changedTouches[0].clientX-start.clientX;
      const dy=e.changedTouches[0].clientY-start.clientY;
      start=null;
      if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.8){
        if(e.cancelable)e.preventDefault();
        step(dx<0?1:-1);
      }
    },{passive:false});
  }
  function enlarge(p){
    const dialog=document.createElement('dialog');
    const views=galleryViews(p);
    let current=views.indexOf(view);
    dialog.className='m-lightbox';
    dialog.setAttribute('aria-label',p.name+'图片预览');
    dialog.innerHTML=`<div class="m-row"><strong>${esc(p.name)}</strong><button aria-label="关闭大图" class="iconbtn" data-close>${icon('close',21)}</button></div>
      <div data-frame></div><div class="m-photo-nav" ${views.length===1?'hidden':''}>
      <button data-step="-1" aria-label="上一张" class="iconbtn">${icon('left',22)}</button>
      <span role="status"></span>
      <button data-step="1" aria-label="下一张" class="iconbtn">${icon('right',22)}</button></div>`;
    function step(delta){
      current=(current+delta+views.length)%views.length;
      const index=views[current],frame=dialog.querySelector('[data-frame]');
      frame.className=mediaClass(index);
      frame.innerHTML=media(p,index);
      if(index===2)showLayerPreview(frame);
      dialog.querySelector('[role=status]').textContent=photoLabels[index]+'　'+(current+1)+' / '+views.length;
    }
    dialog.onclick=e=>{
      const b=e.target.closest('button');
      if(e.target===dialog||b?.hasAttribute('data-close'))return dialog.close();
      if(b?.dataset.step)step(+b.dataset.step)
    };
    dialog.onkeydown=e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();step(e.key==='ArrowLeft'?-1:1)
      }
    };
    dialog.onclose=()=>dialog.remove();
    body().append(dialog);
    if(views.length>1)swipePhotos(dialog.querySelector('[data-frame]'),step);
    step(0);
    dialog.showModal()
  }
  function product() {
    const p = findProduct(requested);
    if (!p) return empty('找不到这件商品','试试其他单品。',link('shop','回到商城','btn'));
    const available = availableForSale(p);
    const origin=FolioFit.back();
    const toOrigin=(text,cls)=>`<a href="${esc(origin.href)}" data-origin-back class="${cls}">${text}</a>`;
    const backLink=origin?toOrigin(icon('back',18)+esc(origin.label),'m-link m-back'):
      back(previousShop,previousShop==='shop/wished'?'返回想买清单':'返回商城');
    const fit=currentView()?.fit||FolioFit.outfit();
    const inStudio=origin?.href?.startsWith('#studio')&&fit.includes(p.id);
    const tryOn=inStudio?toOrigin(icon('hanger',19)+'继续试穿','btn line'):link(trialPath(p),icon('hanger',19)+trialTitle(p),'btn line');
    const looks=looksFor(p);
    const partners=looks.flatMap(l=>l.items).map(findProduct).filter(Boolean);
    const similar=ranked(S.products).filter(x=>matchesGender(x,genderText(p))||genderFor(p)==='通用');
    const styleMatch=x=>stylesFor(x).some(s=>stylesFor(p).includes(s));
    const related=unique([...(available?partners:[]),...similar.filter(styleMatch),...similar]).filter(x=>x.id!==p.id&&availableForSale(x)&&(available?x.cat!==p.cat:x.cat===p.cat)).slice(0,4);
    const no = available ? '' : 'disabled';
    const info = [
      p.measure ? esc(p.measure) : p.sizes[0]==='均码'?'这件单品为均码。':p.cat==='鞋履'?'欧码 '+p.sizes.map(esc).join(' / ')+'，请按日常鞋码选择。':`可选尺码为 ${p.sizes.map(esc).join(' / ')}。试衣间仅预览颜色与搭配，缩放衣物不会改变订单尺码。`,
      demo?'体验版使用示例地址。下单后可以在「我的订单」体验分店发货与售后流程，不会扣款或寄送商品。':
      `由 ${esc(p.shop)} 独立发货，预计 48 小时内寄出。${p.shipping?'同店订单合并收取运费 '+money(p.shipping)+'。':'本店免运费。'}可在「我的订单」查看包裹与售后进度。`
    ];
    return '<div class="m-row m-breadcrumb">'+backLink+(origin?.href==='#shop/wished'?'':shelfLink())+'</div>' + `<div class="m-detail">
      ${gallery(p)}
      <section><div class="m-row m-brand">${link('shop/'+encodeURIComponent(p.shop),icon('store',17)+esc(p.shop)+' '+icon('right',14))}${wishButton(p,true)}</div>
      <div class="m-row m-title"><h1>${esc(p.name)}</h1>${price(p.price)}</div>
      <p class="m-stock">${esc(genderText(p))} · ${esc(styleFor(p))} · ${esc(p.cat)} · ${esc(p.color)}<span>${available?`库存 ${p.stock} 件`:p.off?'已下架':'已售罄'}</span></p>
      ${available?`<div class="m-row m-pad m-border"><b>选择尺码</b><small role="status" data-size-label>${selectedSize?'已选 '+esc(fitLabel(p,selectedSize)):'试穿后也可选码'}</small></div>
      <div class="m-flex m-size-row">${sizeButtons(p,selectedSize)}</div>`:'<p class="m-border m-pad">商品当前不可购，试穿记录仍可保留。</p>'}
      <div class="m-actions">${available||inStudio?tryOn:related.length?'<button data-market="similar" class="btn line">找相似款</button>':link('shop','逛其他单品','btn line')}<button ${no} class="btn" data-market="add">${icon('bag',17)} ${available?'加入购物袋':p.off?'已下架':'已售罄'}</button></div>
      ${available&&(inStudio||directModel(p)||p.id>=201&&p.id<=297&&pieceLayout[p.id])?`<div class="m-try-options">
        ${link('studio/profile/'+(inStudio?fit.join('-'):window.forMyPhoto(p.id)),icon('camera',17)+'用本人模特试穿','m-link m-personal')}
        ${link('studio/product/'+p.id,icon('layers',16)+'手动搭配','m-link')}</div>`:available&&outfitPreset(p)?`<div class="m-try-options m-outfit-trial">
        <small>整套「${esc(outfitPreset(p).title)}」可用全身照与身材数据试穿。单件可在原照上移动、缩放。</small>
        ${link('studio/product/'+p.id,icon('layers',16)+'单件叠图','m-link')}</div>`:''}
      <div class="m-row m-pad">${looks.length?`<button class="m-link" data-market="outfits">同款穿搭 · ${looks.length} 套 ${icon('down',17)}</button>`:'<small>尚无同款穿搭</small>'}${link('bag','购物袋 (<span data-cart-count>'+sum(S.bag,b=>b.qty)+'</span>)')}</div>
      <details><summary>尺码说明</summary><p>${info[0]}</p></details>
      <details><summary>配送与售后</summary><p>${info[1]}</p></details>
      </section></div>
      ${outfitIdeas(p,looks)}
      ${related.length?`<div id="m-related" class="m-row m-border m-space m-pad"><div><h2>${available?'也可以这样搭':'相似在售单品'}</h2><p>${available?'选一件单品，放进试衣间。':'试试同品类的其他款式。'}</p></div>${link('shop','全部单品 '+icon('arrow'))}</div>${grid(related)}`:''}`;
  }

  function cartState() {
    const items = S.bag.map((b,i)=>{
      const p=findProduct(b.id);
      const bad = !availableForSale(p) || b.qty>p.stock || !p.sizes.includes(b.size);
      return {...p,...b,i,bad};
    });
    const selected = items.filter(l=>l.checked && !l.bad);
    const packages = unique(selected.map(l=>l.shop)).map(shop=>{
      const lines = selected.filter(l=>l.shop===shop);
      return {shop,lines,shipping:lines[0].shipping,subtotal:sum(lines,l=>l.price*l.qty),status:'待发货'};
    });
    const total = sum(packages,k=>k.subtotal+k.shipping);
    const blocked = items.some(l=>l.checked&&l.bad) || selected.some(l=>sum(selected.filter(i=>i.id===l.id),i=>i.qty)>l.stock);
    return {items,selected,packages,total,blocked};
  }

  function line(l,editable=false) {
    return `<div class="m-item m-border">
    ${editable?`<input aria-label="选择${esc(l.name)}" type="checkbox" data-check="${l.i}" ${l.checked?'checked':''}>`:''}
    ${thumb(l)}
    <div class="m-fill">
      <div class="m-row"><h3>${link('product/'+l.id,esc(l.name),'')}</h3>${price(l.price*l.qty)}</div>
      <div class="m-row m-meta">
        <small>${esc(l.color)}　/　${editable&&l.sizes.length>1?`<select aria-label="切换${esc(l.name)}尺码" data-size="${l.i}">${opts(l.sizes,l.size)}</select>`:esc(l.size)}</small>
        ${editable?`<div class="m-count">
          <button data-market="minus" data-value="${l.i}" aria-label="减少" ${l.qty<=1?'disabled':''}>${icon('minus',14)}</button>${l.qty}
          <button data-market="plus" data-value="${l.i}" aria-label="增加" ${!availableForSale(l)||sum(S.bag.filter(i=>i.id===l.id),i=>i.qty)>=l.stock?'disabled':''}>${icon('plus',14)}</button>
        </div>`:`<small>× ${l.qty}</small>`}
      </div>
      ${editable?`<div class="m-row m-meta"><span class="m-wine">${l.bad?'下架或库存不足':''}</span><button class="m-link" data-market="remove" data-value="${l.i}">移除</button></div>`:''}
    </div></div>`;
  }

  function cart(checkout) {
    const {items,selected,packages,total,blocked} = cartState();
    const origin=FolioFit.back();
    const restore=origin&&(checkout?origin.href==='#bag':/^#(?:studio|shop|product|look|discover|author|me)(?:\/|$)/.test(origin.href));
    const backLink=restore?`<a href="${esc(origin.href)}" data-origin-back class="m-link m-back">${icon('back',18)}${esc(origin.label)}</a>`:
      checkout?back('bag','返回购物袋'):back('shop','继续挑选');
    if(!items.length) return (restore?backLink:'')+head("购物袋","自己的衣物保留在衣橱里，购物袋只收录需要购买的单品。",link("orders","我的订单 "+icon("arrow",17)))+empty("还没有添加单品","把喜欢的单品加入购物袋，跨店也能一起结算。",link('shop','去逛商城 '+icon('arrow'),'btn'));
    if(checkout&&(!selected.length||blocked)) return empty('需要重新选择商品','请检查可用库存与已选商品。',backLink);
    const lines = checkout?selected:items;
    const shops=unique(lines.map(l=>l.shop));
    return `<div class="m-cart"><section>
      ${backLink}
      ${head(checkout?'确认订单':'购物袋',demo?'模拟下单，不扣款、不发货。':`共 ${shops.length} 家店铺，分别发货。`,checkout?'':`<label class="m-flex"><input type="checkbox" data-all ${items.every(l=>l.checked)?'checked':''}>全选</label>`)}
      ${checkout?`<div class="m-row m-border m-pad"><h3>${demo?'示例地址':'收货地址'}</h3><span>${addresses[address]}</span><button class="m-link" data-market="address">切换地址</button></div>`:''}
      ${shops.map(shop=>`<div class="m-border m-row m-pad"><h3>${esc(shop)}</h3><small>${demo?'模拟发货':'预计 48 小时内发货'}</small></div>
        ${lines.filter(l=>l.shop===shop).map(l=>line(l,!checkout)).join('')}`).join('')}
        <p class="m-pad m-border">自有衣物不计价。修改购物袋不会改变原来的搭配。</p></section>
      <aside class="m-summary">
        <h2>${checkout?'付款明细':'金额明细'}</h2>
        <div class="m-row m-border m-summary-sub">商品金额（${sum(selected,l=>l.qty)} 件）${price(sum(packages,k=>k.subtotal))}</div>
        ${packages.map(k=>`<div class="m-row">${esc(k.shop)}运费 ${price(k.shipping)}</div>`).join('')}
        ${blocked?'<p class="m-cart-alert" role="alert">部分已选商品库存不足或下架，请调整数量或取消勾选。</p>':''}
        <div class="m-settle">
          <div class="m-row m-total"><b>${demo?'合计':'实付'}</b>${price(total)}</div>
          <button class="btn" data-market="${checkout?'pay':'checkout'}" ${!selected.length||blocked?'disabled':''}>${checkout?(demo?'模拟付款':'提交订单并模拟付款'):'去结算（'+sum(selected,l=>l.qty)+'）'} ${icon('arrow',16)}</button>
        </div>
        <small>${demo?'购物袋与模拟订单仅在本次浏览中保留，刷新后清空。':checkout?'仅演示付款流程，不会扣款或寄送商品。':'一次付款，按店铺分别查询物流与售后。'}</small>
      </aside></div>`;
  }

  function pay() {
    const {selected,packages,total,blocked} = cartState();
    if(!selected.length||blocked) return go('bag');
    const id=Date.now();
    for(const l of selected) findProduct(l.id).stock-=l.qty;
    S.orders.unshift({id,total,packages,address:addresses[address]});
    S.bag=S.bag.filter(l=>!l.checked);
    updateNav();
    toast('模拟付款成功');
    go('orders/'+id);
  }

  function parcel(k,index,order,merchant) {
    const key = `${order.id}/${index}`;
    const due = k.subtotal+k.shipping;
    return `<section class="m-border">
      <div class="m-row m-pad"><h3>${esc(k.shop)}　·　包裹 ${index+1}</h3>${merchant?`<small>订单 ${order.id}</small>`:''}<b class="m-wine">${k.status}</b></div>
      ${k.lines.map(l=>line(l)).join('')}
      <div class="m-row m-pad">
        <span>小计 ${price(due)}　<small>含运费 ${money(k.shipping)}</small></span>
        ${k.tracking?`<small>示例快递　${k.tracking}</small>`:''}
        ${merchant? (k.status==='待发货'?`<button class="btn small" data-market="ship" data-value="${key}">模拟发货</button>`:
          k.status==='退款申请中'?`<button class="btn small" data-market="refund" data-value="${key}">同意退款 ${money(due)}</button>`:''):
        `${k.status==='运输中'?`<button class="btn small" data-market="received" data-value="${key}">确认收货</button>`:''}
        ${['运输中','待发货'].includes(k.status)?`<button class="m-link" data-market="cancel" data-value="${key}">申请整包退款</button>`:''}`}
      </div>
    </section>`;
  }
  function orders(){
    const focus=S.orders.find(o=>o.id===Number(requested));
    const list=focus?[focus]:S.orders;
    const summary=o=>{
      const states=unique(o.packages.map(k=>k.status));
      if(states.length===1)return states[0];
      return states.includes('运输中')&&states.includes('待发货')?'部分发货':states.join(' · ');
    };
    return (focus?back('orders','全部订单'):back('me','个人中心'))+
      head(focus?(demo?'模拟付款成功':'付款成功'):'我的订单',demo?(focus?`模拟支付 ${money(focus.total)}，共 ${focus.packages.length} 个包裹。未扣款，不会实际发货。`:'订单与物流仅作本地演示，刷新后清空。'):focus?`已模拟支付 ${money(focus.total)}，商品将分为 ${focus.packages.length} 个包裹。`:'按店铺查看发货情况，分别管理每个包裹。',link('shop','继续挑选 '+icon('arrow')))+
      (list.length?list.map(o=>`<article class="m-order">
        <div class="m-row m-pad"><h3>订单 ${o.id}</h3><small>${summary(o)}</small><b>${demo?'合计':'实付'} ${price(o.total)}</b></div>
        <p style="margin-bottom:18px">${o.address}</p>${o.packages.map((k,i)=>parcel(k,i,o,false)).join('')}
      </article>`).join(''):empty('还没有订单','喜欢的单品可以从试衣间或商城加入购物袋。',link('bag','打开购物袋','btn')));
  }

  function merchant() {
    if(!stores().includes(shop)) shop=stores()[0];
    const products=S.products.filter(p=>p.shop===shop);
    const parcels=S.orders.flatMap(o=>o.packages.map((k,i)=>k.shop===shop?parcel(k,i,o,true):'')).filter(Boolean);
    const form=`<form class="m-form" id="m-new">
      <label>单品名称<input class="m-field" maxlength="24" pattern=".*\\S.*" name="item" placeholder="例　羊毛短外套" required></label>
      <label>品类<select class="m-field" name="cat">${opts(categories)}</select></label>
      <label>颜色<input class="m-field" name="color" maxlength="10" pattern=".*\\S.*" placeholder="例　燕麦色" required></label>
      <label>价格（元）<input class="m-field" type="number" min="1" max="999999" name="price" required placeholder="199"></label>
      <label>可选尺码<input class="m-field" name="sizes" maxlength="36" placeholder="例　小码、中码、大码或均码" required></label>
      <label>库存<input class="m-field" name="stock" type="number" min="1" max="99999" required placeholder="20"></label>
      <label>款式<select name="gender" class="m-field"><option value="通用">男女同款</option><option value="女">女装</option><option value="男">男装</option></select></label>
      <label>风格<select name="style" class="m-field">${opts(unique([...trends,...edits.map(l=>l.style),...collectionOrder]),'休闲')}</select></label>
      <label class="m-wide">尺码说明（选填）<input class="m-field" name="measure" placeholder="例　中码衣长 65 厘米，肩宽 43 厘米" maxlength="120"></label>
      <div class="m-wide m-media-head"><h3>商品图片</h3><small>每张不超过 10 MB，支持 JPG、PNG 和 WebP 格式。</small></div>
      ${uploadControl('img','商品主图','展示完整款式，建议正面平铺。')}
      ${uploadControl('detail','商品细节图','近拍面料、纹理或做工。')}
      ${uploadControl('cutout','透明底试穿图','保留单品轮廓，建议使用透明底图片。')}
      <div class="m-flex m-wide"><button class="btn">模拟上架</button><small>图片仅在本页预览，刷新后清除本次商品。</small></div>
    </form>`;
    const inventory=products.map(p=>`<div class="m-item m-border">${thumb(p)}
      <div class="m-fill"><div class="m-row"><h3><a href="#product/${p.id}">${esc(p.name)}　${price(p.price)}</a></h3><small>${p.off?'已下架':p.stock?'在售':'已售罄'}</small></div>
        <form class="m-flex m-meta" data-adjust="${p.id}">
          <label>库存 <input class="m-field m-stockinput" style="display:inline" type="number" required name="stock" min="0" max="99999" value="${p.stock}"></label>
          <button class="btn small line">更新库存</button><button type="button" class="m-link" data-market="toggle" data-value="${p.id}">${p.off?'上架':'下架'}</button>
        </form>
      </div></div>`).join('');
    return head('商家工作台',demo?'模拟上架、改库存与发货，刷新后恢复示例数据。':'切换示例店铺，管理本店商品和包裹。',link('shop','浏览商城 '+icon('arrow')))
      +`<div class="m-row m-tools m-border">${tabs('tab',['商品与库存','发布商品','订单与售后'],tab)}
      <label class="m-flex m-filters">当前店铺 <select aria-label="当前店铺" data-shop>${opts(stores(),shop)}</select></label></div>
      ${tab==='商品与库存'?inventory:tab==='发布商品'?form:parcels.join('')||empty('暂无订单','用户模拟付款后，本店的包裹会在这里显示。',link('bag','查看购物袋','btn'))}`;
  }


  function showLayerPreview(frame) {
    if(route!=='product'||typeof drawSamplePiece!=='function')return;
    if(!frame){
      body()?.querySelectorAll('.m-cutout').forEach(el=>showLayerPreview(el));
      return;
    }
    const p=findProduct(requested);
    if(!frame||!p||p.cutout)return;
    if(frame.querySelector('canvas'))return;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=900;
    canvas.setAttribute('aria-hidden','true');
    const g=canvas.getContext('2d');
    g.translate(450,450);
    if(drawSamplePiece(g,p,730,730))frame.append(canvas);
  }
  window.addEventListener('folioart',()=>showLayerPreview());

  function draw(){
    clearUploadDraft();
    const page={shop:catalog,product,bag:()=>cart(false),checkout:()=>cart(true),orders,merchant}[route]();
    document.getElementById('main').innerHTML=`<div class="wrap market">${page}</div>`;
    const content=body();
    if(route==='shop'){
      saveView({filter:{...filter},railPosition,filterOpen,showWorn});
      configureRail();
    }
    if(route==='product'){
      const tabs=Array.from(content.querySelectorAll('[data-market="photo"]'));
      if(tabs.length>1)swipePhotos(content.querySelector('[data-market="enlarge"]'),delta=>{
        const current=tabs.findIndex(tab=>tab.getAttribute('aria-pressed')==='true');
        tabs[(current+delta+tabs.length)%tabs.length].click();
      });
    }
    showLayerPreview();
    const current=content.querySelector('.m-tabs [aria-pressed=true]');
    if(current && current.offsetLeft + current.offsetWidth > current.parentNode.clientWidth)
      current.parentNode.scrollLeft=current.offsetLeft-current.parentNode.clientWidth/2;
    content.onclick=click;
    content.onchange=change;
    content.onsubmit=submit;
  }

  function click(e){
    const b=e.target.closest('[data-market]');
    if(!b||b.disabled) return;
    const v=b.dataset.value, i=Number(v);
    switch(b.dataset.market){
      case 'quick':return quickShop(findProduct(i));
      case 'display':showWorn=v==='worn';break;
      case 'wish': {
        const index=S.wished.indexOf(i);
        if(index===-1)S.wished.unshift(i);
        else S.wished.splice(index,1);
        rememberFolio();
        toast(index===-1?'已加入想买清单':'已移出想买清单');
        if(isShelf())break;
        const updated=wishButton(findProduct(i),route==='product' && Number(requested)===i);
        b.outerHTML=updated;
        const count=body().querySelector('[data-wish-count]');
        if(count)count.textContent=wishes().length;
        body().querySelector('[data-market="wish"][data-value="'+i+'"]')?.focus({preventScroll:true});
        return;
      }
      case 'outfits':return revealLooks();
      case 'similar':return body().querySelector('#m-related')?.scrollIntoView({block:'start'});
      case 'left':case 'right':{
        const rail=body().querySelector('.m-rail');
        rail.scrollBy({left:(b.dataset.market==='left'?-1:1)*rail.clientWidth*.82,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        return;
      }
      case 'collection':
        if(filter.shortcut){
          filter={...defaults,sort:filter.sort,model:filter.model};
        }
        filter.style=v===filter.style?allStyles:v;
        break;
      case 'shortcut':{
        const clear=v===filter.shortcut;
        filter={...defaults,sort:filter.sort,shortcut:clear?'':v};
        railPosition=0;
        break;
      }
      case 'gender':
        filter={...filter,gender:v,shortcut:''};
        if(!styleFits(filter.style,v)||!S.products.some(p=>matchesGender(p,v)&&stylesFor(p).includes(filter.style)))filter.style=allStyles;
        railPosition=0;
        break;
      case 'model':
        filter.model=!filter.model;
        if(filter.model&&!S.products.some(p=>modelAvailable(p)&&matchesGender(p,filter.gender)&&stylesFor(p).includes(filter.style)))filter.style=allStyles;
        if(filter.model&&filter.shortcut&&!S.products.some(p=>modelAvailable(p)&&shortcuts[filter.shortcut](p)))filter.shortcut='';
        railPosition=0;
        break;
      case 'more':filterOpen=!filterOpen;break;
      case 'clear':reset();break;
      case 'photo':{
        view=photoLabels.indexOf(v);
        const snapshot=currentView();
        if(snapshot?.route==='product')snapshot.view=view;
        const frame=body().querySelector('[data-market=enlarge]'),p=findProduct(requested);
        frame.className=mediaClass(view);
        frame.setAttribute('aria-label','放大查看'+p.name+v);
        frame.innerHTML=media(p,view)+'<span class="m-enlarge">'+icon('expand',18)+'</span>';
        body().querySelectorAll('[data-market=photo]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
        showLayerPreview();
        return;
      }
      case 'enlarge':return enlarge(findProduct(requested));
      case 'size':{
        const p=findProduct(requested);
        FolioFit.setSize(p,v);
        return updateSize(p,v);
      }
      case 'clear-file':{
        const file=b.closest('.m-upload').querySelector('input');
        file.value='';
        previewFile(file);
        file.focus();
        return;
      }
      case 'add':
        if(!selectedSize)return quickShop(findProduct(requested));
        if(addBag(Number(requested),selectedSize))updateCartCount();
        return;
      case 'remove':S.bag.splice(i,1);updateNav();break;
      case 'plus':S.bag[i].qty++;updateNav();break;
      case 'minus':S.bag[i].qty--;updateNav();break;
      case 'address':address=1-address; break;
      case 'checkout':return go('checkout');
      case 'pay':return pay();
      case 'tab':if(tab===v)return;tab=v;break;
      case 'toggle':{ const p=findProduct(i);p.off=!p.off;break; }
      case 'ship':case 'refund':case 'cancel':case 'received':{
        const [id,n]=v.split('/').map(Number);
        const k=S.orders.find(o=>o.id===id).packages[n];
        const action=b.dataset.market;
        if(action==='refund')for(const l of k.lines)findProduct(l.id).stock+=l.qty;
        if(action==='ship')k.tracking='单号 '+id+'0'+n;
        k.status={ship:'运输中',refund:'已退款',cancel:'退款申请中',received:'已收货'}[action];
        toast(k.status);
        break;
      }
      default:return;
    }
    draw();
    if(e.detail===0){
      const action=Array.from(body().querySelectorAll('[data-market]')).find(el=>el.dataset.market===b.dataset.market&&el.dataset.value===v&&!el.hidden);
      action?.focus({preventScroll:true});
    }
  }

  function change(e){
    const t=e.target, d=t.dataset;
    if(d.filter) filter[d.filter]=t.value;
    else if('all' in d) S.bag.forEach(b=>b.checked=t.checked);
    else if('check' in d) S.bag[d.check].checked=t.checked;
    else if('shop' in d) shop=t.value;
    else if('size' in d){
      const l=S.bag[d.size],other=S.bag.find(b=>b.id===l.id&&b.size===t.value);
      FolioFit.setSize(findProduct(l.id),t.value);
      if(other && other!==l){
        other.qty+=l.qty;other.checked=other.checked||l.checked;S.bag.splice(d.size,1);
      } else l.size=t.value;
    }else if(d.upload)return previewFile(t);
    else return;
    draw();
    if(d.filter)body().querySelector('[data-filter="'+d.filter+'"]')?.focus({preventScroll:true});
    if('size' in d)body().querySelector('[data-size="'+d.size+'"]')?.focus({preventScroll:true});
  }

  function submit(e){
    e.preventDefault();
    const form=e.target, values=Object.fromEntries(new FormData(form));
    if(form.id==='m-new'){
      const sizes=unique(values.sizes.split(/[ ,，、/]+/).filter(Boolean));
      if(!sizes.length)return toast('请填写有效尺码');
      const p={id:Date.now(),name:values.item.trim(),cat:values.cat,color:values.color.trim(),gender:values.gender,style:values.style,
        price:Number(values.price),measure:values.measure?.trim(),stock:Number(values.stock),sizes,shop,shipping:S.products.find(p=>p.shop===shop).shipping,
        uploaded:true,detail:form.elements.detail.dataset.src||'',img:form.elements.img.dataset.src||'',cutout:form.elements.cutout.dataset.src||'',tone:2};
      uploadDraft.clear();
      S.products.unshift(p);
      tab='商品与库存';
      reset();
      toast('已在本店模拟上架');
    }else{
      findProduct(Number(form.dataset.adjust)).stock=Number(values.stock);
      toast('库存已更新');
    }
    draw();
  }
  function revealLooks(){
    body()?.querySelector('.m-styles')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  window.shopPage=(page,sub,extra)=>{
    const snapshot=currentView();
    if(page==='shop'){
      const target=sub?'shop/'+encodeURIComponent(sub):'shop';
      if(snapshot?.route==='shop'){
        filter={...snapshot.filter};
        railPosition=snapshot.railPosition;
        filterOpen=snapshot.filterOpen;
        showWorn=snapshot.showWorn;
      }else if(target!==previousShop || !['product','bag'].includes(route))reset();
      previousShop=target;
    }
    route=page;
    requested=sub;
    if(page==='product'){
      const p=findProduct(sub);
      const restore=snapshot?.route==='product'&&snapshot.id===p?.id;
      view=restore?snapshot.view:extra==='worn'&&p&&wearing(p)?3:0;
      if(!restore)saveView({view,id:p?.id,fit:FolioFit.outfit()});
      selectedSize=preferredSize(p);
    }
    draw();
    if(page==='product' && extra==='looks' && snapshot?.route!=='product') requestAnimationFrame(revealLooks);
  };
})();
