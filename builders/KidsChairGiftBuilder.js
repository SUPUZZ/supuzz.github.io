const ArticleBuilder = require('./ArticleBuilder');

// Standard article layout; localized copy lives in
// resource/pages/kids-chair-gift/<locale>.json.
class KidsChairGiftBuilder extends ArticleBuilder {
    constructor(options = {}) {
        super({ ...options, pageId: 'kids-chair-gift' });
    }

    structuredData({ content }) {
        return [{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: content.faq.items.map(({ question, answer }) => ({
                '@type': 'Question',
                name: question,
                acceptedAnswer: { '@type': 'Answer', text: answer }
            }))
        }];
    }
}

module.exports = KidsChairGiftBuilder;
if (require.main === module) new KidsChairGiftBuilder().build();
