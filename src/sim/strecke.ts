// Die Straße und alles, was sich in jeder Fahrt gleich verhält: Autos, Mika, Passanten, Sichtlinien.
import { SCENE as S, DIM, type Kind } from './scene';
import { carY, walkPose, zuFuss } from './fuss';
import { istRoller, rollerPose } from './roller';
import { type O, anfang, ich, istOrt } from '../orte/motor';
import { type P, type Rect, bearing, blocks, clamp, overlap, toWorld } from './geom';

export const DT = 1 / 60;
export const NONE = -1;

/** Vollständiger Zustand. Klein genug, um jeden Schritt aufzuheben (Zurückspulen). */
export interface State {
  t: number;
  kind: Kind; spot: number;             // welche Fahrt, und in welchem Auto jemand sitzt
  ry: number; rv: number;               // Du
  my: number; mv: number;               // Mika, fährt vor dir
  px: number; py: number;               // wer über den Radweg will, und wie weit die Person danach den Gehweg entlangging
  n: number;                            // das wievielte Auto
  going: boolean;                       // ein Auto ist hinter oder neben dir unterwegs
  turn: boolean;                        // es biegt ab
  free: boolean;                        // nach dem Zurückspulen: es biegt auf jeden Fall wieder ab
  cs: number; cv: number;               // Weg und Tempo dieses Autos
  seen: number;                         // wie lange die Fahrerin dich schon sieht
  ey: number; ev: number;               // Auto, das doch geradeaus weiterfuhr
  da: number;                           // Autotür: 0 zu, 1 offen
  oAt: number; cAt: number;             // wann sie aufging und wieder zu war
  plan: number;                         // nach dem Zurückspulen: sie geht zur selben Zeit auf
  idle: number;                         // wie lange du schon vor ihr wartest
  gap: number;                          // kleinster Platz bis zur offenen Tür
  tr: number; tv: number;               // Kombi im Tor: x seines Hecks, Tempo hinaus
  tAt: number; tHalt: number; ts: number;  // wann er losrollt und wieder steht, wie lange sie dich sieht
  mw: number; geh: number;              // Scooter: Weg des Mannes aus der Tür, Meter, die du auf dem Gehweg gefahren bist
  ab: boolean; will: boolean;           // abgestiegen, will absteigen
  w: number; wv: number; air: number;   // zu Fuß: Weg, Tempo, Zeit bis zum nächsten Auto, als du drüben warst
  o?: O;                                // Zustand an den neuen Orten, siehe orte/motor.ts
  rIn: number; rOut: number; cIn: number; cOut: number;  // Zeiten in der Konfliktfläche
}

export interface Pose { x: number; y: number; h: number }

const C = S.car;
export const sTurn = C.turnY - C.startY;
export const arc = (C.radius * Math.PI) / 2;

export function carPose(s: number): Pose {
  if (s < sTurn) return { x: S.lane, y: C.startY + s, h: 0 };
  const a = (s - sTurn) / C.radius;
  if (s < sTurn + arc) {
    return { x: S.lane + C.radius * (1 - Math.cos(a)), y: C.turnY + C.radius * Math.sin(a), h: a };
  }
  return { x: S.lane + C.radius + (s - sTurn - arc), y: C.turnY + C.radius, h: Math.PI / 2 };
}

export const carRect = (s: number): Rect => ({ ...carPose(s), len: DIM.kombi.len, wid: DIM.kombi.wid });
export const riderRect = (y: number): Rect => ({ x: S.bikeX, y, h: 0, len: DIM.rad.len, wid: DIM.rad.wid });
export const parkedRects: Rect[] = S.parked.map((p) => ({ x: p.x ?? S.parkX, y: p.y, h: 0, len: DIM[p.kind].len, wid: DIM[p.kind].wid }));
/**
 * Was ihr die Sicht nimmt. Ihr Auge liegt auf 1,18 m, dein Kopf auf 1,70 m: Die Linie dazwischen geht
 * auch durch die Kabine normaler Autos, nur über Motorhauben hinweg sieht sie dich.
 */
