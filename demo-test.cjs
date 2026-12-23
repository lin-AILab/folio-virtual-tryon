'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {build}=require('./build.cjs');
const work=path.join(__dirname,'.test-output');
function tmp(t){
 fs.mkdirSync(work,{recursive:true});
 const root=fs.mkdtempSync(path.join(work,'build-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));return root;
}
test('public build only serves the demo, attribution, and bundled media',t=>{
 const root=tmp(t),files=build({root}),read=n=>fs.readFileSync(path.join(root,n),'utf8');
 const html=read('index.html');
 assert(!html.includes('data-folio="local"'));
 for (const name of files) {
   assert.doesNotMatch(name,/private|\.dat$|\.env|^ai-|\.cjs$/);
   assert(fs.statSync(path.join(root,name)).size<25*1024*1024);
 }
 assert.doesNotMatch(html,/ai-admin|ai-service/);
 assert.doesNotMatch(read('demo-service.js'),/fetch\(|\/api\//);
 assert.match(read('shared.js'),/FolioWall/);
 for(const name of ['LICENSE','ASSETS.md','THIRD_PARTY_NOTICES.md','assets/runtime-license.txt','assets/face-license.txt','assets/posture-license.txt'])assert(files.has(name));
 for(const [,name] of html.matchAll(/(?:href|src)="([\w/.~-]+\.(?:css|js))"/g))assert(files.has(name),name);
 const upfront=html.replace(/<template\b[\s\S]*?<\/template>/g,'');
 assert.doesNotMatch(upfront,/assets\/(?:hair|posture|localfit)\.js/);
 const bytes=[...upfront.matchAll(/<script src="([^"]+)"/g)].reduce((s,[,name])=>s+fs.statSync(path.join(root,name)).size,0);
 assert(bytes<1000000,'Initial JS exceeds 1 MB: '+bytes);
 const refs=['assets/live.js','assets/issue.js','assets/season6.js','assets/samples.js'].flatMap(file=>[...read(file).matchAll(/"(assets\/webp\/[\w-]+\.webp)"/g)].map(m=>m[1]));
 assert.equal(refs.length,64);for(const name of refs)assert(files.has(name));
});
test('offline HTML contains its own data, notices and lazy model scripts',t=>{
 const root=tmp(t);build({root,offline:true});
 const html=fs.readFileSync(path.join(root,'FOLIO-v12-offline.html'),'utf8');
 assert.match(html,/id="recognition-hair"><script>/);
 assert.match(html,/id="distribution-notices"/);
 assert.doesNotMatch(html,/<script src=|rel="stylesheet"|assets\/\w+-example\.webp|data-folio="local"/);
 assert(html.includes('MIT License')&&html.includes('Apache License'));
});
