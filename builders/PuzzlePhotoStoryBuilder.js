const ArticleBuilder = require('./ArticleBuilder');

class PuzzlePhotoStoryBuilder extends ArticleBuilder {
    constructor(options = {}) {
        super({ ...options, pageId: 'puzzle-photo-story' });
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
            name: content.sections.how.title,
            description: content.intro,
            step: content.sections.how.items.map((text, index) => ({
                '@type': 'HowToStep',
                position: index + 1,
                text
            }))
        }];
    }
}

module.exports = PuzzlePhotoStoryBuilder;
if (require.main === module) new PuzzlePhotoStoryBuilder().build();
