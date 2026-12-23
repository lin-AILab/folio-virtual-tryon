'use strict';
// Node 22+. No provider credentials, response text or signed image URLs are logged.
const http = require('node:http');
const https = require('node:https');
const dns = require('node:dns/promises');
const { BlockList, isIP } = require('node:net');
const { addAbortListener } = require('node:events');

const MB = 1024 * 1024;
const protocols = ['dashscope', 'openai-json', 'openai-form', 'gemini'];
const nativeImages = '/services/aigc/multimodal-generation/generation';
const aspects = { '1024x1536': '2:3', '1152x2048': '9:16', '1024x1024': '1:1', '1536x1024': '3:2' };
const loopback = new Set(['127.0.0.1', '[::1]', 'localhost']);
class ProviderError extends Error {
  constructor(status, message) { super(message); this.status = status; this.safe = true; }
}
function check(value, message, status = 400) {
  if (!value) throw new ProviderError(status, message);
}
const privateHost = '仅支持 HTTPS 公网服务或明确指定的本机回环地址。';
const invalidURL = '请填写完整的 API 接口地址，不要包含账号、密码、密钥、查询参数或锚点。';
const large = '接口返回内容过大，请降低图片分辨率或更换服务。';
const missing = '没有收到可用的 PNG、JPEG 或 WebP 图片，请检查接口协议及模型能力。';

