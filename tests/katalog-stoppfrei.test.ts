import { expect, it } from 'vitest';
import { start } from '../src/sim/world';
import { fahr, nie, note, pause, pruefeOrt } from './orte';

pruefeOrt('stoppfrei', { spots: [0, 1] });
it('sagt auch dann, dass man stehen muss, wenn niemand kam', () => { expect(note(fahr(nie, start('stoppfrei'))).wie).toContain('trotzdem'); expect(note(fahr(pause(76.2, 2), start('stoppfrei'))).wie).toContain('Angehalten'); });
