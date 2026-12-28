// „Ampel aus“: eine Kreuzung von oben. Du bestimmst, wer als Nächstes fährt. Hier steht nur die Rechnung, ohne Bild.
import { MASS, type Akteur } from '../orte/motor';
import { type Pfad, type Pose, pfad } from '../orte/pfad';
import { type Rect, overlap } from './geom';

/** Von wo jemand kommt: 0 von unten, 1 von links, 2 von oben, 3 von rechts. */
export type Arm = 0 | 1 | 2 | 3;
export type Ziel = 'gerade' | 'rechts' | 'links';
export type Art = Extract<Akteur['art'], 'auto' | 'kombi' | 'van' | 'rad' | 'rettung'>;
/** Welche Straße Vorfahrt hat. keine: keine Schilder. */
export type Muster = 'keine' | 'laengs' | 'quer';
export interface Teil { arm: Arm; art: Art; ziel: Ziel; farbe: number; kleid?: string }
export interface Kreuzung { muster: Muster; teile: Teil[] }
export type Grund = 'blau' | 'schild' | 'rechts' | 'gegen' | 'rad';
export const GRUND: Record<Grund, string> = {
  blau: 'Blaulicht und Sirene. Alle anderen warten.', schild: 'Hat Vorfahrt. Es steht auf dem Schild.', rechts: 'Kein Schild. Wer von rechts kommt, fährt zuerst.',
  gegen: 'Wer links abbiegt, lässt den Gegenverkehr durch.', rad: 'Das Rad fährt geradeaus. Wer abbiegt, wartet.',
};
export const FREEZE = 0.3, WEIT = 46, VOR = 34;   // Stopp vor dem Aufprall, Strecke bis zum Verschwinden, Anlauf im Pfad
export const spur = (arm: Arm, rad: boolean) => (arm % 2 ? (rad ? 3.95 : 2.3) : rad ? 4.25 : 1.75);
export const linie = (arm: Arm) => (arm % 2 ? 8.2 : 8);

const wege = new Map<string, { p: Pfad; s0: number; m: { len: number; wid: number } }>();
const schl = (t: Teil) => `${t.arm}${t.art}${t.ziel}`;
/** Der Weg über die Kreuzung. Bei s = 0 steht das Fahrzeug an seiner Linie. */
export function weg(t: Teil) {
  let w = wege.get(schl(t));
  if (!w) {
    const rad = t.art === 'rad', L = spur(t.arm, rad), M = spur(((t.arm + 1) % 4) as Arm, rad), m = MASS[t.art], p: [number, number, number?][] = t.ziel === 'gerade' ? [[L, -50], [L, 70]] : t.ziel === 'rechts' ? [[L, -50], [L, -M, rad ? 2.6 : 4.2], [70, -M]] : [[L, -50], [L, M, 6], [-70, M]];
    const dreh = ([x, y, r]: [number, number, number?]): [number, number, number?] => { for (let i = 0; i < t.arm; i++) [x, y] = [y, -x]; return [x, y, r]; };
    wege.set(schl(t), (w = { p: pfad(p.map(dreh)), s0: 50 - linie(t.arm) - 0.4 - m.len / 2, m }));
  }
  return w;
}
export const wo = (t: Teil, s: number): Pose => { const w = weg(t); return w.p.at(w.s0 + s); };
export const koerper = (t: Teil, s: number, mehr = 0): Rect => { const m = weg(t).m; return { ...wo(t, s), len: m.len + mehr * 2, wid: m.wid + mehr * 2 }; };