const blocked = new BlockList();
for (const entry of [
  '0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16',
  '172.16.0.0/12', '192.0.0.0/24', '192.0.2.0/24', '192.88.99.0/24', '192.168.0.0/16',
  '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24', '224.0.0.0/3',
  '2001::/23', '2001:db8::/32', '2002::/16', '3fff::/20'
]) {
  const [address, prefix] = entry.split('/');
  blocked.addSubnet(address, Number(prefix), isIP(address) === 6 ? 'ipv6' : 'ipv4');
}
const unicast6 = new BlockList();
unicast6.addSubnet('2000::', 3, 'ipv6');
function isPublic(address) {
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, 'ipv4');
  return family === 6 && unicast6.check(address, 'ipv6') && !blocked.check(address, 'ipv6');
}
function parseEndpoint(raw, imageFrom) {
  const image = Boolean(imageFrom), invalid = image ? missing : invalidURL;
  check(typeof raw === 'string' && raw.length <= (image ? 12000 : 2048) &&
    /^https?:\/\/[^/]/i.test(raw) && !/[\s\\#\u0000-\u001f]/.test(raw) && (image || !raw.includes('?')), invalid);
  const authority = raw.slice(raw.indexOf('//') + 2).split(/[/?]/, 1)[0];
  check(!/[@%]/.test(authority), invalid);
  let url;
  try { url = new URL(raw); } catch { throw new ProviderError(400, invalid); }
  check(!url.username && !url.password && url.port !== '0', invalid);
  const host = url.hostname;
  const ip = host.replace(/^\[|\]$/g, '');
  if (loopback.has(host)) {
    // Never let a remote provider choose a local image download destination.
    check((!image || url.origin === imageFrom) &&
      /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i.test(authority), privateHost);
  } else {
    const domain = host.replace(/\.$/, '');
    check(url.protocol === 'https:' && (isIP(ip) ? isPublic(ip) :
      domain.includes('.') && !/(?:^|\.)(?:internal|localhost|local|lan|home|arpa|onion)$/.test(domain)), privateHost);
  }
  return url;
}
function normalizeBase(baseUrl, protocol = 'openai-json') {
  check(protocols.includes(protocol), '请选择支持的图像服务协议。');
  const url = parseEndpoint(typeof baseUrl === 'string' ? baseUrl.trim() : '');
  check(!/%(?:2f|5c|3f|23|00|25)/i.test(url.pathname), invalidURL);
  let path = url.pathname.replace(/\/+$/, '');
  if (protocol === 'dashscope') {
    const domestic = /^(?:dashscope|[a-z0-9][a-z0-9-]{0,61}[a-z0-9]\.cn-beijing\.maas)\.aliyuncs\.com$/;
    check(url.protocol === 'https:' && !url.port && domestic.test(url.hostname) &&
      ['', '/api/v1', '/api/v1' + nativeImages].includes(path),
      '百炼北京接口请使用北京共享地址或本业务空间的 cn-beijing 专属地址，路径为 /api/v1。');
    return url.origin + '/api/v1';
  }
  path = path.replace(/\/(?:images\/(?:edits|generations)|models(?:\/[\w.-]+:generateContent)?)$/i, '');
  return url.origin + (path || (protocol === 'gemini' ? '/v1beta' : '/v1'));
}

// Resolve once, reject mixed public/private results and pin the checked IP for
// this connection. HTTPS still verifies the original hostname and certificate.
async function resolveTarget(url, signal) {
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (host === 'localhost') return { address: '127.0.0.1', family: 4 };
  if (isIP(host)) return { address: host, family: isIP(host) };
  const records = await new Promise((resolve, reject) => {
    const sub = addAbortListener(signal, () => reject(signal.reason));
    dns.lookup(host, { all: true, order: 'ipv4first' }).then(resolve, reject)
      .finally(() => sub[Symbol.dispose]());
  });
  check(records.length && records.every(r => isPublic(r.address)), privateHost, 403);
  return records[0];
}
async function pinnedRequest(url, init) {
  const selected = await resolveTarget(url, init.signal);
  const payload = new Request(url, init);
  const body = init.body ? Buffer.from(await payload.arrayBuffer()) : null;
  init.signal.throwIfAborted();
  const headers = Object.fromEntries(payload.headers);
  headers['accept-encoding'] = 'identity';
  if (body) headers['content-length'] = String(body.length);
  return new Promise((resolve, reject) => {
    const transport = url.protocol === 'https:' ? https : http;
    const req = transport.request(url, {
      method: init.method, headers, signal: init.signal, agent: false,
      autoSelectFamily: false, rejectUnauthorized: true,
      lookup(_host, opts, callback) {
        if (opts.all) callback(null, [selected]);
        else callback(null, selected.address, selected.family);
      }
    }, res => {
      resolve({ status: res.statusCode, body: res,
        headers: { get: name => res.headers[name.toLowerCase()] } });
    });
    req.once('error', reject);
    req.end(body);
  });
}
async function discard(body) {
  if (body?.destroy) body.destroy();
  else await body?.cancel?.().catch(() => {});
}
async function send(url, opts, init) {
  const headers = { Accept: 'application/json', ...init.headers };
  const settings = { ...init, headers, signal: opts.signal, redirect: 'error' };
  opts.signal.throwIfAborted();
  // Injected fixtures use the same fetch-compatible request shape. The native
  // transport is used even when a caller explicitly supplies global fetch.
  const res = opts.request === fetch ? await pinnedRequest(url, settings)
    : await opts.request(url.href, settings);
  if (res.redirected || (res.status >= 300 && res.status < 400)) {
    await discard(res.body);
    throw new ProviderError(502, '接口返回了重定向，请填写最终服务地址。');
  }
  if (res.status < 200 || res.status > 299) {
    await discard(res.body);
    if (res.status === 401) throw new ProviderError(503, '认证失败，请检查 API 密钥。');
    if (res.status === 403) throw new ProviderError(503, '权限不足，请检查密钥和模型权限。');
    if (res.status === 429) throw new ProviderError(429, '请求受限，请检查配额或稍后重试。');
    if ([404, 405, 501].includes(res.status)) {
      const e = new ProviderError(503, '接口或模型不存在，请核对地址、协议和模型名称。');
      e.unsupported = true;
      throw e;
    }
    if (res.status >= 400 && res.status < 500)
      throw new ProviderError(422, '服务未接受请求，请检查模型、格式和图片参数。');
    throw new ProviderError(502, '图像服务暂时不可用，请稍后重试。');
  }
  return res;
}
async function readBody(res, limit) {
  if (Number(res.headers.get('content-length')) > limit) {
    await discard(res.body);
    throw new ProviderError(502, large);
  }
  const chunks = [];
  let bytes = 0;
  if (res.body) for await (const chunk of res.body) {
    bytes += chunk.byteLength;
    check(bytes <= limit, large, 502);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, bytes);
}
async function readJSON(res, limit) {
  const data = await readBody(res, limit);
  let result;
  try { result = JSON.parse(data.toString('utf8')); }
  catch { throw new ProviderError(502, '接口未返回有效的 JSON，请核对接口地址和协议。'); }
  check(result && typeof result === 'object' && !result.error,
    '接口响应异常，请检查凭据和服务权限。', 502);
  return result;
}

function options(profile, input, timeout) {
  const { baseUrl, protocol, apiKey = '', model, size = 'auto', quality = 'auto' } = profile;
  check(protocols.includes(protocol), '请选择支持的图像服务协议。');
  const base = normalizeBase(baseUrl, protocol);
  const gemini = protocol === 'gemini';
  check(typeof apiKey === 'string' && /^[!-~]{0,4096}$/.test(apiKey) &&
    (apiKey || loopback.has(new URL(base).hostname)), '请填写有效的 API 密钥。');
  check(typeof model === 'string' && model.trim() && model.length <= 200 && !/[\u0000-\u001F]/.test(model),
    '请填写有效的模型名称。');
  const name = gemini ? model.trim().replace(/^models\//, '') : model.trim();
  if (gemini) check(/^[\w-][\w.-]{0,190}$/.test(name), '请检查 Gemini 模型名称。');
  check(size === 'auto' || Object.hasOwn(aspects, size), '图片尺寸无效。');
  check(['auto', 'medium', 'high'].includes(quality), '图片质量选项无效。');
  const headers = !apiKey ? {} : gemini ?
    { 'x-goog-api-key': apiKey } : { Authorization: 'Bearer ' + apiKey };
  const deadline = AbortSignal.timeout(timeout);
  const signal = input.signal ? AbortSignal.any([input.signal, deadline]) : deadline;
  return { base, name, protocol, headers, gemini, size, quality, signal, request: input.request ?? fetch };
}
function sanitized(err, signal) {
  if (err instanceof ProviderError) return err;
  if (signal?.aborted || err?.name === 'TimeoutError' || err?.name === 'AbortError')
    return new ProviderError(504, '服务响应超时或操作已取消。');
  return new ProviderError(502, '无法连接服务，请检查地址、证书和网络。');
}
async function probe(profile, input = {}) {
  let opts;
  try {
    opts = options(profile, input, 15000);
    const china = opts.protocol === 'dashscope';
    const path = china ? '/models?model=' + encodeURIComponent(opts.name)
      : opts.gemini ? '/models?pageSize=1000' : '/models';
    const res = await send(new URL(opts.base + path), opts, { method: 'GET', headers: opts.headers });
    const list = await readJSON(res, 4 * MB);
    if (china) check(!list.code && list.success !== false,
      '无法查询百炼模型，请检查北京地域密钥和业务空间。', 503);
    const rows = china ? list.output?.models ?? list.data : opts.gemini ? list.models : list.data;
    if (!Array.isArray(rows))
      return { ok: false, level: 'warning', message: '接口可达，模型列表格式不匹配，请检查所选协议。' };
    const found = rows.some(row => china ? (row?.model ?? row?.id) === opts.name : opts.gemini ?
      row?.name === 'models/' + opts.name || row?.name === opts.name : row?.id === opts.name);
    if (!found) return { ok: false, level: 'warning',
      message: '已连接，返回列表中未找到指定模型。请核对名称和访问权限。' };
    return { ok: true, level: 'success', message: '连接成功，已找到该模型。尚未测试出图。' };
  } catch (err) {
    if (err instanceof ProviderError && err.unsupported)
      return { ok: false, level: 'warning', message: '服务可达，模型列表接口不可用。请核对地址或咨询服务商。' };
    return { ok: false, level: 'error', message: sanitized(err, opts?.signal).message };
  }
}

// Only the metadata and image fields required by each protocol are forwarded.
function inputImage(value) {
  check(typeof value === 'string' && value.length <= 16 * MB, '请检查参考图片大小。');
  const prefix = /^data:(image\/(?:png|jpeg|webp));base64,/.exec(value);
  check(prefix, '参考图片格式无效。');
  const data = value.slice(prefix[0].length);
  check(data.length > 24 && data.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(data),
    '请检查参考图片。');
  return { mimeType: prefix[1], data };
}
function build(opts, job) {
  const { task, images, prompt } = job;
  const background = task === 'background';
  check(['model', 'outfit', 'background'].includes(task) && typeof prompt === 'string' &&
    prompt.trim().length && prompt.length <= 24000, '图像任务格式无效。');
  check(Array.isArray(images) && images.length <= 8 && (background ? !images.length : images.length > 0),
    '请核对任务所需的参考图片。');
  const refs = images.map(inputImage);
  const { name, size, quality, base, headers } = opts;
  let path, body;
  if (opts.protocol === 'dashscope') {
    check(prompt.length <= 5000, '请缩短试穿或场景描述后再试。');
    path = nativeImages;
    const parameters = { n: 1 };
    if (size !== 'auto') parameters.size = size.replace('x','*');
    // Preserve the reference order used in the Chinese fitting prompt.
    // Scene requests contain only a text part and never include a portrait.
    const content = [...images.map(image => ({ image })), { text: prompt }];
    body = { model: name, input: { messages: [{role:'user', content}] }, parameters };
  } else if (opts.gemini) {
    path = '/models/' + name + ':generateContent';
    const generationConfig = { responseModalities: ['TEXT','IMAGE'] };
    if (size !== 'auto') generationConfig.imageConfig = { aspectRatio: aspects[size] };
    const parts = [{ text: prompt }, ...refs.map(inlineData => ({ inlineData }))];
    body = { contents: [{ role: 'user', parts }], generationConfig };
  } else {
    path = background ? '/images/generations' : '/images/edits';
    body = { model: name, prompt, n: 1 };
    if (size !== 'auto') body.size = size;
    if (quality !== 'auto') body.quality = quality;
    if (/^gpt-image-/i.test(name)) body.output_format = 'png';
    if (!background) {
      if (/^gpt-image-1(?:[.-]|$)/.test(name) && !name.includes('mini')) body.input_fidelity = 'high';
      if (opts.protocol === 'openai-form') {
        const form = new FormData();
        for (const [field, value] of Object.entries(body)) form.set(field, String(value));
        refs.forEach(({ data, mimeType }, i) => form.append(refs.length === 1 ? 'image' : 'image[]',
          new Blob([Buffer.from(data, 'base64')], { type: mimeType }), 'ref' + (i + 1) + '.' + mimeType.slice(6)));
        return [new URL(base + path), { method: 'POST', headers, body: form }];
      }
      body.images = images.map(image_url => ({ image_url }));
    }
  }
  return [new URL(base + path), {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  }];
}
function checkImage(buffer) {
  check(buffer.length <= 16 * MB, large, 502);
  const data = buffer.toString('latin1', 0, 16);
  let mime;
  if (data === '\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR' && buffer.length >= 45 &&
    buffer.toString('latin1', buffer.length - 8, buffer.length - 4) === 'IEND') {
    const w = buffer.readUInt32BE(16), h = buffer.readUInt32BE(20);
    check(w && h && w * h <= 40_000_000, missing, 502);
    mime = 'image/png';
  } else if (buffer.length >= 32 && data.startsWith('\xff\xd8\xff') && buffer.readUInt16BE(buffer.length - 2) === 0xffd9)
    mime = 'image/jpeg';
  else if (buffer.length >= 24 && data.startsWith('RIFF') && ['WEBPVP8 ', 'WEBPVP8L', 'WEBPVP8X'].includes(data.slice(8)) &&
    buffer.readUInt32LE(4) + 8 === buffer.length) mime = 'image/webp';
  check(mime, missing, 502);
  return { image: 'data:' + mime + ';base64,' + buffer.toString('base64') };
}
async function extract(result, opts) {
  let data;
  if (opts.gemini) {
    const parts = result.candidates?.[0]?.content?.parts;
    check(Array.isArray(parts), missing, 502);
    const part = parts.find(item => item && !item.thought && (item.inlineData || item.inline_data));
    const inline = part?.inlineData || part?.inline_data;
    check(/^image\/(?:jpeg|png|webp)$/.test(inline?.mimeType || inline?.mime_type), missing, 502);
    data = inline.data;
  } else {
    let first = result.data?.[0];
    if (opts.protocol === 'dashscope') {
      check(!result.code && result.output?.task_status !== 'FAILED',
        '百炼没有完成出图，请检查模型权限、图片和可用额度。', 502);
      const content = result.output?.choices?.[0]?.message?.content;
      const image = Array.isArray(content) && content.find(part => typeof part?.image === 'string')?.image;
      check(image, missing, 502);
      // Signed OSS URLs never reach the browser. Do not forward the API key.
      first = { url: image };
    }
    data = first?.b64_json;
    if (!data && first?.url) {
      const url = parseEndpoint(first.url, new URL(opts.base).origin);
      const download = await send(url, opts, { method: 'GET', headers: { Accept: 'image/png,image/jpeg,image/webp' } });
      const type = download.headers.get('content-type')?.split(';')[0].toLowerCase().trim();
      if (!['image/png','image/jpeg','image/webp','application/octet-stream'].includes(type)) {
        await discard(download.body);
        throw new ProviderError(502, missing);
      }
      return checkImage(await readBody(download, 16 * MB));
    }
  }
  check(typeof data === 'string' && data.length <= 23 * MB && data.length % 4 === 0 &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(data), missing, 502);
  return checkImage(Buffer.from(data, 'base64'));
}
async function generate(profile, job, input = {}) {
  let opts;
  try {
    opts = options(profile, input, profile.protocol === 'dashscope' ? 600000 : 180000);
    const [url, init] = build(opts, job);
    const res = await send(url, opts, init);
    const result = await readJSON(res, 24 * MB);
    return await extract(result, opts);
  } catch (err) {
    throw sanitized(err, opts?.signal);
  }
}
module.exports = { normalizeBase, generate, probe };
