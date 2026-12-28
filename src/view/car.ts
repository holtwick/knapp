import * as THREE from 'three';
import { Bag, loft } from './bag';
import { DIM, SCENE as S } from '../sim/scene';
import { blobShadow, chat, dials, navi } from './paint';

type Kind = 'auto' | 'kombi' | 'van';
const DARK = 0x17191c, CHROME = 0xb4babe;

/** Karosserie: f (vorn = +), halbe Breite, Unterkante, Oberkante. */
const BODY: Record<Kind, number[][]> = {
  kombi: [[-2.3, 0.72, 0.42, 0.78], [-2.25, 0.82, 0.33, 0.92], [-2.08, 0.885, 0.27, 0.985], [-1.4, 0.91, 0.23, 0.99], [0, 0.91, 0.21, 0.965], [0.95, 0.91, 0.21, 0.945], [1.5, 0.9, 0.23, 0.885], [1.95, 0.865, 0.25, 0.8], [2.18, 0.79, 0.29, 0.715], [2.27, 0.71, 0.36, 0.63], [2.3, 0.62, 0.42, 0.56]],
  auto: [[-2.15, 0.7, 0.42, 0.8], [-2.1, 0.8, 0.33, 0.93], [-1.95, 0.86, 0.27, 0.985], [-1.3, 0.89, 0.23, 0.98], [0, 0.89, 0.21, 0.95], [0.85, 0.89, 0.21, 0.93], [1.35, 0.88, 0.23, 0.87], [1.8, 0.845, 0.25, 0.785], [2.03, 0.77, 0.29, 0.7], [2.12, 0.69, 0.36, 0.62], [2.15, 0.6, 0.42, 0.55]],
  van: [[-2.8, 0.9, 0.42, 2.26], [-2.76, 0.97, 0.36, 2.36], [-2.5, 1, 0.3, 2.42], [0, 1, 0.28, 2.43], [1.3, 1, 0.28, 2.4], [1.55, 1, 0.28, 2.28], [2.34, 0.985, 0.28, 1.3], [2.55, 0.95, 0.3, 1.14], [2.74, 0.86, 0.36, 0.98], [2.8, 0.74, 0.44, 0.82]],
};
/** Fensterteil: f und Dachhöhe. */
const TOP: Record<'auto' | 'kombi', number[][]> = {
  kombi: [[-2.14, 0.97], [-2.02, 1.22], [-1.86, 1.42], [-1.6, 1.465], [-0.7, 1.49], [0.05, 1.475], [0.28, 1.42], [0.65, 1.2], [1.08, 0.93]],
  auto: [[-1.98, 0.96], [-1.6, 1.22], [-1.24, 1.39], [-0.95, 1.43], [-0.4, 1.455], [0.05, 1.44], [0.26, 1.385], [0.6, 1.18], [1.0, 0.91]],
};
const AXLE: Record<Kind, number[]> = { kombi: [1.42, -1.38], auto: [1.32, -1.26], van: [1.78, -1.7] };

const section = ([f, w, lo, hi]: number[]) => ({ f, pts: [[w * 0.84, lo], [w * 0.96, lo + 0.05], [w * 0.995, lo + 0.2], [w, lo + (hi - lo) * 0.62], [w * 0.985, hi - 0.1], [w * 0.945, hi - 0.03], [w * 0.8, hi], [0, hi + 0.025]] });
const cabinW = (w: number, y: number) => w * 0.915 - (y - 0.94) * 0.33;
const cabin = (w: number, [f, y]: number[], d = 0) => ({ f, pts: [[w * 0.915, Math.min(0.94, y)], [cabinW(w, y) + d, y - 0.045], [cabinW(w, y) - 0.09 + d, y + 0.005 + d], [0, y + 0.03 + d]] });

const glassMat = new THREE.MeshStandardMaterial({ color: 0x0c1116, roughness: 0.06, metalness: 0.35, envMapIntensity: 1.5 });
const detailMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 });
const wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, envMapIntensity: 0.5 });
let shade: any;

const tyre = (() => {
  const b = new Bag();
  b.add(new THREE.TorusGeometry(0.25, 0.075, 8, 22), 0x131416, 0, 0, 0, 0, Math.PI / 2, 0, [1, 1, 1.25]);
  b.add(new THREE.CylinderGeometry(0.21, 0.21, 0.13, 24), 0x2a2d31, 0, 0, 0, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; b.rod([s * 0.075, 0, 0], [s * 0.068, Math.cos(a) * 0.205, Math.sin(a) * 0.205], 0.03, 0x878d92, 6, 0.024); }
  return b.geometry();
})();

