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
      F('kilo', 'reflection/beam-contributor', 'Beam 1.0', { extraBody: NO_THINK }),
      F('ovh', 'Mistral-Small-3.2-24B-Instruct-2506', 'Mistral Small 3.2')
    ],
    challenger: [
      F('kilo', 'upstage/solar-mini-4-5-free', 'Solar Mini 4.5'),
      F('ovh', 'qwen3-vl-30b-a3b', 'Qwen3-VL 30B'),
      F('kilo', 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', 'Nemotron 3 Nano', { extraBody: NO_THINK }),
      F('ovh', 'gemma-4-26b-a4b', 'Gemma 4 26B')
    ],
    engineer: [
      F('kilo', 'reflection/beam-contributor', 'Beam 1.0', { extraBody: NO_THINK }),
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
      F('kilo', 'reflection/beam-contributor', 'Beam 1.0', { temperature: 0.3, timeoutMs: 55000, firstByteMs: 20000, extraBody: NO_THINK }),
      F('kilo', 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', 'Nemotron 3 Nano', { temperature: 0.3, timeoutMs: 55000, firstByteMs: 20000, extraBody: NO_THINK }),
      F('ovh', 'DeepSeek-V4.1-Flash-1017', 'DeepSeek V4.1 Flash', { temperature: 0.3, timeoutMs: 55000, firstByteMs: 20000 }),
      F('ovh', 'Mistral-Small-3.2-24B-Instruct-2506', 'Mistral Small 3.2', { temperature: 0.3, timeoutMs: 55000, firstByteMs: 20000 })
    ]
  };

  var state = {
    proxyAvailable: false,
    pin: '',
    envRoutes: {},
    configured: {}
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
    var out = {};
    ['auditor', 'challenger', 'engineer', 'architect', 'judge'].forEach(function (seatId) {
      var chain = [];
      // 1) 站内已配置的旗舰线路（Muse 在 Vercel 填了 Key 才会出现）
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
          timeoutMs: seatId === 'judge' ? 38000 : 28000
        });
      });
      // 2) 用户在「模型」里填的自定义线路（浏览器直连，优先级高于免费线路）
      var cslot = custom[seatId] || (seatId === 'judge' ? custom.architect : null);
      if (cslot && cslot.url && cslot.model) {
        chain.push({
          custom: true,
          url: normalizeUrl(cslot.url),
          model: String(cslot.model).trim(),
          apiKey: String(cslot.apiKey || '').trim(),
          label: String(cslot.label || cslot.model).trim(),
          providerLabel: '自定义线路',
          timeoutMs: seatId === 'judge' ? 38000 : 28000
        });
      }
      // 3) 内置免费线路
      (FREE_CHAINS[seatId] || []).forEach(function (r) {
        chain.push(Object.assign({ providerLabel: r.provider === 'ovh' ? 'OVH 免费推理' : 'Kilo 免费网关' }, r));
      });
      out[seatId] = chain;
    });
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
        if (!data || data === '[DONE]') continue;
        var j;
        try { j = JSON.parse(data); } catch (_) { continue; }
        if (j && j.model) usedModel = j.model;
        if (j && j.error) {
          var em = j.error.message || j.error.code || '上游出错';
          throw new Error(String(em).slice(0, 120));
        }
        var ch = j && j.choices && j.choices[0];
        if (!ch) continue;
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
    return { content: content, usedModel: usedModel };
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
    return { content: c, usedModel: (j && j.model) || '' };
  }

  async function attemptRoute(route, opts) {
    var t0 = Date.now();
    var timeoutMs = route.timeoutMs || opts.timeoutMs || 28000;
    var firstByteMs = route.firstByteMs || opts.firstByteMs || 15000;
    var ctrl = new AbortController();
    var timedOut = false;
    var stalled = false;
    var content = '';
    var usedModel = '';
    var onAbort = function () { try { ctrl.abort(); } catch (_) {} };
    if (opts.signal) {
      if (opts.signal.aborted) throw makeAbortError();
      opts.signal.addEventListener('abort', onAbort);
    }
    var timer = setTimeout(function () { timedOut = true; try { ctrl.abort(); } catch (_) {} }, timeoutMs);
    var firstTimer = setTimeout(function () { stalled = true; try { ctrl.abort(); } catch (_) {} }, firstByteMs);
    var gotActivity = false;
    var markActivity = function () {
      if (gotActivity) return;
      gotActivity = true;
      clearTimeout(firstTimer);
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
      else if (timedOut) errMsg = '等了 ' + Math.round(timeoutMs / 1000) + ' 秒没答完';
      else errMsg = String((e && e.message) || e).slice(0, 140);
      return {
        ok: false,
        error: errMsg,
        ms: Date.now() - t0,
        route: route
      };
    } finally {
      clearTimeout(timer);
      clearTimeout(firstTimer);
      if (opts.signal) opts.signal.removeEventListener('abort', onAbort);
    }
  }

  // 依次尝试一条链上的线路，直到有一条答出来
  async function callWithChain(chain, opts) {
    var attempts = [];
    for (var i = 0; i < chain.length; i++) {
      var route = chain[i];
      if (opts.onAttempt) opts.onAttempt(route, i);
      var out = await attemptRoute(route, opts);
      if (out.ok) {
        attempts.push({ label: route.label || route.model, ok: true, ms: out.ms, error: '' });
        var usedModel = out.usedModel || '';
        return {
          ok: true,
          content: out.content,
          model: usedModel || route.model || route.label || '',
          displayLabel: route.label || usedModel || route.model || '',
          providerLabel: route.providerLabel || '',
          truncated: !!out.truncated,
          ms: out.ms,
          attempts: attempts
        };
      }
      attempts.push({ label: route.label || route.model, ok: false, ms: out.ms, error: out.error });
      if (opts.onAttemptFail) opts.onAttemptFail(route, i, out.error);
    }
    return { ok: false, error: attempts.length ? attempts[attempts.length - 1].error : '没有可用线路', attempts: attempts };
  }

  /* ===== 对外：跑一席 / 跑仲裁 ===== */
  async function runSeat(seatId, chain, opts) {
    return callWithChain(chain, Object.assign({}, opts, {
      maxTokens: opts.maxTokens || 1700,
      temperature: opts.temperature != null ? opts.temperature : 0.55
    }));
  }

  async function runJudge(chain, opts) {
    return callWithChain(chain, Object.assign({}, opts, {
      maxTokens: opts.maxTokens || 2200,
      temperature: opts.temperature != null ? opts.temperature : 0.3
    }));
  }

  /* ===== 裁决解析（宽容一点：模型格式有小偏差也能读） ===== */
  function detectKind(conclusion) {
    var c = String(conclusion || '');
    if (/❗|❌/.test(c)) return /❗/.test(c) ? 'unknown' : 'bad';
    if (/难以验证|无法验证|信息不够|信息不足/.test(c)) return 'unknown';
    if (/有明显问题|先别做|不可信|不靠谱|有错|分歧很大/.test(c)) return 'bad';
    if (/⚠|存疑|小心|部分|要核实/.test(c)) return 'warn';
    if (/✔|可信|可以这么做/.test(c)) return 'ok';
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
    out.kind = detectKind(out.conclusion + ' ' + out.oneLine + ' ' + (out.sections.find(function (s) { return s.key === 'consensus'; }) ? '' : ''));
    return out;
  }

  /* ===== 线路体检（模型设置里用） ===== */
  async function testSeat(seatId, customRoutes) {
    var chains = buildChains(customRoutes);
    var chain = chains[seatId] || [];
    for (var i = 0; i < Math.min(chain.length, 3); i++) {
      var route = chain[i];
      var out = await attemptRoute(route, {
        system: '你是线路测试助手。',
        user: '只回复两个字：正常',
        maxTokens: 24,
        temperature: 0,
        timeoutMs: 15000
      });
      if (out.ok) {
        return { ok: true, label: route.label || out.usedModel || route.model, routeLabel: route.providerLabel || '', ms: out.ms, model: out.usedModel || route.model || '' };
      }
    }
    return { ok: false, label: '', error: '前 3 条线路都没接通' };
  }

  window.RT_ENGINE = {
    probe: probe,
    authPin: authPin,
    setPin: setPin,
    setProxyAvailable: setProxyAvailable,
    getStatus: getStatus,
    buildChains: buildChains,
    runSeat: runSeat,
    runJudge: runJudge,
    parseVerdict: parseVerdict,
    testSeat: testSeat,
    normalizeUrl: normalizeUrl
  };
})();
