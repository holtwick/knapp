import { expect, it } from 'vitest';
import { over, start } from '../src/sim/world';
import { fahr, nie, note } from './orte';

it('jeder der acht Wege hat ein eigenes, stimmiges Ende ohne Vorwurf', () => {
  const enden = new Set<string>();
  for (const a of [0, 1]) for (const b of [0, 1]) for (const c of [0, 1]) { const r = fahr(nie, start('hilfe'), [a, b, c]), n = note(r); expect(over(r.end)).toBe(true); expect(n.urteil).toBe('Du bist geblieben.'); expect(n.wie).not.toMatch(/Schuld|falsch|!/); expect(n.werte[0][1]).toBe(c ? 'Zu spät' : 'Ja'); expect(n.werte[1][1]).toBe(b ? 'Nein' : 'Ja'); enden.add(n.wie); }
  expect(enden.size).toBe(8);
});
