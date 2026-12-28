import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { siehst, szenario } from '../src/orte/motor';
import { fahr, nie, pruefeOrt, type Play } from './orte';

const wartet: Play = (s) => s.o!.s > 50 && s.o!.a[0] < 84;
pruefeOrt('blaulicht', { gut: [{ play: () => wartet }] });
it('man hört und liest die Sirene mindestens drei Sekunden, bevor man den Wagen sieht', () => {
  const r = fahr(nie, start('blaulicht')), sz = szenario(r.end), hoert = r.log.findIndex((s) => sz.sirene!(s.o!, s) !== null), sieht = r.log.findIndex((s) => siehst(s, 0));
  expect(sz.hinweis!(r.log[hoert + 5].o!, r.log[hoert + 5])).toContain('Sirene'); expect((sieht - hoert) / 60).toBeGreaterThan(3); expect(r.end.t - r.log[sieht].t).toBeGreaterThan(1.8);
});
