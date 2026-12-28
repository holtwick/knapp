import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { szenario } from '../src/orte/motor';
import { fahr, nie, pruefeOrt } from './orte';

pruefeOrt('sirenefern');
it('beginnt mit denselben Worten wie die Gefahr und wird wieder still', () => {
  const worte = (k: 'sirenefern' | 'blaulicht') => fahr(nie, start(k)).log.map((s) => szenario(s).hinweis!(s.o!, s)); const a = worte('sirenefern'), b = worte('blaulicht');
  expect(a.find(Boolean)).toBe(b.find(Boolean)); expect(a.findIndex(Boolean)).toBe(b.findIndex(Boolean)); expect(a.at(-1)).toBe('');
});
