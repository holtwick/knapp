import { describe, expect, it } from 'vitest';
import { SCENE as S } from '../src/sim/scene';
import { type State, DT, mannDraussen, mannX, rollerRect, rollerX, start, vanRect } from '../src/sim/world';
import { overlap } from '../src/sim/geom';
import { sichtVon } from '../src/sicht';
import { SIM } from '../src/sim/szenen';
import { rule } from '../src/content/rules';
import { type Verlauf, werte } from '../src/wertung';
import { FRAGEN_ROLLER } from '../src/content/gespraech';
import { TEXTE } from '../src/content/fahrten';
import { MODELL } from '../src/sim/crash';
import { type Play, los, run } from './katalog';

const R = S.roller, T = R.tuer, r = run(los, start('gehweg', 1)), tuer = r.log.findIndex((s) => s.tAt >= 0);
const note = (q: ReturnType<typeof run>) => { const v: Verlauf = { log: q.log, reacted: q.reacted, looked: false, glanced: false, sawHer: false, heute: '2027-01-05', hidden: false }; return werte({ kind: 'gehweg', spot: 1 }, v).note; };
/** Bremsen, bis du stehst, dann loslassen. */
const halten = (y: number): Play => { let stand = false; return (s) => { if (s.ry < y || stand) return false; if (s.rv <= 0) stand = true; return !stand; }; };

describe('Scooter am Lieferwagen', () => {
  it('der Radweg ist wirklich dicht, der Weg über den Gehweg passt ohne Berührung', () => {
    expect(overlap(vanRect, { x: S.bikeX, y: R.van.y, h: 0, len: 1, wid: 0.5 })).toBe(true);
    for (let y = -70; y < -30; y += 0.2) { expect(overlap(vanRect, { ...rollerRect(y), wid: 0.9 }), String(y)).toBe(false); expect(rollerX(y)).toBeLessThan(9); }
  });
  it('die Haustür geht spät auf, für eine halbe Sekunde Schreck reicht es noch', () => {
    expect(r.frozen).toBe(true); const da = r.log.findIndex((s) => s.tAt >= 0 && mannDraussen(s.mw));
    expect(r.end.t - r.log[tuer].t).toBeGreaterThan(1.4); expect(r.end.t - r.log[tuer].t).toBeLessThan(2.4);
    expect(r.end.t - r.log[da].t).toBeGreaterThan(0.5); expect(r.end.t - r.log[da].t).toBeLessThan(1.4);
  });
  it('Bremsen verhindert den Stopp, sauber ist es trotzdem nicht: Gefahren bist du', () => {
    for (const late of [0.2, 0.5, 0.8]) { const q = run((s) => s.tAt >= 0 && s.t >= r.log[tuer].t + late && mannX(s.mw) > 7.8, start('gehweg', 1)); expect(q.frozen, String(late)).toBe(false); expect(note(q), String(late)).toBe('knapp'); expect(q.end.t).toBeLessThan(30); }
  });
  it('vor dem Lieferwagen anhalten heißt absteigen und schieben, das ist immer sauber', () => {
    for (let y = -69; y < -57; y += 1) { const q = run(halten(y), start('gehweg', 1)); expect(q.frozen, String(y)).toBe(false); expect(q.end.ab, String(y)).toBe(true); expect(note(q), String(y)).toBe('sauber'); expect(q.end.t - q.log.find((s) => s.ab)!.t).toBeLessThan(9); }
  });
  it('die Antwort „Ich schieb kurz.“ tut dasselbe', () => {
    for (const y of [-75, -70, -65, -60]) { let s: State = start('gehweg', 1); const log = [s]; while (s.ry < y) log.push(s = SIM.gehweg.schritt!(s, false, DT)); const q = run(los, { ...s, will: true }); expect(q.frozen, String(y)).toBe(false); expect(note(q), String(y)).toBe('sauber'); }
    for (const f of FRAGEN_ROLLER) expect(f.schieb).toBe(1);
  });
  it('mit vollem Tempo kommt niemand durch, auch nicht mit kurzem Bremsen vorher', () => {
    for (let y = -100; y < -72; y += 2) for (const len of [0.3, 0.8, 2]) { let t = -1; const q = run((s) => { if (s.ry < y) return false; if (t < 0) t = s.t; return s.t - t < len; }, start('gehweg', 1)); expect(q.frozen, `${y}, ${len} s`).toBe(true); }
  });
  it('nach dem Zurückziehen kommt er zur selben Zeit, Anhalten hilft', () => {
    for (const sec of [3, 4, S.rewind]) {
      const s = r.log[r.log.length - 1 - Math.round(sec / DT)], from: State = { ...s, free: true, plan: SIM.gehweg.wieder!(r.end) };
      expect(run(los, from).frozen, `${sec} s`).toBe(true); const q = run(halten(-200), from); expect(q.frozen).toBe(false); expect(q.end.ab).toBe(true);
    }
    expect(r.log[r.log.length - 1 - Math.round(S.rewind / DT)].ry).toBeLessThan(R.halt - 8);
  });
  it('seine Sicht dauert vier bis acht Sekunden', () => {
    const q = sichtVon({ kind: 'gehweg', spot: 0 }), bis = q.bis(r.log, true), von = q.von(r.log, bis), ziel = r.log[bis]; let t = 0;
    for (let i = von; i < bis; i++) t += DT / q.tempo(q.mass(r.log[i], ziel)); expect(t).toBeGreaterThan(4); expect(t).toBeLessThan(9);
    expect(mannX(ziel.mw)).toBeLessThan(T.wand - 0.3);
  });
  it('der Anhalteweg im Text stimmt', () => {
    const w = R.vmax * MODELL.reaktion + R.vmax ** 2 / (2 * R.brake); expect(Math.round(w)).toBe(9); expect(w).toBeLessThan(9); expect(Math.round(R.vmax * 3.6)).toBe(20);
    expect(TEXTE.gehweg!.zahl).toContain('Mit Tempo 20 brauchst du samt Schreck knapp neun Meter');
  });
  it('das Verwarngeld wechselt am 1. März 2027', () => {
    expect(rule('scootergehweg', '2027-02-28').warum.join()).toContain('15 €'); expect(rule('scootergehweg', '2027-03-01').warum.join()).toContain('25 €');
  });
});