export const cover: Rect[] = S.parked.map((p, i) => (p.kind === 'van' ? parkedRects[i] : { ...parkedRects[i], y: p.y - 0.25, len: 2.7 }));

export const strip: Rect = { x: S.bikeX, y: 0, h: 0, len: 200, wid: DIM.rad.wid };
/** Abschnitt des Radwegs, den ihr Auto überstreicht. */
export const zone = (() => {
  let a = Infinity, b = -Infinity;
  for (let s = sTurn; s < sTurn + arc + 8; s += 0.05) {
    const c = carRect(s);
    if (!overlap(c, strip)) continue;
    for (let y = -5; y < 15; y += 0.05) {
      if (overlap(c, { x: S.bikeX, y, h: 0, len: 0.05, wid: DIM.rad.wid })) { a = Math.min(a, y); b = Math.max(b, y); }
    }
  }
  return { from: a, to: b };
})();

export const eye = (s: number): P => toWorld(carPose(s), 0.1, -0.37);
const mirror = (s: number): P => toWorld(carPose(s), 0.75, 1.0);
export const riderHead = (y: number): P => ({ x: S.bikeX, y: y + 0.1 });

const inGlance = (s: number) => s - sTurn > C.glance[0] && s - sTurn < C.glance[1];

/** Blickrichtung der Fahrerin relativ zum Auto: erst Spiegel, dann nach rechts zu Mika und in die Seitenstraße. */
export function gazeAt(s: number): number {
  const k = s - sTurn;
  const mid = (C.glance[0] + C.glance[1]) / 2, half = (C.glance[1] - C.glance[0]) / 2;
  const g = clamp((half - Math.abs(k - mid)) / 1.6, 0, 1);
  const into = clamp((k + 9) / 4, 0, 1) * (1 - clamp((k - arc) / 4, 0, 1));
  return g * g * (3 - 2 * g) * 1.13 + into * 0.4;
}

/** Kann sie dich gerade sehen? Direkt nach vorn oder im rechten Spiegel. */
export function driverSees(st: State): boolean {
  if (!st.going) return false;
  const c = carPose(st.cs), me = riderHead(st.ry), e = eye(st.cs);
  const free = (from: P) => !cover.some((r) => blocks(r, from, me));
  const gaze = gazeAt(st.cs);
  if (!inGlance(st.cs) && Math.abs(bearing(e, c.h + gaze, me)) < C.gaze && free(e)) return true;
  if (inGlance(st.cs)) {
    const m = mirror(st.cs);
    // Ein Außenspiegel zeigt grob 25 Grad nach hinten außen.
    const b = bearing(m, c.h + Math.PI, me);
    if (b < 0.03 && b > -0.44 && free(m)) return true;
  }
  return false;
}

export const blinking = (st: State) => st.going && st.turn && st.cs > sTurn - C.blinkBefore && st.cs < sTurn + arc;
export const passerY = (t: number, i: number) => S.passers[i].startY + Math.max(0, t - S.passers[i].t) * S.passers[i].v;
export const AWAY = 999;

export const start = (kind: Kind = 'abbieger', spot = 0): State => (istOrt(kind) ? anfang(kind, spot, leer('ruhig', spot)) : leer(kind, spot));
const leer = (kind: Kind, spot: number): State => ({
  mw: 0, geh: 0, ab: false, will: false, w: 0, wv: 0, air: Infinity, tr: S.tor.rest, tv: 0, tAt: NONE, tHalt: NONE, ts: 0,
  t: 0, kind, spot, da: 0, oAt: NONE, cAt: NONE, plan: NONE, idle: 0, gap: Infinity, ry: zuFuss(kind) ? S.fuss.startY : S.rider.startY, rv: 0, my: zuFuss(kind) ? S.fuss.mika.y : S.rider.startY + 9, mv: 0, px: S.cross.start, py: 0, n: -1, going: false, turn: false, free: false, cs: 0, cv: C.cruise, seen: 0, ey: AWAY, ev: 0,
  rIn: NONE, rOut: NONE, cIn: NONE, cOut: NONE,
});