const cache = new Map<string, { paint: any; glass: any; detail: any }>();
/** Mit bare fehlt der rechte Außenspiegel, er hängt dann an der beweglichen Tür. */
function shape(kind: Kind, bare = false) {
  const hit = cache.get(kind + bare); if (hit) return hit;
  const w = DIM[kind].wid / 2, L = DIM[kind].len / 2, van = kind === 'van';
  const paint = new Bag().add(loft(BODY[kind].map(section)), 0xffffff), glass = new Bag(), d = new Bag();
  if (kind !== 'van') {
    const top = TOP[kind], n = top.length;
    glass.add(loft(top.map((k) => cabin(w, k))), 0);
    paint.add(loft(top.slice(2, n - 2).map(([f, y]) => ({ f, pts: cabin(w, [f, y], 0.012).pts.slice(1) }))), 0xffffff);
    const at = (i: number) => [cabinW(w, top[i][1]) + 0.004, top[i][1] - 0.03, -top[i][0]], foot = (f: number) => [w * 0.915, 0.94, -f];
    for (const s of [-1, 1]) {
      const m = (p: number[]) => [s * p[0], p[1], p[2]];
      paint.rod(m(foot(top[n - 1][0] - 0.02)), m(at(n - 2)), 0.032, 0xffffff).rod(m(at(n - 2)), m(at(n - 3)), 0.03, 0xffffff);
      paint.rod(m(foot(top[0][0] + 0.05)), m(at(1)), 0.036, 0xffffff).rod(m(at(1)), m(at(2)), 0.036, 0xffffff);
      for (const f of [-0.28, -1.2]) d.rod(m([w * 0.918, 0.94, -f]), m([cabinW(w, 1.44) + 0.006, 1.42, -f + 0.06]), 0.034, DARK);
      d.box(0.012, 0.022, 2.7, CHROME, s * (w * 0.945), 0.955, 0.35);
    }
  } else {
    glass.add(new THREE.BoxGeometry(1.72, 0.02, 1.16), 0, 0, 1.815, -1.975, -0.892);
    for (const s of [-1, 1]) { glass.box(0.02, 0.62, 0.95, 0, s * 0.992, 1.72, -1.2); d.box(0.012, 1.5, 0.02, 0x50565c, s * 1.0, 1.3, -0.62).box(0.012, 0.03, 2.9, 0x6a7076, s * 1.0, 1.15, 1.0); }
    d.box(0.012, 1.75, 0.012, 0x50565c, 0, 1.35, 2.805);
  }
  const nose = van ? 0.86 : 0.655, tail = van ? 1.3 : 0.83;
  d.soft(w * 1.05, 0.13, 0.08, 0.03, DARK, 0, nose - 0.13, -L + 0.015).box(w * 0.95, 0.012, 0.09, CHROME, 0, nose - 0.1, -L + 0.012);
  d.soft(w * 1.55, 0.12, 0.12, 0.04, DARK, 0, 0.4, -L + 0.06).soft(w * 1.6, 0.14, 0.12, 0.04, DARK, 0, 0.42, L - 0.05);
  for (const z of [-L - 0.002, L + 0.002]) d.box(0.5, 0.11, 0.02, 0xe9e9e4, 0, z < 0 ? 0.42 : van ? 0.62 : 0.6, z < 0 ? z - 0.002 : z + 0.012);
  for (const s of [-1, 1]) {
    d.soft(0.3, 0.085, 0.1, 0.03, 0x9fabb3, s * (w - 0.29), nose + 0.01, -L + 0.115, 0, s * -0.52);
    d.soft(0.13, van ? 0.42 : 0.2, 0.16, 0.03, 0x8e1a17, s * (w - 0.17), tail, L - 0.13);
    const mz = van ? -1.95 : -0.78, my = van ? 1.42 : 1.02;
    if (!bare || s < 0) d.soft(0.2, van ? 0.3 : 0.14, 0.11, 0.04, DARK, s * (w + 0.13), my, mz).rod([s * (w - 0.08), my - 0.05, mz], [s * (w + 0.08), my - 0.03, mz], 0.018, DARK);
    if (!van) for (const f of [0.8, -0.28, -1.12]) d.box(0.008, 0.62, 0.01, 0x24272b, s * (w + 0.0005), 0.6, -f);
    if (!van) for (const f of [0.0, -0.88]) d.soft(0.025, 0.022, 0.17, 0.01, CHROME, s * (w + 0.004), 0.8, -f + 0.03);
    d.box(0.03, 0.09, L * 1.15, DARK, s * (w - 0.012), 0.27, 0);
    for (const a of AXLE[kind]) d.add(new THREE.CylinderGeometry(0.385, 0.385, 0.2, 28), 0x0b0c0d, s * (w - 0.094), 0.34, -a, 0, 0, Math.PI / 2);
  }
  const r = { paint: paint.geometry(), glass: glass.geometry(), detail: d.geometry() };
  cache.set(kind + bare, r); return r;
}

