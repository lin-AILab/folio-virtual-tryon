'use strict';
(() => {
  // Landmarks in the original 440 × 1024 composites, measured on the same
  // crop as the lookbook. Each first garment selects a different exposure.
  // Collection looks already carry their eye coordinates in poses.js.
  const eyes = {
    16:[216.16,90.55], 17:[212.43,90.17], 18:[213.49,90.04],
    28:[221.50,88.06], 30:[220.06,88.62], 32:[219.48,89.46],
    33:[213.14,92.98], 34:[218.15,92.46], 35:[217.39,92.84],
    36:[216.65,90.81], 37:[218.20,91.14], 38:[216.39,91.79],
    39:[217.19,93.61], 40:[219.48,77.43], 41:[219.01,77.29],
    42:[218.79,77.44]
  };
  const W=440,H=1024,cx=W/2,floor=1014;
  const original=document.createElement('canvas');
  original.width=W;original.height=H;
  const copy=original.getContext('2d');

  // Measure only the shoes. Bags, sleeves and flared hems must not change
  // the camera centre. Ignore antialiasing and isolated transparent specks.
  function stance(ctx,ex,ey){
    const start=H-56,rgba=ctx.getImageData(0,start,W,H-start).data;
    const rows=[];
    for(let y=H-1;y>=start;y--){
      let l=W,r=0,count=0;
      const offset=(y-start)*W*4;
      for(let x=0;x<W;x++){
        if(rgba[offset+4*x+3]<=96)continue;
        if(!count)l=x;
        r=x+1;count++;
      }
      if(count>=3)rows.push([l,r,y+1]);
    }
    if(!rows.length)return;
    const bottom=rows[0][2];
    let l=W,r=0;
    for(const [a,b,y] of rows){
      if(y<bottom-22)break;
      l=Math.min(l,a);r=Math.max(r,b);
    }
    // Small roll correction aligns the centre between the two feet with
    // the eyes. Account for the new lowest contact point after rotation.
    const tangent=((l+r)/2-ex)/(bottom-ey);
    const tilt=Math.abs(tangent)<.015?tangent:0;
    let height=0;
    for(const [a,b,y] of rows){
      height=Math.max(height,y-ey+tilt*((tilt>0?b:a)-ex));
    }
    return {tilt,height};
  }

  window.alignModel=(out,anchor,male,ids)=>{
    if(!anchor||out.width!==W||out.height!==H)return anchor;
    const [ex,ey]=eyes[ids?.[0]]||anchor;
    const targetY=male?83:94;
    const ctx=out.getContext('2d'),pose=stance(ctx,ex,ey);
    if(!pose||pose.height<800)return anchor;

    // One similarity transform keeps the whole clothed body rigid.
    // Never re-sample a previously aligned canvas on a garment change.
    const a=(floor-targetY)/pose.height,b=a*pose.tilt;
    copy.clearRect(0,0,W,H);copy.drawImage(out,0,0);
    ctx.save();
    ctx.resetTransform();ctx.clearRect(0,0,W,H);
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    ctx.setTransform(a,b,-b,a,cx-a*ex+b*ey,targetY-b*ex-a*ey);
    ctx.drawImage(original,0,0);
    ctx.restore();

    // The portrait patch uses a constant zoom across exposures, even if
    // hats or glasses change the measured distance by a pixel or two.
    return [cx,targetY,male?32.5:35,...anchor.slice(3)];
  };
})();