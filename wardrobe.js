'use strict';
// Keep custom combinations separate from the standard photographed looks.
const FreeWear=(()=>{
 const saved=new Map(),key=items=>items.slice().sort((a,b)=>a-b).join('-');
 const get=ids=>ids?.length?saved.get(key(ids)):undefined;
 const male=id=>id>=40&&id<=48||id>200&&findProduct(id)?.gender==='男';
 const slot=id=>{
  const cat=findProduct(id)?.cat;
  if(['泳衣','套装','连体衣','连衣裙'].includes(cat))return 'look';
  if(cat==='上衣')return 'top';
  if(cat==='下装')return 'bottom';
  if(cat==='外套')return 'coat';
  if(cat==='鞋履')return 'shoes';
  if([283,292].includes(id))return 'cap';
  if([236,285,286,287,288,290].includes(id))return 'extra';
  return 'bag'
 };
 const tab=id=>({top:0,bottom:1,shoes:2,bag:3,look:4,coat:6,extra:3,cap:3})[slot(id)];
 const collection=sex=>Array.from({length:97},(_,i)=>201+i).filter(n=>pieceLayout[n]&&male(n)===sex).map(findProduct);
 const choose=(prior,id,gender)=>{
  const s=slot(id),set=new Map(prior.map(n=>[slot(n),n]));
  if(set.get(s)===id&&['coat','bag','extra','cap'].includes(s)){
   if(s==='coat'&&!set.has('top')&&!set.has('look'))set.set('top',gender?255:201);
   set.delete(s)
  }else{
   if(s==='look'){set.delete('top');set.delete('bottom');set.delete('coat')}
   if(s==='top'||s==='bottom'){
    set.delete('look');
    if(s==='top'&&set.get('coat')===40)set.delete('coat');
    if(s==='bottom'&&!set.has('top')&&!set.has('coat'))set.set('top',gender?255:201);
    if(s==='top'&&!set.has('bottom'))set.set('bottom',gender?43:19)
   }
   if(s==='coat'&&set.has('look')){
    set.delete('look');set.set('top',gender?255:201);set.set('bottom',gender?43:19)
   }
   if(s==='coat'&&id===40)set.delete('top');
   set.set(s,id)
  }
  const ids=['look','top','bottom','shoes','coat','bag','cap','extra'].map(k=>set.get(k)).filter(Boolean);
  if(gender&&set.get('coat')===40&&ids.length===3)ids.unshift(ids.pop());
  if(!presetMatch(ids)&&!PairFit.match(ids)){
   const native=gender?ids.length===3&&ids[0]>=40&&ids[0]<=42&&ids[1]>=43&&ids[1]<=45&&ids[2]>=46&&ids[2]<=48:
    ids.length===4&&ids[0]>=16&&ids[0]<=18&&ids[1]>=19&&ids[1]<=21&&ids[2]>=22&&ids[2]<=24&&ids[3]>=25&&ids[3]<=27||
    ids.length===1&&ids[0]>=32&&ids[0]<=39||ids.length===2&&[28,30].includes(ids[0])&&[29,31].includes(ids[1]);
   if(!native)saved.set(key(ids),{ids,gender})
  }
  return ids
 };
 return {get,choose,tab,collection}
})();
