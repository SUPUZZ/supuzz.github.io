// Shared document for the SUPUZZ homepage. The hero and SEO copy are localized;
// the collection, review and journal sections are filled by their existing
// section builders so the homepage keeps one source for each data set.
module.exports = function home({ locale, data, hero, worldLinks, alternates, canonical }) {
  const escape = value => String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
  const jsonLd = value => `<script type="application/ld+json">${JSON.stringify(value, null, 2).replaceAll('<', '\\u003c')}</script>`;
  const analytics = data.currency === 'es'
    ? `<script type="module">
        import { apiService } from "../api/api-service.js";

        document.addEventListener('DOMContentLoaded', async () => {
            apiService.pageview(window.location.pathname, document.referrer);

            // Actualizar precios con el conversor de divisas
            if (typeof CurrencyConverter !== 'undefined') await CurrencyConverter.updatePrices('es');
        });
    </script>`
    : data.currency === 'ja'
      ? `<script type="module">
        import { apiService } from '../api/api-service.js';

        document.addEventListener('DOMContentLoaded', () => {
            apiService.pageview(window.location.pathname, document.referrer);
            if (typeof CurrencyConverter !== 'undefined') {
                CurrencyConverter.updatePrices('ja');
            }
        });
    </script>`
      : `<script type="module">
        import { apiService } from '../api/api-service.js';

        document.addEventListener('DOMContentLoaded', () => {
            apiService.pageview(window.location.pathname, document.referrer);
        });
    </script>`;

  const sectionStyles = `    <link rel="stylesheet" href="../css/customer-reviews.css">
    <link rel="stylesheet" href="../css/home-journal.css">
    <link rel="stylesheet" href="../css/home-page.css">`;
  return `<!DOCTYPE html>
<html lang="${escape(locale.htmlLang)}">

<head>
    <!-- Google Tag Manager -->
    <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-TP4GDHX4');</script>
    <!-- End Google Tag Manager -->
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>${escape(data.documentTitle)}</title>
    <meta name="description"
        content="${escape(data.description)}">
    <meta name="keywords"
        content="${escape(data.keywords)}">
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
    <meta name="author" content="SUPUZZ">
    <meta name="geo.region" content="${escape(data.geoRegion)}">
    <meta name="geo.placename" content="SUPUZZ">

    <!-- Hreflang for multilingual SEO -->
    <!-- Open Graph -->
    <meta property="og:type" content="website">
    <meta property="og:url" content="${escape(canonical)}">
    <meta property="og:title" content="${escape(data.documentTitle)}">
    <meta property="og:description" content="${escape(data.description)}">
    <meta property="og:image" content="${escape(data.ogImage)}">
    <meta property="og:image:width" content="${data.ogImageWidth}">
    <meta property="og:image:height" content="${data.ogImageHeight}">
    <meta property="og:image:alt" content="${escape(data.documentTitle)}">
    <meta property="og:site_name" content="SUPUZZ">
    <meta property="og:locale" content="${escape(data.ogLocale)}">
    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:url" content="${escape(canonical)}">
    <meta name="twitter:title" content="${escape(data.documentTitle)}">
    <meta name="twitter:description" content="${escape(data.description)}">
    <meta name="twitter:image" content="${escape(data.ogImage)}">
    <meta name="twitter:image:alt" content="${escape(data.documentTitle)}">

    <!-- Fonts & Icons -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0,0" />

    <!-- External stylesheet -->
    <link rel="stylesheet" href="../css/style.css">
    <link rel="stylesheet" href="../css/products-en.css">
${data.lateStyles ? '' : `${sectionStyles}\n`}
    <!-- Favicons & manifest -->
    <link rel="icon" type="image/x-icon" href="../images/favicon.ico">
    <link rel="icon" type="image/png" sizes="32x32" href="../images/favicon-32x32.png">
    <link rel="icon" type="image/png" sizes="16x16" href="../images/favicon-16x16.png">
    <link rel="apple-touch-icon" sizes="180x180" href="../images/apple-touch-icon.png">
    <link rel="manifest" href="../site.webmanifest">
    <meta name="theme-color" content="#FEDD00">

    <!-- Structured Data -->
${data.structuredData.map(jsonLd).join('\n')}
${data.lateStyles ? `${sectionStyles}\n` : ''}    <link rel="stylesheet" href="../css/blog-card.css">
${alternates.map(([language, href]) => `    <link rel="alternate" hreflang="${escape(language)}" href="${escape(href)}">`).join('\n')}
    <link rel="canonical" href="${escape(canonical)}">
</head>

<body class="home-page">
    <!-- Google Tag Manager (noscript) -->
    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-TP4GDHX4" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
    <!-- End Google Tag Manager (noscript) -->
    <include src="components/header.html"></include>

    <!-- 英雄区 -->
    <section id="home" class="hero">
        <div class="container">
            <div class="hero-grid">
                <div class="hero-content">
                    <p class="home-eyebrow">${escape(hero.eyebrow)}</p>
                    <h1>${escape(hero.title)}<br><span>${escape(hero.accent)}</span></h1>
                    <p class="hero-description">${escape(hero.description)}</p>
                    ${hero.puzzle ? `<a href="puzzle.html" class="hero-future">${escape(hero.puzzle)}</a>` : ''}
                </div>
                <figure class="hero-img">
                    <span class="hero-image-label">${escape(hero.imageLabel)}</span>
                    <img src="/product-images/supuzz-coral-reef-l3-hero.webp" alt="${escape(hero.imageAlt)}" fetchpriority="high" loading="eager" width="1200" height="1016">
                    <figcaption><span>${escape(hero.collection)}</span><strong>${escape(hero.caption)}</strong><span class="hero-image-spark" aria-hidden="true">✳</span></figcaption>
                </figure>
            </div>
            <div class="hero-worlds"><span>${escape(hero.worlds)}</span><div>${worldLinks.map(([href, label]) => `<a href="${escape(href)}">${escape(label)} <span aria-hidden="true">↗</span></a>`).join('')}</div></div>
        </div>
    </section>

    <!-- Localized product collection: generated by scripts/build-products.js -->
      <section id="products" class="section product-collection" aria-labelledby="products-title">
        <div class="container"></div>
      </section>
      <!-- End Localized product collection -->

    <!-- Customer reviews: generated by scripts/build-customer-reviews.js -->
    <section class="section customer-reviews" aria-labelledby="customer-reviews-title">
    </section>
    <!-- End customer reviews -->

    <!-- Homepage journal: generated by scripts/build-home-journal.js -->
    <section class="home-journal" id="journal" aria-labelledby="journal-title">
    </section>
    <!-- End homepage journal -->

    <include src="components/footer.html"></include>

    <!-- JavaScript 逻辑 -->
    ${analytics}
    <script type="module" src="/js/products-en.js"></script>
    <script type="module" src="/js/customer-reviews.js"></script>
</body>

</html>
`;
};
