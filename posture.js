'use strict';
// MediaPipe Pose Landmarker. All input and model bytes stay in this page.
// The canvas returned as mask contains only silhouette coverage, no picture.
window.Posture=(()=>{
 const names=['nose','leftEyeInner','leftEye','leftEyeOuter','rightEyeInner','rightEye','rightEyeOuter',
  'leftEar','rightEar','mouthLeft','mouthRight','leftShoulder','rightShoulder','leftElbow','rightElbow',
  'leftWrist','rightWrist','leftPinky','rightPinky','leftIndex','rightIndex','leftThumb','rightThumb',
  'leftHip','rightHip','leftKnee','rightKnee','leftAnkle','rightAnkle','leftHeel','rightHeel',
  'leftFootIndex','rightFootIndex'];
 const clamp=(v,l,r)=>Math.max(l,Math.min(r,v));
 const frame=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const fail=message=>{throw new Error(message)};
 const footError='未能确认双脚完整入镜，请用清晰露出双腿和双脚的全身照。';
 const headError='头部没有完整入镜。请在头顶和脚下留一点空白。';
 const stanceError='请正对镜头自然站立，露出双肩、双腿和双脚。';
 const offline='本地姿态识别未能启动，请在支持 WebGL 2 的新版浏览器中重新打开。';
 let engine,release;
 function close(){
  clearTimeout(release);
  const old=engine;engine=null;
  if(old)old.then(model=>model.close()).catch(()=>{});
 }
 window.addEventListener('pagehide',close);
 async function run(c){
  let model;
  try{
   if(!engine)engine=window.loadPoseEngine();
   model=await engine;
   clearTimeout(release);release=setTimeout(close,45000);
   return model.detect(c)
  }catch{
   close();
   fail(offline)
  }
 }
 function analyze(result,width,height){
  if(!result.landmarks?.length)fail('未识别到完整人物。请使用光线均匀的单人正面全身照。');
  if(result.landmarks.length!==1)fail('画面中有多个人，请上传仅有你一人的全身照。');
  const poses=result.landmarks[0],seg=result.segmentationMasks?.[0];
  if(!seg||poses.length!==names.length)fail(stanceError);
  const visible=(index,threshold=.5)=>{
    const p=poses[index];
    return Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>.003&&p.x<.997&&p.y>.003&&p.y<.997&&p.visibility>=threshold
  };
  if(![0,2,5].every(i=>visible(i,.65)))fail(headError);
  if(![11,12,23,24].every(i=>visible(i,.62)))fail(stanceError);
  // Covered ankles can score below 0.5 in otherwise clear full-length
  // photos. Check both feet and the silhouette edge independently below.
  if(![25,26].every(i=>visible(i,.35))||![27,28,31,32].every(i=>visible(i,.28)))fail(footError);
  const points=Object.fromEntries(names.map((key,i)=>{
    const p=poses[i];
    return [key,{x:p.x*width,y:p.y*height,score:p.visibility}]
  }));
  const {nose,leftShoulder:ls,rightShoulder:rs,leftHip:lh,rightHip:rh,leftKnee:lk,rightKnee:rk,leftAnkle:la,rightAnkle:ra,leftFootIndex:lf,rightFootIndex:rf}=points;
  const shoulderY=(ls.y+rs.y)/2,hipY=(lh.y+rh.y)/2,feetY=Math.max(lf.y,rf.y),body=feetY-nose.y;
  if(body<260)fail('人物太小，请用更清晰的全身照，让人物占画面大部分。');
  if(nose.y<body*.055)fail(headError);
  if(!(nose.y<shoulderY&&shoulderY<hipY&&lh.y<lk.y&&rh.y<rk.y&&lk.y<la.y&&rk.y<ra.y))fail(stanceError);
  if((Math.min(la.y,ra.y)-hipY)/body<.28||ls.x-rs.x<.085*body)fail(stanceError);
  const w=seg.width,h=seg.height,coverage=seg.getAsFloat32Array(),k=w/width;
  // Ignore isolated pixels outside the relevant head / foot columns.
  const margin=Math.max(3,Math.floor(.013*body*k));
  const row=(start,stop,step,l,r)=>{
    const lo=clamp(Math.floor(l*k),0,w-1),hi=clamp(Math.ceil(r*k),lo+1,w);
    for(let y=start;y!==stop;y+=step){
     let n=0;
     for(let x=lo;x<hi;x++)if(coverage[y*w+x]>.55&&++n>=margin)return y;
    }
    return -1
  };
  const crown=row(0,Math.min(h-1,Math.ceil(shoulderY*h/height)),1,nose.x-body*.13,nose.x+body*.13);
  const sole=row(h-1,Math.max(0,Math.floor(hipY*h/height)),-1,Math.min(lf.x,rf.x)-body*.10,Math.max(lf.x,rf.x)+body*.10);
  const top=crown*height/h,bottom=(sole+1)*height/h;
  if(crown<1||top>nose.y-.048*body)fail(headError);
  if(sole<0||sole>=h-1||bottom<Math.max(la.y,ra.y)+.012*body||bottom<feetY-.032*body)fail(footError);
  const mask=frame(w,h),ctx=mask.getContext('2d',{willReadFrequently:true}),data=ctx.createImageData(w,h);
  for(let i=0,j=0;i<coverage.length;i++,j+=4){
    data.data[j]=data.data[j+1]=data.data[j+2]=255;
    data.data[j+3]=coverage[i]*255;
  }
  ctx.putImageData(data,0,0);
  return {points,width,height,top,bottom,mask}
 }
 async function scan(image){
  const width=image?.naturalWidth||image?.width,height=image?.naturalHeight||image?.height;
  if(!width||!height||Math.min(width,height)<128||height<300)fail('图片尺寸太小，请上传清晰的单人全身照。');
  const scale=Math.min(1,1024/Math.max(width,height));
  // The WebAssembly mask buffer requires aligned row strides.
  const align=n=>Math.max(8,Math.round(n*scale/8)*8);
  const c=frame(align(width),align(height)),g=c.getContext('2d');
  g.fillStyle='#f4f1ed';g.fillRect(0,0,c.width,c.height);
  g.drawImage(image,0,0,c.width,c.height);
  let result;
  try{
    result=await run(c);
    return analyze(result,width,height)
  }finally{
    result?.close();
    c.width=c.height=1;
  }
 }
 return {scan,close}
})();
