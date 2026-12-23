'use strict';
// Only the loopback server injects the local marker. Static builds always run without a key.
window.FolioDemo=!(location.protocol==='http:' && location.hostname==='127.0.0.1'
  && document.documentElement.dataset.folio==='local');
const inventory=[
 ['酒红针织开衫','小满针织','上衣','酒红',199,0,0],
 ['半月手袋','南巷皮具','配饰','深棕',99,8,3],
 ['浅蓝直筒牛仔裤','旧日蓝','下装','浅蓝',269,0,4],
 ['翻领长风衣','白序','外套','沙棕',469,0,2],
 ['水洗棉麻衬衫','白序','上衣','象牙白',169,0,1],
 ['高腰百褶长裙','小满针织','下装','燕麦',259,0,5],
 ['廓形西装外套','北纬线','外套','墨黑',399,0,7],
 ['复古乐福鞋','南巷皮具','鞋履','栗棕',329,8,2],
 ['复古椭圆墨镜','日晷','配饰','墨黑',149,6,7],
 ['棉麻伞摆长裙','白序','下装','月白',299,0,1],
 ['男士白色棒球服','北纬线','外套','白',329,0,6],
 ['垂感西装裤','北纬线','下装','炭灰',229,0,8],
 ['米色短外套','白序','外套','米色',429,0,1],
 ['海军蓝长裙','白序','下装','藏蓝',269,0,4],
 ['深灰高领衫','小满针织','上衣','深灰',218,0,7],
 ['一字肩罗纹针织衫','小满针织','上衣','奶油白',239,0,1],
 ['修身高领打底衫','小满针织','上衣','曜石黑',169,0,7],
 ['金扣短款开衫','小满针织','上衣','樱桃红',269,0,0],
 ['学院风百褶短裙','北纬线','下装','炭灰',199,0,8],
 ['浅色水洗牛仔短裙','旧日蓝','下装','浅蓝',219,0,4],
 ['粗花呢口袋短裙','白序','下装','象牙白',299,0,1],
 ['方头高筒骑士靴','南巷皮具','鞋履','墨黑',499,8,7],
 ['拼色复古运动鞋','白序','鞋履','奶白',289,0,1],
 ['细跟酒红长靴','南巷皮具','鞋履','酒红',529,8,0],
 ['方扣腋下包','南巷皮具','配饰','墨黑',329,8,7],
 ['菱格绗缝手提包','南巷皮具','配饰','奶油白',359,8,1],
 ['复古小方包','南巷皮具','配饰','酒红',369,8,0]
];
const weekly=[
 ['酒红开衫配旧牛仔','小林','通勤','这条浅色牛仔裤穿了三年。换件短开衫，再拎一只小包，周五下班就能去看展。',[1,2],['直筒牛仔裤'],0,'Old Denim'],
 ['棉麻的星期天','筱宁','休闲','把衬衫的袖口挽到手肘，搭一条宽摆长裙，散步时有风吹过来。',[5,10],[],1,'Slow Sunday'],
 ['风衣与光','晴子','通勤','把风衣领子稍稍立起来，袖口留松一点。午后的光刚好落在肩上。',[4],[],2,'Soft Light'],
 ['秋日叠穿','陆川','休闲','把白色棒球服敞开穿，露出一点白色内搭。卡其裤和旧球鞋适合走很长的路。',[11,5],['卡其裤'],6,'City Walk'],
 ['百褶裙的周末','阿葵','复古','百褶裙有一点学院气，配酒红针织和棕色乐福鞋，出门去旧书店。',[1,6,8],[],5,'On Paper'],
 ['深灰与墨镜','安然','极简','一身深灰留给有风的日子。小小一副椭圆墨镜，让轮廓利落起来。',[9],['深灰高领衫'],7,'The Shades'],
 ['短外套和长裙','小海','通勤','短外套搭一条有分量的裙子，简单的配色也能穿出层次。',[13,14],[],3,'At the Stop'],
 ['黑色西装','之远','极简','黑色西装配水洗过的白衬衫，刻意留一点褶皱。裤脚刚好盖住鞋面。',[7,5,12],[],8,'Black Lines'],
 ['一杯咖啡的时间','南希','复古','针织衫配宽腿长裤，手上搭一件风衣。带上没看完的小说，坐到街角的老位置。',[1,4,12],[],4,'Coffee Break'],
 ['一字肩和百褶裙，刚好的松弛感','清禾','休闲','奶白针织配炭灰百褶裙，领口留白，只戴一对小金圈。换上长靴，连走路的步子都大了一点。',[16,19,22,25],['金色耳圈'],9,'白与灰'],
 ['一杯冰美式，配件短夹克','江屿','休闲','出门前把白色内搭露出一小截。白色上装配炭灰西裤，裤脚搭在鞋面上就好。',[11,12,23],['白色短袖'],10,'白夹克'],
 ['天青色盘扣，穿进江南的春天','晚晴','新中式','盘扣和暗花都在上半身，裙子选轻盈的月白色。沿着老宅外的石板路，走慢一点。',[10,26],['天青提花盘扣衫','白色尖头鞋'],11,'天青色'],
 ['让酒红色，从衣领呼应到靴尖','小芮','复古','平时不太穿红色，今天试了试相近色的包和靴子。中间用米白粗花呢隔开，暖和又显精神。',[18,21,24,27],[],12,'一抹红'],
 ['黑针织配浅牛仔，周末轻装出门','木梨','极简','黑色高领塞进裙腰，白鞋和浅色包一起提亮。换掉长靴，今天可以走久一点。',[17,20,23,26],['棉袜'],13,'晴天里'],
 ['西装也能穿去逛画廊','亦安','通勤','稍大一码的黑西装，搭一条洗得泛白的牛仔裤。把衬衫换成深灰针织，周末也穿得自在。',[7,15,3,23],[],14,'黑与蓝']
];
const feedSequence=[10,11,12,1,14,13,15,4,5,2,8,7,3,9,6];
const S=window.S={
 products:inventory.map(([name,shop,cat,color,price,shipping,tone],i)=>({id:i+1,name,shop,cat,color,price,shipping,tone,img:'',sizes:cat==='配饰'?['均码']:cat==='鞋履'?['35','36','37','38','39']:['S','M','L'],stock:16+i})),
 looks:weekly.map(([title,author,style,desc,items,own,tone,en],i)=>({id:i+1,title,author,style,desc,items,own,tone,en,img:'',likes:[126,88,97,68,116,72,59,148,102,387,261,523,317,429,188][i]})).sort((a,b)=>feedSequence.indexOf(a.id)-feedSequence.indexOf(b.id)),
 bag:[],wished:[],orders:[],drafts:[],saved:[2],following:['清禾','江屿','晚晴','小林','小芮','木梨','亦安'],liked:[],
 wardrobe:[{id:101,name:'直筒牛仔裤',cat:'下装',tone:4,img:''},{id:102,name:'米白衬衫',cat:'上衣',tone:1,img:''}]
};
// Each release shares IDs across the wall, catalogue, fitting room and orders.
const arrivals=[
 ['JK 领带短袖衬衣','白序','上衣','云白',169,'学院'],
 ['JK 海军格百褶裙','北纬线','下装','藏青',189,'学院'],
 ['香槟缎面真丝衬衫','白序','上衣','香槟',369,'通勤'],
 ['高腰通勤包臀裙','北纬线','下装','曜黑',229,'通勤'],
 ['腰带工装牛仔连体衣','旧日蓝','连体衣','水洗蓝',429,'牛仔'],
 ['白边运动连体泳衣','日晷','泳衣','黑白',249,'度假'],
 ['青瓷提花新中式旗袍','白序','连衣裙','青瓷',589,'新中式'],
 ['酒红丝绒一字肩礼服','小满针织','连衣裙','勃艮第红',699,'晚宴'],
 ['撞色翻领网球裙套装','日晷','套装','松绿',328,'运动'],
 ['亚麻阔腿西装套装','白序','套装','奶油米',699,'通勤'],
 ['短款机车夹克工装套装','北纬线','套装','炭黑',799,'街头'],
 ['细肩带棉质长连衣裙','白序','连衣裙','象牙白',369,'度假'],
 ['男士短款皮革飞行夹克','北纬线','外套','墨黑',689,'街头'],
 ['男士翻领针织衫','小满针织','上衣','燕麦',319,'休闲'],
 ['男士牛津纺长袖衬衫','白序','上衣','雾蓝',279,'通勤'],
 ['男士炭黑直筒牛仔裤','旧日蓝','下装','炭黑',299,'街头'],
 ['男士复古水洗牛仔裤','旧日蓝','下装','浅蓝',289,'休闲'],
 ['男士垂感西装长裤','北纬线','下装','深海蓝',359,'通勤'],
 ['男士系带短靴','南巷皮具','鞋履','墨黑',569,'街头'],
 ['男士复古休闲板鞋','日晷','鞋履','象牙白',349,'休闲'],
 ['男士真皮便士乐福鞋','南巷皮具','鞋履','咖啡棕',489,'通勤']
];
arrivals.forEach(([name,shop,cat,color,price,style],i)=>{
 const id=i+28,men=id>=40;
 S.products.push({id,name,shop,cat,color,price,style,gender:men?'男':'女',shipping:shop==='南巷皮具'?8:shop==='日晷'?6:0,tone:[1,4,6,7,4,8,5,0,6,1,7,1,7,5,4,7,4,4,7,1,2][i],img:'',stock:25+i,sizes:cat==='鞋履'?['39','40','41','42','43','44']:men?['M','L','XL','XXL']:['XS','S','M','L','XL']});
});
const season=[
 ['把海军格穿去周末的展览','苏叶','学院','领带和裙子的蓝色不用完全相同。小面积的条纹配上格子，再加一双简单的白袜。',[28,29],'海军格'],
 ['香槟色与黑，开完会就去约饭','芮芮','通勤','把真丝衬衫松松收进裙腰。裙子到膝盖，走起来能看见缎面和哑光面料的对比。',[30,31],'黑与金'],
 ['整身牛仔，腰带换个系法','沐然','牛仔','一件连体衣就能出门。腰带不要勒太紧，把多出来的一截垂在口袋边。',[32],'一身蓝'],
 ['黑白泳池假期','小澜','度假','这次只带一件泳衣。喜欢领口那一圈干净的白色，和泳池边的光很配。',[33],'黑白调'],
 ['雨后的青瓷色，适合逛园子','阿照','新中式','小立领旁边只留一对很小的耳钉，让提花在树影里若隐若现。',[34],'青瓷调'],
 ['天黑以后的一抹酒红','鹿安','晚宴','让丝绒做主角。裙摆要刚好露出鞋尖，站在暖灯下，红色会更深一点。',[35],'夜丝绒'],
 ['球场边的松绿色','小满','运动','短袖和百褶裙上的白边连成一条线。打完球，直接和朋友去吃早午餐。',[36],'松绿'],
 ['换一身轻一点的西装','舒然','通勤','亚麻的褶皱留着就好。内搭和外套选相邻的米白，通勤日也有度假的感觉。',[37],'亚麻白'],
 ['短夹克配长裤，留一点街头感','弥生','街头','皮衣的拉链不拉，露出里面的白色。宽松工装裤和短外套最合拍。',[38],'机车夜'],
 ['夜里散步，黑夹克留一道白','盛宇','街头','白色内搭让全黑的衣服有了分界。短夹克配直筒裤，裤脚搭在靴口。',[40,43,46],'夜行'],
 ['海边起风了，换件翻领针织','云帆','休闲','燕麦色针织衫配洗得很浅的牛仔裤，鞋子和上衣的颜色呼应。',[41,44,47],'海风'],
 ['早九点的浅蓝衬衣','陆屿','通勤','一身蓝，用明度分开上下装。衬衫塞进裤腰，再用一双棕色乐福鞋收尾。',[42,45,48],'蓝时刻'],
 ['一条白裙的湖边假期','青月','度假','棉质的长裙有一点分量，风吹起来也很自在。搭一双平底凉鞋，沿湖慢慢走。',[39],'湖畔白']
].map(([title,author,style,desc,items,en],i)=>({id:16+i,title,author,style,desc,items,en,own:[],tone:15+i,img:'',likes:[322,416,256,156,617,503,279,376,231,403,316,328,510][i]}));
const featured=[20,25,16,28,21,26,18,24,17,27,22,23,19];
const previous=S.looks.slice();
S.looks=featured.flatMap((id,i)=>[season[id-16],previous[i]]).concat(previous.slice(featured.length));
S.following.push('阿照','盛宇','青月');
function rememberFolio(){window.dispatchEvent(new Event('folioprefs'))}
function findProduct(id){return S.products.find(x=>x.id==id)}
function findLook(id){return S.looks.find(x=>x.id==id)}
function esc(value){return String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))}
function money(n){return '¥'+Number(n).toLocaleString('zh-CN',{maximumFractionDigits:2})}
// Keep a user's selection only for the same style and colour, in this tab.
// Ownership, availability, and intention to buy are independent of the render.
const FolioFit=window.FolioFit=(()=>{
 const sizes=new Map(),omitted=new Set();
 const key=p=>JSON.stringify([p.id,p.color]);
 const available=p=>!!p&&p.stock>0&&p.active!==false&&!p.off;
 const size=p=>{
  if(!p?.sizes?.length)return '';
  const last=sizes.get(key(p));
  return p.sizes.includes(last)?last:p.sizes.length===1?p.sizes[0]:''
 };
 const setSize=(p,value)=>{
  if(!p)return;
  if(!value)sizes.delete(key(p));
  else if(p.sizes?.includes(value))sizes.set(key(p),value);
 };
 let worn=[],origin=null;
 return {available,size,setSize,
  include(p,wanted){if(wanted)omitted.delete(key(p));else omitted.add(key(p))},
  selected:p=>available(p)&&!omitted.has(key(p)),
  outfit:()=>worn.slice(),wear(ids){worn=ids.slice()},
  back:()=>origin,from(entry){origin=entry}
 }
})();
function addBag(id,size,qty=1){
 const p=findProduct(id);
 if(!p||p.stock<=0||p.active===false||p.off){toast('这件单品暂时无法购买');return false}
 if(!p.sizes.includes(size)){toast('请先选择尺码');return false}
 if(!Number.isInteger(+qty)||qty<1)return false;
 if(S.bag.filter(x=>x.id==id).reduce((a,x)=>a+x.qty,0)+Number(qty)>p.stock){toast('购物袋中的数量已达库存上限');return false}
 FolioFit.setSize(p,size);
 const item=S.bag.find(x=>x.id==id&&x.size===size);
 if(item){item.qty+=Number(qty);item.checked=true}
 else S.bag.push({id:p.id,size,qty:Number(qty),checked:true});
 updateNav();toast('已加入购物袋');return true;
}
const iconPaths={
 home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-6-4-2.3 5.7L8 16l2.3-5.7L16 8Z',
 clock:'M3 12a9 9 0 1 0 2-5.7L2 9m0-5v5h5m5-2v5l3 2',
 panel:'M3 4h18v16H3ZM10 4v16m6-11-2.5 3 2.5 3',
 shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q3 0 5-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
 focus:'M9 4H4v5M15 4h5v5M4 15v5h5M15 20h5v-5M12 9a3 3 0 1 0 .01 0',
 compare:'M9 5H3v14h6m6-14h6v14h-6M12 2v20',
 arrow:'M2 12h20m-7-7 7 7-7 7',back:'M22 12H2m7-7-7 7 7 7',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',up:'m5 15 7-7 7 7',down:'m5 9 7 7 7-7',
 heart:'M12 21C9 18 2 13.6 2 8a5.25 5.25 0 0 1 10-2 5.25 5.25 0 0 1 10 2c0 5.6-7 10-10 13Z',
 bookmark:'M5 21V3h14v18l-7-5Z',bag:'M4 7h16l1 14H3ZM8 8V6a4 4 0 0 1 8 0v2',user:'M16.5 7.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0ZM3.5 21a8.5 7 0 0 1 17 0',
 search:'M17.8 10.4a7.4 7.4 0 1 1-14.8 0 7.4 7.4 0 1 1 14.8 0Zm-2 5.4 5.5 5.5',close:'m5 5 14 14M5 19 19 5',plus:'M4 12h16M12 4v16',minus:'M4 12h16',check:'m3 12 6 6L21 5',
 share:'M4 11v10h16V11M12 15V2M6 8l6-6 6 6',upload:'M3 15v6h18v-6M12 16V3m-6 6 6-6 6 6',
 image:'M2 4h20v16H2ZM2 16l6-6 7 7m-3-3 4-4 6 6M16 8a1.4 1.4 0 1 0-2.8 0A1.4 1.4 0 1 0 16 8',
 camera:'M2 7h5l2-3h6l2 3h5v13H2Zm14 6a4 4 0 1 0-8 0 4 4 0 1 0 8 0',layers:'m12 2 10 5-10 5L2 7Zm10 10-10 5-10-5m20 5-10 5-10-5',
 undo:'M9 3 3 9l6 6M3 9h10q8 0 8 9',redo:'m15 3 6 6-6 6m6-6H11q-8 0-8 9',rotate:'M20 4v6h-6m6 0A8.5 8.5 0 1 0 20 15',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7',
 lock:'M4 10h16v11H4Zm3 0V7a5 5 0 0 1 10 0v3m-5 4v3',edit:'m4 15 13-13 5 5L9 20l-6 1Zm10-10 5 5',send:'m2 10 20-8-8 20-3-9Zm20-8L11 13',
 filter:'M3 7h5m4 0h9M9 4v6m-6 7h10m4 0h4m-6-3v6',menu:'M2 6h20M2 12h20M2 18h20',star:'M12 1q0 11 11 11-11 0-11 11 0-11-11-11Q12 12 12 1Z',
 grid:'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',hanger:'M9 6a3 3 0 1 1 3 3v2L2 18v1h20v-1l-10-7',eye:'M2 12Q12-3 22 12 12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 box:'m2.5 7 9.5-5 9.5 5v10L12 22l-9.5-5Zm0 0 9.5 5 9.5-5M12 22V12m-5-7 9 5',store:'M2 10l2-7h16l2 7q-2 4-5 0-2 4-5 0-3 4-5 0-3 4-5 0Zm2 3v8h16v-8m-11 8v-6h6v6',
 expand:'M3 9V3h6M3 15v6h6M15 3h6v6m0 6v6h-6'
};
function icon(name,size=20){return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(iconPaths[name]||iconPaths.image)+'"/></svg>'}
let toastTimer;
function toast(msg){const n=document.querySelector('#note');n.textContent=msg;n.classList.add('shown');clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('shown'),2400)}

window.FolioWall={"daylight":"assets/wall/daylight.webp","edit0":"assets/wall/edit0.webp","edit1":"assets/wall/edit1.webp","edit2":"assets/wall/edit2.webp","edit3":"assets/wall/edit3.webp","folio6p0":"assets/wall/folio6p0.webp","folio6p1":"assets/wall/folio6p1.webp","folio6p2":"assets/wall/folio6p2.webp","folio6p3":"assets/wall/folio6p3.webp","folio6p4":"assets/wall/folio6p4.webp","folio6p5":"assets/wall/folio6p5.webp","folio6p6":"assets/wall/folio6p6.webp","folio6p7":"assets/wall/folio6p7.webp","folio6p8":"assets/wall/folio6p8.webp","folio6p9":"assets/wall/folio6p9.webp","looks":"assets/wall/looks.webp","muse":"assets/wall/muse.webp","street":"assets/wall/street.webp","textures":"assets/wall/textures.webp"};
