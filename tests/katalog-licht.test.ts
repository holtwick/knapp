import { nie, pruefeOrt } from './orte';

pruefeOrt('licht', { schlecht: [0], gut: [{ play: () => nie, wahl: [1] }] });
