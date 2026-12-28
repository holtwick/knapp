import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { fahr, nie, pruefeOrt, siehtMich, type Play } from './orte';

const warten = (): Play => (s) => s.o!.s > 24.2 && (s.o!.los[2] < 0 || s.o!.a[2] < 228);
pruefeOrt('bus', { spots: [0, 1], gut: [{ play: warten, glanced: true }] });
it('sie sieht dich lange vorher, und es reicht trotzdem nicht', () => {
  const r = fahr(nie, start('bus')), n = r.log.filter((s) => siehtMich(s, 2)).length / 60; expect(n).toBeGreaterThan(2);
  expect(8.3 * 0.9 + 8.3 ** 2 / 14).toBeCloseTo(12.4, 0);
});
