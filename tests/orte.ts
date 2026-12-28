// Prüfkatalog für alle Szenen an den neuen Orten. Alle Körper kommen aus der Szene selbst, deshalb gilt er ohne Zusatz auch für neue.
import { describe, expect, it } from 'vitest';
import type { Kind } from '../src/sim/scene';
import { type State, DT, hit, over, reacting, start, step, tooLate } from '../src/sim/world';
import { type P, bearing, corners, overlap, toWorld } from '../src/sim/geom';
import { DECKEN, antworte, freieSicht, ich, istAuto, istDa, koerper, meinKoerper, meinKopf, siehst, szenario, wo } from '../src/orte/motor';
import { werte } from '../src/wertung';
import { sichtVon } from '../src/sicht';
import { rule } from '../src/content/rules';

export type Play = (s: State) => boolean;
export const nie: Play = () => false;
export const pause = (at: number, len: number): Play => { let t = -1; return (s) => { if (s.o!.s < at) return false; if (t < 0) t = s.t; return s.t - t < len; }; };
/** Bremst, sobald man die Gefahr sieht (oder die Ampel, den Zebrastreifen), mit Schrecksekunde, und bis sie weg ist. */
export const vernuenftig = (reaktion = 0.6, von = 0): Play => {
  let seit = -1, vor = 1e9; return (s) => { const sz = szenario(s), g = sz.gefahr!, o = s.o!; if (o.los[g] < 0 || o.s < von || !istDa(s, g)) return false;
    const p = wo(s, g), m = ich(s), nah = Math.hypot(p.x - m.x, p.y - m.y) < 45, f = (p.x - m.x) * Math.sin(m.h) + (p.y - m.y) * Math.cos(m.h);
    const d = Math.hypot(p.x - m.x, p.y - m.y), weg = d > vor && d > 9 && o.av[g] > 0.5; vor = d; if (weg) return false;
    if (seit < 0 && siehst(s, g) && nah) seit = s.t; return seit >= 0 && s.t - seit > reaktion && (o.av[g] > 0.2 || Math.abs(f) > 1) && f > -2 && !(f > 14 && o.av[g] > 6); }; };
export interface Lauf { end: State; log: State[]; frozen: boolean; reacted: boolean }
export function fahr(play: Play, from: State, wahl: number[] = [], max = 60, streng = true): Lauf {
  const log = [from]; let s = from, reacted = false; const sz = szenario(from);
  while (!over(s) && s.t < from.t + max) {
    sz.fragen?.forEach((f, n) => { if (s.o!.s >= f.s && (s.o!.w[n] ?? -1) < 0) s = antworte(s, n, wahl[n] ?? wahl[0] ?? f.stumm ?? 1); });
    const b = play(s); if (tooLate(s, b)) return { end: s, log, frozen: true, reacted };
    if (reacting(s, b)) reacted = true;
    s = step(s, b); log.push(s); if (hit(s)) throw new Error('Aufprall ohne Stopp davor');
    if (streng && log.length % 3 === 0) heil(s);
  }
  return { end: s, log, frozen: false, reacted };
}
/** Niemand steckt in jemandem, kein Auto fährt durch Leute, niemand durch Hecken. */
export function heil(s: State) {
  const sz = szenario(s), K = sz.akteure.map((a, i) => ({ a, i, r: koerper(s, i) })).filter(({ i }) => istDa(s, i)), m = meinKoerper(s);
  for (const { a, r } of K) if (!istAuto(a.art) && a.trifft !== true && overlap(r, m)) throw new Error(`${a.name} steckt in dir bei ${s.o!.s.toFixed(1)}`);
  for (let i = 0; i < K.length; i++) for (let k = i + 1; k < K.length; k++) if (Math.hypot(K[i].r.x - K[k].r.x, K[i].r.y - K[k].r.y) < (K[i].r.len + K[k].r.len) / 2 + 3 && overlap(K[i].r, K[k].r)) throw new Error(`${K[i].a.name} und ${K[k].a.name} stecken ineinander bei ${s.o!.s.toFixed(1)}`);
  if (sz.ort !== 'schule') for (const d of DECKEN[sz.ort]) if (overlap(d, m)) throw new Error(`Du steckst in einer Hecke bei ${s.o!.s.toFixed(1)}`);
}
export const note = (r: Lauf, mehr = {}) => werte({ kind: r.end.kind, spot: r.end.spot }, { log: r.log, reacted: r.reacted, looked: false, glanced: false, sawHer: false, heute: '2026-12-28', hidden: false, ...mehr });

