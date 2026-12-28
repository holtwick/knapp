import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { szenario } from '../src/orte/motor';
import { fahr, nie, pruefeOrt, type Play } from './orte';

const halt: Play = (s) => s.o!.x[1] > 0.7 && s.o!.s > 44;
pruefeOrt('gruppe', { gut: [{ play: () => halt }] });
it('sie fährt erst bei Grün, und die vier anderen sind nicht bei Rot gefahren', () => {
  const r = fahr(nie, start('gruppe'));
  for (const s of r.log) { const [ich, quer] = szenario(s).ampel!(s.o!, s); if (s.o!.los[0] >= 0) expect(quer).toBe(2); expect(ich !== 0 && quer !== 0).toBe(false); for (const i of [1, 2, 3, 4]) if (ich === 0) expect(s.o!.a[i]).toBeGreaterThan(54); }
});
