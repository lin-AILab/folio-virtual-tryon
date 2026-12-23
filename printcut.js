'use strict';
// Remove a neutral studio backdrop at source resolution. A pose mask only
// supplies the prior. Refine both sides of the boundary using image edges.
const PrintCut=(()=>{
 const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 const fail=()=>{throw new Error('未能完整分离生成的人像，请重新生成正面全身照。')};
 const mid=(a,b)=>.5*(a+b);

 // Signed city-block distance from the coarse silhouette.
 function distance(mask,w,h){
  const d=new Int16Array(w*h);
  for(let i=0;i<d.length;i++){
   const inside=mask[4*i+3]>=128;
   d[i]=(inside?1:-1)*(1+Math.min(i%w?(inside===(d[i-1]>0)?Math.abs(d[i-1]):0):4095,
     i>=w?(inside===(d[i-w]>0)?Math.abs(d[i-w]):0):4095));
  }
  for(let i=d.length-1;i>=0;i--){
   let v=Math.abs(d[i]);
   if(i%w!==w-1)v=Math.min(v,d[i]*d[i+1]>0?1+Math.abs(d[i+1]):1);
   if(i<d.length-w)v=Math.min(v,d[i]*d[i+w]>0?1+Math.abs(d[i+w]):1);
   d[i]=d[i]>0?v:-v
  }
  return d
 }
 function difference(p,i,j){
  return Math.max(Math.abs(p[i]-p[j]),Math.abs(p[i+1]-p[j+1]),Math.abs(p[i+2]-p[j+2]))
 }
 // Two directional sweeps propagate the nearest confident foreground
 // and background colours across weak gradients, stopping at real seams.
 function propagate(p,w,h,fg,bg,range){
  for(let k=0;k<4;k++){
   const step=k%2===0?1:-1,end=step>0?0:w*h-1;
   const row=step*w;
   for(let i=end;i>=0&&i<w*h;i+=step){
    if(!range[i])continue;
    const x=i%w;
    if(x<1||x>=w-1||i<w||i>=w*(h-1))continue;
    const L=i-step,T=i-row;
    const l=difference(p,i*4,L*4),t=difference(p,i*4,T*4);
    const dx=.48+l*(.26+l*.065),dy=.48+t*(.26+t*.065);
    fg[i]=Math.min(fg[i],fg[L]+dx,fg[T]+dy);
    bg[i]=Math.min(bg[i],bg[L]+dx,bg[T]+dy)
   }
  }
 }
 // The two slivers between arms and waist can be absent from the pose
 // mask. Accept a backdrop sample only if enclosed by contrasting sides.
 function openings(p,d,w,h,person,cx,top,fg,bg,range){
  const length=Math.round(person*.018),padding=Math.max(2,length>>1);
  for(let y=Math.floor(top+person*.26);y<top+person*.91&&y<h;y++){
   const t=(y-top)/person;
   const lower=t>.49;
   for(const s of [-1,1]){
    const row=y*w,inc=-s;
    let edge=s<0?0:w-1;
    while(edge>=0&&edge<w&&d[row+edge]<0)edge+=inc;
    if(edge<0||edge>=w)continue;
    let r=0,g=0,b=0,n=0;
    for(let x=edge+s*padding;n<length&&x>=0&&x<w;x+=s){
     const i=4*(row+x);
     r+=p[i];g+=p[i+1];b+=p[i+2];n++
    }
    if(n<padding)continue;
    r/=n;g/=n;b/=n;
    const gap=lower?-.036:.047;
    const x0=Math.round(cx+s*person*gap),x1=lower?Math.floor(cx+s*person*.035):edge-s*padding;
    let first=-1;
    for(let x=x0;x>=0&&x<w&&(x-x1)*s<=0;x+=s){
     const i=row+x,j=i*4;
     const red=p[j]-r,green=p[j+1]-g,blue=p[j+2]-b;
     const likely=Math.abs(green)<26&&Math.max(Math.abs(red-green),Math.abs(green-blue))<8;
     if(likely&&first<0)first=x;
     if(!likely&&first>=0){
      const last=x-s,span=Math.abs(x-first);
      if(span>1&&span<person*.06){
       const l=first-s*padding,u=last+s*padding;
       const center=(first+last)>>1;
       if(l>=0&&l<w&&u>=0&&u<w&&difference(p,4*(row+l),4*(row+center))>25&&difference(p,4*(row+u),4*(row+center))>25){
        for(let a=first;;a+=s){
         const ix=row+a;bg[ix]=0;fg[ix]=1e8;range[ix]=0;
         if(a===last)break
        }
       }
      }
      first=-1
     }
    }
   }
  }
 }

 // Neutral seamless paper: estimate a gentle horizontal illumination ramp
 // from both margins and widen the matte around bags and skirt hems.
 function studio(p,w,h,H,top,d,fg,bg,range,cx){
  const ramp=new Float32Array(7*h),count=Math.min(w>>3,Math.ceil(H*.05));
  let clean=0;
  for(let y=0;y<h;y++){
   let variance=0,contrast=0,offset=y*7;
   for(let c=0;c<3;c++){
    const start=4*y*w+c;
    let l=0,r=0,ls=0,rs=0;
    for(let x=0;x<count;x++){
     let a=p[start+4*x],b=p[start+4*(w-x-1)];
     l+=a;r+=b;ls+=a*a;rs+=b*b;
    }
    l/=count;r/=count;
    variance+=Math.max(0,(ls+rs)/count-l*l-r*r);
    contrast=Math.max(contrast,Math.abs(l-r));
    const slope=(r-l)/(w-count);
    ramp[offset+c]=l-slope*count*.5;ramp[offset+c+3]=slope
   }
   ramp[offset+6]=Math.sqrt(variance/6)+contrast*.05;
   if(ramp[offset+6]<3.5&&Math.abs(ramp[offset]-ramp[offset+2])<13)clean++
  }
  if(clean<h*.73)return false;
  for(let y=0;y<h;y++){
   const offset=y*7,noise=ramp[offset+6],t=(y-top)/H;
   if(noise>5||t<-.02||t>1.01)continue;
   const extra=(t>.32&&t<.86?.16:.055)*H;
   const r=ramp[offset],g=ramp[offset+1],b=ramp[offset+2];
   const dr=ramp[offset+3],dg=ramp[offset+4],db=ramp[offset+5];
   const gray=r<216&&g<216&&b<216;
   const tol=clamp((gray?9:7)+noise*1.7,7,15);
   let first=-1;
   for(let x=0;x<w;x++){
    const i=y*w+x,j=i*4;
    if(d[i]<-extra){first=-1;continue}
    const delta=Math.max(Math.abs(p[j]-r-x*dr),Math.abs(p[j+1]-g-x*dg),Math.abs(p[j+2]-b-x*db));
    if(delta<tol&&p[j+3]>=250){
     if(first<0)first=x;
     if(d[i]<-.011*H){fg[i]=1e8;bg[i]=0;range[i]=0}
    }else{
     if(first>=0){
      const padding=Math.ceil(H*.004),midIndex=(first+x)>>1;
      const mark=4*(y*w+midIndex);
      if(first>padding&&x<w-padding&&x-first<H*.08&&x-first>=2&&
        (t>.535||Math.abs(midIndex-cx)<H*.115)&&
        difference(p,mark,4*(y*w+first-padding))>(gray?16:36)&&
        difference(p,mark,4*(y*w+x+padding-1))>(gray?16:36)){
       for(let xx=first;xx<x;xx++){
        const a=y*w+xx;fg[a]=1e8;bg[a]=0;range[a]=0
       }
      }
      first=-1
     }
     if(delta>tol+(gray?19:65)&&(t<.944||d[i]>0||delta>80)){
      fg[i]=0;bg[i]=1e8;range[i]=0
     }else if(t<.925&&d[i]<0&&delta>tol){
      fg[i]=bg[i]=1e8;range[i]=1
     }
    }
   }
  }
  return true
 }

 // Fill isolated pinholes in pale clothing without bridging the ankles
 // or the longer slits between torso, sleeves and bag handles.
 function heal(a,w,h,H){
  const seen=new Uint8Array(a.length);
  const queue=new Int32Array(a.length);
  const maxArea=.00063*H*H;
  for(let i=0;i<a.length;i++)if(!seen[i]&&a[i]<100){
   let x0=w,y0=h,x1=0,y1=0;
   let head=0,tail=1;queue[0]=i;seen[i]=1;
   while(head<tail){
    const cur=queue[head++],x=cur%w,y=cur/w|0;
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
    for(let k=0;k<4;k++){
     const step=k===0?-1:k===1?1:k===2?-w:w,cell=cur+step;
     if(!seen[cell]&&a[cell]<100){seen[cell]=1;queue[tail++]=cell}
    }
   }
   if(tail<maxArea&&y1-y0<H*.035&&x1-x0<H*.044){
    for(let j=0;j<tail;j++)a[queue[j]]=255
   }
  }
 }
 function refine(p,mask,w,h,H,cx,top,pt,k){
  const d=distance(mask,w,h),n=w*h,fg=new Float32Array(n),bg=new Float32Array(n),range=new Uint8Array(n);
  for(let i=0;i<n;i++){
   const y=i/w|0, t=(y-top)/H;
   const x=i%w,dx=Math.abs(x-cx)/H;
   let hole=t>.495&&Math.abs(x-k*mid(pt.leftAnkle.x,pt.rightAnkle.x))<H*.026;
   if(t>.25&&t<.55&&dx>.055&&dx<.124){
    const side=x>cx?'left':'right';
    const elbow=pt[side+'Elbow'],hand=pt[side+'Wrist'];
    const outer=elbow.x+(hand.x-elbow.x)*clamp((y/k-elbow.y)/(hand.y-elbow.y),0,1);
    const maxOffset=Math.abs(outer*k-cx)/H;
    hole=dx<maxOffset-.011&&dx>maxOffset-.052;
   }
   const radius=(t>.92?.008:t<.16?.016:.012)*H;
   const core=hole?.042*H:radius;
   const v=d[i],near=v>-radius*1.4&&v<core;
   fg[i]=v>=core?0:1e8;
   bg[i]=v<=-radius*1.4?0:1e8;
   if(near)range[i]=1
  }
  if(!studio(p,w,h,H,top,d,fg,bg,range,cx))openings(p,d,w,h,H,cx,top,fg,bg,range);
  propagate(p,w,h,fg,bg,range);
  const alpha=new Uint8ClampedArray(n);
  for(let i=0;i<n;i++){
   if(!range[i]){alpha[i]=fg[i]===0?255:0;continue}
   const a=fg[i],b=bg[i],prior=clamp(d[i]*80/H,-1,1);
   const q=(b-a+prior*3-6)/(a+b+3);
   alpha[i]=clamp(q*2.1+.5,0,1)*255;
  }
  heal(alpha,w,h,H);
  // Small area antialiasing only on the final contour, leaving skin,
  // texture, and facial pixels untouched in the interior.
  for(let i=0;i<n;i++){
   if(i<w+1||i>n-w-2){p[i*4+3]=0;continue}
   const a=alpha[i],l=alpha[i-1],r=alpha[i+1],u=alpha[i-w],v=alpha[i+w];
   const ii=i*4;
   p[ii+3]=(a*6+l+r+u+v)*.1
  }
  return p
 }
 function box(p,w,h){
  const rows=new Uint16Array(h),cols=new Uint16Array(w);
  let minY=h,maxY=0,minX=w,maxX=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(p[(y*w+x)*4+3]>115){rows[y]++;cols[x]++}
  }
  for(let y=0;y<h;y++)if(rows[y]>3){minY=Math.min(minY,y);maxY=y+1}
  for(let x=0;x<w;x++)if(cols[x]>3){minX=Math.min(minX,x);maxX=x+1}
  return {minX,maxX,minY,maxY}
 }
 async function prepare(im){
  let pose;
  try{pose=await Posture.scan(im)}catch(e){
   if(e?.message?.includes("WebGL"))throw e;
   fail()
  }
  const {points:pt,width,height,top,bottom,mask}=pose;
  const k=Math.min(1,2048/height,1536/width);
  const w=Math.round(width*k),h=Math.round(height*k),H=(bottom-top)*k;
  const hip=mid(pt.leftHip.x,pt.rightHip.x),shoulders=mid(pt.leftShoulder.x,pt.rightShoulder.x);
  const cx=k*mid(hip,shoulders);
  const c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(mask,0,0,w,h);
  const m=g.getImageData(0,0,w,h);
  g.clearRect(0,0,w,h);
  g.drawImage(im,0,0,w,h);
  const pixels=g.getImageData(0,0,w,h);
  refine(pixels.data,m.data,w,h,H,cx,top*k,pt,k);
  g.putImageData(pixels,0,0);
  const {minX,maxX,minY,maxY}=box(pixels.data,w,h);
  if(Math.abs(minY-top*k)>.03*H||Math.abs(maxY-bottom*k)>.035*H||maxX-minX<.09*H)fail();
  const image=canvas(880,2048),ctx=image.getContext('2d');
  const scale=1998/(maxY-minY),sx=Math.min(scale,876/(maxX-minX));
  if(sx<scale*.94)throw Error("生成的人物姿态过宽，请重新生成自然站立的全身照。");
  const middle=clamp(cx,maxX-438/sx,minX+438/sx);
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(c,-middle*sx+440,30-minY*scale,w*sx,h*scale);
  return image
 }
 return {prepare}
})();
