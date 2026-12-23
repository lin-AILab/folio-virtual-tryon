'use strict';
// Curated only. This component never receives the visitor's photo, measurements or generation settings.
window.FolioExample=()=>{
 const dialog=document.createElement('dialog');
 const examples=[['影棚','assets/plain-example.webp'],['湖畔','assets/lake-example.webp'],['夜街','assets/night-example.webp']];
 dialog.className='folio-example';
 dialog.setAttribute('aria-labelledby','example-title');
 dialog.innerHTML=`<form method="dialog">
  <div class="between"><h2 id="example-title" class="serif">同一套，三种光线</h2>
  <button class="iconbtn" aria-label="关闭样例">${icon('close',20)}</button></div>
  <p>选一张样片，看看奶油白针织衫在不同场景里的效果。</p>
  <div class="example-frames">${examples.map(([name,url],i)=>`<button type="button" data-sample="${i}" aria-pressed="${!i}"><img src="${url}" alt="${name}试衣样片"><span>${name}</span></button>`).join('')}</div>
  <p class="example-note">${icon('lock',15)} 这是预设模特的合成样片，不使用你的照片。下载源码并在本机配置 AI 服务后，可以生成个人写实试穿照。</p>
  <button class="btn">继续试穿</button></form>`;
 document.body.append(dialog);
 const cleanup=()=>dialog.close();
 window.addEventListener('hashchange',cleanup,{once:true});
 dialog.addEventListener('close',()=>{window.removeEventListener('hashchange',cleanup);dialog.remove()},{once:true});
 dialog.addEventListener('click',e=>{
   if(e.target===dialog)return cleanup();
   const sample=e.target.closest('[data-sample]');if(!sample)return;
   dialog.querySelectorAll('[data-sample]').forEach(b=>b.setAttribute('aria-pressed',String(b===sample)));
   const image=sample.querySelector('img');
   dialog.querySelector('.example-frames').classList.add('zoom-in');
   dialog.querySelector('.example-note').textContent=examples[Number(sample.dataset.sample)][0]+' · 预设模特样片，点其他场景可以切换。没有上传你的照片。';
 });
 dialog.showModal()
};

