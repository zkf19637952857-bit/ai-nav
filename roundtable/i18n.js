/* ==========================================================
   AI 圆桌计划 · 双语支持（中 / EN）
   100% 保留原版 30 条尖锐问题与角色文案，角色 3 升级为 Grok
   ========================================================== */
(function () {
  var LANG_KEY = 'rt-lang';

  var ZH = {
    title: 'AI 圆桌计划 · 指挥中心',
    backSite: '← 返回观察站',
    statusReady: '就绪 — 勾选参与对抗的 AI 角色，输入你的问题',
    selectRoles: '参会角色：',
    langSwitch: 'EN',
    introBtn: '说明',
    routesBtn: '线路',
    historyBtn: '历史',
    newRoundBtn: '新议题',
    roundTag: '第{n}轮',
    priorRoundsTitle: '本议题前 {n} 轮（4 个角色都记得，点开可回看）',
    roundsCount: '{n} 轮',
    followUpPlaceholder: '接着追问（4 个角色记得前面的讨论；换话题点右上角「新议题」）…',

    labelClaude: 'Claude｜风险审计官',
    labelGemini: 'Gemini｜反方挑战者',
    labelGrok: 'Grok｜执行工程师',
    labelGpt: 'GPT-6.3｜方案架构师',
    modelCount: '已选 {n} 位',

    roleLabelClaude: '风险审计官',
    roleLabelGemini: '反方挑战者',
    roleLabelGrok: '执行工程师',
    roleLabelGpt: '方案架构师',
    roleLabelJudge: '战略仲裁者',

    verdictTitle: '裁决摘要',
    verdictFullscreen: '全屏看完整裁决',
    verdictExport: '导出复盘 .md',
    verdictJump: '↓ 看四方推演',
    verdictClose: '收起',
    verdictCore: '核心问题：',
    verdictRisk: '最大风险：',
    verdictActions: '下一步动作：',

    welcomeEyebrow: 'AI ROUNDTABLE · WEB EDITION',
    welcomeTitle: '一个问题，四方攻防，终审拍板。',
    welcomeSubtitle: '不是顺着你说话的聊天框，而是四个立场对立的 AI 独立推演、互相挑刺，最后由战略仲裁者用大白话拍板。',
    feature1: '每位末尾强制「💬 说人话」，拒绝套话官话',
    feature2: '风险审计 × 反方挑战 × 落地执行 × 全局架构',
    feature3: '后台 1 主 + 2 备多路免费 API 自动轮换防掉线',
    feature4: '战略仲裁者强制四选一拍板，禁止和稀泥',
    feature5: '讨论记录保存在本机，支持一键导出 .md 复盘',

    sharpQuestions: [
      '该不该辞职去做独立开发？',
      '现在买房还是等楼市崩盘？',
      '2026年花10万刀读MBA值吗？',
      '30岁了转行当程序员还来得及吗？',
      '父母催婚要妥协还是硬扛？',
      '存款50万是先买房还是先投资自己？',
      '该不该为了升职学那些没用的社交？',
      '在大厂拿高薪到45岁还是现在出来创业？',
      '每个月存不下钱是我的问题还是环境的问题？',
      'AI会让我的工作三年内消失吗？',
      '想润出国但没钱没技能，该不该赌一把？',
      '朋友拉我合伙开店，该不该去？',
      '自由职业月入不稳定，该不该回去上班？',
      '产品到底该免费还是直接收费？',
      '赚多少钱才算财务自由？',
      '四十岁了还没混到管理层，是不是废了？',
      '该不该把全部积蓄梭哈买比特币？',
      'AI产品该追热点还是深耕一个方向？',
      '被裁了，该降薪找工作还是硬扛等机会？',
      '结婚前该不该签婚前协议？',
      '孩子上私立还是公立，真的有那么大区别吗？',
      '该不该借钱去投资？',
      '不买房不结婚不生娃，我的人生算失败吗？',
      '接了投资但失去控制权，值得吗？',
      '做技术做到老真的可行吗？',
      '异地恋看不到未来，该结束吗？',
      '副业收入超过主业了，该不该全职做？',
      '去小公司当CTO还是在大厂继续当大头兵？',
      '产品开源了但没人用，问题出在哪？',
      '想创业但怕失败丢脸，怎么克服？'
    ],
    sharpLabel: '尖锐问题推荐（点一下直接填入）',
    shuffle: '换一批',

    historyTitle: '历史案例与复盘',
    historyEmpty: '还没有历史讨论记录，问出第一个问题后会自动保存在你的手机/电脑浏览器里。',
    historyClear: '清空全部记录',
    historyConfirmClear: '确定清空本机保存的所有圆桌讨论记录吗？',
    exportMd: '导出 .md',

    inputPlaceholder: '输入你要推演的决策、计划或粘贴网页/抖音链接…',
    inputDiscussing: '圆桌会议进行中，请稍候…',
    sendBtn: '开始推演',
    addImgBtn: '配图',

    statusPreparing: '正在抓取链接内容并准备会议材料…',
    statusThinking: '四方角色正在并行独立推演…',
    statusJudging: '四方推演完毕，战略仲裁者正在终审拍板…',
    statusDone: '圆桌会议结束 · 裁决已生成',
    statusFallback: '所选角色全部受阻，正在启动 GPT 架构师兜底推演…',
    statusFallbackDone: 'GPT 兜底推演完成',
    statusFallbackFailed: '兜底线路也暂不可用，请稍后重试或在「线路」中添加备用 Key',
    statusJudgeDone: '战略仲裁者已拍板',
    statusJudgeTimeout: '战略仲裁超时，可先阅读上方各方独立报告',
    statusSingleSkip: '单角色模式，跳过仲裁拍板',

    statsWaiting: '多路免费 API 轮换就绪（1 主 + 2 备自动切换）',
    statsRunning: '并发推演中…',
    statsText: '参会：{models} ｜ 成功 {ok}/{total}{judgeStr}',
    judgeOk: ' ｜ 终审：已拍板',
    judgeFail: ' ｜ 终审：未完成',

    cardWaiting: '待命',
    cardAnalyzing: '推演中…',
    cardDone: '已完成',
    cardFailed: '未接通',
    cardWaitingQuestion: '等待议题开始…',
    cardWaitingJudge: '等待各方提交报告后终审拍板…',
    copyBtn: '复制',
    copied: '已复制',
    copyFailed: '失败',
    fullscreen: '全屏阅读',
    fallbackTag: '自动切换备线',

    modalJudgeTitle: '战略裁决 · 完整拍板报告',
    modalJudgeEmpty: '暂无裁决内容',

    pinTitle: '私人圆桌 · 访问门禁',
    pinDesc: '仅站长自用，防止公开访客刷空免费 API 额度。输入一次后当前设备自动记住。',
    pinPlaceholder: '输入访问密码',
    pinSubmit: '解锁进入圆桌',
    pinError: '访问密码不对，请重试',
    pinChecking: '正在验证…',

    routesTitle: '多路 API 轮换状态与自定义插槽',
    routesDesc: '后台已内置「1 主 + 2 备」免 Key 免费大模型轮换池，开箱即用。如果你或缪斯把公益站 / Coarena / Gemini Key 配进了 Vercel 环境变量，或填在下方自定义插槽里（仅存本机浏览器），该角色会优先走你配的真旗舰模型，限流超时自动降级到备用线路。',
    routesSave: '保存本机自定义线路',
    routesReset: '恢复默认内置轮换',
    routesSavedMsg: '已保存！下次提问优先走你填的主线路，失败自动切内置备线。',

    dropHint: '松开鼠标将图片加入本次圆桌推演',
    fallbackTitle: 'GPT｜方案架构师 — 自动兜底推演',
    requestingRole: '正在请求 {label}（主备线路自动轮换中）…',
    analystStatusDone: '{label} 已提交报告（{via}）',
    analystStatusFail: '{label} 线路受阻：{error}',
    systemError: '系统提示：{message}',
    errorGeneric: '请求未成功',
    inputInvalid: '请输入至少 2 个字的有效问题'
  };

  var EN = {
    title: 'AI Roundtable · Command Center',
    backSite: '← Back to Site',
    statusReady: 'Ready — Select AI roles and enter your decision or question',
    selectRoles: 'Panelists:',
    langSwitch: '中',
    introBtn: 'About',
    routesBtn: 'Routes',
    historyBtn: 'History',
    newRoundBtn: 'New Topic',
    roundTag: 'Round {n}',
    priorRoundsTitle: 'Earlier {n} round(s) on this topic (all seats remember — tap to review)',
    roundsCount: '{n} rounds',
    followUpPlaceholder: 'Ask a follow-up (all seats remember the discussion; tap New Topic to switch)…',

    labelClaude: 'Claude｜Risk Auditor',
    labelGemini: "Gemini｜Devil's Advocate",
    labelGrok: 'Grok｜Execution Engineer',
    labelGpt: 'GPT-6.3｜Solution Architect',
    modelCount: '{n} selected',

    roleLabelClaude: 'Risk Auditor',
    roleLabelGemini: "Devil's Advocate",
    roleLabelGrok: 'Execution Engineer',
    roleLabelGpt: 'Solution Architect',
    roleLabelJudge: 'Strategic Arbiter',

    verdictTitle: 'Verdict Summary',
    verdictFullscreen: 'Full Verdict',
    verdictExport: 'Export .md',
    verdictJump: '↓ Full Debate',
    verdictClose: 'Hide',
    verdictCore: 'Core Problem: ',
    verdictRisk: 'Biggest Risk: ',
    verdictActions: 'Next Steps: ',

    welcomeEyebrow: 'AI ROUNDTABLE · WEB EDITION',
    welcomeTitle: 'One Question. Four Rivals. One Final Verdict.',
    welcomeSubtitle: 'Four distinct AI roles analyze your question independently, challenge every assumption, and hand off to a Strategic Arbiter for a plain-English ruling.',
    feature1: 'Mandatory "In Plain English" summary on every report',
    feature2: 'Risk Auditor × Devil\'s Advocate × Execution Engineer × Architect',
    feature3: '1 Primary + 2 Backup API routes per role with auto-failover',
    feature4: 'Strategic Arbiter forced to pick EXECUTE / CAUTION / HOLD / UNKNOWN',
    feature5: 'Saved locally in your browser with 1-click Markdown review export',

    sharpQuestions: [
      'Should I quit my 9-5 to build an Indie SaaS?',
      'Buy a house now or wait for a market crash?',
      'Is an MBA worth the $100K debt in 2026?',
      'Is 30 too old to switch careers into coding?',
      'Parents pressure me to marry — cave in or hold firm?',
      '$50K savings: buy a house or invest in myself?',
      'Should I learn corporate politics just to get promoted?',
      'Grind at big tech until 45 or start something now?',
      "Can't save money every month — is it me or the economy?",
      'Will AI eliminate my job in 3 years?',
      'Want to emigrate but no money, no skills — should I gamble?',
      'Friend wants me to co-found a business — should I?',
      'Freelance income is unstable — should I go back to a 9-5?',
      'Should my product be free or paid from day one?',
      'How much money do I actually need to be financially free?',
      '40 and still an individual contributor — am I a failure?',
      'Should I go all-in on Bitcoin?',
      'AI product: chase trends or go deep on one direction?',
      'Laid off — take a pay cut or hold out for the right role?',
      'Should I sign a prenup before getting married?',
      'Does private vs public school actually matter for my kid?',
      'Should I borrow money to invest?',
      'No house, no marriage, no kids — is my life a failure?',
      'Took investment but lost control — was it worth it?',
      'Can I really code my entire career until retirement?',
      'Long-distance relationship has no future — should I end it?',
      'Side income exceeded my salary — should I go full-time?',
      'CTO at a startup or senior engineer at big tech?',
      'Open-sourced my product but nobody uses it — why?',
      'Want to start a business but afraid of failing publicly — how do I get over it?'
    ],
    sharpLabel: 'Sharp Questions (tap to fill)',
    shuffle: 'Shuffle',

    historyTitle: 'Saved Sessions & Review',
    historyEmpty: 'No saved sessions yet. Ask your first question and it will be saved locally.',
    historyClear: 'Clear All',
    historyConfirmClear: 'Clear all locally saved Roundtable sessions?',
    exportMd: 'Export .md',

    inputPlaceholder: 'Enter your decision, plan, or paste a web / Douyin link…',
    inputDiscussing: 'Roundtable debate in progress…',
    sendBtn: 'Run Roundtable',
    addImgBtn: 'Image',

    statusPreparing: 'Fetching linked content and preparing brief…',
    statusThinking: 'Panelists are analyzing independently in parallel…',
    statusJudging: 'Panel complete — Strategic Arbiter is making the final call…',
    statusDone: 'Meeting adjourned · Verdict delivered',
    statusFallback: 'Selected panelists failed — triggering GPT Architect fallback…',
    statusFallbackDone: 'GPT fallback completed',
    statusFallbackFailed: 'Fallback also unavailable. Try again shortly or add a backup key in Routes.',
    statusJudgeDone: 'Strategic verdict delivered',
    statusJudgeTimeout: 'Arbiter timed out — read individual reports above',
    statusSingleSkip: 'Single-role mode — skipping arbitration',

    statsWaiting: 'Multi-route failover ready (1 Primary + 2 Backups per role)',
    statsRunning: 'Running parallel analysis…',
    statsText: 'Panel: {models} ｜ OK {ok}/{total}{judgeStr}',
    judgeOk: ' ｜ Arbiter: Done',
    judgeFail: ' ｜ Arbiter: Failed',

    cardWaiting: 'Standby',
    cardAnalyzing: 'Analyzing…',
    cardDone: 'Done',
    cardFailed: 'Failed',
    cardWaitingQuestion: 'Awaiting your question…',
    cardWaitingJudge: 'Awaiting panel reports before final ruling…',
    copyBtn: 'Copy',
    copied: 'Copied',
    copyFailed: 'Failed',
    fullscreen: 'Full Screen',
    fallbackTag: 'Failover route',

    modalJudgeTitle: 'Strategic Verdict · Full Ruling',
    modalJudgeEmpty: 'No verdict yet',

    pinTitle: 'Private Roundtable · Access PIN',
    pinDesc: 'Owner-only gate to protect free API quotas. Remembered on this device once unlocked.',
    pinPlaceholder: 'Enter PIN',
    pinSubmit: 'Unlock Roundtable',
    pinError: 'Incorrect PIN, please try again',
    pinChecking: 'Verifying…',

    routesTitle: 'Multi-Route Failover & Custom Slots',
    routesDesc: 'Built-in 1-Primary + 2-Backup zero-key free model pools work out of the box. Any keys configured in Vercel env vars or saved below (stored locally in your browser only) take priority and auto-failover on rate-limit or timeout.',
    routesSave: 'Save Local Routes',
    routesReset: 'Reset to Built-in Pool',
    routesSavedMsg: 'Saved! Custom primary routes will be tried first with automatic fallback.',

    dropHint: 'Drop images to attach to this Roundtable session',
    fallbackTitle: 'GPT｜Solution Architect — Fallback Analysis',
    requestingRole: 'Requesting {label} (auto-failover enabled)…',
    analystStatusDone: '{label} finished ({via})',
    analystStatusFail: '{label} failed: {error}',
    systemError: 'Notice: {message}',
    errorGeneric: 'Request failed',
    inputInvalid: 'Please enter a valid question (at least 2 characters)'
  };

  var I18N_DATA = { zh: ZH, en: EN };
  var currentLang = null;

  function detectLang() {
    try {
      var saved = localStorage.getItem(LANG_KEY);
      if (saved === 'zh' || saved === 'en') return saved;
    } catch (e) {}
    return 'zh';
  }

  function getLang() {
    if (!currentLang) currentLang = detectLang();
    return currentLang;
  }

  function t(key, params) {
    var lang = getLang();
    var value = I18N_DATA[lang][key];
    if (value === undefined) value = I18N_DATA.zh[key];
    if (value === undefined) return '{' + key + '}';
    if (params && typeof value === 'string') {
      for (var k in params) {
        value = value.replace(new RegExp('\\{' + k + '\\}', 'g'), params[k]);
      }
    }
    return value;
  }

  function applyI18n() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      el.innerHTML = t(el.dataset.i18nHtml);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      el.title = t(el.dataset.i18nTitle);
    });
  }

  function setLang(lang) {
    if (lang !== 'zh' && lang !== 'en') return;
    currentLang = lang;
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    applyI18n();
    var btn = document.getElementById('langToggle');
    if (btn) btn.textContent = t('langSwitch');
    if (typeof window._updateRoundtableI18n === 'function') {
      window._updateRoundtableI18n();
    }
  }

  window.t = t;
  window.getLang = getLang;
  window.setLang = setLang;
  window.applyI18n = applyI18n;
})();
