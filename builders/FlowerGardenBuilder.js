const path = require('node:path');

// Flower-garden landing page. One shared layout; English copy lives in
// resource/pages/flower-garden/en.json. The page is intentionally published in
// English only because it targets English search terms.
class FlowerGardenBuilder {
  constructor({ rootDir = path.resolve(__dirname, '..') } = {}) {
    this.rootDir = rootDir;
  }

  build() {
    return require('../scripts/build-pages').run(this.rootDir, ['flower-garden']);
  }

  render({ content, escape, text, url }) {
    const isExternal = href => /^https:\/\/[^\s"'<>]+$/.test(href);
    const isLocal = href => /^[a-z0-9][a-z0-9-]*\.html(?:#[a-z0-9-]+)?$/.test(href);
    const link = (href, label, className = '') => {
      if (!isExternal(href) && !isLocal(href)) throw new Error(`Invalid flower garden link: ${href}`);
      const external = isExternal(href);
      return `<a${className ? ` class="${className}"` : ''} href="${escape(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
    };

    const sections = content.sections.map((section, index) => {
      const key = `sections.${index}`;
      const bullets = Array.isArray(section.bullets) && section.bullets.length
        ? `<ul>${section.bullets.map((_, bulletIndex) => `<li>${text(`${key}.bullets.${bulletIndex}`)}</li>`).join('\n')}</ul>`
        : '';
      return `<section aria-labelledby="section-${escape(section.id)}">
                <h2 id="section-${escape(section.id)}">${text(`${key}.title`)}</h2>
                ${section.paragraphs.map((_, paragraphIndex) => `<p>${text(`${key}.paragraphs.${paragraphIndex}`)}</p>`).join('\n')}
                ${bullets}
            </section>`;
    }).join('\n');

    const picks = content.picks.items.map((item, index) => {
      if (!Number.isInteger(item.width) || item.width <= 0 || !Number.isInteger(item.height) || item.height <= 0) {
        throw new Error(`Invalid flower garden pick image size: ${index}`);
      }
      return `<article class="garden-pick">
                    ${link(item.href, `<img src="${escape(item.image)}" alt="${escape(item.imageAlt)}" width="${item.width}" height="${item.height}" loading="lazy" decoding="async">`, 'garden-pick-media')}
                    <h3>${link(item.href, escape(item.name))}</h3>
                    <p>${escape(item.copy)}</p>
                    ${link(item.href, escape(item.cta), 'garden-pick-cta')}
                </article>`;
    }).join('\n');

    const faq = content.faq.items.map((_, index) => `<div class="faq-item"><h3>${text(`faq.items.${index}.question`)}</h3><p>${text(`faq.items.${index}.answer`)}</p></div>`).join('\n');

    const related = content.related.links.map((item, index) =>
      `<li>${link(item.href, text(`related.links.${index}.label`))}</li>`).join('\n');

    return `
<main class="container article-guide flower-garden-page">
    <div class="breadcrumb"><a href="index.html">Home</a> / <span aria-current="page">Flower garden building toy</span></div>
    <article class="article-container">
        <div class="article-header">
            <span class="tag">${text('tag')}</span>
            <h1>${text('title')}</h1>
            <p class="meta">${text('author')} · ${text('updatedLabel')} <time datetime="2026-12-04">${text('updated')}</time></p>
        </div>
        <figure><img class="featured-img" src="/product-images/garden-toy.webp" width="1000" height="1000" alt="${text('imageAlt')}" loading="eager" decoding="async" fetchpriority="high"><figcaption>${text('heroCaption')}</figcaption></figure>
        <div class="content">
            <p class="intro">${text('intro')}</p>
            ${sections}
            <section class="garden-picks" aria-labelledby="picks-title">
                <h2 id="picks-title">${text('picks.title')}</h2>
                <div class="garden-picks-grid">
                    ${picks}
                </div>
            </section>
            <section class="faq-section" aria-labelledby="faq-title">
                <h2 id="faq-title">${text('faq.title')}</h2>
                ${faq}
            </section>
            <aside class="link-box" aria-labelledby="related-title">
                <h2 id="related-title">${text('related.title')}</h2>
                <ul class="article-links">
                    ${related}
                </ul>
            </aside>
            <p class="back-link"><a href="blog.html">More building toy guides</a></p>
        </div>
    </article>
</main>`.replace(/[ \t]+$/gm, '');
  }

  structuredData({ content, url }) {
    const absolute = href => new URL(href, url).href;
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: content.faq.items.map(item => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer }
        }))
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://supuzz.com/en/index.html' },
          { '@type': 'ListItem', position: 2, name: content.title, item: url }
        ]
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: content.picks.title,
        itemListElement: content.picks.items.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.name,
          url: absolute(item.href)
        }))
      }
    ];
  }
}

module.exports = FlowerGardenBuilder;
if (require.main === module) new FlowerGardenBuilder().build();