const paare = new Map<string, boolean>();
/** Kreuzen sich die Wege? mehr: mit so viel Abstand ringsum. */
export function kreuzt(a: Teil, b: Teil, mehr = 0): boolean {
  const k = `${schl(a)}|${schl(b)}|${mehr}`; let r = paare.get(k);
  if (r === undefined) {
    r = false; const B = Array.from({ length: 56 }, (_, j) => koerper(b, j * 0.5, mehr));
    for (let i = 0; i < 56 && !r; i++) { const q = koerper(a, i * 0.5, mehr); r = B.some((x) => Math.abs(x.x - q.x) + Math.abs(x.y - q.y) < 9 && overlap(q, x)); }
    paare.set(k, r); paare.set(`${schl(b)}|${schl(a)}|${mehr}`, r);
  }
  return r;
}
const haupt = (m: Muster, a: Arm) => m === 'keine' || (m === 'laengs') === (a % 2 === 0);
/** Fährt j vor i? Dann der Grund, sonst null. */
export function vorrang(j: Teil, i: Teil, m: Muster): Grund | null {
  if (!kreuzt(i, j)) return null;
  if (i.art === 'rettung') return null; if (j.art === 'rettung') return 'blau';
  const hj = haupt(m, j.arm), hi = haupt(m, i.arm); if (hj !== hi) return hj ? 'schild' : null;
  const d = (j.arm - i.arm + 4) % 4;
  if (d === 0) return i.ziel === 'rechts' && j.ziel === 'gerade' ? 'rad' : null;
  if (d === 2) return i.ziel === 'links' && j.ziel !== 'links' ? 'gegen' : null;
  return d === 3 ? 'rechts' : null;
}
/** Wer von den Wartenden jetzt fahren darf. */
export const frei = (k: Kreuzung, da: number[]) => da.filter((i) => !da.some((j) => j !== i && vorrang(k.teile[j], k.teile[i], k.muster)));

// ---------- Bewegung
const TEMPO = (t: Teil) => (t.art === 'rad' ? { a: 1.7, v: t.ziel === 'gerade' ? 4.6 : 3.4 } : t.art === 'rettung' ? { a: 3, v: t.ziel === 'gerade' ? 9 : 5.5 } : { a: 2.6, v: t.ziel === 'gerade' ? 7.5 : 5 });
/** Anfahren, um die Ecke etwas langsamer, danach wieder zügig. Sonst fährt der Nächste hinten auf. */
export const strecke = (t: Teil, zeit: number) => {
  if (zeit <= 0) return 0; const { a, v } = TEMPO(t), h = v / a; if (zeit < h) return (a * zeit * zeit) / 2;
  const s = (v * h) / 2 + v * (zeit - h), E = 15, V = t.art === 'rad' ? 4.6 : 7.5; if (t.ziel === 'gerade' || s < E) return s;
  const u = (s - E) / v, k = (V - v) / a; return E + (u < k ? v * u + (a * u * u) / 2 : ((v + V) / 2) * k + V * (u - k));
};
export interface Lage { k: Kreuzung; t: number; start: number[]; stopp: { i: number; j: number; grund: Grund; t: number } | null }   // start: ab wann jemand rollt, −1 wartet
export const neueLage = (k: Kreuzung): Lage => ({ k, t: 0, start: k.teile.map(() => -1), stopp: null });
export const wartende = (l: Lage) => l.start.flatMap((s, i) => (s < 0 ? [i] : []));
export const stand = (l: Lage, i: number, t = l.t) => (l.start[i] < 0 ? 0 : strecke(l.k.teile[i], t - l.start[i]));
export const fertig = (l: Lage) => !l.stopp && l.start.every((s, i) => s >= 0 && stand(l, i) > 21);

