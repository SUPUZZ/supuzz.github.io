const ArticleBuilder = require('./ArticleBuilder');

class BuildingARobotBuilder extends ArticleBuilder {
    constructor(options = {}) {
        super({ ...options, pageId: 'building-a-robot' });
    }

    structuredData({ content }) {
        const steps = content.sections.build.items;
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
            totalTime: 'PT40M',
            step: steps.map((text, index) => ({
                '@type': 'HowToStep',
                position: index + 1,
                text
            }))
        }];
    }
}

module.exports = BuildingARobotBuilder;
if (require.main === module) new BuildingARobotBuilder().build();
