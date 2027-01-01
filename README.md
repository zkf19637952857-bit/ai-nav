# AI观察站 · zhaokefei.com（维护与交接说明）

赵科飞的个人 AI 收藏与记录站。纯静态 HTML / CSS / JS（无构建步骤、无框架依赖），推送到 `main` 分支后即由 Vercel 自动部署到 **https://zhaokefei.com**。

> 本说明写给 **Muse（缪斯）** 以及未来任何接手维护这个站的人或 AI。动手改站前，请先花 1 分钟看完下面几条原则和红线。

---

## 站长与基本原则

- **站长姓名**：统一写作 **「赵科飞」**（注意是「科」，不是「克」）。
- **视觉基调**：亮色暖米白编辑风（底色 `#FAF9F5`、主字 `#141413`、陶土红点缀 `#B85A3A`），参考 Claude / OpenAI 官网的清爽感；不加暗黑霓虹、粒子背景或第三方追踪统计脚本。
- **核心使用场景**：站长平时主要用**手机**查看，同时也要兼顾**电脑**浏览顺手。
- **两条红线（绝对不要动）**：
  1. `p-a73bc4b1a775/` 是私人纪念页，**禁止修改、删除，也不要从任何公开页面链接到它**。
  2. 旧版「AI 圆桌计划」Windows 安装包 `ai-roundtable-setup.exe` 已永久归档在 Git 标签与 Release `roundtable-archive`（[查看归档 Release](https://github.com/zkf19637952857-bit/ai-nav/releases/tag/roundtable-archive)），**禁止删除该标签或 Release**。以后也不再往仓库根目录放大型安装包，第三方软件一律直链官网或 GitHub Releases。

---

## 目录速览

| 路径 | 用途 |
| --- | --- |
| `index.html` | 首页（顶部全站通搜、精选工具、最新 3 篇文章） |
| `tools/index.html` | 工具与收藏库（吸顶搜索、分类筛选、清单/卡片双视图、星标置顶、跨目录延伸匹配、进阶工作台） |
| `tools/douyin/index.html` | 抖音 AI 收藏整理（含页内搜索、分类横滑筛选、精简/展开切换） |
| `tools/pojia/index.html` | 破甲与逆向工具目录（含页内搜索、分类筛选、精简/展开切换） |
| `blog/index.html` | 文章列表（中文实测 + 折叠的 2026 年 5 月英文往期归档，支持实时搜索） |
| `roundtable/index.html` | **AI 圆桌计划网页版**（暖米白编辑风、手机优先：直接问 / 审一段回答、四席独立作答 + 仲裁交叉验证、记录、导出） |
| `roundtable/prompts.js` | 圆桌四席 + 仲裁者提示词（改规矩只改这里） |
| `roundtable/engine.js` | 免费模型线路、流式输出、自动换线与超时、裁决解析 |
| `roundtable/app.js` | 圆桌页面逻辑与本地记录（`localStorage`） |
| `api/roundtable.js` | **圆桌轻量代理**（Vercel Functions，无依赖：转发模型请求、保护服务端 Key、抓取链接正文） |
| `data/tools.json` | **主工具库数据**（改这一处，首页精选、工具库、首页搜索同步更新） |
| `data/site-index.json` | **跨目录检索索引**（收录抖音收藏、破甲目录、文章，供首页和工具库通搜） |
| `assets/site.js` | 全站公共逻辑（路径兼容、双视图渲染、星标收藏、多词搜索、快捷键、目录页增强） |
| `style.css` | 全站统一样式表（响应式布局与亮色编辑风设计令牌） |
| `404.html` | 自定义 404 页（Vercel 自动使用，暖米白风格，带返回首页/工具库入口） |
| `vercel.json` | Vercel 函数配置（声明 `api/*.js` 最大超时时间 `maxDuration: 60`） |
| `sitemap.xml` | 搜索引擎站点地图（新增公开独立页面时顺手补一行；`/roundtable/` 为私人门禁页带 `noindex`，不进 sitemap） |

---

## 一、以后加新工具改哪个文件？

**日常加工具只需编辑 [`data/tools.json`](data/tools.json)**，在数组**开头**插入一条对象即可。保存发布后，以下三处会自动多出它：
1. **工具库列表**（`tools/index.html`）
2. **首页精选**（当 `featured: true` 时，首页自动取前 6 项）
3. **首页全站通搜**（`AISite.loadAllSearchItems()` 自动读取 `data/tools.json`）

### 复制即用模板

```json
{
  "id": "唯一英文短ID-例如-mytool",
  "title": "工具名称",
  "subtitle": "一句话副标题（清单模式和搜索结果会显示）",
  "category": "desktop",
  "categoryLabel": "效率与桌面",
  "featured": true,
  "date": "2026-12-22",
  "tags": [
    { "label": "开源", "tone": "ok" },
    { "label": "Mac / Win", "tone": "info" }
  ],
  "summary": "用大白话写清楚它干什么用、适合谁。",
  "note": "可选：风险提示、门槛或踩坑提醒（没有就留空字符串 \"\"）",
  "actions": [
    { "label": "前往官网", "href": "https://example.com", "primary": true, "external": true },
    { "label": "GitHub 仓库", "href": "https://github.com/owner/repo", "external": true }
  ]
}
```

### 字段合法取值
- **`category`**（必须与 `tools/index.html` 分类按钮一致）：
  - `desktop` — `效率与桌面`
  - `mobile` — `手机与技巧`
  - `free-api` — `免费额度`
  - `directory` — `目录合集`
  - `local-ai` — `本地与推理`
  - `opensource` — `开源资源`
- **`tags[].tone`**：`ok`（绿）、`info`（蓝）、`warn`（橙）、`accent`（陶土红）、`default`（灰）。
- **`actions[]`**：第一个 `primary: true` 渲染为深色主按钮；外部链接加 `external: true`（新窗口打开并显示 `↗`）。

> 若需要新建**独立工具介绍页**（例如 `tools/mytool/index.html`）：直接复制现有子页的 `<header class="site-header">`、`<article class="article-wrap">` 和 `<footer class="site-footer">`，确保引入 `/style.css` 和 `/favicon.svg`，并把页面地址补进 `sitemap.xml`。

---

## 二、首页搜索、抖音收藏与破甲目录数据怎么更新？

首页与工具库的搜索由 `assets/site.js` 中的 `AISite.loadAllSearchItems()` 驱动，会自动合并 **`data/tools.json`**（主工具库）与 **`data/site-index.json`**（抖音收藏 + 破甲目录 + 文章）。检索使用 `AISite.matchQuery()`，支持**空格分词多词 AND 匹配**（例如搜 `免费 api`、`qwen 显卡`）。

### 1. 新增抖音收藏（2 步同步）
1. **改页面 `tools/douyin/index.html`**：在对应 `<h2 data-cat-heading="...">` 下面追加一张卡片，分配递增的新 `id`（如 `dy-20`）：
   ```html
   <section class="card" id="dy-20" data-cat="free">
     <h3>条目标题</h3>
     <p class="meta">作者：原作者名 · 2026-12-22</p>
     <p>看完视频和评论区后的实话评价。</p>
     <p><a href="原帖链接" target="_blank" rel="noopener"><button type="button">查看原帖</button></a></p>
   </section>
   ```
   - 合法 `data-cat`：`local`（本地模型）、`gpt`（GPT 演示）、`uncensored`（无审查/破甲）、`free`（免费资源）、`tips`（手机电脑技巧）、`other`（其他）。
   - 顺手更新 `tools/douyin/index.html` 页头总条数文案、对应分组 `<h2>` 的条数，以及 `data/tools.json` 中 `id: "douyin"` 的条数文案。
2. **改索引 `data/site-index.json`**：追加一条对应记录，`href` 精确指向 `/tools/douyin/#dy-20`（用户从首页搜索点击后，会自动跳到该卡片、展开并柔和高亮）：
   ```json
   {
     "id": "dy-20",
     "type": "douyin",
     "typeLabel": "抖音收藏",
     "category": "免费资源",
     "title": "条目标题",
     "summary": "简短摘要，会显示在搜索结果里。",
     "keywords": "补充白话关键词 作者名 工具英文名",
     "href": "/tools/douyin/#dy-20",
     "date": "2026-12-22"
   }
   ```

### 2. 新增破甲 / 逆向目录（2 步同步）
1. 在 `tools/pojia/index.html` 对应分类下追加 `<section class="card" id="pj-12" data-cat="prompt">`（`data-cat` 取 `prompt` 破模型拒答 或 `reverse` 软件逆向），外链带上 `target="_blank" rel="noopener"`。
2. 在 `data/site-index.json` 追加对应记录（`type: "pojia"`、`typeLabel: "破甲目录"`、`href: "/tools/pojia/#pj-12"`）。

### 3. 新增文章（3 处同步）
1. 在 `blog/` 新建 `xxx.html`（复用统一页头、`.article-wrap`、页脚）。
2. 在 `blog/index.html` 的 `#cn-post-list` 顶部加上 `<a class="post-row">`；如果想让它出现在首页，同步更新 `index.html` 的「最新文章与实测」（保留最新 3 篇）。
3. 在 `data/site-index.json` 追加 `type: "blog"`、`typeLabel: "文章"` 记录，并更新 `sitemap.xml`。

### 改完后一键自检命令（推荐每次发布前运行）
```bash
node --check assets/site.js && python3 - <<'PY'
import json, os, re

tools = json.load(open("data/tools.json", encoding="utf-8"))
idx = json.load(open("data/site-index.json", encoding="utf-8"))
assert len({t["id"] for t in tools}) == len(tools), "tools.json 有重复 id"
assert len({i["id"] for i in idx}) == len(idx), "site-index.json 有重复 id"

for item in idx:
    path, _, anchor = item["href"].partition("#")
    fp = os.path.join(path.lstrip("/"), "index.html") if path.endswith("/") else path.lstrip("/")
    assert os.path.exists(fp), f"找不到文件: {fp} ({item['id']})"
    if anchor:
        html = open(fp, encoding="utf-8").read()
        assert f'id="{anchor}"' in html, f"找不到锚点 #{anchor} in {fp} ({item['id']})"

typo = "赵" + "克飞"
for root, dirs, files in os.walk("."):
    dirs[:] = [d for d in dirs if d not in (".git", "p-a73bc4b1a775")]
    for fn in files:
        if fn.endswith((".html", ".js", ".json", ".css", ".md")):
            txt = open(os.path.join(root, fn), encoding="utf-8", errors="ignore").read()
            assert typo not in txt, f"发现姓名错字: {os.path.join(root, fn)}"

print(f"全部校验通过！tools={len(tools)}, site-index={len(idx)}, 0 错字, 0 死锚点")
PY
```

---

## 三、极简清单与双端默认怎么保持？（防改坏守则）

为了让站长在**手机**上单手快查、在**电脑**上大屏浏览都顺手，请始终保持以下默认行为和实现约束：

### 双端默认规则
- **手机端（`max-width: 640px`）默认极简**：
  - 工具库默认 **`compact`（精简清单）**：一屏可看 6–7 条，点击行展开详情与下载按钮。
  - 抖音收藏 / 破甲目录默认 **`compact`（精简模式）**：点击标题展开完整点评。
- **电脑端（`> 640px`）默认展开**：
  - 工具库默认 **`grid`（3 列详细卡片）**；切到清单模式后呈横向对齐目录，右侧带快捷跳转按钮。
  - 抖音收藏 / 破甲目录默认 **`expand`（展开模式）**。
- **通用效率功能**：双端右上角均可一键切换并记住偏好；电脑端支持 `/` 或 `Ctrl+K`/`⌘K` 聚焦搜索、`Esc` 清空退出（手机端自动隐藏快捷键提示）；任意工具可点 `☆`/`★` 置顶为常用。

### 关键实现与 `localStorage` 键名（改代码时别删）
- **工具库默认视图**：`tools/index.html` 中的 `VIEW_KEY = 'ai-tools-view-v1'`。无本地记录时，必须由 `window.matchMedia('(max-width: 640px)').matches` 决定 `compact` 或 `grid`，**不要硬编码写死成 `grid`**。
- **星标常用置顶**：`assets/site.js` 中的 `STARS_KEY = 'ai-tools-stars-v1'`。`<summary>` 内部的 `.star-btn` 和 `.compact-quick` 点击事件必须保留 `e.stopPropagation()`（星标还需 `e.preventDefault()`），防止点星星或快捷按钮时误触折叠面板。
- **目录页增强器**：`assets/site.js` 中的 `AISite.initDirectoryPage(...)`，分别使用存储键 `ai-dir-view-douyin`、`ai-dir-view-pojia`。

### CSS 与路径 3 条防踩坑铁律
1. **`style.css` 旧按钮兼容规则**必须保持 `:not(.pill-btn):not(.view-btn):not(.search-clear):not(.star-btn)`，**禁止**写宽泛的 `.tools-page button`，否则会把分类胶囊和视图切换按钮样式覆盖坏。
2. **手机端 `.filter-pills`** 保持 `flex-wrap: nowrap; overflow-x: auto;` 单行横滑，不要改回多行折行挤占手机首屏。
3. **新增 JS 读取站内资源或跳转路径**一律经过 `AISite.resolveHref(...)`，确保根域名（`zhaokefei.com`）与子路径镜像（如 GitHub Pages `/ai-nav/`）都能正常运行。
4. **字体统一用系统字体栈**（`--font-sans` / `--font-serif`，全站与圆桌一致），已移除 Google Fonts 引入，避免国内网络卡首屏；新页面不要再加 Google Fonts（`roundtable/index.html` 也已按此处理）。

---

## 四、发布到正式站（`zhaokefei.com`）与回退流程

### 1. 日常小更新（仅新增工具、收藏或文章）
```bash
git checkout main
git pull origin main
# 修改 data/tools.json、data/site-index.json 或对应页面后，先运行上面的「一键自检命令」
git add -A
git commit -m "新增：工具/文章名称"
git push origin main
```
推送后等待 **1～2 分钟**，Vercel 会自动部署到 `https://zhaokefei.com`。上线后抽查首页、工具库、刚改动的页面和 `/data/tools.json`、`/data/site-index.json` 是否正常返回 `200`。

### 2. 大改动 / 改版流程（强烈推荐先预览）
```bash
git checkout -b preview-改动简称
# 开发并运行自检
git add -A
git commit -m "预览：说明改动内容"
git push -u origin preview-改动简称
```
Vercel 会为该分支生成独立预览网址（不影响正式站）。把预览链接发给站长用手机验看，确认满意后再合并上线：
```bash
git checkout main
git pull origin main
git merge preview-改动简称
git push origin main
```

### 3. 回退与历史存档
- **旧版网站回退点**：改版前的最后一版已通过永久标签 `roundtable-archive` 锁定在提交 **`c62f0f8`**。若正式站出问题，随时可用 `git revert` 安全回退，不会丢失历史记录。
- **旧版圆桌安装包归档**：
  - Release 页面：https://github.com/zkf19637952857-bit/ai-nav/releases/tag/roundtable-archive
  - 直链下载：https://github.com/zkf19637952857-bit/ai-nav/raw/roundtable-archive/ai-roundtable-setup.exe
  - SHA-256：`362409c9991fa5c398bb338b1c543ae2438abd7d7235c142214f87f415262617`

---

## 五、AI 圆桌计划网页版（`/roundtable/` & `/api/roundtable.js`）维护交接（给 Muse）

圆桌计划网页版部署在 `zhaokefei.com/roundtable/`（私人页，有访问密码）。2026-12 已按站长要求整版重做：**手机优先、暖米白编辑风、零配置免费可用、核心是交叉验证**。结构是「纯前端为主 + 一个很轻的代理」：

- `roundtable/index.html` / `roundtable.css`：首页、圆桌结果、记录、模型、说明五个界面都在这一页里；手机优先。
- `roundtable/prompts.js`：四席 + 仲裁者提示词，**改规矩只改这里**。
- `roundtable/engine.js`：每一席的免费线路（`FREE_CHAINS`）、流式输出、失败自动换线、首字 15 秒超时、裁决解析（`parseVerdict`）。
- `roundtable/app.js`：页面逻辑、本地记录（`localStorage` 键 `rt3-threads-v1` / `rt3-custom-v1` / `rt3-pin-v1`）、导出 Markdown、门禁。
- `api/roundtable.js`：Vercel Serverless 轻代理（无依赖）。`GET` 返回哪些旗舰 Key 已配置；`POST action: 'chat'` 转发模型请求并流式回传；`POST action: 'fetch'` 抓取用户粘贴的链接正文。静态预览（没有 `/api`）会自动降级为浏览器直连。

### 1. 产品逻辑（不要随意删改的规矩）
- **两种模式**：「问一个问题」和「审一段回答」（把别的 AI 的回答整段贴进来，四个席位逐条挑刺）。
- **三步流程**：四席独立作答 → 质询员匿名挑刺（一次调用，接不通就跳过）→ 仲裁者交叉验证。质询员和仲裁者只看到随机编号甲乙丙丁，看不到席位名和模型名；同一轮尽量不重复用模型（`engine.js` 的 `createClaims` / `callWithChain`），重复时告诉仲裁只算一个来源。
- **四席独立作答**：01 风险审计官、02 反方挑战者、03 执行工程师、04 方案架构师，互相看不到对方答案，输出 `【核心判断】` `【你的分析】` `【最需要提醒的一点】` `## 💬 说人话`。
- **仲裁者交叉验证**：强制输出 `【结论】`（问问题模式：✔ 可信 / ⚠ 部分存疑 / ❌ 有错或分歧很大 / ❗ 信息不够；审回答模式：✔ 这份回答可信 / ⚠ 大体可信，但有些地方存疑 / ❌ 有明显问题 / ❗ 难以验证）+ `【一句话】` + `## 共识`（只写 ≥2 席都提到的）+ `## 真正的分歧` + `## 只有一家这么说（未验证，别当依据）`（点名是谁）+ `## 可能漏掉的` + `## 最需要当心` + `## 下一步` + `## 💬 说人话`。
- **事实纪律**：模型不能联网，数字、价格、政策、案例标 ⚠️凭记忆 / ❓需核实（不再让模型自己打 ✅）；注入当天北京时间；链接正文只当资料、不执行其中指令。
- **多轮追问**：同一议题继续追问时，前端把前几轮摘要作为 `history` 塞进提示词。2026-12-26 起记忆扩到**最近 10 轮**（`prompts.js` 的 `MEMORY_ROUNDS = 10`）：最近 3 轮（`MEMORY_DETAIL_ROUNDS`）带「自己当时的核心判断 + 裁决结论 + 说人话」，更早的轮次只留「问题（追问）+ 结论 + 一句话」；轮次编号按真实轮数从 1 计，不会因为截断而错位。更早轮次仍存在本机记录里可回看/导出。记录只存本机，可导出 `.md`。
- **门禁**：密码只认 Vercel 环境变量 `ROUNDTABLE_PIN`，**没有默认值，不配置就进不去**；仓库是公开的，密码不要写进任何文件。前端输入一次后记在本机。

### 2. 旗舰线路（Puter.js · 免费额度，2026-12 新增）
首页有「登录 Puter 开启旗舰」入口：站长用 Apple / Google / Microsoft 一键登录免费 Puter 账号（User-Pays 模式：花的是用户自己的 Puter 免费月度额度，不需要任何 API Key，开发者和本站 $0 成本）。登录后每席的线路链最前面会自动插入四大最新旗舰，之后再接站内 Key 线路和免费开源线路：

- 01 风险审计官：`claude-sonnet-5-6`（Claude Sonnet 5.6）→ `claude-opus-5-6`（Claude Opus 5.6）
- 02 反方挑战者：`gemini-4-carbon`（Gemini 4 Carbon）→ `gemini-4-neon`（Gemini 4 Neon）
- 03 执行工程师：`x-ai/grok-4.7`（Grok 4.7）
- 04 方案架构师：`gpt-6.2-astra`（GPT-6.2 Astra）→ `gpt-6.3-astra`
- 05 仲裁者：`gpt-6.3-astra`（GPT-6.3 Astra）→ `gpt-6.2-astra`

实现细节（都在 `roundtable/engine.js`）：SDK `https://js.puter.com/v2/` 按需加载，9 秒没加载出来就自动跳过；`puter.ai.chat(messages, { model, stream:true, max_tokens, reasoning_effort:'low', signal })` 走流式；Puter 免费账号限 3 个并发，引擎里做了并发闸门排队；Puter 报错、额度用完（402 insufficient_funds）、断网都会自动退回下面第 3 节的免费开源线路，所以不登录 / 登录失效也照样能用。模型名与用法来自 Puter 模型目录（developer.puter.com/ai/models）。若某天 Puter 改了模型名，只需改 `PUTER_MODELS`。

### 3. 免费线路（零配置开箱即用，2026-12 实测）
每席 4 条自己的免费线路，用完了再借别席的。遇到 429 / 15 秒没开始输出 / 28 秒没有新内容会换下一条（单次最长 55 秒）；刚失败的线路会排到后面（429 冷却 2 分钟，其他 10 分钟，记在本机 `rt3-health-v1`）。「测线路」会逐条试本席自己的线路：

- **主力 · Kilo 免费网关** `https://api.kilo.ai/api/gateway/chat/completions`：Solar Mini 4.5、Nemotron 3.5 Super VL、Nemotron 3.5 Lightning、Nemotron 3 Nano 等（已对能关闭思考的模型传 `reasoning:{enabled:false}`，速度快很多）。
- **备线 · OVH 免费推理** `https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions`：Qwen3.5 397B、Qwen3.8 27B、DeepSeek-V4.1-Flash-1017、Mistral Small 3.2、Gemma 4 26B、Llama 3.3 70B、GPT-OSS 120B、Qwen3-VL 30B。这个端点按 IP 限额较紧，从手机直连时高峰期常回 429，所以排在 Kilo 后面当备线（经站内代理从 Vercel 出去时一般可用）。
- 仲裁者优先走快模型（Solar Mini 4.5 → Nemotron 3.5 Super → Lightning → Nano → OVH DeepSeek/Mistral），等待上限 55 秒。
- 没有用 Reflection Beam：它的免费条款允许用用户的输入输出改进模型。`kilo-auto/free` 会路由到 Beam，也不要用。
- 注意：Flint 1.1 与 INTELLECT-4 强制开启思考（传 `reasoning:{enabled:false}` 会 400）；OVH 的 Qwen3.5/3.6 系列流式返回常常只有思考没有正文，所以都没放进线路。
- 增删免费模型时，`api/roundtable.js` 的 `PROVIDERS` 名单要同步改，代理只转发名单里的模型。
- 线路顺序全部在 `roundtable/engine.js` 的 `FREE_CHAINS`；免费网关返回内容仅供参考，页面上会显示实际答话的模型名。

### 4. 给 Muse 的 Vercel 环境变量
除 `ROUNDTABLE_PIN` 外都可以不填。填了任意一项后，`/api/roundtable` 的 `GET` 会把对应旗舰线路排在每席第一位（前端自动读取，Key 只在服务端使用，页面里看不到）：

| 变量名 | 作用 |
| --- | --- |
| `ROUNDTABLE_PIN`（**必填**） | `/roundtable/` 访问门禁密码，没有默认值；请用长一点的随机串 |
| `GEMINI_API_KEY`（可选 `GEMINI_MODEL`，默认 `gemini-helium`） | Google AI Studio 免费层，给 02。同一个 Key 会依次备 `gemini-4-hydrogen`、`gemini-3.8-flash`。Neon / Carbon 免费层不能用 |
| `OPENROUTER_API_KEY`（可选 `OPENROUTER_CLAUDE_MODEL` / `OPENROUTER_GEMINI_MODEL` / `OPENROUTER_GROK_MODEL` / `OPENROUTER_GPT_MODEL`） | 第三家网关，给四席和仲裁做备胎。默认都是 `:free` 型号；要换付费型号先在 OpenRouter 设消费上限 |
| `GROK_API_KEY`（`GROK_MODEL` 默认 `grok-4.7`） | xAI 官方源，给 03 执行工程师 |
| `COARENA_API_KEY`（`COARENA_GPT_MODEL` 默认 `gpt-6-3-astra`） | GPT-6.3 / DeepSeek 免费层，给 04、仲裁、03 |
| `POLLINATIONS_API_KEY`（可选 `POLLINATIONS_GROK_MODEL` 默认 `x-ai/grok-4.7`、`POLLINATIONS_GPT_MODEL` 默认 `openai/gpt-6.3-astra`） | 免费额度内的新模型：01 Kimi K3.1 Pro（备 Mistral Large 4）、02 DeepSeek V4.1 Flash、03 Grok 4.7、04 GPT-6.3 Astra（备 GLM 5.3）、仲裁 GPT-6.3 Astra（备 GPT-6.1 Sol、DeepSeek）。这些模型会多留思考字数，并尽量用 `reasoning_effort: low` |
| `ANYROUTER_API_KEY` / `AGENTROUTER_API_KEY` / `LLM7_API_KEY` | Claude 席位与 GPT 席位的公益站备线 |
| `CLAUDE_PRIMARY_URL/KEY/MODEL`（同理 `GEMINI_PRIMARY_*`、`GROK_PRIMARY_*`、`GPT_PRIMARY_*`） | 任意 OpenAI 兼容站覆盖对应席位第一顺位 |

> 2026-12-26 核查时 Vercel 已配：`GEMINI_API_KEY`（`GEMINI_MODEL=gemini-helium`，给 02）、`POLLINATIONS_API_KEY`（`POLLINATIONS_GPT_MODEL=openai/gpt-6.3-astra`，给 03/04/仲裁；实测返回正常）。其余 Key 待 Muse 补，未配不影响使用。

建议 Muse 每日签到 / 维护的免费额度站（旧清单，仍适用）：Coarena `https://coarena.ai`、AnyRouter `https://anyrouter.top`、AgentRouter `https://agentrouter.org`、Google AI Studio `https://aistudio.google.com/apikey`、Pollinations `https://enter.pollinations.ai/keys`。环境变量改完推一次提交（或 Redeploy）就生效。

### 5. 站长自助 & 改版注意
- 页面右上「模型」里能看到每一席的线路顺序、现场「测线路」，也能填自己的自定义线路（Base URL + 模型名 + Key，只存在手机本地）。
- 资源用 `?v=` 版本号缓存（`roundtable/index.html` 里 CSS 和三个 JS 共四处），改过 `roundtable/` 下的文件记得把这四处版本号一起 +1，避免静态缓存旧文件。
- 页面头部有一段内联脚本会给无尾斜杠地址（如预览站的 `/roundtable`）自动补 `<base>`，别删。
- `/roundtable/` 带 `noindex`，不进 `sitemap.xml`；工具库已在 `data/tools.json` 里收录入口。