/** Kommt i mit diesem Start an allen anderen vorbei, die schon rollen oder noch warten? bis: nur bis zu diesem Zeitpunkt. */
function passt(l: Lage, i: number, start: number, ohne = -1, bis = Infinity) {
  const T = l.k.teile;
  for (let t = start; t < Math.min(bis, start + 13); t += 0.04) {
    const s = strecke(T[i], t - start); if (s > WEIT) return true; const me = koerper(T[i], s, 0.25);
    for (let j = 0; j < T.length; j++) if (j !== i && j !== ohne) { const q = koerper(T[j], stand(l, j, t)); if (Math.abs(q.x - me.x) + Math.abs(q.y - me.y) < 10 && overlap(me, q)) return false; }
  }
  return true;
}
const abWann = (l: Lage, i: number) => { let t = l.t; while (!passt(l, i, t) && t < l.t + 15) t += 0.1; return t; };
/** Wann sich zwei zum ersten Mal berühren, sonst −1. */
export function treffen(a: Teil, sa: number, b: Teil, sb: number) {
  const nah = (t: number) => { const p = koerper(a, strecke(a, t - sa)), q = koerper(b, strecke(b, t - sb)); return Math.abs(p.x - q.x) + Math.abs(p.y - q.y) < 9 && overlap(p, q); }, ab = Math.max(sa, sb);
  for (let t = ab; t < ab + 8; t += 0.05) if (nah(t)) { while (t > ab && nah(t - 1 / 120)) t -= 1 / 120; return t; }
  return -1;
}
/** Du schickst i los. Richtig: i fährt, sobald Platz ist. Falsch: Wer Vorrang hat, fährt auch, und es wird knapp. */
export function schicke(l: Lage, i: number): 'los' | 'falsch' | null {
  if (l.stopp || l.start[i] !== -1) return null;
  const T = l.k.teile, vor = wartende(l).flatMap((j) => { const g = j === i ? null : vorrang(T[j], T[i], l.k.muster); return g ? [{ j, g }] : []; });
  if (!vor.length) { l.start[i] = abWann(l, i); return 'los'; }
  let best: { j: number; g: Grund; si: number; sj: number; t: number } | null = null;
  // Der wichtigste Grund zuerst: Blaulicht vor Schild vor allem anderen.
  const rang = (g: Grund) => (g === 'blau' ? 0 : g === 'schild' ? 1 : 2), stufen = [0, 1, 2].map((q) => vor.filter((v) => rang(v.g) === q));
  for (const gruppe of stufen) for (let basis = l.t; !best && basis < l.t + 9; basis += 0.2) for (const { j, g } of gruppe) for (let d = 0; d < 4; d += 0.05) for (const [si, sj] of d ? [[basis, basis + d], [basis + d, basis]] : [[basis, basis]]) {
    if (best && Math.max(si, sj) >= Math.max(best.si, best.sj)) continue;
    const t = treffen(T[i], si, T[j], sj); if (t < 0 || t - FREEZE < Math.max(si, sj) + 0.7) continue;
    if (!passt(l, i, si, j, t + 0.7) || !passt(l, j, sj, i, t + 0.7)) continue;
    // Eine Ecke kann sich zwischen zwei groben Schritten kurz berühren. Dann zählt der frühere Moment.
    let q = Math.max(si, sj); while (q < t && !overlap(koerper(T[i], strecke(T[i], q - si)), koerper(T[j], strecke(T[j], q - sj)))) q += 1 / 120;
    if (Math.abs(q - t) < 0.02) best = { j, g, si, sj, t };
  }
  if (!best) throw new Error(`Kein Zusammentreffen gefunden: ${JSON.stringify(l.k)} ${i}`);
  l.start[i] = best.si; l.start[best.j] = best.sj; l.stopp = { i, j: best.j, grund: best.g, t: best.t - FREEZE };
  return 'falsch';
}
/** Zeit weiterdrehen. Beim Stopp bleibt alles stehen. */
export const weiter = (l: Lage, dt: number) => { l.t = l.stopp ? Math.min(l.stopp.t, l.t + dt) : l.t + dt; return !!l.stopp && l.t >= l.stopp.t; };

