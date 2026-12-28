// Der automatische Teil des Prüfkatalogs (PRUEFKATALOG.md). Jede Fahrt hat eine Datei katalog-<art>.test.ts,
// die pruefe('<art>') aufruft. So laufen sie nebeneinander. Fehlt eine, schlägt katalog.test.ts fehl.
import { describe, expect, it } from 'vitest';
import { DIM, SCENE as S, type Kind } from '../src/sim/scene';
import { type State, DT, carRect, doorOpen, doorRect, hit, lookShows, over, reacting, riderRect, istRoller, mannRect, passant, rollerRect, rollerX, start, step, tooLate, torRect, vanRect, walkerRect, zuFuss } from '../src/sim/world';
import { earlyY, roadRect, walkRect, wIn } from '../src/sim/fuss';
import { type Rect, overlap } from '../src/sim/geom';
import { ALLE, TEXTE } from '../src/content/fahrten';
import { rule } from '../src/content/rules';

/** Fahrten, in denen etwas passiert, und welche Texte dazugehören. Der Rest geht immer gut aus. */
const GEFAHR: Partial<Record<Kind, keyof typeof TEXTE>> = { abbieger: 'abbieger', tuer: 'tuer', einfahrt: 'einfahrt', luecke: 'luecke', gehweg: 'gehweg' };
const RUHIG = ALLE.filter((k) => !GEFAHR[k]);

export type Play = (s: State) => boolean;
const way = (s: State) => (zuFuss(s.kind) ? s.w : s.ry);
export const los: Play = () => false;
const pause = (at: number, len: number): Play => { let t = -1; return (s) => { if (way(s) < at) return false; if (t < 0) t = s.t; return s.t - t < len; }; };

/** Alle Körper im Bild. Autos dürfen niemanden berühren, Leute einander auch nicht. */
function bodies(s: State): { autos: Rect[]; leute: [string, Rect][] } {
  const foot = zuFuss(s.kind), box = (x: number, y: number, len = 0.45): Rect => ({ x, y, h: 0, len, wid: 0.45 });
  const autos = foot ? [...(s.going ? [roadRect(s, 0), roadRect(s, 1)] : []), { x: S.lane, y: earlyY(s.t), h: 0, len: DIM.auto.len, wid: DIM.auto.wid }] : s.going ? [carRect(s.cs)] : [];
  if (doorOpen(s)) autos.push(doorRect(s));
  if (!foot) autos.push(torRect(s.tr));
  const rolle = istRoller(s.kind); if (rolle) autos.push(vanRect);
  const leute: [string, Rect][] = S.walkers.map((_, i) => { const p = passant(s, i); return [`Passant ${i}`, box(p.x, p.y)]; });
  leute.push(['Mika', foot ? { ...riderRect(s.my), x: S.fuss.mika.x } : rolle ? rollerRect(s.my) : riderRect(s.my)], ['Du', foot ? walkRect(s.w) : rolle ? { ...rollerRect(s.ry), x: rollerX(s.ry) - (s.ab ? 0.2 : 0), wid: s.ab ? 0.95 : 0.56 } : riderRect(s.ry)]);
  if (s.kind === 'gehweg' && s.tAt >= 0) leute.push(['Der Mann', mannRect(s.mw)]);
  if (!foot) leute.push(['Person am Radweg', walkerRect(s)]);
  return { autos, leute };
}

export function run(play: Play, from: State, max = 90) {
  const log = [from]; let s = from, reacted = false;
  while (!over(s) && s.t < from.t + max) {
    const b = play(s); if (tooLate(s, b)) return { end: s, log, frozen: true, reacted };
    if (reacting(s, b)) reacted = true;
    s = step(s, b); log.push(s);
    if (hit(s)) throw new Error('Aufprall ohne Stopp davor');
    if (log.length % 3) continue;   // zwanzigmal je Sekunde reicht, damit niemand durch jemanden hindurchschlüpft
    const { autos, leute } = bodies(s);
    for (const [wer, r] of leute) for (const a of autos) if (overlap(a, r)) throw new Error(`Auto oder Tür trifft ${wer}`);
    for (let i = 0; i < leute.length; i++) for (let k = i + 1; k < leute.length; k++) if (overlap(leute[i][1], leute[k][1])) throw new Error(`${leute[i][0]} und ${leute[k][0]} stecken ineinander`);
  }
  return { end: s, log, frozen: false, reacted };
}

