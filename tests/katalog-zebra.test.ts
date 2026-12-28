import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { fahr, nie, pruefeOrt, type Play } from './orte';
import { ich } from '../src/orte/motor';

const ab: Play = (s) => !s.o!.ab && s.o!.s > 60.5;
pruefeOrt('zebra', { gut: [{ play: () => ab }] });
it('wer schiebt, wird immer durchgelassen, egal wo zwischen Hecke und Straße', () => { for (let at = 58.5; at < 63; at += 0.5) { const r = fahr((s) => !s.o!.ab && s.o!.s > at, start('zebra')); expect(r.frozen, String(at)).toBe(false); expect(r.end.o!.ab).toBe(true); expect(ich(r.end).x).toBeLessThan(-3); } });
it('wer fährt, wird nie gesehen', () => { expect(fahr(nie, start('zebra')).frozen).toBe(true); });
