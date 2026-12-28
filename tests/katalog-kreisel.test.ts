import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { fahr, note, pruefeOrt, vernuenftig } from './orte';
import { ich, zeigtAn } from '../src/orte/motor';
import type { State } from '../src/sim/world';

const mitZeichen = (von: number, bis: number, schaut = true) => { const v = vernuenftig(0.5); return (s: State) => { const w = s.o!.s; s.o!.schau = (w > von && w < bis) || (schaut && w > 20 && w < 24); return v(s); }; };
pruefeOrt('kreisel', { gut: [{ play: () => mitZeichen(70, 80) }] });
it('zu früh oder gar nicht gezeigt ist beides nicht sauber', () => { for (const [a, b] of [[45, 60], [0, 0]]) { const r = fahr(mitZeichen(a, b), start('kreisel')); expect(r.frozen).toBe(false); expect(note(r).note).toBe('knapp'); } });
it('ohne vorher in den Kreis zu schauen ist es nicht sauber', () => { const r = fahr(mitZeichen(70, 80, false), start('kreisel')); expect(r.frozen).toBe(false); expect(note(r).note).toBe('knapp'); });
it('die linke Taste schaut vor dem Kreis und gibt erst darin das Zeichen', () => { const r = fahr(mitZeichen(70, 80), start('kreisel')), i = r.log.findIndex(zeigtAn), p = ich(r.log[i]); expect(zeigtAn(r.log[0])).toBe(false); expect(p.y).toBeGreaterThan(-15); expect(p.y).toBeLessThan(-14); });
