# 博客框架维护说明

本文档描述 `supuzz.com` 博客文章与博客列表的当前实现。后续 AI 或维护者改博客时，先读本文，再动代码。

## 一句话模型

> 一个博客页面 = `resource/pages/<id>/page.json` + 一个 Builder + 各语言 JSON；Builder 决定结构，`scripts/build-pages.js` 决定输出路径并套公共文档壳，`templates/pages/document.cjs` 负责 SEO，构建时生成语言 HTML。

生成的语言 HTML **不提交到 git**；仓库只保存 Builder、页面定义、语言文案和共享资源。

## 目录与职责

```text
resource/pages/
  <id>/
    page.json          # 文件名、Builder、语言、共享图片/日期/配置
    en.json            # 英语文案
    es.json
    ja.json
    zh-Hant.json
    de.json
    pt.json
    fr.json

builders/
  ArticleBuilder.js    # 标准文章布局（标题、封面、章节、FAQ、相关链接）
  <Article>Builder.js  # 每篇文章一个 Builder，通常继承 ArticleBuilder
  BlogBuilder.js       # 博客列表页（7 种语言）
  HomeBuilder.js       # 首页骨架（不是博客文章）

templates/pages/
  document.cjs         # 公共文档壳：head、SEO、头尾、结构化数据
  home.cjs             # 首页模板

scripts/
  build-pages.js       # 读取 page.json，调 Builder，写 /<locale>/<file>.html
  prepare-seo.js       # 规范化页面并生成 static/sitemap.xml
  build-home-journal.js# 首页“最新文章”和精选卡片
  check-blog-cards.js  # 构建后校验博客卡片
```

## 页面定义 `page.json`

标准文章示例：

```json
{
  "file": "article-example.html",
  "builder": "ExampleBuilder.js",
  "type": "article",
  "locales": ["en", "es", "ja", "zh-Hant", "de", "pt", "fr"],
  "styles": ["/css/article-guide.css"],
  "scripts": ["/js/article-pageview.js"],
  "shared": {
    "datePublished": "2026-12-10T10:00:00+08:00",
    "dateModified": "2026-12-10T10:00:00+08:00",
    "image": "/product-images/example-cover.webp",
    "imageWidth": 1600,
    "imageHeight": 900,
    "preloadImage": { "href": "/product-images/example-cover.webp" }
  }
}
```

规则：

- `file` 只能是 `[a-z0-9-]+.html`，决定每个语言目录下的文件名。
- `locales` 决定生成哪些语言；只生成有完整译文的语言。
- `type` 为 `article` 时，`shared.datePublished` 和 `shared.image` 必填；`imageWidth` / `imageHeight` 必须是正整数。
- `shared` 放共享事实：日期、封面、尺寸、预加载；不要把日期、图片复制到每份译文。
- 输出路径由 `build-pages.js` 计算：`<locale>/<file>`。例如 `about.html` + 7 语言 → `en/about.html` … `fr/about.html`。
- 一个页面定义目前只支持一个 `file`。如果需要多个路径，要么拆成多个页面定义，要么在自定义 Builder 里显式循环写文件（HomeBuilder 就是这种例外）。

## Builder 形态

### 1. 标准文章：继承 `ArticleBuilder`

大多数文章只需要一个很薄的子类：

```js
const ArticleBuilder = require('./ArticleBuilder');

class ExampleBuilder extends ArticleBuilder {
  constructor(options = {}) {
    super({ ...options, pageId: 'example' });
  }
}

module.exports = ExampleBuilder;
if (require.main === module) new ExampleBuilder().build();
```

`ArticleBuilder.render()` 已经负责：

- 面包屑
- `<div class="article-header">`、标签、H1、日期
- 16:9 封面
- 导语、Quick answers、章节、列表、表格、图片
- FAQ
- 相关链接
- Newsletter CTA

文章结构、章节顺序、是否有列表/表格/图片，由 `page.json` 的 `shared.sections` 配置；文字由各语言 JSON 提供。

需要额外结构化数据时，在子类里实现 `structuredData({ content })`，例如 `PuzzlePhotoStoryBuilder` 的 FAQPage / HowTo。

### 2. 专用 Builder：保留旧版式

8 篇旧文章使用各自专用 Builder，正文 HTML 逐字保存在各语言 JSON 的 `body` 字段：

- `HowSupuzzDesignsBuilder`
- `ThanksgivingKenyaBuilder`
- `HalloweenGuideBuilder`
- `DinosaurStoryBuilder`
- `CoralReefPlayBuilder`
- `ToddlerChairsBuilder`
- `OceanWorldL2Builder`
- `WaffleEarlyEducationBuilder`

