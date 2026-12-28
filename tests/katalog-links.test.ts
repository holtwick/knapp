import { afterAll, describe, expect, it } from 'vitest';
import { start, lookShows } from '../src/sim/world';
import { KALENDER } from '../src/orte/hilfe';
import { fahr, nie, pruefeOrt } from './orte';
import { melde } from '../src/orte/motor';
import { BAUPLAENE } from '../src/orte';

pruefeOrt('links', { schlecht: [0, 0], gut: [{ play: () => nie, wahl: [0, 1] }] });
it('der Blick nach hinten zeigt das Auto rechtzeitig', () => { const r = fahr(nie, start('links'), [0, 0]); expect(r.log.filter(lookShows).length / 60).toBeGreaterThan(1); });
describe('ab März mit dem Scooter', () => {
  it('beide Wege gehen genauso', () => { KALENDER.neu = true; melde(BAUPLAENE); expect(fahr(nie, start('links'), [0, 0]).frozen).toBe(true); expect(fahr(nie, start('links'), [0, 1]).frozen).toBe(false); });
  afterAll(() => { KALENDER.neu = false; melde(BAUPLAENE); });
});
