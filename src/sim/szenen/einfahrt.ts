import { DIM, SCENE as S } from '../scene';
import { overlap } from '../geom';
import { type State, riderRect, rollTime, torFrei, torRect, walkerY } from '../strecke';
import type { Szene } from './typ';

const T = S.tor, half = DIM.kombi.wid / 2;
/** Platz zwischen deinem Vorderrad und der Seite des Autos. */
export const torPlatz = (st: State) => T.y - half - (st.ry + DIM.rad.len / 2);
/** Geht in den nächsten Sekunden jemand vor dem Tor vorbei? Dann bleibt sie stehen. */
const gehwegFrei = (t: number) => S.walkers.every((w, i) => { if (w.x < 0) return true; const a = walkerY(t, i), b = walkerY(t + 9, i); return Math.max(a, b) < T.y - 2 || Math.min(a, b) > T.y + 2; });

/** Sie rollt rückwärts hinaus. Um die Mauer sieht sie erst, wenn das Heck schon fast auf dem Radweg ist. */
function tor(b: State, _brake: boolean, dt: number) {
  const d = torPlatz(b);
  if (b.tAt < 0) {
    if (b.plan >= 0 ? b.t >= b.plan : d > 0 && d < 32 && rollTime(d, b.rv) <= T.lead && gehwegFrei(b.t)) b.tAt = b.t;
    return;
  }
  const alt = b.tv;
  if (b.tHalt < 0) {
    if (b.tr < T.schaut && torFrei(b)) b.ts += dt;
    b.tv = b.ts > T.react ? Math.max(0, alt - T.dec * dt) : Math.min(T.v, alt + T.acc * dt);
    if (b.tv <= 0) b.tHalt = b.t;
  } else if (b.t - b.tHalt > T.halt) b.tv = Math.max(-T.vor, alt - T.vorAcc * dt);
  b.tr = Math.min(T.rest, b.tr - ((alt + b.tv) / 2) * dt);
  if (b.tr >= T.rest) b.tv = 0;
  if (b.tr < S.bikeX + DIM.rad.wid / 2 && d > -0.4) b.gap = Math.min(b.gap, Math.max(0, d));
}

export const einfahrt: Szene = {
  foot: false, dazu: tor,
  gefahr: (st) => st.tAt >= 0 && st.tr < 7.6,
  hit: (st) => overlap(torRect(st.tr), riderRect(st.ry)),
  // Vorbei ist es, wenn sie den Radweg wieder frei gemacht hat oder du durch bist.
  over: (st) => (st.tHalt >= 0 && st.tr > 7.7) || st.ry - DIM.rad.len / 2 > T.y + half + 0.3,
  erkannt: (st) => st.free || st.tAt >= 0,
  wieder: (st) => Math.max(st.tAt, st.plan),
};
