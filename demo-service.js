'use strict';
// This build contains no service client. Do not detect a loopback server.
const AIService = Object.freeze({
 online:false,
 info:async()=>({ready:false,reason:'体验版仅提供内置样例。'}),
 config:async()=>{throw Error('体验版没有密钥配置入口。')},
 generate:async()=>{throw Error('请使用浏览器本地预览。')}
});

