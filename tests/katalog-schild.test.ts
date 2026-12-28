import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { siehst, szenario } from '../src/orte/motor';
import { fahr, nie, pruefeOrt, type Play } from './orte';

/** Wartet vor der Kreuzung, bis das Auto durch ist. */
const wartet: Play = (s) => s.o!.s > 75.4 && s.o!.a[0] < 86;
pruefeOrt('schild', { spots: [0, 1, 2], gut: [{ play: () => wartet }] });
it('das Schild steht fest, bevor das Auto zu sehen ist, und passt zur Gefahr', () => {
  for (const spot of [0, 1, 2]) {
    const sz = szenario({ kind: 'schild', spot }), r = fahr(nie, start('schild', spot)), i = r.log.findIndex((k) => k.o!.los[0] >= 0 && siehst(k, 0)), t = r.end.t - r.log[i].t;
    expect(t).toBeGreaterThan(0.9); expect(t).toBeLessThan(2.2); expect(sz.schilder!.find((q) => q.h === 0)!.nr).toBe('205'); expect(sz.schilder!.filter((q) => Math.abs(Math.cos(q.h)) < 0.1).map((q) => q.nr)).toContain('301');
  }
});
