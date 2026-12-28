import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { fahr, note, pruefeOrt, vernuenftig } from './orte';
import type { State } from '../src/sim/world';

const mitZeichen = (von: number, bis: number) => { const v = vernuenftig(0.5); return (s: State) => { s.o!.schau = s.o!.s > von && s.o!.s < bis; return v(s); }; };
pruefeOrt('kreisel', { gut: [{ play: () => mitZeichen(70, 80) }] });
it('zu früh oder gar nicht gezeigt ist beides nicht sauber', () => { for (const [a, b] of [[45, 60], [0, 0]]) { const r = fahr(mitZeichen(a, b), start('kreisel')); expect(r.frozen).toBe(false); expect(note(r).note).toBe('knapp'); } });