export function makeCar(kind: Kind, color: number, rolling = false): any {
  const o = new THREE.Group(), g = shape(kind), w = DIM[kind].wid / 2;
  const body = new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.15 });
  for (const [geo, mat] of [[g.paint, body], [g.glass, glassMat], [g.detail, detailMat]]) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; o.add(m); }
  const wheels = AXLE[kind].flatMap((a) => [-1, 1].map((s) => { const m = new THREE.Mesh(tyre, wheelMat); m.position.set(s * (w - 0.075), 0.325, -a); m.castShadow = rolling; m.receiveShadow = true; o.add(m); return m; }));
  shade ??= new THREE.MeshBasicMaterial({ map: blobShadow(), transparent: true, depthWrite: false, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
  const under = new THREE.Mesh(new THREE.PlaneGeometry(DIM[kind].wid * 1.45, DIM[kind].len * 1.2), shade);
  under.rotation.x = -Math.PI / 2; under.position.y = 0.014; o.add(under);
  return Object.assign(o, { body, under, roll: (s: number) => { for (const k of wheels) k.rotation.x = -s / 0.325; } });
}

export interface Spot { x: number; y: number; rot?: number; kind: Kind; color: number }
/** Alle stehenden Autos: je Form ein paar Zeichenaufrufe, gezeichnet wird nur, was in der Nähe ist. */
export function parkedCars(spots: Spot[]) {
  const group = new THREE.Group(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  const paint = new THREE.MeshStandardMaterial({ roughness: 0.34, metalness: 0.3, envMapIntensity: 1.25 });
  const flat = new THREE.MeshBasicMaterial({ map: blobShadow(), transparent: true, depthWrite: false, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
  const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
  const kinds = (['auto', 'kombi', 'van'] as Kind[]).map((kind) => {
    const all = spots.filter((p) => p.kind === kind), g = shape(kind), w = DIM[kind].wid / 2;
    const make = (geo: any, mat: any, n: number, cast: boolean) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; group.add(m); return m; };
    return { all, w, kind, body: make(g.paint, paint, all.length, true), rest: [make(g.glass, glassMat, all.length, true), make(g.detail, detailMat, all.length, false)], wheels: make(tyre, wheelMat, all.length * 4, false), under: make(plane, flat, all.length, false) };
  });
  let last = NaN;
  const update = (y: number, back: boolean, skip: number, ghosts: readonly number[] = []) => {
    const key = Math.round(y / 4) * 2 + (back ? 1 : 0) + skip * 1e4 + ghosts.length * 1e7; if (key === last) return; last = key;
    for (const k of kinds) {
      let n = 0, w = 0;
      // Nahe zuerst: Räder bekommen nur die vorderen, weit weg sieht man ohnehin nur dunkle Radkästen.
      for (const p of [...k.all].sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y))) {
        if (p.y < y - (back ? 42 : 14) || p.y > y + 80 || ((p.y === skip || ghosts.includes(p.y)) && !p.rot)) continue;
        const q = new THREE.Quaternion().setFromAxisAngle(up, p.rot ?? 0), m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, 0, -p.y), q, one);
        k.body.setMatrixAt(n, m); k.body.setColorAt(n, new THREE.Color(p.color)); for (const r of k.rest) r.setMatrixAt(n, m);
        if (Math.abs(p.y - y) < 32) w = n + 1;
        AXLE[k.kind].forEach((a, i) => [-1, 1].forEach((s, j) => k.wheels.setMatrixAt(n * 4 + i * 2 + j, m.clone().multiply(new THREE.Matrix4().makeTranslation(s * (k.w - 0.075), 0.325, -a)))));
        k.under.setMatrixAt(n, m.clone().multiply(new THREE.Matrix4().makeScale(DIM[k.kind].wid * 1.45, 1, DIM[k.kind].len * 1.2).setPosition(0, 0.014, 0)));
        n++;
      }
      for (const r of [k.body, ...k.rest, k.under]) { r.count = n; r.instanceMatrix.needsUpdate = true; }
      k.wheels.count = w * 4; k.wheels.instanceMatrix.needsUpdate = true; if (k.body.instanceColor) k.body.instanceColor.needsUpdate = true;
    }
  };
  return { group, update };
}

/** Ein geparktes Auto, das sich durchsichtig machen lässt. */
export function makeGhost(kind: Kind, color: number): any {
  const o = makeCar(kind, color), mats: any[] = [];
  for (const m of o.children) if (m !== o.under) { m.material = m.material.clone(); m.material.transparent = true; mats.push({ m: m.material, full: m.material.opacity, rest: m === o.children[0] ? 0.3 : 0.1 }); m.castShadow = false; }
  return Object.assign(o, { fade: (k: number) => { for (const q of mats) { q.m.opacity = q.full * (1 - k * (1 - q.rest)); q.m.depthWrite = k < 0.02; } o.under.visible = k < 0.5; } });
}

const lamp = (c: number) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
/** Fahrlicht für alle, die unterwegs sind. */
export function addLights(car: any, kind: Kind) {
  const w = DIM[kind].wid / 2, L = DIM[kind].len / 2, b = new THREE.BoxGeometry(0.2, 0.035, 0.03);
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(b, lamp(0xfff2d8)); f.position.set(s * (w - 0.3), 0.665, -L + 0.07); f.rotation.y = s * -0.52;
    const r = new THREE.Mesh(b, lamp(0xc02a20)); r.position.set(s * (w - 0.15), 0.86, L - 0.035); r.scale.x = 0.55; car.add(f, r);
  }
}

