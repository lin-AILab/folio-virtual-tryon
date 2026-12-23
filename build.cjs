'use strict';
// Build a whitelisted, static, zero-key demo. No environment configuration is copied.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const licenses = ['LICENSE', 'ASSETS.md', 'THIRD_PARTY_NOTICES.md',
  'assets/face-license.txt','assets/posture-license.txt','assets/runtime-license.txt'];
const gallery = Object.fromEntries(fs.readdirSync(path.join(__dirname,'assets/wall'))
 .filter(f=>/^[a-z0-9]+\.webp$/i.test(f)).map(f=>[f.split('.')[0],'assets/wall/'+f]));
const external = new Set(['assets/live.js','assets/samples.js','assets/issue.js','assets/season6.js']);
function build({offline=false,root=path.join(__dirname,offline?'release':'dist')}={}){
 const files=new Set();
 const write=(file,body)=>{
   if(files.has(file))throw Error('Conflicting asset '+file);
   files.add(file);
   const dest=path.join(root,file);
   fs.mkdirSync(path.dirname(dest),{recursive:true});
   fs.writeFileSync(dest,body);
 };
 const copy=name=>write(name,fs.readFileSync(path.join(__dirname,name)));
 let html=read('index.html').replace(/<link rel="stylesheet" href="ai-admin.css">\s*/,'')
    .replace(/<script src="ai-admin.js"><\/script>\s*/,'').replace('src="ai-service.js"','src="demo-service.js"')
    .replace('从穿搭展廊发现灵感，用自己的照片拼搭衣橱与商城单品，分享造型或选购同款。','FOLIO 开源虚拟试衣间。无需登录，在浏览器里搭配衣服、浏览穿搭和模拟选购。');
 html=html.replace(/<link rel="stylesheet" href="([\w.\/-]+)">/g,(tag,file)=>{
    let css=read(file);
    if(!offline&&file==='gallery.css'){
     const previews=':is(.ga-space,.ga-weekly,.vr-card,.vr-recs,.m-collection,.m-card,.cm-card,.portrait-crop)';
     css+='\n'+Object.entries(gallery).map(([key,url])=>previews+' .art-'+key+'{background-image:url("'+url+'")}').join('\n');
     css+='\n.vr-card>span,.m-card .m-thumb,.cm-card .cm-photo{content-visibility:auto}\n';
     css+='\n.ga-below>section{content-visibility:auto;contain-intrinsic-size:auto 700px}\n';
    }
    if(offline)return '<style>\n'+css+'\n</style>';
    write(file,css);return tag;
 });
 html=html.replace(/<script src="([\w.\/-]+)"><\/script>/g,(tag,file)=>{
    let js=read(file);
    if(!offline&&external.has(file)){
      js=js.replace(/"([\w]+)":"data:image\/webp;base64,([A-Za-z0-9+/=]+)"/g,(_,key,encoded)=>{
        const name='assets/webp/'+key+'.webp';
        write(name,Buffer.from(encoded,'base64'));
        return JSON.stringify(key)+':'+JSON.stringify(name);
      });
      if(js.includes('data:image/'))throw Error('Unprocessed asset '+file);
    }
    if(file==='shared.js'&&!offline)js+='\nwindow.FolioWall='+JSON.stringify(gallery)+';\n';
    if(file==='photography.js'||file==='examples.js'){
      js=js.replace(/assets\/([\w-]+)\.(png|webp)/g,(name,key,type)=>{
        if(!offline){if(!files.has(name))copy(name);return name}
        return 'data:image/'+type+';base64,'+fs.readFileSync(path.join(__dirname,name)).toString('base64');
      });
    }
    if(/<\/script/i.test(js))throw Error('Invalid closing tag in '+file);
    new vm.Script(js,{filename:file});
    if(offline)return '<script>\n'+js+'\n</script>';
    write(file,js);return tag;
 });
 if(offline){
    if(/<script src=|rel="stylesheet"/.test(html))throw Error('Incomplete offline build');
    const raw=licenses.map(n=>n+'\n'+read(n)).join('\n\n');
    const license=raw.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    html=html.replace('</body>',()=>'<template id="distribution-notices">'+license+'</template>\n</body>');
    write('FOLIO-v12-offline.html',html);
 }else{
    for(const n of Object.values(gallery))copy(n);
    for(const n of licenses)copy(n);
    write('.nojekyll','');
    write('index.html',html);
    // Refuse to package untracked leftovers from previous builds or a misplaced output folder.
    for(const n of fs.readdirSync(root,{recursive:true})){
      const entry=fs.lstatSync(path.join(root,n));
      if(entry.isSymbolicLink()||(!entry.isDirectory()&&!files.has(n.split(path.sep).join('/'))))throw Error('Unexpected file in demo directory: '+n);
    }
 }
 return files;
}
if(require.main===module){
 const offline=process.argv.includes('--offline');
 const files=build({offline});
 console.log(offline?'release/FOLIO-v12-offline.html':'dist/ · '+files.size+' public files');
}
module.exports={build};
