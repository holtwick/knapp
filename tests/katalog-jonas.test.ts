import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { fahr, nie, note } from './orte';

it('endet immer vor dem Aufprall, ohne Punkte, ohne Regel, ohne Nochmal', () => { const r = fahr(nie, start('jonas')), n = note(r); expect(r.frozen).toBe(false); expect(r.end.o!.nah).toBeGreaterThan(2); expect(n.note).toBe('ruhig'); expect(n.rule).toBeUndefined(); expect(n.nochmal).toBe(false); });
