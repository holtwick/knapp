// Zu Fuß: den Gehweg entlang, zwischen zwei Lieferwagen durch, auf die andere Straßenseite zu Mika.
// Die Gegenseite ist hier ein Auto, das einfach geradeaus fährt und Vorrang hat.
import { SCENE as S, DIM, type Kind } from './scene';
import { type P, type Rect, blocks, clamp, overlap } from './geom';
import type { State } from './world';

const F = S.fuss, C = F.car, BODY = 0.45, side = S.lane + DIM.kombi.wid / 2;
export const zuFuss = (k: Kind) => k === 'luecke' || k === 'frei';

const straight = F.gapY - F.r - F.startY, bend = (F.r * Math.PI) / 2;
/** Stelle auf dem Weg zu einem x auf der Querung. */
const at = (x: number) => straight + bend + (F.x - F.r - x);
/** Hier berührst du ihre Spur, hier hast du sie verlassen, hier bist du drüben. */
export const wIn = at(side + BODY / 2), wOut = at(2 * S.lane - side - BODY / 2), wEnd = at(F.end);
const wGap = at(5.15), wEdge = at(F.edge);

export function walkPose(w: number) {
  if (w < straight) return { x: F.x, y: F.startY + w, h: 0 };
  const a = (w - straight) / F.r;
  if (w < straight + bend) return { x: F.x - F.r * (1 - Math.cos(a)), y: F.gapY - F.r + F.r * Math.sin(a), h: -a };
  return { x: F.x - F.r - (w - straight - bend), y: F.gapY, h: -Math.PI / 2 };
}
export const walkRect = (w: number): Rect => ({ ...walkPose(w), h: 0, len: BODY, wid: BODY });

/** Zwei Autos kurz hintereinander: Wer nach dem ersten losläuft, ohne zu schauen, trifft das zweite. */
export const carY = (st: State, i: number) => S.car.startY + st.cs - i * C.lag * C.v;
export const roadRect = (st: State, i: number): Rect => ({ x: S.lane, y: carY(st, i), h: 0, len: DIM.kombi.len, wid: DIM.kombi.wid });
export const footHit = (st: State) => st.going && [0, 1].some((i) => overlap(roadRect(st, i), walkRect(st.w)));
/** Welches der beiden Autos dir am nächsten kommt. */
export const nearCar = (st: State) => (Math.abs(carY(st, 0) - F.gapY) < Math.abs(carY(st, 1) - F.gapY) ? 0 : 1);

const vans: Rect[] = S.parked.filter((p) => p.kind === 'van' && Math.abs(p.y - F.gapY) < 5).map((p) => ({ x: p.x ?? S.parkX, y: p.y, h: 0, len: DIM.van.len, wid: DIM.van.wid }));
export const driverEye = (st: State, i: number): P => ({ x: S.lane - 0.37, y: carY(st, i) + 0.1 });
/** Kann die Person am Steuer dich sehen, oder steht ein Lieferwagen dazwischen? */
export const roadSees = (st: State, i: number) => { const me = walkPose(st.w), e = driverEye(st, i); return e.y < me.y && !vans.some((r) => blocks(r, e, me)); };
/** Siehst du von hier die Fahrbahn hinunter, wenn du dich vorbeugst? */
export const canSeeRoad = (w: number) => { const x = walkPose(w).x; return w >= wGap && x < F.edge + 0.2 && x > side; };
export const inGap = (w: number) => w > wGap && w < wIn;

/** Zeit, bis du in ihrer Spur stehst, wenn du weitergehst. */
const until = (b: State) => (wIn - b.w) / F.v + (F.v - b.wv) / F.acc / 2;
const CENTER = F.gapY - 1;   // so steht das Auto, wenn es dich trifft

export function footStep(a: State, brake: boolean, dt: number): State {
  const b: State = { ...a, t: a.t + dt };
  // Wer in der Lücke wartet, geht vorsichtig bis zur Kante vor und bleibt dort stehen.
  const creep = brake && a.w > wGap && a.w < wEdge ? Math.min(F.creep, Math.sqrt(2 * F.dec * (wEdge - a.w))) : 0;
  const want = brake ? creep : a.w >= wEnd ? 0 : F.v;
  b.wv = a.wv + clamp(want - a.wv, -F.dec * dt, F.acc * dt);
  b.w = Math.min(wEnd, a.w + ((a.wv + b.wv) / 2) * dt);
  b.ry = walkPose(b.w).y;
  if (b.kind === 'frei') return b;

  const T = until(b), edge = b.w > wEdge - 0.3;
  if (!b.going) {
    if (b.w < wIn && T < C.see) {
      const far = a.n < 0 ? C.v * T : edge ? C.again : Math.max(C.far, C.v * T);
      Object.assign(b, { going: true, n: a.n + 1, cs: CENTER - far - S.car.startY, cv: C.v, seen: 0 });
    }
    return b;
  }
  // Bremsen kann sie erst, wenn sie dich gesehen und reagiert hat.
  const near = nearCar(b), inLane = b.w > wIn - 0.25 && b.w < wOut;
  b.seen = inLane && roadSees(b, near) ? a.seen + dt : 0;
  b.cv = b.seen > C.react ? Math.max(0, a.cv - C.dec * dt) : Math.min(C.v, a.cv + 2 * dt);
  b.cs = a.cs + ((a.cv + b.cv) / 2) * dt;
  // Solange du nicht an der Kante bist, passt sie zu dir: Vorher grundlos stehen bleiben löst nichts.
  if (!edge && b.wv > 0.4) b.cs += clamp((CENTER - C.v * T - carY(b, 0)) * 1.6, -5.5, 4) * dt;
  if (a.w < wOut && b.w >= wOut) b.air = Math.min(...[0, 1].map((i) => F.gapY - BODY / 2 - carY(b, i) - DIM.kombi.len / 2).map((d) => (d < 0 ? Infinity : d / C.v)));
  if (carY(b, 1) > F.gapY + 25 && b.w < wIn) b.going = false;
  return b;
}
/** Autos im Hintergrund, bevor es ernst wird. */
export const earlyY = (t: number) => -62 + 11.5 * t;