`KidsChairGiftBuilder` 已从 `body` 迁移到标准 `ArticleBuilder`（保留 FAQPage 结构化数据）；2026-12-31 迁移时同时补齐了日语全文和繁体中文的英文残留描述。

这类 Builder 的 `render()` 通常是：

```js
render({ content, escape }) {
  const mainClass = content.mainClass ? ` class="${escape(content.mainClass)}"` : '';
  return `<main${mainClass}>${content.body}</main>`;
}
```

正文里的 CSS 放在 `static/css/<id>.css`，通过 `page.json` 的 `styles` 引入。

**新文章不要使用 `body` 方式。** `body` 只用于历史文章“不改原版式、逐字迁移”的场景。

## 语言 JSON

### 标准文章字段

至少包含：

- `title`：H1，也是博客卡片标题
- `description`：meta description，也是博客卡片摘要
- `imageAlt`：封面 alt
- `homeLabel`、`blogLabel`：面包屑和结构化数据
- `shortTitle`、`categoryLabel`、`author`、`publishedLabel`、`backLabel`
- `hero.caption`
- `intro`
- `sections.*`
- `faq.*`
- `related.links.*`

`build-pages.js` 会校验 `title`、`description`、`imageAlt`、`homeLabel`、`blogLabel`；模板里通过 `text('字段')` 读取的字段缺失也会直接报错。

### 专用 Builder 字段

- `documentTitle`、`title`、`description`、`imageAlt`
- `homeLabel`、`blogLabel`、`author`
- `mainClass`
- `body`（历史文章正文）
- `faq`（可选，数组：`{ question, answer }`）

## 博客列表

博客列表页也走 Builder：

- 定义：`resource/pages/blog/page.json`
  - `file`: `blog.html`
  - `locales`: 7 种语言
  - `shared.posts`: `[{ "href": "article-xxx.html", "category": "stem-learning" }]`
  - `shared.filters`: 分类列表
- Builder：`builders/BlogBuilder.js`
- 文案：`resource/pages/blog/<locale>.json` 里的 `title`、`intro`、`filters.*`

`BlogBuilder` 对每篇文章读取：

- `resource/pages/<id>/page.json` 的 `shared.image`、`imageWidth`、`imageHeight`、`datePublished`
- `resource/pages/<id>/<locale>.json` 的 `title`、`description`、`imageAlt`

它**不依赖已生成的文章 HTML**。`resource/blog-legacy.json` 只给尚未迁移的旧文章兜底；当前 22 篇博客文章都已迁入 Builder。

新增文章时，必须把 `href` 加进 `shared.posts`，否则不会出现在博客列表、首页最新文章或 sitemap 的站内发现路径里。

## 首页最新文章

`scripts/build-home-journal.js` 生成：

- 2 篇固定精选：`resource/home-posts-en.json` 的 `featuredFiles`
- 6 篇最新文章：从 `resource/pages/blog/page.json` 的 `posts` 取，按 `datePublished` 倒序

它同样只读 `resource/pages`，不依赖生成的 HTML。修改文章标题、摘要或日期后，重新构建即可同步首页卡片和“Latest articles”。

## SEO 分工

### `templates/pages/document.cjs`

统一输出：

- `<title>`、meta description、robots
- canonical
- 各已发布语言的 hreflang + x-default
- OG / Twitter
- 头尾 include
- CSS / JS
- BlogPosting / WebPage 结构化数据
- 面包屑 BreadcrumbList

### Builder

Builder 只补充页面特有的结构化数据：

- FAQPage
- HowTo
- ItemList
- 其他页面级 schema

### `scripts/prepare-seo.js`

构建时：

- 规范化旧页面缺失的 canonical / hreflang
- 生成 `static/sitemap.xml`
- 保证多语言互链

### 其他检查

- `scripts/check-blog-cards.js`：构建后校验博客卡片与发布日期
- `scripts/check-seo-redirects.js`：校验旧网址跳转、canonical、sitemap
- `scripts/indexnow.js`：按 Builder / `resource/pages` 变更映射需要提交的网址

## 图片规则

- 文章封面在页面上统一按 **16:9** 展示（CSS `aspect-ratio: 16/9; object-fit: cover`）。
- `shared.image`、`imageWidth`、`imageHeight` 必须和实际文件一致。
- 博客卡片也使用 16:9 容器；`BlogBuilder` 用 `shared.image` 和语言 JSON 的 `imageAlt`。
- 不要在生成 HTML 里单独写封面比例或内联样式。

## 构建与产物

