'use strict';
const {createServer}=require('./server.cjs');
const {spawn}=require('node:child_process');
if(Number(process.versions.node.split('.')[0])<22){
 console.error('请使用 Node.js 22 或更新版本。');process.exitCode=1;
}else{
 const server=createServer();
 server.on('error',()=>{console.error('无法启动本机试衣间。');process.exitCode=1});
 server.listen(0,'127.0.0.1',()=>{
  const base='http://127.0.0.1:'+server.address().port+'/#';
  const url=base+(process.argv.includes('--ai')?'ai':'studio');
  console.log('FOLIO  /  真人试衣间\n\nAI 服务配置　'+base+'ai\n我的试衣间　 '+base+'studio\n\n请保持窗口开启。关闭窗口将停止本机服务。');
  if(process.platform==='win32'&&process.stdout.isTTY){
   const explorer=require('node:path').join(process.env.SystemRoot,'explorer.exe');
   const child=spawn(explorer,[url],{windowsHide:true,stdio:'ignore',env:{SystemRoot:process.env.SystemRoot,PATH:process.env.PATH}});
   child.on('error',()=>console.log('请复制上方地址在浏览器打开。'));child.unref()
  }
 })
}

