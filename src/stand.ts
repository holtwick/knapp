// Der Spielstand. Liegt nur auf dem Gerät und verlässt es nie.
import type { Kind } from './sim/scene';
import { type WegId, WEGE } from './content/wege';
import { type Wahl, AB, HAARE, HAARFARBEN, HAUT, TEILE } from './content/farben';
import { ALLE } from './content/fahrten';

export interface Grenze { steht: number; trifft: number }   // höchstes Tempo ohne Aufprall, niedrigstes mit
export interface Stand { erlebt: Kind[]; ziele: Record<WegId, boolean[]>; wahl: Wahl; seite: number; crash: Record<string, Grenze>; wege: number; frage: number; kreuzung: number; haar: number; haarfarbe: number; haut: number }   // haar, haarfarbe und haut: −1 = noch nicht gewählt

const leer = (): Stand => ({ erlebt: [], ziele: { schule: [false, false, false], training: [false, false, false], kino: [false, false, false], finale: [false, false, false] }, wahl: { rucksack: 0, helm: 0, jacke: 0, rad: 0 }, seite: 0, crash: {}, wege: 0, frage: 0, kreuzung: 0, haar: -1, haarfarbe: -1, haut: -1 });

/** Liest den Stand und nimmt nur, was passt. alt: der Eintrag aus der Zeit vor den Wegen. */
export function lies(roh: string | null, alt: string | null): Stand {
  const s = leer();
  const auf = (t: string | null) => { try { const k = JSON.parse(t ?? ''); return k && typeof k === 'object' ? k : null; } catch { return null; } };
  const k = auf(roh), zahl = (v: unknown) => (typeof v === 'number' && v >= 0 && Number.isFinite(v) ? v : 0);
  if (k) {
    if (Array.isArray(k.erlebt)) s.erlebt = ALLE.filter((a) => k.erlebt.includes(a));
    for (const w of WEGE) if (Array.isArray(k.ziele?.[w.id])) s.ziele[w.id] = [0, 1, 2].map((i) => k.ziele[w.id][i] === true);
    s.seite = zahl(k.seite); s.wege = zahl(k.wege); s.frage = zahl(k.frage); s.kreuzung = zahl(k.kreuzung);
    const eine = (v: unknown, n: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : -1); s.haar = eine(k.haar, HAARE.length); s.haarfarbe = eine(k.haarfarbe, HAARFARBEN.length); s.haut = eine(k.haut, HAUT.length);
    for (const [n, g] of Object.entries((k.crash ?? {}) as Record<string, Grenze>)) if (g) s.crash[n] = { steht: zahl(g.steht), trifft: zahl(g.trifft) };
    for (const t of TEILE) { const f = zahl(k.wahl?.[t]); s.wahl[t] = Number.isInteger(f) && f < AB.length && AB[f] <= anzahl(s) ? f : 0; }
    return s;
  }
  const a = auf(alt);
  if (a) { // Die ersten vier Fahrten lagen fest, die letzten drei sind gemerkt.
    const n = zahl(a.n), erste: Kind[] = ['tuer', 'ruhig', 'abbieger', 'luecke'], letzte = Array.isArray(a.letzte) ? a.letzte.map((f: { kind: Kind }) => f?.kind) : [];
    s.erlebt = ALLE.filter((q) => letzte.includes(q) || erste.slice(0, n).includes(q)); s.frage = zahl(a.frage);
  }
  return s;
}
export const anzahl = (s: Stand) => Object.values(s.ziele).flat().filter(Boolean).length;
export const wegFrei = (s: Stand, id: WegId) => { const b = WEGE.find((w) => w.id === id)!.braucht; return !b || s.ziele[b][0]; };

/** Ab so vielen Zielen gibt es die Spiele. */
export const SPIELE = { galerie: 0, duell: 0, crash: 1, seite: 2, kreuzung: 3, farben: 0 } as const;
export type Spiel = keyof typeof SPIELE;
export const fehlt = (s: Stand, spiel: Spiel) => Math.max(0, SPIELE[spiel] - anzahl(s));

/** Trägt das Ergebnis eines Weges ein und nennt, was dadurch neu ist. */
export function trageEin(s: Stand, id: WegId, geschafft: boolean[]): string[] {
  const vor = anzahl(s), zu = WEGE.filter((w) => !wegFrei(s, w.id));
  s.ziele[id] = s.ziele[id].map((v, i) => v || geschafft[i]);
  const n = anzahl(s), neu = zu.filter((w) => wegFrei(s, w.id)).map((w) => w.name);
  if (vor < SPIELE.crash && n >= SPIELE.crash) neu.push('Crashtest');
  if (vor < SPIELE.seite && n >= SPIELE.seite) neu.push('Seitenwechsel');
  if (vor < SPIELE.kreuzung && n >= SPIELE.kreuzung) neu.push('Ampel aus');
  if (AB.some((a) => a > vor && a <= n)) neu.push('Neue Farben');
  return neu;
}
