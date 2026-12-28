// Ein Zeitschritt, egal in welcher Szene. Was die Szenen unterscheidet, steht in szenen/.
import { SCENE as S, DIM } from './scene';
import { canSeeRoad } from './fuss';
import { bearing, blocks, clamp, overlap } from './geom';
import { SIM } from './szenen';
import { AWAY, DT, type State, arc, carPose, carRect, cover, drive, driverSees, luft, meet, mika, mikaInWay, pedestrian, riderHead, riderRect, sEnter, sTurn, strip, virtualY, zone } from './strecke';
import { zeigt } from '../orte/motor';
export * from './strecke';
export * from './roller';
export { nearCar, roadSees, zuFuss } from './fuss';

const C = S.car;
/** Würde es krachen, wenn du ab jetzt einfach weiterrollst und sie abbiegt? */
function wouldHit(st: State): boolean {
  let k: State = { ...st, turn: true };
  for (let i = 0; i < 480; i++) { k = step(k, false); if (hit(k)) return true; if (k.rOut >= 0 || k.cOut >= 0) return false; }
  return false;
}

export function step(a: State, brake: boolean, dt = DT): State {
  const sz = SIM[a.kind]; if (sz.schritt) return sz.schritt(a, brake, dt);
  const b = { ...a, t: a.t + dt };
  const R = S.rider;
  b.rv = clamp(a.rv + (brake ? -R.brake : R.acc) * dt, 0, R.vmax);
  b.ry = a.ry + ((a.rv + b.rv) / 2) * dt;
  mika(b, dt); pedestrian(b, dt); sz.dazu?.(b, brake, dt);
  if (b.ey < AWAY) { b.ev = Math.min(C.cruise, a.ev + 2 * dt); b.ey = a.ey + b.ev * dt; if (b.ey > 170) b.ey = AWAY; }

  if (!b.going && !brake && b.rIn < 0) {
    const y = virtualY(b);
    if (y >= C.triggerY - 25 && y <= C.lastY) {
      const p = meet(y);
      Object.assign(b, { n: a.n + 1, going: true, turn: false, cs: p.cs, cv: p.cv, seen: 0 });
    }
  } else if (!b.going && sz.biegtAb && b.ry > C.lastY && b.rIn < 0) {
    // Du stehst schon an der Einmündung: Dann kommt das nächste Auto ganz normal angefahren.
    Object.assign(b, { n: a.n + 1, going: true, turn: true, cs: b.ry - 48 - C.startY, cv: C.cruise, seen: 0 });
  }
  if (b.going && a.going) {
    if (!b.turn && a.cs >= sTurn - C.decide) {
      if (sz.biegtAb?.(b, brake, () => wouldHit(b))) b.turn = true;
      else { b.ey = C.startY + b.cs; b.ev = b.cv; b.going = false; return b; }
    }
    // Sie reagiert, sobald sie dich vor sich hat und du noch in ihrem Weg bist.
    const inWay = b.ry - 0.9 < zone.to && b.ry > zone.from - 5 && a.cs - sTurn < arc;
    b.seen = inWay && driverSees(a) ? a.seen + dt : 0;
    const waits = !!sz.wartet?.(b, a);
    Object.assign(b, drive(a.cs, a.cv, waits || b.seen > C.react || (mikaInWay(b) && a.cs > sEnter - 2.4 && a.cs < sEnter), dt));
    // Solange sie weit weg ist, passt sie ihr Tempo an. So kreuzt ihr euch auch, wenn du kurz gebremst hast.
    if (!b.turn && b.rv > 0.5) {
      const e = meet(virtualY(b)).cs - b.cs;
      b.cs += clamp(e * 1.6, -5.5, 2.5) * dt;
    }
    if (b.cs > sTurn - 1) {
      const on = overlap(carRect(b.cs), strip);
      if (on && b.cIn < 0) b.cIn = b.t;
      if (!on && b.cIn >= 0 && b.cOut < 0) b.cOut = b.t;
    }
  }
  const half = DIM.rad.len / 2, inside = b.ry + half > zone.from && b.ry - half < zone.to;
  if (inside && b.rIn < 0) b.rIn = b.t;
  if (!inside && b.rIn >= 0 && b.rOut < 0) b.rOut = b.t;
  return b;
}

const autoHit = (st: State) => st.going && st.cs > sTurn && overlap(carRect(st.cs), riderRect(st.ry));
export const hit = (st: State) => !!SIM[st.kind].hit?.(st) || (!SIM[st.kind].foot && autoHit(st));

/** Kracht es gleich, wenn du so weitermachst? */
export function tooLate(st: State, brake: boolean): boolean {
  const c = carPose(st.cs), car = !SIM[st.kind].foot && st.going && st.turn && Math.hypot(c.x - S.bikeX, c.y - st.ry) <= 12;
  if (!car && !SIM[st.kind].gefahr?.(st)) return false;
  let k = st;
  for (let t = 0; t < S.freeze; t += DT) { k = step(k, brake); if (hit(k)) return true; }
  return false;
}

/** Ist die Situation vorbei? Dann kommt das Ergebnis, ohne dass du noch weit fahren musst. */
export const over = (st: State) => SIM[st.kind].over(st);
/** Bremst du wegen ihr? Erst wenn die Gefahr zu erkennen ist, oder wenn du die Stelle vom Zurückdrehen schon kennst. */
export const reacting = (st: State, brake: boolean) => brake && SIM[st.kind].erkannt(st);

/** Luft am Ende: Wer noch nicht dran war, fährt in Gedanken weiter. */
export function finalLuft(st: State): number {
  let k = st;
  for (let i = 0; i < 480 && (k.rIn < 0 || (k.going && k.cIn < 0)); i++) k = step(k, false);
  return luft(k);
}

/** Zeigt dir der Blick zur Seite gerade das, worauf es ankommt? */
export function lookShows(st: State): boolean {
  if (st.o) return zeigt(st);
  if (SIM[st.kind].foot) return canSeeRoad(st.w);
  const c = carPose(st.cs), me = riderHead(st.ry);
  return st.going && Math.abs(bearing(me, -S.look, c)) < 0.4 && Math.hypot(c.x - me.x, c.y - me.y) < 32 && !cover.some((r) => blocks(r, me, c));
}
