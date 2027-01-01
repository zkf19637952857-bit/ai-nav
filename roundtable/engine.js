/* ==========================================================
   AI 圆桌计划 · 引擎
   免费直连多模型 + 站内代理 + 自定义线路 + 自动故障切换 + 流式输出
   ========================================================== */
(function () {
  'use strict';

  var OVH_URL = 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions';
  var KILO_URL = 'https://api.kilo.ai/api/gateway/chat/completions';
  var PROXY_URL = '/api/roundtable';

  function F(provider, model, label, extra) {
    var r = {
      provider: provider,
      model: model,
      label: label,
      url: provider === 'ovh' ? OVH_URL : KILO_URL,
      timeoutMs: 28000
    };
    if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
    return r;
  }

  // 能关掉「思考过程」的模型就关掉：答得快，也不会把字数预算烧在思考上
  var NO_THINK = { reasoning: { enabled: false } };

  // 每一席：几条来自不同模型家族的内置免费线路（遇到 429 / 超时 / 报错自动切下一条）
  var FREE_CHAINS = {
    auditor: [
      F('kilo', 'nvidia/nemotron-3.5-super-vl:free', 'Nemotron 3.5 Super', { extraBody: NO_THINK }),
      F('ovh', 'DeepSeek-V4.1-Flash-1017', 'DeepSeek V4.1 Flash'),
      F('kilo', 'nvidia/nemotron-3.5-lightning:free', 'Nemotron 3.5 Lightning', { extraBody: NO_THINK }),
      F('ovh', 'Mistral-Small-3.2-24B-Instruct-2506', 'Mistral Small 3.2'),
      F('ovh', 'Qwen3.5-397B-A17B', 'Qwen3.5 397B')
    ],
    challenger: [
      F('ovh', 'Qwen3.8-27B', 'Qwen3.8 27B'),
      F('kilo', 'upstage/solar-mini-4-5-free', 'Solar Mini 4.5'),
      F('ovh', 'qwen3-vl-30b-a3b', 'Qwen3-VL 30B'),
      F('kilo', 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', 'Nemotron 3 Nano', { extraBody: NO_THINK }),
      F('ovh', 'gemma-4-26b-a4b', 'Gemma 4 26B')
    ],
    engineer: [
      F('kilo', 'nvidia/nemotron-3.5-lightning:free', 'Nemotron 3.5 Lightning', { extraBody: NO_THINK }),
      F('ovh', 'Mistral-Small-3.2-24B-Instruct-2506', 'Mistral Small 3.2'),
      F('kilo', 'upstage/solar-mini-4-5-free', 'Solar Mini 4.5'),
      F('ovh', 'gpt-oss-120b', 'GPT-OSS 120B')
    ],
    architect: [
      F('kilo', 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', 'Nemotron 3 Nano', { extraBody: NO_THINK }),
      F('ovh', 'gemma-4-26b-a4b', 'Gemma 4 26B'),
      F('kilo', 'upstage/solar-mini-4-5-free', 'Solar Mini 4.5'),
      F('ovh', 'Meta-Llama-3_3-70B-Instruct', 'Llama 3.3 70B')
    ],
    judge: [
      F('kilo', 'upstage/solar-mini-4-5-free', 'Solar Mini 4.5', { temperature: 0.3, timeoutMs: 55000, firstByteMs: 20000 }),
      F('kilo', 'nvidia/nemotron-3.5-super-vl:free', 'Nemotron 3.5 Super', { temperature: 0.3, timeoutMs: 55000, firstByteMs: 20000, extraBody: NO_THINK }),
      F('kilo', 'nvidia/nemotron-3.5-lightning:free', 'Nemotron 3.5 Lightning', { temperature: 0.3, timeoutMs: 55000, firstByteMs: 20000, extraBody: NO_THINK }),
      F('kilo', 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', 'Nemotron 3 Nano', { temperature: 0.3, timeoutMs: 55000, firstByteMs: 20000, extraBody: NO_THINK }),
      F('ovh', 'DeepSeek-V4.1-Flash-1017', 'DeepSeek V4.1 Flash', { temperature: 0.3, timeoutMs: 55000, firstByteMs: 20000 }),
      F('ovh', 'Mistral-Small-3.2-24B-Instruct-2506', 'Mistral Small 3.2', { temperature: 0.3, timeoutMs: 55000, firstByteMs: 20000 })
    ]
  };

  // ===== Puter.js 旗舰线路（User-Pays 模式：用你自己的 Puter 免费月度额度，不需要 API Key）=====
  // 模型名来自 Puter 模型目录（2026-12 核对）：
  //   Claude Sonnet/Opus 5.6 · Gemini 4 Carbon/Neon · Grok 4.7 · GPT-6.3 Astra
  var PUTER_MODELS = {
    auditor: [
      { model: 'claude-sonnet-5-6', label: 'Claude Sonnet 5.6' },
      { model: 'claude-opus-5-6', label: 'Claude Opus 5.6' }
    ],
    challenger: [
      { model: 'gemini-4-carbon', label: 'Gemini 4 Carbon', reasoningEffort: 'low' },
      { model: 'gemini-4-neon', label: 'Gemini 4 Neon', reasoningEffort: 'low' }
    ],
    engineer: [
      { model: 'x-ai/grok-4.7', label: 'Grok 4.7' }
    ],
    architect: [
      { model: 'gpt-6.2-astra', label: 'GPT-6.2 Astra', reasoningEffort: 'low' },
      { model: 'gpt-6.3-astra', label: 'GPT-6.3 Astra', reasoningEffort: 'low' }
    ],
    judge: [
      { model: 'gpt-6.3-astra', label: 'GPT-6.3 Astra', reasoningEffort: 'low', maxTokens: 2300 },
      { model: 'gpt-6.2-astra', label: 'GPT-6.2 Astra', reasoningEffort: 'low', maxTokens: 2300 }
    ]
  };

  var state = {
    proxyAvailable: false,
    pin: '',
    envRoutes: {},
    configured: {},
    puterReady: false,
    puterSignedIn: false,
    puterUser: '',
    puterActive: 0,
    puterQueue: []
  };

  function headersForProxy() {
    var h = { 'Content-Type': 'application/json' };
    if (state.pin) h['X-Roundtable-Pin'] = state.pin;
    return h;
  }

  /* ===== 站内代理探测 / 门禁校验 ===== */
  async function probe() {
    state.proxyAvailable = false;
    state.envRoutes = {};
    state.configured = {};
    try {
      var r = await fetch(PROXY_URL, { method: 'GET', cache: 'no-store' });
      if (!r.ok) return null;
      var j = await r.json();
      if (j && j.ok) {
        state.proxyAvailable = true;
        state.envRoutes = j.envRoutes || {};
        state.configured = j.configured || {};
        return j;
      }
    } catch (e) { /* 静态预览或离线：只用浏览器直连 */ }
    return null;
  }

  async function authPin(pin) {
    if (!state.proxyAvailable) return { ok: true, local: true };
    try {
      var r = await fetch(PROXY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Roundtable-Pin': pin },
        body: JSON.stringify({ action: 'auth', pin: pin })
      });
      var j = await r.json().catch(function () { return {}; });
      if (r.ok && j.ok) {
        state.pin = pin;
        state.envRoutes = j.envRoutes || state.envRoutes;
        state.configured = j.configured || state.configured;
        return { ok: true };
      }
      return { ok: false, error: j.error || '密码不对' };
    } catch (e) {
      return { ok: false, error: '网络连不上，稍后再试' };
    }
  }

  function setPin(pin) { state.pin = pin || ''; }
  function setProxyAvailable(v) { state.proxyAvailable = !!v; }
  function getStatus() {
    return {
      proxyAvailable: state.proxyAvailable,
      configured: state.configured,
      envRoutes: state.envRoutes
    };
  }

  /* ===== Puter.js：按需加载、登录、并发闸门（免费账号最多 3 个并发请求） ===== */
  function loadPuterScript() {
    return new Promise(function (resolve) {
      if (window.puter) return resolve(true);
      var s = document.createElement('script');
      s.src = 'https://js.puter.com/v2/';
      s.async = true;
      var settled = false;
      var finish = function (ok) { if (settled) return; settled = true; resolve(ok); };
      s.onload = function () { finish(!!window.puter); };
      s.onerror = function () { finish(false); };
      document.head.appendChild(s);
      setTimeout(function () { finish(!!window.puter); }, 9000);
    });
  }

  async function initPuter() {
    var loaded = state.puterReady && window.puter ? true : await loadPuterScript();
    if (!loaded && window.puter) loaded = true; // 脚本晚到也算加载成功
    state.puterReady = !!(loaded && window.puter);
    state.puterSignedIn = false;
    state.puterUser = '';
    if (state.puterReady) {
      try {
        state.puterSignedIn = !!(await window.puter.auth.isSignedIn());
      } catch (e) { state.puterSignedIn = false; }
      if (state.puterSignedIn) {
        try {
          var u = await window.puter.auth.getUser();
          state.puterUser = (u && (u.username || u.email || u.name)) || '';
        } catch (e) {}
      }
    }
    return getPuterStatus();
  }

  async function puterSignIn() {
    if (!state.puterReady) {
      await initPuter();
      if (!state.puterReady) return { ok: false, error: 'Puter 脚本没加载出来（检查网络后再试）' };
    }
    try {
      await window.puter.auth.signIn();
      state.puterSignedIn = !!(await window.puter.auth.isSignedIn());
      if (state.puterSignedIn) {
        try {
          var u = await window.puter.auth.getUser();
          state.puterUser = (u && (u.username || u.email || u.name)) || '';
        } catch (e) {}
      }
      return { ok: state.puterSignedIn, user: state.puterUser, error: state.puterSignedIn ? '' : '登录没有完成' };
    } catch (e) {
      return { ok: false, error: String((e && e.message) || e || '登录没有完成').slice(0, 140) };
    }
  }

  async function puterSignOut() {
    try { if (window.puter) await window.puter.auth.signOut(); } catch (e) {}
    state.puterSignedIn = false;
    state.puterUser = '';
    return getPuterStatus();
  }

  function getPuterStatus() {
    return {
      ready: state.puterReady,
      signedIn: state.puterSignedIn,
      user: state.puterUser,
      platforms: ['Claude Sonnet 5.6', 'Gemini 4 Carbon', 'Grok 4.7', 'GPT-6.2 / 6.3 Astra']
    };
  }

  function acquirePuterSlot(signal) {
    return new Promise(function (resolve, reject) {
      if (signal && signal.aborted) return reject(makeAbortError());
      if (state.puterActive < 3) {
        state.puterActive++;
        return resolve();
      }
      var entry = { resolve: resolve, reject: reject };
      state.puterQueue.push(entry);
      if (signal) {
        signal.addEventListener('abort', function () {
          var i = state.puterQueue.indexOf(entry);
          if (i >= 0) {
            state.puterQueue.splice(i, 1);
            try { reject(makeAbortError()); } catch (e) {}
          }
        }, { once: true });
      }
    });
  }

  function releasePuterSlot() {
    var next = state.puterQueue.shift();
    if (next) {
      try { next.resolve(); } catch (e) {}
    } else {
      state.puterActive = Math.max(0, state.puterActive - 1);
    }
  }

  async function attemptPuterRoute(route, opts) {
    var ctrl = new AbortController();
    var onAbort = function () { try { ctrl.abort(); } catch (e) {} };
    if (opts.signal) {
      if (opts.signal.aborted) throw makeAbortError();
      opts.signal.addEventListener('abort', onAbort);
    }
    var gotSlot = false;
    var timer = null;
    var timedOut = false;
    var content = '';
    var t0 = Date.now();
    try {
      await acquirePuterSlot(opts.signal);
      gotSlot = true;
      var timeoutMs = route.timeoutMs || opts.timeoutMs || 60000;
      timer = setTimeout(function () { timedOut = true; try { ctrl.abort(); } catch (e) {} }, timeoutMs);

      var messages = [
        { role: 'system', content: opts.system },
        { role: 'user', content: opts.user }
      ];
      var chatOpts = {
        model: route.model,
        stream: true,
        max_tokens: route.maxTokens || opts.maxTokens || 1900,
        signal: ctrl.signal
      };
      if (route.temperature != null) chatOpts.temperature = route.temperature;
      else if (opts.temperature != null) chatOpts.temperature = opts.temperature;
      if (route.reasoningEffort) chatOpts.reasoning_effort = route.reasoningEffort;

      var stream = await window.puter.ai.chat(messages, chatOpts);
      if (stream && typeof stream[Symbol.asyncIterator] === 'function') {
        for await (var part of stream) {
          if (!part) continue;
          if (part.type === 'error') {
            throw new Error(String(part.message || 'Puter 上游出错').slice(0, 140));
          }
          if (part.type === 'reasoning' && !content && opts.onReasoning) opts.onReasoning();
          if (typeof part.text === 'string' && part.text) {
            content += part.text;
            if (opts.onDelta) opts.onDelta(content);
          }
        }
      } else if (stream && stream.message) {
        var c = stream.message.content;
        if (Array.isArray(c)) c = c.map(function (x) { return (x && x.text) || ''; }).join('');
        content = String(c || '');
        if (content && opts.onDelta) opts.onDelta(content);
      }
      content = content.trim();
      if (content.length < 2) throw new Error('返回了空内容');
      return { ok: true, content: content, usedModel: route.model, ms: Date.now() - t0, route: route };
    } catch (e) {
      if (opts.signal && opts.signal.aborted) throw makeAbortError();
      if (timedOut && content.trim().length >= 140) {
        return { ok: true, content: content.trim(), usedModel: route.model, ms: Date.now() - t0, truncated: true, route: route };
      }
      var msg = String((e && (e.message || e.code)) || e || '出错了');
      if (/insufficient_funds|\b402\b|credit|balance|额度/i.test(msg)) {
        msg = 'Puter 免费额度可能用完了（' + msg.replace(/\s+/g, ' ').slice(0, 60) + '）';
      }
      return {
        ok: false,
        error: timedOut ? ('等了 ' + Math.round((route.timeoutMs || opts.timeoutMs || 60000) / 1000) + ' 秒没答完') : msg.slice(0, 150),
        ms: Date.now() - t0,
        route: route
      };
    } finally {
      if (timer) clearTimeout(timer);
      if (gotSlot) releasePuterSlot();
      if (opts.signal) opts.signal.removeEventListener('abort', onAbort);
    }
  }

  /* ===== 线路组装 ===== */
  function normalizeUrl(u) {
    u = String(u || '').trim().replace(/\/+$/, '');
    if (!u) return '';
    if (/\/chat\/completions$/i.test(u)) return u;
    return u + '/chat/completions';
  }

  function buildChains(customRoutes) {
    var custom = (customRoutes && typeof customRoutes === 'object') ? customRoutes : {};
    var envRoutes = state.envRoutes || {};
    var puterOn = !!(state.puterReady && state.puterSignedIn && window.puter);
    var out = {};
    ['auditor', 'challenger', 'engineer', 'architect', 'judge'].forEach(function (seatId) {
      var chain = [];

      // 1) 用户在「模型」里填的自定义线路（浏览器直连）
      var inherited = seatId === 'judge' && !custom.judge;
      var cslot = custom[seatId] || (inherited ? custom.architect : null);
      if (cslot && cslot.url && cslot.model) {
        chain.push({
          custom: true,
          inherited: inherited,
          url: normalizeUrl(cslot.url),
          model: String(cslot.model).trim(),
          apiKey: String(cslot.apiKey || '').trim(),
          label: String(cslot.label || cslot.model).trim(),
          providerLabel: '自定义线路',
          timeoutMs: seatId === 'judge' ? 38000 : 28000
        });
      }

      // 2) Puter 旗舰模型（Claude 5.6 / Gemini 4 / Grok 4.7 / GPT-6.3 Astra）
      //    用站长的 Puter 免费账号月度额度，登录后才能用；没登录就跳过
      if (puterOn) {
        (PUTER_MODELS[seatId] || []).forEach(function (pm) {
          chain.push({
            puter: true,
            model: pm.model,
            label: pm.label,
            providerLabel: 'Puter 旗舰',
            reasoningEffort: pm.reasoningEffort || '',
            maxTokens: pm.maxTokens || (seatId === 'judge' ? 2200 : 1700),
            temperature: seatId === 'judge' ? 0.3 : 0.55,
            timeoutMs: seatId === 'judge' ? 90000 : 65000
          });
        });
      }

      // 3) 站内已配置的旗舰线路（Muse 在 Vercel 填了 Key 才会出现）
      var envs = seatId === 'judge'
        ? (envRoutes.judge || [])
        : (envRoutes[seatId] || []);
      envs.forEach(function (er) {
        if (!er || !er.id) return;
        chain.push({
          envRouteId: er.id,
          model: er.model || '',
          label: er.label || er.model || '站内线路',
          providerLabel: '站内旗舰线路',
          // 旗舰模型常要十几到三十几秒才出第一个字
          timeoutMs: 40000,
          firstByteMs: 40000
        });
      });

      // 4) 内置免费开源模型线路（兜底，永远在最后）
      var used = {};
      var pushFree = function (r, extra) {
        used[modelKey(r.model)] = true;
        chain.push(Object.assign({ providerLabel: r.provider === 'ovh' ? 'OVH 免费推理' : 'Kilo 免费网关' }, r, extra));
      };
      (FREE_CHAINS[seatId] || []).forEach(function (r) { pushFree(r); });
      // 自己那几条都断了或被占了，再借别席的模型
      var borrowed = seatId === 'judge' ? { temperature: 0.3, timeoutMs: 55000, firstByteMs: 20000 } : null;
      ['auditor', 'challenger', 'engineer', 'architect'].forEach(function (other) {
        (FREE_CHAINS[other] || []).forEach(function (r) {
          if (!used[modelKey(r.model)]) pushFree(r, Object.assign({ borrowed: true }, borrowed));
        });
      });
      out[seatId] = chain;
    });
    return out;
  }

  /* ===== 线路健康记忆：刚失败过的线路先排到后面，过一会儿再给机会 ===== */
  var HEALTH_KEY = 'rt3-health-v1';
  var COOLDOWN_MS = 10 * 60 * 1000;
  var RATE_LIMIT_COOLDOWN_MS = 2 * 60 * 1000;
  // 单次请求的总时长上限，要小于站内代理的 56 秒
  var MAX_TOTAL_MS = 55000;
  var health = {};
  try { health = JSON.parse(window.localStorage.getItem(HEALTH_KEY) || '{}') || {}; } catch (e) {}

  function routeId(r) {
    return (r.puter ? 'puter' : r.envRouteId ? 'env:' + r.envRouteId : r.custom ? r.url : r.provider) + '|' + r.model;
  }
  function isCooling(r) { return (health[routeId(r)] || 0) > Date.now(); }
  function markRoute(r, ok, error) {
    if (ok) delete health[routeId(r)];
    else health[routeId(r)] = Date.now() + (/429|rate limit/i.test(String(error)) ? RATE_LIMIT_COOLDOWN_MS : COOLDOWN_MS);
    try { window.localStorage.setItem(HEALTH_KEY, JSON.stringify(health)); } catch (e) {}
  }

  async function attempt(route, opts) {
    var out = route.puter ? await attemptPuterRoute(route, opts) : await attemptRoute(route, opts);
    markRoute(route, out.ok, out.error);
    return out;
  }

  /* ===== 单个线路的一次流式请求 ===== */
  function makeAbortError() {
    var e = new Error('已停止');
    e.name = 'AbortError';
    return e;
  }

  function errorText(status, txt) {
    var s = String(txt || '');
    try {
      var j = JSON.parse(s);
      var e = j && j.error;
      var msg = (e && (e.message || (typeof e === 'string' ? e : e.code))) || j.message || j.detail || s;
      return 'HTTP ' + status + ' · ' + String(msg).replace(/\s+/g, ' ').slice(0, 130);
    } catch (_) {
      return 'HTTP ' + status + (s ? ' · ' + s.replace(/\s+/g, ' ').slice(0, 110) : '');
    }
  }

  function buildPayload(route, opts) {
    var messages = [
      { role: 'system', content: opts.system },
      { role: 'user', content: opts.user }
    ];
    var payload = {
      messages: messages,
      stream: true,
      temperature: route.temperature != null ? route.temperature : (opts.temperature != null ? opts.temperature : 0.55),
      max_tokens: route.maxTokens || opts.maxTokens || 1900
    };
    return payload;
  }

  async function postUpstream(route, opts, signal) {
    var base = buildPayload(route, opts);
    var extra = route.extraBody || null;

    if (route.envRouteId) {
      var b1 = Object.assign({ action: 'chat', envRouteId: route.envRouteId }, base);
      if (extra) b1.extraBody = extra;
      return fetch(PROXY_URL, { method: 'POST', headers: headersForProxy(), signal: signal, body: JSON.stringify(b1) });
    }

    if (route.custom) {
      // 自定义线路：浏览器直连（Key 不出本机）
      var b2 = Object.assign({ model: route.model }, base);
      if (extra) Object.assign(b2, extra);
      var headers = { 'Content-Type': 'application/json' };
      if (route.apiKey) headers['Authorization'] = 'Bearer ' + route.apiKey;
      return fetch(route.url, { method: 'POST', headers: headers, signal: signal, body: JSON.stringify(b2) });
    }

    if (state.proxyAvailable) {
      // 走站内代理时，额外参数要放在 extraBody 里（代理只认这个字段，且会过滤掉受保护字段）
      var b3 = Object.assign({ action: 'chat', provider: route.provider, model: route.model }, base);
      if (extra) b3.extraBody = extra;
      return fetch(PROXY_URL, { method: 'POST', headers: headersForProxy(), signal: signal, body: JSON.stringify(b3) });
    }

    // 静态预览 / 无代理：浏览器直连免费网关（OVH / Kilo 均允许跨域）
    var b4 = Object.assign({ model: route.model }, base);
    if (extra) Object.assign(b4, extra);
    return fetch(route.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: signal,
      body: JSON.stringify(b4)
    });
  }

  async function consumeSSE(resp, onDelta, onReasoning, onActivity) {
    var reader = resp.body.getReader();
    var dec = new TextDecoder('utf-8');
    var buf = '';
    var content = '';
    var usedModel = '';
    var pending = '';
    var finish = '';
    var sawDone = false;
    while (true) {
      var chunk = await reader.read();
      if (chunk.done) break;
      if (onActivity) onActivity();
      buf += dec.decode(chunk.value, { stream: true });
      var nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        var line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line || line.indexOf('data:') !== 0) continue;
        var data = line.slice(5).trim();
        if (data === '[DONE]') { sawDone = true; continue; }
        if (!data) continue;
        var j;
        try { j = JSON.parse(data); } catch (_) { continue; }
        if (j && j.model) usedModel = j.model;
        if (j && j.error) {
          var em = j.error.message || j.error.code || '上游出错';
          throw new Error(String(em).slice(0, 120));
        }
        var ch = j && j.choices && j.choices[0];
        if (!ch) continue;
        if (ch.finish_reason) finish = ch.finish_reason;
        var d = ch.delta || ch.message || {};
        var piece = '';
        if (typeof d.content === 'string') piece = d.content;
        else if (Array.isArray(d.content)) {
          piece = d.content.map(function (x) { return (x && (x.text || x.content)) || ''; }).join('');
        }
        if (piece) {
          content += piece;
          pending += piece;
          // 每 ~60ms 刷一次界面，省电也不卡
          if (pending.length >= 24) {
            pending = '';
            if (onDelta) onDelta(content);
          }
        } else if (!content && (d.reasoning_content || d.reasoning) && onReasoning) {
          onReasoning();
        }
      }
    }
    if (pending && onDelta) onDelta(content);
    // 字数用光，或者流没有任何结束标记就断了，都算没写完
    var cut = !finish && !sawDone;
    return { content: content, usedModel: usedModel, truncated: cut || finish === 'length', cut: cut };
  }

  async function consumeJson(resp, onDelta) {
    var txt = await resp.text();
    var j;
    try { j = JSON.parse(txt); } catch (_) { throw new Error('返回格式异常：' + txt.replace(/\s+/g, ' ').slice(0, 90)); }
    if (j && j.error) {
      var e = j.error;
      throw new Error(String((e && (e.message || e.code)) || e).slice(0, 130));
    }
    var ch = j && j.choices && j.choices[0];
    var msg = ch && (ch.message || ch.delta);
    var c = msg && msg.content;
    if (Array.isArray(c)) c = c.map(function (x) { return (x && (x.text || x.content)) || ''; }).join('');
    c = String(c || '');
    if (c && onDelta) onDelta(c);
    return { content: c, usedModel: (j && j.model) || '', truncated: !!(ch && ch.finish_reason === 'length') };
  }

  async function attemptRoute(route, opts) {
    var t0 = Date.now();
    // timeoutMs 指多久没有新内容才放弃；只要还在出字就让它写，直到总时长上限
    var idleMs = route.timeoutMs || opts.timeoutMs || 28000;
    var maxMs = route.maxMs || Math.max(idleMs, MAX_TOTAL_MS);
    var firstByteMs = route.firstByteMs || opts.firstByteMs || 15000;
    var ctrl = new AbortController();
    var timedOut = '';
    var stalled = false;
    var content = '';
    var usedModel = '';
    var onAbort = function () { try { ctrl.abort(); } catch (_) {} };
    if (opts.signal) {
      if (opts.signal.aborted) throw makeAbortError();
      opts.signal.addEventListener('abort', onAbort);
    }
    var expire = function (why) { timedOut = why; try { ctrl.abort(); } catch (_) {} };
    var totalTimer = setTimeout(function () { expire('等了 ' + Math.round(maxMs / 1000) + ' 秒没答完'); }, maxMs);
    var idleTimer = null;
    var armIdle = function () {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(function () { expire('超过 ' + Math.round(idleMs / 1000) + ' 秒没有新内容'); }, idleMs);
    };
    armIdle();
    var firstTimer = setTimeout(function () { stalled = true; try { ctrl.abort(); } catch (_) {} }, firstByteMs);
    var gotActivity = false;
    var markActivity = function () {
      gotActivity = true;
      clearTimeout(firstTimer);
      armIdle();
    };

    var trackDelta = function (full) {
      content = full;
      if (opts.onDelta) opts.onDelta(full);
    };

    try {
      var resp = await postUpstream(route, opts, ctrl.signal);
      if (!resp.ok) {
        var errBody = '';
        try { errBody = await resp.text(); } catch (_) {}
        var err = new Error(errorText(resp.status, errBody));
        err.status = resp.status;
        throw err;
      }
      var ct = (resp.headers.get('content-type') || '').toLowerCase();
      var out;
      if (ct.indexOf('text/event-stream') >= 0 && resp.body) {
        out = await consumeSSE(resp, trackDelta, opts.onReasoning, markActivity);
      } else {
        markActivity();
        out = await consumeJson(resp, trackDelta);
      }
      content = (out.content || '').trim();
      usedModel = out.usedModel || '';
      if (out.cut && content.length < 140) throw new Error('连接中途断了');
      if (content.length < 2) {
        var emptyErr = new Error('返回了空内容');
        emptyErr.status = 200;
        throw emptyErr;
      }
      return {
        ok: true,
        content: content,
        usedModel: usedModel,
        ms: Date.now() - t0,
        truncated: !!out.truncated,
        route: route
      };
    } catch (e) {
      if (opts.signal && opts.signal.aborted) throw makeAbortError();
      // 超时前已经流出不少正文：当作「部分成功」，总比丢掉强
      if ((timedOut || stalled) && content.trim().length >= 140) {
        return {
          ok: true,
          content: content.trim(),
          usedModel: usedModel,
          ms: Date.now() - t0,
          truncated: true,
          route: route
        };
      }
      var errMsg;
      if (stalled && !gotActivity) errMsg = '等了 ' + Math.round(firstByteMs / 1000) + ' 秒没开始输出';
      else if (timedOut) errMsg = timedOut;
      else errMsg = String((e && e.message) || e).slice(0, 140);
      return {
        ok: false,
        error: errMsg,
        ms: Date.now() - t0,
        route: route
      };
    } finally {
      clearTimeout(totalTimer);
      clearTimeout(idleTimer);
      clearTimeout(firstTimer);
      if (opts.signal) opts.signal.removeEventListener('abort', onAbort);
    }
  }

  /* ===== 模型去重：同一轮里，席位 / 质询 / 仲裁尽量各用各的模型 ===== */
  // 同一个模型经不同网关时写法不同（openai/gpt-6.3-astra、gpt-6-3-astra、xxx:free），归一后再比
  function modelKey(model) {
    return String(model || '').toLowerCase().replace(/^.*\//, '').replace(/:free$/, '').replace(/\./g, '-');
  }

  // claims: { 模型: 占用者 }。仲裁的首选如果是旗舰或专门指定的线路，先给它留着
  function createClaims(chains) {
    var claims = {};
    var judge = (chains && chains.judge) || [];
    var first = judge.find(function (r) { return !isCooling(r); }) || judge[0];
    if (first && (first.puter || first.envRouteId || (first.custom && !first.inherited))) {
      claims[modelKey(first.model)] = 'judge';
    }
    return claims;
  }

  // 依次尝试一条链上的线路，直到有一条答出来；别人占着的模型排到最后，实在没别的才重复用
  async function callWithChain(chain, opts) {
    var attempts = [];
    var claims = opts.claims || {};
    var remaining = chain.slice();
    var isFree = function (r) {
      var owner = claims[modelKey(r.model)];
      return !owner || owner === opts.seatId;
    };
    var startedAt = Date.now();
    for (var i = 0; remaining.length; i++) {
      if (opts.budgetMs && Date.now() - startedAt >= opts.budgetMs) break;
      var idx = remaining.findIndex(function (r) { return isFree(r) && !isCooling(r); });
      if (idx < 0) idx = remaining.findIndex(isFree);
      // 必须重复时，也先别占仲裁的模型
      if (idx < 0) idx = remaining.findIndex(function (r) { return claims[modelKey(r.model)] !== 'judge'; });
      var route = remaining.splice(idx < 0 ? 0 : idx, 1)[0];
      var key = modelKey(route.model);
      var claimedHere = !!opts.seatId && !claims[key];
      if (claimedHere) claims[key] = opts.seatId;
      if (opts.onAttempt) opts.onAttempt(route, i);
      var out = await attempt(route, opts);
      if (out.ok) {
        attempts.push({ label: route.label || route.model, ok: true, ms: out.ms, error: '' });
        var usedModel = out.usedModel || '';
        return {
          ok: true,
          content: out.content,
          model: usedModel || route.model || route.label || '',
          modelKey: key,
          displayLabel: route.label || usedModel || route.model || '',
          providerLabel: route.providerLabel || '',
          truncated: !!out.truncated,
          ms: out.ms,
          attempts: attempts
        };
      }
      if (claimedHere) delete claims[key];
      attempts.push({ label: route.label || route.model, ok: false, ms: out.ms, error: out.error });
      if (opts.onAttemptFail) opts.onAttemptFail(route, i, out.error);
    }
    return { ok: false, error: attempts.length ? attempts[attempts.length - 1].error : '没有可用线路', attempts: attempts };
  }

  /* ===== 对外：跑一席 / 跑质询 / 跑仲裁 ===== */
  async function runSeat(seatId, chain, opts) {
    return callWithChain(chain, Object.assign({}, opts, {
      seatId: seatId,
      maxTokens: opts.maxTokens || 1700,
      temperature: opts.temperature != null ? opts.temperature : 0.55
    }));
  }

  // 质询借用仲裁那条链，但限时：它接不通时不能拖住仲裁
  async function runChallenge(judgeChain, opts) {
    var chain = judgeChain.map(function (r) {
      var wait = r.envRouteId ? 30000 : 12000;
      return Object.assign({}, r, { timeoutMs: Math.max(wait, 20000), maxMs: 40000, firstByteMs: wait, maxTokens: 900, temperature: 0.4 });
    });
    return callWithChain(chain, Object.assign({}, opts, { seatId: 'critic', budgetMs: 45000 }));
  }

  async function runJudge(chain, opts) {
    return callWithChain(chain, Object.assign({}, opts, {
      seatId: 'judge',
      maxTokens: opts.maxTokens || 2200,
      temperature: opts.temperature != null ? opts.temperature : 0.3
    }));
  }

  /* ===== 裁决解析（宽容一点：模型格式有小偏差也能读） ===== */
  function detectKind(conclusion) {
    var c = String(conclusion || '');
    if (/❗/.test(c)) return 'unknown';
    if (/❌/.test(c)) return 'bad';
    if (/⚠/.test(c)) return 'warn';
    if (/✔|✅/.test(c)) return 'ok';
    if (/难以验证|无法验证|信息不够|信息不足/.test(c)) return 'unknown';
    if (/有明显问题|先别做|不可信|不靠谱|有错|分歧很大/.test(c)) return 'bad';
    if (/存疑|小心|部分|要核实/.test(c)) return 'warn';
    if (/可信|可以这么做/.test(c)) return 'ok';
    return 'plain';
  }

  function classifyTitle(title) {
    var t = String(title || '');
    if (/共识/.test(t)) return 'consensus';
    if (/分歧|不一致/.test(t)) return 'disagreement';
    if (/只有一家|未验证|单方/.test(t)) return 'single';
    if (/漏掉|遗漏|盲区/.test(t)) return 'omitted';
    if (/当心|最大风险|风险/.test(t)) return 'risk';
    if (/下一步|行动|建议/.test(t)) return 'next';
    if (/说人话/.test(t)) return 'plain';
    if (/核心问题|一句话/.test(t)) return 'oneline';
    return 'other';
  }

  function parseVerdict(text) {
    var raw = String(text || '').trim();
    var out = { raw: raw, parsed: false, conclusion: '', kind: 'plain', oneLine: '', sections: [] };
    if (!raw) return out;

    var cm = raw.match(/【结\s*论】\s*([^\n]+)/);
    if (cm) out.conclusion = cm[1].trim();
    var om = raw.match(/【一句话】\s*([^\n]+)/);
    if (om) out.oneLine = om[1].trim();

    // 先去掉结论/一句话行，再按 ## 标题切块
    var lines = raw.split(/\r?\n/);
    var cur = null;
    var pre = [];
    lines.forEach(function (line) {
      if (/^\s*【(?:结\s*论|一句话)】/.test(line)) return;
      var hm = line.match(/^\s*#{1,3}\s*(.+?)\s*$/);
      if (hm) {
        cur = { title: hm[1].replace(/^[#\s]+/, '').trim(), key: classifyTitle(hm[1]), lines: [] };
        out.sections.push(cur);
        return;
      }
      if (cur) cur.lines.push(line);
      else pre.push(line);
    });

    out.sections.forEach(function (s) { s.body = s.lines.join('\n').trim(); });

    // 有的模型会把「一句话」写成 ## 标题：识别出来当主结论，不再重复成小节
    var onelineIdx = -1;
    out.sections.forEach(function (s, i) {
      if (s.key === 'oneline') {
        if (!out.oneLine) out.oneLine = String(s.body || '').split('\n')[0].trim();
        if (onelineIdx < 0) onelineIdx = i;
      }
    });
    if (onelineIdx >= 0) {
      out.sections = out.sections.filter(function (s) { return s.key !== 'oneline'; });
    }

    if (!out.sections.length) {
      // 没有 ## 标题：看看有没有用【】分段
      var blocks = raw.split(/(?=^【)/m).map(function (b) { return b.trim(); }).filter(Boolean);
      if (blocks.length > 1) {
        blocks.forEach(function (b) {
          var m = b.match(/^【([^】]+)】\s*([\s\S]*)$/);
          if (!m) return;
          var key = classifyTitle(m[1]);
          if (key === 'oneline') { if (!out.oneLine) out.oneLine = m[2].split('\n')[0].trim(); return; }
          out.sections.push({ title: m[1], key: key, body: m[2].trim(), lines: [] });
        });
      }
    }

    if (!out.sections.length && raw) {
      out.sections.push({ title: '仲裁全文', key: 'other', body: pre.join('\n').trim() || raw, lines: [] });
    }

    // 小节缺 说人话 时，把尾巴上的「💬 说人话」捞出来
    var plainIdx = raw.search(/##\s*💬\s*说人话|💬\s*说人话/);
    if (plainIdx >= 0 && !out.sections.some(function (s) { return s.key === 'plain'; })) {
      var tail = raw.slice(plainIdx).replace(/^##?\s*/, '').replace(/^💬\s*说人话[：:]?\s*/, '').trim();
      if (tail && tail.length < 900) out.sections.push({ title: '💬 说人话', key: 'plain', body: tail, lines: [] });
    }

    out.parsed = !!(out.conclusion || out.oneLine || out.sections.length);
    // 一句话里常出现「不靠谱」「小心」这类词，有【结论】时只看结论
    out.kind = detectKind(out.conclusion || out.oneLine);
    return out;
  }

  /* ===== 线路体检（模型设置里用）：本席自己的线路逐条试，不碰借用的 ===== */
  async function testSeat(seatId, customRoutes, onResult) {
    var chain = (buildChains(customRoutes)[seatId] || []).filter(function (r) { return !r.borrowed; });
    var results = [];
    for (var i = 0; i < chain.length; i++) {
      var route = chain[i];
      var out = await attempt(route, {
        system: '你是线路测试助手。',
        user: '只回复两个字：正常',
        maxTokens: 200,
        temperature: 0,
        timeoutMs: 20000
      });
      var item = { label: route.label || route.model, where: route.providerLabel || '', ok: out.ok, ms: out.ms, error: out.error || '' };
      results.push(item);
      if (onResult) onResult(results);
    }
    return { ok: results.some(function (r) { return r.ok; }), results: results };
  }

  window.RT_ENGINE = {
    probe: probe,
    authPin: authPin,
    setPin: setPin,
    setProxyAvailable: setProxyAvailable,
    getStatus: getStatus,
    initPuter: initPuter,
    puterSignIn: puterSignIn,
    puterSignOut: puterSignOut,
    getPuterStatus: getPuterStatus,
    buildChains: buildChains,
    createClaims: createClaims,
    modelKey: modelKey,
    runSeat: runSeat,
    runChallenge: runChallenge,
    runJudge: runJudge,
    parseVerdict: parseVerdict,
    testSeat: testSeat,
    normalizeUrl: normalizeUrl
  };
})();
