# AI观察站 · zhaokefei.com

赵克飞的个人 AI 收藏与记录站（纯静态 HTML / CSS / JS，推送到 `main` 即由 Vercel 自动部署）。

## 目录说明

- `index.html` — 首页
- `tools/` — 工具与收藏库（支持清单/卡片双视图、常用置顶、跨目录搜索；列表数据在 `data/tools.json`）
- `blog/` — 中文文章与实测（支持搜索；2026 年 5 月英文文章收在页底折叠归档里）
- `style.css` — 全站统一浅色编辑风样式
- `assets/` — 公共脚本与配图
- `data/tools.json` — 工具卡片清单
- `data/site-index.json` — 全站跨目录检索索引（抖音收藏、破甲目录、文章）

## 以后怎么加新工具？

只需编辑 `data/tools.json`，在数组开头复制粘贴一段对象，填好标题、简介、标签和官方链接，首页（如果 `featured: true`）和工具库会自动多出一张卡片。新增抖音收藏、破甲项目或文章时，同步在 `data/site-index.json` 补一条记录即可在首页和工具库一并搜到。

> 建议：大体积安装包不要放进本仓库，第三方软件直接链接官网或 GitHub Releases 最新版下载即可。
