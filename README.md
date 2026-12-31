# supuzz-web

SUPUZZ 品牌官网静态站点：积木与 STEM 玩具推广页、博客文章、关于我们等，采用多入口 HTML（Parcel 打包）、公用头部/底部组件与静态资源。

## 技术栈

- [Parcel](https://parceljs.org/) 2.x 开发与生产构建
- HTML + CSS，配合 `posthtml-include` 引入 `components/` 下的片段
- `static/` 目录通过 `parcel-reporter-static-files-copy` 复制到产物目录

## 环境要求

- 建议使用当前 **Node.js LTS**（与 Parcel 2 兼容）

## 安装依赖

在项目根目录执行：

```bash
npm install
```

## 本地开发（启动）

启动 Parcel 开发服务器（会监听根目录下各 `*.html` 入口）：

```bash
npm start
```

终端会输出本地访问地址（一般为 `http://localhost:1234`）。修改源码后会热更新。

## 生产打包

构建静态文件到 `dist/`（资源使用相对路径 `./`，便于任意目录部署）：

```bash
npm run build
```

完成后可将 **`dist/`** 整目录上传到静态托管（如 Nginx、OSS、CDN 等）。构建产物包含 HTML、打包后的 JS/CSS 以及从 `static/` 复制的静态文件。

## 项目结构（简要）

| 路径 | 说明 |
|------|------|
| `*.html` | 页面入口（首页 `index.html`、文章页、博客等） |
| `components/` | 可复用 HTML 片段（header、footer） |
| `static/` | 无需打包处理的静态资源，构建时复制到 `dist/` |
| `style.css`、图片等 | 与入口 HTML 引用关系由 Parcel 解析 |

## 新页面的多语言构建

新页面采用“一份 Builder 代码 + 共享资料 + 各语言文案”，由 `npm run pages:build` 生成语言目录中的 HTML。此步骤已接入 `npm start` 和 `npm run build`；生产构建之后仍由 `seo:prepare` 汇总 sitemap。旧页面按需求逐步迁移。

生成的语言 HTML 不纳入版本库（见 `.gitignore`）。仓库只保存 `builders/`、`resource/pages/`、`static/` 等源码；语言目录用 `.gitkeep` 保留，`npm run build` 和 `npm start` 会先运行 prebuild 生成页面，再交给 Parcel 打包。不要直接编辑 `en/*.html` 等生成结果；需要让工作区只保留源码时运行 `npm run clean:generated`。

每个新页面在 `resource/pages/<id>/` 下保存：

- `page.json`：网址文件名、Builder 文件名、发布语言、共享图片/日期/产品资料。
- `en.json`、`de.json` 等：指定语言的文案，字段名称保持一致。

例如 `resource/pages/ocean-play/page.json`（示例不是待发布页面）：

```json
{
  "file": "article-ocean-play.html",
  "builder": "OceanPlayBuilder.js",
  "type": "article",
  "locales": ["en", "es", "ja", "zh-Hant", "de", "pt", "fr"],
  "shared": {
    "image": "/product-images/supuzz-coral-reef-l3-main.webp",
    "imageWidth": 1200,
    "imageHeight": 1016,
    "datePublished": "2026-10-20T09:00:00+08:00"
  }
}
```

`type` 可以是 `page` 或 `article`；普通页面不要求文章日期、封面和博客面包屑。`styles` 和 `scripts` 可选，分别指定共用样式地址和模块脚本地址；沿用当前静态资源发布规则，例如 `static/js/contact.js` 对应公开地址 `/js/contact.js`，不要在页面里写 `/static/` 源目录路径。图片、日期、产品标识等事实资料放在 `shared`，不要复制到每份译文。

每份译文必须包含 `title`、`description`；设置封面时还须有 `imageAlt`，文章还须有 `homeLabel`、`blogLabel`。其他文案由共享模板决定，例如：

```json
{
  "title": "Ocean play ideas",
  "description": "Ideas for building an ocean world together.",
  "imageAlt": "SUPUZZ coral reef building set",
  "homeLabel": "Home",
  "blogLabel": "Blog",
  "intro": "Choose one small scene to build together."
}
```

对应 `builders/OceanPlayBuilder.js` 只写一次页面内容，使用项目已有布局和样式：

```js
const path = require('node:path');

class OceanPlayBuilder {
  constructor({ rootDir = path.resolve(__dirname, '..') } = {}) {
    this.rootDir = rootDir;
  }

  build() {
    return require('../scripts/build-pages').run(this.rootDir, ['ocean-play']);
  }

  render({ text }) {
    return `
<main class="container">
  <article class="article-container">
    <div class="article-header"><h1>${text('title')}</h1></div>
    <div class="content"><p>${text('intro')}</p></div>
  </article>
</main>`;
  }
}

module.exports = OceanPlayBuilder;
if (require.main === module) new OceanPlayBuilder().build();
```

`render(context)` 接收 `definition`、`locale`、`shared`、`content`、`text`、`escape`、`url`、`alternates`、`jsonLd`。使用 `text('字段名')` 或 `text('嵌套.字段名')` 读取并转义必需文案，缺失会报错；模板内数组等复杂内容须自行验证完整性，并用 `escape` 输出文本。不要依靠英文原文替换，也不要静默回退英文。

实际示例已迁移 `contact.html`：`builders/ContactBuilder.js` 中的 `render()` 是七种语言共用的布局，`build()` 负责生成 Contact 页面。`resource/pages/contact/page.json` 保存共用邮箱和配置，同目录七份语言 JSON 保存标题、正文、表单标签和提交提示，`static/js/contact.js` 共用表单提交逻辑。生成结果仍是原有的 `en/contact.html` 等七个地址。

修改 Contact 源文件后运行 `npm run contact:build`（或 `node builders/ContactBuilder.js`），即可仅生成七种语言的 Contact 页面；也可通过 `new ContactBuilder().build()` 调用。`npm run pages:build` 则生成所有已配置页面。

“关于我们”采用同样方式：`builders/AboutBuilder.js` 维护共用布局，包含首屏标语、品牌故事、信念、使命、六大产品线、开放式与数字玩法、社区、品牌价值观、大客户询盘、FAQ 和结尾行动区；`resource/pages/about/page.json` 保存品牌标语、响应式首屏图片、产品/Puzzle/社区/博客/联系/教育采购入口等共享资料，同目录七份语言 JSON 保存各段文案。品牌理念以用户提供的“PLAY WITH ALL KIDS.”及其正文为准，英文标语统一保留，各语言分别维护译文。页面自动输出 AboutPage、Organization、BreadcrumbList 与 FAQPage 结构化数据，并保留 canonical、hreflang、图片 `srcset` 和描述性内链。运行 `npm run about:build`（或 `node builders/AboutBuilder.js`）生成七种语言的 `about.html`；`npm start` 和生产构建也会自动生成。`static/css/about.css` 共用页面样式，`static/js/about.js` 共用浏览统计逻辑。

### Puzzle Online 游戏页

Games 菜单下的 `Puzzle Online` 指向各语言的 `puzzle.html`。页面由 `builders/PuzzleBuilder.js` 生成，`resource/pages/puzzle/` 保存七种语言的文案、产品链接和游戏集合说明；运行 `npm run puzzle:build` 仅重新生成这七个页面。游戏本身在 `static/js/puzzle-game.js`，样式在 `static/css/puzzle.css`，沿用品牌浅色、黄色主按钮和 Outfit 字体。

拼图图片集合由后台 `https://api.supuzz.cn/admin/puzzle` 管理（见 `server/API.md`，仓库 `feedback-server`）：管理员可创建集合、上传图片或填写站内路径/图片地址、调整顺序和 alt 文本。前台通过 `GET /api/puzzle/collections` 读取启用内容；接口不可用或集合为空时，页面自动回退到内置的四组产品图，保证游戏始终可玩。页面包含 How to play、产品主题集合、FAQ 以及 `VideoGame`、`FAQPage`、`BreadcrumbList` 结构化数据，标题与正文覆盖 snow garden stacking toy、sea creatures toys for kids、winter garden stacking set toy、coral reef toys 等关键词；sitemap 由 `seo:prepare` 自动加入七种语言地址。

普通页面可设置 `schemaType: "ContactPage"` 或 `"AboutPage"`（默认 `WebPage`），译文可通过 `documentTitle` 保留完整的搜索标题。Builder 可提供 `structuredData(context)` 方法，返回附加结构化数据对象数组；例如联系页面的 Organization 和联系邮箱。页面运行时需要的提示也须从译文生成，嵌入 JSON 时将 `<` 转为 `\\u003c`，由共用 JS 读取，避免七份重复交互代码。

教育与大量采购入口位于公共页脚，链接到各语言的 `procurement.html`。`builders/ProcurementBuilder.js` 和 `resource/pages/procurement/` 共用一份布局，覆盖美国学前班、Pre-K、托育机构、节日及团体赠礼场景；运行 `npm run procurement:build` 可重新生成。教育采购享 10% 折扣，优惠配置统一保存于 `resource/education-offer.json`，由采购页和联系表单共用。教育询价通过 `?topic=education` 预选独立主题，礼品询价通过 `?topic=gifts`；不另设重复表单。沿用现有反馈接口，在正文首行加入 `【教育采购｜10%折扣｜EDUCATION_10】` 或 `【节日礼品采购｜GIFT_PROCUREMENT】`，后台直接查看反馈文本即可区分，无须调整接口。标识按提交时的当前主题生成，切换到普通咨询不会保留教育优惠。节日礼品和普通大单不自动附加教育折扣。采购单、报价及供应商文件需求须由团队确认，不在页面中承诺账期、免税资格、送达时效或教育认证。

`templates/pages/document.cjs` 自动提供公共头尾组件、页面语言、canonical、双向 hreflang、社交分享标记和页面/文章结构化数据。内容模板不要重复输出文档头、公共头尾或 include；可通过 JS 模块复用内部渲染函数。复用已有页面模式和样式，文章标题区必须是 `div.article-header`。

生成的 HTML 不纳入版本库并带来源注释，只修改源文件；Builder 和译文修改后重新运行构建命令，本地预览不会自动监听这些源文件并重新生成。生成器也兼容已有 `template` 配置指向 `templates/pages/*.cjs` 的函数模板；新页面优先使用 Builder 类。博客列表页由 `builders/BlogBuilder.js` 生成：所有已迁移文章的标题、摘要、封面、图片说明和发布日期直接读取 `resource/pages/*` 的语言 JSON；`resource/blog-legacy.json` 只保留给尚未迁移的旧博客页；页面标题、导语和分类筛选标签在 `resource/pages/blog/`。删去一个页面或语言时，应同步清理本地遗留的生成文件；CI 从干净检出构建，不受影响。

只生成 `locales` 指定的语言；新多语言页面通常列出全部七种语言，单语言需求只列对应语言。指定译文缺失时会在写入前失败，不发布伪装成其他语言的英文页。英文文案更新时同步检查译文；AI 翻译应先确认并保存，构建不调用在线翻译。

验证：运行 `npm run pages:test`、`npm run pages:build`，针对实际新增页面执行 Parcel 构建，检查公共组件展开，再运行 `git diff --check`。生成器会拒绝覆盖不带当前来源注释的旧页面；迁移旧页面应先核对并保存旧内容，再明确替换为生成输出。

全部 22 篇博客文章已迁入新框架，其中最后 8 篇保留原版式：`how-supuzz-designs-building-toys`、`thanksgiving-toys-to-kenya`、`halloween-toy-gifts-for-kids`、`dinosaur-building-blocks-ocean-inspired`、`coral-reef-building-toy-play-ideas`、`toddler-chairs-for-table`、`ocean-world-l2`、`waffle-blocks-early-education`。每篇文章只维护一个 `builders/<Article>Builder.js`，`resource/pages/<id>/page.json` 保存共享图片、日期和页面定义；同目录七份语言 JSON 保存各语言标题、描述和原有正文 HTML。标准文章复用 `builders/ArticleBuilder.js` 的布局（`kids-chair-gift` 已迁移为标准文章）；品牌故事、万圣节、恐龙、两栏玩法指南等使用各自的专用 Builder 和原 CSS，避免改变既有版式。

### 博客文章框架

博客文章、博客列表、首页最新文章的完整文件结构、SEO 分工、图片规则和新增/修改步骤，见 [docs/blog-framework.md](docs/blog-framework.md)。

- 每篇文章一个 `resource/pages/<id>/` + 一个 Builder；标准文章继承 `ArticleBuilder`，8 篇旧文用专用 Builder 逐字保留原版式。
- `page.json` 的 `file`/`locales` 决定输出路径；Builder 的 `build()` 只指定页面 ID。
- 博客列表和首页最新文章只读 `resource/pages`，不依赖已生成的文章 HTML。
- 生成文章 HTML 不纳入 git；`npm run build` / `npm start` 先在 prebuild 生成，再交给 Parcel。
- 新文章必须加入 `resource/pages/blog/page.json` 的 `posts`，否则不会出现在博客列表和首页最新文章。


运行 `npm run pages:build` 会生成所有已配置页面并同步七种语言的博客卡片；`npm start` 和生产构建都会先执行。也可直接运行对应 Builder，仅生成该篇的七种语言页面（例如 `npm run building-blocks-premium:build`）；需要同步博客时再运行 `npm run pages:build`。缺少译文会使构建失败，不使用英文兜底。生成 HTML 不再入库，后续只改 Builder、共享资料与语言 JSON，构建时重新生成。`builders/BlogBuilder.js` 和 `scripts/build-home-journal.js` 只读 `resource/pages`，因此 `pages:build` 可以在文章 HTML 尚不存在时运行；prebuild 仍然负责生成 `index.html`、sitemap 等后续产物。`article-creativity.html` 的七种语言现在全部由 `FlowerGardenBuilder` 生成；仓库不再保留任何语言目录下的静态 HTML。

冰雪世界文章保留圣诞送礼主题，感恩节文章保留品牌故事。`christmas:build` 现在直接调用 `IcyWorldBuilder`，不再维护另一套文章布局；仍负责保留 42 个节日旧网址跳转和英文首页资料。现有网址和原始发布日期保留。


## 产品报价与 Google 富媒体结果

7 种语言、12 个型号的全部产品详情页共用 `resource/product-offers.json`，同步生成可见价格、库存说明和 JSON-LD `Product.offers`。报价来自对应 ASIN 的 Amazon.com 商品页；更新时须核对当前实际售价（不使用划线价、单位价、其他型号价格或信用卡优惠价）、币种和库存，并更新 `checkedAt`。页面不声明未经核实的评分、评论或价格有效期。

购买链接均指向 Amazon.com，因此所有语言均明确显示美国站的 USD 报价，不换算为未经核实的本地货币，也不承诺目的地配送。报价说明翻译保存在 `resource/product-offer-locales.json`。每个可索引型号都必须有已核实的报价，缺少报价时生成器会报错。普通介绍文章保留文章标记，不额外声明缺少报价或评论的 `Product`。

更新报价后运行 `npm run products:build` 和 `npm run products:check`，再构建发布。检查会扫描全站 HTML 中的产品标记，防止缺少 `offers`、`review` 和 `aggregateRating` 的问题再次出现。发布后可在 Google 富媒体搜索结果测试中检查 URL，再在 Search Console 中点击“验证修复”；报告需等待 Google 重新抓取后更新。

## Amazon 引流链接

所有可点击的 Amazon 购买链接和商店链接统一维护在 `static/data/product-links.json`。`products.<key>.url` 与 `storefrontUrl` 保存最终引流地址，必须带 `maas=...&ref_=aa_maas&tag=maas` 参数；需要换链接时只改这个文件，然后重新构建，不要在各页面里分散修改。

`npm start` 和 `npm run build` 会自动执行 `npm run amazon:track`，把生成页面中的 Amazon 产品/商店链接统一替换为该文件中的地址。商品详情页的“ratings on Amazon”评分链接和评论原文链接保持裸链接，它们不是购买引流链接。如果页面中出现尚未收录到该文件的 Amazon `/dp/` 引流链接，构建会报错并列出需要补充的 ASIN。

## 发布后的搜索引擎收录

新文章上线后**不需要**在 Google Search Console 里逐篇添加网址。一次性把 `https://supuzz.com/sitemap.xml` 提交到 GSC（域名资源提交一次即可），之后每次 push 自动完成：

- `seo:prepare` 重写 sitemap 时，`<lastmod>` 直接取页面 JSON-LD 里的 `dateModified`；没有结构化日期的页面不写 lastmod，避免给 Google 不准确的更新时间。
- 新文章自动进入对应语言的 `blog.html` 列表，站内链接是 Google 发现新页面的主要路径。
- 部署完成后 `indexnow` job 把本次 push 新增/修改的页面提交给 IndexNow（Bing、Yandex、Naver、Seznam）。Google 不参与 IndexNow。

需要人工介入的只剩两种情况：

- **想立刻被抓取**：GSC 的网址检查 →「请求编入索引」只能人工点，且有每日配额。这是加速手段，不是发布必需步骤。
- **手动全量提交 IndexNow**：在 Actions 里手动运行 Deploy 工作流并勾选 `submit_all`；本地预览用 `npm run indexnow -- --dry-run`。

不要用 Google Indexing API 提交博客文章：该接口只接受 JobPosting 和 BroadcastEvent，其他类型会被忽略。IndexNow 的校验文件是 `static/<32位key>.txt`，文件名即 key，部署时复制到站点根目录；更换 key 时删除旧文件。

## 旧网址兼容

历史根目录网址（例如 `/index-es.html`、`/article-kids-chair-en.html`）的跳转页保存在 `static/`，由 `parcel-reporter-static-files-copy` 原样复制到发布目录根部。它们固定跳转到对应语言和文章的新地址，不根据语言 cookie 切换目标。

GitHub Pages 部署使用零秒 `meta refresh` 和指向新地址的 canonical；[Google 将零秒跳转识别为永久迁移](https://developers.google.com/search/docs/crawling-indexing/301-redirects#metarefresh)。保留可点击的新地址作为浏览器备用入口，不添加 `noindex`。Sitemap 只收录语言目录中的正式页面，不收录旧跳转网址。

根首页 `/`、`/index.html` 直接展示完整英文首页，不再显示跳转提示或根据浏览器语言跳走。`scripts/build-root-homepage.js` 从 `en/index.html` 生成根入口，开发和生产构建自动执行；更新英文首页后可运行 `npm run homepage:root` 单独同步。生成的根文件保留公共头尾 include；源文件用 `<base href="/en/">` 供本地预览复用英文目录资源，生产构建由 `scripts/fix-root-homepage-links.js` 在 `postbuild` 中把导航、商品、文章等内链改写成 `/en/...` 绝对路径并移除 base，避免爬虫按根路径解析相对链接导致 404。canonical 保留 `https://supuzz.com/en/index.html`，统一同内容入口的搜索信号。

首页由 `builders/HomeBuilder.js`、`templates/pages/home.cjs` 和 `resource/home/<locale>.json` 生成，英雄区文案在 `resource/homepage-locales.json`。`npm run home:base` 只写首页骨架；`npm run homepage:build` 会继续运行商品集合、评论、首页文章卡片和根入口脚本，生成完整首页。商品、评论和文章区仍由各自的数据脚本填充，避免在首页模板里复制这些内容。

`/contact.html` 和旧文章地址继续使用一致的固定英文跳转和 canonical，不添加 `noindex`。`lang.html?from=...` 是语言选择工具页，继续保留 `noindex, follow`；它不需要作为搜索结果收录。

运行 `npm run seo:check` 检查源文件，或在构建后运行 `npm run seo:check -- --dist` 检查发布产物。生产构建自动执行后者，检查所有旧网址的零秒跳转、canonical、目标可索引性和 sitemap，防止重新加入 `noindex` 或跳转到不存在的页面。Search Console 中旧网址转为“网页会自动重定向”属于正常结果，正式内容以语言目录中的规范网址为准。

新增兼容网址时，先确认目标页面在线返回 200、canonical 正确且在 sitemap 中，再在 `static/` 添加对应 HTML 文件。发布后重新访问旧网址检查跳转，并在 Google Search Console 的 404 问题中点击“验证修复”；旧网址此后被列为“网页会自动重定向”属于正常结果。

## 许可证

见仓库内 `package.json` 的 `license` 字段（当前为 `ISC`）。
