// Der Rechenkern für alle Orte außer der ersten Straße. Eine Szene besteht aus Daten: dein Weg, wer sonst unterwegs ist,
// welche Fragen kommen und wann sich zwei treffen. Rein und ohne Zufall, damit sich jede Sekunde zurückdrehen lässt.
import { DIM, type Kind } from '../sim/scene';
import { type P, type Rect, bearing, blocks, clamp, corners, overlap, toWorld } from '../sim/geom';
import type { State } from '../sim/strecke';
import type { Szene } from '../sim/szenen/typ';
import type { Line } from '../content/gespraech';
import type { Text } from '../content/fahrten';
import type { Licht } from '../content/wege';
import type { Note, Verlauf } from '../wertung';
import type { Pfad, Pose } from './pfad';

export type OrtId = 'schule' | 'viertel' | 'ampel' | 'markt' | 'kreisel';
export type Art = 'auto' | 'kombi' | 'van' | 'bus' | 'lkw' | 'bahn' | 'rettung' | 'rad' | 'roller' | 'fuss' | 'hund';
/** achse: Radstand bei langen Fahrzeugen, vorn: Überhang vor der Vorderachse. Dann läuft die Vorderachse auf dem Weg. */
export const MASS: Record<Art, { len: number; wid: number; achse?: number; vorn?: number }> = {
  auto: DIM.auto, kombi: DIM.kombi, van: DIM.van, rad: DIM.rad, roller: { len: 1.2, wid: 0.56 }, fuss: { len: 0.45, wid: 0.45 }, hund: { len: 0.8, wid: 0.3 },
  bus: { len: 12, wid: 2.55, achse: 5.9, vorn: 2.7 }, lkw: { len: 9.4, wid: 2.5, achse: 5.2, vorn: 1.4 }, bahn: { len: 28, wid: 2.4 }, rettung: DIM.van,
};
export const istAuto = (a: Art) => ['auto', 'kombi', 'van', 'bus', 'lkw', 'bahn', 'rettung'].includes(a);

/** Was sich in einer Szene bewegt. a, av, los, z: je Beteiligten Weg, Tempo, Zeitpunkt des Losfahrens, eigener Merker. */
export interface O {
  s: number; v: number; ab: boolean; halt: number; steht: number;   // du: Weg, Tempo, abgestiegen, wie lange im Stand (mit Taste / überhaupt)
  wahl: number; w: number[];              // Entscheidungen: die wichtigste und alle der Reihe nach, −1 = offen
  a: number[]; av: number[]; los: number[]; z: number[]; x: number[];
  nah: number;                            // kleinster Platz zur Gefahr, solange sie sich bewegt
  schau: boolean; puffer: number;         // linke Taste gehalten, Bremse der letzten 30 Schritte
}
export interface Fahrt { v: number; acc: number; dec: number; art: 'rad' | 'roller' | 'zuzweit' | 'gehen' | 'rennen' | 'schieben' }
export const RAD: Fahrt = { v: 5, acc: 1.7, dec: 4.4, art: 'rad' }, ROLLER: Fahrt = { v: 5.5, acc: 1.5, dec: 4, art: 'roller' }, ZUZWEIT: Fahrt = { v: 5.5, acc: 1.2, dec: 2.2, art: 'zuzweit' };
export const GEHEN: Fahrt = { v: 1.45, acc: 2.5, dec: 5, art: 'gehen' }, SCHIEBEN: Fahrt = { v: 1.5, acc: 1.5, dec: 5, art: 'schieben' };

