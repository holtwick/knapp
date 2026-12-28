import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { bearing } from '../src/sim/geom';
import { meinKopf, wo } from '../src/orte/motor';
import { fahr, nie, pruefeOrt, vernuenftig, toWorld } from './orte';

pruefeOrt('falsch', { gut: [{ play: () => vernuenftig(0.5) }] });
it('sein Blick nach links zeigt dich nie, ein Blick nach rechts immer', () => {
  const r = fahr(nie, start('falsch')); for (const s of r.log.slice(-60)) { const p = wo(s, 0), b = bearing(toWorld(p, 0.1, -0.37), p.h, meinKopf(s)); expect(Math.abs(b + 1.05)).toBeGreaterThan(0.9); expect(b).toBeGreaterThan(0); }
});
