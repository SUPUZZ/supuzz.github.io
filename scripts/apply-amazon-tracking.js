// Apply the tracked Amazon URLs from static/data/product-links.json to every
// generated page. This keeps that JSON as the editable source of truth for
// purchase/traffic links, including links written in legacy article bodies.
// Amazon rating links are intentionally left as plain links.
const fs = require('node:fs');
const path = require('node:path');
const { locales } = require('./product-localization');

const rootDir = path.resolve(__dirname, '..');
const links = require('../static/data/product-links.json');

const decode = (value) => value.replaceAll('&amp;', '&');
const encode = (value) => value.replaceAll('&', '&amp;');

const trackedByAsin = new Map(
  Object.values(links.products)
    .filter((product) => product?.asin && typeof product.url === 'string' && product.url.includes('/dp/'))
    .map((product) => [product.asin, product.url]),
);

function trackedUrl(href) {
  const url = decode(href);
  const product = url.match(/^https?:\/\/(?:www\.)?amazon\.com\/dp\/([A-Z0-9]{10})(?:[/?#].*)?$/);
  if (product) {
    return { url: trackedByAsin.get(product[1]) || null, product: true };
  }
  if (/^https?:\/\/(?:www\.)?amazon\.com\/stores\/Supuzz\/page\//.test(url)) {
    return { url: links.storefrontUrl, product: false };
  }
  return null;
}

function rewrite(file) {
  const source = fs.readFileSync(file, 'utf8');
  const ratings = [];
  let html = source.replace(/<p class="product-rating">[\s\S]*?<\/p>/g, (block) => {
    ratings.push(block);
    return `\u0000amazon-rating-${ratings.length - 1}\u0000`;
  });

  let changed = 0;
  const unmapped = new Set();
  html = html.replace(/href="(https?:\/\/(?:www\.)?amazon\.com\/[^"]*)"/g, (match, href) => {
    const target = trackedUrl(href);
    if (!target) return match;
    if (!target.url) {
      if (target.product) unmapped.add(decode(href));
      return match;
    }
    if (decode(href) === target.url) return match;
    changed++;
    return `href="${encode(target.url)}"`;
  });

  if (changed) {
    html = html.replace(/\u0000amazon-rating-(\d+)\u0000/g, (_, index) => ratings[Number(index)]);
    fs.writeFileSync(file, html, 'utf8');
  }
  return { changed, unmapped: [...unmapped] };
}

const files = [path.join(rootDir, 'index.html')];
for (const locale of locales) {
  const directory = path.join(rootDir, locale.directory);
  if (!fs.existsSync(directory)) continue;
  for (const name of fs.readdirSync(directory)) {
    if (name.endsWith('.html')) files.push(path.join(directory, name));
  }
}

let changedFiles = 0;
let changedLinks = 0;
const unmapped = new Map();
for (const file of files) {
  if (!fs.existsSync(file)) continue;
  const result = rewrite(file);
  if (result.changed) {
    changedFiles++;
    changedLinks += result.changed;
  }
  for (const url of result.unmapped) unmapped.set(url, path.relative(rootDir, file));
}

console.log(changedLinks
  ? `Applied Amazon tracking links: ${changedLinks} link(s) updated in ${changedFiles} file(s).`
  : 'Amazon tracking links: all generated traffic links already match static/data/product-links.json.');

if (unmapped.size) {
  console.error('\nUntracked Amazon traffic links need an entry in static/data/product-links.json:');
  for (const [url, file] of unmapped) console.error(`- ${url} (${file})`);
  process.exitCode = 1;
}
