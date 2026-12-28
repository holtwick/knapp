import { describe, expect, it } from 'vitest';
import { ROLLEND, SZENEN, reihe, WEGE, ablauf, duell, duellPaar, uhr } from '../src/content/wege';
import { ALLE } from '../src/content/fahrten';
import { AB, FARBEN, TEILE, farbwerte } from '../src/content/farben';
import { SPIELE, anzahl, fehlt, lies, trageEin, wegFrei } from '../src/stand';

const wuerfel = (seed = 7) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
describe('Wege', () => {
  it('der erste Schulweg ist immer gleich, danach wechselt er', () => {
    expect(ablauf('schule', true).map((f) => f.kind)).toEqual(['tuer', 'ruhig', 'abbieger', 'luecke']);
    const r = wuerfel(); expect(new Set(Array.from({ length: 60 }, () => ablauf('schule', false, r).map((f) => f.kind).join())).size).toBeGreaterThan(8);
  });
  it('jeder Weg hat genug Strecken, mindestens zwei Gefahren, nie dreimal dasselbe und nie zweimal dieselbe Stelle', () => {
    const r = wuerfel(3);
    for (const w of WEGE) for (let i = 0; i < 200; i++) {
      const a = ablauf(w.id, false, r); expect(a.length).toBe(w.strecken);
      expect(a.filter((f) => SZENEN[f.kind].bild === 'gefahr').length).toBeGreaterThanOrEqual(2);
      a.forEach((f, k) => { if (k) expect(f.spot).not.toBe(a[k - 1].spot); if (k > 1) expect(new Set(a.slice(k - 2, k + 1).map((q) => q.kind)).size).toBeGreaterThan(1); });
    }
  });
  it('ein ruhiger Weg ist möglich, aber nie sicher: Ruhige Strecken gibt es auf jedem Weg außer dem letzten', () => {
    const r = wuerfel(5); for (const w of WEGE.filter((q) => q.id !== 'finale')) expect(Array.from({ length: 50 }, () => ablauf(w.id, false, r)).flat().some((f) => SZENEN[f.kind].bild === 'ruhig')).toBe(true);
  });
  it('die Galerie zeigt jede Szene genau einmal, Gefahren zuerst', () => { const g = reihe(ALLE); expect([...g].sort()).toEqual([...ALLE].sort()); expect(g.map((k) => SZENEN[k].bild).join()).toMatch(/^(gefahr,)+(ruhig,?)+$/); });
  it('die Uhr läuft mit', () => { expect(uhr(WEGE[0])).toBe('Mo 7:42'); expect(uhr(WEGE[0], 3)).toBe('Mo 7:48'); });
  it('im Duell bekommen beide dieselben Gefahren', () => {
    const r = wuerfel(9); const paare = new Set(Array.from({ length: 300 }, () => duellPaar(r).join())); expect(paare.size).toBe((ROLLEND.length * (ROLLEND.length - 1)) / 2);
    for (const p of paare) {
      const mit = ROLLEND.filter((k) => p.split(',').includes(k)); expect(mit.length).toBe(2);
      const alle = new Set<string>(); for (let i = 0; i < 80; i++) { const d = duell(mit, r).map((f) => f.kind); expect([...d].sort()).toEqual([...mit, 'luecke'].sort()); alle.add(d.join()); }
      expect(alle.size).toBe(6);
    }
  });
  it('jede Szene kommt auf einem Weg vor, nur Jonas auf keinem', () => { const r = wuerfel(11), da = new Set(WEGE.flatMap((w) => Array.from({ length: 200 }, () => ablauf(w.id, false, r)).flat().map((f) => f.kind))); expect(ALLE.filter((k) => !da.has(k))).toEqual(['jonas']); });
});
describe('Spielstand', () => {
  it('verkraftet Unsinn und leere Geräte', () => { for (const t of [null, '', '{', '5', '{"ziele":3,"wahl":{"rad":99},"erlebt":["x"]}']) { const s = lies(t, null); expect(anzahl(s)).toBe(0); expect(s.erlebt).toEqual([]); expect(s.wahl.rad).toBe(0); } });
  it('übernimmt, was vor den Wegen gespielt wurde', () => { expect(lies(null, '{"n":3,"frage":9,"letzte":[{"kind":"tuer","spot":1}]}').erlebt.sort()).toEqual(['abbieger', 'ruhig', 'tuer']); });
  it('schaltet der Reihe nach frei und nennt es genau einmal', () => {
    const s = lies(null, null); expect(wegFrei(s, 'training')).toBe(false); expect(fehlt(s, 'crash')).toBe(SPIELE.crash);
    expect(trageEin(s, 'schule', [true, false, false])).toEqual(['Zum Training', 'Crashtest', 'Neue Farben']);
    expect(trageEin(s, 'schule', [true, false, false])).toEqual([]);
    expect(trageEin(s, 'schule', [true, true, false])).toEqual(['Seitenwechsel']);
    expect(lies(JSON.stringify(s), null)).toEqual(s);
  });
  it('die Frisur bleibt gemerkt, Unsinn zählt als nicht gewählt', () => { expect(lies('{"haar":2,"haarfarbe":5,"haut":4}', null)).toMatchObject({ haar: 2, haarfarbe: 5, haut: 4 }); expect(lies('{"haut":6}', null).haut).toBe(-1); expect(lies('{"haarfarbe":9}', null).haarfarbe).toBe(-1); for (const t of [null, '{"haar":7}', '{"haar":"x"}']) expect(lies(t, null).haar).toBe(-1); });
  it('am Anfang trägst du die gewohnten Farben', () => { expect(farbwerte(lies(null, null).wahl)).toEqual({ rucksack: 0xffc20e, helm: 0xeeebe2, jacke: 0x2f4a60, rad: 0xe2e3e2 }); });
  it('alle Farben sind mit neun Zielen erreichbar', () => { expect(Math.max(...AB)).toBeLessThanOrEqual(WEGE.length * 3); for (const t of TEILE) expect(FARBEN[t].farben.length).toBe(AB.length); expect(ALLE.every((k) => SZENEN[k])).toBe(true); });
});
