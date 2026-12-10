// Remove generated locale HTML from the working tree so editors and AI tools
// only see source files. Tracked files (legacy exceptions) are always kept.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const locales = ['en', 'es', 'ja', 'zh-Hant', 'de', 'pt', 'fr'];
const dryRun = process.argv.includes('--dry-run');
const tracked = new Set(
  execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)
);

const removed = [];
const kept = [];

function remove(relative) {
  if (tracked.has(relative)) {
    kept.push(relative);
    return;
  }
  const file = path.join(root, relative);
  if (!fs.existsSync(file)) return;
  if (!dryRun) fs.unlinkSync(file);
  removed.push(relative);
}

for (const locale of locales) {
  const directory = path.join(root, locale);
  if (!fs.existsSync(directory)) continue;
  for (const file of fs.readdirSync(directory)) {
    if (file.endsWith('.html')) remove(`${locale}/${file}`);
  }
}
remove('index.html');

console.log(
  `${dryRun ? '[dry-run] would remove' : 'Removed'} ${removed.length} generated HTML file(s).`
);
if (kept.length) console.log(`Kept tracked file(s): ${kept.join(', ')}`);
if (dryRun && removed.length) console.log(removed.join('\n'));
