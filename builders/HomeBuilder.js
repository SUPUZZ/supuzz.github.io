const fs = require('node:fs');
const path = require('node:path');
const template = require('../templates/pages/home.cjs');
const { locales } = require('../scripts/product-localization');
const heroCopy = require('../resource/homepage-locales.json');

const site = 'https://supuzz.com';
const englishWorldNames = ['Waffle Blocks', 'Dinosaur Jungle', 'Coral Reef', 'Icy World'];

// Owns the homepage document. Collection, review and journal sections are
// filled by their dedicated scripts after this builder writes the base page.
class HomeBuilder {
  constructor({ rootDir = path.resolve(__dirname, '..') } = {}) {
    this.rootDir = rootDir;
  }

  build() {
    const outputs = [];
    for (const locale of locales) {
      const dataPath = path.join(this.rootDir, 'resource', 'home', `${locale.directory}.json`);
      const data = {
        ...JSON.parse(fs.readFileSync(dataPath, 'utf8')),
        documentTitle: locale.homeTitle,
        description: locale.homeDescription,
        keywords: locale.homeKeywords,
        ogLocale: locale.ogLocale
      };
      const hero = heroCopy[locale.directory]?.hero;
      if (!data.documentTitle || !data.description || !data.keywords) throw new Error(`Missing homepage SEO copy: ${locale.directory}`);
      if (!data.geoRegion || !Array.isArray(data.structuredData)) throw new Error(`Missing homepage metadata: ${locale.directory}`);
      if (!hero) throw new Error(`Missing homepage hero copy: ${locale.directory}`);
      const names = locale.names || englishWorldNames;
      const worldLinks = [
        ['product-ocean-building-blocks-l1.html', names[2]],
        ['product-icy-world-l1.html', names[3]],
        ['product-dinosaur-jungle-l1.html', names[1]],
        ['product-waffle-building-blocks-128.html', names[0]]
      ];
      const canonical = `${site}/${locale.directory}/index.html`;
      const alternates = locales.map(item => [item.directory, `${site}/${item.directory}/index.html`]);
      alternates.push(['x-default', `${site}/en/index.html`]);
      outputs.push([
        path.join(this.rootDir, locale.directory, 'index.html'),
        template({ locale, data, hero, worldLinks, alternates, canonical }).replace(/[ \t]+$/gm, '')
      ]);
    }
    for (const [file, html] of outputs) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, html, 'utf8');
    }
    console.log(`Generated ${outputs.length} localized homepages from the shared HomeBuilder template.`);
    return outputs.length;
  }
}

module.exports = HomeBuilder;
if (require.main === module) new HomeBuilder().build();
