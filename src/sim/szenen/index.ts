// Alle Szenen. Eine neue kommt hier dazu, in wertung.ts, sicht.ts, fahrten.ts und wege.ts.
import type { Kind } from '../scene';
import { BAUPLAENE } from '../../orte';
import { ORTSSZENE } from '../../orte/motor';
import { abbieger, ruhig } from './abbieger';
import { einfahrt } from './einfahrt';
import { gehweg, roller } from './gehweg';
import { frei, luecke } from './luecke';
import { tuer } from './tuer';
import type { Szene } from './typ';

const ORTE = Object.fromEntries(Object.keys(BAUPLAENE).map((k) => [k, ORTSSZENE])) as Record<keyof typeof BAUPLAENE, Szene>;
export const SIM: Record<Kind, Szene> = { abbieger, tuer, einfahrt, ruhig, luecke, frei, gehweg, roller, ...ORTE };
