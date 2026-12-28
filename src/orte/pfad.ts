// Wege, auf denen sich jemand bewegt: Punkte mit abgerundeten Ecken, nach Metern abfragbar.
import { type P, clamp, lerp } from '../sim/geom';

export interface Pose extends P { h: number }
export interface Pfad { len: number; at(s: number): Pose; /** Richtung eines langen Fahrzeugs, dessen Hinterachse L Meter hinterherläuft. */ zug(s: number, L: number): number }
const D = 0.1;

/** Punkte [x, y, Radius der Ecke]. Vor dem Anfang und hinter dem Ende geht es geradeaus weiter. */
export function pfad(p: [number, number, number?][]): Pfad {
  const roh: P[] = [{ x: p[0][0], y: p[0][1] }];
  for (let i = 1; i < p.length; i++) {
    const [x, y, r = 0] = p[i], n = p[i + 1], v = p[i - 1];
    if (!n || r <= 0) { roh.push({ x, y }); continue; }
    const a = Math.atan2(y - v[1], x - v[0]), b = Math.atan2(n[1] - y, n[0] - x);
    let w = b - a; while (w > Math.PI) w -= 2 * Math.PI; while (w < -Math.PI) w += 2 * Math.PI;
    if (Math.abs(w) < 0.01) { roh.push({ x, y }); continue; }
    const t = r * Math.tan(Math.abs(w) / 2), k = Math.sign(w), sx = x - Math.cos(a) * t, sy = y - Math.sin(a) * t, cx = sx - Math.sin(a) * r * k, cy = sy + Math.cos(a) * r * k;
    for (let j = 0, m = Math.max(4, Math.ceil(Math.abs(w) * r / D)); j <= m; j++) { const q = a + (w * j) / m; roh.push({ x: cx + Math.sin(q) * r * k, y: cy - Math.cos(q) * r * k }); }
  }
  // Gleichmäßig abtasten
  const xs: number[] = [], ys: number[] = []; let rest = 0;
  for (let i = 1; i < roh.length; i++) {
    const a = roh[i - 1], b = roh[i], l = Math.hypot(b.x - a.x, b.y - a.y); let u = rest;
    for (; u < l; u += D) { xs.push(lerp(a.x, b.x, u / l)); ys.push(lerp(a.y, b.y, u / l)); }
    rest = u - l;
  }
  const n = xs.length, roheH = xs.map((_, i) => { const a = Math.max(0, i - 4), b = Math.min(n - 1, i + 4); return Math.atan2(xs[b] - xs[a], ys[b] - ys[a]); });
  for (let i = 1; i < n; i++) { while (roheH[i] - roheH[i - 1] > Math.PI) roheH[i] -= 2 * Math.PI; while (roheH[i] - roheH[i - 1] < -Math.PI) roheH[i] += 2 * Math.PI; }
  const at = (s: number): Pose => {
    const k = s / D, i = clamp(Math.floor(k), 0, n - 2), f = clamp(k - i, 0, 1), h = lerp(roheH[i], roheH[i + 1], f), aus = s < 0 ? s : Math.max(0, s - (n - 1) * D);
    return { x: lerp(xs[i], xs[i + 1], f) + Math.sin(h) * aus, y: lerp(ys[i], ys[i + 1], f) + Math.cos(h) * aus, h };
  };
  const zuege = new Map<number, number[]>();
  const zug = (s: number, L: number) => {
    let t = zuege.get(L);
    if (!t) {
      t = []; const a = at(0); let x = a.x - Math.sin(a.h) * L, y = a.y - Math.cos(a.h) * L, vor = a.h;
      for (let i = 0; i < n + 300; i++) { const f = at(i * D), l = Math.hypot(f.x - x, f.y - y); x = f.x - ((f.x - x) / l) * L; y = f.y - ((f.y - y) / l) * L; let h = Math.atan2(f.x - x, f.y - y); while (h - vor > Math.PI) h -= 2 * Math.PI; while (h - vor < -Math.PI) h += 2 * Math.PI; t.push(vor = h); }
      zuege.set(L, t);
    }
    const k = clamp(s / D, 0, t.length - 1.001), i = Math.floor(k); return lerp(t[i], t[i + 1], k - i);
  };
  return { len: (n - 1) * D, at, zug };
}
/** Punkte auf einem Kreis, Winkel in Grad (0 = Osten, gegen den Uhrzeigersinn). */
export const bogen = (x: number, y: number, r: number, von: number, bis: number): [number, number][] => Array.from({ length: Math.ceil(Math.abs(bis - von) / 4) + 1 }, (_, i, a = Math.ceil(Math.abs(bis - von) / 4)) => { const w = ((von + ((bis - von) * i) / a) * Math.PI) / 180; return [x + Math.cos(w) * r, y + Math.sin(w) * r]; });
