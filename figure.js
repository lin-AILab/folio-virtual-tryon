'use strict';
// Measured frontal surface, textured from the subject and garment samples.
const Figure=(()=>{
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(x,y,t)=>x+(y-x)*t;
 const mean=(a,b)=>(a+b)/2;
 function capture(pose,face,material){
  const {width,height,mask,points:p,top,bottom}=pose,H=bottom-top;
  const avg=name=>mean(p['left'+name].y,p['right'+name].y),level=name=>(avg(name)-top)/H;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const span=(a,b)=>mean(...['left','right'].map(s=>dist(p[s+a],p[s+b])))/H;
  if(!Number.isFinite(face?.cx)||dist({x:face.cx,y:face.cy},p.nose)>.078*H)
    throw Error('面部和身体位置不一致，请选择只有一人、面部清晰的正面全身照。');
  const arm=span('Shoulder','Elbow')+span('Elbow','Wrist');
  const up=span('Hip','Knee'),low=span('Knee','Ankle');
  // Mask widths only adjust limb taper. Loose clothes must not overwrite
  // the user's tape measurements. Neither the mask nor the joints persist.
  let taper=1;
  if(mask){
   const w=mask.width,h=mask.height,alpha=mask.getContext('2d').getImageData(0,0,w,h).data;
   const widthAt=t=>{
    const y=clamp(Math.round(mix(avg('Knee'),avg('Ankle'),t)*h/height),2,h-3);
    let hits=0;
    for(let j=y-2;j<=y+2;j++)for(let i=0;i<w;i++)if(alpha[(j*w+i)*4+3]>145)hits++;
    return hits/(5*H*w/width)
   };
   taper=clamp((widthAt(.32)*.7+widthAt(.68)*.3)/.118,.82,1.2);
  }
  const shoulder=clamp(level('Shoulder'),.153,.213);
  return {
   face,material,head:clamp((face.chin-face.crown)/H,.115,.157),shoulder,
   arm:clamp(arm,.30,.385),upper:clamp(up/(up+low),.438,.552),
   slope:clamp((p.leftShoulder.y-p.rightShoulder.y)/H,-.025,.025),
   hips:clamp(level('Hip'),.434,.548),taper,
   stance:clamp(Math.abs(p.leftAnkle.x-p.rightAnkle.x)/H,.047,.129),
   forearm:clamp(span('Elbow','Wrist')/arm,.407,.515)
  }
 }
 const X=220,sole=1014,top=15,H=sole-top;
 // Radius of an elliptical section with a measured perimeter and depth ratio.
 function radius(girth,k){
  return girth/(Math.PI*(3*(1+k)-Math.sqrt((3+k)*(1+3*k))))
 }
 function dimensions({values,gender:male,params:p}){
  const [height,shoulders,chest,waist,hip,inseam]=values,cm=H/height;
  const head=H*(.85*p.head+.15*22.2/height);
  const chin=top+head;
  const neck=clamp(head*(male?.188:.164),19,30);
  const shoulder=clamp(top+p.shoulder*H,chin+31,chin+(male?48:56));
  const foot=sole-43,leg=clamp(inseam*cm,.355*H,.545*H),crotch=sole-leg-13;
  const bust=shoulder+(crotch-shoulder)*.277;
  const belt=shoulder+(crotch-shoulder)*.59;
  const seat=clamp((top+p.hips*H)*.38+(crotch-43)*.62,belt+34,crotch-20);
  const knee=crotch+(foot-crotch)*p.upper;
  const chestR=radius(chest*cm,male?.73:.78),hipR=radius(hip*cm,.72),waistR=radius(waist*cm,.75);
  const shoulderR=shoulders*cm/2;
  const squeeze=Math.min(1,151/Math.max(chestR,hipR,waistR,shoulderR));
  const A=shoulderR*squeeze,B=chestR*squeeze,C=waistR*squeeze,D=hipR*squeeze;
  const wrist=clamp(shoulder+p.arm*H,belt+65,Math.min(crotch+45,628)),elbow=wrist-(wrist-shoulder)*p.forearm;
  const armX=Math.min(179,Math.max(D+24,B+27,C+29,A+18));
  const ankleX=clamp(p.stance*H*.26+D*.18,30,55);
  const armR=clamp(14.4+B*.123,20,32);
  return {male,head,chin,neck,shoulder,bust,belt,seat,crotch,knee,foot,A,B,C,D,wrist,elbow,armX,armR,ankleX,p}
 }
 const limb=SkinSurface.project;
 function limbs(g,d,skin,armStart,legStart,boots){
  const {crotch,foot,knee,shoulder,elbow,wrist,armX,armR,ankleX,A,D,p}=d;
  for(const s of [-1,1]){
   const leg=p.material.legs[+(s>0)],arm=p.material.arms[+(s>0)];
   const joint=X+s*armX,ax=X+s*ankleX,kx=X+s*mix(D*.46,ankleX,.46);
   if(legStart){
    g.save();g.beginPath();g.rect(0,legStart,440,boots?knee+24-legStart:1030-legStart);g.clip();
    const calf=clamp((20+D*.075)*p.taper,19,34),thigh=D*.49;
    limb(g,leg,[
     [X+s*D*.485,crotch-57,thigh],[X+s*D*.49,crotch+4,thigh],
     [X+s*D*.46,mix(crotch,knee,.34),thigh*.87],[kx,knee-24,calf*.91],[kx,knee,calf*.85],
     [mix(kx,ax,.3),mix(knee,foot,.27),calf*1.12],[mix(kx,ax,.55),mix(knee,foot,.52),calf*.87],
     [ax,foot-18,calf*.50],[ax,foot+21,calf*.64]
    ]);
    if(!boots){
     g.save();g.translate(ax,foot+12);g.scale(s,1);
     limb(g,leg,[[0,-17,13],[0,3,15],[4,16,19],[4,22,15]]);g.restore()
    }
    g.restore()
   }
   if(armStart){g.save();g.beginPath();g.rect(0,armStart,440,1024);g.clip();
    if(armStart>=wrist-105){
     limb(g,arm,[[joint,armStart-1,9.8],[joint,armStart+8,10.2],[joint,wrist,9.4],[joint,wrist+4,9.4]]);
    }else limb(g,arm,[
    [X+s*(A-19),shoulder+1,12],[X+s*(A-15),shoulder+7,armR*.8],[X+s*(A-12),shoulder+15,armR*.91],
    [X+s*(A-7),shoulder+55,armR*.91],[mix(X+s*(A-3),joint,.71),elbow-40,armR*.76],
    [mix(X+s*A,joint,.84),elbow,armR*.73],[mix(X+s*A,joint,.9),elbow+29,armR*.77],
    [joint,wrist-18,12.8],[joint,wrist+6,11]
   ]);g.restore()}
  }
 }
 function torso(g,d,skin,broad,midriff){
  const {neck,shoulder,chin,A,B,C,D,bust,belt,seat,crotch}=d;
  const cap=broad?A:neck+9;
  const sect=[[X,chin-26,neck*.95],[X,chin+10,neck],[X,shoulder-21,neck+3],[X,shoulder-14,neck+(cap-neck)*.33],[X,shoulder-5,cap-12],[X,shoulder,cap-4],[X,shoulder+7,cap-1],[X,shoulder+21,cap-4],[X,shoulder+33,cap-8],[X,bust,midriff?B*.79:cap*.75],[X,belt,C*.86],[X,seat,D*.95],[X,crotch-10,D*.93]];
  limb(g,d.p.material.torso,sect);
  g.save();g.beginPath();g.ellipse(X,chin-8,neck,28,0,0,Math.PI*2);g.clip();
  const shade=g.createLinearGradient(0,chin-7,0,chin+20);
  shade.addColorStop(0,'#5c2a1488');shade.addColorStop(1,'#713b1600');
  g.fillStyle=shade;g.fillRect(0,0,440,chin+30);g.restore();
 }

 const cloth=new Map();
 function cutout(id){
  if(cloth.has(id))return cloth.get(id);
  const [sheet,,left,up,w,h]=pieceLayout[id];
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');
  g.drawImage(artSheets[sheet],left,up,w,h,0,0,w,h);
  const src=g.getImageData(0,0,w,h).data;
  // Register the opaque extent of each horizontal pattern line. This
  // removes different margins in the product photographs from sizing.
  const bounds=[];
  for(let y=0;y<h;y++){
   let l=w,r=0;
   for(let x=0;x<w;x++)if(src[(y*w+x)*4+3]>85){l=Math.min(l,x);r=x+1}
   bounds.push([l,r])
  }
  const result={c,w,h,bounds};
  if(cloth.size>28)cloth.delete(cloth.keys().next().value);
  cloth.set(id,result);return result
 }
 function place(g,id,x,y,w,h){
  const {c}=cutout(id);
  g.drawImage(c,x-w/2,y,w,h)
 }
 // Piecewise mappings preserve collars, hems, waistband and cuff positions.
 // Coordinates are [output height, texture row, half-width, panel radius].
 function drape(g,id,stops,split=0){
  const {c,w,h}=cutout(id);
  const center=w/2,inner=split*center;
  for(let i=1;i<stops.length;i++){
   const [y0,v0,w0,r0]=stops[i-1],[y1,v1,w1,r1]=stops[i];
   if(y1<=y0)continue;
   for(let j=Math.round(y0*2);j<Math.round(y1*2);j++){
    const t=clamp((j*.5-y0)/(y1-y0),0,1),textureY=mix(v0,v1,t)*(h-1);
    const section=mix(w0,w1,t);
    const dh=Math.min(h-textureY,Math.max(.5,(v1-v0)*h/(2*(y1-y0))));
    if(!split){
     g.drawImage(c,0,textureY,w,dh,X-section,j*.5,2*section,.525)
    }else{
     const radius=mix(r0,r1,t),rest=section-radius;
     g.drawImage(c,0,textureY,center-inner,dh,X-section,j*.5,rest+.04,.525);
     g.drawImage(c,center-inner,textureY,2*inner,dh,X-radius,j*.5,radius*2,.525);
     g.drawImage(c,center+inner,textureY,center-inner,dh,X+radius-.04,j*.5,rest+.04,.525)
    }
   }
  }
 }
 function lower(g,d,id){
  const {male,A,C,D,seat,belt,crotch,knee,foot,ankleX}=d;
  const base=belt-6;
  // Widths refer to the full texture box including its transparent corners.
  const skirt={
   19:[.64,.86,.67,1.32],20:[.69,.93,.65,1.05],21:[.70,.9,.67,1.11],
   29:[.66,.92,.67,1.30],31:[.84,1,.74,.91],
   221:[.61,.88,.68,1.21],228:[.38,.60,.914,1.55],229:[.36,.65,.835,1.57],
   230:[.71,.85,.91,1.14],224:[.81,.96,.63,1.03],225:[.79,.97,.63,1.04]
  }[id];
  if(skirt){
   const [a,b,ratio,hem]=skirt;
   const end=Math.max(crotch+46,ratio*sole),first=Math.min(seat,end-55);
   const mid=Math.min(.53,(first-base)/(end-base));
   const width=Math.min(200,D*hem+6);
   drape(g,id,[[base,0,(C+7)/a],[first,mid,(D+7)/b],[end,.999,width]]);
   return
  }
  const wide=[219,220,222,223,226,231,232,270,272,273,274,275,276,278].includes(id);
  const taper=[223,226,232,275,276].includes(id);
  const bend=taper?.45:.296;
  const side=id===223?1.88:[219,220,222,231,232].includes(id)?1.64:wide?1.4:1.20;
  const trouser=Math.max(D,ankleX+56);
  drape(g,id,[
   [base,0,Math.min(180,(C+11)*side)],
   [seat,.17,Math.min(182,(D+8)*(wide?1.37:1.17))],
   [crotch+20,bend,Math.min(180,(D+8)*(wide?1.27:1.16))],
   [knee,.635,trouser*(wide?1.21:1.03)],
   [foot+(wide?18:5),1,trouser*(wide?1.17:.98)]])
 }
 function shirt(g,d,id){
  const {male,neck,shoulder,bust,belt,seat,crotch,wrist,armX,armR,A,B,C,D}=d;
  const sleeveless=[204,208,213,214,264,266].includes(id),short=[28,203,205,209,217,255,261].includes(id);
  const exposed=id===16||id===212;
  const high=[17,41,215].includes(id),cropped=[203,204,205,209].includes(id);
  const loose=[30,40,41,42,201,202,207,210,211,215,216,217,218,255,256,257,258,259,261,262,263,265,267,291].includes(id);
  const opening=shoulder+(exposed?17:high?-33:-23);
  const a=A+armR*.62;
  if(sleeveless){
   const looseFit=[208,213,214,264,266].includes(id);
   const hem=cropped?belt-14:looseFit?belt+63:belt+12;
   drape(g,id,[[opening,0,A*(id===204?.87:1)],[bust,.39,(B+9)*(id===204?1.28:1.10)],[belt-25,.765,(C+9)*(looseFit?1.35:1.16)],[hem,1,looseFit?Math.max(D,C+18)+4:C+12]]);return
  }
  if(short){
   const end=cropped?belt-19:male?belt+58:belt+25;
   const s=[28,203].includes(id)?.56:.59;
   drape(g,id,[[opening,0,a*.88,a*.88*s],[shoulder+17,.145,a+20,(B+11)*1.08],
    [bust,.385,a+48,B+12],[mix(bust,end,.47),.6,a+35,B+6],[end,1,a+18,Math.min(a+14,(cropped?C+12:Math.max(D-3,C+12))*1.01)]],s);return
  }
  if(id===260||id===294){
   drape(g,id,[[opening,0,a],[bust,.18,a+32],[belt,.34,armX+34],[wrist,.567,armX+25],[d.knee+43,1,D+51]]);
   return
  }
  const waistFraction=({16:.78,17:.795,18:.74,30:.9,40:.78,41:.80,42:.85,201:.90,202:.655,207:.86,210:.64,211:.94,212:.855,215:.85,216:.97,218:.92,257:.79,258:.80,259:.84,262:.86,263:.92,265:.86,267:.865,291:.655})[id]||.82;
  const s=[202,210,211,216,218,263].includes(id)?.55:exposed?.527:.597;
  const snug=[16,17,18,212].includes(id),coat=[40,210,216,218,257,262,263,291].includes(id);
  const waistline=coat?belt+23:snug?belt+6:belt+16;
  const end=Math.max(waistline+18,wrist+([216,218,259,215].includes(id)?31:4));
  const side=armX+armR*(loose?1.28:1.04);
  const fabric=snug?2:coat?19:12,mid=C+fabric;
  drape(g,id,[
   [opening,0,exposed?a+.5:a*.88,exposed?A*.62:A*.55],
   [shoulder+(exposed?34:15),exposed?.12:.148,a+17,B+5],
   [bust,.32,Math.max(B+armR*2.2,A+30),B+fabric],
   [mix(bust,waistline,.63),waistFraction*.771,side-3,mix(B,C,.66)+fabric],
   [waistline,waistFraction,side,Math.min(side-23,Math.max(mid+5,coat?D:0))],
   [end,.999,side,Math.min(side-12,armX-17)]
  ],s)
 }
 function single(g,d,id){
  const {shoulder,bust,belt,D,B,C,A,crotch,seat,foot,knee}=d;
  const base=shoulder-18;
  const swim=[33,235].includes(id);
  if(swim){
   drape(g,id,[[base,0,A*.84],[bust,.31,B*1.17],[belt,.592,C*1.34],[seat,.755,D*1.055],[crotch+23,1,D*1.03]]);
  }else if(id===36){
   drape(g,id,[[base,0,A+20],[bust,.24,A+53],[belt,.52,C*1.85],[seat,.73,D*1.42],[crotch+122,1,D*1.41]]);
  }else if([32,37,38].includes(id)){
   drape(g,id,[[base,0,A+30],[bust,.14,A+(id===32?73:57)],[belt,.31,id===38?A+53:C*1.7],[seat,.42,id===38?A+49:D*1.37],[crotch+21,.47,D*1.31],[knee,.705,D*1.27],[foot+10,1,D*1.22]]);
  }else{
   const broad=id===39||id===233;
   const hem=({34:1.6,35:1.9,39:1.75,233:1.76,234:1.38})[id]*D;
   const b=[35,234].includes(id);
   drape(g,id,[[base+(id===35?31:0),0,A*(b?1.41:broad?1.95:1.23)],[bust,.15,B*(b?2.25:broad?2.48:1.72)],[belt,.30,C*(b?2.64:broad?2.58:2.0)],[seat,.437,D*(b?1.48:broad?1.83:1.5)],[knee,.71,D*(b?1.56:broad?1.85:1.49)],[foot+([35,234].includes(id)?27:-12),1,Math.min(194,hem)]])
  }
 }

 function draw(canvas,model,ids){
  const d=dimensions(model);
  const {p,male,chin,shoulder,foot,knee,wrist,armX,ankleX,head,belt,crotch,seat,neck}=d;
  const {face}=p,skin=face.skin;
  const goods=ids.map(findProduct);
  const cat=k=>goods.find(p=>p.cat===k)?.id;
  const outfit=goods.find(p=>['连衣裙','连体衣','泳衣','套装'].includes(p.cat))?.id;
  const coats=goods.filter(p=>p.cat==='外套').map(p=>p.id);
  const tops=goods.filter(p=>p.cat==='上衣').map(p=>p.id);
  const bottom=cat('下装')||(male?269:null);
  const shoe=cat('鞋履')||(male?48:[28,32,38,36].some(id=>ids.includes(id))?23:[33,235,39].includes(outfit)?253:252);
  const boot=[22,24,296].includes(shoe);
  const accessory=goods.find(p=>/包/.test(p.name)&&p.cat==='配饰')?.id;
  const legged=outfit?![32,37,38].includes(outfit):[19,20,21,29,31,221,224,225,228,229,230].includes(bottom);
  const isBare=outfit?![38].includes(outfit):!coats.length&&tops.every(n=>[28,203,204,205,208,209,213,214,217,255,261,264,266].includes(n));
  const tucked=[17,28,30,201,207,256,261,265,267].some(id=>ids.includes(id));
  const tallHat=ids.some(i=>i===283||i===292);
  const cap=ids.find(n=>[283,292].includes(n));
  canvas.width=880;canvas.height=2048;
  const g=canvas.getContext('2d');
  g.scale(2,2);g.imageSmoothingQuality='high';
  const strength=Math.min(1,214/(armX+39));
  if(strength<1){g.translate(X,0);g.scale(strength,1);g.translate(-X,0)}
  PhotoFrame.draw(g,face,X,top,head,'back');
  const bare=(!coats.length&&ids.some(n=>[16,212,204,213,214,33,235,35,39,37,233,234].includes(n)))||ids.includes(264)&&!tops.length;
  const midriff=ids.some(n=>[203,204,205,209,234].includes(n))&&!coats.length;
  const coverage={19:.569,20:.56,21:.58,29:.57,31:.654,221:.58,224:.515,225:.548,228:.75,229:.715,230:.74,33:0,235:0,36:.545,34:.79,35:.86,39:.84,233:.79,234:.86};
  const legStart=legged?Math.max(crotch-28,sole*(coverage[outfit||bottom]||0)):0;
  const armStart=bare&&!ids.includes(16)&&!ids.includes(212)?shoulder+1:
      ids.includes(264)&&tops.length?shoulder+72:
      (isBare&&outfit!==233)?shoulder+88:
      [216,218].some(i=>ids.includes(i))?wrist-103:
      [259,260,215].some(i=>ids.includes(i))?wrist-77:
      [38,262,257].some(i=>ids.includes(i))?wrist-35:wrist-17;
  limbs(g,d,skin,armStart,legStart,boot);
  // A neutral lining is hidden under the waist and neckline of separates.
  g.save();g.beginPath();
  const crop=midriff?belt+6:bare?d.bust-5:shoulder+40;
  g.rect(0,0,440,crop);g.clip();
  torso(g,d,skin,bare,midriff);g.restore();
  PhotoFrame.draw(g,face,X,top,head,'neck');
  const socks=ids.includes(236);
  if(socks)for(const sign of [-1,1])limb(g,cutout(236).c,[[X+sign*ankleX,foot-60,23],[X+sign*ankleX,foot-54,22],[X+sign*ankleX,foot-6,19],[X+sign*ankleX,foot+18,22]]);
  const shoeH=boot?sole-(knee+10):[46,249].includes(shoe)?105:male?70:61;
  const shoeW=boot?132:male?157:124;
  const shoes=cutout(shoe);
  // Align the lowest opaque shoe row with the stage floor, independent of the product photo's padding.
  let edge=shoes.h;
  while(edge>1&&shoes.bounds[edge-1][1]<=shoes.bounds[edge-1][0])edge--;
  for(const s of [-1,1]){
   const x=X+s*ankleX;
   const sx=s<0?0:shoes.w/2;
   const fw=shoeW/2;
   g.drawImage(shoes.c,sx,0,shoes.w/2,edge,x-fw/2,sole-shoeH,fw,shoeH)
  }
  if(outfit){
   if([33,235,234].includes(outfit)){
     g.save();g.beginPath();g.rect(X-d.B*.73,shoulder+33,d.B*1.46,belt-shoulder-11);g.clip();
     torso(g,d,skin,true,true);g.restore()
   }
   single(g,d,outfit)
  }
  else{
   if(bottom&&!tucked)lower(g,d,bottom);
   for(const id of tops.filter(n=>![208,264,266].includes(n))){
     g.save();
     if(coats.length&&!coats.includes(264)){
       g.beginPath();g.rect(X-d.B-1,shoulder+2,2*d.B+2,Math.max(42,wrist-shoulder-38));g.clip()
     }
     shirt(g,d,id);
     if(tucked&&id===261){
       const tex=cutout(261);
       g.drawImage(tex.c,tex.w*.3,tex.h*.73,tex.w*.4,tex.h*.15,X-d.C+2,belt-55,d.C*2-4,60)
     }
     g.restore()
   }
   if(bottom&&tucked)lower(g,d,bottom);
   for(const id of tops.filter(n=>[208,264,266].includes(n)))shirt(g,d,id)
  }
  if(ids.includes(286))place(g,286,X,belt-7,d.C*2+6,27);
  for(const id of coats)shirt(g,d,id);
  // Remove the inside back panel of photographed collars at the fitted neckline.
  const outer=coats.at(-1)||tops.at(-1)||outfit;
  const vNeck=[201,207,218,216,256,259,265,267,233,291,41,42,37].includes(outer);
  if(vNeck||[18,40,255,261,217,202,258,211,206,291].includes(outer)){
   g.save();g.beginPath();
   const r=neck*(vNeck?.97:.86);
   g.moveTo(X-r,shoulder-25);g.lineTo(X+r,shoulder-25);
   g.lineTo(X+r*.88,shoulder-17);
   if(vNeck)g.lineTo(X,shoulder+(outer===233?41:outer===201?18:9));
   else g.quadraticCurveTo(X,shoulder+1,X-r*.88,shoulder-17);
   g.lineTo(X-r*.88,shoulder-17);g.closePath();g.clip();
   torso(g,d,skin,false,false);PhotoFrame.draw(g,face,X,top,head,'neck');g.restore();
  }
  if(ids.includes(284))place(g,284,X+20,shoulder+63,98,158);
  if(ids.includes(287))place(g,287,X,shoulder+1,neck*2.5,81);
  if(accessory){
   const width=accessory===242?85:accessory===238?139:122;
   const h=clamp(width*cutout(accessory).h/cutout(accessory).w,96,163);
   place(g,accessory,Math.min(X+armX+5,439/strength-width/2-X*(1/strength-1)),wrist+20,width,h)
  }
  for(const s of [-1,1])SkinSurface.hand(g,d,s);
  if(ids.includes(285))place(g,285,X+armX,wrist-16,32,38);
  PhotoFrame.draw(g,face,X,top,head,'front');
  const eye=top+clamp((face.eyesY-face.crown)/(face.chin-face.crown),.46,.68)*head;
  if(ids.includes(288))place(g,288,X,eye-10,head*.66,head*.195);
  if(ids.includes(290))for(const sign of [-1,1]){
   g.beginPath();g.arc(X+sign*head*.29,eye+head*.16,3.9,0,Math.PI*2);
   g.fillStyle='#fff7e7';g.fill();g.strokeStyle='#ae7e4e';g.stroke()
  }
  if(tallHat)place(g,cap,X,5,head*.98,Math.min(eye-16,head*.53));
  return d
 }
 return {draw,capture,dimensions,product:id=>cutout(id).c}
})();
