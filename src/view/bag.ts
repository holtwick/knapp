import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export interface Look { cast?: boolean; receive?: boolean; rough?: number; metal?: number; env?: number }

/** Sammelt viele kleine Körper und macht daraus ein einziges Netz (ein Zeichenaufruf). */
export class Bag {
  private parts: any[] = [];
  /** fein = 1 für alles, was nah an die Kamera kommt, sonst 0. */
  constructor(private fine = 0) {}

  add(geo: any, color: number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, scale = [1, 1, 1]): this {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...scale),
    ));
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.parts.push(g);
    return this;
  }

  box(w: number, h: number, d: number, color: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): this {
    return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz);
  }
  /** Quader mit runden Kanten. */
  soft(w: number, h: number, d: number, r: number, color: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): this {
    return this.add(new RoundedBoxGeometry(w, h, d, this.fine ? 3 : 1, r), color, x, y, z, rx, ry, rz);
  }
  /** Ellipsoid mit drei Halbachsen. */
  blob(a: number, b: number, c: number, color: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): this {
    return this.add(new THREE.SphereGeometry(1, this.fine ? 18 : 10, this.fine ? 14 : 7), color, x, y, z, rx, ry, rz, [a, b, c]);
  }

  /** Rohr zwischen zwei Punkten, auf Wunsch verjüngt. */
  rod(a: number[], b: number[], r: number, color: number, seg = 8, r2 = r): this {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p);
    const g = new THREE.CylinderGeometry(r2, r, d.length(), seg, 1, seg < 7);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    const m = p.add(q).multiplyScalar(0.5);
    return this.add(g, color, m.x, m.y, m.z);
  }

  geometry(): any { return mergeGeometries(this.parts); }
  mesh(o: Look = {}): any {
    const m = new THREE.Mesh(this.geometry(), new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, envMapIntensity: o.env ?? 1,
    }));
    m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true;
    return m;
  }
}

/**
 * Haut über mehrere Querschnitte, von hinten nach vorn. Jeder Schnitt nennt seine Stelle f (vorn = +)
 * und die rechte Hälfte von unten nach oben; links wird gespiegelt.
 */
export function loft(st: { f: number; pts: number[][] }[]): any {
  const pos: number[] = [], idx: number[] = [], half = st[0].pts.length, n = half * 2 - 1;
  for (const s of st) {
    for (let j = 0; j < n; j++) {
      const p = j < half ? s.pts[j] : s.pts[n - 1 - j];
      pos.push(j < half ? p[0] : -p[0], p[1], -s.f);
    }
  }
  for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < n - 1; j++) {
    const a = i * n + j, b = a + n;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  // Enden schließen, mit eigenen Punkten, damit dort eine Kante bleibt
  for (const [i, front] of [[0, false], [st.length - 1, true]] as const) {
    const o = pos.length / 3, s = st[i], ys = s.pts.map((p) => p[1]);
    pos.push(0, (Math.min(...ys) + Math.max(...ys)) / 2, -s.f);
    for (let j = 0; j < n; j++) pos.push(pos[(i * n + j) * 3], pos[(i * n + j) * 3 + 1], -s.f);
    for (let j = 0; j < n; j++) { const a = o + 1 + j, b = o + 1 + ((j + 1) % n); front ? idx.push(o, b, a) : idx.push(o, a, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export interface Ring { c: number[]; a: number; b: number }
/**
 * Glatte Haut um eine Mittellinie, je Ring zwei Halbachsen. at(u, Winkel, Abstand) liefert Punkte genau
 * auf dieser Haut, damit Gurte und Säume aufliegen und nicht durchstoßen.
 */
export function skin(rings: Ring[], ref = [1, 0, 0], seg = 14, sub = 3) {
  const n = rings.length, R = new THREE.Vector3(...ref);
  const cat = (get: (r: Ring) => number, u: number) => {
    const i = Math.min(n - 2, Math.max(0, Math.floor(u))), t = u - i, p = (k: number) => get(rings[Math.min(n - 1, Math.max(0, k))]);
    const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  };
  const mid = (u: number) => new THREE.Vector3(...[0, 1, 2].map((k) => cat((r) => r.c[k], u)));
  const at = (u: number, w: number, off = 0) => {
    const T = mid(Math.min(n - 1, u + 0.02)).sub(mid(Math.max(0, u - 0.02))).normalize();
    const X = R.clone().addScaledVector(T, -R.dot(T)).normalize(), N = new THREE.Vector3().crossVectors(T, X);
    return mid(u).addScaledVector(X, Math.cos(w) * (Math.max(0.001, cat((r) => r.a, u)) + off)).addScaledVector(N, Math.sin(w) * (Math.max(0.001, cat((r) => r.b, u)) + off));
  };
  const rows = (n - 1) * sub + 1, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) pos.push(...at(i / sub, (j / seg) * Math.PI * 2).toArray());
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg); idx.push(a, b, a + seg, b, b + seg, a + seg); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  /** Flaches Band entlang eines Wegs auf der Haut, path = [u, Winkel in Grad]. */
  const band = (path: number[][], wide: number, thick: number) => {
    const m = 5, P: any[] = [], O: any[] = [], p2: number[] = [], i2: number[] = [];
    for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < m + (i === path.length - 2 ? 1 : 0); k++) {
      const u = path[i][0] + ((path[i + 1][0] - path[i][0]) * k) / m, w = ((path[i][1] + ((path[i + 1][1] - path[i][1]) * k) / m) * Math.PI) / 180;
      const p = at(u, w); P.push(p); O.push(at(u, w, 0.02).sub(p).normalize());
    }
    P.forEach((p, i) => {
      const d = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), s = new THREE.Vector3().crossVectors(O[i], d).normalize();
      for (const [x, y] of [[-1, -0.6], [-0.75, 1], [0.75, 1], [1, -0.6]]) p2.push(...p.clone().addScaledVector(s, (x * wide) / 2).addScaledVector(O[i], y * thick).toArray());
      if (i) for (let k = 0; k < 3; k++) { const a = (i - 1) * 4 + k, b = i * 4 + k; i2.push(a, a + 1, b, a + 1, b + 1, b); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); g.setIndex(i2); g.computeVertexNormals(); return g;
  };
  return { geo, at, band };
}