/** Ihr Tempo an Stelle s: rollen, abbremsen, Bogen, weg. */
export function drive(cs: number, cv: number, stop: boolean, dt: number) {
  const k = cs - sTurn;
  let want = k < 0 ? Math.min(C.cruise, Math.sqrt(C.turn ** 2 + 2 * C.dec * -k)) : k < arc + 2 ? C.turn : 8;
  if (stop) want = 0;
  const v = want < cv ? Math.max(want, cv - (stop ? 7 : 4) * dt) : Math.min(want, cv + C.acc * dt);
  return { cs: cs + ((cv + v) / 2) * dt, cv: v };
}

/** Wo ihr Auto sein muss, damit es sich mit dir kreuzt: je Zeitschritt, ab triggerY bei vollem Tempo. */
const plan = (() => {
  const out = [{ cs: 0, cv: C.cruise as number }];
  for (let i = 0; i < 900; i++) { const l = out[i]; out.push(drive(l.cs, l.cv, false, DT)); }
  return out;
})();
/** Deine Stelle, umgerechnet auf volles Tempo. Wer langsam ist, ist „weiter hinten“. */
export const virtualY = (st: State) => st.ry - (S.rider.vmax - st.rv) ** 2 / (2 * S.rider.acc);

/** Ab hier ragt ihr Auto in den Radweg. */
export const sEnter = (() => { let s = sTurn; while (!overlap(carRect(s), strip)) s += 0.05; return s; })();

/** Mika bleibt vor dir und wartet auf dich, nur nicht mitten in der Einmündung. */
export function mika(b: State, dt: number) {
  const inside = (a: number, c: number) => b.my > a && b.my < c;
  const slow = inside(zone.from - 13, zone.to + 7) || inside(S.cross.y - 15, S.cross.y + 3) || inside(S.tor.y - 13, S.tor.y + 4) || (istRoller(b.kind) && inside(S.roller.van.y - 12, S.roller.tuer.y + 9)) ? 3.6 : 0;
  const want = clamp(b.rv + (b.ry + S.mika.gap - b.my) * 0.6, slow, 6.2);
  b.mv += clamp(want - b.mv, -3 * dt, 2.4 * dt); b.my += b.mv * dt;
}
export const mikaInWay = (st: State) => st.my + 0.9 > zone.from - 2.5 && st.my - 0.9 < zone.to + 0.2;

/** Tritt an den Radweg heran, geht erst los, wenn du genug Zeit lässt, sonst nach dir, und dann den Gehweg entlang. */
export function pedestrian(b: State, dt: number) {
  const P = S.cross, d = P.y - 1.3 - b.ry, started = b.px > P.from + 0.01;
  if (b.px >= P.to) { b.py += P.v * dt; return; }
  if (b.px < P.from) { if (b.ry > P.y - P.appear) b.px = Math.min(P.from, b.px + P.v * dt); return; }
  const v = b.rv, t = d <= 0 ? 0 : (-v + Math.sqrt(v * v + 2 * S.rider.acc * d)) / S.rider.acc;
  const free = b.ry > P.y + 1.2 || (d > 0 && d < 23 && t > 2.1);
  if (started || (free && b.my > P.y + 1.5)) b.px = Math.min(P.to, b.px + P.v * dt);
}
/** Passanten. Wer rechts auf die Einmündung zugeht, bleibt spätestens drei Meter davor stehen. */
export const walkerY = (t: number, i: number) => {
  const w = S.walkers[i], y = w.y + w.v * t;
  return w.x > 0 && w.y < S.side.from ? Math.min(y, S.side.from - 3) : y;
};
/** Wo ein Passant gerade ist. Mit dem Scooter brauchst du den Gehweg, da gehen zwei von ihnen woanders. */
export function passant(st: State, i: number): { x: number; y: number; v: number } {
  const w = S.walkers[i];
  if (istRoller(st.kind) && i === 1) return { x: w.x, y: Math.min(-30 + st.t, S.side.from - 3), v: 1 };
  return { x: w.x, y: walkerY(st.t, i) - (istRoller(st.kind) && i === 0 ? 15 : 0), v: w.v };
}
export const walkerRect = (st: State): Rect => ({ x: st.px, y: S.cross.y - st.py, h: 0, len: 0.4, wid: 0.4 });

