const path = require('node:path');

// Migrated from the legacy static article. The localized body is kept verbatim
// so the original layout and copy stay unchanged across all seven locales.
class WaffleEarlyEducationBuilder {
    constructor({ rootDir = path.resolve(__dirname, '..') } = {}) {
        this.rootDir = rootDir;
    }

    build() {
        return require('../scripts/build-pages').run(this.rootDir, ['waffle-blocks-early-education']);
    }

    render({ content, escape }) {
        const mainClass = content.mainClass ? ` class="${escape(content.mainClass)}"` : '';
        return `<main${mainClass}>${content.body}</main>`;
    }

    structuredData({ content }) {
        if (!Array.isArray(content.faq) || !content.faq.length) return [];
        return [{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: content.faq.map(({ question, answer }) => ({
                '@type': 'Question',
                name: question,
                acceptedAnswer: { '@type': 'Answer', text: answer }
            }))
        }];
    }
}

module.exports = WaffleEarlyEducationBuilder;
if (require.main === module) new WaffleEarlyEducationBuilder().build();
