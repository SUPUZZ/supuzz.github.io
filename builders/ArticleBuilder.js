const path = require('node:path');
const { renderCta } = require('./newsletter-cta');

// Article-specific Builders share layout; facts and translated copy stay in page resources.
class ArticleBuilder {
    constructor({ rootDir = path.resolve(__dirname, '..'), pageId } = {}) {
        this.rootDir = rootDir;
        this.pageId = pageId;
    }

    build() {
        if (!this.pageId) throw new Error('Specify an article page ID');
        return require('../scripts/build-pages').run(this.rootDir, [this.pageId]);
    }

    render({ shared, content, locale, text, escape }) {
        const entries = key => {
            const values = key.split('.').reduce((value, part) => value?.[part], content);
            if (!Array.isArray(values) || !values.length) throw new Error(`Missing article content: ${key}`);
            return values;
        };
        const image = (asset, key, hero = false) => {
            if (!asset || typeof asset.src !== 'string' || !/^\/(?!\/)/.test(asset.src)
                || !Number.isInteger(asset.width) || asset.width <= 0
                || !Number.isInteger(asset.height) || asset.height <= 0) throw new Error(`Invalid article image: ${key}`);
            return `<figure><img class="${hero ? 'featured-img' : 'detail-img'}" src="${escape(asset.src)}" width="${asset.width}" height="${asset.height}" alt="${text(hero ? 'imageAlt' : `${key}.alt`)}" loading="${hero ? 'eager' : 'lazy'}" decoding="async"${hero ? ' fetchpriority="high"' : ''}><figcaption>${text(`${key}.caption`)}</figcaption></figure>`;
        };
        const links = (values, key) => {
            if (!Array.isArray(values) || !values.length) throw new Error(`Missing article links: ${key}`);
            const localHref = /^[a-z0-9][a-z0-9-]*\.html(?:[?#][a-z0-9_?=&#%-]*)?$/;
            const externalHref = /^https:\/\/[^\s"'<>]+$/i;
            return `<ul class="article-links">${values.map(({ key: name, href }) => {
                const isExternal = typeof href === 'string' && externalHref.test(href);
                if (typeof href !== 'string' || (!localHref.test(href) && !isExternal)) throw new Error(`Invalid article link: ${key}.${name}`);
                const attrs = isExternal ? ' target="_blank" rel="noopener"' : '';
                return `<li><a href="${escape(href)}"${attrs}>${text(`${key}.${name}`)}</a></li>`;
            }).join('\n')}</ul>`;
        };
        const table = (key, section) => {
            const headers = entries(`${key}.table.headers`);
            const rows = entries(`${key}.table.rows`);
            if (rows.some(row => !Array.isArray(row) || row.length !== headers.length)) {
                throw new Error(`Invalid article table row: ${key}`);
            }
            return `<div class="table-scroll"><table>
                    <thead><tr>${headers.map((_, index) => `<th scope="col">${text(`${key}.table.headers.${index}`)}</th>`).join('')}</tr></thead>
                    <tbody>${rows.map((row, rowIndex) => `<tr>${row.map((_, cellIndex) => `<td>${text(`${key}.table.rows.${rowIndex}.${cellIndex}`)}</td>`).join('')}</tr>`).join('\n')}</tbody>
                </table></div>`;
        };
        if (!Array.isArray(shared.sections) || !shared.sections.length) throw new Error('Missing article sections');
        const keys = shared.sections.map(({ key }) => key);
        if (keys.some(key => !/^[a-z][A-Za-z0-9]*$/.test(key)) || new Set(keys).size !== keys.length) throw new Error('Invalid article section keys');
        const sections = shared.sections.map(section => {
            const key = `sections.${section.key}`;
            const list = section.list ? `<${section.ordered ? 'ol' : 'ul'}>${entries(`${key}.items`).map((_, index) => `<li>${text(`${key}.items.${index}`)}</li>`).join('\n')}</${section.ordered ? 'ol' : 'ul'}>` : '';
            return `<section aria-labelledby="section-${section.key}">
                <h2 id="section-${section.key}">${text(`${key}.title`)}</h2>
                ${entries(`${key}.paragraphs`).map((_, index) => `<p>${text(`${key}.paragraphs.${index}`)}</p>`).join('\n')}
                ${list}${section.table ? table(key, section) : ''}
                ${section.image ? image(section.image, `${key}.image`) : ''}
                ${section.links ? links(section.links, `${key}.links`) : ''}
            </section>`;
        }).join('\n');
        const date = new Intl.DateTimeFormat(locale.htmlLang, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(shared.datePublished));
        const summary = shared.summary ? `
            <aside class="answer-box" aria-labelledby="answer-title">
                <h2 id="answer-title">${text('summary.title')}</h2>
                <ul>${entries('summary.items').map((_, index) => `<li>${text(`summary.items.${index}`)}</li>`).join('\n')}</ul>
            </aside>` : '';
        const newsletterCta = renderCta(locale.directory, escape, this.pageId ? `article-${this.pageId}` : 'article');
        return `
<main class="container article-guide">
    <div class="breadcrumb"><a href="index.html">${text('homeLabel')}</a> / <a href="blog.html">${text('blogLabel')}</a> / <span aria-current="page">${text('shortTitle')}</span></div>
    <article class="article-container">
        <div class="article-header">
            <span class="tag">${text('categoryLabel')}</span>
            <h1>${text('title')}</h1>
            <p class="meta">${text('author')} · ${text('publishedLabel')}<time datetime="${escape(shared.datePublished.slice(0, 10))}">${escape(date)}</time></p>
        </div>
        ${image({ src: shared.image, width: shared.imageWidth, height: shared.imageHeight }, 'hero', true)}
        <div class="content">
            <p class="intro">${text('intro')}</p>${summary}
            ${sections}
            <section class="faq-section" aria-labelledby="faq-title">
                <h2 id="faq-title">${text('faq.title')}</h2>
                ${entries('faq.items').map((_, index) => `<div class="faq-item"><h3>${text(`faq.items.${index}.question`)}</h3><p>${text(`faq.items.${index}.answer`)}</p></div>`).join('\n')}
            </section>
            <aside class="link-box" aria-labelledby="related-title">
                <h2 id="related-title">${text('related.title')}</h2>
                ${links(shared.related, 'related.links')}
            </aside>
            ${newsletterCta}
            <p class="back-link"><a href="blog.html">${text('backLabel')}</a></p>
        </div>
    </article>
</main>`;
    }
}

module.exports = ArticleBuilder;
