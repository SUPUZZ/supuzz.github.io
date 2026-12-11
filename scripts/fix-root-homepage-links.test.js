const test = require('node:test');
const assert = require('node:assert/strict');
const { rewrite } = require('./fix-root-homepage-links');

test('published root homepage resolves every internal link without a base tag', () => {
  const input = [
    '<!DOCTYPE html><html lang="en-US"><head>',
    '    <base href="/en/">',
    '<link rel="stylesheet" href="../css/style.css">',
    '<link rel="canonical" href="https://supuzz.com/en/index.html">',
    '</head><body>',
    '<a href="index.html#products">Products</a>',
    '<a href="product-coral-reef-l3.html">Reef</a>',
    '<a href="https://www.amazon.com/stores/Supuzz">Amazon</a>',
    '<img src="/product-images/reef.webp">',
    '<script>var targetPath = "/en/blog.html"; window.location.href = targetPath;</script>',
    '</body></html>'
  ].join('\n');

  const output = rewrite(input);
  assert.doesNotMatch(output, /<base\b/i);
  assert.match(output, /href="\/css\/style\.css"/);
  assert.match(output, /href="\/en\/index\.html#products"/);
  assert.match(output, /href="\/en\/product-coral-reef-l3\.html"/);
  assert.match(output, /href="https:\/\/www\.amazon\.com\/stores\/Supuzz"/);
  assert.match(output, /src="\/product-images\/reef\.webp"/);
  assert.match(output, /rel="canonical" href="https:\/\/supuzz\.com\/en\/index\.html"/);
  assert.match(output, /window\.location\.href = targetPath;/);
  assert.doesNotMatch(output, /\/en\/targetPath/);
});

test('rewrite also handles Parcel-minified unquoted attributes', () => {
  const input = '<html><head><base href=/en/><link rel=canonical href=https://supuzz.com/en/index.html></head>'
    + '<body><a href=product-coral-reef-l2.html>Reef</a><a href=/en/blog.html>Blog</a></body></html>';

  const output = rewrite(input);
  assert.doesNotMatch(output, /<base\b/i);
  assert.match(output, /href="\/en\/product-coral-reef-l2\.html"/);
  assert.match(output, /href="\/en\/blog\.html"/);
  assert.match(output, /href="https:\/\/supuzz\.com\/en\/index\.html"/);
});

test('rewrite refuses a root homepage without the expected base tag', () => {
  assert.throws(() => rewrite('<html><head></head><body><a href="blog.html">Blog</a></body></html>'), /<base/);
});
