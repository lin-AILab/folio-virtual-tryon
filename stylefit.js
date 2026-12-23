'use strict';
// Each photograph represents one whole styled look. The basket keeps each product independent.
const outfitSamples=[[301,302,303],[304,305,306],[307,308,309],[310,311,312],[313,314,315],[316,329,330],[317,318,319],[320,321,322],[323,324,325],[326,327,328],[349,11,4]];
const completeLooks=new Map();
const fitCollections=outfitSamples.flatMap((ids,k)=>ids.map((id,i)=>{
 const l=findLook(id);
 if(!issueAtlas["seasonfit"+k]||!posing["seasonfit"+k])return null;
 l.studioPhoto=['seasonfit'+k,i];
 completeLooks.set(l.items.join('-'),l);
 return l;
})).filter(Boolean);
const presetMatch=ids=>completeLooks.get(ids.join('-'));
const presetForProduct=id=>fitCollections.find(l=>l.items.includes(+id)&&l.items.every(n=>!!findProduct(n)))||null;
function drawCollectionLook(out,sample,assets){
 const [key,i]=sample.studioPhoto;
 const g=out.getContext('2d'),base=assets[key];
 const [left,top,right,bottom,ex,ey,dist]=posing[key][i];
 const scale=Math.min(1008/(bottom-top),430/(right-left));
 const mid=ex*.42+(left+right)*.29;
 const x=Math.min(434-(right-left)*scale,Math.max(6,220-(mid-left)*scale));
 const y=1016-(bottom-top)*scale;
 g.imageSmoothingQuality='high';
 g.drawImage(base,left,top,right-left,bottom-top,x,y,(right-left)*scale,(bottom-top)*scale);
 return [x+(ex-left)*scale,y+(ey-top)*scale,dist*scale,sample.items.includes(288)?288:null];
}
