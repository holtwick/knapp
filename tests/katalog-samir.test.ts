import { expect, it } from 'vitest';
import { ROLLER, szenario } from '../src/orte/motor';
import { nie, pruefeOrt } from './orte';

pruefeOrt('samir', { schlecht: [0], gut: [{ play: () => nie, wahl: [1] }] });
it('die Anhaltewege im Text stimmen', () => {
  const sz = szenario({ kind: 'samir', spot: 0 }), w = (f: { v: number; dec: number }) => f.v * 0.9 + f.v ** 2 / (2 * f.dec), schnell = sz.fahrt({ wahl: 0 } as any);
  expect(Math.round(w(ROLLER))).toBe(9); expect(w(ROLLER)).toBeLessThan(9); expect(Math.round(w(schnell))).toBe(20); expect(w(schnell)).toBeGreaterThan(20);
  expect(sz.text!.zahl).toContain('knapp 9 Meter bei Tempo 20, gut 20 bei Tempo 35');
});
