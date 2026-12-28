import { expect, test } from 'vitest';
import { KARTEN } from '../src/content/maerz';
import datei from '../index.html?raw';
import { REGELSEITE, SEITE, llms, rechtsseite, regelseite, sitemap, startseite } from '../seo';

const html = datei;

test('Vor der Freigabe bleibt noindex stehen, danach fällt es weg', () => {
  for (const s of [startseite(html, false), regelseite(false)]) expect(s).toContain('content="noindex"');
  for (const s of [startseite(html, true), regelseite(true)]) expect(s).not.toContain('noindex');
});

test('Startseite hat einen Titel, eine Adresse und gültige strukturierte Daten', () => {
  const s = startseite(html);
  expect(s.match(/<title>/g)).toHaveLength(1);
  expect(s).toContain(`<link rel="canonical" href="${SEITE}">`);
  expect(JSON.parse(/ld\+json">(.*?)<\/script>/.exec(s)![1]).name).toBe('Knapp');
});

test('Regelseite und llms.txt enthalten jede Karte in beiden Fassungen', () => {
  for (const s of [regelseite(), llms()]) for (const k of KARTEN) for (const t of [k.lage, k.vorher, k.nachher, k.quelle]) expect(s).toContain(t);
  expect(sitemap()).toContain(SEITE + REGELSEITE);
});

test('Impressum und Datenschutz sind von jeder Seite aus erreichbar', () => {
  for (const id of ['impressum', 'datenschutz']) {
    expect(rechtsseite()).toContain(`id="${id}"`);
    for (const s of [startseite(html), regelseite()]) expect(s).toContain(`rechtliches.html#${id}`);
  }
});
