// Seitenwechsel: Diesmal sitzt du am Steuer und willst rechts ab. Die Räder neben dir fahren einfach weiter.
import { SCENE as S } from './scene';
import { DT, carRect, drive, riderRect, sTurnStart as sTurn, zone } from './world';
import { overlap } from './geom';

export interface Rad { y: number; v: number }
export interface Runde { t: number; cs: number; cv: number; raeder: Rad[] }
/** Diese beiden Lieferwagen stehen hier nicht, sonst wäre der Radweg vom Steuer aus nie zu sehen. */
export const WEG = [-8.1, -14.6];
const ANLAUF = 40, BREMSE = 6.5, ENDE = sTurn + (S.car.radius * Math.PI) / 2 + 9;

/** Wann ihr Auto ohne Bremsen auf dem Radweg ist: von, bis. */
const frei = (() => {
  let k: Runde = { t: 0, cs: sTurn - ANLAUF, cv: S.car.cruise, raeder: [] }, a = -1, b = -1;
  while (b < 0 && k.t < 30) { k = fahre(k, false); const on = overlap(carRect(k.cs), { ...riderRect(0), len: 60 }); if (on && a < 0) a = k.t; if (!on && a >= 0) b = k.t; }
  return [a, b] as const;
})();

export function fahre(a: Runde, brake: boolean, dt = DT): Runde {
  const d = drive(a.cs, a.cv, false, dt), cv = brake ? Math.max(0, a.cv - BREMSE * dt) : a.cv < 4 ? Math.min(S.car.turn, a.cv + 2.6 * dt) : d.cv;
  return { t: a.t + dt, cv, cs: a.cs + ((a.cv + cv) / 2) * dt, raeder: a.raeder.map((r) => ({ ...r, y: r.y + r.v * dt })) };
}
export const trifft = (k: Runde) => k.raeder.some((r) => overlap(carRect(k.cs), riderRect(r.y)));
export const zuSpaet = (k: Runde, brake: boolean) => { let q = k; for (let t = 0; t < S.freeze; t += DT) { q = fahre(q, brake); if (trifft(q)) return true; } return false; };
/** Weg, ab dem das Auto auf dem Radweg steht. */
export const KANTE = (() => { let s = sTurn; while (!overlap(carRect(s), { ...riderRect(0), len: 60 })) s += 0.05; return s; })();
/** Richtung des Schulterblicks in Rad, gemessen ab der Fahrtrichtung. Gewählt so, dass ein Rad, das dir gleich in die Quere kommt, im Fenster zu sehen ist (siehe Test). */
export const SCHULTER = 1.7;
export const geschafft = (k: Runde) => k.cs >= ENDE;

/** Runde n (ab 0): erst ein Rad, später bis zu drei, und etwas schneller. Manchmal kommt keines in die Quere. */
export function neueRunde(n: number, zufall: () => number = Math.random): Runde {
  const anzahl = n < 2 ? 1 : n < 5 ? 1 + Math.round(zufall()) : 2 + Math.round(zufall()), v = Math.min(6.4, 5 + n * 0.12);
  // Wann das erste Rad an der Einmündung ist: meistens genau dann, wenn du abbiegst.
  let an = zufall() < 0.75 || n === 0 ? frei[0] + zufall() * (frei[1] - frei[0]) : zufall() < 0.5 ? frei[0] - 2.4 : frei[1] + 2.6;
  const raeder: Rad[] = [];
  for (let i = 0; i < anzahl; i++) { raeder.push({ v, y: (zone.from + zone.to) / 2 - v * an }); an += 1.2 + zufall() * 2.2; }
  return { t: 0, cs: sTurn - ANLAUF, cv: S.car.cruise, raeder };
}
