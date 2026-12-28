import { describe, expect, it } from 'vitest';
import { type Versuch, MODELL, fertig, mitte, neuerLauf, rechne, schritt } from '../src/sim/crash';
import { KANTE, type Runde, fahre, geschafft, neueRunde, SCHULTER, trifft, zuSpaet } from '../src/sim/seite';
import { DT, carPose, eye, sTurnStart, zone } from '../src/sim/world';
import { bearing } from '../src/sim/geom';

const wuerfel = (seed = 7) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
describe('Crashtest', () => {
  const v = (kmh: number, handy = false, nass = false): Versuch => ({ kmh, handy, nass });
  const grenze = (h: boolean, n: boolean) => { let g = 0; for (let k = 20; k <= 70; k += 5) if (rechne(v(k, h, n)).steht) g = k; return g; };
  it('die Grenzen: trocken 40, nass 35, mit Handy 25', () => { expect(grenze(false, false)).toBe(40); expect(grenze(false, true)).toBe(35); expect(grenze(true, false)).toBe(25); });
  it('die Bewegung hält sich an die Rechnung', () => {
    for (const q of [v(30), v(40), v(45), v(50, true), v(60, false, true), v(70)]) {
      const l = neuerLauf(q), r = rechne(q); let beim = -1;
      while (!fertig(l) && l.t < 30) { const vor = l.v; schritt(l); if (l.getroffen >= 0 && beim < 0) beim = vor * 3.6; }
      expect(l.getroffen < 0, `${q.kmh}`).toBe(r.steht); expect(l.t).toBeLessThan(20);
      if (!r.steht) expect(Math.abs(beim - r.aufprall)).toBeLessThan(2.5); else expect(-0.35 - l.front).toBeCloseTo(r.rest, 0);
    }
  });
  it('der Dummy fliegt weiter, je schneller es war, bleibt heil und auf der Straße', () => {
    let vor = 0;
    for (const k of [45, 50, 60, 70]) {
      const l = neuerLauf(v(k)); while (!fertig(l) && l.t < 30) { schritt(l); for (const q of l.punkte) { expect(q.p.every(Number.isFinite)).toBe(true); expect(q.p[1]).toBeGreaterThan(0); expect(q.p[1]).toBeLessThan(12); } }
      const weit = mitte(l)[2]; expect(weit, `${k} km/h`).toBeGreaterThan(vor); vor = weit;
      const [a, b] = [l.punkte[0].p, l.punkte[3].p]; expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(1.1);
    }
    expect(MODELL.sicht).toBe(20);
  });
});

describe('Seitenwechsel', () => {
  const spiele = (k: Runde, brems: (k: Runde) => boolean) => { while (!geschafft(k) && k.t < 60) { const b = brems(k); if (zuSpaet(k, b)) return { ok: false, k }; k = fahre(k, b); if (trifft(k)) throw new Error('Aufprall ohne Stopp davor'); } return { ok: geschafft(k), k }; };
  it('wer nie bremst, scheitert in den meisten Runden', () => { const r = wuerfel(); let ok = 0; for (let i = 0; i < 100; i++) if (spiele(neueRunde(i % 12, r), () => false).ok) ok++; expect(ok).toBeLessThan(40); expect(ok).toBeGreaterThan(3); });
  const w = wuerfel(11), hundert = Array.from({ length: 100 }, (_, i) => neueRunde(i % 14, w));
  for (const ab of [0, 50]) it(`vor dem Radweg anhalten, schauen, warten, fahren: geht immer auf (Runden ab ${ab})`, () => {
    const halt = KANTE;
    for (let i = ab; i < ab + 50; i++) {
      const e = spiele(hundert[i], (k) => { const vorn = halt - 1.2 - k.cs; if (vorn < 0) return false; const kommt = k.raeder.some((q) => q.y - 0.9 < zone.to && q.y > zone.from - 26); return kommt && (k.cv ** 2) / 13 + 0.4 > vorn; });
      expect(e.ok, `Runde ${i}`).toBe(true); expect(e.k.t).toBeLessThan(25);
    }
  });
  it('der Schulterblick zeigt das Rad, solange du noch bremsen kannst', () => {
    const r = wuerfel(5); let geprueft = 0;
    for (let i = 0; i < 120; i++) {
      let k = neueRunde(0, r); const log = [k]; while (!geschafft(k) && !zuSpaet(k, false)) log.push(k = fahre(k, false));
      if (geschafft(k)) continue; geprueft++;
      // Von 1,6 bis 0,5 Sekunden vor dem Stopp: mindestens die halbe Zeit im Blickfeld (±26° im Hochformat)
      const teil = log.slice(-Math.round(1.6 / DT), -Math.round(0.5 / DT)), da = teil.filter((q) => Math.abs(bearing(eye(q.cs), carPose(q.cs).h, { x: 6.3, y: q.raeder[0].y }) - SCHULTER) < 0.44).length;
      expect(da / teil.length, `Runde ${i}`).toBeGreaterThan(0.5);
    }
    expect(geprueft).toBeGreaterThan(50);
    // Wartest du vor dem Radweg, siehst du ein Rad mindestens anderthalb Sekunden vorher kommen
    const s = KANTE - 1, w = bearing(eye(s), carPose(s).h, { x: 6.3, y: zone.from - 1.5 * 6.4 });
    expect(Math.abs(w - SCHULTER)).toBeLessThan(0.44);
  });
  it('die Runde beginnt weit genug vorher', () => { const k = neueRunde(0, wuerfel()); expect(carPose(k.cs).h).toBe(0); let t = 0, q = k; while (q.cs < sTurnStart) { q = fahre(q, false); t += DT; } expect(t).toBeGreaterThan(3.5); });
});
