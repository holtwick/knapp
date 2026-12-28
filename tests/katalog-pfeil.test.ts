import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { siehst } from '../src/orte/motor';
import { fahr, nie, note, pruefeOrt, type Play } from './orte';

const steht: Play = (s) => s.o!.s > 51 && s.o!.a[0] < 13;
pruefeOrt('pfeil', { gut: [{ play: () => steht }] });
it('der Lieferwagen verdeckt sie, bis noch gut Zeit zum Bremsen ist', () => { const r = fahr(nie, start('pfeil')), i = r.log.findLastIndex((s) => !siehst(s, 0)); const t = r.end.t - r.log[i].t; expect(t).toBeGreaterThan(0.9); expect(t).toBeLessThan(2.4); });
it('wer nur langsam rollt, war nicht sauber', () => { const r = fahr((s) => s.o!.s > 40 && s.o!.v > 1.4, start('pfeil')); expect(r.frozen || note(r).note !== 'sauber').toBe(true); });
