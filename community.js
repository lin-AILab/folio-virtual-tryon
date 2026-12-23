// Community feed, public looks, authors and personal wardrobe.
(() => {
  'use strict';
  const filters = { following:false, q:'', style:'' };
  const discussion = new Map([[1, [
    {author:'阿葵', text:'开衫和手袋的颜色好搭，想试试把牛仔裤换成长裙。'},
    {author:'小林', text:'奶油色的长裙也很合适，我喜欢搭一双深棕色的鞋。'}
  ]]]);
  const products = l => l.items.map(id => findProduct(id)).filter(Boolean);
  const available = l => products(l).filter(p=>FolioFit.available(p));
  const messages = l => discussion.get(l.id) || [];
  const sum = list => money(list.reduce((n,p) => n+p.price, 0));
  const field = (label, tone, img='', id) => `<span class="cm-photo">${imgSlot(label,tone,img,id)}</span>`;
  const empty = (title, desc, action) => `<div class="cm-empty"><h2>${title}</h2><p>${desc}</p>${action}</div>`;
  const person = name => name === '我' ? '#me' : '#author/'+encodeURIComponent(name);
  const initials = name => `<span class="cm-letter" aria-hidden="true">${name==='我'?icon('user',20):(typeof avatarFor==='function' && avatarFor(name))||esc(name[0])}</span>`;
  const follow = name => name === '我' ? '' : `<button class="cm-follow" aria-pressed="${S.following.includes(name)}" data-c="follow" data-author="${esc(name)}">${S.following.includes(name) ? icon('check',16)+' 已关注' : icon('plus',16)+' 关注'}</button>`;
  const save = l => `<button data-c="save" data-id="${l.id}" class="cm-save" aria-label="收藏${esc(l.title)}" aria-pressed="${S.saved.includes(l.id)}">${icon('bookmark',17)}</button>`;
  const card = l => `
    <article class="cm-card">
      <a href="#look/${l.id}">
        ${field('穿搭成图',l.tone,l.img)}
        <h3>${esc(l.title)}</h3>
      </a>
      <div class="cm-credit"><a href="${person(l.author)}">@${esc(l.author)}</a><span>${available(l).length ? available(l).length + ' 件可购' : '穿搭参考'}</span></div>${save(l)}
    </article>`;
  const grid = looks => `<div class="cm-grid">${looks.map(l=>card(l)).join('')}</div>`;
  const start = `<a class="btn line" href="#studio">打开试衣间 ${icon('arrow',18)}</a>`;
  const browse = `<a class="btn line" href="#discover">浏览穿搭 ${icon('arrow',18)}</a>`;


  // Positions refer to each 4:5 editorial crop. Products use catalogue IDs.
  // Only these sample shots carry pins. Private uploads have no coordinates.
  const markers = {
    1:{1:[49,34],2:[73,49],own:[46,66]},
    2:{5:[55,34],10:[46,64]},
    3:{4:[48,45]},
    4:{11:[41,50],5:[55,43],own:[63,66]},
    5:{1:[34,34],6:[49,60],8:[53,94]},
    6:{9:[50,16],own:[55,35]},
    7:{13:[54,40],14:[45,68]},
    8:{7:[22,40],5:[50,37],12:[63,63]},
    9:{1:[47,42],4:[47,67],12:[58,85]},
    10:{16:[47,35],19:[52,50],22:[41,81],25:[75,61]},
    11:{11:[38,28],12:[45,60],23:[36,89],own:[58,27]},
    12:{10:[50,74],26:[27,62],own:[52,40]},
    13:{18:[49,32],21:[48,48],24:[46,78],27:[76,61]},
    14:{17:[48,37],20:[48,54],23:[53,92],26:[24,47]},
    15:{7:[26,38],15:[55,34],3:[49,62],23:[50,91]}
  };
  let pinsVisible=false;
  const price=p=>FolioFit.available(p) ? money(p.price) : p.off || p.active===false ? '已下架' : '已售罄';
  const switchLabel=()=>icon('eye',16)+(pinsVisible?'隐藏标记':'显示单品');
  function artwork(l) {
    const points=markers[l.id];
    const keys=points ? [...l.items,...(l.own.length?['own']:[])].filter(id=>points[id]) : [];
    const open=`<button class="cm-open" data-c="expand" aria-label="查看穿搭大图">${icon('expand',16)} 查看大图</button>`;
    return `<figure class="cm-hero${[3,6].includes(l.id)?' cm-low':''}" aria-label="${esc(l.title)}">
      ${field('穿搭作品 · '+l.title,l.tone,l.img)}
      ${open}
      ${keys.length ? `<button class="cm-switch" data-c="pins" aria-pressed="${pinsVisible}">${switchLabel()}</button>
        <div class="cm-points" ${pinsVisible?'':'hidden'}>
        ${keys.map(key=>{
          const [x,y]=points[key];
          const p=findProduct(key);
          const description=p?p.name+' · '+price(p):l.own[0]+' · 作者自有';
          return `<button class="cm-point" data-c="pin" data-id="${key}" style="left:${x}%;--x:${x};top:${y}%" aria-label="${esc(description)}" aria-controls="cm-spot" aria-expanded="false"><span></span></button>`;
        }).join('')}
        <div id="cm-spot" role="group" aria-label="单品信息" hidden></div>
      </div>`:''}
    </figure>`;
  }

  function attachPins(root,l) {
    const area=root.querySelector('.cm-hero');
    const points=area?.querySelector('.cm-points');
    if (!points) return;
    const popup=points.querySelector('#cm-spot');
    const btn=area.querySelector('.cm-switch');
    const all=[...points.querySelectorAll('.cm-point')];
    const rows=[...root.querySelectorAll('[data-piece]')];
    let active=null;
    function dismiss() {
      active?.setAttribute('aria-expanded','false');
      active=null;
      popup.hidden=true;
      rows.forEach(node=>node.classList.remove('cm-current'));
    }
    function select(pin,keyboard) {
      const same=pin===active;
      dismiss();
      if (same) return;
      active=pin;
      const key=pin.dataset.id, p=findProduct(key);
      const [x,y]=markers[l.id][key];
      pin.setAttribute('aria-expanded','true');
      rows.find(r=>r.dataset.piece===key)?.classList.add('cm-current');
      const stock=p && available(l).includes(p);
      const name=p?p.name:l.own[0];
      popup.style.setProperty('--x',x+'%');
      popup.style.setProperty('--y',y+'%');
      popup.className=(x<=50||x>=59)?'cm-on-left':'cm-on-right';
      popup.innerHTML=`<button aria-label="关闭单品信息" class="cm-unpin">${icon('close',15)}</button>
        <b>${esc(name)}</b><small>${p?esc(p.shop)+' · '+price(p):'作者自有 · 不计价'}</small>
        <div>${p?`<a href="#product/${p.id}"><span>单品</span>详情</a>`:''}
        <a href="${stock?(p.id>=16&&p.id<=48?'#studio/model/':'#studio/product/')+p.id:tryLookPath(l.id)}">${stock?'试这件':p?'试这套':'换成我的'} ${icon('arrow',14)}</a></div>`;
      popup.hidden=false;
      popup.querySelector('button').onclick=()=>{dismiss();pin.focus({preventScroll:true})};
      if (keyboard) popup.querySelector('a').focus({preventScroll:true});
    }
    btn.onclick=()=>{
      dismiss();
      pinsVisible=!pinsVisible;
      points.hidden=!pinsVisible;
      btn.innerHTML=switchLabel();
      btn.setAttribute('aria-pressed',String(pinsVisible));
    };
    all.forEach(pin=>pin.onclick=e=>select(pin,e.detail===0));
    area.onkeydown=e=>{
      if(e.key==='Escape' && active){active.focus({preventScroll:true});dismiss();}
    };
    root.onpointerdown=e=>{
      if(active && !points.contains(e.target)){
        // Tap the rest of the photograph to dismiss without navigating away.
        if(e.target===area.querySelector('.cm-open')) return;
        dismiss();
      }
    };
    area.querySelector('.cm-open').onclick=e=>{if(active){e.preventDefault();e.stopPropagation();dismiss();}};
    rows.forEach(row=>{
      const pin=all.find(b=>b.dataset.id===row.dataset.piece);
      if (!pin) return;
      row.onpointerenter=()=>pin.classList.add('cm-lit');
      row.onpointerleave=()=>pin.classList.remove('cm-lit');
    });
  }

  function info(l) {
    const goods=available(l), likes=(l.likes || 0)+Number(S.liked.includes(l.id)), origin=findLook(l.source);
    const unavailable=l.items.length-goods.length;
    return `<section class="cm-info">
      <div class="cm-person">
        <a href="${person(l.author)}">${initials(l.author)}<span><b>${esc(l.author)}</b><small>${esc(l.style || '日常')}穿搭</small></span></a>
        ${follow(l.author)}
      </div>
      <h1>${esc(l.title)}</h1>
      <p class="cm-description">${esc(l.desc || '今天的搭配，留给明天做参考。')}</p>
      ${origin?`<a class="cm-origin" href="#look/${origin.id}">灵感来自 @${esc(origin.author)} · ${esc(origin.title)}</a>`:''}
      <div class="cm-outfit-bar" role="group" aria-label="试穿和选购">
        <div class="cm-total">${goods.length
          ?`<span>可购 ${goods.length} 件</span><strong>${sum(goods)}</strong>`
          :`<span>${unavailable?'暂不可购':'自有穿搭'}</span>`}</div>
        <a href="${tryLookPath(l.id)}" class="btn wine cm-try">${icon('hanger',18)} 试这套</a>
        ${goods.length?'<button class="btn line cm-buy" data-c="buy">选购同款</button>':''}
      </div>
      <div class="cm-actions">
        <button data-c="like" data-id="${l.id}" aria-pressed="${S.liked.includes(l.id)}">${icon('heart',18)} 喜欢 ${likes}</button>
        <button data-c="save" data-id="${l.id}" aria-pressed="${S.saved.includes(l.id)}">${icon('bookmark',18)} ${S.saved.includes(l.id)?'已收藏':'收藏'}</button>
        <button data-c="comment">评论 ${messages(l).length}</button>
      </div>
      <div class="cm-goods">
        <div class="between"><h2>这套穿搭</h2><span class="muted">${l.items.length+l.own.length} 件${l.own.length?' · 自有 '+l.own.length+' 件':''}${unavailable?' · '+unavailable+' 件暂不可购':''}</span></div>
        ${products(l).map(p=>`<div class="cm-item" data-piece="${p.id}">
          <a href="#product/${p.id}" aria-label="${esc(p.name)}">${field((p.name.match(/开衫|手袋|牛仔裤|风衣|衬衫|半裙|长裙|西装|皮鞋|乐福鞋|墨镜|连衣裙|背心|长裤|西装裤/)?.[0] || p.cat)+'图',p.tone,p.img,p.id)}</a>
          <div><a href="#product/${p.id}"><b>${esc(p.name)}</b></a>
          <small>${esc(p.shop)}${S.looks.some(other=>other!==l && other.items.includes(p.id))?`<button data-c="match" data-id="${p.id}">同款穿搭</button>`:''}</small></div>
          ${FolioFit.available(p)?`<a href="#product/${p.id}">${price(p)}</a>`:`<div class="cm-sold"><span>${price(p)}</span><a href="#shop/${encodeURIComponent(p.cat)}">找同类 ${icon('arrow',14)}</a></div>`}
        </div>`).join('')}
        ${l.own.map(name=>`<div class="cm-item" data-piece="own"><span class="cm-owned">自有${ownedPhoto(name,l.author)}</span><div><b>${esc(name)}</b><small>${l.author==='我'?'我的衣橱':'作者自有'}</small></div><span class="muted">不计价</span></div>`).join('')}
      </div>
      ${l.author==='我'?`<button data-c="remove" data-id="${l.id}" class="cm-delete">撤回这篇作品</button>`:''}
    </section>`;
  }

  function comments(l) {
    const notes=messages(l);
    return `<section class="cm-comments"><div><span class="eyebrow">${notes.length} 条评论</span><h2>穿搭讨论</h2>
      <p>聊聊这套搭配，或给 ${esc(l.author)} 留言。</p></div>
      <div><form data-form="note" data-look="${l.id}"><input name="text" aria-label="评论内容" maxlength="160" required placeholder="${window.FolioDemo?'写下想法，仅本页可见':'写下你的想法…'}" /><button class="btn small">${window.FolioDemo?'模拟评论':'发布评论'}</button></form>
      ${notes.map(n=>`<article><a href="${person(n.author)}">${esc(n.author)}</a><p>${esc(n.text)}</p></article>`).join('')}</div></section>`;
  }

  // A card is a cover, author and reaction. Product details stay on #look.
  const feedViews=new Map(), returnViews=new Map();
  let opening=null;
  const covers=[.76,.66,.94,.74,.69,.88,.71,.78,.66];
  const coverRatio=l=>l.img ? .8 : covers[l.id-1] || [.72,.8,.68,.76][l.id%4];
  function story(l) {
    const liked=S.liked.includes(l.id);
    return `<article class="cm-story" style="--cover:${coverRatio(l)}">
      <a class="cm-cover" href="#look/${l.id}" aria-label="查看穿搭，${esc(l.title)}">
        ${field('穿搭封面 · '+l.title,l.tone,l.img)}
        <h2>${esc(l.title)}</h2>
      </a>
      <a class="cm-quick-fit" href="${tryLookPath(l.id)}" aria-label="试这套 · ${esc(l.title)}">${icon('hanger',17)} 试这套</a>
      <div class="cm-byline">
        <a class="cm-credit-link" href="${person(l.author)}">${initials(l.author)}<span>${esc(l.author)}</span></a>
        <button class="cm-heart" data-c="like" data-id="${l.id}" aria-label="喜欢${esc(l.title)}" aria-pressed="${liked}">${icon('heart',18)}<span>${(l.likes||0)+Number(liked)}</span></button>
      </div>
    </article>`;
  }
  // Measure actual type and cover sizes. Grid auto-placement keeps tab order
  // left-to-right while filling the shortest available column.
  function revealStyle(root) {
    const picked=root.querySelector('.cm-styles [aria-pressed=true]');
    if(picked) picked.parentElement.scrollLeft=picked.offsetLeft-(picked.parentElement.clientWidth-picked.offsetWidth)/2;
  }
  function arrangeFeed(root) {
    revealStyle(root);
    const cards=[...root.querySelectorAll('.cm-story')];
    if(!cards.length) return;
    const place=nodes=>{
      const spans=nodes.map(card=>Math.ceil(card.getBoundingClientRect().height/2));
      nodes.forEach((card,i)=>{card.style.gridRowEnd='span '+spans[i]});
    };
    place(cards);
    const observer=new ResizeObserver(entries=>{
      if(!root.isConnected){observer.disconnect();return}
      place(entries.map(entry=>entry.target));
    });
    cards.forEach(card=>observer.observe(card));
  }
  const styleKey=s=>String(s||'').trim().replace(/(.)\s*风$/u,'$1');
  function feed() {
    const { q,style,following }=filters;
    const pool=S.looks.filter(l=>!following || S.following.includes(l.author));
    const results=pool.filter(l=>(!style || styleKey(l.style)===style) && (!q ||
      [l.author,l.title,l.desc,l.style,...l.own,...products(l).flatMap(p=>[p.name,p.cat,p.shop,p.color])]
      .join(' ').toLowerCase().includes(q.toLowerCase())));
    const styles=new Map([['','全部']]);
    for(const {style:label} of S.looks) {
      const key=styleKey(label);
      if(key&&(!styles.has(key)||label===key))styles.set(key,label);
    }
    const toolbar=`<header class="cm-stream-nav">
      <div class="cm-tabs" role="group" aria-label="穿搭来源">
        <button data-c="recommend" aria-pressed="${!following}">推荐</button>
        <button data-c="friends" aria-pressed="${following}">关注</button>
      </div>
      <div class="cm-style-rail">
        <div class="cm-styles" role="group" id="cm-style-list" aria-label="筛选穿搭风格">
          ${[...styles].map(([key,label])=>`<button data-c="style" data-value="${esc(key)}" aria-pressed="${key===style}">${esc(label)}</button>`).join('')}
        </div>
        <button class="cm-reveal" data-c="styles" aria-controls="cm-style-list" aria-expanded="false" aria-label="展开全部风格">${icon('down',17)}</button>
      </div>
      <form class="cm-search" data-form="search" role="search">
        <button aria-label="搜索">${icon('search',18)}</button>
        <input type="search" name="q" aria-label="搜索穿搭或作者" maxlength="60" value="${esc(q)}" placeholder="搜索穿搭、作者或单品">
      </form>
    </header>
    ${q?`<div class="cm-filtered" role="status">找到 ${results.length} 套穿搭 <button data-c="clear">清除筛选 ${icon('close',14)}</button></div>`:''}`;
    let content=`<section class="cm-stories" aria-label="${following?'已关注作者的穿搭':'推荐穿搭'}">${results.map(story).join('')}</section>`;
    if (!results.length) content=pool.length
      ? empty('没有找到相关穿搭','换个风格或关键词，看看其他人的搭配。','<button data-c="clear" class="btn line">清除筛选</button>')
      : empty('关注喜欢的作者','点开一套穿搭，关注作者后，新作品会出现在这里。','<button data-c="recommend" class="btn line">去看推荐</button>');
    return {html:toolbar+content,ids:results.map(l=>l.id)};
  }

  function backToFeed() {
    const source=returnViews.get(history.state?.folioEntry);
    const back=!source&&FolioFit.back();
    if(back)return `<a href="${esc(back.href)}" data-origin-back>${icon('back',17)} ${esc(back.label)}</a>`;
    return `<a href="${esc(source?.href||'#discover')}" data-c="return">${icon('back',17)} ${source?'返回发现':'发现'}</a>`;
  }
  function otherLooks(l) {
    const source=returnViews.get(history.state?.folioEntry);
    const options=(source?.ids||[]).filter(id=>findLook(id));
    const index=options.indexOf(l.id);
    if(index<0 || options.length<2) return '';
    return `<span class="cm-other">
      <button data-c="prev" data-id="${options[(index+options.length-1)%options.length]}" aria-label="上一套">${icon('left',18)}</button>
      ${index+1} / ${options.length}
      <button data-c="next" data-id="${options[(index+1)%options.length]}" aria-label="下一套">${icon('right',18)}</button>
    </span>`;
  }
  function detail(l) {
    const related=S.looks.filter(x=>x!==l).sort((a,b)=>Number(b.items.some(i=>l.items.includes(i)))-Number(a.items.some(i=>l.items.includes(i)))).slice(0,4);
    return `<nav class="cm-back">${backToFeed()} / <a href="${person(l.author)}">${esc(l.author)}的穿搭</a>${otherLooks(l)}</nav>
      <div class="cm-detail">
        ${artwork(l)}${info(l)}
      </div>
      ${comments(l)}
      <section class="cm-more"><div class="between"><h2>更多穿搭</h2><a href="#discover" class="textlink">发现更多 ${icon('arrow',18)}</a></div>
        <p>从另一套搭配中，找找下次出门的灵感。</p>${grid(related)}</section>`;
  }

  function profile(tab='') {
    const own=S.looks.filter(l=>l.author==='我');
    const sections={
      '':['我的发布',window.FolioDemo?'穿搭仅在当前页面可见，刷新后清空。':'已发布的穿搭会在本次预览的发现页中展示。',own],
      saved:['收藏','收藏搭配，随时回到原作试穿。',S.saved.map(id=>findLook(id)).filter(Boolean)],
      wardrobe:['私人衣橱','只对自己可见。试穿自有衣物时，不计入购物金额。',S.wardrobe],
      drafts:['草稿','只有自己能看到，打开草稿可以继续调整。',S.drafts],
      following:['关注','查看你关注的作者和他们的穿搭。',S.following]
    };
    if (!Object.hasOwn(sections,tab)) tab='';
    const [title,desc,list]=sections[tab];
    const contact=`<div class="cm-profile">
        <div>${initials('我')}<div><span class="eyebrow">个人空间</span><h1>我的穿搭</h1></div></div>
        <nav><a href="#shop/wished">${icon('heart')} 想买清单</a><a href="#orders">${icon('box')} 我的订单</a><a href="#merchant">${icon('store')} 商家工作台</a>${window.FolioDemo?'':`<a href="#ai">${icon('filter')} AI 服务配置</a>`}
        <a href="#studio" class="btn">${icon('plus',18)} 新建穿搭</a></nav>
      </div>
      <nav class="cm-tabs">${Object.entries(sections).map(([k,[label,,items]])=>`<a href="#me${k?'/'+k:''}" ${k===tab?'aria-current="page"':''}>${label} <small>${items.length}</small></a>`).join('')}</nav>
      <div class="cm-legend"><p>${desc}</p>${tab==='wardrobe'?'<a class="textlink" href="#studio/photo">去试衣间添加衣服</a>':''}</div>`;
    if (!list.length) {
      const guidance={
        '':window.FolioDemo?'在试衣间搭好一套衣服，写下心得，体验发布穿搭。':'在试衣间搭好第一套衣服，写下搭配心得，再分享给大家。',
        saved:'在作品详情点「收藏」，喜欢的搭配就能在这里找到了。',
        wardrobe:'把常穿的衣服加入衣橱，下次试穿时就能直接搭配。',
        drafts:'搭配还没完成时，可以先在试衣间存为草稿。',
        following:'在穿搭详情关注喜欢的作者，随时看看他们的新搭配。'
      };
      return contact+empty('暂无'+title.replace('我的',''),guidance[tab],tab==='saved'||tab==='following'?browse:start);
    }
    if (tab==='wardrobe' || tab==='drafts') {
      const draft=tab==='drafts';
      return contact+`<div class="cm-grid">${list.map(i=>`<article class="cm-card">
          <a href="#studio/${draft?'draft':'own'}/${i.id}">${field(draft?'搭配草稿':i.name+' · 自有衣物图',i.tone||0,i.img,draft?undefined:i.id)}
          <h3>${esc(draft?i.title:i.name)}</h3></a>
          <div class="cm-credit"><span>${draft?'继续编辑':'自有 · '+esc(i.cat)}</span>
          <button data-c="discard" data-id="${i.id}" aria-label="删除${esc(draft?i.title:i.name)}">${icon('trash',17)}</button></div>
        </article>`).join('')}</div>`;
    }
    if (tab==='following') return contact+list.map(name=>`<div class="cm-person cm-line"><a href="${person(name)}">${initials(name)} ${esc(name)} ${icon('arrow',16)}</a>${follow(name)}</div>`).join('');
    return contact+grid(list);
  }

  function author(name) {
    const looks=S.looks.filter(l=>l.author===name);
    return `<nav class="cm-back">${backToFeed()} / 作者主页</nav>
      <div class="cm-profile"><div>${initials(name)}<div><span class="eyebrow">穿搭作者</span><h1>${esc(name)}</h1></div></div>${follow(name)}</div>
      <div class="cm-legend"><h2>${window.FolioDemo?'穿搭作品':'公开穿搭'}</h2><p>${looks.length} 套作品</p></div>${looks.length?grid(looks):empty('暂无作品','去发现页看看其他人的穿搭。',browse)}`;
  }

  function openDialog(root,label,body) {
    const dialog=root.querySelector('dialog');
    dialog.innerHTML=`<div class="between"><h2>${esc(label)}</h2><button class="iconbtn" aria-label="关闭" data-c="close">${icon('close')}</button></div>${body}`;
    dialog.setAttribute('aria-label',label);
    dialog.showModal();
    dialog.scrollTop=0;
    return dialog;
  }

  function purchase(root,l) {
    const list=available(l);
    if(!list.length) return toast('暂时没有可购买的同款');
    const dlg=openDialog(root,'选购同款',`<p role="status">可购 ${list.length} 件，按需勾选并确认尺码。${l.own.length?'自有衣物不计价。':''}${l.items.length>list.length?'已排除暂不可购的单品。':''}</p>
      <form>${list.map(p=>`<div class="cm-select-item">
        <label><input type="checkbox" name="item" value="${p.id}" ${FolioFit.selected(p)?'checked':''}>
          ${field(p.name+' · 正面图',p.tone,p.img,p.id)}
          <span>${esc(p.name)}<small>${esc(p.color)} · ${esc(p.shop)}</small></span></label>
        <select aria-label="${esc(p.name)}尺码" name="size${p.id}" required>${p.sizes.length>1?'<option value="">选尺码</option>':''}${p.sizes.map(x=>`<option value="${esc(x)}"${FolioFit.size(p)===x?' selected':''}>${esc(x)}${p.cat==='鞋履'?' 码':''}</option>`).join('')}</select>
        <span>${money(p.price)}</span>
      </div>`).join('')}<button class="btn wine cm-add">加入购物袋 · ${sum(list)}</button></form>`);
    const form=dlg.querySelector('form'), btn=form.querySelector('button');
    const selected=()=>list.filter(p=>form.querySelector('input[value="'+p.id+'"]').checked);
    const refresh=()=>{
      const active=selected();
      list.forEach(p=>{form.elements['size'+p.id].disabled=!active.includes(p);});
      btn.disabled=!active.length;
      btn.textContent=active.length?'加入购物袋 · '+sum(active):'请选择单品';
    };
    refresh();
    form.onchange=e=>{
      const t=e.target;
      if(t.type==='checkbox')FolioFit.include(findProduct(Number(t.value)),t.checked);
      else FolioFit.setSize(list.find(p=>'size'+p.id===t.name),t.value);
      refresh();
    };
    form.onsubmit=e=>{
      e.preventDefault();
      const items=selected().map(p=>[p,form.elements['size'+p.id].value]);
      if(items.some(([p,size])=>!FolioFit.available(p)||!p.sizes.includes(size)||S.bag.filter(x=>x.id===p.id).reduce((n,x)=>n+x.qty,0)>=p.stock)) {
        let msg=dlg.querySelector('p');
        msg.textContent='部分单品已无库存或超过可购数量，请取消勾选后重试。';
        msg.style.color='var(--wine)';
        return;
      }
      if(!items.length)return;
      for(const [p,size] of items) if(!addBag(p.id,size)) return;
      dlg.close();
      go('bag');
    };
  }

  function confirmAction(root,title,message,ok) {
    const dlg=openDialog(root,title,`<p>${message}</p><div class="row"><button class="btn line" data-c="close">取消</button><button class="btn wine">确定</button></div>`);
    dlg.querySelector('.wine').onclick=()=>{dlg.close();ok();};
  }

  function toggle(list,value) {
    const i=list.indexOf(value);
    if (i<0) list.unshift(value);
    else list.splice(i,1);
  }

  document.addEventListener('keydown',e=>{
    if(e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
    if(e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if(e.target.closest('input,textarea,select,dialog,#cm-spot') || document.querySelector('dialog[open]')) return;
    const button=document.querySelector('.cm-other [data-c="'+(e.key==='ArrowLeft'?'prev':'next')+'"]');
    if(button){e.preventDefault();button.click();}
  });

  window.communityPage=(page,sub='')=>{
    const main=document.getElementById('main');
    const entry=history.state?.folioEntry;
    if (page==='discover') Object.assign(filters,feedViews.get(entry) || {q:sub,following:false,style:''});
    if (opening && opening.hash===location.hash && entry) returnViews.set(entry,opening.context);
    opening=null;

    function render() {
      const oldNote=main.querySelector('[data-form="note"]');
      const feedResult=page==='discover'?feed():null;
      const l=page==='look'?findLook(Number(sub)):null;
      let html;
      if(page==='discover') html=feedResult.html;
      else if(page==='me') html=profile(sub);
      else if(page==='author') html=author(sub);
      else html=l?detail(l):empty('这篇作品已撤回','原链接无法继续查看，去发现页看看其他作品。',browse);
      main.innerHTML=`<div class="wrap cm">${html}<dialog class="cm-dialog"></dialog></div>`;
      const root=main.querySelector('.cm');
      const search=root.querySelector('[data-form="search"]');
      const note=root.querySelector('[data-form="note"]');
      if(l) attachPins(root,l);
      if(search) {
        if(entry) feedViews.set(entry,{...filters});
        arrangeFeed(root);
        const apply=()=>{
          filters.q=search.elements.q.value.trim();
          render();
        };
        search.onsubmit=e=>{e.preventDefault();apply();};
        search.elements.q.oninput=()=>{
          if (!search.elements.q.value && filters.q) {
            apply();
            main.querySelector('.cm-search input').focus({preventScroll:true});
          }
        };
      }
      if(note) {
        if (oldNote?.dataset.look===String(l.id)) note.elements.text.value=oldNote.elements.text.value;
        note.onsubmit=e=>{
          e.preventDefault();
          const text=note.elements.text.value.trim();
          if(!text) return toast('请写下评论内容');
          discussion.set(l.id,[{author:'我',text},...messages(l)]);
          note.reset();render();toast(window.FolioDemo?'已模拟评论，仅本页可见':'评论已发布');
        };
      }
      if(root.querySelector('.cm-other')) {
        const picture=root.querySelector('.cm-hero');
        let gesture;
        picture.addEventListener('touchstart',e=>{
          gesture=e.touches.length===1&&!e.target.closest('.cm-point,#cm-spot')?e.touches[0]:null;
        },{passive:true});
        picture.addEventListener('touchend',e=>{
          if (!gesture || e.touches.length) return;
          const dx=e.changedTouches[0].clientX-gesture.clientX;
          const dy=e.changedTouches[0].clientY-gesture.clientY;
          gesture=null;
          if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.8) {
            e.preventDefault();
            root.querySelector(dx>0?'[data-c="prev"]':'[data-c="next"]').click();
          }
        },{passive:false});
      }
      root.onclick=e=>{
        const link=e.target.closest('a[href^="#"]');
        const plain=!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey;
        if(feedResult && link && plain && entry) {
          opening={hash:link.hash,context:{href:location.hash,ids:feedResult.ids}};
        }
        const trigger=e.target.closest('[data-c]');
        if(!trigger) return;
        const {c,id,author:name}=trigger.dataset;
        const num=Number(id);
        switch (c) {
          case 'close':root.querySelector('dialog').close();break;
          case 'follow':toggle(S.following,name);render();break;
          case 'like':
            toggle(S.liked,num);
            if(!feedResult){render();break;}
            trigger.setAttribute('aria-pressed',String(S.liked.includes(num)));
            trigger.classList.toggle('cm-just-liked',S.liked.includes(num));
            trigger.querySelector('span').textContent=(findLook(num).likes||0)+Number(S.liked.includes(num));
            break;
          case 'save':toggle(S.saved,num);render();toast(S.saved.includes(num)?'已加入我的收藏':'已取消收藏');break;
          case 'friends':case 'recommend':
            Object.assign(filters,{following:c==='friends',q:'',style:''});render();break;
          case 'clear':filters.q=filters.style='';render();break;
          case 'styles':{
            const expand=trigger.getAttribute('aria-expanded')!=='true';
            trigger.setAttribute('aria-expanded',String(expand));
            trigger.setAttribute('aria-label',expand?'收起全部风格':'展开全部风格');
            if(!expand)revealStyle(root);
            break;
          }
          case 'style':
            filters.style=trigger.dataset.value;
            filters.q=search.elements.q.value.trim();
            render();break;
          case 'return':
            if (plain && returnViews.has(entry)){e.preventDefault();history.back();}
            break;
          case 'prev':case 'next':
            // Advance within the filtered stream without stacking detail pages.
            opening={hash:'#look/'+num,context:returnViews.get(entry)};
            location.replace(opening.hash);
            break;
          case 'comment':note.scrollIntoView({block:'center'});note.elements.text.focus({preventScroll:true});break;
          case 'expand':openDialog(root,l.title,field('穿搭作品大图',l.tone,l.img));break;
          case 'match':openDialog(root,'同款穿搭',`<p>看看大家怎么搭配${esc(findProduct(num).name)}。</p>${grid(S.looks.filter(item=>item!==l&&item.items.includes(num)))}
              <a class="btn line" href="#product/${num}">查看单品 ${icon('arrow',18)}</a>`);break;
          case 'buy':purchase(root,l);break;
          case 'discard':{
            const draft=sub==='drafts', list=draft?S.drafts:S.wardrobe;
            confirmAction(root, draft?'删除草稿？':'从衣橱移除？',draft?'删除后无法恢复。':'已保存的草稿或发布的作品中可能仍保留这件衣物。',()=>{
              const i=list.findIndex(x=>x.id===num);
              if(i>=0) list.splice(i,1);
              render();toast('已删除');
            });
            break;
          }
          case 'remove':confirmAction(root,'撤回这篇作品？','撤回后，作品会从发现和个人主页中移除，旧链接将失效。',()=>{
            S.looks=S.looks.filter(x=>x.id!==num);
            S.saved=S.saved.filter(x=>x!==num);
            go('me');toast('已撤回作品');
          });break;
        }
      };
    }
    render();
  };
})();