const leather = 0x25282c, soft = 0x34383d, head = 0x8b8a86, seat = 0x41454a;
/** Armaturenbrett, Sitze, Säulen, Türen. Mit open fehlt die rechte Vordertür, sie bewegt sich dann eigens. */
function cockpit(b: Bag, open: boolean) {
  const curve = (pts: number[][], wid: number) => {
    const s = new THREE.Shape(new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(40));
    const g = new THREE.ExtrudeGeometry(s, { depth: wid, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -wid / 2); g.rotateY(Math.PI / 2); return g;
  };
  b.add(curve([[1.12, 0.84], [1.0, 0.9], [0.84, 0.925], [0.7, 0.91], [0.635, 0.86], [0.63, 0.79], [0.66, 0.68], [0.74, 0.55], [0.9, 0.48], [1.12, 0.48]], 1.56), leather);
  b.box(1.5, 0.012, 0.012, CHROME, 0, 0.8, -0.626).box(1.5, 0.05, 0.02, soft, 0, 0.765, -0.632);
  for (const x of [-0.69, -0.12, 0.1, 0.68]) { b.soft(0.15, 0.075, 0.03, 0.012, 0x0d0f11, x, 0.855, -0.632); for (let i = 0; i < 4; i++) b.box(0.13, 0.004, 0.012, 0x4b5056, x, 0.832 + i * 0.015, -0.614); }
  b.add(new THREE.CylinderGeometry(0.19, 0.19, 0.17, 28, 1, false, 0, Math.PI), leather, -0.37, 0.89, -0.7, Math.PI / 2, Math.PI / 2, 0, [0.62, 1, 1]);
  b.soft(0.34, 0.2, 0.03, 0.012, 0x0b0c0e, 0, 0.98, -0.7, -0.1);
  b.soft(0.3, 0.3, 1.1, 0.05, leather, 0, 0.4, -0.2).rod([0, 0.55, -0.32], [0, 0.68, -0.34], 0.012, CHROME).blob(0.032, 0.036, 0.032, 0x0e1012, 0, 0.7, -0.34);
  for (const s of [-1, 1]) {
    b.rod([s * 0.83, 0.9, -1.1], [s * 0.65, 1.4, -0.33], 0.042, soft, 12, 0.036).rod([s * 0.65, 1.4, -0.33], [s * 0.63, 1.44, 0.4], 0.035, soft, 12);
    b.soft(0.07, 0.62, 0.17, 0.03, soft, s * 0.735, 1.16, 0.42, 0, 0, s * 0.27);
    if (s < 0 || !open) b.soft(0.09, 0.56, 1.5, 0.035, leather, s * 0.835, 0.63, -0.32).soft(0.075, 0.05, 1.5, 0.022, soft, s * 0.82, 0.925, -0.32).soft(0.12, 0.06, 0.5, 0.025, soft, s * 0.77, 0.72, -0.15).soft(0.02, 0.025, 0.12, 0.009, CHROME, s * 0.785, 0.83, -0.45);
    b.soft(0.09, 0.56, 1.3, 0.035, leather, s * 0.835, 0.63, 1.15).soft(0.075, 0.05, 1.3, 0.022, soft, s * 0.82, 0.93, 1.15);
    b.soft(0.5, 0.66, 0.15, 0.06, seat, s * 0.38, 0.86, 0.36, 0.2).soft(0.52, 0.16, 0.52, 0.06, seat, s * 0.38, 0.5, 0.06, 0.08).soft(0.27, 0.17, 0.1, 0.045, seat, s * 0.38, 1.28, 0.47, 0.12);
    b.rod([s * 0.38 - 0.06, 1.12, 0.42], [s * 0.38 - 0.06, 1.24, 0.46], 0.007, CHROME).rod([s * 0.38 + 0.06, 1.12, 0.42], [s * 0.38 + 0.06, 1.24, 0.46], 0.007, CHROME);
  }
  b.box(1.32, 0.03, 2.3, head, 0, 1.465, 0.8).soft(1.3, 0.05, 0.09, 0.02, head, 0, 1.43, -0.32).box(1.7, 0.05, 3, 0x101214, 0, 0.2, 0.3);
  b.soft(0.24, 0.07, 0.035, 0.02, 0x0c0e10, 0, 1.345, -0.47, 0.1, -0.25).rod([0, 1.37, -0.47], [0, 1.43, -0.42], 0.01, 0x0c0e10);
  if (!open) b.soft(0.33, 0.24, 0.07, 0.035, DARK, 1.06, 1.08, -0.665, 0, -0.62).rod([0.86, 0.94, -0.72], [1.0, 0.98, -0.7], 0.02, DARK);
}

/** Lenkrad mit Händen und Armen. Liefert die Funktion zum Einschlagen. */
function lenkrad(inside: any) {
  const wheel = new THREE.Group(), wb = new Bag(1);
  wb.add(new THREE.TorusGeometry(0.185, 0.0155, 12, 48), 0x141619).soft(0.12, 0.1, 0.035, 0.016, 0x1e2125, 0, -0.01, 0);
  wb.soft(0.17, 0.032, 0.018, 0.008, 0x1e2125, -0.11, 0, 0).soft(0.17, 0.032, 0.018, 0.008, 0x1e2125, 0.11, 0, 0).soft(0.034, 0.14, 0.018, 0.008, 0x1e2125, 0, -0.11, 0).blob(0.02, 0.02, 0.004, CHROME, 0, 0, 0.018);
  for (const s of [-1, 1]) { // Hände liegen auf dem Kranz
    wb.blob(0.024, 0.046, 0.036, 0xc09070, s * 0.198, 0.02, 0.018, 0, 0, s * -0.1).blob(0.014, 0.032, 0.014, 0xc09070, s * 0.172, 0.045, 0.024, 0, 0, s * 0.6);
    for (let i = 0; i < 4; i++) wb.blob(0.025, 0.0105, 0.013, 0xc09070, s * 0.18, 0.045 - i * 0.02, -0.012);
  }
  wheel.add(wb.mesh({ rough: 0.6, env: 0.4 })); wheel.position.set(-0.37, 0.9, -0.5); wheel.rotation.x = -0.38;
  inside.add(wheel);
  const sleeve = new THREE.MeshStandardMaterial({ color: 0x54606e, roughness: 0.95 });
  const arms = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.05, 1, 16), sleeve); m.castShadow = m.receiveShadow = true; inside.add(m); return { s, m }; });
  const steer = (a: number) => {
    wheel.rotation.z = -a; wheel.updateMatrix();
    for (const { s, m } of arms) {
      const hand = new THREE.Vector3(s * 0.205, -0.02, 0.045).applyMatrix4(wheel.matrix), elbow = new THREE.Vector3(-0.37 + s * 0.27, 0.6, -0.12), d = hand.clone().sub(elbow);
      m.position.copy(elbow).add(hand).multiplyScalar(0.5); m.scale.y = d.length(); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    }
  };
  steer(0);
  return steer;
}
/** Anzeige in der Mitte: Der Rückwärtsgang ist drin. */
function gangR() {
  const e = document.createElement('canvas'); e.width = 256; e.height = 144; const g = e.getContext('2d')!; g.fillStyle = '#0c1116'; g.fillRect(0, 0, 256, 144);
  g.font = '700 104px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('R', 74, 78);
  g.strokeStyle = '#ffc20e'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(180, 26); g.lineTo(180, 112); g.moveTo(150, 84); g.lineTo(180, 114); g.lineTo(210, 84); g.stroke();
  const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const HER = [0xa9b4bb, 0x7d2d28, 0x35506b];

/** Ihr Auto: mit Blinkern, Bremslicht und einem Innenraum für den Blickwechsel. */
export function makeHerCar(): any {
  const o = new THREE.Group(), outer = makeCar('kombi', HER[0], true), w = DIM.kombi.wid / 2, L = DIM.kombi.len / 2;
  addLights(outer, 'kombi'); o.add(outer);
  const blink = new THREE.Group(), stop = new THREE.Group(), amber = lamp(0xffa21f), red = lamp(0xff2f22);
  const put = (g: any, mat: any, x: number, y: number, z: number, a: number, b: number, c: number) => { const q = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), mat); q.position.set(x, y, z); g.add(q); };
  put(blink, amber, w - 0.1, 0.66, -L + 0.17, 0.1, 0.09, 0.22); put(blink, amber, w - 0.13, 0.77, L - 0.05, 0.14, 0.08, 0.06); put(blink, amber, w + 0.23, 1.03, -0.8, 0.03, 0.06, 0.09);
  // Weicher Lichthof um den Blinker, damit er auch auf dem Handy auffällt
  const halo = document.createElement('canvas'); halo.width = halo.height = 64; const hg = halo.getContext('2d')!, k = hg.createRadialGradient(32, 32, 2, 32, 32, 32);
  k.addColorStop(0, 'rgba(255,175,60,.95)'); k.addColorStop(0.3, 'rgba(255,140,20,.4)'); k.addColorStop(1, 'rgba(255,120,0,0)'); hg.fillStyle = k; hg.fillRect(0, 0, 64, 64);
  const hm = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(halo), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (const [x, y, z, s] of [[w + 0.02, 0.66, -L + 0.12, 0.8], [w - 0.05, 0.77, L + 0.05, 0.8], [w + 0.25, 1.03, -0.8, 0.45]]) { const q = new THREE.Sprite(hm); q.position.set(x, y, z); q.scale.setScalar(s); blink.add(q); }
  for (const s of [-1, 1]) put(stop, red, s * (w - 0.15), 0.87, L - 0.035, 0.12, 0.1, 0.04);
  put(stop, red, 0, 1.4, 1.93, 0.4, 0.03, 0.03);
  outer.add(blink, stop);

  // ---- Innenraum. Ihr Auge liegt bei (−0,37 | 1,2 | −0,1), vorn ist −z.
  const inside = new THREE.Group(), b = new Bag(1);
  cockpit(b, false);
  inside.add(b.mesh({ rough: 0.72, env: 0.45 }));
  const hood = new THREE.Mesh(new Bag().add(loft(BODY.kombi.filter((k) => k[0] >= 0.95).map(section)), 0xffffff).geometry(), outer.body); hood.receiveShadow = true; inside.add(hood);
  const show = (map: any, a: number, c: number, x: number, y: number, z: number, rx: number) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(a, c), new THREE.MeshBasicMaterial({ map, toneMapped: false })); q.position.set(x, y, z); q.rotation.x = rx; inside.add(q); return q; };
  show(dials(), 0.27, 0.105, -0.37, 0.945, -0.606, -0.12); const way = show(navi(), 0.31, 0.175, 0, 0.98, -0.683, -0.1);

  const steer = lenkrad(inside);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.18), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  glass.position.set(1.0388, 1.08, -0.6355); glass.rotation.y = -0.62; inside.add(glass);
  inside.visible = false; o.add(inside);
  return Object.assign(o, { outer, inside, blink, stop, steer, glass, navi: way });
}

