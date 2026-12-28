import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { siehst } from '../src/orte/motor';
import { fahr, nie, pruefeOrt, vernuenftig } from './orte';

pruefeOrt('handy', { schlecht: [1, 1, 0], gut: [{ play: () => vernuenftig(0.7), wahl: [1, 1, 1] }] });
it('wer nicht liest, hat gut zweieinhalb Sekunden. Wer liest, fährt zehn Meter blind, wie im Text', () => {
  const r = fahr(nie, start('handy'), [1, 1, 1]), i = r.log.findIndex((s) => s.o!.los[0] >= 0 && s.o!.s > 40 && siehst(s, 0)); expect(r.end.t - r.log[i].t).toBeGreaterThan(2.5);
  expect(fahr(nie, start('nachrichten'), [1, 1, 0]).end.o!.x[1]).toBeCloseTo(10, 0);
});
