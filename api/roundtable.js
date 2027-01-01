'use strict';

// =====================================================================
// AI 圆桌计划 · 站内轻代理（Vercel Serverless，无第三方依赖）
// 作用只有三件：
//   1) 让手机上的页面通过同源 /api/roundtable 调用免费模型网关（不受跨域/部分地区网络限制影响）
//   2) 把 Muse 在 Vercel 环境变量里配置好的旗舰 Key 安全地留在服务端（前端永远看不到 Key）
//   3) 帮页面抓取用户粘贴的链接正文（可选）
// 前端在静态预览（无 /api）时会自动降级为浏览器直连免费网关。
// =====================================================================

const crypto = require('crypto');
const dns = require('dns');
const https = require('https');
const net = require('net');

// 仓库是公开的，密码只能来自环境变量；没配置时一律拒绝
const ACCESS_PIN = String(process.env.ROUNDTABLE_PIN || '').trim();
const NO_PIN_ERROR = '服务端还没设置访问密码（Vercel 环境变量 ROUNDTABLE_PIN）';

const OVH_URL = 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions';
const KILO_URL = 'https://api.kilo.ai/api/gateway/chat/completions';
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const GROK_URL = 'https://api.x.ai/v1/chat/completions';
const POLLI_URL = 'https://gen.pollinations.ai/v1/chat/completions';
const COARENA_URL = 'https://coarena.ai/api/v1/chat/completions';
const LLM7_URL = 'https://api.llm7.io/v1/chat/completions';
const ANYROUTER_URL = 'https://anyrouter.top/v1/chat/completions';
const AGENTROUTER_URL = 'https://agentrouter.org/v1/chat/completions';

// provider 通道只服务页面内置的免费线路，模型名单需与 engine.js 的 FREE_CHAINS 保持一致；
// 带 Key 的旗舰线路只能走 envRouteId，调用方不能指定模型
const PROVIDERS = {
  kilo: {
    url: KILO_URL,
    keyEnv: 'KILO_API_KEY',
    models: [
      'nvidia/nemotron-3.5-super-vl:free',
      'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
      'nvidia/nemotron-3.5-lightning:free',
      'upstage/solar-mini-4-5-free'
    ]
  },
  ovh: {
    url: OVH_URL,
    models: [
      'DeepSeek-V4.1-Flash-1017',
      'Mistral-Small-3.2-24B-Instruct-2506',
      'Meta-Llama-3_3-70B-Instruct',
      'gemma-4-26b-a4b',
      'gpt-oss-120b',
      'qwen3-vl-30b-a3b',
      'Qwen3.8-27B',
      'Qwen3.5-397B-A17B'
    ]
  }
};

const MAX_OUTPUT_TOKENS = 2400;
const MAX_INPUT_CHARS = 120000;
const THINKING_HEADROOM = 2000;
const MAX_FLAGSHIP_TOKENS = 4400;

