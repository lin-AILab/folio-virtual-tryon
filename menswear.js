// Compositing maps for assets/gent.png. All paths are in 440 × 1024 portrait
// coordinates, with the midpoint between the pupils at (220, 77.5).
(()=>{
  'use strict';
  const origin=[116,549,982];
  const paths=values=>values.map(d=>new Path2D(d));

  // Each sleeve ends just below the cuff. Keep the hands and their contact
  // shadows with the trousers so the gaps between the fingers remain intact.
  const tops=paths([
    'M0 0H440V507H346L319 502Q321 480 318 464L316 432L313 453L272 462Q265 469 262 462L257 399Q220 405 185 399L177 461L129 457L125 437L123 467L121 502L94 507H0Z',
    'M0 0H440V507H348L318 502L318 460L312 409L307 438Q222 447 132 437L128 424L125 454L121 502L94 507H0Z',
    'M0 0H440V507H348L321 502L321 470L313 393L300 395Q218 412 144 394L133 391L126 445L121 502L94 507H0Z'
  ]);
  const legs=paths([
    'M0 508L89 505L121 500L124 465H315L319 501L351 506L440 508V1024H0Z',
    'M0 508L89 505L121 500L121 480L139 405H305L321 474L321 501L351 506L440 508V1024H0Z'
  ]);
  const hem=paths([
    'M0 0H440V954H309Q281 942 250 955H193Q160 943 129 956H0Z',
    'M0 0H440V957H302Q278 944 250 957H188Q159 944 130 957H0Z',
    'M0 0H440V963H306Q279 942 257 963H183Q164 941 139 961H0Z'
  ]);
  const shoes=paths([
    'M0 964H133L135 956Q159 942 186 956L187 964H253L254 956Q280 942 303 956L305 964H440V1024H0Z',
    'M0 963H134L136 958Q162 941 184 958L185 963H252L253 958Q278 941 301 958L303 963H440V1024H0Z',
    'M0 965H139L140 961Q164 939 188 962L189 965H253L254 963Q282 939 304 962L306 965H440V1024H0Z'
  ]);
  const belt=new Path2D('M143 395Q220 413 300 395L302 416L270 420L270 427L263 427L262 421Q221 424 180 421L179 428L172 427L172 420L141 416Z');
  const hips=paths([
    'M141 410Q134 429 128 455L122 489H318L313 455Q306 429 302 410Z',
    'M141 410Q135 430 129 455L122 489H316L310 455Q305 430 302 410Z'
  ]);

  function compose(g,photo,t,p,s){
    const draw=(i,x,y,w,h,dx=x,dy=y,dw=w,dh=h)=>g.drawImage(photo,origin[i]+x,y,w,h,dx,dy,dw,dh);
    function inside(path,paint){
      g.save();g.clip(path);paint();g.restore();
    }
    // The dress shoe sits a little lower than the lace-ups. Preserve the
    // sole position while extending its opening behind the trouser hem.
    if(p!==s){
      const cuff=[0,2,6],side=[0,-1,3];
      const lift=5+cuff[s]-cuff[p];
      g.save();
      g.translate(side[p]-side[s],1020);
      g.scale(1,1+lift/66);
      g.translate(0,-1020);
      inside(shoes[s],()=>draw(s,0,943,440,81));
      g.restore();
    }
    function body(){
      if(t===p){draw(p,0,0,440,1024);return}
      // The jacket exposes a narrow triangle above the trouser button.
      if(t===0)draw(2,181,406,78,3,181,396,78,11);
      inside(legs[p===2?1:0],()=>draw(p,0,392,440,632));
      if(p===2)return;
      // Use the exposed denim pockets at the new rise. Fade the bottom
      // back into the original folds above the hands. The waistband and
      // belt loops come from the tucked-shirt portrait.
      inside(hips[p],()=>{
        const band=document.createElement('canvas');
        band.width=220;band.height=80;
        const b=band.getContext('2d');
        if(p===0)b.filter='saturate(.23) brightness(.43)';
        const from=t===1?410:440;
        b.drawImage(photo,origin[1]+110,from,220,490-from,0,0,220,80);
        b.filter='none';
        b.globalCompositeOperation='destination-in';
        const fade=b.createLinearGradient(0,56,0,79);
        fade.addColorStop(0,'black');fade.addColorStop(1,'transparent');
        b.fillStyle=fade;b.fillRect(0,0,220,80);
        g.drawImage(band,108,410,224,80);
      });
      if(t!==1){
        g.save();
        g.translate(0,416);g.scale(1,1.19);g.translate(0,-416);
        inside(belt,()=>{
          g.filter=p===0?'grayscale(.7) brightness(1.28)':'brightness(3.35) saturate(.68) hue-rotate(-18deg)';
          draw(2,138,392,170,39);
        });
        g.restore();
      }
    }
    if(p!==s)inside(hem[p],body);
    else body();
    if(t!==p)inside(tops[t],()=>draw(t,0,0,440,509));
  }

  window.renderGent=(canvas,ids,photo)=>{
    if(!canvas||!photo||!(photo.naturalWidth||photo.width))return false;
    const parts=[40,43,46].map(first=>(ids?.find(id=>id>=first&&id<first+3)??first)-first);
    if(canvas.width!==440)canvas.width=440;
    if(canvas.height!==1024)canvas.height=1024;
    const g=canvas.getContext('2d');
    g.save();
    g.resetTransform();g.clearRect(0,0,440,1024);
    g.globalCompositeOperation='source-over';g.globalAlpha=1;g.filter='none';
    g.imageSmoothingQuality='high';
    compose(g,photo,...parts);
    g.restore();
    return true;
  };
})();
