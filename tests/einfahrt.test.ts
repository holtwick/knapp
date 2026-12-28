import { describe, expect, it } from 'vitest';
import { DIM, SCENE as S } from '../src/sim/scene';
import { type State, DT, parkedRects, start, torAuge, torFrei, torLicht, torRect } from '../src/sim/world';
import { blocks, overlap } from '../src/sim/geom';
import { ALLE } from '../src/content/fahrten';
import { sichtVon } from '../src/sicht';
import { SIM } from '../src/sim/szenen';
import { werte } from '../src/wertung';
import { type Play, los, run } from './katalog';

const T = S.tor, r = run(los, start('einfahrt', 1)), auf = r.log.findIndex((s) => s.tAt >= 0), heck = r.log.findIndex((s) => s.tr < T.wand);
describe('Einfahrt', () => {
  it('das Heck kommt erst gut anderthalb Sekunden vorher aus dem Tor, für einen Halt reicht das gerade noch', () => {
    expect(r.frozen).toBe(true); const s = r.log[heck];
    expect(r.end.t - s.t).toBeGreaterThan(1.4); expect(r.end.t - s.t).toBeLessThan(2);
    expect(T.y - DIM.kombi.wid / 2 - s.ry - 0.9).toBeGreaterThan(S.rider.vmax * 0.5 + S.rider.vmax ** 2 / (2 * S.rider.brake));
  });
  it('um die Mauer sieht sie dich erst, wenn das Heck weit auf dem Gehweg steht', () => {
    const s = r.log.find((k) => k.tAt >= 0 && torFrei(k))!; expect(T.wand - s.tr).toBeGreaterThan(1.2);
    const kopf = torAuge(r.end.tr).x - r.end.tr; expect(kopf).toBeGreaterThan(2.2); expect(kopf).toBeLessThan(2.6);   // „gut zwei Meter“
  });
  it('Bremsen reicht, auch mit kurzem Schreck, aber nicht mehr nach langem Zögern. Sie hält, fährt zurück, und dann ist es vorbei', () => {
    for (const late of [0, 0.4, 0.8]) {
      const q = run((s) => s.tr < T.wand && s.t >= r.log[heck].t + late, start('einfahrt', 1));
      expect(q.frozen, `${late} s`).toBe(false); expect(q.end.gap).toBeGreaterThan(T.good); expect(q.end.tHalt).toBeGreaterThan(0);
      expect(q.end.t - r.log[heck].t).toBeLessThan(9);
      expect(werte({ kind: 'einfahrt', spot: 1 }, { log: q.log, reacted: q.reacted, looked: false, glanced: false, sawHer: false, heute: '2027-01-05', hidden: false }).note).toBe('sauber');
    }
    expect(run((s) => s.tr < T.wand && s.t >= r.log[heck].t + 1.3, start('einfahrt', 1)).frozen).toBe(true);
  });
  it('von Weitem verrät nichts die Szene: Auto und Lichter stehen tief im Tor', () => {
    const mauer = { x: T.wand + T.tief / 2, y: T.y - T.breit / 2 - 10, h: 0, len: 20, wid: T.tief };
    for (const s of r.log) if (r.end.t - s.t > 2.1) expect(blocks(mauer, { x: S.bikeX - 0.62, y: s.ry - 4.3 }, { x: s.tr, y: T.y + 0.85 })).toBe(true);
  });
  it('nach dem Zurückziehen rollt sie zur selben Zeit los, Bremsen hilft', () => {
    for (const sec of [1.5, 2.5, 4, S.rewind]) {
      const s = r.log[r.log.length - 1 - Math.round(sec / DT)], from: State = { ...s, free: true, plan: SIM.einfahrt.wieder!(r.end) }, bremsen: Play = (k) => k.tHalt < 0 && k.ry > T.y - 9;
      expect(run(los, from).frozen, `${sec} s`).toBe(true); expect(run(bremsen, from).frozen, `${sec} s`).toBe(false);
    }
  });
  it('der Kombi steht in jeder Radfahrt im Tor, mal mit Rückfahrlicht, und passt durch', () => {
    for (const k of ALLE.filter((q) => !SIM[q].foot && q !== 'einfahrt')) {
      const licht = [0, 1, 2].map((spot) => run(los, start(k, spot)).log.some((s) => { expect(s.tr).toBe(T.rest); return torLicht(s); }));
      if (k !== 'tuer') expect(new Set(licht).size).toBe(2);
    }
    expect(DIM.kombi.wid + 0.4).toBeLessThan(T.breit);
    // Zwischen den parkenden Autos ist Platz, um auf die Straße zu kommen.
    for (const p of parkedRects) expect(overlap(p, { ...torRect(1), len: 12 })).toBe(false);
  });
  it('das Licht geht an derselben Stelle an wie in Fahrten, in denen nichts passiert', () => {
    const s = r.log[auf]; expect(Math.abs(s.ry - (T.y - T.licht))).toBeLessThan(1);
  });
  it('ihre Sicht dauert vier bis acht Sekunden, und Mika kommt darin vor', () => {
    const q = sichtVon({ kind: 'einfahrt', spot: 0 }), bis = q.bis(r.log, true), von = q.von(r.log, bis);
    expect(((bis - von) * DT) / q.tempo(0)).toBeGreaterThan(4); expect(((bis - von) * DT) / q.tempo(0)).toBeLessThan(8);
    expect(Math.abs(r.log[bis].my - T.y)).toBeLessThan(3.5); expect(torFrei(r.log[bis])).toBe(false);
  });
  it('wer trödelt, dem kommt sie später entgegen, und Leute auf dem Gehweg lässt sie vorbei', () => {
    for (let y = -90; y < -66; y += 3) for (const len of [0, 3, 8, 14]) { let t = -1; run((s) => { if (s.ry < y) return false; if (t < 0) t = s.t; return s.t - t < len; }, start('einfahrt', 1)); }
  });
});