/** Das geparkte Auto, in dem jemand sitzt: durchsichtige Scheiben, eine Tür, die aufgeht, und ein Innenraum für ihren Blick. */
export function makeDoorCar(): any {
  const o = new THREE.Group(), outer = makeCar('auto', 0xffffff), w = DIM.auto.wid / 2, len = S.door.len, z0 = -S.door.hinge;
  outer.children[1].material = new THREE.MeshStandardMaterial({ color: 0x1a232b, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.2, transparent: true, opacity: 0.42, depthWrite: false });
  outer.children[2].geometry = shape('auto', true).detail;
  const p = new Bag(), coat = 0xb5553f, skinTone = 0xc09070;
  for (const s of [-1, 1]) p.soft(0.46, 0.36, 0.12, 0.05, 0x2d3136, s * 0.36, 0.98, 0.3, 0.2).soft(0.2, 0.13, 0.08, 0.035, 0x2d3136, s * 0.35, 1.22, 0.36, 0.12);
  p.soft(1.15, 0.2, 0.12, 0.05, 0x2d3136, 0, 0.98, 1.12, 0.2);
  p.blob(0.2, 0.2, 0.12, coat, 0.37, 1.0, 0.08).rod([0.37, 1.1, 0.06], [0.37, 1.18, 0.03], 0.05, skinTone, 10).blob(0.08, 0.105, 0.092, skinTone, 0.41, 1.26, -0.01);
  outer.add(p.mesh({ rough: 0.9 }));
  // Mal sitzt eine Frau da, mal ein Mann
  const frau = new Bag().blob(0.098, 0.11, 0.105, 0xb98a4e, 0.41, 1.29, 0.03).blob(0.08, 0.14, 0.055, 0xb98a4e, 0.42, 1.17, 0.09).mesh({ rough: 0.9 }), mann = new Bag().blob(0.088, 0.085, 0.098, 0x3a2a20, 0.41, 1.315, 0.018).mesh({ rough: 0.9 });
  const sitzt = (m: boolean) => { mann.visible = m; frau.visible = !m; }; sitzt(false); outer.add(frau, mann);
  // Innenlicht an: Wer hinschaut, sieht von hinten, dass hier jemand sitzt
  const halo = document.createElement('canvas'); halo.width = halo.height = 64; const hg = halo.getContext('2d')!, hk = hg.createRadialGradient(32, 32, 1, 32, 32, 32); hk.addColorStop(0, 'rgba(255,222,160,.8)'); hk.addColorStop(0.4, 'rgba(255,196,120,.32)'); hk.addColorStop(1, 'rgba(255,180,90,0)'); hg.fillStyle = hk; hg.fillRect(0, 0, 64, 64);
  const cabinLight = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(halo), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); cabinLight.position.set(0.1, 1.27, -0.12); cabinLight.scale.set(1.5, 0.75, 1); outer.add(cabinLight);
  const redHalo = cabinLight.material.clone(); redHalo.color = new THREE.Color(0xff4a30);
  for (const s of [-1, 1]) {
    // Etwas größer als das dunkle Rücklicht darunter und weit genug hinten, sonst ragt der Lack durch
    const r = new THREE.Mesh(new Bag().soft(0.15, 0.17, 0.2, 0.03, 0xffffff, s * (w - 0.17), 0.83, DIM.auto.len / 2 - 0.075).geometry(), lamp(0xff3322));
    const q = new THREE.Sprite(redHalo); q.position.set(s * (w - 0.17), 0.83, DIM.auto.len / 2 + 0.06); q.scale.setScalar(0.62); outer.add(r, q);
  }
  // Loch in der Karosserie und ein Bein, nur zu sehen, solange die Tür offen ist
  const hole = new THREE.Group(), dark = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.05, 0.6), new THREE.MeshBasicMaterial({ color: 0x0b0c0e })); dark.rotation.y = Math.PI / 2; dark.position.set(w + 0.006, 0.62, z0 + len / 2); hole.add(dark);
  const leg = new Bag().rod([w - 0.12, 0.62, z0 + 0.62], [w + 0.13, 0.5, z0 + 0.48], 0.075, 0x2f3a4c, 12).rod([w + 0.13, 0.5, z0 + 0.48], [w + 0.16, 0.2, z0 + 0.45], 0.06, 0x2f3a4c, 12, 0.048).blob(0.05, 0.045, 0.12, 0xe9e6de, w + 0.17, 0.15, z0 + 0.4).mesh({ rough: 0.9 }); hole.add(leg); outer.add(hole);

  // Die Tür, gebaut um ihr Scharnier: außen Lack, innen Verkleidung, darüber Rahmen und Scheibe
  const door = new THREE.Group(), skinOut = new THREE.Mesh(new Bag().soft(0.06, 0.63, len - 0.02, 0.025, 0xffffff, -0.03, 0.625, len / 2).rod([-0.06, 0.93, 0.02], [-0.21, 1.38, 0.44], 0.026, 0xffffff).rod([-0.21, 1.38, 0.44], [-0.23, 1.4, len - 0.03], 0.024, 0xffffff).rod([-0.23, 1.4, len - 0.03], [-0.06, 0.93, len - 0.02], 0.026, 0xffffff).geometry(), outer.body);
  skinOut.castShadow = skinOut.receiveShadow = true;
  const lining = new Bag(1).soft(0.05, 0.56, len - 0.08, 0.02, leather, -0.075, 0.62, len / 2).soft(0.06, 0.05, len - 0.06, 0.02, soft, -0.07, 0.925, len / 2).soft(0.09, 0.06, 0.42, 0.025, soft, -0.125, 0.72, 0.66).soft(0.02, 0.025, 0.12, 0.009, CHROME, -0.112, 0.83, 0.34).soft(0.012, 0.02, 0.17, 0.005, CHROME, 0.004, 0.8, 0.88).mesh({ rough: 0.7, env: 0.45 });
  const pane = new THREE.BufferGeometry(); pane.setAttribute('position', new THREE.Float32BufferAttribute([-0.06, 0.93, 0.02, -0.21, 1.38, 0.44, -0.23, 1.4, len - 0.03, -0.06, 0.93, len - 0.02], 3)); pane.setIndex([0, 1, 2, 0, 2, 3]); pane.computeVertexNormals();
  door.add(skinOut, lining, new THREE.Mesh(pane, new THREE.MeshStandardMaterial({ color: 0x9fb2bf, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide })));
  // Türleuchte und Lichtschein auf dem Pflaster, wie bei echten Autos
  const red = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.012), lamp(0xff3a28)); red.position.set(-0.075, 0.45, len - 0.02); door.add(red);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d')!, k = g.createRadialGradient(32, 32, 2, 32, 32, 32); k.addColorStop(0, 'rgba(255,226,170,.75)'); k.addColorStop(1, 'rgba(255,210,140,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.set(w + 0.65, 0.115, z0 + 0.7); hole.add(glow);
  door.position.set(w, 0, z0); o.add(outer, door);
  // Der Außenspiegel sitzt an der Tür und schwingt mit ihr auf
  const arm = new THREE.Group(), glass = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.15), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  arm.add(new Bag(1).soft(0.265, 0.18, 0.075, 0.035, DARK, 0.165, 1.06, 0.1, 0, -0.42).rod([-0.05, 0.95, 0.09], [0.08, 1.0, 0.09], 0.022, DARK).mesh({ rough: 0.6, env: 0.6 }));
  glass.position.set(0.165 - Math.sin(0.42) * 0.0385, 1.06, 0.1 + Math.cos(0.42) * 0.0385); glass.rotation.y = -0.42; arm.add(glass); arm.position.copy(door.position); o.add(arm);

  const inside = new THREE.Group(), b = new Bag(1); cockpit(b, true);
  // Lenkrad ohne Hände, ihre Knie und das Handy
  b.add(new THREE.TorusGeometry(0.185, 0.0155, 10, 36), 0x141619, -0.37, 0.9, -0.5, -0.38).soft(0.3, 0.05, 0.03, 0.012, 0x1e2125, -0.37, 0.9, -0.5, -0.38);
  for (const s of [-1, 1]) b.rod([0.38 + s * 0.1, 0.62, 0.08], [0.38 + s * 0.11, 0.7, -0.38], 0.085, 0x2f3a4c, 14, 0.07).rod([0.38 + s * 0.11, 0.7, -0.38], [0.38 + s * 0.11, 0.3, -0.52], 0.07, 0x2f3a4c, 14, 0.055);
  inside.add(b.mesh({ rough: 0.72, env: 0.45 }));
  const hood = new THREE.Mesh(new Bag().add(loft(BODY.auto.filter((k) => k[0] >= 0.85).map(section)), 0xffffff).geometry(), outer.body); hood.receiveShadow = true; inside.add(hood);
  const phone = new THREE.Group(), screen = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.138), new THREE.MeshBasicMaterial({ map: chat(), toneMapped: false })); screen.position.z = 0.0052;
  const hand = new Bag(1).soft(0.072, 0.148, 0.009, 0.004, 0x0b0c0e, 0, 0, 0).blob(0.03, 0.05, 0.024, skinTone, 0.022, -0.06, -0.026).blob(0.011, 0.034, 0.012, skinTone, 0.043, -0.012, 0.004, 0, 0, 0.35).rod([0.03, -0.09, -0.03], [0.12, -0.27, 0.04], 0.03, coat, 14, 0.045);
  for (let i = 0; i < 4; i++) hand.blob(0.014, 0.0095, 0.012, skinTone, -0.039, -0.05 + i * 0.021, -0.004);
  phone.add(hand.mesh({ rough: 0.75, env: 0.4 }), screen); inside.add(phone); inside.visible = false; o.add(inside);
  /** u = Sekunden seit die Tür aufgeht. */
  const update = (open: number, pov: boolean, u: number) => {
    door.rotation.y = arm.rotation.y = open * S.door.angle; door.visible = pov || open > 0; hole.visible = open > 0; leg.visible = open > 0.75;
    outer.visible = !pov; inside.visible = pov;
    const away = Math.min(1, Math.max(0, (u + 2.6) / 0.9)); phone.position.set(0.37, 0.98 - away * 0.2, -0.36); phone.rotation.x = -0.75 - away * 0.4;
  };
  return Object.assign(o, { outer, update, glass, sitzt });
}

