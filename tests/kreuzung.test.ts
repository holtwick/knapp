import { describe, expect, it } from 'vitest';
import { FREEZE, type Kreuzung, type Lage, type Teil, fertig, frei, gut, koerper, kreuzt, neueKreuzung, neueLage, schicke, stand, treffen, vorrang, wartende, weiter } from '../src/sim/kreuzung';
import { overlap } from '../src/sim/geom';

const wuerfel = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const t = (arm: number, ziel: Teil['ziel'] = 'gerade', art: Teil['art'] = 'auto') => ({ arm, ziel, art, farbe: 0 }) as Teil;
const heil = (l: Lage) => { const T = l.k.teile; for (let i = 0; i < T.length; i++) for (let j = 0; j < i; j++) if (overlap(koerper(T[i], stand(l, i)), koerper(T[j], stand(l, j)))) throw new Error(`Aufprall bei ${l.t.toFixed(1)}: ${JSON.stringify(l.k)}`); };
const w = wuerfel(5), RUNDEN: [number, Kreuzung][] = Array.from({ length: 72 }, (_, i) => [i % 12, neueKreuzung(i % 12, w)]);

describe('Ampel aus: wer zuerst fährt', () => {
  it('ohne Schild: rechts vor links, von jeder Seite', () => { for (const a of [0, 1, 2, 3]) { expect(vorrang(t((a + 3) % 4), t(a), 'keine')).toBe('rechts'); expect(vorrang(t(a), t((a + 3) % 4), 'keine')).toBeNull(); } });
  it('das Schild schlägt rechts vor links', () => { expect(vorrang(t(0), t(3), 'laengs')).toBe('schild'); expect(vorrang(t(3), t(0), 'laengs')).toBeNull(); expect(vorrang(t(3), t(0), 'quer')).toBe('schild'); });
  it('wer links abbiegt, wartet auf Gegenverkehr, auch auf der Vorfahrtstraße', () => { for (const m of ['keine', 'laengs'] as const) { expect(vorrang(t(2), t(0, 'links'), m)).toBe('gegen'); expect(vorrang(t(2, 'rechts'), t(0, 'links'), m)).toBe('gegen'); expect(vorrang(t(0, 'links'), t(2), m)).toBeNull(); } });
  it('das Rad geradeaus vor dem Auto, das rechts abbiegt', () => { expect(vorrang(t(0, 'gerade', 'rad'), t(0, 'rechts'), 'keine')).toBe('rad'); expect(vorrang(t(0, 'gerade', 'rad'), t(0), 'keine')).toBeNull(); });
  it('Blaulicht vor allen', () => { expect(vorrang(t(1, 'links', 'rettung'), t(0), 'laengs')).toBe('blau'); expect(vorrang(t(0), t(1, 'links', 'rettung'), 'laengs')).toBeNull(); });
  it('wer sich nicht in die Quere kommt, muss auch nicht warten', () => { expect(kreuzt(t(0), t(2))).toBe(false); expect(vorrang(t(3, 'rechts'), t(0), 'keine')).not.toBeNull(); expect(kreuzt(t(0, 'rechts'), t(2, 'rechts'))).toBe(false); });
});
describe('Ampel aus: Runden', () => {
  it('jede Runde ist eindeutig, lösbar und hat einen falschen Tipp', () => { for (const [n, k] of RUNDEN) { expect(gut(k), `Runde ${n}`).toBe(true); expect(k.teile.length).toBeLessThanOrEqual(5); } });
  it('was neu ist, kommt der Reihe nach dazu', () => {
    const hat = (n: number, g: string) => RUNDEN.filter(([m]) => m === n).every(([, k]) => k.teile.some((a) => k.teile.some((b) => vorrang(a, b, k.muster) === g)));
    for (const [n, g] of [[0, 'rechts'], [1, 'rechts'], [2, 'gegen'], [3, 'schild'], [4, 'rad'], [5, 'schild'], [6, 'blau']] as const) expect(hat(n, g), `${n} ${g}`).toBe(true);
    for (const [n, k] of RUNDEN) if (n < 3) expect(k.muster).toBe('keine');
  });
  it('wer an der Linie wartet, steht niemandem im Weg', () => { for (const [, k] of RUNDEN) for (const a of k.teile) for (const b of k.teile) if (a !== b) for (let s = 0; s < 30; s += 0.4) expect(overlap(koerper(a, s), koerper(b, 0)), JSON.stringify([a, b])).toBe(false); });
  it('richtig getippt geht es immer ohne Berührung auf, auch bei schnellem Tippen', () => {
    for (const pause of [0, 1.1]) for (const [n, k] of RUNDEN) {
      const l = neueLage(k); let warte = 0;
      while (!fertig(l) && l.t < 60) { const f = frei(k, wartende(l)); if (f.length && l.t >= warte) { expect(schicke(l, f[0])).toBe('los'); warte = l.t + pause; } weiter(l, 1 / 20); heil(l); }
      expect(fertig(l), `Runde ${n}`).toBe(true); expect(l.t).toBeLessThan(34);
    }
  });
  it('jeder falsche Tipp endet im Stopp, nie im Aufprall, und nennt, wer zuerst dran war', () => {
    let zahl = 0;
    for (const [n, k] of RUNDEN) for (let i = 0; i < k.teile.length; i++) for (const schon of [0, 1]) {
      const l = neueLage(k); if (schon) { const f = frei(k, wartende(l)); if (f[0] === i) continue; schicke(l, f[0]); weiter(l, 0.4); }
      const da = wartende(l); if (frei(k, da).includes(i)) continue;
      expect(schicke(l, i)).toBe('falsch'); zahl++; const S = l.stopp!; expect(vorrang(k.teile[S.j], k.teile[i], k.muster)).toBe(S.grund); if (da.some((j) => vorrang(k.teile[j], k.teile[i], k.muster) === 'blau')) expect(S.grund).toBe('blau');
      while (!weiter(l, 1 / 60)) heil(l); heil(l); expect(l.t, `Runde ${n}`).toBeLessThan(12);
      const nach = treffen(k.teile[i], l.start[i], k.teile[S.j], l.start[S.j]) - l.t; expect(nach).toBeGreaterThan(FREEZE - 0.03); expect(nach).toBeLessThan(FREEZE + 0.03);
    }
    expect(zahl).toBeGreaterThan(80);
  });
});
