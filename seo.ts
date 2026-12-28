// Alles für Suchmaschinen, KI-Suche und Linkvorschau. Vite hängt es beim Build an, siehe vite.config.ts.
import type { Plugin } from 'vite';
import { GEPRUEFT, KARTEN, QUELLE } from './src/content/maerz';
import { LINKS, RECHTSSEITE, RECHTSTEXT } from './recht';

/** Erst nach der Freigabe auf true: Dann entfällt noindex, und robots.txt, sitemap.xml und llms.txt kommen dazu. */
export const FREIGABE = false;
/** Endgültige Adresse, mit Schrägstrich am Ende. */
export const SEITE = 'https://knapp.holtwick.de/';
export const REGELSEITE = 'scooter-regeln.html';

const TITEL = 'Knapp. Verkehrsspiel mit Rad, E-Scooter und zu Fuß';
const TEXT = 'Browserspiel für 10- bis 16-Jährige: mit Rad, E-Scooter und zu Fuß durch die Stadt, Gefahren früh erkennen, die Zeit zurückdrehen. Kostenlos und ohne Konto.';
const REGELTITEL = 'E-Scooter: neue Regeln ab 1. März 2027';
const REGELTEXT = 'Was sich am 1. März 2027 für E-Scooter ändert und was verboten bleibt: Gehweg, Radweg, Einbahnstraße, grüner Pfeil, Handy, zu zweit fahren. Mit Bußgeldern und Paragrafen.';

/** Besucherzählung mit Plausible, auf beiden Seiten gleich. Was sie erfasst, steht in recht.ts. */
const PLAUSIBLE = `<!-- Privacy-friendly analytics by Plausible -->
<script async src="https://data.holtwick.de/js/pa-l9ffLewPLLpTdJYoA5voH.js"></script>
<script>
  window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};
  plausible.init()
</script>`;

