import { describe, expect, it } from 'vitest';
import { DIM, SCENE as S } from '../src/sim/scene';
import { parkedRects, start } from '../src/sim/world';
import { inGap, roadRect, roadSees, walkPose, walkRect, wIn } from '../src/sim/fuss';
import { overlap } from '../src/sim/geom';
import { ALLE } from '../src/content/fahrten';
import { FRAGEN, FRAGEN_FUSS } from '../src/content/gespraech';
import { RULES } from '../src/content/rules';
import { type Play, los, run } from './katalog';

it('jede Fahrt wird nach dem Katalog geprüft', () => { const da = Object.keys(import.meta.glob('./katalog-*.test.ts')); for (const k of ALLE) expect(da).toContain(`./katalog-${k}.test.ts`); });

describe('Zu Fuß', () => {
  const r = run(los, start('luecke')), edge: Play = (s) => s.w > 14.3;   // in der Lücke, nicht schon davor

  it('sie kann dich erst sehen, wenn es zu spät ist', () => {
    const i = r.log.findIndex((s) => s.going && inGap(s.w) && s.w > wIn - 0.9 && roadSees(s, 0)), s = r.log[i < 0 ? r.log.length - 1 : i];
    const d = walkPose(s.w).y - roadRect(s, 0).y - DIM.kombi.len / 2;
    expect(d, 'Meter bis zu dir, steht so im Warum').toBeLessThan(10);
    const F = S.fuss.car, halt = F.v * F.react + F.v ** 2 / (2 * F.dec);
    expect(halt).toBeGreaterThan(18); expect(halt).toBeLessThan(22); expect(F.v * 3.6).toBeGreaterThan(40); expect(F.v * 3.6).toBeLessThan(45);
  });
  it('an der Kante warten, beide Autos vorbeilassen, dann gehen: sauber', () => {
    let frei = false;
    const q = run((s) => { if (s.n >= 0 && !s.going) frei = true; return edge(s) && !frei; }, start('luecke'));
    expect(q.frozen).toBe(false); expect(q.end.air).toBeGreaterThan(S.good); expect(q.end.t).toBeLessThan(35);
    expect(q.log.some((s) => s.wv < 0.01 && s.t > 9 && walkPose(s.w).x > S.lane + DIM.kombi.wid / 2 + 0.4)).toBe(true);
  });
  it('nur das erste Auto abwarten reicht nicht', () => {
    const q = run((s) => edge(s) && (s.n < 0 || (s.going && roadRect(s, 0).y < S.fuss.gapY + 3)), start('luecke'));
    expect(q.frozen || q.end.air < S.good).toBe(true);
  });
  it('du gehst durch kein Auto, und am Ende stehst du nicht auf der Fahrbahn', () => {
    const q = run(los, start('frei'));
    for (const s of q.log) for (const p of parkedRects) expect(overlap(p, walkRect(s.w))).toBe(false);
    expect(walkPose(q.end.w).x).toBeLessThan(-3.38);
  });
});

it('Gespräche: kurz, trocken, ohne Ausrufezeichen', () => {
  for (const f of [...FRAGEN, ...FRAGEN_FUSS.flat()]) { expect(f.frage.split(' ').length).toBeLessThanOrEqual(8); expect([f.frage, ...f.antworten, ...f.reaktion].join()).not.toContain('!'); }
  expect(new Set(RULES.map((r) => r.id + r.giltAb)).size).toBe(RULES.length);
});
