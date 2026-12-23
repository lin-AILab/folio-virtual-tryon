'use strict';

const {spawn} = require('node:child_process');
const {createHash} = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');

const DEFAULT_FILE = path.resolve(__dirname, '.folio-private/ai-config.dat');
const MAX = 1024 * 1024;
const ERROR = {
  conflict: '配置已由另一个服务修改或正在保存。请重启本机服务，核对最新配置后再保存。',
  damaged: '配置文件已经损坏或当前 Windows 账户无法解密，已禁止覆盖。请用原账户启动服务或从备份恢复。',
  write: '无法安全保存配置。请检查项目私有目录的权限和可用空间。',
  format: '配置格式不正确或内容过大。',
  load: '需要先成功加载现有配置，才能保存。'
};
function failure(reason) {
  return Object.assign(new Error(ERROR[reason]), {
    safe:true, status:reason === 'conflict' || reason === 'load' ? 409 : reason === 'format' ? 400 : 500
  });
}

// This is a constant script, with no interpolation of filenames, keys or plaintext.
// The pipe carries four ASCII lines: operation, data, encoded path and previous digest.
// Save holds an OS file handle across compare + replace. DeleteOnClose releases the
// lock if the process exits unexpectedly. Only ciphertext goes through a temp file.
const PROGRAM = String.raw`
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
try {
  $op = [Console]::ReadLine()
  $data = [Convert]::FromBase64String([Console]::ReadLine())
  Add-Type -AssemblyName System.Security
  $scope = [Security.Cryptography.DataProtectionScope]::CurrentUser
  $salt = [Text.Encoding]::UTF8.GetBytes('FOLIO/ai-config/v1')
  if ($op -eq 'probe') {
    $data = [Security.Cryptography.ProtectedData]::Protect($data, $salt, $scope)
  }
  if ($op -eq 'read' -or $op -eq 'probe') {
    $plain = [Security.Cryptography.ProtectedData]::Unprotect($data, $salt, $scope)
    [Console]::Write([Convert]::ToBase64String($plain))
    exit 0
  }
  if ($op -ne 'save') { exit 1 }
  $target = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::ReadLine()))
  $expected = [Console]::ReadLine()
  $bytes = [Security.Cryptography.ProtectedData]::Protect($data, $salt, $scope)
  function Digest([byte[]]$buf) {
    $hash = [Security.Cryptography.SHA256]::Create()
    try { return [Convert]::ToBase64String($hash.ComputeHash($buf)) }
    finally { $hash.Dispose() }
  }
  $lockName = $target + '.lock'
  try {
    $handle = [IO.FileStream]::new($lockName, [IO.FileMode]::CreateNew, [IO.FileAccess]::ReadWrite,
      [IO.FileShare]::None, 4096, [IO.FileOptions]::DeleteOnClose)
  } catch [IO.IOException] {
    if ([IO.File]::Exists($lockName) -or ($_.Exception.HResult -band 65535) -in 32,80,183) { exit 9 }
    throw
  }
  try {
    $exists = [IO.File]::Exists($target)
    if ($exists) {
      $info = [IO.FileInfo]::new($target)
      if ($info.Length -gt 2097152 -or ($info.Attributes -band [IO.FileAttributes]::ReparsePoint)) { exit 9 }
      if ((Digest ([IO.File]::ReadAllBytes($target))) -cne $expected) { exit 9 }
    } elseif ($expected -ne '-') { exit 9 }
    $temp = $target + '.' + [Guid]::NewGuid().ToString('N') + '.tmp'
    $outstream = [IO.File]::Open($temp, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
    try {
      try { $outstream.Write($bytes, 0, $bytes.Length); $outstream.Flush($true) }
      finally { $outstream.Dispose() }
      if ($exists) { [IO.File]::Replace($temp, $target, [NullString]::Value) }
      else { [IO.File]::Move($temp, $target) }
    } finally {
      if ([IO.File]::Exists($temp)) { [IO.File]::Delete($temp) }
    }
    [Console]::Write((Digest $bytes))
  } finally { $handle.Dispose() }
} catch { exit 1 }
`;
const SCRIPT = Buffer.from(PROGRAM, 'utf16le').toString('base64');
function dpapi(op, bytes, file = '', digest = '-') {
  const system = process.env.SystemRoot || 'C:\\Windows';
  const exe = path.join(system, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const payload = [op, bytes.toString('base64'), Buffer.from(file).toString('base64'), digest, ''].join('\n');
  return new Promise((resolve, reject) => {
    const child = spawn(exe, ['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',SCRIPT], {
      cwd: system, windowsHide: true, stdio:['pipe','pipe','ignore'],
      env:{SystemRoot:system, WINDIR:system, PATH:path.join(system, 'System32')}
    });
    const timer = setTimeout(()=>child.kill(),18000);
    timer.unref();
    child.once('close',()=>clearTimeout(timer));
    child.once('error',()=>clearTimeout(timer));
    let output = '';
    const failed = () => reject(failure(op === 'save' ? 'write' : 'damaged'));
    child.stdout.setEncoding('ascii').on('data', chunk=>{
      output += chunk;
      if (output.length > 2 * MAX) child.kill();
    });
    child.on('error',failed);
    child.stdin.on('error',failed);
    child.stdout.on('error',failed);
    child.on('close', code=>{
      if (code === 9) return reject(failure('conflict'));
      if (code !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(output)) return failed();
      resolve(Buffer.from(output,'base64'));
    });
    child.stdin.end(payload,'ascii');
  });
}

function createVault({file = DEFAULT_FILE, memory = false} = {}) {
  const target = path.resolve(file);
  let persistent = !memory && process.platform === 'win32';
  let loaded = false, revision = '-', volatile = null, queue = Promise.resolve();
  function serialized(operation) {
    const next = queue.then(operation);
    queue = next.catch(()=>{});
    return next;
  }
  async function load() {
    loaded = false;
    if (!persistent) {
      loaded = true;
      return volatile === null ? null : JSON.parse(volatile);
    }
    let st;
    try { st = await fs.lstat(target); }
    catch (err) { if (err.code !== 'ENOENT') throw failure('damaged'); }
    if (!st) {
      if (revision !== '-') throw failure('conflict');
      const probe = Buffer.from('folio');
      try { persistent = (await dpapi('probe',probe)).equals(probe); }
      catch { persistent = false; }
      loaded = true;
      return null;
    }
    try {
      if (!st.isFile() || st.size < 1 || st.size > MAX * 2) throw failure('damaged');
      const content = await fs.readFile(target);
      const decrypted = await dpapi('read', content);
      const value = JSON.parse(decrypted.toString('utf8'));
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw failure('damaged');
      revision = createHash('sha256').update(content).digest('base64');
      loaded = true;
      return value;
    } catch { throw failure('damaged'); }
  }
  async function save(value) {
    if (!loaded) throw failure('load');
    let json;
    try {
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw failure('format');
      json = JSON.stringify(value);
      if (!json.startsWith('{') || Buffer.byteLength(json)>MAX) throw failure('format');
    } catch { throw failure('format'); }
    if (!persistent) { volatile = json; return; }
    try {
      await fs.mkdir(path.dirname(target),{recursive:true,mode:0o700});
      const result = await dpapi('save',Buffer.from(json),target,revision);
      if (result.length !== 32) throw failure('write');
      revision = result.toString('base64');
    } catch (err) {
      if (err?.safe) throw err;
      throw failure('write');
    }
  }
  return {
    get persistent(){return persistent},
    get notice(){return persistent ? '配置由当前 Windows 账户加密保存在本机。' : '当前仅保存在本机服务内存中，服务关闭后清除。'},
    changed:()=>serialized(async()=>{
      if(!persistent)return false;
      try{
        const st=await fs.lstat(target);
        if(!st.isFile()||st.size>MAX*2)throw failure('damaged');
        return createHash('sha256').update(await fs.readFile(target)).digest('base64')!==revision
      }catch(e){
        if(e.code==='ENOENT')return revision!=='-';
        throw failure('damaged')
      }
    }),
    load:()=>serialized(load),
    save:value=>serialized(()=>save(value))
  };
}
module.exports = {createVault};
