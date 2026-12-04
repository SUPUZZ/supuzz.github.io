const fs = require('fs');
const path = require('path');

const siteUrl = 'https://supuzz.com';
const rootDir = path.resolve(__dirname, '..');
const locales = [
  { directory: 'en', hreflang: 'en', htmlLang: 'en-US' },
  { directory: 'es', hreflang: 'es', htmlLang: 'es-ES' },
  { directory: 'ja', hreflang: 'ja', htmlLang: 'ja-JP' },
  { directory: 'zh-Hant', hreflang: 'zh-Hant', htmlLang: 'zh-Hant' },
  { directory: 'de', hreflang: 'de', htmlLang: 'de' },
  { directory: 'pt', hreflang: 'pt', htmlLang: 'pt' },
  { directory: 'fr', hreflang: 'fr', htmlLang: 'fr' }
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pageUrl(locale, fileName) {
  return `${siteUrl}/${locale.directory}/${fileName}`;
}

function updateHtmlLanguage(html, language) {
  return html.replace(/<html\b([^>]*)>/i, (match, attributes) => {
    if (/\blang\s*=/i.test(attributes)) {
      return `<html${attributes.replace(/\blang\s*=\s*(["'])[^"']*\1/i, `lang="${language}"`)}>`;
    }
    return `<html${attributes} lang="${language}">`;
  });
}

function upsertMeta(html, attribute, value, content) {
  const matcher = new RegExp(`\\b${attribute}\\s*=\\s*(["'])${escapeRegExp(value)}\\1`, 'i');
  let found = false;
  const updated = html.replace(/<meta\b[^>]*>/gi, (tag) => {
    if (!matcher.test(tag)) return tag;
    found = true;
    if (/\bcontent\s*=/i.test(tag)) {
      return tag.replace(/\bcontent\s*=\s*(["'])[^"']*\1/i, `content="${content}"`);
    }
    return tag.replace(/\/?\s*>$/, ` content="${content}">`);
  });

  if (found) return updated;
  return updated.replace(/<\/head>/i, `    <meta ${attribute}="${value}" content="${content}">\n</head>`);
}

function alternateLinks(fileName, pageSets) {
  const available = locales.filter((locale) => pageSets.get(locale.directory).has(fileName));
  if (!available.length) return '';
  const links = locales
    .filter((locale) => pageSets.get(locale.directory).has(fileName))
    .map((locale) => `    <link rel="alternate" hreflang="${locale.hreflang}" href="${pageUrl(locale, fileName)}">`);
  const english = locales[0];
  const fallback = pageSets.get(english.directory).has(fileName)
    ? pageUrl(english, fileName)
    : pageUrl(locales.find((locale) => pageSets.get(locale.directory).has(fileName)), fileName);
  links.push(`    <link rel="alternate" hreflang="x-default" href="${fallback}">`);
  return links.join('\n');
}

function normalizePage(filePath, locale, fileName, pageSets) {
  const canonical = pageUrl(locale, fileName);
  let html = fs.readFileSync(filePath, 'utf8');

  html = updateHtmlLanguage(html, locale.htmlLang);
  html = html.replace(/\s*<link\b(?=[^>]*\brel\s*=\s*(["'])canonical\1)[^>]*>/gi, '');
  html = html.replace(/\s*<link\b(?=[^>]*\bhreflang\s*=)[^>]*>/gi, '');
  html = upsertMeta(html, 'property', 'og:url', canonical);
  html = upsertMeta(html, 'name', 'twitter:url', canonical);

  const rootPageUrl = `${siteUrl}/${fileName}`;
  html = html.replace(new RegExp(escapeRegExp(rootPageUrl), 'g'), canonical);
  if (fileName.startsWith('article-')) {
    html = html.replaceAll(`${siteUrl}/blog.html`, pageUrl(locale, 'blog.html'));
  }

  const alternates = pageSets.get(locale.directory).has(fileName) ? alternateLinks(fileName, pageSets) : '';
  const seoLinks = `\n    <link rel="canonical" href="${canonical}">\n${alternates}\n`;
  html = html.replace(/[ \t]*<\/head>/i, `${seoLinks}</head>`);
  fs.writeFileSync(filePath, html, 'utf8');
}

// Read the article's own structured-data date so <lastmod> reflects a real edit,
// not the build time. Google only trusts lastmod when it is consistently accurate.
function pageLastModified(filePath, { timeFallback = false } = {}) {
  if (!fs.existsSync(filePath)) return null;
  const html = fs.readFileSync(filePath, 'utf8');
  const dates = [];
  const visit = (value) => {
    if (!value || typeof value !== 'object') return;
    const types = Array.isArray(value['@type']) ? value['@type'] : [value['@type']];
    if (types.some(type => ['BlogPosting', 'Article', 'NewsArticle', 'ReportageNewsArticle'].includes(type))) {
      const date = value.dateModified || value.datePublished;
      const match = typeof date === 'string' ? date.match(/^\d{4}-\d{2}-\d{2}/) : null;
      if (match) dates.push(match[0]);
    }
    for (const child of Object.values(value)) {
      if (typeof child === 'object') visit(child);
    }
  };
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/g)) {
    try { visit(JSON.parse(match[1])); } catch { /* ignore malformed blocks */ }
  }
  if (dates.length) return dates.sort().pop();
  // 只有博客列表用卡片上的最新日期作为更新时间：它确实随新文章变化。
  // 产品页、首页里的 <time> 可能是评论或活动日期，不能当作页面更新时间。
  if (!timeFallback) return null;
  const times = [...html.matchAll(/<time\b[^>]*datetime=["'](\d{4}-\d{2}-\d{2})/g)].map(match => match[1]);
  return times.sort().pop() || null;
}

function buildSitemap(pageSets, baseDir = rootDir) {
  const urls = locales.flatMap((locale) =>
    [...pageSets.get(locale.directory)]
      .sort((left, right) => left.localeCompare(right))
      .map((fileName) => pageUrl(locale, fileName))
  );
  const destination = path.join(baseDir, 'static', 'sitemap.xml');
  const existing = fs.existsSync(destination) ? fs.readFileSync(destination, 'utf8') : '';
  const allowed = new Set(urls);
  const seen = new Set();
  // Read existing order and lastmod, then refresh lastmod from the page itself
  // when the page declares a structured-data date (new and edited articles).
  const entries = [];
  for (const [entry] of existing.matchAll(/<url\b[^>]*>[\s\S]*?<\/url>/g)) {
    const url = entry.match(/<loc>\s*([^<]+)\s*<\/loc>/)?.[1].trim();
    if (!allowed.has(url) || seen.has(url)) continue;
    seen.add(url);
    const file = url.replace(`${siteUrl}/`, '');
    const existingLastmod = entry.match(/<lastmod>\s*([^<]+)\s*<\/lastmod>/)?.[1].trim() || null;
    const computedLastmod = pageLastModified(path.join(baseDir, file), { timeFallback: path.basename(file) === 'blog.html' });
    const lastmod = computedLastmod && existingLastmod
      ? (computedLastmod > existingLastmod ? computedLastmod : existingLastmod)
      : (computedLastmod || existingLastmod);
    entries.push({ url, lastmod });
  }
  for (const url of urls) {
    if (seen.has(url)) continue;
    seen.add(url);
    entries.push({ url, lastmod: pageLastModified(path.join(baseDir, url.replace(`${siteUrl}/`, '')), { timeFallback: url.endsWith('/blog.html') }) });
  }
  const body = entries.map(({ url, lastmod }) => lastmod
    ? `  <url>\n    <loc>${url}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`
    : `  <url>\n    <loc>${url}</loc>\n  </url>`).join('\n');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
  fs.writeFileSync(destination, sitemap, 'utf8');
  return urls.length;
}

function isIndexable(filePath) {
  const html = fs.readFileSync(filePath, 'utf8');
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  return !tags.some(tag => /\bname\s*=\s*(["'])(robots|googlebot)\1/i.test(tag)
    && /\bcontent\s*=\s*(["'])[^"']*\b(noindex|none)\b[^"']*\1/i.test(tag));
}

function run(baseDir = rootDir, requestedPages = []) {
  const pageSets = new Map(
    locales.map((locale) => {
      const directory = path.join(baseDir, locale.directory);
      const pages = fs.readdirSync(directory)
        .filter((fileName) => fileName.endsWith('.html'));
      return [locale.directory, new Set(pages)];
    })
  );
  const indexableSets = new Map(locales.map(locale => [locale.directory, new Set(
    [...pageSets.get(locale.directory)].filter(fileName => isIndexable(path.join(baseDir, locale.directory, fileName)))
  )]));

  let pageCount = 0;
  for (const locale of locales) {
    for (const fileName of pageSets.get(locale.directory)) {
      if (requestedPages.length && !requestedPages.includes(`${locale.directory}/${fileName}`)) continue;
      normalizePage(path.join(baseDir, locale.directory, fileName), locale, fileName, indexableSets);
      pageCount += 1;
    }
  }

  const sitemapCount = buildSitemap(indexableSets, baseDir);
  console.log(`Normalized ${pageCount} localized pages and generated ${sitemapCount} sitemap URLs.`);
}

if (require.main === module) run(rootDir, process.argv.slice(2));
module.exports = { run };
