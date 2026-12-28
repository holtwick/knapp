import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { blocks } from '../src/sim/geom';
import { koerper, meinKopf, wo } from '../src/orte/motor';
import { fahr, nie, pruefeOrt, toWorld, type Play } from './orte';

const warten = (): Play => (s) => s.o!.s > 20.2 && (s.o!.los[1] < 0 ? s.t < 30 && s.o!.s > 21 : s.o!.a[1] < 260 - 56 + 16);
pruefeOrt('bahn', { gut: [{ play: warten, glanced: true }] });
it('die erste Bahn verdeckt die zweite, bis du fast auf den Gleisen bist', () => {
  const r = fahr(nie, start('bahn')), frei = r.log.find((s) => { const p = wo(s, 1), nase = toWorld(p, 14, 0); return s.o!.los[1] >= 0 && Math.abs(nase.y - 56) < 60 && !blocks(koerper(s, 0), meinKopf(s), nase); });
  expect(frei).toBeTruthy(); expect(r.end.t - frei!.t).toBeLessThan(4);
});
