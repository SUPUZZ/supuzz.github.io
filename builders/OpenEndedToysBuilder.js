const ArticleBuilder = require('./ArticleBuilder');

// Standard article layout; localized copy lives in
// resource/pages/open-ended-toys-no-characters/<locale>.json.
class OpenEndedToysBuilder extends ArticleBuilder {
    constructor(options = {}) {
        super({ ...options, pageId: 'open-ended-toys-no-characters' });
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

module.exports = OpenEndedToysBuilder;
if (require.main === module) new OpenEndedToysBuilder().build();