/** Der Kombi in der Tordurchfahrt: Rücklichter, Rückfahrlicht und ein Innenraum, durch den sie nach hinten schaut. */
export function makeTorCar(color: number): any {
  const o = new THREE.Group(), outer = makeCar('kombi', color, true), w = DIM.kombi.wid / 2, L = DIM.kombi.len / 2; addLights(outer, 'kombi'); o.add(outer);
  const halo = (c: string) => { const e = document.createElement('canvas'); e.width = e.height = 64; const q = e.getContext('2d')!, k = q.createRadialGradient(32, 32, 1, 32, 32, 32); k.addColorStop(0, `rgba(${c},.6)`); k.addColorStop(0.35, `rgba(${c},.28)`); k.addColorStop(1, `rgba(${c},0)`); q.fillStyle = k; q.fillRect(0, 0, 64, 64); return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(e), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); };
  const back = new THREE.Group(), stop = new THREE.Group(), weiss = halo('255,250,235'), rot = halo('255,70,45');
  const put = (g: any, c: number, m: any, x: number, y: number, a: number, b: number, s: number) => { const q = new THREE.Mesh(new THREE.BoxGeometry(a, b, 0.05), lamp(c)), h = new THREE.Sprite(m); q.position.set(x, y, L - 0.03); h.position.set(x, y, L + 0.06); h.scale.setScalar(s); g.add(q, h); };
  for (const s of [-1, 1]) { put(back, 0xfffaf0, weiss, s * (w - 0.31), 0.83, 0.12, 0.09, 0.4); put(stop, 0xff2f22, rot, s * (w - 0.15), 0.87, 0.13, 0.12, 0.5); }
  outer.add(back, stop);

  const inside = new THREE.Group(), b = new Bag(1); cockpit(b, false);
  // Rückbank, Kofferraum und eine große Heckscheibe. Heizdrähte und Rahmen zeigen sofort: Das ist die Scheibe hinten.
  b.soft(1.36, 0.4, 0.16, 0.06, seat, 0, 0.6, 1.2, 0.16).soft(1.36, 0.14, 0.5, 0.06, seat, 0, 0.42, 0.95, 0.05);
  for (const x of [-0.46, 0.46]) b.soft(0.24, 0.13, 0.09, 0.04, seat, x, 0.85, 1.27, 0.12);
  b.soft(1.5, 0.05, 0.9, 0.02, soft, 0, 0.74, 1.74);
  for (const s of [-1, 1]) b.rod([s * 0.6, 1.44, 1.86], [s * 0.73, 0.76, 2.14], 0.06, soft, 14, 0.075).soft(0.09, 0.34, 1.0, 0.035, soft, s * 0.8, 0.6, 1.72);
  b.rod([-0.62, 1.445, 1.88], [0.62, 1.445, 1.88], 0.035, soft, 14).rod([-0.75, 0.77, 2.14], [0.75, 0.77, 2.14], 0.035, soft, 14).box(1.3, 0.03, 1.0, head, 0, 1.47, 1.45);
  for (let i = 0; i < 7; i++) { const q = (i + 1) / 8, y = 0.79 + q * 0.63, z = 2.13 - q * 0.255; b.box(1.36 - q * 0.22, 0.0035, 0.0035, 0x6e5140, 0, y, z); }
  b.soft(0.26, 0.035, 0.04, 0.012, 0x5a1512, 0, 1.4, 1.86);
  const innen = b.mesh({ rough: 0.72, env: 0.8 }); innen.material.color.setScalar(1.9); inside.add(innen); lenkrad(inside);
  const anzeige = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.175), new THREE.MeshBasicMaterial({ map: gangR(), toneMapped: false })); anzeige.position.set(0, 0.98, -0.683); anzeige.rotation.x = -0.1; inside.add(anzeige);
  inside.visible = false; o.add(inside);
  return Object.assign(o, { outer, inside, back, stop });
}
