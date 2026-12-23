'use strict';
// A proportion study on the current dressed figure. Measurements stay in this
// closure for this page only. No measurements are included in exported images.
const BodyFit=(()=>{
 const profiles=[null,null];
 const reference=[[168,38,84,64,90,78],[182,46,96,78,96,84]];
 const fields=[
   ['身高',135,220,'赤脚站直，量头顶到地面的距离。'],
   ['肩宽',28,62,'从一侧肩峰沿背部量到另一侧肩峰。'],
   ['胸围',60,165,'让软尺水平绕过胸部最丰满处，保持自然呼吸。'],
   ['腰围',45,155,'在腰部自然收窄的位置水平绕量一周。'],
   ['臀围',60,170,'双脚并拢，水平绕量臀部最丰满处。'],
   ['内腿长',48,115,'赤脚站直，从裆底沿腿内侧量到地面。']
 ];
 const custom=gender=>!!profiles[+gender];
 const ruler='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(-45 12 12)"><rect x="1.5" y="7.5" width="21" height="9" rx="1.6"/><path d="M6 7.5v4m4-4v2m4-2v4m4-4v2"/></g></svg>';
 const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
 const lerp=(a,b,t)=>a+(b-a)*t;

 // Keep the face, eye calibration, and sole-contact points fixed. Because
 // framing is head-to-toe, widths and inseam are expressed relative to height.
 // Circumferences affect both width and depth, so damp their frontal component.
 function geometry(male,v){
   const ref=reference[+male];
   const change=(i,slope,limit)=>limit*Math.tanh((v[i]/ref[i]*ref[0]/v[0]-1)*slope/limit);
   const shoulder=change(1,.88,.26),chest=change(2,.73,.33),waist=change(3,.68,.42),hip=change(4,.78,.35);
   const crotch=male?532:526,delta=65*Math.tanh((ref[5]/ref[0]-v[5]/v[0])*13);
   // The y mapping is monotone even at the extreme slider stops.
   const lift=y=>delta*(y<crotch+delta?smooth((y-152)/(crotch+delta-152)):smooth((944-y)/(944-crotch-delta)));
   const y0=[70,male?177:189,255,male?394:368,male?482:469,crotch];
   const guides=y0.map(y=>{let d=y;for(let i=0;i<8;i++)d=y+lift(d);return d});
   // y, half-width at garment edge, displacement there, displacement
   // outside the sleeves. Keep bags, hands and cuffs near their own scale.
   const s=shoulder*(male?127:105),c=chest*(male?102:87),w=waist*(male?88:72),h=hip*(male?97:95);
   const sleeve=.55*s+.45*c,arm=.38*s+.62*h;
   const rows=[
     [142,92,0,0],
     [y0[1],male?124:106,s,s],
     [y0[2],male?104:89,c,sleeve],
     [y0[3],male?90:75,w,Math.max(.8*w,arm*.72+.28*sleeve)],
     [y0[4],male?98:95,h,Math.max(.85*h,arm)],
     [crotch+35,99,.89*h,.87*h],
     [699,84,.53*h+.08*w,.71*h],
     [850,72,.17*h,.23*h],
     [937,73,0,0]
   ];
   return {lift,rows,guides};
 }
 // Bilinear inverse sampling in premultiplied alpha, confined to the transparent
 // figure layer. The source is immutable, even during repeated slider changes.
 function render(out,original,gender,values){
   const ctx=out.getContext('2d'),ref=reference[+gender];
   if(!values||values.every((x,i)=>x===ref[i])){ctx.putImageData(original,0,0);return}
   const {lift,rows}=geometry(gender,values);
   const {width:W,height:H,data:src}=original,mid=W/2;
   const layer=ctx.createImageData(W,H),dst=layer.data;
   dst.set(src.subarray(0,142*W*4));dst.set(src.subarray(944*W*4),944*W*4);
   let row=1;
   for(let y=142;y<944;y++){
     const sy=y-lift(y),y1=Math.floor(sy),fy=sy-y1;
     while(row<rows.length-1&&sy>rows[row][0])row++;
     const a=rows[row-1],b=rows[row],u=smooth((sy-a[0])/(b[0]-a[0]));
     const inner=lerp(a[1],b[1],u),move=lerp(a[2],b[2],u);
     // Bound the lateral gradient to prevent folds at conflicting extremes.
     const outer=move+18*Math.tanh((lerp(a[3],b[3],u)-move)/18);
     const edge=inner+move,offset=W*y1;
     for(let x=0;x<W;x++){
       const dx=x-mid,ax=Math.abs(dx);
       const shift=ax<edge?move*ax/edge:lerp(move,outer,smooth((ax-edge)/51));
       const sx=dx<0?x+shift:x-shift,x1=Math.floor(sx);
       if(x1<0||x1>=W-1)continue;
       const p=(offset+x1)*4,q=p+W*4,i=(y*W+x)*4;
       if(!(src[p+3]|src[p+7]|src[q+3]|src[q+7]))continue;
       const fx=sx-x1,l=(1-fx)*(1-fy)*src[p+3],r=fx*(1-fy)*src[p+7],m=(1-fx)*fy*src[q+3],n=fx*fy*src[q+7],alpha=l+r+m+n;
       if(alpha<.5)continue;
       for(let k=0;k<3;k++)dst[i+k]=(src[p+k]*l+src[p+4+k]*r+src[q+k]*m+src[q+4+k]*n)/alpha;
       dst[i+3]=alpha;
     }
   }
   ctx.putImageData(layer,0,0);
 }
 const raw=c=>c.getContext('2d').getImageData(0,0,c.width,c.height);
 function apply(canvas,gender){
   canvas.dataset.shape=custom(gender)?'custom':'reference';
   if(custom(gender))render(canvas,raw(canvas),gender,profiles[+gender]);
 }

 const profile=gender=>(profiles[+gender]||reference[+gender]).slice();
 function check(input){
   for(const [i,[label,min,max]] of fields.entries()){
     const v=input[i];
     if(!Number.isFinite(v)||v<min||v>max)return [i,label+'应在 '+min+' 至 '+max+' 厘米之间。'];
     if(Math.abs(v*10-Math.round(v*10))>1e-5)return [i,label+'最多填写一位小数。']
   }
   if(input[5]<input[0]*.32||input[5]>input[0]*.60)return [5,'内腿长和身高的比例超出模拟范围，请核对裆底到地面的距离。'];
   return null
 }
 function saveProfile(gender,input){
   if(check(input))return false;
   profiles[+gender]=input.some((v,i)=>v!==reference[+gender][i])?input.slice():null;
   return true
 }
 function edit({base,gender,done}){
   const ref=reference[+gender],initial=profiles[+gender]||ref,source=raw(base);
   const dialog=document.createElement('dialog');
   dialog.className='bf';dialog.setAttribute('aria-labelledby','bf-title');
   dialog.innerHTML=`<form novalidate>
     <header><h2 id="bf-title">我的身形</h2><button type="button" data-bf="close" aria-label="取消身形调整">${icon('close',21)}</button></header>
     <div class="bf-layout">
       <figure>
         <div class="bf-portrait">
           <canvas width="440" height="1024" aria-label="当前搭配的身形预览" role="img"></canvas>
           <figcaption><i></i><div><span></span><strong></strong></div></figcaption>
         </div>
         <div class="bf-switch" role="group" aria-label="对照身形">
           <button type="button" data-bf="reference" aria-pressed="false">参考身形</button>
           <button type="button" data-bf="mine" aria-pressed="true">我的身形</button>
         </div>
       </figure>
       <div class="bf-controls">
         <div class="bf-subhead"><strong>${gender?'男模':'女模'}试穿比例</strong><span>单位 · 厘米</span></div>
         <p>按身高统一取景，调节数值可预览身材比例。实际松紧和尺码请参考商品信息。</p>
         <div class="bf-fields">${fields.map(([label,min,max],i)=>`
           <div class="bf-row">
             <label for="bf-value-${i}">${label}</label>
             <input type="range" aria-label="调整${label}" min="${min}" max="${max}" value="${initial[i]}" step=".5">
             <input type="number" id="bf-value-${i}" aria-label="${label}（厘米）" inputmode="decimal" min="${min}" max="${max}" step=".5" value="${initial[i]}" required aria-describedby="bf-guide">
           </div>`).join('')}
         </div>
         <div id="bf-guide" role="status"></div>
         <div class="bf-actions">
           <button type="button" data-bf="reset">${icon('rotate',15)} 恢复参考</button>
           <button class="vr-primary" type="submit" data-bf="apply">应用身形 ${icon('check',17)}</button>
         </div>
         <small>${icon('lock',13)} 只在本页保留，男女模数据分别记录，刷新后清除。</small>
       </div>
     </div>
   </form>`;
   document.body.append(dialog);
   const q=s=>dialog.querySelector(s),all=s=>Array.from(dialog.querySelectorAll(s));
   const sliders=all('[type=range]'),numbers=all('[type=number]'),rows=all('.bf-row');
   const applyButton=q('[data-bf=apply]'),preview=q('canvas'),guide=q('#bf-guide');
   let selected=0,showRef=false,values=initial.slice(),frame,closed=false;
   function paint(){
     const view=showRef?ref:values;
     render(preview,source,gender,view);
     const caption=q('figcaption');
     caption.style.top=(100*geometry(gender,view).guides[selected]/1024)+'%';
     caption.style.setProperty('--offset',[6.5,9,6.5,5.6,7.7,3][selected]+'cqh');
     caption.querySelector('span').textContent=fields[selected][0];
     caption.querySelector('strong').textContent=view[selected]+' 厘米';
   }
   function update(){
     const input=numbers.map(it=>it.valueAsNumber);
     const [invalid,error]=check(input)||[];
     numbers.forEach((it,i)=>{
       const [,min,max]=fields[i];
       it.setAttribute('aria-invalid',String(i===invalid));
       rows[i].classList.toggle('bf-focus',i===selected);
       if(it.validity.valid)sliders[i].value=it.value;
       const span=(+sliders[i].value-min)/(max-min);
       sliders[i].style.setProperty('--value',100*span+'%');
     });
     if(!error)values=input;
     guide.textContent=error||(showRef?'参考身形仅供对照，应用时会使用你填写的数据。':fields[selected][0]+' · '+fields[selected][3]);
     applyButton.disabled=!!error;
     guide.classList.toggle('bf-error',!!error);
     q('[data-bf=reference]').setAttribute('aria-pressed',String(showRef));
     q('[data-bf=mine]').setAttribute('aria-pressed',String(!showRef));
     cancelAnimationFrame(frame);frame=requestAnimationFrame(paint);
   }
   function close(){
     if(closed)return;
     closed=true;cancelAnimationFrame(frame);dialog.close();dialog.remove()
   }
   function cancel(){close();done(false)}
   for(const [i,row] of rows.entries()){
     const select=()=>{if(selected!==i){selected=i;update()}};
     row.addEventListener('focusin',select);row.onpointerdown=select;
     row.oninput=e=>{
       selected=i;showRef=false;
       if(e.target===sliders[i])numbers[i].value=e.target.value;
       update()
     };
   }
   dialog.onclick=e=>{
     if(e.target===dialog){cancel();return}
     const action=e.target.closest('[data-bf]')?.dataset.bf;
     if(action==='close'){cancel();return}
     if(action==='reset'){
       numbers.forEach((it,i)=>it.value=ref[i]);
       showRef=false;update();
     }
     if(action==='reference'||action==='mine'){showRef=action==='reference';update()}
   };
   dialog.oncancel=e=>{e.preventDefault();cancel()};
   q('form').onsubmit=e=>{
     e.preventDefault();
     update();
     if(applyButton.disabled){q('[aria-invalid=true]')?.focus();return}
     saveProfile(gender,values);
     close();done(true)
   };
   dialog.showModal();update();
   return close;
 }
 return {apply,custom,edit,ruler,fields,profile,defaults:g=>reference[+g].slice(),check,saveProfile,render};
})();