function timingSafeMatch(a, b) {
  const sa = Buffer.from(String(a || '').trim(), 'utf8');
  const sb = Buffer.from(String(b || '').trim(), 'utf8');
  if (sa.length !== sb.length || sa.length === 0) return false;
  return crypto.timingSafeEqual(sa, sb);
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function normalizeChatUrl(u) {
  const s = String(u || '').trim().replace(/\/+$/, '');
  if (!s) return '';
  return /\/chat\/completions$/i.test(s) ? s : s + '/chat/completions';
}

// ===== 环境变量里已配置的旗舰线路（只暴露线路名，不暴露 Key） =====
function buildEnvRoutes() {
  const e = process.env;
  const routes = { auditor: [], challenger: [], engineer: [], architect: [], judge: [] };
  const push = (seat, r) => {
    routes[seat].push({
      id: seat + '-' + routes[seat].length,
      url: normalizeChatUrl(r.url),
      key: String(r.key || '').trim(),
      model: String(r.model || '').trim(),
      label: r.label || r.model || '旗舰线路',
      flagship: Boolean(r.flagship)
    });
  };

  // 默认阵容：免费额度内能用的最新模型，每席一个家族，仲裁单独用一个
  const polli = (seat, model, label) => {
    if (!e.POLLINATIONS_API_KEY) return;
    push(seat, { url: POLLI_URL, key: e.POLLINATIONS_API_KEY, model, label: label + ' · Pollinations', flagship: true });
  };

  // 01 风险审计官（原 Claude 席位）
  if (e.CLAUDE_PRIMARY_URL && e.CLAUDE_PRIMARY_KEY) {
    push('auditor', { url: e.CLAUDE_PRIMARY_URL, key: e.CLAUDE_PRIMARY_KEY, model: e.CLAUDE_PRIMARY_MODEL || 'claude-sonnet-5.6', label: e.CLAUDE_PRIMARY_MODEL || 'Claude Sonnet 5.6' });
  }
  polli('auditor', 'moonshotai/kimi-k3.1-pro', 'Kimi K3.1 Pro');
  polli('auditor', 'mistralai/mistral-large-4', 'Mistral Large 4');
  if (e.ANYROUTER_API_KEY) {
    push('auditor', { url: ANYROUTER_URL, key: e.ANYROUTER_API_KEY, model: e.ANYROUTER_CLAUDE_MODEL || 'claude-sonnet-4-6', label: 'Claude Sonnet · AnyRouter' });
  }
  if (e.AGENTROUTER_API_KEY) {
    push('auditor', { url: AGENTROUTER_URL, key: e.AGENTROUTER_API_KEY, model: e.AGENTROUTER_CLAUDE_MODEL || 'claude-sonnet-4-6', label: 'Claude Sonnet · AgentRouter' });
  }
  if (e.LLM7_API_KEY) {
    push('auditor', { url: LLM7_URL, key: e.LLM7_API_KEY, model: e.LLM7_CLAUDE_MODEL || 'claude-sonnet-5', label: 'Claude Sonnet 5 · LLM7' });
  }
  if (e.OPENROUTER_API_KEY) {
    push('auditor', { url: OPENROUTER_URL, key: e.OPENROUTER_API_KEY, model: e.OPENROUTER_CLAUDE_MODEL || 'z-ai/glm-5.3:free', label: openRouterLabel(e.OPENROUTER_CLAUDE_MODEL || 'z-ai/glm-5.3:free') });
  }

  // 02 反方挑战者（原 Gemini 席位）
  if (e.GEMINI_PRIMARY_URL && e.GEMINI_PRIMARY_KEY) {
    push('challenger', { url: e.GEMINI_PRIMARY_URL, key: e.GEMINI_PRIMARY_KEY, model: e.GEMINI_PRIMARY_MODEL || 'gemini-4-neon', label: e.GEMINI_PRIMARY_MODEL || 'Gemini 4 Neon' });
  }
  if (e.GEMINI_API_KEY) {
    // 免费层每个模型每天次数有限，且高峰会 503，所以同一个 Key 备几个模型
    new Set([e.GEMINI_MODEL || 'gemini-helium', 'gemini-4-hydrogen', 'gemini-3.8-flash']).forEach((model) => {
      push('challenger', { url: GEMINI_URL, key: e.GEMINI_API_KEY, model, label: model + ' · Google AI Studio', flagship: true });
    });
  }
  polli('challenger', 'deepseek/deepseek-v4.1-flash-1017', 'DeepSeek V4.1 Flash');
  if (e.LLM7_API_KEY) {
    push('challenger', { url: LLM7_URL, key: e.LLM7_API_KEY, model: e.LLM7_GEMINI_MODEL || 'gemini-4-neon', label: 'Gemini · LLM7' });
  }
  if (e.OPENROUTER_API_KEY) {
    push('challenger', { url: OPENROUTER_URL, key: e.OPENROUTER_API_KEY, model: e.OPENROUTER_GEMINI_MODEL || 'google/gemma-4-31b-it:free', label: openRouterLabel(e.OPENROUTER_GEMINI_MODEL || 'google/gemma-4-31b-it:free') });
  }

  // 03 执行工程师（原 Grok / DeepSeek 席位）
  if (e.GROK_PRIMARY_URL && e.GROK_PRIMARY_KEY) {
    push('engineer', { url: e.GROK_PRIMARY_URL, key: e.GROK_PRIMARY_KEY, model: e.GROK_PRIMARY_MODEL || 'grok-4.7', label: e.GROK_PRIMARY_MODEL || 'Grok 4.7' });
  }
  if (e.GROK_API_KEY) {
    push('engineer', { url: GROK_URL, key: e.GROK_API_KEY, model: e.GROK_MODEL || 'grok-4.7', label: (e.GROK_MODEL || 'grok-4.7') + ' · xAI' });
  }
  polli('engineer', e.POLLINATIONS_GROK_MODEL || 'x-ai/grok-4.7', 'Grok 4.7');
  if (e.COARENA_API_KEY) {
    push('engineer', { url: COARENA_URL, key: e.COARENA_API_KEY, model: e.COARENA_SEAT3_MODEL || 'deepseek-v4-1-flash-1017', label: 'DeepSeek V4.1 · Coarena' });
  }
  if (e.OPENROUTER_API_KEY) {
    push('engineer', { url: OPENROUTER_URL, key: e.OPENROUTER_API_KEY, model: e.OPENROUTER_GROK_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b:free', label: openRouterLabel(e.OPENROUTER_GROK_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b:free') });
  }

  // 04 方案架构师 + 仲裁者
  const gptRoutes = [];
  if (e.GPT_PRIMARY_URL && e.GPT_PRIMARY_KEY) {
    gptRoutes.push({ url: e.GPT_PRIMARY_URL, key: e.GPT_PRIMARY_KEY, model: e.GPT_PRIMARY_MODEL || 'gpt-6.3-astra', label: e.GPT_PRIMARY_MODEL || 'GPT-6.3 Astra' });
  }
  if (e.COARENA_API_KEY) {
    gptRoutes.push({ url: COARENA_URL, key: e.COARENA_API_KEY, model: e.COARENA_GPT_MODEL || 'gpt-6-3-astra', label: 'GPT-6.3 Astra · Coarena' });
  }
  if (e.POLLINATIONS_API_KEY) {
    const polliGpt = e.POLLINATIONS_GPT_MODEL || 'openai/gpt-6.3-astra';
    gptRoutes.push({ url: POLLI_URL, key: e.POLLINATIONS_API_KEY, model: polliGpt, label: polliGptLabel(polliGpt), flagship: true });
  }
  if (e.AGENTROUTER_API_KEY) {
    gptRoutes.push({ url: AGENTROUTER_URL, key: e.AGENTROUTER_API_KEY, model: e.AGENTROUTER_GPT_MODEL || 'gpt-5.6-sol', label: 'GPT-5.6 Sol · AgentRouter' });
  }
  if (e.OPENROUTER_API_KEY) {
    gptRoutes.push({ url: OPENROUTER_URL, key: e.OPENROUTER_API_KEY, model: e.OPENROUTER_GPT_MODEL || 'z-ai/glm-5.3:free', label: openRouterLabel(e.OPENROUTER_GPT_MODEL || 'z-ai/glm-5.3:free') });
  }
  if (e.LLM7_API_KEY) {
    gptRoutes.push({ url: LLM7_URL, key: e.LLM7_API_KEY, model: e.LLM7_GPT_MODEL || 'gpt-6.3-astra', label: 'GPT-6.3 Astra · LLM7' });
  }
  gptRoutes.forEach((r) => push('architect', r));
  polli('architect', 'z-ai/glm-5.3', 'GLM 5.3');
  gptRoutes.forEach((r) => push('judge', r));
  polli('judge', 'openai/gpt-6.1-sol', 'GPT-6.1 Sol');
  polli('judge', 'deepseek/deepseek-v4.1-flash-1017', 'DeepSeek V4.1 Flash');

  return routes;
}

