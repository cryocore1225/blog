# NotionNext 博客 — 25565.fun

> 主文档: [../../AGENTS.md](../../AGENTS.md) 博客章节

## 速查

- **位置**: `E:\Projects\github\NotionNext\`
- **仓库**: `cryocore1225/blog`（remote: `blog`；`origin` 是上游不要 push）
- **部署**：Cloudflare Pages `notion-blog`（`notion-blog-f4k.pages.dev`），**已接入 GitHub Actions 自动定时构建部署**（`.github/workflows/auto-deploy-pages.yml`）：
  - 每 30 分钟自动执行 `scripts/check-notion-changed.mjs` 对比 Notion 文章表/配置表指纹与 R2 `_meta/last-sync.json`；无更新 5 秒退出，有更新自动 `npm run export` + 部署到 Cloudflare Pages；
  - 也支持在 GitHub Actions 页面一键手动触发（`workflow_dispatch`），或本地双击 `发布博客.bat` 立即发布。
  - 手动命令行方式：
    ```bash
    npm run export
    npx wrangler pages deploy out --project-name=notion-blog --branch=main
    ```
  > 历史 Vercel 部署 `cryocore1225s-projects/notion-blog` 因 Fluid Active CPU 超限暂停至 2026-12-25，已迁移为纯静态托管。
- **域名**: `https://25565.fun`（不要用 `www` 子域名）
- **主题**: `claude`
- **框架**: NotionNext v4.10.2（Next.js + 非官方 Notion API v3）

## 架构（2026-12-11 更新）

- **静态托管**：Cloudflare Pages `notion-blog`（`25565.fun`），纯静态导出后直传，零运行时 CPU 消耗
- **Notion 反代 + R2 上传代理**：Cloudflare Worker `tight-dawn-5454.652586532.workers.dev`
  - `/api/v3/*`：本地 `npm run export` 时通过 `API_BASE_URL` 代理访问 Notion API v3
  - `POST /r2-upload`：绑定 R2 桶 `blog-images` 与 `UPLOAD_TOKEN` Secret，供 `sync-r2-images.mjs` 与 `blog-manager` 直传图床
- **图床（R2）**：Cloudflare R2 Bucket `blog-images`，绑定自定义域名 `https://img.25565.fun`（原百度 BOS `20031225.xyz` 已弃用）
- **全站全文搜索**：构建期生成 `public/search-index.json`（打包至 `out/search-index.json`），客户端懒加载实现零后端全文检索与片段高亮

## 优化记录（2026-12-23）

| 改动 | 文件 | 效果 |
|------|------|------|
| 修复首页分类筛选“无匹配文章” | `pages/index.js` | `claude` 主题首页自带客户端分类筛选与全文搜索，不再按 `POSTS_PER_PAGE=12` 截断 `props.posts`，完整透传全部已发布文章轻量摘要（27 篇齐全） |
| 站点标题与简介去模板化 | Notion 数据库标题/描述 | 更新为 `cryocore1225` / `写写代码，记记笔记，偶尔写点故事`，首页与文章页 `<title>`、RSS 及分享卡片同步生效 |

## 优化记录（2026-12-19）