/** gut: So geht es sauber aus. */
export function pruefeOrt(kind: Kind, o: { gut?: { play: () => Play; wahl?: number[]; glanced?: boolean }[]; spots?: number[]; schlecht?: number[] } = {}) {
  describe(`Katalog: ${kind}`, () => {
    const spots = o.spots ?? [0], sz = szenario({ kind, spot: spots[0] }), schlecht = o.schlecht ?? [];
    // Antworten ändern nur etwas, wo eine Entscheidung dabei ist oder gezählt wird. Sonst wären es dreimal dieselben Fahrten.
    const antwortet = !!sz.wach || !!sz.fragen?.some((f) => f.wahl);
    it('niemand steckt in jemandem, egal wann du anhältst', () => { for (const spot of spots) for (const w of antwortet ? [schlecht, [1], [0]] : [[1]]) for (const len of [0.4, 1.5, 4]) for (let at = 1; at < 100; at += 5) fahr(pause(at, len), start(kind, spot), w); });
    it('weder zu kurz noch zu lang', () => { for (const spot of spots) { const r = fahr(nie, start(kind, spot), schlecht); expect(r.end.t).toBeGreaterThan(7); expect(r.end.t).toBeLessThan(30); expect(over(r.end) || r.frozen).toBe(true); } });
    if (sz.gefahr === undefined || !sz.text) { it('geht immer gut aus', () => { for (const spot of spots) for (const len of [0, 1, 4]) for (let at = 1; at < 90; at += 4) { const r = fahr(pause(at, len), start(kind, spot)); expect(r.frozen).toBe(false); expect(note(r).note).toBe('ruhig'); } }); return; }
    it('wer nichts tut, landet im Stopp', () => { for (const spot of spots) expect(fahr(nie, start(kind, spot), schlecht).frozen).toBe(true); });
    it('kurzes Anhalten ohne Anlass ist nie „sauber“', () => { for (const spot of spots) for (const len of [0.4, 1, 2]) for (let at = 1; at < 100; at += 3) { const r = fahr(pause(at, len), start(kind, spot), schlecht); expect(r.frozen || r.reacted || note(r).note !== 'sauber', `${at}, ${len} s`).toBe(true); } });
    it('ist sauber zu schaffen', () => { for (const spot of spots) for (const g of o.gut ?? []) { const r = fahr(g.play(), start(kind, spot), g.wahl ?? schlecht); expect(r.frozen, `Stopp bei ${r.end.o!.s}`).toBe(false); expect(over(r.end)).toBe(true); expect(note(r, { glanced: !!g.glanced }).note).toBe('sauber'); } });
    it('nach dem Zurückdrehen passiert es wieder, und es ist noch zu retten', () => {
      const r = fahr(nie, start(kind, spots[0]), schlecht), g = sz.gefahr!, plan = r.end.o!.los[g], zur = Math.max(0, r.log.length - 1 - Math.round((sz.rewind ?? 5) / DT)), ab: State = { ...r.log[zur], free: true, plan };
      expect(fahr(nie, ab, schlecht).frozen).toBe(true);
      if (sz.unterwegs !== 'fuss') expect([0, 0.4, 0.8, 1.2, 1.6, 2, 3, 4].some((t) => !fahr((s) => s.t > ab.t + t && s.t < ab.t + t + 7, ab, schlecht).frozen)).toBe(true);
    });
    it('Texte vollständig, ohne Ausrufezeichen und ohne Mika, Regel mit Paragraf für beide Zeiträume', () => {
      const t = sz.text!; for (const d of ['2026-12-28', '2027-03-01']) { const r = rule(t.regel, d); expect(r.quelle).toMatch(/§/); expect(r.link).toMatch(/^https:\/\/www\.gesetze-im-internet\.de\//); expect([...Object.values(t), r.satz, ...r.warum].join(' ')).not.toMatch(/!|Mika/); }
      for (const f of sz.fragen ?? []) for (const l of f.linien ?? []) { expect(l.frage.split(' ').length).toBeLessThanOrEqual(8); expect([l.frage, ...l.antworten, ...l.reaktion].join()).not.toContain('!'); }
    });
    it('der Blickwechsel passt in die Fahrt', () => { const r = fahr(nie, start(kind, spots[0]), schlecht), s = sichtVon(r.end), b = s.bis(r.log, true); expect(b - s.von(r.log, b)).toBeGreaterThan(sz.blick!.dauer * 0.9 / DT); });
  });
}
export { DT, bearing, corners, freieSicht, meinKopf, toWorld, type P };
/** Liegst du im Blickfeld nach vorn dieses Autos? */
export const siehtMich = (s: State, i: number) => { const p = wo(s, i), e = toWorld(p, 0.1, -0.37), m = meinKopf(s); return Math.abs(bearing(e, p.h, m)) < 0.6 && Math.hypot(m.x - e.x, m.y - e.y) < 60 && freieSicht(szenario(s).ort, e, m); };