/** Das Auto, in dem jemand sitzt, und das Scharnier seiner rechten Vordertür. */
export const doorCar = (spot: number) => S.parked.find((p) => p.y === S.spots[spot])!;
export const hinge = (spot: number): P => { const p = doorCar(spot); return { x: (p.x ?? S.parkX) + DIM[p.kind].wid / 2, y: p.y + S.door.hinge }; };
export function doorRect(st: State): Rect {
  const a = st.da * S.door.angle, h = hinge(st.spot), l = S.door.len;
  return { x: h.x + (Math.sin(a) * l) / 2, y: h.y - (Math.cos(a) * l) / 2, h: Math.PI - a, len: l, wid: 0.08 };
}
/** Platz zwischen deinem Vorderrad und der ganz offenen Tür. */
export const room = (st: State) => hinge(st.spot).y - Math.cos(S.door.angle) * S.door.len - (st.ry + DIM.rad.len / 2);
/** Zeit für die Strecke d, wenn du einfach weiterrollst. */
export function rollTime(d: number, v: number) {
  const { vmax, acc } = S.rider, up = (vmax ** 2 - v ** 2) / (2 * acc);
  return d <= up ? (-v + Math.sqrt(v * v + 2 * acc * d)) / acc : (vmax - v) / acc + (d - up) / vmax;
}

/** Wo sie gerade sein müsste, um sich mit dir zu kreuzen. Weit hinten rollt sie mit gleichem Tempo an. */
export function meet(y: number) {
  const k = (y - C.triggerY) / S.rider.vmax;
  return k < 0 ? { cs: k * C.cruise, cv: C.cruise as number } : plan[Math.min(plan.length - 1, Math.round(k / DT))];
}

/** Luft: Zeit zwischen dem einen, der die Fläche verlässt, und dem anderen, der sie betritt. */
export function luft(st: State): number {
  if (st.rIn < 0 || st.cIn < 0) return Infinity;
  if (st.cOut >= 0 && st.rIn >= st.cOut) return st.rIn - st.cOut;
  if (st.rOut >= 0 && st.cIn >= st.rOut) return st.cIn - st.rOut;
  return 0;
}

/** Wo du gerade bist, zu Fuß, auf dem Rad oder dem Scooter. */
export const you = (st: State): Pose => (st.o ? ich(st) : zuFuss(st.kind) ? walkPose(st.w) : istRoller(st.kind) ? rollerPose(st.ry) : { x: S.bikeX, y: st.ry, h: 0 });
/** Wo das wichtige Auto ist. */
export const carAt = (st: State, i = 0): Pose => (zuFuss(st.kind) ? { x: S.lane, y: carY(st, i), h: 0 } : carPose(st.cs));
export const sTurnStart = sTurn;
export const doorOpen = (st: State) => st.oAt >= 0 && st.cAt < 0;

// ---- Der Kombi in der Tordurchfahrt. Er steht in jeder Radfahrt da.
export const torPose = (tr: number): Pose => ({ x: tr + DIM.kombi.len / 2, y: S.tor.y, h: Math.PI / 2 });
export const torRect = (tr: number): Rect => ({ ...torPose(tr), len: DIM.kombi.len, wid: DIM.kombi.wid });
export const torAuge = (tr: number): P => toWorld(torPose(tr), 0.1, -0.37);
const mauern: Rect[] = [-1, 1].map((s) => ({ x: S.tor.wand + S.tor.tief / 2, y: S.tor.y + s * (S.tor.breit / 2 + 10), h: 0, len: 20, wid: S.tor.tief }));
/** Ist zwischen ihr und dir keine Mauer? */
export const torFrei = (st: State) => !mauern.some((m) => blocks(m, torAuge(st.tr), riderHead(st.ry)));
/** Rückfahrlicht. In manchen Fahrten geht es an derselben Stelle an, und sie bleibt trotzdem stehen. */
export const torLicht = (st: State) => (st.kind === 'einfahrt' ? st.tAt >= 0 && st.tHalt < 0 : !zuFuss(st.kind) && st.spot !== 1 && st.ry > S.tor.y - S.tor.licht);
