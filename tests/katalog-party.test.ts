import { expect, it } from 'vitest';
import { DT, start, step } from '../src/sim/world';
import { antworte } from '../src/orte/motor';
import { nie, pruefeOrt } from './orte';

pruefeOrt('party', { schlecht: [0], gut: [{ play: () => nie, wahl: [1] }] });
it('die Bremse kommt 0,4 Sekunden später an, wie im Text', () => {
  let s = antworte(start('party'), 0, 0); while (s.t < 6) s = step(s, false); const t = s.t; while (s.o!.v > 5.45) s = step(s, true);
  expect(s.t - t).toBeGreaterThan(0.4); expect(s.t - t).toBeLessThan(0.4 + 3 * DT); expect(0.4 * 5.5).toBeCloseTo(2.2, 1);
});
