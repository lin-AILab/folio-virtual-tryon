'use strict';
/* Local portrait construction. Only measured coordinates, proportions and
 * palette swatches survive extraction. No source pixels are used to draw. */
window.ModelPortrait=(()=>{
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
 const mix=(a,b,k)=>a+(b-a)*k;
 const quant=(a,q=.5)=>a[Math.floor((a.length-1)*q)];
 const rnd=n=>Math.round(n*100)/100;
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
 const hex=v=>'#'+v.map(n=>Math.round(clamp(n,0,255)).toString(16).padStart(2,'0')).join('');
 const tint=(a,b,k)=>{const y=rgb(b);return hex(rgb(a).map((x,i)=>mix(x,y[i],k)))};
 const gray=([r,g,b])=>r*.28+g*.58+b*.14;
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
 async function extract(image,male=false){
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
   const p=await attempt(false)||await attempt(true);
   if(!p)throw Error('没有找到清晰的人脸，请换用光线均匀、正对镜头的全身照。');
   const a=mean(p.slice(36,42)),b=mean(p.slice(42,48)),[cx,cy]=mean([a,b]);
   const rot=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(rot),s=Math.sin(rot);
   const w=Math.hypot(p[16][0]-p[0][0],p[16][1]-p[0][1]);
   if(w<27||Math.abs(rot)>.48||Math.abs(p[30][0]-cx)>.25*w)
    throw Error('面部太小或偏转较多，请上传正面清晰的单人全身照。');
   const unit=w/100;
   const pts=p.map(([x,y])=>[rnd(((x-cx)*c+(y-cy)*s)/unit),rnd(((y-cy)*c-(x-cx)*s)/unit)]);
   // Only use a local neighbourhood to estimate hair and skin swatches.
   const sw=work.width,sh=work.height,data=g.getImageData(0,0,sw,sh).data;
   function pixel(x,y){
     const i=Math.round(cx+(x*c-y*s)*unit),j=Math.round(cy+(y*c+x*s)*unit);
     if(i<0||i>=sw||j<0||j>=sh)return;
     const k=(j*sw+i)*4;return data[k+3]>110?[data[k],data[k+1],data[k+2]]:null;
   }
   function block(x,y,rx,ry=rx,step=2){
     const v=[];
     for(let xx=x-rx;xx<=x+rx;xx+=step)for(let yy=y-ry;yy<=y+ry;yy+=step){
       const q=pixel(xx,yy);if(q)v.push(q)
     }
     return v
   }
   const color=(list,q=.5,fallback=[165,120,94])=>quant(list.sort((a,b)=>gray(a)-gray(b)),q)||fallback;
   const chin=pts[8][1];
   const cheeks=[...block(-25,chin*.31,10,7),...block(25,chin*.31,10,7),...block(0,-25,9,6)];
   const sk=color(cheeks,.53);
   const skin=tint(hex(sk),'#ffd8c0',.06);
   const lips=mean([pts[51],pts[57]]);
   const lip=color(block(lips[0],lips[1],6,4,1),.48,sk);
   const irises=[...block(-22,0,3,2,1),...block(22,0,3,2,1)];
   const iris=hex(color(irises,.21,[50,36,32]));
   const hairArea=block(0,-66,32,12);
   const hairColor=color(hairArea,.43,[56,40,38]);
   const hair=tint(hex(hairColor),'#2a2020',.12);
   const dist=(v,q)=>Math.hypot(v[0]-q[0],v[1]-q[1],v[2]-q[2]);
   const hairLike=v=>v&&(dist(v,hairColor)<Math.max(35,.36*dist(sk,hairColor))||gray(v)<Math.min(gray(sk)*.52,gray(hairColor)*.92));
   const portion=(x,y,rx,ry)=>{const v=block(x,y,rx,ry);return v.length?v.filter(hairLike).length/v.length:0};
   let roof=-72;
   for(let y=-74;y>-124;y-=2){
     if(portion(0,y,20,2)<.22)break;
     roof=y
   }
   if(roof<-120||roof>-78)roof=male?-94:-98;
   const fall=side=>{
     let end=25;
     for(let y=24,miss=0;y<=295;y+=9){
       const range=portion(side*(57+Math.max(0,y-65)*.085),y,21,5);
       if(range>.23){miss=0;end=y}else if(++miss>2)break;
     }
     return end
   };
   const left=fall(-1),right=fall(1);
   const fringe=portion(0,-33,26,7);
   const mass=[-1,1].map(d=>portion(d*61,-15,14,28));
   let partX=0,peak=-Infinity;
   for(let x=-28;x<=28;x+=3){
     const light=gray(color(block(x,roof*.61,3,11),.71))-.11*Math.abs(x);
     if(light>peak){partX=x;peak=light}
   }
   const result={male:!!male,skin,cx:rnd(cx/ratio),cy:rnd(cy/ratio),width:rnd(w/ratio),
     crown:Math.max(0,rnd((cy+roof*unit)/ratio)),chin:rnd(p[8][1]/ratio),
     pts,roof,hair,iris,lip:hex(lip),left,right,partX,fringe:rnd(fringe),mass:mass.map(rnd)};
   work.width=0;
   return result
 }
 function draw(g,F,cx,top,height,layer='front'){
   if(!F?.pts||!Number.isFinite(height)||height<=0)return;
   const p=F.pts,m=F.male,s=F.skin,c=clamp(p[8][1],60,89),roof=F.roof||-96;
   const W=height/(c-roof),scaleX=W;
   g.save();g.translate(cx,top-roof*W);g.scale(scaleX,W);g.lineJoin='round';g.lineCap='round';
   const ink=(d,color,width=0)=>{const path=typeof d==='string'?new Path2D(d):d;
     if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke(path)}
     else{g.fillStyle=color;g.fill(path)}
   };
   const grad=(x1,y1,x2,y2,list)=>{
     const a=g.createLinearGradient(x1,y1,x2,y2);
     list.forEach((v,i)=>a.addColorStop(i/(list.length-1),v));return a
   };
   const oval=(x,y,r,h,color,angle=0)=>{
     g.beginPath();g.ellipse(x,y,r,h,angle,0,Math.PI*2);g.fillStyle=color;g.fill();
   };
   const glow=(x,y,r,h,col,alpha,angle=0)=>{
     g.save();g.translate(x,y);g.rotate(angle);g.scale(r,h);
     const a=g.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,col);a.addColorStop(1,col+'00');
     g.globalAlpha*=alpha;g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
   };
   const shade=tint(s,'#722e26',.47),dark=tint(s,'#3f171c',.68),light=tint(s,'#fff6ed',.7);
   const hair=F.hair,deep=tint(hair,'#0d0a10',.46),topHair=tint(hair,'#bfa89c',.29);
   const brow=tint(hair,'#66382d',.24);
   const sides=[-1,1];
   const longHair=m?Math.min(F.left,F.right)<100&&Math.max(F.left,F.right)>165:Math.max(F.left,F.right)>92;
   const length=longHair?clamp(Math.max(F.left,F.right),130,283):m?27:clamp(Math.max(F.left,F.right)+15,40,108);
   const fringe=clamp(F.fringe);
   const part=clamp(F.partX*.58,-16,16);
   const midtone=tint(hair,topHair,.4);
   const jaw=[];
   for(let i=0;i<=16;i++){
     const a=p[i],b=p[16-i],offset=(a[0]-b[0])/2;
     jaw.push([mix(offset,a[0],.15)*(1+(m?.04:-.018)*Math.sin(i*Math.PI/16)),mix(a[1],b[1],.37)])
   }
   function contour(){
     const q=new Path2D();
     q.moveTo(...jaw[0]);
     for(let i=1;i<16;i++)q.quadraticCurveTo(...jaw[i],...mean([jaw[i],jaw[i+1]]));
     q.lineTo(...jaw[16]);q.bezierCurveTo(55,-46,33,-70,0,-70);q.bezierCurveTo(-33,-70,-55,-46,...jaw[0]);
     return q
   }
   function ears(){
     for(const d of sides){
       g.save();g.scale(d,1);
       ink('M43 3 C54 -10 66 -7 59 11 C56 22 53 29 46 30 Q43 30 42 26 Z',grad(43,16,61,12,[dark,s,tint(s,light,.42),shade]));
       ink('M48 4 C53 -3 61 -5 58 7 Q57 -1 53 2 Q54 4 50 8 Q57 6 53 13 L48 21 Z',shade+'bd');
       glow(50,12,5,8,dark,.47);
       g.restore()
     }
   }
   function complexion(){
     const face=contour();
     ink(face,grad(-51,1,51,-5,[shade,tint(s,shade,.19),tint(s,light,.22),tint(s,light,.15),s,tint(s,shade,.33),shade]));
     g.save();g.clip(face);
     glow(-8,1,62,79,light,.32);
     glow(-4,-38,45,47,light,.38);
     glow(6,c-12,39,12,dark,.14);
     glow(-2,c-9,20,8,light,.66);
     for(const d of sides){
       glow(d*34,21,25,17,m?'#b76751':'#ec7172',m?.14:.24,-.32*d);
       glow(d*24,9,24,8,'#913c2b',.13,-.1*d);
       glow(d*30,13,17,7,light,m?.22:.39,-.26*d);
       glow(43*d,33,12,30,shade,.52,.35*d);
       glow(d*19,-6,22,12,dark,m?.40:.29,-.1*d);
       glow(d*25,-11,23,7,light,.23,-.09*d);
       glow(d*10,-3,7,14,dark,.15,.24*d);
       glow(d*42,36,14,21,shade,m?.30:.11,.53*d);
       glow(d*45,-17,12,34,dark,.46,-.29*d)
     }
     ink(face,shade+'8d',1.2);
     g.restore()
   }
   function eye(d){
     const pts=d<0?p.slice(36,42):p.slice(42,48);
     const [x,y]=mean(pts),span=Math.hypot(pts[3][0]-pts[0][0],pts[3][1]-pts[0][1]);
     const aperture=clamp((pts[4][1]+pts[5][1]-pts[1][1]-pts[2][1])/2,2.6,8.4);
     const tilt=clamp(Math.atan2(pts[3][1]-pts[0][1],pts[3][0]-pts[0][0]),-.26,.26);
     const br=(d<0?p.slice(17,22).reverse():p.slice(22,27)).map(([u,v])=>[(u-x)*d,v-y]);
     g.save();
     g.translate(x,y);g.scale(d,1);
     const B=br[0],A=br[2],T=br[4],z=m?4.45:3.2;
     if(m){B[1]+=.8;A[1]+=1;T[1]-=1}
     ink('M'+B[0]+' '+(B[1]+z*.46)+' Q'+(A[0]-3)+' '+(A[1]-z*1.27)+' '+(A[0]+4)+' '+(A[1]-z*.6)+
       ' Q'+br[3][0]+' '+(br[3][1]-z*.64)+' '+(T[0]+2.6)+' '+(T[1]+.6)+
       ' Q'+(T[0]-5)+' '+(A[1]+.1)+' '+(A[0]+3)+' '+(A[1]+z*.31)+
       ' Q'+A[0]+' '+(A[1]+z*.28)+' '+B[0]+' '+(B[1]+z*.87),grad(B[0],0,T[0],0,[brow+'70',brow+'dc',brow+'fa',brow+'7c']));
     for(let i=0;i<5;i++){
       const k=B[0]+i*1.27;
       ink('M'+k+' '+(B[1]+z*.86-i*.32)+' q 1 -3 4 -4',brow+'95',.38)
     }
     g.rotate(tilt*d);
     g.scale(clamp(span/19,.8,1.18),clamp(aperture/(m?6.8:6),.72,1.30));
     glow(0,-2,19,9,'#783a30',m?.36:.24);
     glow(0,4,11,3,light,.68);
     const shape='M-10.6 1 C-6.6 -5.5 3.3 -6 11 -.7 C6 3.7 -4.2 5 -10.6 1Z';
     ink(shape,grad(0,-5,0,4,['#875a52','#d6b6a4','#ffede0','#fcf0df']));
     g.save();g.clip(new Path2D(shape));
     g.scale(d,1);
     const iris=tint(F.iris,'#392122',.35);
     oval(0,-.3,4.95,5.7,grad(0,-3,0,4,['#171017',iris,tint(iris,'#a96946',.43)]));
     oval(0,-1,3,3.6,'#160e14');oval(-1.4,-1.73,1.1,.96,'#fffaf6ee');
     oval(1.62,1.58,.62,.5,'#f8d5acb0');
     g.restore();
     ink('M-10.6 1 C-7.7 -4.4 1 -6.7 8 -3.4 Q11 -1.8 14.3 -3.7 Q12 -1.2 10.3 -.2 C5 -4.2 -4 -5.4 -10.6 1',deep);
     ink('M-10.7 .9 Q-3 -8.5 10.9 -.7',brow,m?.65:.96);
     ink('M-9 2 Q-1 5.8 9 1',dark+'a9',.58);
     ink('M-8 -2 Q-1 -10 9 -4',dark+'90',.68);
     ink('M-7 5 Q-1 7 6 4',shade+'88',.65);
     if(!m)for(let i=0;i<4;i++)ink('M'+(5+i*1.3)+' '+(-3+i*.35)+'q 2 -.25 3 -2',deep+'b1',.51);
     g.restore()
   }
   function nose(){
     const x=clamp(p[30][0],-4,4),h=clamp(p[33][1],23,42),w=clamp((p[35][0]-p[31][0])/18,.72,1.32);
     g.save();g.translate(x,0);g.scale(w,h/34);
     glow(-7,17,6,19,shade,.51,.15);glow(8,16,6,20,shade,.43,-.18);
     glow(0,12,5,20,light,.66);glow(-.8,27,7,4.3,light,.86);
     glow(0,34.5,12,4.1,shade,.71);glow(0,36.8,3,6,shade,.24);
     for(const d of sides){
       g.save();g.scale(d,1);
       glow(9.2,29,3.8,5.5,shade,.67);
       glow(7.9,29,2.9,2.7,light,.58);
       ink('M3 33 Q5.7 29.4 8 32 Q6 33.4 3 33',dark);
       ink('M9 32 Q12 30 9.2 26',shade+'c0',.56);g.restore()
     }
     glow(-1.4,26,3.5,2.4,'#fff3e9',.65);
     ink('M-3 33.5 Q0 36 3 33.4',shade+'ad',.45);
     g.restore();
   }
   function lips(){
      const d=p[54][0]-p[48][0],x=clamp((p[48][0]+p[54][0])*.5,-3,3),y=mean(p.slice(60,68))[1];
      g.save();g.translate(x,y);
      g.scale(clamp(d/32,.73,1.34),clamp((p[57][1]-p[51][1])/(m?14:12),.7,1.35));
      const pink=tint(F.lip,m?'#ac6557':'#d36b69',.30),lip=tint(pink,'#6c272a',.44);
      const sep=clamp((p[66][1]-p[62][1])*.53,0,4.4);
      const smile=clamp((p[48][1]+p[54][1])*.5-y,-5,1.8);
      glow(0,8,13,3.2,dark,.39);glow(0,-6,11,3.5,light,.65);
      const left='M-16 '+smile, right='16 '+smile;
      ink(left+' C-9 -2.1 -6 -7 -1 -4.5 C4.4 -6.4 9.3 -2.8 '+right+' Q0 6 -16 '+smile,grad(0,-6,0,1,[pink,lip]));
      ink(left+' C-11 9 10 10 '+right+' Q0 1 -16 '+smile,grad(0,0,0,8,[lip,pink,tint(pink,light,.29),pink]));
      ink(left+' Q0 '+(-sep-.5)+' '+right+' Q0 '+(sep+1)+' -16 '+smile,tint(lip,'#3b171c',.56));
      if(sep>2.2)ink('M-11 -.45 Q0 -2 11 -.5 Q0 3 -11 -.45',tint(light,'#f8ebe6',.42));
      glow(-3,4,6,1.2,light,m?.43:.63);
      oval(-15.5,smile,.85,.76,lip);oval(15.5,smile,.85,.76,lip);g.restore()
   }
   function nape(){
     const bottom=Math.max(length,43);
     const spread=longHair?95:m?51:67;
     const d='M0 '+roof+' C-44 '+roof+' -65 -51 -69 2 S'+(-spread)+' '+(bottom*.72)+' '+(-spread*.75)+' '+bottom+
      ' Q0 '+(bottom*.82)+' '+(spread*.86)+' '+bottom+' C'+spread+' '+(bottom*.72)+' 70 40 69 1 Q62 '+roof+' 0 '+roof;
     if(m&&!longHair){
       ink('M-48 23 Q-70 -13 -58 -54 Q-41 -95 0 -90 Q49 -96 59 -48 Q67 -13 48 23 L42 -10 L-42 -10 Z',deep);return
     }
     ink(d,grad(-spread,0,spread,0,[midtone,deep,tint(deep,'#000000',.45),deep,midtone]));
     for(const side of sides){
       g.save();g.scale(side,1);
       for(let i=0;i<21;i++){
         const end=spread*(.47+i/42),depth=bottom*(.83+.18*Math.sin(i*2.5));
         ink('M'+(46+i*.9)+' -20 C'+(42+i*1.6)+' 38 '+(end+3)+' '+(depth*.7)+' '+end+' '+depth,i%3?topHair+'38':deep+'73',i%4?.56:2)
       }
       g.restore()
     }
   }
   function cascade(side){
     // Shoulder-length and long locks are tapered independently on each side.
     const falls=side<0?F.left:F.right;
     if(falls<118||!longHair)return;
     g.save();g.scale(side,1);
     const L=clamp(falls,109,276),k=L/280;
     const edge=55+39*k,tip=53+23*k;
     const d='M51 -46 C69 -18 70 30 75 '+(k*82)+' C'+(edge+15)+' '+(k*151)+' '+(edge+35)+' '+(k*242)+' '+tip+' '+L+
       ' C'+(tip+16)+' '+(k*220)+' '+(edge-40)+' '+(k*160)+' 52 76 Q41 22 51 -46Z';
     ink(d,grad(50,0,edge+25,0,[deep,hair,midtone,hair,deep]));
     for(let i=0;i<42;i++){
       const v=i/41,t=Math.sin(i*5.8);
       const start=48+v*20,apex=edge-3+v*42+t*5;
       const end=tip+(v-.5)*20+4*t;
       const path='M'+start+' -9 C'+start+' '+(k*138)+' '+(apex+20*v)+' '+(k*200)+' '+end+' '+(L-9+t*12);
       const glint=grad(0,0,0,L,[hair+'30',topHair+'6c',deep+'55',topHair+'62',deep+'80']);
       ink(path,i%3===0?deep+'90':glint,i%6===0?1.46:.55)
     }
     g.restore()
   }
   function parted(){
     for(const side of sides){
       const k=side<0?F.mass[0]:F.mass[1];
       const p=part*side,h=roof,volume=65+k*7;
       cascade(side);
       g.save();g.scale(side,1);
       const start=p-1.3;
       const d='M'+start+' -50 C'+(p+9)+' -56 44 -21 51 12 Q'+(54+k*6)+' 43 68 59 C'+(71+k*5)+' 47 '+volume+' -8 '+(volume-5)+' -35 C'+(volume-16)+' '+(h+6)+' '+(p+17)+' '+(h-6)+' '+p+' '+(h+6)+' C'+(p-5)+' '+(h+22)+' '+(p+3)+' -61 '+start+' -50 Z';
       ink(d,grad(12,-86,41,28,[midtone,hair,deep,midtone,hair]));
       for(let i=0;i<36;i++){
         const f=i/35,noise=Math.cos(i*3.63);
         const x=51+f*18;
         const y=-50+f*(h+57)+Math.sin(i*2.15)*1.6;
         const strand='M'+(p+1)+' '+y+' C'+(p+11+f*26)+' '+(y-8-6*f)+' '+(x-5+5*noise)+' '+(-28-f*34)+' '+x+' '+(11+14*noise)+' Q'+(x+1)+' 33 '+(x+6+2*noise)+' '+(53+noise*13);
         const gloss=grad(16,h,44,10,[deep+'50',topHair+'70',hair+'50',topHair+'83',deep+'88']);
         ink(strand,i%3?gloss:hair+'b0',i%7===0?1.2:.5);
       }
       for(let n=0;n<8;n++){
         const x=50+Math.cos(n*2.2)*4;
         ink('M'+p+' -51 C'+(p+26)+' -60 44 -14 '+x+' '+(n*4)+' Q'+(x+1)+' 51 '+(x-6+n*2)+' '+(64+9*Math.sin(n)),deep+'5f',.46);
       }
       g.restore()
     }
     glow(part,-65,3,29,deep,.29);
     if(fringe>.5){
       for(let i=0;i<30;i++){
         const t=i/29,x=43*(t*2-1);
         ink('M'+part+' -72 Q'+x+' -68 '+(x*1.07)+' '+(-15-5*Math.cos(i*1.3)-Math.abs(x)*.12),i%4?hair:midtone,i%5?3.8:2.6)
       }
     }
   }
   function shortHair(){
     const side=part>=0?1:-1;
     g.save();g.scale(side,1);
     const h=roof,p=Math.abs(part)+4;
     g.scale(1,-h/94);
     const darkHair=grad(0,-92,0,4,[midtone,hair,deep,midtone,deep]);
     ink('M-49 12 Q-49 -5 -61 -20 Q-64 -24 -65 -34 Q-71 -42 -60 -52 Q-64 -59 -48 -67 Q-30 -75 -23 -83 Q3 -97 13 -84 Q28 -92 41 -78 Q52 -77 57 -65 Q70 -48 64 -37 Q66 -28 54 -14 Q52 0 47 12 Q48 -32 31 -41 Q6 -55 -22 -43 Q-43 -35 -49 12Z',darkHair);
     const drop=clamp(fringe*28+1,2,19);
     const swish=(x,y,a,b,c,d,u,v,angle,tone)=>{
       const path='M'+x+' '+y+' C'+a+' '+b+' '+c+' '+d+' '+u+' '+v+
          ' C'+(c-.5*angle)+' '+(d+angle)+' '+(a-6)+' '+(b+angle*1.45)+' '+(x-3)+' '+(y+angle*.46)+'Z';
       ink(path,grad(x,y,u,v,[deep,tone,hair,midtone,deep]));
       for(let j=0;j<5;j++){
         const n=j*.18*angle;
         ink('M'+(x-1+n*.23)+' '+(y+n*.38)+' C'+(a-n*.74)+' '+(b+n)+' '+(c+Math.sin(j*2.3)*2)+' '+(d+n)+' '+(u+Math.sin(j)*3)+' '+(v+n*.25),j%2?topHair+'68':deep+'94',.42+j*.12)
       }
     };
     for(const sign of sides){
       g.save();g.scale(sign,1);
       const root=sign*p;
       for(let i=0;i<11;i++){
         const t=i*.10,r=Math.sin(i*8+sign);
         swish(root+5*r,-56-23*t,23+13*t,-69-29*t,38+9*t,-3-46*t,62+4*r,-30-21*t+14*Math.cos(i*1.68+sign),14,midtone)
       }
       g.restore()
     }
     swish(p,-64,-16,-105,-46,-46,-67,-53,17,topHair);
     swish(p+2,-70,-11,-101,-35,-79,-54,-63,14,midtone);
     swish(p-2,-65,18,-97,47,-69,60,-69,12,midtone);
     swish(p+9,-63,33,-84,54,-37,67,-51,18,midtone);
     swish(p,-59,-14,-86,-32,-12,-59,-40,22,midtone);
     swish(p-1,-61,-23,-70,-11,-15,-44,-29,17,midtone);
     if(fringe>.09){
       const y=-29+drop;
       swish(p+3,-53,-25,-71,-3,y+8,-39,y,14,midtone);
       swish(p-3,-55,-27,-50,1,y-6,-23,y+1,8,midtone);
       ink('M'+p+' -55 C-12 -66 2 -19 -20 '+(y+2),deep+'ad',1.1)
     }
     g.restore()
   }
   if(layer==='back')nape();
   else{
     ears();complexion();
     for(const side of sides)eye(side);
     nose();lips();
     if(m&&!longHair)shortHair();else parted()
   }
   g.restore()
 }
 return {extract,draw}
})();
