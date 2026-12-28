import { SCENE as S } from '../scene';
import { overlap } from '../geom';
import { type State, doorCar, doorOpen, doorRect, hinge, riderRect, rollTime, room } from '../strecke';
import type { Szene } from './typ';

/** Sie steigt aus, wenn Mika vorbei ist. Dich hat sie nicht gesehen. */
function door(b: State, brake: boolean, dt: number) {
  const D = S.door, d = room(b);
  if (b.oAt < 0) {
    const near = d > 0.4 && d < 16 && b.my > doorCar(b.spot).y + 2.5, t = near ? rollTime(d - 0.35, b.rv) : Infinity;
    b.idle = near && b.rv < 0.3 ? b.idle + dt : 0;
    if (b.plan >= 0 ? b.t >= b.plan : (!brake && t <= D.lead && t > 0.55) || b.idle > 5) b.oAt = b.t;
    return;
  }
  if (b.cAt >= 0) return;
  const u = b.t - b.oAt;
  b.da = u < D.hold ? Math.min(1, u / D.swing) : Math.max(0, 1 - (u - D.hold) / D.swing);
  if (b.da > 0.6 && d > -0.4) b.gap = Math.min(b.gap, Math.max(0, d));
  if (u > D.hold && b.da <= 0) b.cAt = b.t;
}

export const tuer: Szene = {
  foot: false, dazu: door, gefahr: doorOpen,
  hit: (st) => doorOpen(st) && overlap(doorRect(st), riderRect(st.ry)),
  over: (st) => (st.cAt >= 0 && st.t - st.cAt > 0.3) || st.ry - 0.9 > hinge(st.spot).y + 0.3,
  erkannt: (st) => st.free || doorOpen(st),
  wieder: (st) => Math.max(st.oAt, st.plan),
};
