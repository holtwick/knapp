import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { fahr, note, pruefeOrt, type Play } from './orte';

const steht: Play = (s) => s.o!.s > 76.2 && s.o!.a[0] < 86;
pruefeOrt('stopp', { spots: [0, 1], gut: [{ play: () => steht }] });
it('rollen reicht nicht: Wer nur langsamer wird, war nicht sauber', () => { const r = fahr((s) => s.o!.s > 66 && s.o!.v > 2.2, start('stopp')); expect(r.frozen || note(r).note !== 'sauber').toBe(true); });
