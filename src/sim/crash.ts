// Crashtest mit Dummy. Bremsweg und Aufprall sind gerechnet, der Flug danach ist absichtlich übertrieben.
// Achsen: x nach rechts, y nach oben, z in Fahrtrichtung. Der Dummy sitzt bei z = 0 auf seinem Rad und will quer rüber.
export interface Versuch { kmh: number; handy: boolean; nass: boolean }
export const MODELL = { sicht: 20, reaktion: 0.9, handy: 1, trocken: 7, nass: 5 };   // Meter, Sekunden, m/s²
export const TEMPO = { von: 20, bis: 70, schritt: 5 };
export const lage = (v: Versuch) => `${v.nass ? 'nass' : 'trocken'}${v.handy ? '+handy' : ''}`;

export interface Ausgang { steht: boolean; rest: number; aufprall: number }   // Meter Rest oder km/h beim Aufprall
export function rechne(v: Versuch): Ausgang {
  const u = v.kmh / 3.6, a = v.nass ? MODELL.nass : MODELL.trocken, weg = u * (MODELL.reaktion + (v.handy ? MODELL.handy : 0)), brems = MODELL.sicht - weg;
  if (weg + (u * u) / (2 * a) <= MODELL.sicht) return { steht: true, rest: MODELL.sicht - weg - (u * u) / (2 * a), aufprall: 0 };
  return { steht: false, rest: 0, aufprall: (brems <= 0 ? u : Math.sqrt(u * u - 2 * a * brems)) * 3.6 };
}

type V = [number, number, number];
export interface Punkt { p: V; q: V }   // Ort jetzt und eben
const paar = (n: string, x: number, y: number, z: number): [string, V][] => [[`${n}L`, [x, y, z]], [`${n}R`, [x, y, -z]]];
const START: [string, V][] = [['kopf', [-0.1, 1.64, 0]], ...paar('schulter', -0.05, 1.36, 0.18), ...paar('huefte', 0.2, 0.95, 0.1), ...paar('ellbogen', -0.12, 1.16, 0.27), ...paar('hand', -0.28, 1.04, 0.27), ...paar('knie', -0.12, 0.72, 0.11), ...paar('fuss', 0.02, 0.3, 0.12)];
export const TEILE = START.map((s) => s[0]);
const nr = (n: string) => TEILE.indexOf(n);
const VERBUND: [string, string][] = [['schulterL', 'schulterR'], ['huefteL', 'huefteR'], ['schulterL', 'huefteL'], ['schulterR', 'huefteR'], ['schulterL', 'huefteR'], ['schulterR', 'huefteL'], ['kopf', 'schulterL'], ['kopf', 'schulterR'], ['kopf', 'huefteL'], ['kopf', 'huefteR'],
  ...['L', 'R'].flatMap((s): [string, string][] => [[`schulter${s}`, `ellbogen${s}`], [`ellbogen${s}`, `hand${s}`], [`huefte${s}`, `knie${s}`], [`knie${s}`, `fuss${s}`]])];
