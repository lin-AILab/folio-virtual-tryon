'use strict';
// Two passes over the same user's photograph. Preserve real RGB samples of
// the face, hair and neck. No face synthesis, face warping or stock identity.
window.PhotoFrame=(()=>{
 const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(v,hi));
 const smooth=(v,l,h)=>{const t=clamp((v-l)/(h-l));return t*t*(3-2*t)};
 const aligned=v=>Math.max(8,Math.round(v/8)*8);
 const mean=a=>a.reduce((r,p)=>[r[0]+p[0]/a.length,r[1]+p[1]/a.length],[0,0]);
 const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
 let loaded;
 async function model(){
   const api=window.faceapi;
   if(!api||typeof fitWeights==='undefined')throw Error('面部分析模块未加载，请重新打开试衣间。');
   if(!loaded)loaded=(async()=>{
     const tf=api.tf;
     await tf.setBackend('cpu');await tf.ready();
     for(const [net,key] of [[api.nets.tinyFaceDetector,'tiny_face_detector'],[api.nets.faceLandmark68TinyNet,'face_landmark_68_tiny']]){
       if(net.isLoaded)continue;
       const {raw,def}=fitWeights[key],bin=Uint8Array.from(atob(raw),x=>x.charCodeAt(0));
       net.loadFromWeightMap(tf.io.decodeWeights(bin.buffer,def));
     }
   })().catch(e=>{loaded=null;throw e});
   await loaded;return api
 }
 async function landmarks(image,pose){
   const api=await model();
   const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;
   if(!width||!height)throw Error('照片未能读取，请重新选择。');
   const ratio=Math.min(1,1640/Math.max(width,height));
   const work=canvas(Math.round(width*ratio),Math.round(height*ratio));
   const g=work.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,work.width,work.height);
   async function attempt(full){
     // Keep enough detail in the head of a head-to-toe photo.
     const c=canvas(work.width,Math.round(work.height*(full?1:.51)));
     c.getContext('2d').drawImage(work,0,0);
     const people=await api.detectAllFaces(c,new api.TinyFaceDetectorOptions({inputSize:full?608:512,scoreThreshold:full?.34:.40})).withFaceLandmarks(true);
     c.width=0;
     people.sort((a,b)=>b.detection.box.width-a.detection.box.width);
     if(people.length>1&&people[1].detection.box.width>people[0].detection.box.width*.60)throw Error('照片里有多张人脸，请选择单人全身照。');
     return people[0]?.landmarks.positions.map(o=>[o.x,o.y])
   }
   const region=async()=>{
     const {points:{nose},top,bottom}=pose,t=(bottom-top)*ratio*.35;
     const x=nose.x*ratio-t*.5,y=nose.y*ratio-t*.5;
     const patch=canvas(256,256);
     patch.getContext('2d').drawImage(work,x,y,t,t,0,0,256,256);
     const selected=await api.detectSingleFace(patch,new api.TinyFaceDetectorOptions({inputSize:224,scoreThreshold:.44})).withFaceLandmarks(true);
     patch.width=0;
     return selected?.landmarks.positions.map(o=>[x+o.x*t/256,y+o.y*t/256]);
   };
   const p=await region()||await attempt(false)||await attempt(true);
   if(!p)throw Error('没有找到清晰的人脸，请换用光线均匀、正对镜头的全身照。');
   const a=mean(p.slice(36,42)),b=mean(p.slice(42,48)),[cx,cy]=mean([a,b]);
   const rot=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const w=Math.hypot(p[16][0]-p[0][0],p[16][1]-p[0][1]);
   if(w<27||Math.abs(rot)>.48||Math.abs(p[30][0]-cx)>.25*w)
    throw Error('面部太小或偏转较多，请上传正面清晰的单人全身照。');

   work.width=0;
   return {cx:p[30][0]/ratio,cy:p[30][1]/ratio,chin:p[8][1]/ratio,eyesY:cy/ratio,
     axis:(cx*.74+p[8][0]*.26)/ratio,width:w/ratio};
 }
 let current,expiry;
 function close(){
  clearTimeout(expiry);
  const prev=current;current=null;
  if(prev)prev.then(m=>m.close()).catch(()=>{});
 }
 window.addEventListener('pagehide',close);
 async function segmenter(){
   clearTimeout(expiry);
   try{
     current||=window.loadHairEngine();
     const engine=await current;
     expiry=setTimeout(close,30000);
     return engine
   }catch{close();throw Error('本机未能启动人像分割，请用新版 Edge 或 Chrome 打开网页。')}
 }
 // 0 background, 1 hair, 2 body skin, 3 face, 4 clothing, 5 accessories.
 function classes(engine,image,width,height){
   const r=Math.min(1,864/Math.max(width,height));
   const board=canvas(aligned(width*r),aligned(height*r)),g=board.getContext('2d');
   g.fillStyle='#f2efe9';g.fillRect(0,0,board.width,board.height);
   g.drawImage(image,0,0,board.width,board.height);
   const result=engine.segment(board);
   try{
    const map=result.categoryMask;
    return {width:map.width,height:map.height,data:map.getAsUint8Array().slice()}
   }finally{
    result.close();board.width=0;
   }
 }
 // Edge-aware matting. Sample foreground and background on both sides
 // of the semantic contour, then recover a soft coverage from local RGB.
 function matte(rgb,w,raw,hair){
   const out=new Float32Array(raw.length);
   const rad=clamp(Math.round(w*.014),3,9);
   const rays=[];
   for(let k=0;k<10;k++){
     const angle=k*Math.PI/5;
     for(const d of [rad,rad*2])rays.push(Math.round(Math.sin(angle)*d)*w+Math.round(Math.cos(angle)*d));
   }
   for(let j=0;j<raw.length;j++){
     const a=raw[j],i=j*4;
     if(a>.996){out[j]=1;continue}
     if(a<.004)continue;
     let fr=0,fg=0,fb=0,nf=0,br=0,bg=0,bb=0,nb=0;
     for(const delta of rays){
      const q=j+delta,v=raw[q],p=q*4;
      if(v>.91){fr+=rgb[p];fg+=rgb[p+1];fb+=rgb[p+2];nf++}
      if(v<.09){br+=rgb[p];bg+=rgb[p+1];bb+=rgb[p+2];nb++}
     }
     let ratio=a;
     if(nb&&nf){
       br/=nb;bg/=nb;bb/=nb;fr/=nf;fg/=nf;fb/=nf;
       const r=fr-br,g=fg-bg,b=fb-bb,d2=r*r+g*g+b*b;
       const proj=clamp(((rgb[i]-br)*r+(rgb[i+1]-bg)*g+(rgb[i+2]-bb)*b)/(d2+1));
       const confidence=smooth(d2,550,8100)*(.36+.56*smooth(hair[j],.015,.15));
       ratio+=confidence*(proj-a);
       const w=(1-smooth(ratio,.25,.93))*confidence*.8;
       rgb[i]+=w*(fr-rgb[i]);rgb[i+1]+=w*(fg-rgb[i+1]);rgb[i+2]+=w*(fb-rgb[i+2]);
     }
     out[j]=smooth(ratio,.06,.91)*smooth(a,.011,.11);
   }
   return out
 }
 function swatch(image,face){
   const w=face.width,side=clamp(Math.round(w*.18),4,45),pixels=[];
   const board=canvas(side,side),g=board.getContext('2d',{willReadFrequently:true});
   for(const x of [-.25,.25]){
    const y=face.eyesY+(face.chin-face.eyesY)*.34;
    g.drawImage(image,face.axis+w*x-side*.5,y-side*.5,side,side,0,0,side,side);
    const v=g.getImageData(0,0,side,side).data;
    for(let k=0;k<v.length;k+=4)if(v[k+3]>210)pixels.push([v[k],v[k+1],v[k+2]]);
   }
   const brightness=p=>.3*p[0]+.55*p[1]+.15*p[2];
   pixels.sort((a,b)=>brightness(a)-brightness(b));
   const rgb=pixels[Math.floor(.55*pixels.length)]||[190,147,128];
   return '#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join('')
 }
 function cropHead(image,pose,face,engine,classMask){
   const H=pose.bottom-pose.top;
   const axis=face.axis,head=clamp(face.chin-pose.top,.106*H,.185*H);
   const left=Math.floor(axis-1.52*head),upper=Math.floor(Math.max(0,pose.top-.24*head));
   const size=aligned(head*3.04),side=aligned(clamp(size,416,704)),r=side/size;
   const pic=canvas(side,side),g=pic.getContext('2d',{willReadFrequently:true});
   g.fillStyle='#f2efe9';g.fillRect(0,0,side,side);
   g.imageSmoothingQuality='high';
   g.drawImage(image,left,upper,size,size,0,0,side,side);
   const result=engine.segment(pic);
   try{
    const probs=result.confidenceMasks.map(m=>m.getAsFloat32Array());
    const [,hair,body,skin,cloth,other]=probs;
    // Fine near-field labels are more reliable for short sleeves,
    // especially if clothing and skin have similar tones.
    const full=classMask;
    const x0=Math.max(0,Math.ceil(left*full.width/pose.width)),y0=Math.max(0,Math.ceil(upper*full.height/pose.height));
    const x1=Math.min(full.width,Math.floor((left+size)*full.width/pose.width));
    const y1=Math.min(full.height,Math.floor((upper+size)*full.height/pose.height));
    const labels=result.categoryMask.getAsUint8Array();
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const j=clamp(Math.floor(((y+.5)*pose.height/full.height-upper)*r),0,side-1);
      const i=clamp(Math.floor(((x+.5)*pose.width/full.width-left)*r),0,side-1);
      const q=j*side+i,label=labels[q],idx=y*full.width+x;
      if(probs[label][q]>.51)full.data[idx]=label;
    }
    const px=g.getImageData(0,0,side,side),rgb=px.data;
    const anchor=(axis-left)*r,chin=(face.chin-upper)*r,eyes=(face.eyesY-upper)*r,h=head*r;
    const mask=new Float32Array(side*side),front=new Float32Array(side*side),neck=new Float32Array(side*side);
    let crown=side;
    const long=[0,0],belowChin=[0,0];
    for(let y=0,j=0;y<side;y++){
      let solid=0;
      const dy=(y-chin)/h;
      for(let x=0;x<side;x++,j++){
        const dx=Math.abs(x-anchor)/h;
        const keepAccessory=(1-smooth(dy,-.16,.19))*(1-smooth(dx,.44,.58));
        const forehead=(1-smooth(y,eyes-.19*h,eyes))*(1-smooth(dx,.46,.66));
        const head=skin[j]*(1-smooth(dy,-.012,.08))+other[j]*keepAccessory+cloth[j]*forehead;
        const neckBase=body[j]*(1-smooth(dx,.14,.186))*(1-smooth(dy,.065,.235));
        // Limit the transfer of original necklines. Hair can continue below them.
        const border=smooth(Math.min(x,side-1-x,y,side-1-y),0,.055*h);
        const hairMask=hair[j]*border*smooth(hair[j],.04,.21);
        mask[j]=clamp(head+hairMask+neckBase);
        front[j]=clamp(head+hairMask);
        neck[j]=neckBase;
        if(mask[j]>.61&&dy<-.36&&dx<.5)solid++;
        if(dy>.37&&hair[j]>.65)long[+(x>=anchor)]++;
        if(dy>.055&&dy<.148&&hair[j]>.69&&dx>.13&&dx<.54)belowChin[+(x>=anchor)]++;
      }
      if(solid>h*.035)crown=Math.min(crown,y);
    }
    if(crown===side||chin-crown<h*.64)throw Error('无法保留完整头部，请上传头顶清晰、正对镜头的全身照。');
    const alpha=matte(rgb,side,mask,hair);
    const layers={};
    for(const key of ['back','neck','front']){
     const dst=layers[key]=canvas(side,side),ctx=dst.getContext('2d');
     for(let j=0;j<alpha.length;j++){
      const y=Math.floor(j/side),x=j%side,dy=(y-chin)/h;
      const isLong=long[+(x>=anchor)]>.017*h*h;
      const beyondJaw=smooth(dy,-.035,.039);
      const reachesShoulder=belowChin[+(x>=anchor)]>.0055*h*h;
      let a;
      if(key==='neck')a=neck[j]*smooth(dy,-.36,-.08);
      else if(key==='back')a=isLong||!reachesShoulder?0:hair[j]*smooth(dy,-.19,-.07);
      else a=(front[j]+neck[j]*(1-smooth(dy,-.04,.05)))*(isLong?1:1-beyondJaw);
      const coverage=alpha[j]*clamp(a/Math.max(.015,mask[j]));
      rgb[4*j+3]=Math.round(255*coverage*smooth(coverage,.018,.08));
     }
     ctx.putImageData(px,0,0);
    }
    // Hair tucked behind a shoulder ends at the original shirt. When
    // the fitted shoulder sits lower, expose a little more of that same
    // lock below the jaw. Never extend a short haircut or a front lock.
    const under=layers.back.getContext('2d'),split=Math.round(anchor);
    const yStart=chin-.054*h,band=.184*h;
    const locks=canvas(side,side);locks.getContext('2d').drawImage(layers.back,0,0);
    for(const sideIndex of [0,1]){
      if(long[sideIndex]>.017*h*h||belowChin[sideIndex]<.0055*h*h)continue;
      const x=sideIndex?split:0,w=sideIndex?side-split:split;
      under.clearRect(x,Math.ceil(yStart),w,side);
      under.save();under.globalCompositeOperation='destination-over';
      for(const shift of [0,.065,.12]){
        under.drawImage(locks,x,yStart,w,band,x+h*shift*(sideIndex?-1:1),yStart-1,w,h*.69);
      }
      under.restore()
    }
    locks.width=0;
    return {layers,anchor,offset:crown,span:chin-crown,crown:upper+crown/r};
   }finally{
    result.close();pic.width=0;
   }
 }
 async function extract(image,pose){
   if(!pose?.mask)throw Error('请先上传完整的正面全身照。');
   const face=await landmarks(image,pose),p=pose.points.nose;
   if(Math.hypot(face.cx-p.x,face.cy-p.y)>.072*(pose.bottom-pose.top))
     throw Error('请使用仅有一位人物、面部清晰的全身照片。');
   const engine=await segmenter(),classMask=classes(engine,image,pose.width,pose.height);
   const detail=cropHead(image,pose,face,engine,classMask);
   return {...face,...detail,skin:swatch(image,face),classMask};
 }
 function draw(g,face,x,top,height,layer='front'){
   const src=face?.layers?.[layer];
   if(!src||!Number.isFinite(height)||height<=0)return;
   const k=height/face.span;
   g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   g.drawImage(src,x-face.anchor*k,top-face.offset*k,src.width*k,src.height*k);
   g.restore()
 }
 return {extract,draw,close};
})();