| 改动 | 文件 | 效果 |
|------|------|------|
| 快捷键键帽标识 + `/` 呼出 | `themes/claude/components/SearchShortcutButton.js` + `QuickSearchModal.js` + `ProfileHome.js` + `NavBar.js` + `themes/claude/index.js` | 在主页 Tab 栏右侧、文章顶栏右侧与左侧栏统一展示自动适配系统的 `Ctrl K` / `⌘ K` 键帽按钮，支持非输入态按 `/` 呼出搜索 |
| 文章一键「复制全文」 | `themes/claude/components/ArticleFooterActions.js` + `themes/claude/index.js` + `style.js` | 文章顶栏与底部均新增「复制全文」按钮，自动带标题、保留段落换行、剔除代码工具栏/公式冗余节点并反馈复制字数 |
| 小说本地双向同步联动 | `发布博客.bat` + `E:\Projects\novel\sync_novel.mjs` | 本地发布博客时自动同步最新小说章节至 `E:\Projects\novel\镜花区\`（现已上线 `jinghua-ch1`～`ch4` 四章） |

## 优化记录（2026-12-11）

| 改动 | 文件 | 效果 |
|------|------|------|
| 全站全文搜索索引 | `pages/search/index.js` + `themes/claude/components/ProfileHome.js` | 构建期通过 `fetchNotionPageBlocks` + `formatNotionBlock` 生成 `search-index.json`（7 篇/7.2 万字），首页 Articles 搜索框与 `/search` 均支持正文检索与命中片段高亮 |
| Notion 图片自动转存 R2 | `scripts/sync-r2-images.mjs` + `lib/db/notion/mapImage.js` + `package.json` | `npm run export` 前自动扫描 Notion 临时图片（含 429 限流退避），转存至 `img.25565.fun` 并写入 `r2-image-map.json` 永久映射 |
| 正文图片灯箱 & 代码复制反馈 | `components/NotionPage.js` + `themes/claude/style.js` | 正文图片默认挂载 `medium-zoom` 高斯模糊灯箱放大；代码块复制成功按钮即时绿底高亮 |
| 数学公式零延迟直出（SSG 预渲染） | `components/KatexReact.js` + `components/NotionPage.js` + `themes/theme.js` | KaTeX 改 `useMemo` 同步渲染（带缓存）、取消 `Equation` 异步 `dynamic()` 并为 `claude` 主题直出 SSR，648 个公式直接预渲染进静态 HTML，首帧即出 |
| 全局 `Ctrl+K` 快捷搜索面板 | `themes/claude/components/QuickSearchModal.js` + `NavBar.js` + `pages/search/index.js` | 任意页面按 `Ctrl+K` 或点侧边栏/移动端搜索按钮即可检索全文、方向键选择回车直达、高亮命中片段 |
| 阅读进度条 + 字数/预计阅读时长 | `themes/claude/components/ReadingProgressBar.js` + `ArticleInfo.js` | 文章页顶部细进度条，标题下展示文章字数与预计阅读分钟数 |
| 访问统计切至 Cloudflare Web Analytics | `conf/analytics.config.js` + `.env.local` | 关闭较慢的第三方 `busuanzi`，由 Cloudflare 自动注入无 Cookie 的 `cloudflareinsights` |
| 移动端目录抽屉 + 文章底部操作栏 | `themes/claude/components/MobileTocDrawer.js` + `ArticleFooterActions.js` + `Catalog.js` | 移动端右下角悬浮「目录」抽屉点击章节自动收起；文章底部新增「复制本文链接」与「返回顶部」 |
| GitHub Actions 自动检测与部署 | `.github/workflows/auto-deploy-pages.yml` + `scripts/check-notion-changed.mjs` + `发布博客.bat` | 每 30 分钟检测 Notion 改动指纹（存 R2 `_meta/last-sync.json`），有改即自动打包部署至 Cloudflare Pages；本地附 `发布博客.bat` 一键立即发布 |
| Notion 默认文章模板重构 | Notion 数据库 `Article Template`（默认） | 移除原示例长段与广告 Callout，改为 Quote 导语 + 分割线 + `一、核心内容` + `二、总结` |

## 优化记录（2026-12-10）

| 改动 | 文件 | 效果 |
|------|------|------|
| 迁移 Cloudflare Pages | `next.config.js` + `.env.local` | 纯静态导出（`unoptimized: isExport()`），零运行时 CPU 消耗 |
| 搭建 R2 图床 | Cloudflare R2 `blog-images` | `https://img.25565.fun`，替代失效的百度 BOS `20031225.xyz` |
| 本地静态头像 | `public/images/avatar.png` + `.env.local` | 512×512 极简日出头像，避免外链失效 |
| GitHub Tab 式主页 | `themes/claude/components/ProfileHome.js` | `Overview`（Pinned 6 篇 + 热力图）/ `Articles`（搜索+分类筛选）/ `Activity` |
| 整页原生滚动与目录/回顶修复 | `themes/claude/index.js` + `Catalog.js` + `JumpToTopButton.js` + `styles/globals.css` | 取消外层 `overflow-hidden`，`sticky` 侧栏 + `window` 滚动 + `scrollIntoView` 目录跳转 |
| 文章内 `about:blank#` 锚点修复 | `components/NotionPage.js` | Markdown 导入生成的无效锚点自动匹配 `.notion-h` 标题并平滑跳转 |
| 苹果圆方字体栈 + KaTeX 预加载 | `themes/claude/style.js` + `conf/font.config.js` + `pages/_app.js` | 优先 `PingFang SC` / `-apple-system`，全局引入 `katex.min.css` 消除公式 FOUC |
| 左栏极简美化 | `themes/claude/components/NavBar.js` | 头像状态徽章 `☕`、笔记/分类统计行、隐藏左栏多余滚动条 |
| 排除模板文章 | `lib/db/SiteDataApi.js` | 构建时过滤 `Article Template`（`3c7dcd22141a80c6aea9c2a46bf1d165`） |

