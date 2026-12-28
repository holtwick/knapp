import { SCENE as S } from '../scene';
import { clamp, overlap } from '../geom';
import { ROLLER, mannRect, mannX, rollerRect, rollerX, rollerZeit } from '../roller';
import { type State, mika, pedestrian } from '../strecke';
import type { Szene } from './typ';

const R = S.roller, T = R.tuer, M = R.mann, half = ROLLER.len / 2;
/** Platz zwischen deinem Vorderrad und dem Weg des Mannes. */
export const tuerPlatz = (st: State) => T.y - 0.25 - (st.ry + half);
/** Ab hier zählt es als Fahren auf dem Gehweg. */
const drauf = (y: number) => rollerX(y) > 7.35;

/** Rollen, anhalten, absteigen, schieben. Vor dem Lieferwagen heißt Anhalten: Du steigst ab. */
function schritt(a: State, brake: boolean, dt: number): State {
  const b = { ...a, t: a.t + dt };
  const halt = brake || (a.will && !a.ab && a.ry < T.y - 3 && a.ry + a.rv ** 2 / (2 * R.brake) >= R.halt), max = a.ab ? R.schieb : R.vmax;
  b.rv = halt ? Math.max(0, a.rv - R.brake * dt) : a.rv > max ? Math.max(max, a.rv - R.brake * dt) : Math.min(max, a.rv + R.acc * dt);
  b.ry = a.ry + ((a.rv + b.rv) / 2) * dt;
  if (halt && b.rv <= 0 && !b.ab && b.ry > R.ab && b.ry < T.y - 1) { if (b.ry < R.halt - 1.5) b.will = true; else b.ab = true; }
  if (!b.ab && drauf(b.ry)) b.geh += b.ry - a.ry;
  mika(b, dt); pedestrian(b, dt);
  if (b.kind === 'gehweg') {
    const d = tuerPlatz(b);
    // Er wartet, bis Mika an der Tür vorbei ist.
    if (b.tAt < 0) { if (b.my > T.y - 3 && (b.plan >= 0 ? b.t >= b.plan : b.ab ? b.ry > -50.5 : d > 0 && d < 16 && rollerZeit(d, b.rv) <= M.lead)) b.tAt = b.t; }
    else b.mw = clamp(b.mw + M.v * dt, 0, M.von - M.bis);
    if (b.tAt >= 0 && Math.abs(mannX(b.mw) - rollerX(b.ry)) < 0.6 && d > -0.4) b.gap = Math.min(b.gap, Math.max(0, d));
  }
  return b;
}

const basis = { foot: false, schritt, erkannt: (st: State) => st.free || st.ry > R.ab || st.will || st.tAt >= 0 };
export const gehweg: Szene = {
  ...basis,
  gefahr: (st) => st.tAt >= 0 && mannX(st.mw) < 10,
  hit: (st) => st.tAt >= 0 && overlap(mannRect(st.mw), rollerRect(st.ry)),
  // Geschoben: vorbei, sobald der Mann durch ist. Gefahren: sobald du an der Tür vorbei bist.
  over: (st) => (st.ab && st.tAt >= 0 && mannX(st.mw) < 7.6 && st.ry > -46.5) || st.ry - half > T.y + 0.6,
  wieder: (st) => Math.max(st.tAt, st.plan),
};
/** Derselbe Lieferwagen, dieselbe Tür, aber niemand kommt heraus. */
export const roller: Szene = { ...basis, over: (st) => (st.ab ? st.ry > -46.5 : st.ry > T.y + 4) };
/** Hast du am Lieferwagen wirklich geschoben? Ein, zwei Meter Ausrollen zählen nicht. */
export const geschoben = (st: State) => st.ab && st.geh < 2.5;
