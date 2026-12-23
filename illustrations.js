'use strict';
// Color studies for image placeholders. Silhouettes are abstract cut patterns,
// and every slot keeps its content brief visible until an image is provided.
const swatches = [
 ['#d9cac1','#9b796d','#54232a','#322d2b'],['#e1d6c4','#b9a794','#eee6d9','#77665b'],
 ['#cdc0af','#9e8772','#aa815c','#544133'],['#cab8ad','#977263','#593b32','#e4dbcc'],
 ['#c9cfce','#909698','#3e4a52','#f4e8d4'],['#e0d7c7','#b6a798','#5d252b','#b5a18a'],
 ['#c8c7bc','#888578','#4c5143','#ad957b'],['#bdb4ab','#7c7370','#393635','#211f1f'],
 ['#d1c8be','#ab9988','#292724','#424039']
];
const forms=[
 'M45 52 Q32 54 25 62L10 122l13 4 15-40-5 42q28 9 56 1l-7-47 16 45 12-5-13-61-23-9-13 20Z',
 'M48 51 30 60 4 116l17 8 15-36-5 56 28-6 19 4 13-9-9-49 18 40 15-10-24-55-17-9-14 21Z',
 'M51 48 26 58 12 134l14 2 10-45-1 27-25 126 59 4 41-11-27-124 1-25 15 43 13-4-15-66-24-13-10 20Z',
 'M47 47 29 58 8 114l8 5 23-30 3 13-20 22 16 10-16 115 75-6-21-118 13-6-11-27 25 27 8-6-18-54-21-13-10 25Z',
 'M49 50 25 60 14 131l13 4 11-43-9 58 32-3 30 3-8-59 17 42 13-4-18-69-22-11-12 39Z'
];
const bottoms=[
 'M38 114 82 114 94 266 68 267 58 149 46 268 20 265Z',
 'M38 105 83 105 112 242Q63 259 8 242Z',
 'M39 106 81 107 101 270 63 270 58 163 50 270 12 270Z'
];
function figure(n,back=false){
 const i=Math.abs(n)%9,[,,upper,lower]=swatches[i];
 const type=back?2:[0,1,2,4,0,0,1,4,4][i], skirt=[1,3,5].includes(i);
 const coat=back?'#1d1c1b':upper, hair=back?'#171614':'#302720',skin=back?'#37302c':'#bc9681';
 const head=i%3===1&&!back?'M46 29Q35 29 40 17 44 10 50 14 55 3 70 9 81 14 76 26L56 19 54 29Z':i%2===0&&!back?'M44 53Q34 55 40 37 43 28 42 20 43 6 56 5 76 1 77 21L78 31 83 51 72 54 69 23 53 17 47 42Z':'M39 53Q47 37 44 22C44 2 74-4 77 20L81 43 87 60 68 55 50 64Z';
 return `<svg class="fig-study" viewBox="0 0 120 290" fill="none" aria-hidden="true"><g transform="${i%2&&!back?'translate(120 0) scale(-1 1)':''}">
 <path fill="${skin}" d="M21 112 19 140 13 145 11 139 13 112ZM100 111 103 146l7-4-1-27ZM37 228l2 44h6l1-44ZM77 230l5 42h8l-1-47ZM53 29 52 47 45 54 62 82 76 52 69 46 69 27Z"/>
 <path fill="${hair}" d="M36 264h10l1 16-3 3-23 1 2-6 12-7ZM80 264l10 1 1 9 11 7-2 3-19-1Z"/>
 <path fill="${back?'#2e2c2b':i===0?'#657481':lower}" d="${bottoms[skirt?1:i%3===1?2:0]}"/>
 <path fill="${skin}" d="M48 24Q46 6 65 10L76 19 78 31 73 33 70 41 57 40Z"/>
 <path fill="${coat}" d="${forms[type]}"/>
 <path fill="#000" opacity=".13" d="M28 61 40 82 33 119 37 75ZM79 57 76 83 86 124 83 82ZM44 61 57 85 52 107 64 119 57 72Z"/>
 <path fill="none" stroke="${back?'#776c5e':'#fff'}" opacity=".4" stroke-width=".9" d="${back?'M30 63 42 100 79 99 91 65M60 101 61 222M42 89 25 232':'M48 53 61 82 76 51M61 82v45M37 88l-8 25M82 82l9 30'}"/>
 ${type===2?'<path fill="#191717" opacity=".31" d="m36 99 46 1 1 8-47-1ZM59 108l8 108 2-109ZM79 109l27 122-19 4Z"/>':''}
 ${skirt?'<path fill="#151212" opacity=".13" d="m36 136-9 110 9 2ZM54 143l-2 108-6-1Zm22-4 15 109-10 1Z"/>':''}
 <path fill="${hair}" d="${head}"/>
 ${i===0&&!back?'<path d="M97 148q12-42 16 0" stroke="#392822" stroke-width="2"/><path fill="#392822" d="M90 146h26l3 23-34 1Z"/>':''}
 </g></svg>`
}
function garment(label,i){
 let shape=/衫|背心|上衣|针织/.test(label)?forms[0]:/手袋|包/.test(label)?'M20 65h82l8 66H10ZM37 65c0-65 46-65 46 0h-5c0-55-36-55-36 0Z':/裤|下装/.test(label)?'M34 30H86l11 124-28 1-10-97-8 97H21Z':/裙/.test(label)?'M44 27h32l32 118q-48 13-96 0Z':/鞋/.test(label)?'M87 59 62 85l-39 11Q-3 114 20 118h84l-6-57Z':/墨镜/.test(label)?'M7 72h106c-8 53-46 38-49 12h-8C54 110 12 125 7 72Z':forms[4];
 return `<svg class="garment-study" viewBox="0 0 120 180" fill="${i===5?'#ad9370':swatches[i][2]}" stroke="#352d27" stroke-width=".65" aria-hidden="true"><path d="${shape}"/>${/衫|背心|上衣|针织/.test(label)?'<path fill="none" stroke="#ffffff99" stroke-width="1" d="M61 72v58M49 57l12 21 10-21M36 122q24 6 51 0 M62 86h2m-2 11h2m-2 11h2m-2 11h2"/>':/手袋|包/.test(label)?'<path fill="none" stroke="#ffffffb0" d="M20 65q41 43 82 0M56 86h9v6h-9Z"/>':''}</svg>`
}
function imgSlot(label,tone=0,src='',productId){
 if(src)return `<span class="slot with-art"><img alt="${esc(label)}" src="${esc(src)}"></span>`;
 const i=Math.abs(+tone||0)%9, [a,b]=swatches[i];
 const sample=artPreview(label,tone,productId);
 const outfit=/穿搭|模特|搭配|上身照|本人|试衣|人物|试穿效果|分享封面/.test(label);
 return `<span class="slot ${sample?'has-art':''}" style="--tone:${a};--accent:${b}" role="img" aria-label="${esc(label)}${sample?"":"占位"}">
 ${sample}${outfit?figure(i):garment(label,i)}<span class="slot-tag">${icon('image',14)}${esc(label)}</span></span>`;
}