## 历史优化记录（2026-08-07）

| 改动 | 文件 | 效果 |
|------|------|------|
| Google Fonts 国内镜像 | `conf/font.config.js` | `fonts.googleapis.com` → `fonts.loli.net` |
| 删除缺失 @font-face | `themes/claude/style.js` | Anthropic 字体文件不存在，删 5 个空声明 |
| ISR 60s → 300s | `blog.config.js` | 省 Vercel 计算额度 |
| 深色模式 auto | `blog.config.js` | 跟系统自动切换 |
| LINK 默认 → 25565.fun | `blog.config.js` | RSS/SEO 链接正确 |
| REVALIDATION 默认值 | `blog.config.js` | 默认填 blogreval2026 |
| 代码高亮修复 | `package.json` + `conf/code.config.js` | prismjs 依赖补充 + CDN 国内镜像 |
| PrismJS CSS CDN 国内 | `conf/code.config.js` | `cdn.jsdelivr.net` → `npm.elemecdn.com` |
| 贡献日历默认当年 | `themes/claude/components/ProfileHome.js` | 默认按年显示，不从 365 天前开始 |

## 环境变量

| 变量 | 值 | 说明 |
|------|-----|------|
| `API_BASE_URL` | `https://tight-dawn-...workers.dev/api/v3` | Cloudflare Worker 代理 |
| `NOTION_PAGE_ID` | `6f8dcd22141a830db0cf01191d4f7472` | **必须是数据库 ID** |
| `REVALIDATION_TOKEN` | `blogreval2026` | ISR 刷新 |
| `NEXT_PUBLIC_THEME` | `claude` | |
| `NEXT_PUBLIC_LINK` | `https://25565.fun` | |
| `NEXT_PUBLIC_APPEARANCE` | `auto` | |
| `NOTION_TOKEN` / `NOTION_DATABASE_ID` | 见 `.env.local` | 供 `scripts/sync-r2-images.mjs` 扫描 Notion 临时图片 |
| `R2_UPLOAD_URL` / `R2_UPLOAD_TOKEN` / `R2_PUBLIC_URL` | `https://tight-dawn-.../r2-upload` / 见 `.env.local` / `https://img.25565.fun` | R2 图床上传接口与公开域名 |

## 配置优先级

1. Notion 配置表（Blog Manager `/config` 页） → 最高
2. Vercel 环境变量（`extendConfig`）
3. `blog.config.js` 默认值 → 最低

## DNS

- Cloudflare 橙色云朵代理，SSL/TLS **Full** 模式
- `www` → 301 到 `https://25565.fun`

## 修改过的文件

