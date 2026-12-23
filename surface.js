'use strict';
// Photo texture sampling for the instant fitting mesh. No facial landmarks
// are drawn and the wardrobe never supplies the wearer's head or silhouette.
const SkinSurface=(()=>{
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),mix=(a,b,t)=>a+(b-a)*t;
 const panel=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
 const pixels=c=>c.getContext('2d',{willReadFrequently:true});
 let library;
 function textures(){
  if(!library)library=Promise.all(['model','gent'].map(async key=>{
   const im=new Image();im.src=liveAtlas[key];await im.decode();
   const c=panel(1536,1024),g=pixels(c);g.drawImage(im,0,0,c.width,c.height);
   return {c,data:g.getImageData(0,0,c.width,c.height).data}
  }));
  return library
 }
 function fromSource(im,pose,face){
  const {width:w,height:h,top,bottom,points:p}=pose,H=bottom-top;
  const c=panel(w,h),g=pixels(c);g.drawImage(im,0,0,w,h);
  const px=g.getImageData(0,0,w,h).data;
  const m=face.classMask;
  const at=(x,y)=>m?.data[Math.floor(y*m.height/h)*m.width+Math.floor(x*m.width/w)];
  const good=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&at(x,y)===2;
  const sample=(x,y)=>{const j=4*(Math.round(y)*w+Math.round(x));return [px[j],px[j+1],px[j+2]]};
  const parts=[];
  for(const side of ['right','left']){
   const shoulder=p[side+'Shoulder'],elbow=p[side+'Elbow'],wrist=p[side+'Wrist'],index=p[side+'Index'];
   let hand=null;
   if(index&&index.y>wrist.y+.013*H&&Math.abs(index.x-wrist.x)<.039*H){
    const x0=Math.round(wrist.x-.03*H),y0=Math.round(wrist.y-.013*H);
    const palm=panel(Math.round(H*.06),Math.round(H*.109)),ctx=pixels(palm);
    const out=ctx.createImageData(palm.width,palm.height);
    let count=0,root=0,center=0,end=0;
    for(let i=0;i<palm.height;i++)for(let j=0;j<palm.width;j++){
     const x=x0+j,y=y0+i;
     if(!good(x,y)||Math.abs(x-mix(wrist.x,index.x,clamp((y-wrist.y)/(index.y-wrist.y),0,1)))>.025*H)continue;
     const k=4*(i*palm.width+j),idx=4*(y*w+x);count++;
     out.data.set(px.subarray(idx,idx+3),k);
     out.data[k+3]=Math.round(255*Math.min(1,i/(H*.014))*(good(x+1,y)&&good(x-1,y)?1:.74));
     if(Math.abs(y-wrist.y)<.004*H){root++;center+=j}
     end=i;
    }
    if(root>0&&end>.047*H&&count>.00093*H*H&&count<.0037*H*H){
     ctx.putImageData(out,0,0);hand={c:palm,x:center/root,y:wrist.y-y0,k:H/999}
    }
   }
   const strip=new Array(160);
   for(let n=0;n<160;n++){
    const t=n/159,a=t<.51?shoulder:elbow,b=t<.51?elbow:wrist;
    const u=t<.51?t/.51:(t-.51)/.49,ox=mix(a.x,b.x,u),y=Math.round(mix(a.y,b.y,u));
    let x=Math.round(ox);
    if(!good(x,y))continue;
    let l=x,r=x;while(l>0&&good(l-1,y))l--;while(r<w-1&&good(r+1,y))r++;
    if(r-l<.013*H||r-l>.064*H)continue;
    strip[n]=Array.from({length:48},(_,i)=>sample(mix(l,r,.09+i/47*.82),y))
   }
   parts.push({hand,strip});
  }
  return parts
 }
 const key=(x,y)=>(Math.imul(x+127,y+731)*13+(x^y)*1973)&255;
 function tint(a,b,t){return a.map((v,i)=>mix(v,b[i],t))}
 async function prepare(im,pose,face){
  const source=fromSource(im,pose,face);
  const ref=await textures();
  const rgb=face.skin.slice(1).match(/../g).map(v=>parseInt(v,16));
  const samples=source.flatMap(s=>s.strip.filter(Boolean)).map(s=>s[24]).sort((a,b)=>a[1]-b[1]);
  const tone=samples.length>30?tint(rgb,samples[Math.floor(samples.length*.52)],.56):rgb;
  function uv(kind,sign){
   const limb=source[sign<0?0:1];
   const width=96,height=384,c=panel(width,height),g=pixels(c),out=g.createImageData(width,height);
   for(let y=0;y<height;y++){
    const v=y/(height-1);
    const curve=clamp((v-.6)/.4,0,1);
    const row=Math.round(mix(587,891,v)),cx=sign<0?mix(724,727,v):mix(804,799,v);
    const spread=v<.28?mix(31,24,v/.28):v<.52?mix(24,27,(v-.28)/.24):mix(27,14,curve);
    const line=limb.strip[Math.round(v*159)];
    for(let x=0;x<width;x++){
     const u=x/(width-1)*2-1,k=(y*width+x)*4;
     const i=(row*1536+Math.round(cx+spread*u))*4;
     const refPixel=ref[0].data;
     const delta=refPixel[i+3]>222&&refPixel[i]>138&&refPixel[i+1]>100&&refPixel[i+1]<232?(refPixel[i+1]-184)*.68:0;
     const roll=1-.18*Math.pow(Math.abs(u),3)-.04*u*sign;
     const light=kind==='leg'?delta-.07*Math.max(0,76-y):kind==='torso'?-Math.max(0,1-Math.abs(v-.20)*11)*14:delta*.23;
     for(let j=0;j<3;j++){
      const base=tone[j]*roll+light+(key(x,y)/255-.5)*6;
      out.data[k+j]=line&&kind==='arm'?mix(base,line[Math.round((u+1)*23.5)][j],Math.min(.85,(1-Math.abs(u))*4,clamp((v-.22)*7,0,1))):base
     }
     out.data[k+3]=255
    }
   }
   g.putImageData(out,0,0);return c
  }
  function spare(isMale){
   const m=ref[+isMale],c=panel(46,87),g=pixels(c);
   const x=isMale?194:187,y=isMale?491:503;
   g.drawImage(m.c,x,y,46,87,0,0,46,87);
   const img=g.getImageData(0,0,46,87),a=img.data;
   for(let i=0;i<a.length;i+=4){
    const j=i/4,yy=Math.floor(j/46);
    if(a[i]<a[i+2]+13||a[i]<80||a[i+1]<50||a[i+3]<8){a[i+3]=0;continue}
    for(let z=0;z<3;z++)a[i+z]=a[i+z]*tone[z]/(isMale?[210,165,142]:[229,183,166])[z];
    a[i+3]*=clamp(yy/12,0,1)
   }
   g.putImageData(img,0,0);return c
  }
  return {hands:source.map(s=>s.hand),spares:[spare(false),spare(true)],torso:uv('torso',1),legs:[uv('leg',-1),uv('leg',1)],arms:[uv('arm',-1),uv('arm',1)],tone}
 }
 function hand(g,d,s){
  const x=220+s*d.armX,kit=d.p.material,p=kit.hands[+(s>0)];
  g.save();g.translate(x,d.wrist);
  if(p){
   const k=.91/p.k;
   g.drawImage(p.c,-p.x*k,-p.y*k,p.c.width*k,p.c.height*k);
  }else{
   g.scale(-s,1);g.drawImage(kit.spares[+d.male],-22,-12,43,81)
  }
  g.restore()
 }
 // Project the per-person photographic texture onto calibrated sections.
 function project(g,texture,rings){
  const a=rings[0],b=rings.at(-1);
  for(let i=1;i<rings.length;i++){
   const [x0,y0,r0]=rings[i-1],[x1,y1,r1]=rings[i];
   for(let py=Math.round(y0*2);py<Math.round(y1*2);py++){
    const u=(py*.5-y0)/(y1-y0),x=mix(x0,x1,u),r=mix(r0,r1,u);
    const y=clamp((py*.5-a[1])/(b[1]-a[1]),0,1)*(texture.height-1);
    g.drawImage(texture,0,y,texture.width,1,x-r,py*.5,r*2,.55)
   }
  }
 }
 return {prepare,hand,project}
})();