export const pruefe = (kind: Kind) => describe(`Katalog: ${kind}`, () => {
  const foot = zuFuss(kind), spots = kind === 'tuer' ? [0, 1, 2] : [0];
  const from = foot ? 0 : -110, to = foot ? wIn : 0, stepW = foot ? 0.7 : 6;

  for (const len of [0.4, 1.5, 4]) it(`niemand wird überfahren oder steckt in jemandem, egal wann du ${len} s anhältst`, () => {
    for (const spot of spots) for (let y = from; y < to; y += stepW) run(pause(y, len), start(kind, spot));
  });

  it('weder zu kurz noch zu lang, und das Ergebnis lässt nicht warten', () => {
    for (const spot of spots) { const r = run(los, start(kind, spot)); expect(r.end.t).toBeGreaterThan(9); expect(r.end.t).toBeLessThan(35); expect(over(r.end) || r.frozen).toBe(true); }
  });

  if (!GEFAHR[kind]) for (const len of [0, 1, 4]) it(`geht immer gut aus, auch mit ${len} s Pause`, () => {
    for (let y = from; y < to; y += stepW) expect(run(pause(y, len), start(kind)).frozen, `${y}, ${len} s`).toBe(false);
  });
  else {
    it('wer nichts tut, landet im Stopp', () => { for (const spot of spots) expect(run(los, start(kind, spot)).frozen).toBe(true); });

    it('kurzes Anhalten ohne Anlass löst nichts', () => {
      for (const spot of spots) for (let y = from; y < (foot ? 13 : -30); y += stepW) for (const len of [0.4, 1, 2]) {
        const r = run(pause(y, len), start(kind, spot)); expect(r.frozen || r.reacted, `${y}, ${len} s`).toBe(true);
      }
    });

    it('fängt an wie eine Fahrt, in der nichts passiert', () => {
      let a = start(kind), b = start(RUHIG.find((k) => zuFuss(k) === foot && istRoller(k) === istRoller(kind)));
      const seen = (s: State) => [way(s), foot ? 0 : s.my, foot ? 0 : s.px, s.da].map((v) => v.toFixed(3)).join();
      for (let t = 0; t < (foot ? 9 : 10); t += DT) { a = step(a, false); b = step(b, false); expect(seen(a)).toBe(seen(b)); }
    });

    it('der Text dazu ist vollständig, die Regel hat Paragraf und Prüfdatum', () => {
      const t = TEXTE[GEFAHR[kind]!], r = rule(t.regel, '2027-03-01');
      expect(r.quelle).toMatch(/§/); expect(r.link).toMatch(/^https:\/\/www\.gesetze-im-internet\.de\//); expect(r.geprueft).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect([...Object.values(t), r.satz, ...r.warum].join(' ')).not.toMatch(/!|Mika/);
    });
  }

  // Autotür, Einfahrt und Haustür siehst du vor dir, dafür musst du dich nicht umschauen.
  if (GEFAHR[kind] && !['tuer', 'einfahrt', 'gehweg'].includes(kind)) it('Umschauen zeigt das Auto, solange du noch reagieren kannst', () => {
    const wait: Play = (s) => foot && s.w > 14.3, { log } = run(foot ? wait : los, start(kind), foot ? 20 : 60);
    const shown = log.filter((s) => s.going && lookShows(s));
    expect(shown.length * DT).toBeGreaterThan(0.8);
    if (!foot) { const s = shown[Math.round(0.6 / DT)]; expect(run((k) => k.cOut < 0, s).frozen).toBe(false); }
  });
});