- `blog.config.js` — 默认主题 claude、站点地址、ISR 300s、深色 auto、REVALIDATION_TOKEN
- `next.config.js` — `images.unoptimized: isExport()` 支持纯静态导出
- `pages/index.js` — `claude` 主题首页透传全部已发布文章轻量摘要，修复分类筛选缺失旧文章的问题
- `pages/_app.js` — 全局引入 `katex/dist/katex.min.css` 避免公式闪烁
- `styles/globals.css` — `html { overflow-x: clip }` 防止影响 `sticky` 与滚动
- `conf/font.config.js` — Google Fonts → loli.net、去掉衬线与 `font-light`
- `themes/claude/style.js` — 苹果圆方字体栈、GitHub Tab/Pinned/左栏样式、公式字号 `1.08em`、图片圆角
- `themes/claude/components/ProfileHome.js` — GitHub Tab（Overview / Articles / Activity）与 Pinned 卡片
- `themes/claude/components/NavBar.js` — 头像状态徽章 `☕`、笔记与分类统计行、侧边栏与移动端全文搜索按钮
- `themes/claude/components/QuickSearchModal.js` — 全局 `Ctrl+K` / `/` 快捷搜索弹窗（键盘上下选择、回车直达、正文片段高亮）
- `themes/claude/components/SearchShortcutButton.js` — 主页 Tab 栏、文章顶栏与左侧栏通用 `Ctrl K` / `⌘ K` 键帽搜索按钮
- `themes/claude/components/ReadingProgressBar.js` — 文章页顶部阅读进度条
- `themes/claude/components/MobileTocDrawer.js` — 移动端悬浮目录抽屉
- `themes/claude/components/ArticleFooterActions.js` — 文章顶部与底部一键复制全文（自动清理代码块工具栏/数学公式冗余节点，保留段落换行并反馈复制字数）、复制本文链接与返回顶部
- `themes/claude/components/Catalog.js` — 基于 `window` 滚动与 `scrollIntoView` 的目录跳转，支持 `onItemClick` 关闭移动抽屉
- `themes/claude/components/JumpToTopButton.js` — 兼容 `window` 与容器滚动的悬浮回顶按钮
- `themes/claude/components/ArticleInfo.js` — 标题响应式字号 + Date 序列化修复 + 字数与预计阅读时长展示
- `conf/analytics.config.js` — 关闭 `ANALYTICS_BUSUANZI_ENABLE`，统一使用 Cloudflare Web Analytics
- `themes/claude/components/menu.js` — 移除硬编码菜单
- `themes/claude/index.js` — 整页原生滚动 + `sticky` 侧栏 + 隐藏左栏滚动条
- `components/NotionPage.js` — 拦截文章内 `about:blank#...` 锚点并按标题匹配跳转；正文图片启用 `medium-zoom` 灯箱放大；`Equation` 改为同步静态导入
- `components/KatexReact.js` — `KaTeX.renderToString` 由 `useEffect` 改为 `useMemo` 同步渲染并加缓存，支持 SSG 预渲染
- `themes/theme.js` — `claude` 主题走同步静态直出，修复静态导出时 `LayoutSlug` 正文为空的问题
- `pages/search/index.js` — 构建期生成 `public/search-index.json` 全文索引并支持正文搜索
- `scripts/sync-r2-images.mjs` + `lib/db/notion/r2-image-map.json` + `lib/db/notion/mapImage.js` — Notion 临时图片自动转存 Cloudflare R2（`img.25565.fun`）并永久映射
- `package.json` — 新增 `sync-images` 脚本并串联进 `export` 构建流程
- `lib/db/SiteDataApi.js` — 过滤 `Article Template`
- `conf/code.config.js` — GitHub 风格代码高亮
- `lib/db/notion/getPageContentText.js` — block.content 非数组崩溃修复
- `lib/db/notion/getPageTableOfContents.js` — 同上

## ⚠️ Date 序列化陷阱

Next.js `getStaticProps` 将 props JSON 序列化后 Date 变字符串，客户端 `.getTime()` 会抛 TypeError。修复：`new Date(post.lastEditedDate).getTime()`

## 缓存刷新（仅动态部署时有效；Pages 静态托管请重新导出部署）

```bash
yarn export
npx wrangler pages deploy out --project-name=notion-blog --branch=main
```