const STAB = VERBUND.map(([a, b]) => { const i = nr(a), k = nr(b), p = START[i][1], q = START[k][1]; return [i, k, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])] as const; });
const R = 0.09, G = 9.81, AUTO = { len: 4.6, halb: 0.91 };
/** Höhe des Autos, d Meter hinter der Stoßstange: Haube, Scheibe, Dach, Heck. */
const hoehe = (d: number) => { const l = [[0, 0.7], [0.15, 0.78], [1.1, 0.96], [1.95, 1.44], [3.7, 1.46], [4.6, 0.95]]; for (let i = 1; i < l.length; i++) if (d <= l[i][0]) { const k = (d - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k; } return 0; };

export interface Rad3 { p: V; v: V; dreh: V; spin: V; liegt: number }
export interface Lauf { t: number; versuch: Versuch; front: number; v: number; bremst: boolean; getroffen: number; punkte: Punkt[]; rad: Rad3; ruhe: number }

export function neuerLauf(versuch: Versuch): Lauf {
  const u = versuch.kmh / 3.6;
  return { t: 0, versuch, front: -MODELL.sicht - 0.35 - u * 1.3, v: u, bremst: false, getroffen: -1, punkte: START.map(([, p]) => ({ p: [...p], q: [...p] })), rad: { p: [0, 0, 0], v: [0, 0, 0], dreh: [0, 0, 0], spin: [0, 0, 0], liegt: 0 }, ruhe: 0 };
}
export const mitte = (l: Lauf): V => { const a = l.punkte[nr('huefteL')].p, b = l.punkte[nr('schulterR')].p; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; };
export const fertig = (l: Lauf) => l.v <= 0 && (l.getroffen < 0 ? l.ruhe > 0.7 : l.ruhe > 0.5 || l.t - l.getroffen > 5);

/** Verändert l. Feste Schritte von 1/240 s, damit nichts durch das Blech schlüpft. */
export function schritt(l: Lauf, dt = 1 / 240) {
  const m = l.versuch, seit = l.t - 1.3, reagiert = MODELL.reaktion + (m.handy ? MODELL.handy : 0);
  l.t += dt; l.bremst = seit >= reagiert;
  // Der Aufprall bremst das Auto hier nicht: Der Dummy ist leicht.
  const v = l.bremst ? Math.max(0, l.v - (m.nass ? MODELL.nass : MODELL.trocken) * dt) : l.v, dz = ((l.v + v) / 2) * dt; l.v = v; l.front += dz;
  if (l.getroffen < 0) {
    if (l.front < -0.35) { l.ruhe = l.v <= 0 ? l.ruhe + dt : 0; return; }
    // Aufprall: ein Schubs nach oben und nach vorn, stärker als in echt
    l.getroffen = l.t; const hoch = 0.9 + l.v * 0.42;
    l.punkte.forEach((k, i) => { const y = k.p[1], d = 1 - (y - 0.3) / 1.4; k.q = [k.p[0] + 0.25 * dt, k.p[1] - hoch * dt, k.p[2] - l.v * (0.45 + 0.75 * d) * dt - (i % 2) * 0.4 * dt]; });
    l.rad.v = [-0.7, 1.2 + l.v * 0.24, l.v * 1.05]; l.rad.spin = [2.2 + l.v * 0.25, 1.4, 1.1 + l.v * 0.12];
  }
  let schnell = 0;
  for (const k of l.punkte) {
    const w: V = [k.p[0] - k.q[0], k.p[1] - k.q[1], k.p[2] - k.q[2]]; schnell = Math.max(schnell, Math.hypot(...w) / dt);
    k.q = [...k.p]; k.p = [k.p[0] + w[0] * 0.9998, k.p[1] + w[1] * 0.9998 - G * dt * dt, k.p[2] + w[2] * 0.9998];
  }
  for (let it = 0; it < 8; it++) {
    for (const [a, b, len] of STAB) {
      const p = l.punkte[a].p, q = l.punkte[b].p, d: V = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], n = Math.hypot(...d) || 1e-6, f = (n - len) / n / 2;
      for (let i = 0; i < 3; i++) { p[i] += d[i] * f; q[i] -= d[i] * f; }
    }
    for (const k of l.punkte) {
      const d = l.front - k.p[2];
      if (Math.abs(k.p[0]) < AUTO.halb + R && d > -R && d < AUTO.len) {
        const h = hoehe(Math.max(0, d)) + R;
        if (k.p[1] < h) { if (d + R < h - k.p[1] && d < 0.8) { k.p[2] = l.front + R; if (it === 7) k.q[2] = Math.min(k.q[2], k.p[2] - l.v * dt); } else { k.p[1] = h; if (it === 7) { k.q[1] = Math.max(k.q[1], k.p[1] - 0.2 * dt); k.q[2] += ((k.p[2] - l.v * dt) - k.q[2]) * 0.06; } } }
      }
      if (k.p[1] < R) {
        k.p[1] = R;
        if (it === 7) { const vy = k.q[1] - k.p[1]; if (vy > 0) k.q[1] = k.p[1] - vy * 0.28; else k.q[1] = k.p[1]; const wx = k.p[0] - k.q[0], wz = k.p[2] - k.q[2], n = Math.hypot(wx, wz), b = n > 0 ? Math.max(0, n - 8.5 * dt * dt) / n : 0; k.q[0] = k.p[0] - wx * b; k.q[2] = k.p[2] - wz * b; }
      }
      if (Math.abs(k.p[0]) > 2.2) k.p[0] = 2.2 * Math.sign(k.p[0]);
    }
  }
  const r = l.rad; r.v[1] -= G * dt;
  for (let i = 0; i < 3; i++) { r.p[i] += r.v[i] * dt; r.dreh[i] += r.spin[i] * dt * (1 - r.liegt); }
  const boden = 0.32 * r.liegt; if (r.p[1] < boden) { r.p[1] = boden; r.v[1] = Math.abs(r.v[1]) > 1.2 ? -r.v[1] * 0.35 : 0; const b = Math.exp(-dt * 7); r.v[0] *= b; r.v[2] *= b; r.liegt = Math.min(1, r.liegt + dt * 5); }
  r.p[0] = Math.max(-2, Math.min(2, r.p[0]));
  l.ruhe = schnell < 0.6 ? l.ruhe + dt : 0;
}