const h = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const ld = (o: object) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>`;

const kopf = (titel: string, text: string, url: string) => `<title>${h(titel)}</title>
<meta name="description" content="${h(text)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Knapp">
<meta property="og:locale" content="de_DE">
<meta property="og:title" content="${h(titel)}">
<meta property="og:description" content="${h(text)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SEITE}vorschau.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Knapp. Ein Spiel über die Sekunde davor">
<meta name="twitter:card" content="summary_large_image">`;

const SPIEL = ld({
  '@type': ['VideoGame', 'WebApplication'], name: 'Knapp', url: SEITE, description: TEXT, image: `${SEITE}vorschau.jpg`, inLanguage: 'de',
  applicationCategory: 'GameApplication', operatingSystem: 'Any', browserRequirements: 'JavaScript und WebGL', gamePlatform: 'Webbrowser', playMode: 'SinglePlayer',
  isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  audience: { '@type': 'PeopleAudience', suggestedMinAge: 10, suggestedMaxAge: 16 },
});

/** Titel, Vorschau und strukturierte Daten für index.html. noindex steht dort fest und fällt nur mit der Freigabe weg. */
export const startseite = (html: string, frei = FREIGABE) => {
  const mit = html.replace('<!--seo-->', () => `${kopf(TITEL, TEXT, SEITE)}\n${SPIEL}`);
  return frei ? mit.replace('<meta name="robots" content="noindex">', '<meta name="robots" content="max-image-preview:large">') : mit;
};

const STIL = `<style>
body { margin: 0; background: #1e2124; color: #f2efe8; font: 17px/1.5 system-ui, sans-serif; }
main { max-width: 640px; margin: auto; padding: 32px 20px 56px; }
h1 { font-size: 34px; line-height: 1.15; margin: 0 0 16px; }
h2 { font-size: 21px; line-height: 1.3; margin: 0 0 8px; }
section { border-top: 1px solid #f2efe833; padding: 22px 0; }
dl { display: grid; grid-template-columns: max-content 1fr; gap: 2px 16px; margin: 0 0 8px; }
dd { margin: 0; font-weight: 700; }
p { margin: 0 0 12px; }
section p, small { margin: 0; }
a { color: #ffc20e; }
</style>`;

/** Die Karten aus maerz.ts als Seite, die ohne Skript lesbar ist. */
export const regelseite = (frei = FREIGABE) => `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="${frei ? 'max-image-preview:large' : 'noindex'}">
<meta name="theme-color" content="#1e2124">
${kopf(REGELTITEL, REGELTEXT, SEITE + REGELSEITE)}
<link rel="icon" href="./icon.svg" type="image/svg+xml">
${ld({ '@type': 'WebPage', name: REGELTITEL, description: REGELTEXT, url: SEITE + REGELSEITE, inLanguage: 'de', dateModified: GEPRUEFT.split('.').reverse().join('-'), citation: QUELLE, isPartOf: { '@type': 'WebSite', name: 'Knapp', url: SEITE } })}
${STIL}
${PLAUSIBLE}
</head>
<body>
<main>
<h1>${REGELTITEL}</h1>
<p>Ab dem 1. März 2027 dürfen E-Scooter nebeneinander fahren, wenn sie niemanden behindern, und Schilder mit Fahrrad gelten auch für sie. Auf dem Gehweg bleibt das Fahren ohne ein solches Schild verboten und kostet 25 € statt 15 €. Das Mindestalter bleibt 14.</p>
${KARTEN.map((k) => `<section>
<h2>${h(k.lage)}</h2>
<dl><dt>Bis 28. Februar 2027</dt><dd>${h(k.vorher)}</dd><dt>Ab 1. März 2027</dt><dd>${h(k.nachher)}</dd></dl>
<p>${h(k.warum)} <small>(${h(k.quelle)})</small></p>
</section>`).join('\n')}
<section>
<p>Quelle: <a href="${QUELLE}">Bundesgesetzblatt 2026 I Nr. 32</a>, nachgelesen am ${GEPRUEFT}. Beträge sind Regelsätze. Ersetzt keine Rechtsberatung.</p>
</section>
<p><a href="./">Knapp spielen</a>, ein kostenloses Browserspiel über Rad, E-Scooter und Wege zu Fuß. Die Karten gibt es dort auch als <a href="./?scooter">Quiz</a>.</p>
<p>${LINKS}</p>
</main>
</body>
</html>
`;

/** Impressum und Datenschutz. Bleibt auch nach der Freigabe auf noindex und zählt keine Besuche. */
export const rechtsseite = () => `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#1e2124">
<title>Impressum und Datenschutz | Knapp</title>
<link rel="icon" href="./icon.svg" type="image/svg+xml">
${STIL}
<style>section p { margin: 0 0 12px; } h2 { margin-top: 24px; }</style>
</head>
<body>
<main>
${RECHTSTEXT}
</main>
</body>
</html>
`;

export const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${SEITE}sitemap.xml\n`;
export const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[SEITE, SEITE + REGELSEITE].map((u) => `<url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`;
export const llms = () => `# Knapp

> ${TEXT}

Jede Szene zeigt eine Gefahr im Straßenverkehr in Deutschland. Vor dem Aufprall bleibt die Zeit stehen, dann läuft dieselbe Sekunde aus der Sicht der anderen Person. Danach lässt sich die Zeit zurückdrehen und die Stelle neu lösen. Jede Regel im Spiel nennt ihren Paragrafen. Der Spielstand bleibt auf dem Gerät.

## Seiten

- [Spiel](${SEITE}): läuft im Browser, braucht JavaScript und WebGL
- [${REGELTITEL}](${SEITE}${REGELSEITE}): ${REGELTEXT}

## E-Scooter in Deutschland, Änderungen am 1. März 2027

${KARTEN.map((k) => `- ${k.lage} Bis 28. Februar 2027: ${k.vorher}. Ab 1. März 2027: ${k.nachher}. ${k.warum} (${k.quelle})`).join('\n')}

Quelle: [Bundesgesetzblatt 2026 I Nr. 32](${QUELLE}), nachgelesen am ${GEPRUEFT}. Beträge sind Regelsätze.
`;

export const seo = (): Plugin => ({
  name: 'seo',
  // Der Dev-Server zählt nicht mit, auch nicht beim Testen vom Handy im WLAN.
  transformIndexHtml: (html, ctx) => startseite(ctx.server ? html : html.replace('</head>', () => `${PLAUSIBLE}\n</head>`)),
  generateBundle() {
    const datei = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source });
    datei(REGELSEITE, regelseite()); datei(RECHTSSEITE, rechtsseite());
    if (!FREIGABE) return;
    datei('robots.txt', robots()); datei('sitemap.xml', sitemap()); datei('llms.txt', llms());
  },
});
