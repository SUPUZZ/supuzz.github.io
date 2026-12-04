const ArticleBuilder = require('./ArticleBuilder');

class IcyWorldBuilder extends ArticleBuilder {
    constructor(options = {}) {
        super({ ...options, pageId: 'icy-world' });
    }

    // The visible FAQ already answers winter-play questions; mark it up so it is
    // eligible for FAQ rich results in every locale.
    structuredData({ content }) {
        if (!content.faq || !Array.isArray(content.faq.items) || !content.faq.items.length) {
            throw new Error('Missing Icy World FAQ items');
        }
        return [{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: content.faq.items.map(item => ({
                '@type': 'Question',
                name: item.question,
                acceptedAnswer: { '@type': 'Answer', text: item.answer }
            }))
        }];
    }
}

module.exports = IcyWorldBuilder;
if (require.main === module) new IcyWorldBuilder().build();
