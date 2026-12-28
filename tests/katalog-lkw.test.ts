import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { fahr, nie, pruefeOrt, type Play } from './orte';
import { ich, koerper } from '../src/orte/motor';
import { corners } from '../src/sim/geom';

const dahinter: Play = (s) => s.o!.x[1] > 0.6 && s.o!.a[0] < 92;
pruefeOrt('lkw', { gut: [{ play: () => dahinter }] });
it('das Heck läuft über den Schutzstreifen', () => {
  const r = fahr(dahinter, start('lkw')); let innen = false;
  for (const s of r.log) for (const c of corners(koerper(s, 0)).slice(0)) if (c.x > 3.4 && c.x < 5.1 && c.y < -4.6) innen = true; expect(innen).toBe(true); expect(ich(r.end).y).toBeLessThan(-10);
});
it('der Blinker geht erst bei Grün an', () => { const r = fahr(nie, start('lkw')); for (const s of r.log) if (s.o!.x[1] < 2) expect(s.o!.los[0]).toBe(-1); });
