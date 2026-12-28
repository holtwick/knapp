import { expect, it } from 'vitest';
import { ROLLER, ZUZWEIT, szenario } from '../src/orte/motor';
import { nie, pruefeOrt } from './orte';

pruefeOrt('zuzweit', { schlecht: [0], gut: [{ play: () => nie, wahl: [1] }] });
it('der Bremsweg im Text stimmt: fast doppelt so lang wie allein', () => {
  const w = (f: { v: number; dec: number }) => f.v ** 2 / (2 * f.dec), k = w(ZUZWEIT) / w(ROLLER);
  expect(k).toBeGreaterThan(1.75); expect(k).toBeLessThan(2); expect(szenario({ kind: 'zuzweit', spot: 0 }).text!.zahl).toContain('fast doppelt so lang');
});