/** Zwei Wege kreuzen sich: Du bist bei ich, die Gefahr bei er. Bis du bei ab bist, richtet sie sich nach dir, danach fährt sie von selbst. */
export interface Treff { ich: number; er: number; ab: number; vor?: number; zeit?(o: O): number }
export interface Akteur {
  name: string; art: Art; farbe?: number; kleid?: string;
  pfad: Pfad | ((o: O) => Pfad);
  s0?: number; v: number; acc?: number; dec?: number;
  treff?: Treff | ((o: O) => Treff);
  /** Statt eines Treffs: Es steht, bis diese Bedingung gilt. */
  start?(o: O, st: State): boolean;
  /** Fährt schon mit vollem Tempo, wenn es losgeht. Bis dahin sieht es niemand. */
  schnell?: boolean;
  /** Man sieht es von Weitem. Wer vorher stehen bleibt, lässt es vorbeifahren, dann kommt das nächste. */
  offen?: boolean;
  soll?(o: O, st: State, i: number): number;
  da?(o: O, st: State): boolean;
  /** Berührung mit dir zählt. Bei Autos von allein, bei Menschen nur auf Wunsch. */
  trifft?: boolean;
  blinkt?(o: O, st: State, i: number): number;   // −1 links, 1 rechts
  /** Wohin jemand schaut, der steht. Winkel zur eigenen Richtung. */
  kopf?(o: O, st: State): number;
}
/** s: Hier kommt die Frage. wahl: Die Antwort ist eine Entscheidung. warte: Bis dahin rollst du nicht weiter. */
export interface Frage { s: number; linien?: Line[]; wahl?: boolean; warte?: number; bis?: number; stumm?: number; wer?: number; nachricht?: string; nur?(o: O): boolean }

/** Ein Verkehrszeichen für alle, die in Richtung h fahren. frei: ohne eigenen Pfosten. */
export interface Schild { x: number; y: number; h: number; nr: '205' | '206' | '301' | '306' | '721'; hoch?: number; frei?: boolean }
export interface Linie { x: number; y: number; h: number; breit: number; art: 'halt' | 'warte' }
/** wer: Sie kommt von diesem Fahrzeug. Sonst von irgendwo, mit fester Richtung. */
export interface Sirene { laut: number; wer?: number; pan?: number }

export type Ziel = number | 'ich' | P;
export interface Blick {
  wer: number | 'ich'; kabine?: 'auto' | 'rueck' | 'bus' | 'lkw' | 'bahn';
  auge: [number, number, number];                         // vor, rechts, hoch
  /** Zeit bis zum Ende (negativ), Richtung, Neigung, Bildwinkel. */
  folge: [number, Ziel, number?, number?][];
  nach: { ziel: Ziel; auge?: [number, number, number]; neig?: number; weit?: number; glas?: string; licht?: boolean };
  zeilen: [number, string][]; dauer: number; tempo?: number;
  /** So viele Sekunden vor dem Stopp endet der Film. Im Nachblick laufen sie noch ab. */
  nachher?: number;
  mika?(o: O): boolean;                                    // dann gilt zitatMika
}
export interface Teil { note: Note; werte: [string, string][]; wie: string; urteil?: string }
export interface Szenario {
  ort: OrtId; licht?: Licht; unterwegs: 'rad' | 'roller' | 'fuss';
  pfad(o: O): Pfad; v0?: number;
  fahrt(o: O): Fahrt; tempo?(o: O, st: State): number;
  akteure: Akteur[]; gefahr?: number;
  absteigen?: [number, number];
  verzug?: number;                                         // so viele Sekunden kommt die Bremse später an
  dazu?(o: O, b: State, brake: boolean, dt: number): void;
  hit?(o: O, st: State): boolean; over(o: O, st: State): boolean; erkannt?(o: O, st: State): boolean;
  fragen?: Frage[]; dreh: number; weit?: number; links?: string; rechts?: string; rewind?: number;
  zeichenAb?: number;                                      // links: Bis hierhin schaut die linke Taste, erst danach gibt sie das Zeichen
  ampel?(o: O, st: State): [number, number];               // 0 Rot, 1 Rot-Gelb, 2 Grün, 3 Gelb: deine Richtung, Querrichtung
  blick?: Blick; werte(o: O, st: State, v: Verlauf): Teil; text?: Text; stopp?: { gross: string; text: string };
  filmt?: boolean;                                         // Am Ende kommt immer der Blickwechsel, einen Stopp gibt es nicht
  wach?: boolean;                                          // Fragen kommen auch nach dem Zurückdrehen wieder
  musik?: boolean; klingel?(o: O, st: State): boolean; lichtAus?(o: O): boolean; handy?(o: O, st: State): boolean; regen?: boolean;
  schilder?: Schild[]; linien?: Linie[]; decken?: Rect[];  // nur in dieser Szene: Zeichen, Striche davor, was zusätzlich die Sicht nimmt
  sirene?(o: O, st: State): Sirene | null;
  hinweis?(o: O, st: State): string;                       // steht unterwegs im Bild, für alle ohne Ton
}
export type Bauplan = (spot: number) => Szenario;

