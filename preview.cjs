'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'dist');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8'};
function preview(prefix='/'){
 return http.createServer((req,res)=>{
   const url=req.url.split('?')[0];
   const name=url.startsWith(prefix)?url.slice(prefix.length)||'index.html':'';
   const mime=types[path.extname(name)]||(name==='LICENSE'?'text/plain; charset=utf-8':null);
   if(!['GET','HEAD'].includes(req.method)||!mime||!/^(?:assets\/(?:webp\/|wall\/)?)?[\w.-]+$/.test(name)){
     res.writeHead(404).end();return
   }
   const file=path.join(root,name);
   const info=fs.statSync(file,{throwIfNoEntry:false});
   if(!info?.isFile()||fs.realpathSync(file)!==file){res.writeHead(404).end();return}
   res.writeHead(200,{'content-type':mime,'content-length':info.size,'cache-control':'no-store','x-content-type-options':'nosniff'});
   if(req.method==='HEAD')return res.end();
   fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
 })
}
if(require.main===module){
 if(!fs.existsSync(path.join(root,'index.html')))throw Error('Run node build.cjs first.');
 const server=preview();
 server.listen(Number(process.env.PORT||4319),'127.0.0.1',()=>console.log('FOLIO demo http://127.0.0.1:'+server.address().port+'/'));
}
module.exports={preview};

