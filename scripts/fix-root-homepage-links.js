const fs = require('node:fs');
const path = require('node:path');

const SITE = 'https://supuzz.com/';
const TAG = /<[a-zA-Z][^>]*>/g;
const ATTRIBUTE = /\b(href|src|srcset|poster|action)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;

function attributeValue(match) {
  return match[2] ?? match[3] ?? match[4] ?? '';
}

function isExternal(value) {
  return /^(?:[a-z][a-z\d+.-]*:|\/\/|\/|#)/i.test(value) || value === '';
}

function rewriteUrl(value) {
  if (isExternal(value)) return value;
  if (value.startsWith('../')) {
    const url = new URL(value, SITE);
    return url.pathname + url.search + url.hash;
  }
  return `/en/${value}`;
}

function rewrite(html) {
  const bases = html.match(/<base\b[^>]*>/gi) || [];
  if (bases.length !== 1 || !/href\s*=\s*["']?\/en\//i.test(bases[0])) {
    throw new Error('Expected exactly one <base href="/en/"> in the built root homepage');
  }

  const rewriteTag = (tag) => tag.replace(ATTRIBUTE, (match, attribute, doubleQuoted, singleQuoted, unquoted) => {
    const value = doubleQuoted ?? singleQuoted ?? unquoted ?? '';
    const rewritten = attribute.toLowerCase() === 'srcset'
      ? value.split(',').map((entry) => {
        const parts = entry.trim().split(/\s+/);
        parts[0] = rewriteUrl(parts[0]);
        return parts.join(' ');
      }).join(', ')
      : rewriteUrl(value);
    return `${attribute}="${rewritten}"`;
  });

  const fixed = html
    .replace(/[ \t]*<base\b[^>]*>\r?\n?/gi, '')
    .replace(TAG, rewriteTag);

  const leftover = [...fixed.matchAll(TAG)]
    .flatMap(([tag]) => [...tag.matchAll(ATTRIBUTE)])
    .filter((match) => match[1].toLowerCase() !== 'srcset' && !isExternal(attributeValue(match)))
    .map((match) => attributeValue(match));
  if (leftover.length) {
    throw new Error(`Unresolved relative URLs in the root homepage: ${leftover.join(', ')}`);
  }
  if (fixed.includes('/en/targetPath')) {
    throw new Error('A JavaScript assignment was mistaken for an HTML href attribute');
  }
  if (!/rel=["']?canonical["']?\s+href=["']?https:\/\/supuzz\.com\/en\/index\.html/.test(fixed)) {
    throw new Error('Root homepage canonical changed unexpectedly');
  }
  return fixed;
}

function run(baseDir = path.resolve(__dirname, '..')) {
  const target = path.join(baseDir, 'dist', 'index.html');
  const html = fs.readFileSync(target, 'utf8');
  const fixed = rewrite(html);
  fs.writeFileSync(target, fixed);
  console.log('Root homepage now uses absolute /en/ links and no longer needs <base href>.');
}

if (require.main === module) run();
module.exports = { rewrite, run };