```bash
npm run pages:build       # 生成所有 Builder 页面（文章、博客列表、About、Contact 等）
npm run homepage:build    # 首页骨架、产品页、评论、首页文章区、根 index
npm run seo:prepare       # 规范化和 sitemap
npm run build             # prebuild + Parcel + postbuild 检查
npm run start             # 开发服务器（prestart 先生成页面）
npm run clean:generated   # 删除本地生成的 HTML，只保留源码和 tracked 例外
```

完整构建顺序由 `package.json` 的 `prebuild` 决定：

```text
homepage:build
  → pages:build
  → christmas:build
  → halloween:covers
  → seo:prepare
  → Parcel
```

生成产物规则：

- 各语言 HTML、根 `index.html` 已被 `.gitignore` 忽略，不提交；`en/`、`es/`、`ja/`、`zh-Hant/`、`de/`、`pt/`、`fr/` 用 `.gitkeep` 保留目录。
- 干净检出中没有这些 HTML，只有 `.gitkeep`；`npm run build` / `npm start` 先生成再打包。
- 本地构建后文件会出现在工作区，但处于 ignored 状态；不要手动编辑。只想看源码时运行 `npm run clean:generated`，它会删除所有生成 HTML。
- 例外：`static/sitemap.xml` 和 `static/data/product-galleries-*.json` 仍是生成后提交的文件；`article-creativity.html` 的七种语言由 `FlowerGardenBuilder` 生成。

## 新增一篇博客文章

1. 建 `resource/pages/<id>/page.json`，写 `file`、`builder`、`type: "article"`、`locales`、`shared`。
2. 建 7 份语言 JSON（或需求指定的语言），写 `title`、`description`、`imageAlt`、`homeLabel`、`blogLabel`、`intro`、章节、FAQ、相关链接。
3. 建 `builders/<Name>Builder.js`，标准文章继承 `ArticleBuilder`。
4. 需要特殊结构时，才写独立 `render()` 和专用 CSS；不要复制整页 HTML 到每种语言。
5. 把文章加进 `resource/pages/blog/page.json` 的 `shared.posts`。
6. 需要上首页固定精选时，改 `resource/home-posts-en.json`。
7. 运行：
   ```bash
   npm run pages:build
   npm run seo:prepare
   npm run pages:test
   npm run build
   git diff --check
   ```
8. 确认生成 HTML 没有 `<include>` 残留、博客卡片有封面、sitemap 有新网址。
9. 不要提交生成 HTML。

## 修改已有文章

### 标准文章

- 改布局/结构：改 `builders/<Article>Builder.js`
- 改章节配置：改 `resource/pages/<id>/page.json` 的 `shared.sections`
- 改文案：改各语言 JSON
- 改封面/日期：改 `shared`，不要改生成 HTML
- 改样式：改 `static/css/*.css`

### 专用 Builder 的文章

- 改正文：改对应语言 JSON 的 `body`
- 改版式：改对应 Builder + `static/css/<id>.css`
- 改 metadata：改 `documentTitle`、`title`、`description`、`imageAlt`
- 改 FAQ schema：改 `faq` 数组

### 日期和博客卡片

- `datePublished` 决定博客卡片和首页最新文章的日期。
- 修改 `title` / `description` 后，博客卡片和首页摘要会在构建时自动更新。
- 不需要单独维护卡片 JSON。

## 常见错误

- 直接改 `en/article-*.html`：下次构建会被覆盖；生成 HTML 不提交。
- 只改 Builder 不改语言 JSON：`text()` 缺字段会构建失败。
- 只加文章页面，不加 `blog/page.json` 的 `posts`：不会出现在博客列表和首页最新文章。
- 用英文补缺失译文：构建会缺字段失败；不允许静默回退英文。
- 在 `body` 里放 `<header>`、`<footer>` 或 `<include>`：`build-pages.js` 会拒绝。
- 封面尺寸和 `shared.imageWidth/Height` 不一致：影响布局和结构化数据。
- 忘记 `npm run seo:prepare`：sitemap 不包含新网址。
- 改完不跑 `npm run build`：Parcel include 展开、postbuild 卡片检查都未验证。

## AI 操作清单

改博客前按顺序检查：

1. 这篇是标准文章还是专用 Builder 文章？
2. 需要改 Builder、`page.json`、语言 JSON，还是 CSS？
3. 7 种语言是否都补齐？
4. 新文章是否加入 `blog/page.json` 的 `posts`？
5. 封面是否 16:9、尺寸字段是否一致？
6. 是否误改了生成 HTML？
7. 是否运行 `pages:build`、`seo:prepare`、`pages:test`、`build`？
8. `git status` 是否只包含源码/Builder/资源，不包含生成 HTML？