const plaene = new Map<string, Szenario>(); let bauplan: Partial<Record<Kind, Bauplan>> = {};
export const melde = (b: Partial<Record<Kind, Bauplan>>) => { bauplan = b; plaene.clear(); };
export const istOrt = (k: Kind) => !!bauplan[k];
export function szenario(st: { kind: Kind; spot: number }): Szenario {
  const k = st.kind + st.spot; let p = plaene.get(k); if (!p) plaene.set(k, (p = bauplan[st.kind]!(st.spot))); return p;
}
/** Was an einem Ort die Sicht nimmt. */
export const DECKEN = {} as Record<OrtId, Rect[]>;
export const freieSicht = (ort: OrtId, a: P, b: P) => !DECKEN[ort].some((r) => blocks(r, a, b));

const wegVon = (a: Akteur, o: O) => (typeof a.pfad === 'function' ? a.pfad(o) : a.pfad);
const treffVon = (a: Akteur, o: O) => (typeof a.treff === 'function' ? a.treff(o) : a.treff);
export const ich = (st: State): Pose => szenario(st).pfad(st.o!).at(st.o!.s);
/** Mitte und Richtung eines Beteiligten. */
export function wo(st: State, i: number): Pose {
  const o = st.o!, a = szenario(st).akteure[i], p = wegVon(a, o), m = MASS[a.art], q = p.at(o.a[i]);
  if (!m.achse) return q;
  const h = p.zug(o.a[i], m.achse); return { ...toWorld({ ...q, h }, m.vorn! - m.len / 2, 0), h };
}
export const koerper = (st: State, i: number): Rect => { const m = MASS[szenario(st).akteure[i].art]; return { ...wo(st, i), len: m.len, wid: m.wid }; };
export function meinKoerper(st: State): Rect {
  const p = ich(st), a = szenario(st).fahrt(st.o!).art;
  return { ...p, ...(a === 'rad' ? { len: 1.8, wid: 0.6 } : a === 'roller' || a === 'zuzweit' ? { len: 1.2, wid: 0.56 } : a === 'schieben' ? { len: 1.6, wid: 0.8 } : { len: 0.45, wid: 0.45 }) };
}
export const istDa = (st: State, i: number) => szenario(st).akteure[i].da?.(st.o!, st) ?? true;
/** Wo die Augen sind: bei mir knapp vor der Mitte, am Steuer links vorn. */
export const meinKopf = (st: State): P => toWorld(ich(st), 0.1, 0);
/** Siehst du ihn gerade (ohne auf die Blickrichtung zu achten)? */
export function siehst(st: State, i: number): boolean {
  if (!istDa(st, i)) return false; const k = koerper(st, i), m = meinKopf(st), { ort, decken } = szenario(st);
  return [toWorld(k, k.len / 2 - 0.2, 0), k, ...corners(k)].some((p) => Math.hypot(p.x - m.x, p.y - m.y) < 45 && freieSicht(ort, m, p) && !decken?.some((r) => blocks(r, m, p)));
}
/** Gibt die linke Taste hier ein Zeichen, statt umzuschauen? */
export const zeigtAn = (st: State) => { const sz = szenario(st); return !!sz.links && st.o!.s >= (sz.zeichenAb ?? 0); };
/** Kleinster Abstand zweier Rechtecke. */
export function abstand(a: Rect, b: Rect): number {
  if (overlap(a, b)) return 0;
  const punkt = (p: P, r: Rect) => { const dx = p.x - r.x, dy = p.y - r.y, f = Math.abs(dx * Math.sin(r.h) + dy * Math.cos(r.h)) - r.len / 2, s = Math.abs(dx * Math.cos(r.h) - dy * Math.sin(r.h)) - r.wid / 2; return Math.hypot(Math.max(0, f), Math.max(0, s)); };
  return Math.min(...corners(a).map((p) => punkt(p, b)), ...corners(b).map((p) => punkt(p, a)));
}
/** Wie stark jemand gerade einlenkt, für das Lenkrad. */
export const kurve = (st: State, i: number) => { const p = wegVon(szenario(st).akteure[i], st.o!), s = st.o!.a[i]; let d = p.at(s + 2.4).h - p.at(s).h; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
/** Tempo, mit dem man bei stop gerade zum Stehen kommt. */
export const haltAn = (s: number, stop: number, v: number, dec = 2.6) => (s >= stop ? 0 : Math.min(v, Math.sqrt(2 * dec * (stop - s))));
/** Zeit für die Strecke d, wenn man einfach weitermacht. */
export function dauer(d: number, v: number, f: Fahrt) {
  if (d <= 0) return 0; const up = Math.max(0, (f.v ** 2 - v ** 2) / (2 * f.acc));
  return d <= up ? (-v + Math.sqrt(v * v + 2 * f.acc * d)) / f.acc : Math.max(0, f.v - v) / f.acc + (d - up) / f.v;
}
function vorher(sz: Szenario, a: Akteur, o: O): number { const t = treffVon(a, o)!; return t.er - a.v * ((t.zeit?.(o) ?? dauer(t.ich - o.s, o.v, sz.fahrt(o))) + (t.vor ?? 0)); }

export function anfang(kind: Kind, spot: number, leer: State): State {
  const sz = szenario({ kind, spot }), n = sz.akteure.length;
  const o: O = { s: 0, v: sz.v0 ?? 0, ab: false, halt: 0, steht: 0, wahl: -1, w: [], a: Array(n).fill(0), av: Array(n).fill(0), los: Array(n).fill(-1), z: Array(n).fill(0), x: [0, 0, 0, 0], nah: Infinity, schau: false, puffer: 0 };
  sz.akteure.forEach((a, i) => { if (a.treff) { o.a[i] = vorher(sz, a, o); o.av[i] = a.v; } else { o.a[i] = a.s0 ?? 0; o.av[i] = a.start ? 0 : a.v; if (!a.start) o.los[i] = 0; } });
  return { ...leer, kind, spot, ry: 0, w: 0, o };
}

function schritt(a: State, taste: boolean, dt: number): State {
  const sz = szenario(a), o: O = { ...a.o!, a: [...a.o!.a], av: [...a.o!.av], los: [...a.o!.los], z: [...a.o!.z], x: [...a.o!.x] }, b: State = { ...a, t: a.t + dt, o };
  o.puffer = ((o.puffer << 1) | (taste ? 1 : 0)) & 0x3fffffff;
  const brake = sz.verzug && !(o.wahl === 1) ? ((o.puffer >> Math.round(sz.verzug / dt)) & 1) === 1 : taste, f = sz.fahrt(o), soll = Math.min(f.v, sz.tempo?.(o, a) ?? f.v), v = o.v;
  o.v = brake ? Math.max(0, v - f.dec * dt) : v > soll ? Math.max(soll, v - Math.max(f.dec, 3) * dt) : Math.min(soll, v + f.acc * dt);
  o.s += ((v + o.v) / 2) * dt; o.steht = o.v < 0.03 ? o.steht + dt : 0; o.halt = o.v < 0.03 && brake ? o.halt + dt : 0;
  if (!o.ab && sz.absteigen && o.v < 0.03 && brake && o.s >= sz.absteigen[0] && o.s <= sz.absteigen[1]) o.ab = true;
  sz.akteure.forEach((k, i) => {
    const t = treffVon(k, o), g = i === sz.gefahr;
    if (o.los[i] < 0) {
      const los = g && b.plan >= 0 ? b.t >= b.plan : t ? o.s >= t.ab : k.start!(o, b);
      if (los) { o.los[i] = b.t; if (k.schnell) o.av[i] = k.v; }
      else if (t && k.offen && (o.z[i] || (o.steht > 0.3 && o.s > t.ab - 12))) {
        // Du stehst: Dieses fährt durch, dahinter kommt mit Abstand das nächste.
        o.z[i] = 1; o.a[i] += k.v * dt; if (o.a[i] > t.er + 45) { o.z[i] = 0; o.a[i] = t.er - 62; }
      }
      else { if (t) { const soll = g && b.plan >= 0 ? t.er - k.v * (dauer(t.ich - t.ab, f.v, f) + (t.vor ?? 0) + b.plan - b.t) : vorher(sz, k, o); o.a[i] += k.offen ? clamp(soll - o.a[i], 0, 14 * dt) : clamp(soll - o.a[i], -40 * dt, 60 * dt); o.av[i] = k.v; } return; }
    }
    const w = Math.max(0, k.soll?.(o, b, i) ?? k.v), u = o.av[i]; o.av[i] = u < w ? Math.min(w, u + (k.acc ?? 2) * dt) : Math.max(w, u - (k.dec ?? 7) * dt); o.a[i] += ((u + o.av[i]) / 2) * dt;
  });
  sz.dazu?.(o, b, taste, dt);
  if (sz.gefahr !== undefined && istDa(b, sz.gefahr) && o.av[sz.gefahr] > 0.5) { const p = wo(b, sz.gefahr), m = ich(b); if (Math.hypot(p.x - m.x, p.y - m.y) < 18) o.nah = Math.min(o.nah, abstand(koerper(b, sz.gefahr), meinKoerper(b))); }
  b.ry = b.w = o.s; b.rv = b.wv = o.v; b.ab = o.ab; return b;
}
function kracht(st: State): boolean {
  const sz = szenario(st), eigen = sz.hit?.(st.o!, st); if (eigen !== undefined) return eigen;
  const m = meinKoerper(st); return sz.akteure.some((a, i) => (a.trifft ?? istAuto(a.art)) && istDa(st, i) && overlap(koerper(st, i), m));
}
/** Ab dem Zeitpunkt, zu dem die Gefahr von selbst läuft, zählt Bremsen als Reaktion. Nach dem Zurückdrehen immer. */
const erkannt = (st: State) => { const sz = szenario(st), o = st.o!; return st.free || (sz.erkannt?.(o, st) ?? (sz.gefahr !== undefined && o.los[sz.gefahr] >= 0)); };
export const ORTSSZENE: Szene = {
  foot: false, schritt, hit: kracht, erkannt, over: (st) => szenario(st).over(st.o!, st),
  gefahr: (st) => { const sz = szenario(st), m = ich(st); return !!sz.hit || sz.akteure.some((a, i) => { if (!(a.trifft ?? istAuto(a.art)) || !istDa(st, i)) return false; const p = wo(st, i); return Math.hypot(p.x - m.x, p.y - m.y) < 12 + MASS[a.art].len / 2; }); },
  wieder: (st) => { const g = szenario(st).gefahr; return g === undefined ? -1 : st.o!.los[g]; },
};
/** Zeigt der Blick zur Seite gerade die Gefahr? */
export function zeigt(st: State): boolean {
  const sz = szenario(st); if (sz.gefahr === undefined || !siehst(st, sz.gefahr)) return false;
  const k = koerper(st, sz.gefahr), m = meinKopf(st), h = ich(st).h + sz.dreh; return [k as P, ...corners(k)].some((p) => Math.abs(bearing(m, h, p)) < (sz.weit ?? 62) / 2 * Math.PI / 180);
}
/** Eine Antwort. n: Nummer der Frage in der Szene. */
export const antworte = (st: State, n: number, i: number): State => { const f = szenario(st).fragen![n], o = { ...st.o!, w: [...st.o!.w] }; o.w[n] = i; if (f.wahl) o.wahl = i; return { ...st, o }; };
export const misch = (a: O, b: O, k: number): O => { const l = (x: number, y: number) => x + (y - x) * k; return { ...a, s: l(a.s, b.s), v: l(a.v, b.v), a: a.a.map((x, i) => l(x, b.a[i])), av: a.av.map((x, i) => l(x, b.av[i])) }; };
