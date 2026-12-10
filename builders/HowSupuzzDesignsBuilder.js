const path = require('node:path');

// Migrated from the legacy static article. The localized body is kept verbatim
// so the original layout and copy stay unchanged across all seven locales.
class HowSupuzzDesignsBuilder {
    constructor({ rootDir = path.resolve(__dirname, '..') } = {}) {
        this.rootDir = rootDir;
    }

    build() {
        return require('../scripts/build-pages').run(this.rootDir, ['how-supuzz-designs-building-toys']);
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

module.exports = HowSupuzzDesignsBuilder;
if (require.main === module) new HowSupuzzDesignsBuilder().build();