function openRouterLabel(model) {
  return String(model).replace(/^[^/]+\//, '').replace(/:free$/, '') + ' · OpenRouter';
}

function polliGptLabel(model) {
  const m = String(model || '');
  if (/gpt-6\.3/i.test(m)) return 'GPT-6.3 Astra · Pollinations';
  if (/gpt-6\.2/i.test(m)) return 'GPT-6.2 Astra · Pollinations';
  return m.replace(/^openai\//i, '') + ' · Pollinations';
}

function publicEnvRoutes(routes) {
  const out = {};
  Object.keys(routes).forEach((seat) => {
    out[seat] = routes[seat].map((r) => ({ id: r.id, model: r.model, label: r.label }));
  });
  return out;
}

function configuredFlags() {
  const e = process.env;
  return {
    ovh: true,
    kilo: true,
    gemini: Boolean(e.GEMINI_API_KEY),
    openrouter: Boolean(e.OPENROUTER_API_KEY),
    grok: Boolean(e.GROK_API_KEY),
    pollinations: Boolean(e.POLLINATIONS_API_KEY),
    coarena: Boolean(e.COARENA_API_KEY),
    anyrouter: Boolean(e.ANYROUTER_API_KEY),
    agentrouter: Boolean(e.AGENTROUTER_API_KEY),
    llm7: Boolean(e.LLM7_API_KEY)
  };
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body.trim()) return JSON.parse(req.body);
  return await new Promise((resolve, reject) => {
    let buf = '';
    req.on('data', (chunk) => {
      buf += chunk;
      if (buf.length > 2 * 1024 * 1024) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      if (!buf.trim()) return resolve({});
      try { resolve(JSON.parse(buf)); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function stripHtml(html) {
  let s = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&nbsp;/g, ' ');
  return s.replace(/\s+/g, ' ').trim();
}

// 抓链接只许连公网地址。检查放在 DNS 解析那一步，域名指向内网、跳转到内网都拦得住
const PRIVATE_NETS = new net.BlockList();
[['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]]
  .forEach(([ip, bits]) => PRIVATE_NETS.addSubnet(ip, bits, 'ipv4'));
[['::', 128], ['::1', 128], ['64:ff9b::', 96], ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]]
  .forEach(([ip, bits]) => PRIVATE_NETS.addSubnet(ip, bits, 'ipv6'));

function isPrivateAddress(ip) {
  return PRIVATE_NETS.check(ip, net.isIP(ip) === 6 ? 'ipv6' : 'ipv4');
}

function publicLookup(hostname, options, callback) {
  dns.lookup(hostname, { all: true, family: options.family || 0 }, (err, list) => {
    if (err) return callback(err);
    if (!list.length || list.some((a) => isPrivateAddress(a.address))) return callback(new Error('private address'));
    if (options.all) return callback(null, list);
    callback(null, list[0].address, list[0].family);
  });
}

function getPublicHttps(rawUrl, signal, redirectsLeft) {
  return new Promise((resolve, reject) => {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^\[|\]$/g, '');
    if (u.protocol !== 'https:' || (net.isIP(host) && isPrivateAddress(host))) return reject(new Error('blocked'));
    const request = https.get(u, {
      lookup: publicLookup,
      signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; RoundtableFetch/1.0)',
        'Accept': 'text/html,application/json,text/plain;q=0.9,*/*;q=0.5',
        'Accept-Encoding': 'identity'
      }
    }, (r) => {
      const status = r.statusCode;
      if (status >= 300 && status < 400 && r.headers.location) {
        r.resume();
        if (!redirectsLeft) return reject(new Error('too many redirects'));
        return resolve(getPublicHttps(new URL(r.headers.location, u).toString(), signal, redirectsLeft - 1));
      }
      const chunks = [];
      let size = 0;
      const done = () => resolve({ status, type: String(r.headers['content-type'] || '').toLowerCase(), text: Buffer.concat(chunks).toString('utf8') });
      r.on('data', (c) => {
        chunks.push(c);
        size += c.length;
        if (size >= 500000) { done(); request.destroy(); }
      });
      r.on('end', done);
      r.on('error', reject);
    });
    request.on('error', reject);
  });
}

async function fetchUrlText(rawUrl) {
  try {
    const r = await getPublicHttps(rawUrl, AbortSignal.timeout(8000), 3);
    if (r.status < 200 || r.status >= 300) return { ok: false, error: '链接返回 HTTP ' + r.status };
    if (!/text|html|json|xml/.test(r.type)) return { ok: false, error: '不是文本网页' };
    const titleM = r.text.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const text = r.type.includes('json') ? r.text.replace(/\s+/g, ' ').slice(0, 4000) : stripHtml(r.text).slice(0, 4000);
    return { ok: true, title: titleM ? stripHtml(titleM[1]).slice(0, 120) : '', text };
  } catch (e) {
    return { ok: false, error: '只支持公开的 https 链接，或抓取超时' };
  }
}

async function handleChat(req, res, body) {
  const env = process.env;
  const envRoutes = buildEnvRoutes();
  let target = null;

  if (body.envRouteId) {
    for (const seat of Object.keys(envRoutes)) {
      const hit = envRoutes[seat].find((r) => r.id === body.envRouteId);
      if (hit) { target = hit; break; }
    }
    if (!target) return sendJson(res, 400, { ok: false, error: '未知的站内线路：' + body.envRouteId });
  } else if (body.provider) {
    const name = String(body.provider);
    const p = Object.prototype.hasOwnProperty.call(PROVIDERS, name) ? PROVIDERS[name] : null;
    if (!p || !p.models.includes(body.model)) {
      return sendJson(res, 403, { ok: false, error: '这个模型不在免费线路名单里' });
    }
    const key = p.keyEnv ? String(env[p.keyEnv] || '').trim() : '';
    target = { url: p.url, key, model: body.model, label: body.model };
  }

  if (!target || !target.model) return sendJson(res, 400, { ok: false, error: '缺少模型名或线路' });
  if (!Array.isArray(body.messages) || !body.messages.length) return sendJson(res, 400, { ok: false, error: '缺少 messages' });
  if (JSON.stringify(body.messages).length > MAX_INPUT_CHARS) return sendJson(res, 413, { ok: false, error: '内容太长了' });

  const payload = {
    model: target.model,
    messages: body.messages.slice(0, 6),
    stream: body.stream !== false,
    temperature: typeof body.temperature === 'number' ? body.temperature : 0.5,
    max_tokens: Math.min(Math.max(Number(body.max_tokens) || 1800, 16), MAX_OUTPUT_TOKENS)
  };
  if (body.extraBody && typeof body.extraBody === 'object' && body.extraBody.reasoning) {
    payload.reasoning = body.extraBody.reasoning;
  }
  if (target.flagship) {
    // 这些模型的思考过程也算在字数里，要多留余量；少想一点，出字更快
    payload.max_tokens = Math.min(payload.max_tokens + THINKING_HEADROOM, MAX_FLAGSHIP_TOKENS);
    payload.reasoning_effort = 'low';
  }

  const headers = {
    'Content-Type': 'application/json',
    'User-Agent': 'AI-Roundtable/3.0 (https://zhaokefei.com)',
    'HTTP-Referer': 'https://zhaokefei.com',
    'X-Title': 'AI Roundtable'
  };
  if (target.key) headers['Authorization'] = 'Bearer ' + target.key;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 56000);
  const send = () => fetch(target.url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal: ctrl.signal
  });
  let upstream;
  try {
    upstream = await send();
    if (upstream.status === 400 && payload.reasoning_effort) {
      delete payload.reasoning_effort;
      upstream = await send();
    }
  } catch (e) {
    clearTimeout(timer);
    return sendJson(res, 502, { ok: false, error: '上游连接失败或超时' });
  }

  res.statusCode = upstream.status;
  res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Accel-Buffering', 'no');

  if (!upstream.body) {
    clearTimeout(timer);
    res.end();
    return;
  }
  try {
    const reader = upstream.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const okToContinue = res.write(Buffer.from(value));
      if (!okToContinue) await new Promise((r) => res.once('drain', r));
    }
    res.end();
  } catch (e) {
    try { res.end(); } catch (_) {}
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  // 状态探测：告诉前端哪些旗舰 Key 已经配置好（不含任何 Key 本身）
  if (req.method === 'GET') {
    const routes = buildEnvRoutes();
    sendJson(res, 200, {
      ok: true,
      pinRequired: true,
      configured: configuredFlags(),
      envRoutes: publicEnvRoutes(routes)
    });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (e) {
    sendJson(res, 400, { ok: false, error: '请求格式不对' });
    return;
  }

  const action = String(body.action || '');
  const headerPin = req.headers['x-roundtable-pin'] || body.pin || '';

  if (!ACCESS_PIN) {
    sendJson(res, 503, { ok: false, code: 'NO_PIN', error: NO_PIN_ERROR });
    return;
  }

  if (action === 'auth') {
    if (!timingSafeMatch(headerPin, ACCESS_PIN)) {
      sendJson(res, 401, { ok: false, code: 'INVALID_PIN', error: '访问密码不正确' });
      return;
    }
    const routes = buildEnvRoutes();
    sendJson(res, 200, {
      ok: true,
      configured: configuredFlags(),
      envRoutes: publicEnvRoutes(routes)
    });
    return;
  }

  // 其余动作都需要门禁码
  if (!timingSafeMatch(headerPin, ACCESS_PIN)) {
    sendJson(res, 401, { ok: false, code: 'INVALID_PIN', error: '请先输入访问密码' });
    return;
  }

  if (action === 'chat') {
    await handleChat(req, res, body);
    return;
  }

  if (action === 'fetch') {
    const out = await fetchUrlText(String(body.url || ''));
    sendJson(res, out.ok ? 200 : 400, out);
    return;
  }

  sendJson(res, 400, { ok: false, error: '未知操作：' + action });
};