// ---------- Runden
const FARBEN = [0x35506b, 0x8c3a30, 0xb9bcbc, 0x4f6a5e, 0xc9a23a, 0x3b4148, 0xd9d4c8];
const ZIELE: Ziel[] = ['gerade', 'rechts', 'links'];
/** Was eine Runde können muss. Erst kommt eins nach dem anderen dazu, ab der achten ist alles möglich. */
function plan(n: number, r: () => number): { zahl: number; muster: Muster[]; muss: Grund[]; rad: boolean; rettung: boolean } {
  const m: Muster[] = ['laengs', 'quer'], p = (zahl: number, muster: Muster[], muss: Grund[], rad = false, rettung = false) => ({ zahl, muster, muss, rad, rettung });
  return [p(2, ['keine'], ['rechts']), p(3, ['keine'], ['rechts']), p(2, ['keine'], ['gegen']), p(3, m, ['schild']), p(2, ['keine'], ['rad'], true), p(4, m, ['schild', 'gegen']), p(3, ['keine'], ['blau'], false, true)][n]
    ?? p(3 + Math.floor(r() * 3), r() < 0.45 ? ['keine'] : m, [], r() < 0.6, r() < 0.25);
}
export const gut = (k: Kreuzung) => {
  const T = k.teile, alle = T.map((_, i) => i); let konflikte = 0;
  for (const i of alle) for (const j of alle) if (i < j) {
    const a = T[i], b = T[j]; if (kreuzt(a, b) !== kreuzt(a, b, 0.3)) return false;     // knapp aneinander vorbei: nicht eindeutig
    if (kreuzt(a, b)) { konflikte++; if (!vorrang(a, b, k.muster) === !vorrang(b, a, k.muster)) return false; }
  }
  if (konflikte < T.length - 1 || frei(k, alle).length === T.length) return false;
  let da = alle; while (da.length) { const f = frei(k, da); if (!f.length) return false; da = da.filter((i) => i !== f[0]); }
  return true;
};
/** Stand das Schild gegen „rechts vor links“? Erst dann merkt man, dass es zählt. */
const gegenRechts = (k: Kreuzung) => k.teile.some((a) => k.teile.some((b) => vorrang(a, b, k.muster) === 'schild' && vorrang(b, a, 'keine') === 'rechts'));
export function neueKreuzung(n: number, r = Math.random): Kreuzung {
  for (let v = 0; v < 6000; v++) {
    const p = plan(n, r), w = <T>(a: readonly T[]) => a[Math.floor(r() * a.length)], muster = w(p.muster), arme: Arm[] = [0, 1, 2, 3], teile: Teil[] = [], farben = [...FARBEN];
    const autos = Math.min(4, p.rad ? Math.max(1, p.zahl - 1) : p.zahl);
    for (let i = 0; i < autos; i++) teile.push({ arm: arme.splice(Math.floor(r() * arme.length), 1)[0], art: i === 0 && p.rettung ? 'rettung' : w(['auto', 'kombi', 'van'] as const), ziel: n < 2 ? 'gerade' : w(ZIELE), farbe: i === 0 && p.rettung ? 0xf4f1ea : farben.splice(Math.floor(r() * farben.length), 1)[0] });
    if (p.rad) teile.push({ arm: w([0, 1, 2, 3] as const), art: 'rad', ziel: 'gerade', farbe: 0, kleid: w(['mika', 'blau', 'gruen']) });
    const k = { muster, teile }; if (!gut(k)) continue;
    const g = new Set(teile.flatMap((a) => teile.map((b) => vorrang(a, b, muster)))); if (p.muss.some((m) => !g.has(m)) || (n === 3 && !gegenRechts(k))) continue;
    if (p.rettung && teile.slice(1).some((t) => !kreuzt(t, teile[0]))) continue;
    return k;
  }
  throw new Error(`Keine Kreuzung für Runde ${n}`);
}
const VON = ['unten', 'links', 'oben', 'rechts'], NAME: Record<Art, string> = { auto: 'Auto', kombi: 'Auto', van: 'Lieferwagen', rad: 'Rad', rettung: 'Rettungswagen' };
export const heisst = (t: Teil) => `${NAME[t.art]} von ${VON[t.arm]}, ${t.ziel === 'gerade' ? 'will geradeaus' : `will nach ${t.ziel}`}`;
