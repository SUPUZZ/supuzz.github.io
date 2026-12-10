// 把本次 push 新增/修改的页面地址提交给 IndexNow（Bing、Yandex、Naver、Seznam 等）。
//
// 注意：Google 不参与 IndexNow，也没有"提交 URL 请求收录"的公开写接口。
// Google 侧靠 sitemap 的 <lastmod> + 站内链接自行抓取，见 README「发布后的收录」。
//
// 用法：
//   BEFORE_SHA=<sha> AFTER_SHA=<sha> node scripts/indexnow.js   # 提交两个提交之间变动的页面
//   INDEXNOW_ALL=1 node scripts/indexnow.js                    # 提交 sitemap 里的全部地址（首次引导用）
//   node scripts/indexnow.js --dry-run                         # 只打印，不发请求
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const host = 'supuzz.com';
const endpoint = 'https://api.indexnow.org/indexnow';
const locales = new Set(['en', 'es', 'ja', 'zh-Hant', 'de', 'pt', 'fr']);
const dryRun = process.argv.includes('--dry-run');

function readKey() {
  const files = fs.readdirSync(path.join(root, 'static')).filter(file => /^[0-9a-f]{32}\.txt$/.test(file));
  if (files.length !== 1) {
    throw new Error(`Expected exactly one IndexNow key file in static/, found: ${files.join(', ') || 'none'}`);
  }
  const key = files[0].replace(/\.txt$/, '');
  if (fs.readFileSync(path.join(root, 'static', files[0]), 'utf8').trim() !== key) {
    throw new Error(`IndexNow key file ${files[0]} does not contain its own name`);
  }
  return key;
}

function configuredPages() {
  const source = path.join(root, 'resource', 'pages');
  return fs.readdirSync(source, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => {
      const file = path.join(source, entry.name, 'page.json');
      if (!fs.existsSync(file)) return null;
      return { id: entry.name, definition: JSON.parse(fs.readFileSync(file, 'utf8')) };
    })
    .filter(Boolean);
}

function addPageUrls(urls, definition) {
  for (const directory of definition.locales || []) {
    if (locales.has(directory)) urls.add(`https://${host}/${directory}/${definition.file}`);
  }
}

function addLocaleUrls(urls, file) {
  for (const directory of locales) urls.add(`https://${host}/${directory}/${file}`);
}

function productUrls() {
  const catalog = JSON.parse(fs.readFileSync(path.join(root, 'resource', 'products-en.json'), 'utf8'));
  const urls = new Set();
  for (const product of catalog) {
    if (!product.slug) continue;
    for (const directory of locales) urls.add(`https://${host}/${directory}/product-${product.slug}.html`);
  }
  return urls;
}

function changedUrls(before, after) {
  const output = execFileSync('git', ['diff', '--name-only', before, after], { cwd: root, encoding: 'utf8' });
  const files = output.split('\n').filter(Boolean);
  const pages = configuredPages();
  const urls = new Set();
  const homepageSources = new Set([
    'builders/HomeBuilder.js', 'scripts/build-home-journal.js', 'scripts/build-root-homepage.js',
    'resource/home-posts-en.json', 'resource/homepage-locales.json', 'templates/pages/home.cjs'
  ]);
  for (const file of files) {
    if (file === 'resource/pages/blog/page.json') {
      addLocaleUrls(urls, 'blog.html');
      continue;
    }
    const pageMatch = file.match(/^resource\/pages\/([^/]+)\//);
    if (pageMatch) {
      const page = pages.find(item => item.id === pageMatch[1]);
      if (page) addPageUrls(urls, page.definition);
      continue;
    }
    if (file === 'builders/BlogBuilder.js') {
      addLocaleUrls(urls, 'blog.html');
      continue;
    }
    if (homepageSources.has(file)) {
      addLocaleUrls(urls, 'index.html');
      continue;
    }
    if (file === 'builders/ArticleBuilder.js' || file === 'builders/newsletter-cta.js') {
      for (const page of pages) if (page.definition.type === 'article') addPageUrls(urls, page.definition);
      continue;
    }
    if (file.startsWith('builders/')) {
      const builder = file.slice('builders/'.length);
      for (const page of pages) if (page.definition.builder === builder) addPageUrls(urls, page.definition);
      continue;
    }
    if (file.startsWith('resource/product') || file === 'scripts/build-products.js') {
      for (const url of productUrls()) urls.add(url);
      continue;
    }
    if (/^[a-z-]+\/[a-z0-9-]+\.html$/i.test(file) && locales.has(file.split('/')[0]) && fs.existsSync(path.join(root, file))) {
      urls.add(`https://${host}/${file}`);
    }
  }
  return [...urls];
}

function sitemapUrls() {
  const sitemap = fs.readFileSync(path.join(root, 'static', 'sitemap.xml'), 'utf8');
  return [...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map(match => match[1].trim());
}

async function isLive(url) {
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const response = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(8000) });
      if (response.status === 200) return true;
    } catch { /* retry */ }
    await new Promise(resolve => setTimeout(resolve, 3000));
  }
  return false;
}

async function main() {
  const key = readKey();
  let urls;
  if (process.env.INDEXNOW_ALL === '1') {
    urls = sitemapUrls();
  } else {
    const before = process.env.BEFORE_SHA || '';
    const after = process.env.AFTER_SHA || 'HEAD';
    if (!before || /^0+$/.test(before)) {
      console.log('No usable BEFORE_SHA (new branch or manual run); nothing to submit. Use INDEXNOW_ALL=1 for a full submission.');
      return;
    }
    urls = [...new Set(changedUrls(before, after))];
  }

  if (!urls.length) {
    console.log('No changed HTML pages in this push; nothing to submit.');
    return;
  }

  const live = [];
  for (const url of urls) {
    if (await isLive(url)) live.push(url);
    else console.warn(`skip (not live yet): ${url}`);
  }
  if (!live.length) {
    console.warn('No changed URLs are live yet; IndexNow submission skipped.');
    return;
  }

  if (dryRun) {
    console.log(`[dry-run] would submit ${live.length} URL(s):`);
    live.forEach(url => console.log(`  ${url}`));
    return;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList: live }),
    signal: AbortSignal.timeout(15000)
  });
  const body = await response.text();
  if (response.status !== 200 && response.status !== 202) {
    throw new Error(`IndexNow rejected the submission: HTTP ${response.status} ${body.slice(0, 300)}`);
  }
  console.log(`IndexNow accepted ${live.length} URL(s) (HTTP ${response.status}).`);
  live.forEach(url => console.log(`  ${url}`));
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
