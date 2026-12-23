'use strict';
// Seam coordinates live in the same 440x1024 frame as alignModel. Preserve
// the sleeves, hands and the dressed silhouette; only reproject the fabric
// between each hem and hip. Never operate on the user's source photograph.
const PairFit=(()=>{
 const templates=new Map(),matches=new Map(),sets=[[],[]],cache=new Map();
 // id, items attached to upper part, waist endpoints, hem samples from left
 // to right, inside sleeve/hand at y = 500, 530, 560, 582.
 function garment(id,upper,l,r,hem,hip){
  const look=findLook(id),sex=Number(look.gender==='男'),lower=look.items.filter(i=>!upper.includes(i));
  const t={id,look,sex,upper,lower,l,r,hem,hip};
  templates.set(id,t);sets[sex].push(t);
 }
 garment(303,[202],143,299,[387,389,388],[123,318,126,316,129,314,136,305]);
 garment(306,[205,287],149,297,[390,403,408,403,392],[123,320,123,320,130,316,135,310]);
 garment(308,[207,208],143,301,[420,425,429,425,420],[125,318,125,317,128,313,134,307]);
 garment(349,[291,217,292],150,285,[396,402,403,402,396],[123,314,123,314,126,310,131,305]);
 garment(317,[255],133,309,[451,452,451],[123,314,129,310,133,306,126,313]);
 garment(318,[256,285],142,302,[413,417,418,417,412],[124,315,125,314,129,310,133,305]);
 garment(320,[258,285],132,306,[458,461,462,461,458],[129,309,132,305,134,303,123,317]);
 garment(323,[261],145,301,[395,401,402,401,395],[128,315,132,311,136,307,123,317]);
 garment(327,[265,285],142,300,[401,408,411,408,401],[121,319,126,313,131,311,124,316]);
 garment(328,[266,267,285],133,310,[454,460,462,460,454],[121,321,129,313,134,310,123,319]);
 for(const group of sets)for(const top of group)for(const bottom of group){
  const ids=top===bottom?top.look.items:[...top.upper,...bottom.lower];
  matches.set(ids.join('-'),{top,bottom,ids,gender:top.look.gender});
 }
 const match=ids=>matches.get(ids.join('-'));
 function select(ids,id,side){
  const t=templates.get(id),prior=match(ids),pair=prior?.gender===t.look.gender?prior:null;
  const a=side===0?t:pair?.top||t,b=side===1?t:pair?.bottom||t;
  return (a===b?a.look.items:[...a.upper,...b.lower]).slice()
 }
 const mix=(a,b,f)=>a+(b-a)*f;
 const clamp=x=>Math.max(0,Math.min(1,x));
 function line(t,f){
  const x=clamp(f)*(t.hem.length-1),i=Math.min(Math.floor(x),t.hem.length-2);
  return mix(t.hem[i],t.hem[i+1],x-i)
 }
 function sides(t,y){
  if(y<=500){
    const a=clamp((y-t.hem[0])/(500-t.hem[0]));
    return [mix(t.l,t.hip[0],a),mix(t.r,t.hip[1],a)];
  }
  const i=y<530?0:y<560?2:4,f=clamp((y-500-i*15)/(i===4?22:30));
  return [mix(t.hip[i],t.hip[i+2],f),mix(t.hip[i+1],t.hip[i+3],f)];
 }
 function source(t,render){
  if(cache.has(t.id))return cache.get(t.id);
  const c=document.createElement('canvas');c.width=440;c.height=1024;
  const anchor=render(c,t.look.items);
  const pixels=c.getContext('2d').getImageData(0,0,440,1024);
  if(cache.size>=6)cache.delete(cache.keys().next().value);
  cache.set(t.id,{anchor,pixels});return {anchor,pixels}
 }
 function draw(out,{top,bottom},render){
  const a=source(top,render),b=source(bottom,render),g=out.getContext('2d');
  const image=g.createImageData(440,1024),buf=image.data,base=b.pixels.data;
  const end=583*440*4;
  buf.set(a.pixels.data.subarray(0,end));buf.set(base.subarray(end),end);
  const start=Math.min(...top.hem);
  function limitsFor(arr,y,t){
    const row=y*440*4;
    const [l,r]=sides(t,y);
    if(y>=500||arr[row+220*4+3]<100)return [l,r];
    let x=220;
    while(x>l-12&&arr[row+x*4+3]>64)x--;
    let z=220;
    while(z<r+12&&arr[row+z*4+3]>64)z++;
    const pad=t.id===349&&y<490?Math.min(7,(y-395)*.1):0;
    return [x>l-12?x+1:l-pad,z<r+12?z:r+pad];
  }
  const limits=new Map();
  for(let y=start;y<583;y++){
   const [x0,x1]=limitsFor(a.pixels.data,y,top);
   const transition=clamp((y-548)/35);
   for(let x=Math.ceil(x0);x<x1;x++){
    const f=(x-x0)/(x1-x0),edge=line(top,f);
    if(y<edge)continue;
    const h=line(bottom,f)+2;
    const sy=mix(h,583,(y-edge)/(583-edge)),row=Math.floor(sy);
    if(!limits.has(row))limits.set(row,limitsFor(base,row,bottom));
    let [l,r]=limits.get(row);
    if(bottom.id===349&&row<490){l+=5;r-=5}
    const sx=mix(mix(l+2,r-3,f),x,transition);
    const j=(y*440+x)*4,src=(Math.floor(sy)*440+Math.floor(sx))*4;
    const dx=sx%1,dy=sy%1,opacity=clamp(y-edge+.6);
    for(let k=0;k<(Math.abs(x-220)<69?4:3);k++){
     const p=src+k;
     const sample=mix(mix(base[p],base[p+4],dx),mix(base[p+1760],base[p+1764],dx),dy);
     buf[j+k]=mix(buf[j+k],sample,opacity)
    }
   }
   if(y>=510){
    // Retain uncovered fingers. Finish below the fingertips on the
    // complete lower exposure, so even a narrow skirt has no hard corners.
    const row=y*440*4;
    for(let x=60;x<380;x++){
     if(x>151&&x<289)continue;
     const j=row+4*x,orig=a.pixels.data;
     const isSkin=orig[j]-orig[j+2]>22&&orig[j]-orig[j+1]>10&&orig[j]>100;
     if(isSkin)continue;
     const fade=clamp((y-550)/30);
     if((x<x0||x>x1)&&y>=508&&orig[j+3]>90){
       const edge=Math.floor(x<220?x0+3:x1-4);
       for(let k=0;k<3;k++)buf[j+k]=buf[row+edge*4+k];
     }
     if(fade>0){
      const srcSkin=base[j]-base[j+2]>22&&base[j]-base[j+1]>10&&base[j]>100;
      if(!srcSkin)for(let k=0;k<4;k++)buf[j+k]=mix(buf[j+k],base[j+k],fade);
     }
    }
   }
  }
  g.putImageData(image,0,0);
  return a.anchor
 }
 return {sets,select,match,draw}
})();
