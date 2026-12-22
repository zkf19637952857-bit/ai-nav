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
| `data/tools.json` | **主工具库数据**（改这一处，首页精选、工具库、首页搜索同步更新） |
| `data/site-index.json` | **跨目录检索索引**（收录抖音收藏、破甲目录、文章，供首页和工具库通搜） |
| `assets/site.js` | 全站公共逻辑（路径兼容、双视图渲染、星标收藏、多词搜索、快捷键、目录页增强） |
| `style.css` | 全站统一样式表（响应式布局与亮色编辑风设计令牌） |
| `sitemap.xml` | 搜索引擎站点地图（新增独立页面时顺手补一行） |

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
