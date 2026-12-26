const ArticleBuilder = require('./ArticleBuilder');

// Standard article layout; localized copy lives in
// resource/pages/toy-gun-with-blocks/<locale>.json.
class ToyGunWithBlocksBuilder extends ArticleBuilder {
    constructor(options = {}) {
        super({ ...options, pageId: 'toy-gun-with-blocks' });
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
        }, {
            '@context': 'https://schema.org',
            '@type': 'HowTo',
            name: content.sections.build.title,
            description: content.description,
            step: content.sections.build.items.map((text, index) => ({
                '@type': 'HowToStep',
                position: index + 1,
                text
            }))
        }];
    }
}

module.exports = ToyGunWithBlocksBuilder;
if (require.main === module) new ToyGunWithBlocksBuilder().build();
