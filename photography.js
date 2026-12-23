'use strict';
const folioSources={muse:'assets/muse.png',owned:'assets/owned.png'};
const eyeLine={"issue0":[24.4,22,22.7,23.9,23,21.9],"issue1":[19.5,22.1,19.6,28.7,21.8,27.9],"issue2":[17.8,16.9,18.3,22.7,20.4,23.1],"issue3":[27.8,36.4,25.6,16.7,17.6,17.7],"issue4":[36.9,26,26.3,19.4,19.9,18.4],"issue5":[24.1,18.5,18,16.3,16.3,21.2],"issue6":[24.6,24.7,25.8,30.8,29.1,23.8],"issue7":[23.2,19.5,22.6,42.8,19,15.5],"issue8":[24.6,26.2,28.7,22.5,25.1,27.4],"issue9":[17.5,23.7,19.8,26.3,27.4,26.1],"issue10":[29.3,26.1,25.7,25.8,26,22.8],"issue11":[30.6,25.1,23.2,27.4,24.8,24.4],"issue12":[8,11.4,10.2],"daylight":[29.6,14.3,15.7],"dayoff":[13.6,18.9,14.7],"candid0":[16.7,13.2,26.4],"candid1":[13.5,12.1,16.4],"candid2":[24.1,13.2,17.7],"candid3":[13.5,12.6,16.3],"story0":[10,9,20],"story1":[8,12,9],"story2":[13,8,12],"story3":[12,10,11],"story4":[28,8,15],"story5":[8,11,11]};
const toneFrames=[],photoIndex={};
const specialShots={4:['daylight',0],11:['daylight',1],330:['daylight',2],19:['dayoff',0],349:['dayoff',1],350:['dayoff',2]};
specialShots[339]=["story5",2];
// Restore the original editorial negatives. The white jackets and monochrome
// swimsuit come from the revised shoot, not the earlier colourways.
const archiveFrames=[0,7,6,5,3,2,4,10,8,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30];
const archiveTail=[['edit0',0],['edit0',1],['edit0',2],null,['edit2',0],['edit2',1],['edit2',2],['edit3',0],['edit3',1],['edit1',0],['edit1',1],['edit1',2],['edit3',2]];
for(let id=1;id<=28;id++){
 if(specialShots[id])continue;
 const n=archiveFrames[findLook(id).tone];
 specialShots[id]=n>=18?archiveTail[n-18]:[['looks','textures','street'][Math.floor(n/6)],n%6];
}
Object.assign(eyeLine,{
 looks:[11,13,14,12,13,11],textures:[22,11,16,10,24,13],street:[11,12,11,9,12,10],
 edit0:[12,18,10],edit1:[12,13,11],edit2:[19,12,19],edit3:[14,17,12],
 folio6p0:[13,11,7],folio6p1:[12,8,8],folio6p2:[8,13,8],folio6p3:[17,10,12],folio6p4:[9,9,9],
 folio6p5:[10,9,15],folio6p6:[9,25,11],folio6p7:[9,9,11],folio6p8:[15,12,8],folio6p9:[19,9,9]
});
for(let n=0;n<30;n++){
 const src='folio6p'+Math.floor(n/3);
 specialShots[301+n]=[src,n%3];
}
const displayOrder=[...S.edits.map(l=>l.id),16,17,18,20,21,22,23,24,25,26,27,28,...Array.from({length:15},(_,i)=>i+1),...Array.from({length:18},(_,i)=>i+331),19,349,350];
displayOrder.forEach((id,i)=>{
 const look=findLook(id);
 toneFrames[look.tone]=id;
 const [key,cell]=specialShots[id]||['issue'+Math.floor(i/6),i%6];
 const [w,h,tiles]=issueRects[key], [x,y,cw,ch]=tiles[cell];
 const focus=eyeLine[key]?.[cell]||20;
 photoIndex[id]={key,ratio:cw/ch,focus,style:`--ratio:${cw/ch};--focusY:${focus}%;background-size:${100*w/cw}% ${100*h/ch}%;background-position:${100*x/(w-cw)}% ${100*y/(h-ch)}%`};
});
function avatarFor(name){
 const look=S.looks.find(l=>l.author===name&&!l.img&&photoIndex[l.id]);
 if(!look||name==='我')return '';
 return `<span class="portrait-crop" style="--face:${photoIndex[look.id].ratio<.35?1.18:2.2};--cx:-50%">${esc(name[0])}${lookFrame(look.id,'作者头像')}</span>`
}
const artCode=document.createElement('style');
artCode.textContent=Object.entries({...folioSources,...sampleAtlas,...issueAtlas,racks:liveAtlas.racks,racksmen:liveAtlas.racksmen,closet:liveAtlas.closet,fitphoto:liveAtlas.fitphoto,fitman:liveAtlas.fitman}).map(([key,url])=>`.art-${key}{background-image:url("${url}")}`).join('');
document.head.append(artCode);
function lookFrame(frame,label='穿搭参考图'){
 const pic=photoIndex[frame]||photoIndex[301],full=label.includes('穿搭作品');
 const shot=`<span class="art-slide issue-photo art-${pic.key}" style="${pic.style}"></span>`;
 return `<span role="img" aria-label="${esc(label)}" style="--native-ratio:${pic.ratio}" class="art-frame picture-preview ${full?(pic.ratio<.35?'issue-full issue-pair':'issue-full issue-single'+(pic.ratio>.6?' issue-wide':'')):' '}">${full?'<span class="issue-back">'+shot+'</span>':''}${shot}</span>`;
}
// The ghost mannequin and the ecommerce card share these source rectangles.
// Paths clip away the tabletop when drawing the non-transparent first sheet.
const pieceLayout={
 1:[0,0,89,64,282,318,'M101 381Q75 270 111 172L131 104Q136 90 151 85L201 64Q235 75 266 64L320 89Q334 95 346 143Q388 248 357 381L323 377Q343 264 302 176L314 317Q246 323 148 319L158 173Q120 260 137 377Z'],
 2:[0,1,521,84,210,264,'M553 190Q626 -21 709 190Q780 340 635 348Q468 340 553 190ZM558 190Q626 -10 704 190Q698 245 628 242Q556 242 558 190Z'],
 3:[0,3,114,450,220,362,'M175 451Q238 456 284 451Q328 590 334 805L232 813L228 525L220 812L114 803Q125 610 175 451Z'],
 4:[1,0,90,15,236,387],
 5:[1,1,448,24,360,368],
 6:[0,4,493,454,271,348,'M565 458Q650 465 690 457Q734 645 763 783Q638 817 494 782Z'],
 7:[1,2,880,24,331,367],
 8:[1,3,76,448,267,365],
 9:[1,4,444,573,367,111],
 10:[1,5,900,432,292,390],
 11:[1,6,17,866,383,363],
 12:[0,5,950,449,173,366,'M977 450L1097 452Q1120 650 1123 808L1044 813 1036 514 1027 814 950 808Q964 495 977 450Z'],
 13:[0,6,49,897,352,313,'M49 1194 119 947Q120 930 186 898Q221 915 265 898Q325 916 334 945L401 1194 350 1209 305 1022 329 1153Q199 1174 124 1153L142 1019 100 1206Z'],
 14:[1,7,469,853,319,392],
 15:[1,8,874,853,360,381],
 16:[2,0,44,40,297,330],17:[2,1,400,8,285,370],18:[2,2,745,26,317,342],
 19:[2,3,10,406,357,274],20:[2,4,376,406,338,273],21:[2,5,731,405,345,267],
 22:[2,6,93,720,188,372],23:[2,7,396,772,294,295],24:[2,8,801,720,198,372],
 25:[2,9,21,1121,330,307],26:[2,10,386,1120,320,310],27:[2,11,747,1113,315,317]
};
const newCrops=[
 [36,6,290,324],[367,29,352,291],[780,5,251,328],
 [85,345,195,339],[471,341,147,341],[807,343,196,342],
 [117,691,131,344],[451,692,184,344],[789,690,230,344],
 [104,1045,155,399],[461,1045,164,399],[790,1045,222,399],
 [32,8,354,405],[456,7,344,406],[876,7,339,404],
 [107,426,212,461],[523,426,210,461],[952,426,186,461],
 [52,902,325,346],[452,921,347,321],[873,921,346,326]
];
newCrops.forEach((xy,i)=>pieceLayout[i+28]=[i<12?3:4,i%12,...xy]);
pieceLayout[101]=pieceLayout[3];pieceLayout[102]=pieceLayout[5];
// Card thumbnails use CSS. Canvas drawing needs an Image, but only for the
// sheets that are drawn. Keep indexed access, array spread and .map(decode)
// compatible with the fitting-room consumers.
const artSheets=[];
function registerSheet(url){
 const index=artSheets.length;
 let photo;
 Object.defineProperty(artSheets,index,{enumerable:true,get(){
  if(!photo){
   photo=new Image();
   photo.onload=()=>window.dispatchEvent(new Event('folioart'));
   photo.onerror=()=>{photo=undefined};
   photo.src=url;
  }
  return photo
 }});
 return index
}
for(const name of ['pieces','wardrobe','closet','racks','racksmen'])registerSheet(sampleAtlas[name]||liveAtlas[name]);
const specialPieces={11:['daywear',0],235:['daywear',1],33:['noirpiece',0]};
for(let i=0;i<7;i++)specialPieces[291+i]=['daywear',i+2];
const issueProducts={};
for(const id of [11,33,...Array.from({length:97},(_,i)=>i+201)]){
 const [key,tile]=specialPieces[id]||['rail'+Math.floor((id-201)/9),(id-201)%9];
 if(!issueRects[key])continue;
 const [sw,sh,tiles]=issueRects[key];
 const [x,y,w,h]=tiles[tile];
 if(!issueProducts[key])issueProducts[key]=registerSheet(issueAtlas[key]);
 pieceLayout[id]=[issueProducts[key],tile,x,y,w,h,null,key,sw,sh];
}
function productFrame(id,label){
 const entry=pieceLayout[id];if(!entry)return '';
 const [sheet,tile,x,y,w,h]=entry;
 const dx=100*(.5-(x+w/2)/418+tile%3),dy=100*(.5-(y+h/2)/418+Math.floor(tile/3));
 const mode=/细节/.test(label)?'close-up':'';
 if(sheet>=2){
   const [name,sw,sh]=entry[7]?entry.slice(7):[['closet',1086,1448],['racks',1086,1448],['racksmen',1254,1254]][sheet-2];
   const edge=Math.max(w,h);
   return `<span class="art-goods picture-preview ${mode}"><span class="art-${name}" style="width:min(${91*w/edge}cqw,${87*w/edge}cqh);aspect-ratio:${w}/${h};transform:translate(-50%,-50%);background-size:${sw*100/w}% ${sh*100/h}%;background-position:${100*x/Math.max(1,sw-w)}% ${100*y/Math.max(1,sh-h)}%"></span></span>`;
 }
 return `<span class="art-goods picture-preview ${mode}"><span class="art-${sheet?'wardrobe':'pieces'}" style="background-position:${(tile%3)*50}% ${Math.floor(tile/3)*50}%;--dx:${dx.toFixed(2)}%;--dy:${dy.toFixed(2)}%;--magnify:${(373/Math.max(w,h)).toFixed(2)}"></span></span>`
}
function drawSamplePiece(g,p,a,b){
 if(!pieceLayout[p.id])return false;
 const [sheet,tile,x,y,w,h,path]=pieceLayout[p.id],photo=artSheets[sheet];
 if(!photo.naturalWidth)return false;
 g.save();
 const scale=Math.min(a/w,b/h);
 g.scale(scale,scale);g.translate(-x-w/2,-y-h/2);
 if(path)g.clip(new Path2D(path),'evenodd');
 g.drawImage(photo,x,y,w,h,x,y,w,h);
 g.restore();return true;
}
function ownedPhoto(name,author){
 if(author==='我')return icon('hanger',22);
 const cell=['卡其裤','金色耳圈','白色短袖','天青提花盘扣衫','白色尖头鞋','棉袜'].indexOf(name);
 if(cell<0)return productFrame(name==='直筒牛仔裤'?3:15,name);
 return `<span class="art-owned picture-preview" role="img" aria-label="${esc(name)}" style="position:absolute;inset:0;background-size:300% 200%;background-position:${(cell%3)*50}% ${Math.floor(cell/3)*100}%"></span>`;
}
function artPreview(label,tone,productId){
 if(productId!=null)return productFrame(productId,label);
 if(/全身照人物示例|本人全身|试衣间 · 人物示例/.test(label))return `<span class="art-frame picture-preview" role="img" aria-label="${esc(label)}"><span class="art-slide art-${label.includes('男模')?'fitman':'fitphoto'}" style="--ratio:0.8;background-size:cover;background-position:center top"></span></span>`;
 if(/穿搭|作品|搭配|人物|模特|试穿效果/.test(label))return lookFrame(toneFrames[tone]??0,label);
 return '';
}
