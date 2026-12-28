import { describe, expect, it } from 'vitest';
import { RAD, SCHILDER } from '../src/content/karten';

for (const [name, K] of [['Rad', RAD], ['Schilder', SCHILDER]] as const) describe(`Karten: ${name}`, () => {
  it('zehn Karten, gleich oft Ja und Nein, nie dreimal dasselbe', () => {
    expect(K.length).toBe(10); expect(K.filter((k) => k.geht).length).toBe(5); expect(new Set(K.map((k) => k.bild)).size).toBe(10);
    for (let i = 2; i < K.length; i++) expect(new Set(K.slice(i - 2, i + 1).map((k) => k.geht)).size, K[i].lage).toBe(2);
  });
  it('Antwort und Urteil widersprechen sich nie', () => { for (const k of K) expect(/verboten|gesperrt|^Nur zu Fuß/i.test(k.antwort), k.lage).toBe(!k.geht); });
  it('jede Karte nennt ihre Quelle', () => { for (const k of K) expect(k.quelle).toMatch(/^§ \d+ .*StV(O|ZO)/); });
  it('Texte bleiben kurz und ruhig', () => { for (const k of K) for (const s of `${k.lage} ${k.warum}`.split(/(?<=\.)\s/)) { expect(s.split(/\s+/).length, s).toBeLessThanOrEqual(12); expect(s).not.toContain('!'); } });
});
it('die Schilderfrage verrät die Bedeutung nicht', () => { for (const k of SCHILDER) expect(k.lage).not.toMatch(/verboten|gesperrt|erlaubt|Einbahn|Fahrradstraße|Fußgänger|Gehweg/i); });
