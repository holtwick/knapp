import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { fahr, nie, pruefeOrt, vernuenftig } from './orte';
import { siehst } from '../src/orte/motor';

pruefeOrt('rechtsvor', { spots: [0, 1], gut: [{ play: () => vernuenftig(0.5) }] });
it('die Hecke verdeckt das Auto, bis es ernst wird, aber nicht bis zum Schluss', () => { for (const s of [0, 1]) { const r = fahr(nie, start('rechtsvor', s)), i = r.log.findIndex((k) => k.o!.los[0] >= 0 && siehst(k, 0)), t = r.end.t - r.log[i].t; expect(t).toBeGreaterThan(0.9); expect(t).toBeLessThan(2); } });
