const ArticleBuilder = require('./ArticleBuilder');

// Standard article layout; localized copy lives in
// resource/pages/early-education-ocean-build-off/<locale>.json.
class EarlyEducationOceanBuildOffBuilder extends ArticleBuilder {
    constructor(options = {}) {
        super({ ...options, pageId: 'early-education-ocean-build-off' });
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

module.exports = EarlyEducationOceanBuildOffBuilder;
if (require.main === module) new EarlyEducationOceanBuildOffBuilder().build();
