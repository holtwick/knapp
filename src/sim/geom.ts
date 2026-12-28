// Ebene Geometrie in Metern. x zeigt nach rechts (Osten), y in Fahrtrichtung (Norden).
// Winkel h: 0 = Norden, im Uhrzeigersinn positiv.
export interface P { x: number; y: number }
export interface Rect { x: number; y: number; h: number; len: number; wid: number }

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };

const fwd = (h: number): P => ({ x: Math.sin(h), y: Math.cos(h) });
const right = (h: number): P => ({ x: Math.cos(h), y: -Math.sin(h) });

/** Punkt aus Fahrzeugkoordinaten (f nach vorn, r nach rechts) in die Welt. */
export function toWorld(o: { x: number; y: number; h: number }, f: number, r: number): P {
  const a = fwd(o.h), b = right(o.h);
  return { x: o.x + a.x * f + b.x * r, y: o.y + a.y * f + b.y * r };
}

export function corners(r: Rect): P[] {
  const l = r.len / 2, w = r.wid / 2;
  return [toWorld(r, l, w), toWorld(r, l, -w), toWorld(r, -l, -w), toWorld(r, -l, w)];
}

/** Überlappen sich zwei gedrehte Rechtecke? (Trennachsen) */
export function overlap(a: Rect, b: Rect): boolean {
  const ca = corners(a), cb = corners(b);
  for (const ax of [fwd(a.h), right(a.h), fwd(b.h), right(b.h)]) {
    const pa = ca.map((p) => p.x * ax.x + p.y * ax.y), pb = cb.map((p) => p.x * ax.x + p.y * ax.y);
    if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false;
  }
  return true;
}

/** Trifft die Strecke p–q das Rechteck? */
export function blocks(r: Rect, p: P, q: P): boolean {
  const f = fwd(r.h), s = right(r.h);
  const loc = (k: P) => {
    const dx = k.x - r.x, dy = k.y - r.y;
    return [dx * s.x + dy * s.y, dx * f.x + dy * f.y] as const;
  };
  const a = loc(p), b = loc(q), half = [r.wid / 2, r.len / 2];
  let t0 = 0, t1 = 1;
  for (let i = 0; i < 2; i++) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) { if (Math.abs(a[i]) > half[i]) return false; continue; }
    const u = (-half[i] - a[i]) / d, v = (half[i] - a[i]) / d;
    t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
  }
  return t0 < t1;
}

/** Peilung von o nach p relativ zur Blickrichtung, −π…π, rechts positiv. */
export function bearing(o: P, h: number, p: P): number {
  let a = Math.atan2(p.x - o.x, p.y - o.y) - h;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}
