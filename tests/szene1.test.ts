import { describe, expect, it } from 'vitest';
import { SCENE as S } from '../src/sim/scene';
import { RULES, rule } from '../src/content/rules';
import { DIM } from '../src/sim/scene';
import { type State, DT, carPose, carRect, driverSees, eye, finalLuft, gazeAt, hit, over, reacting, riderHead, riderRect, sTurnStart, start, step, tooLate, walkerRect, walkerY } from '../src/sim/world';
import { bearing, overlap } from '../src/sim/geom';

type Play = (s: State) => boolean; // true = bremsen
function run(play: Play, from = start(), max = 90) {
  const log = [from];
  let s = from;
  while (!over(s) && s.t < from.t + max) {
    const b = play(s);
    if (tooLate(s, b)) return { end: s, log, frozen: true };
    s = step(s, b); log.push(s);
    if (hit(s)) throw new Error('Aufprall ohne Stopp davor');
    const mika = { ...riderRect(s.my), len: DIM.rad.len };
    if (s.going && overlap(carRect(s.cs), mika)) throw new Error('Sie fährt Mika an');
    if (s.my - s.ry < 2.2) throw new Error('Mika und du stoßen zusammen');
    if (s.going) S.walkers.forEach((w, i) => { if (overlap(carRect(s.cs), { x: w.x, y: walkerY(s.t, i), h: 0, len: 0.8, wid: 0.8 })) throw new Error(`Sie fährt Passant ${i} an`); });
    if (overlap(walkerRect(s), riderRect(s.ry)) || overlap(walkerRect(s), mika)) throw new Error('Jemand auf dem Radweg wird angefahren');
  }
  return { end: s, log, frozen: false };
}
const roll: Play = () => false;
const back = (r: { log: State[] }, sec: number): State => ({ ...r.log[r.log.length - 1 - Math.round(sec / DT)], free: true });

describe('Szene 1', () => {
  it('wer nur rollt, landet nach gut zwanzig Sekunden im Stopp', () => {
    const r = run(roll);
    expect(r.frozen).toBe(true);
    expect(r.end.t).toBeGreaterThan(20);
    expect(r.end.t).toBeLessThan(28);
  });

  for (const [von, bis] of [[-117, -53], [-53, -37], [-36, -20]]) it(`grundloses Bremsen weit vorher löst nichts (${von} bis ${bis} m): Die Situation kommt trotzdem`, () => {
    for (let y = von; y <= bis; y += y < -52 ? 4 : 1) for (const len of [0.2, 0.6, 1.5, 4]) {
      let at = -1;
      const r = run((s) => { if (s.ry < y) return false; if (at < 0) at = s.t; return s.t - at < len; });
      expect(r.frozen, `gebremst bei ${y} m, ${len} s lang`).toBe(true);
    }
  });

  it('wer langsam macht, lässt die Person über den Radweg', () => {
    const { log } = run((s) => s.ry > -101 && s.px < S.cross.to - 0.4);
    const s = log.find((k) => k.ry > S.cross.y)!;
    expect(s.px).toBeGreaterThan(7.2);
  });

  it('wer über den Radweg will, kommt heran, wartet kurz und geht dann weiter', () => {
    const { log } = run(roll), P = S.cross, here = log.findIndex((k) => k.px >= P.from), go = log.findIndex((k) => k.px > P.from);
    expect(log[here].ry).toBeLessThan(P.y - 10);  // steht schon am Rand, bevor du da bist
    expect((go - here) * DT).toBeLessThan(4.5);
    expect(log.find((k) => k.py > 3)!.ry).toBeLessThan(P.y + 40);
  });

  it('sie lässt Mika durch, kurz bevor es dich trifft', () => {
    const { end, log } = run(roll);
    expect(end.my).toBeGreaterThan(7);
    const s = log.find((k) => k.going && k.cs > sTurnStart - 3)!, c = carPose(s.cs);
    expect(Math.abs(bearing(eye(s.cs), c.h + gazeAt(s.cs), riderHead(s.my)))).toBeLessThan(S.car.gaze);
  });

  it('rechts quert niemand die Einmündung, in die sie abbiegt', () => {
    S.walkers.forEach((w, i) => { if (w.x > 0) for (let t = 0; t < 180; t += 0.5) { const y = walkerY(t, i); expect(y < S.side.from - 2 || y > S.side.to + 2, `Passant ${i} nach ${t} s`).toBe(true); } });
  });

  it('sie sieht dich bis zum Stopp wirklich nicht', () => {
    const { log } = run(roll);
    let now = 0, longest = 0;
    for (const s of log) { now = driverSees(s) ? now + DT : 0; longest = Math.max(longest, now); }
    expect(longest).toBeLessThan(0.4);
    expect(log.filter((s) => s.cs > sTurnStart + S.car.glance[0]).some(driverSees)).toBe(false);
  });

  it('mit einem Schulterblick hätte sie dich gesehen: rechts neben ihr, nicht verdeckt', () => {
    const { end } = run(roll), c = carPose(end.cs);
    const b = bearing(eye(end.cs), c.h, riderHead(end.ry));
    expect(b).toBeGreaterThan(gazeAt(end.cs) + S.car.gaze);
    expect(b).toBeLessThan(1.75);
  });

  it('nach dem Zurückziehen reicht Bremsen, und das Ergebnis kommt sofort', () => {
    const r = run(roll);
    for (const sec of [1.6, 2, 3, 4, S.rewind]) {
      const q = run((s) => s.going && s.turn && s.cOut < 0, back(r, sec));
      expect(q.frozen, `${sec} s vorher`).toBe(false);
      expect(finalLuft(q.end), `${sec} s vorher`).toBeGreaterThanOrEqual(S.good);
      expect(q.end.t - q.end.cOut).toBeLessThan(0.6);
    }
  });

  it('wer grundlos bremst und zufällig durchkommt, hat nicht reagiert', () => {
    let lucky = 0;
    for (let y = -20; y <= -16.5; y += 0.5) for (const len of [0.8, 1.3, 2]) {
      let at = -1, reacted = false;
      const r = run((s) => { const b = s.ry >= y && (at < 0 ? ((at = s.t), true) : s.t - at < len); if (reacting(s, b)) reacted = true; return b; });
      if (!r.frozen && r.end.n > 0) { lucky++; expect(reacted, `${y} m, ${len} s`).toBe(false); }
    }
    expect(lucky).toBeGreaterThan(0);
  });

  it('gleiche Eingabe, gleiches Ergebnis', () => { expect(run(roll).end).toEqual(run(roll).end); });

  it('kein Aufprall ohne Stopp, egal wo und wie lange man bremst', () => {
    for (let y = -18; y < 8; y += 0.5) for (const len of [0.3, 1, 2.5]) {
      let at = -1;
      run((s) => { if (s.ry < y) return false; if (at < 0) at = s.t; return s.t - at < len; });
    }
  });
});

describe('Regeln', () => {
  it('haben Quelle, Datum und kurze Sätze', () => {
    for (const r of RULES) {
      expect(r.link).toMatch(/^https:\/\/www\.(gesetze-im-internet|recht\.bund)\.de\//);
      expect(r.geprueft).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(r.satz.split(' ').length).toBeLessThanOrEqual(12);
      expect(r.satz + r.warum.join()).not.toContain('!');
    }
    expect(rule('rechtsabbieger', '2027-03-01').quelle).toContain('§ 9');
  });
});
