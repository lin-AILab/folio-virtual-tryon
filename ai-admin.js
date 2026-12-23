'use strict';
(()=>{
 const jobs=[['model','生成本人模特','camera'],['outfit','换装','hanger'],['background','背景生成','image']];
 const formats=[['openai-json','OpenAI 兼容 · JSON'],['openai-form','OpenAI 兼容 · 表单'],['gemini','Gemini 原生']];
 const formatsText={
  dashscope:'使用百炼北京地域的 DashScope 地址，支持千问图像与万相 2.7。',
  'openai-json':'支持图片编辑和文生图，编辑时以 JSON 提交多张参考图。',
  'openai-form':'适合使用 multipart/form-data 上传参考图的兼容服务。',
  gemini:'使用 generateContent。请填写支持图片输出的模型。'
 };
 const sizes=[['auto','服务默认'],['1024x1536','竖幅 1024 × 1536'],['1152x2048','竖幅 1152 × 2048'],['1024x1024','方形 1024 × 1024'],['1536x1024','横幅 1536 × 1024']];
 const quality=[['auto','服务默认'],['medium','标准'],['high','高精度']];
 const options=(arr,val)=>arr.map(([id,name])=>`<option value="${esc(id)}" ${id===val?'selected':''}>${esc(name)}</option>`).join('');
 const amount=n=>'¥'+(+n.toFixed(4)).toLocaleString('zh-CN',{maximumFractionDigits:4});
 window.aiPage=async()=>{
  const root=document.getElementById('main');
  const ctl=new AbortController(),signal=ctl.signal;
  let data,selected='',pending=false,dirty=false,assignDirty=false,copy='',tests=new Map();
  const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
  const get=id=>data.profiles.find(p=>p.id===id);
  const page=`<section class="aa">
    <div class="aa-head"><div>
      <a href="#me">我的</a> <span>／</span> 本机管理
      <h1>AI 服务配置</h1>
     </div><a class="btn line small" href="#studio">返回试衣间 ${icon('arrow',17)}</a>
    </div>
    <div class="aa-content" aria-live="polite">正在读取本机配置…</div>
   </section>`;
  root.innerHTML=page;
  const content=$('.aa-content');
  const clearSecrets=()=>all('.aa input[type=password]').forEach(field=>field.value='');
  window.addEventListener('pagehide',clearSecrets,{signal});
  window.aiLeave=()=>{ctl.abort();clearSecrets();window.aiLeave=null};
  const fail=msg=>{if(!signal.aborted)content.innerHTML=`<section class="aa-card aa-off"><b>${icon('lock',19)} ${AIService.online?'配置暂时无法读取':'请从本机服务打开后台'}</b>
   <p>${esc(msg)}</p>
   ${AIService.online?'<button class="btn small" data-retry>重新读取</button>':'<p>启动后，可在「我的 → AI 服务配置」里添加接口。直接打开 HTML 仍可使用即时试穿。</p>'}
  </section>`;if($('[data-retry]'))$('[data-retry]').onclick=()=>go('ai')};
  try{data=await AIService.config(null,signal)}catch(e){fail(e.message);return}
  if(signal.aborted)return;
  content.removeAttribute('aria-live');
  content.innerHTML=`<section class="aa-cn aa-card" aria-label="国内服务快速配置"></section>
    <div class="aa-matrix aa-card"></div>
    <div class="aa-work"><aside class="aa-library aa-card"></aside><section class="aa-edit aa-card"></section></div>
    <p class="aa-foot">${icon('lock',14)} ${esc(data.notice)} 配置页不会回显已保存的密钥。只向你信任的服务提交资料。</p>`;
  const matrix=$('.aa-matrix'),library=$('.aa-library'),editor=$('.aa-edit');
  const china=$('.aa-cn');
  const addressPattern=/^https:\/\/([a-z0-9-]+)\.cn-beijing\.maas\.aliyuncs\.com\/api\/v1$/i;
  const chinaNote='测试只查模型列表，不传照片，不产生出图费用。';
  let chinaDirty=false;
  function chinaMessage(txt,level=''){
   const note=china.querySelector('[data-cn-message]');
   if(note){note.textContent=txt;note.dataset.level=level}
  }
  function chinaPanel(saved=false){
   if(chinaDirty)return;
   if(!data.china){
    china.innerHTML='<p>本机服务版本较早。关闭旧服务后，双击新版「打开AI服务配置.cmd」即可使用国内接口预设。</p>';
    return
   }
   const presets=data.china.profiles;
   const roots=new Set(presets.map(p=>get(p.id)?.baseUrl));
   const workspace=roots.size===1?(get(presets[0].id)?.baseUrl.match(addressPattern)?.[1]||''):'';
   const active=presets.every(p=>{
    const v=get(p.id);
    return v?.ready&&v.protocol==='dashscope'&&v.model===p.model&&data.tasks[p.task].primary===p.id
   });
   const needConfirm=()=>presets.some(p=>{
    const v=get(p.id),binding=data.tasks[p.task];
    return v?.hasKey||binding.backup||(binding.primary&&binding.primary!==p.id)
   });
   china.innerHTML=`
    ${active?`<div class="aa-cn-done">
     <div>${icon('check',18)}<strong>阿里云百炼 · 北京</strong><span>已启用三项国内服务${saved?(data.persistent?'，密钥已加密保存':'，关闭本机服务后失效'):''}</span></div>
     <button class="aa-link" type="button" data-cn-toggle aria-controls="cn-setup" aria-expanded="false">更新密钥 ${icon('down',14)}</button>
    </div>`:''}
    <div id="cn-setup" class="aa-cn-layout" ${active?'hidden':''}>
      <div class="aa-cn-summary">
       <div class="aa-cn-label">国内接口预设<span>华北 2 · 北京</span></div>
       <h2>阿里云百炼</h2>
       <dl>${presets.map(p=>{
        const [,title,ico]=jobs.find(j=>j[0]===p.task);
        return `<div><dt>${icon(ico,16)} ${title}</dt><dd>${esc(p.model)}</dd></div>`
       }).join('')}</dl>
      </div>
      <form class="aa-cn-form" method="post" autocomplete="off" aria-label="百炼快速配置">
       <div class="aa-top"><h3>三项服务共用一个密钥</h3>
        <a class="aa-link" href="https://help.aliyun.com/zh/model-studio/get-api-key" target="_blank" rel="noopener noreferrer">获取密钥 ${icon('arrow',15)}</a>
       </div>
       <div class="aa-cn-fields">
        <label>百炼 API 密钥<input name="chinaKey" type="password" placeholder="填写北京地域的 API Key" maxlength="4096" required autocomplete="new-password" spellcheck="false" autocapitalize="off"></label>
        <label>业务空间 ID <span>（选填）</span><input name="workspaceId" value="${esc(workspace)}" placeholder="留空使用北京公共地址" spellcheck="false" autocapitalize="off" autocomplete="off"></label>
       </div>
       <p class="aa-cn-base"><span>接口地址</span> <b data-cn-url></b></p>
       <div class="aa-cn-actions">
        <p data-cn-message role="status">${chinaNote}</p>
        <div class="aa-row"><button type="button" class="aa-outline" data-cn-test>测试连接</button>
         <button class="aa-dark" type="submit" data-cn-save>保存并启用</button></div>
       </div>
      </form>
    </div>`;
   const f=china.querySelector('form'),key=f.elements.chinaKey,space=f.elements.workspaceId;
   const toggle=china.querySelector('[data-cn-toggle]'),setup=$('#cn-setup');
   if(toggle)toggle.onclick=()=>{
    if(!setup.hidden&&chinaDirty){
     if(!confirm('收起后将放弃未保存的国内服务设置，确定继续？'))return;
     key.value='';chinaDirty=false;chinaPanel();$('[data-cn-toggle]')?.focus();return
    }
    setup.hidden=!setup.hidden;
    toggle.setAttribute('aria-expanded',String(!setup.hidden));
    toggle.innerHTML=setup.hidden?'更新密钥 '+icon('down',14):'收起 '+icon('up',14);
    if(!setup.hidden)key.focus()
   };
   const hint=()=>{
    const id=space.value.trim().toLowerCase();
    const valid=!id||(/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/.test(id)&&!id.startsWith('sk-'));
    const warning='请填写业务空间 ID，不含域名或路径。';
    space.setCustomValidity(valid?'':warning);
    $('[data-cn-url]').textContent=!valid?warning:id?'https://'+id+'.cn-beijing.maas.aliyuncs.com/api/v1':data.china.baseUrl;
    key.setCustomValidity(key.value&&!key.value.trim()?'请填写北京地域的百炼密钥。':'')
   };
   hint();
   space.onpaste=e=>{
    if(/^sk-/i.test(e.clipboardData?.getData('text')?.trim())){
     e.preventDefault();chinaMessage('请将密钥填入「百炼 API 密钥」，业务空间 ID 可以留空。','error');key.focus()
    }
   };
   f.oninput=()=>{
    chinaDirty=!!key.value||space.value!==workspace;
    hint();chinaMessage(chinaNote)
   };
   async function apply(test){
    hint();if(pending||!f.reportValidity())return;
    if(!test&&(dirty||assignDirty)){
     chinaMessage('下方的服务或任务分配尚未保存，请先保存或撤销修改。','error');return
    }
    if(!test&&needConfirm()&&!confirm('将替换三项国内预设及密钥，重设任务分配并清空备用项。其他已保存的服务会保留。确定继续？'))return;
    const body={action:test?'china-test':'china-save',apiKey:key.value.trim(),workspaceId:space.value.trim().toLowerCase()};
    chinaMessage(test?'正在检查三项服务…':'正在保存国内服务…');
    await action(body,test?'[data-cn-test]':'[data-cn-save]',res=>{
     if(test){chinaMessage(res.message,res.level);return}
     key.value='';chinaDirty=false;
     presets.forEach(p=>tests.delete(p.id));
     bindings();edit(presets[0].id);chinaPanel(true);
     toast('已启用三项国内服务')
    });
    body.apiKey=''
   }
   f.onsubmit=e=>{e.preventDefault();apply(false)};
   $('[data-cn-test]').onclick=()=>apply(true)
  }
  function bindings(){
   const opts=data.profiles.map(p=>[p.id,p.name+(p.ready?'':'（待补密钥）')]);
   matrix.classList.toggle('aa-no-service',opts.length===0);
   matrix.innerHTML=`<div class="aa-top"><div><h2>任务分配</h2><p>可共用服务，也可单独指定。备用服务只在手动切换后启用。</p></div>
    <button class="aa-dark" data-assign disabled>保存分配</button></div>
    <div class="aa-jobs">${jobs.map(([k,name,ico])=>{
      const {primary,backup}=data.tasks[k];
      return `<section class="aa-job" data-job="${k}">
        <h3>${icon(ico,19)} ${name}</h3>
        <label>主服务<select aria-label="${name}主服务" data-primary>${options([['','未启用'],...opts],primary)}</select></label>
        <div class="aa-bound"></div>
        <div class="aa-spare"><label>备　用<select aria-label="${name}备用服务" data-backup>${options([['','不设置'],...opts],backup)}</select></label>
          <button data-swap title="交换主服务和备用服务" aria-label="切换${name}主备服务">⇄ 切换</button></div>
       </section>`
    }).join('')}</div>
    <p class="aa-route-msg" role="status"></p>`;
   matrix.querySelectorAll('select').forEach(select=>select.onchange=()=>updateRoutes(select));
   matrix.querySelectorAll('[data-swap]').forEach(btn=>btn.onclick=()=>{
    const card=btn.closest('[data-job]'),a=card.querySelector('[data-primary]'),b=card.querySelector('[data-backup]');
    if(!b.value)return;
    [a.value,b.value]=[b.value,a.value];updateRoutes(a)
   });
   updateRoutes()
  }
  function updateRoutes(changed){
   const tasks={};assignDirty=false;
   for(const job of all('[data-job]')){
    const k=job.dataset.job,a=job.querySelector('[data-primary]'),b=job.querySelector('[data-backup]'),p=get(a.value);
    if(!p||a.value===b.value)b.value='';
    a.disabled=!data.profiles.length;b.disabled=!p||data.profiles.length<2;
    Array.from(b.options).forEach(o=>o.disabled=!!p&&o.value===p.id);
    job.querySelector('[data-swap]').disabled=!b.value;
    const meta=job.querySelector('.aa-bound');
    meta.textContent=p?p.model+(p.price==null?'':' · '+amount(p.price)+'/张'):(data.profiles.length?'选择主服务后保存':'先在下方添加服务');
    meta.title=meta.textContent;
    tasks[k]={primary:a.value,backup:b.value};
    if(data.tasks[k].primary!==a.value||data.tasks[k].backup!==b.value)assignDirty=true;
   }
   $('[data-assign]').disabled=!assignDirty;
   if(changed)$('.aa-route-msg').textContent=assignDirty?'分配尚未生效，请点击「保存分配」。':'';
   return tasks
  }
  function list(){
   const n=data.profiles.length;
   library.innerHTML=`<div class="aa-top"><h2>我的服务 <em>${n}</em></h2><button class="aa-link" data-new>${icon('plus',15)} 新增服务</button></div>
     <div class="aa-cards">${data.profiles.map(p=>{
      const used=jobs.filter(([k])=>data.tasks[k].primary===p.id).map(x=>x[1]);
      const level=tests.get(p.id)?.level||'';
      return `<button class="aa-item" data-service="${p.id}" aria-pressed="${selected===p.id}">
       <b>${esc(p.name)}<i class="aa-dot ${level}" title="${level?'本次连接测试结果':'未测试'}"></i></b>
       <span>${esc(p.model)}</span>
       <small>${used.join(' · ')||'未分配为主服务'}</small>
      </button>`
     }).join('')||`<div class="aa-empty">${icon('grid',28)}<b>添加第一个服务</b><p>填写接口地址、密钥和模型名称，测试连接后即可保存。</p></div>`}</div>
     <div class="aa-ledger"><h3>累计用量</h3>
       <strong>${data.profiles.reduce((n,p)=>n+p.usage.count,0)} <small>张</small></strong>
       <p>已填单价的部分约 ${amount(data.profiles.reduce((n,p)=>n+p.usage.subtotal,0))}，另有 ${data.profiles.reduce((n,p)=>n+p.usage.unpriced,0)} 张未计价。</p>
       <small>统计当前服务成功返回的图片，实际费用以服务商账单为准。</small>
     </div>`
  }
  const leaveOK=()=>!dirty||confirm('当前服务的修改尚未保存，确定放弃？');
  function edit(id='',copyFrom=''){
   selected=id;copy=copyFrom;dirty=false;list();
   const p=get(id),v=p||get(copy)||{},retained=v.hasKey;
   const protocols=data.china?[['dashscope','阿里云百炼 · 北京'],...formats]:formats;
   editor.innerHTML=`<div class="aa-top"><h2>${p?'编辑服务':copy?'复制为新服务':'新增服务'}</h2>
   ${p?'<div class="aa-row"><button data-copy class="aa-link">复制配置</button><button data-delete class="aa-danger">删除</button></div>':''}</div>
   <form class="aa-form" method="post" autocomplete="off">
    <label>服务名称<input name="name" maxlength="50" required placeholder="如　人像精修" value="${esc(p?.name||(copy?v.name+' · 副本':''))}"></label>
    <label>接口格式<select name="protocol">${options(protocols,v.protocol||protocols[0][0])}</select></label>
    <label class="aa-wide">API 接口地址<input name="baseUrl" type="url" inputmode="url" maxlength="512" required spellcheck="false" value="${esc(v.baseUrl||data.china?.baseUrl)}"><small data-explain></small></label>
    <label>API 密钥<input type="password" name="apiKey" autocomplete="new-password" spellcheck="false" maxlength="4096" placeholder="${retained?(copy?'同地址留空沿用原密钥':'已设置，留空保留'):'输入密钥，本机免鉴权可留空'}"></label>
    <label>模型名称<input name="model" required maxlength="160" autocapitalize="off" spellcheck="false" value="${esc(v.model)}" placeholder="服务商提供的模型 ID"></label>
    <div class="aa-spec">
     <label>图片尺寸<select name="size">${options(sizes,v.size||'auto')}</select></label>
     <label>生成画质<select name="quality">${options(quality,v.quality||'auto')}</select></label>
     <label>预估单价（元 / 张）<input type="number" name="price" min="0" max="100000" step="0.0001" inputmode="decimal" placeholder="选填" value="${v.price??''}"></label>
    </div>
    ${retained?' <label class="aa-tick aa-wide" data-clear-line hidden><input type="checkbox" name="clearKey">本机服务免鉴权，移除密钥</label>':''}
    ${!p?`<label class="aa-tick aa-wide"><input type="checkbox" name="setDefault" ${!data.profiles.length?'checked':''}>将此服务用于全部三项任务${data.profiles.length?'，替换原有分配':''}</label>`:''}
    <div class="aa-check aa-wide"><button type="button" class="aa-outline" data-check>测试连接</button>
     <button class="aa-dark" type="submit" data-save>保存服务</button>
    </div>
    <div class="aa-feedback aa-wide" role="status"></div>
   </form>`;
   const f=$('.aa-form'),el=f.elements;
   const hint=()=>{
    const gem=el.protocol.value==='gemini',cn=el.protocol.value==='dashscope';
    el.quality.disabled=gem||cn;if(gem||cn)el.quality.value='auto';
    el.baseUrl.placeholder=cn?data.china.baseUrl:gem?'https://generativelanguage.googleapis.com/v1beta':'https://api.openai.com/v1';
    $('[data-explain]').textContent=formatsText[el.protocol.value]+(gem||cn?' 画质由模型决定。':' 支持 HTTPS 或本机地址。');
    if(!retained)el.apiKey.placeholder=cn?'填写北京地域的 API Key':'输入密钥，本机免鉴权可留空';
    if(retained){
     const local=/^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?=[:/]|$)/i.test(el.baseUrl.value);
     $('[data-clear-line]').hidden=!local;
     if(el.baseUrl.value.trim()!==v.baseUrl||el.protocol.value!==v.protocol){
      $('[data-explain]').textContent='地址或格式变更后，请重新输入密钥。原密钥不会转发。';
      el.apiKey.placeholder='请重新输入密钥';
     }else el.apiKey.placeholder=copy?'同地址留空沿用原密钥':'已设置，留空保留';
     if(!local)el.clearKey.checked=false;
     el.apiKey.disabled=el.clearKey.checked;
     if(el.clearKey.checked)el.apiKey.value=''
    }
   };
   hint();
   const last=tests.get(id);
   message(last?.message||'测试只查询模型列表，不发照片，不生成图片。',last?.level);
   f.oninput=e=>{
    if(!p&&!copy&&e.target===el.protocol){
     if(el.baseUrl.value===data.china?.baseUrl)el.baseUrl.value='';
     if(!el.baseUrl.value&&el.protocol.value==='dashscope')el.baseUrl.value=data.china.baseUrl
    }
    dirty=true;message('请测试当前设置，再保存服务。');hint()
   };
   f.onsubmit=e=>{e.preventDefault();submit(false)}
  }
  function message(txt,level=''){
   const el=$('.aa-feedback');el.textContent=txt;el.dataset.level=level||''
  }
  const warn=txt=>{const box=$('.aa-route-msg');box.textContent=txt};
  async function action(body,source,done){
   if(pending)return;
   pending=true;
   const btn=$(source),caption=btn?.textContent;
   const testing=body.action==='test'||body.action==='china-test';
   if(btn)btn.textContent=testing?'正在测试…':'正在保存…';
   const locked=all('.aa-content :is(button,input,select):enabled');
   locked.forEach(el=>el.disabled=true);
   try{
    const res=await AIService.config({...body,revision:data.revision},signal);
    if(signal.aborted)return;
    if(!testing){
     data=res;
     if(body.action!=='china-save')chinaPanel()
    }
    done(res)
   }catch(e){
    if(!signal.aborted){
     if(body.action.startsWith('china-'))chinaMessage(e.message,'error');
     else if(body.action==='assign')warn(e.message);else message(e.message,'error')
    }
   }finally{
    pending=false;
    if(btn)btn.textContent=caption;
    for(const el of locked)el.disabled=false;
    if(!signal.aborted)updateRoutes()
   }
  }
  async function submit(test){
   const form=$('.aa-form');if(!form.reportValidity())return;
   if(!test&&assignDirty){message('请先保存上方的任务分配，再保存本次服务修改。','error');return}
   const el=form.elements;
   const profile={id:selected,copyFrom:copy,clearKey:!!el.clearKey?.checked};
   for(const name of ['name','baseUrl','apiKey','model','protocol','quality','size'])profile[name]=el[name].value.trim();
   profile.price=el.price.value===''?null:el.price.valueAsNumber;
   if(test){
    await action({action:'test',profile},'[data-check]',res=>{
     message(res.message,res.level);
     if(selected&&!dirty){tests.set(selected,res);list()}
    })
   }else{
    const setDefault=!!el.setDefault?.checked;
    if(setDefault&&data.profiles.length&&!confirm('将此服务设为三项任务的主服务并清空原有备用项，确定继续？'))return;
    if(selected&&dirty&&jobs.some(([k])=>Object.values(data.tasks[k]).includes(selected))&&!confirm('此服务已分配给任务，修改会立即生效。确定保存吗？'))return;
    await action({action:'save',profile,setDefault},'[data-save]',res=>{
     tests.delete(res.savedId);bindings();edit(res.savedId);
     message(res.persistent?'服务已加密保存。':'服务已保存至当前进程，关闭服务后清除。','success');
     toast(setDefault?'已保存并分配至全部任务':'已保存服务')
    })
   }
   profile.apiKey=''
  }
  content.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||pending)return;
   const d=b.dataset;
   if('check'in d)return submit(true);
   if('retry'in d)return go('ai');
   if('assign'in d){
    const tasks=updateRoutes();
    return action({action:'assign',tasks},'[data-assign]',()=>{bindings();list();warn('分配已生效，下一次生成将使用新设置。');toast('已更新任务分配')})
   }
   if('delete'in d){
    if(assignDirty){message('请先保存任务分配。','error');return}
    const used=jobs.filter(([k])=>Object.values(data.tasks[k]).includes(selected)).map(j=>j[1]);
    const note=used.length?'涉及「'+used.join('、')+'」，对应的分配也会清除。':'';
    if(!confirm('删除「'+get(selected).name+'」及本机密钥和用量记录？'+note))return;
    return action({action:'delete',id:selected},'[data-delete]',()=>{bindings();edit(data.profiles[0]?.id);toast('服务已删除')})
   }
   if(('service'in d||'new'in d||'copy'in d)&&leaveOK()){
    edit(d.service||'','copy'in d?selected:'');
    if(innerWidth<840)editor.scrollIntoView({block:'start'});if(!d.service)$('[name=name]').focus({preventScroll:innerWidth<840})
   }
  },{signal});
  chinaPanel();bindings();edit(data.profiles[0]?.id)
 }
})();
