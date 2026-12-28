import { describe, expect, it } from 'vitest';
import { texte as texteVon } from '../src/wertung';
import { DIM, SCENE as S } from '../src/sim/scene';
import { type State, DT, carRect, doorCar, doorOpen, doorRect, hit, over, reacting, riderHead, riderRect, start, step, tooLate, walkerRect, walkerY, zone } from '../src/sim/world';
import { bearing, blocks, overlap } from '../src/sim/geom';
import { FRAGEN, STELLEN } from '../src/content/gespraech';

type Play = (s: State) => boolean;
function run(play: Play, from: State, max = 90) {
  const log = [from]; let s = from, reacted = false;
  while (!over(s) && s.t < from.t + max) {
    const b = play(s); if (tooLate(s, b)) return { end: s, log, frozen: true, reacted };
    if (reacting(s, b)) reacted = true;
    s = step(s, b); log.push(s);
    const mika = { ...riderRect(s.my), len: DIM.rad.len };
    if (hit(s)) throw new Error('Aufprall ohne Stopp davor');
    if (doorOpen(s) && overlap(doorRect(s), mika)) throw new Error('Die Tür trifft Mika');
    if (s.going && overlap(carRect(s.cs), mika)) throw new Error('Sie fährt Mika an');
    if (s.my - s.ry < 2.2) throw new Error('Mika und du stoßen zusammen');
    if (overlap(walkerRect(s), riderRect(s.ry)) || overlap(walkerRect(s), mika)) throw new Error('Jemand auf dem Radweg wird angefahren');
    if (s.going) S.walkers.forEach((w, i) => { if (overlap(carRect(s.cs), { x: w.x, y: walkerY(s.t, i), h: 0, len: 0.8, wid: 0.8 })) throw new Error(`Sie fährt Passant ${i} an`); });
  }
  return { end: s, log, frozen: false, reacted };
}
const roll: Play = () => false;
const pause = (y: number, len: number): Play => { let at = -1; return (s) => { if (s.ry < y) return false; if (at < 0) at = s.t; return s.t - at < len; }; };

describe('Autotür', () => {
  for (const spot of [0, 1, 2]) {
    it(`Stelle ${spot}: Wer nur rollt, landet im Stopp, kurz nachdem die Tür aufging`, () => {
      const r = run(roll, start('tuer', spot));
      expect(r.frozen).toBe(true);
      expect(r.end.t - r.end.oAt).toBeGreaterThan(0.5); expect(r.end.t - r.end.oAt).toBeLessThan(1.1);
    });
    it(`Stelle ${spot}: Sofort bremsen reicht, eine halbe Sekunde Schreck auch noch`, () => {
      for (const late of [0, 0.25, 0.45]) {
        const r = run((s) => doorOpen(s) && s.t - s.oAt >= late, start('tuer', spot));
        expect(r.frozen, `${late} s`).toBe(false); expect(r.reacted).toBe(true); expect(r.end.t - r.end.cAt).toBeLessThan(0.6);
      }
      expect(run((s) => doorOpen(s), start('tuer', spot)).end.gap).toBeGreaterThan(S.door.good);
    });
    it(`Stelle ${spot}: Grundloses Bremsen vorher löst nichts`, () => {
      for (let y = S.spots[spot] - 40; y < S.spots[spot] - 3; y += 1.5) for (const len of [0.3, 1, 2.5, 4]) {
        const r = run(pause(y, len), start('tuer', spot));
        expect(r.frozen || r.reacted, `${y} m, ${len} s`).toBe(true);
      }
    });
    it(`Stelle ${spot}: Nach dem Zurückziehen geht sie zur selben Zeit auf, Bremsen hilft`, () => {
      const r = run(roll, start('tuer', spot));
      for (const sec of [1.2, 2, 3, S.rewind]) {
        const s = r.log[r.log.length - 1 - Math.round(sec / DT)], from = { ...s, free: true, plan: r.end.oAt };
        const q = run((k) => k.cAt < 0 && k.ry > S.spots[spot] - 7, from);
        expect(q.frozen, `${sec} s`).toBe(false); expect(q.reacted).toBe(true);
        expect(run(roll, from).frozen).toBe(true);
      }
    });
    it(`Stelle ${spot}: Du bist im Außenspiegel zu sehen, bevor sie die Tür öffnet`, () => {
      const r = run(roll, start('tuer', spot)), i = r.log.findIndex((k) => k.oAt >= 0), s = r.log[i], car = doorCar(spot), mirror = { x: car.x! + 1.12, y: car.y + 0.72 };
      for (const k of r.log.slice(i - Math.round(1.5 / DT), i + 1)) {
        const me = riderHead(k.ry);
        expect(S.parked.filter((p) => p !== car).some((p) => blocks({ x: p.x ?? S.parkX, y: p.y, h: 0, len: DIM[p.kind].len, wid: DIM[p.kind].wid }, mirror, me))).toBe(false);
        expect(Math.abs(bearing(mirror, Math.PI - 0.16, me))).toBeLessThan(0.26);  // halbes Blickfeld des Spiegels
      }
      expect(s.my).toBeGreaterThan(car.y + 2.5);
    });
  }
});

describe('Ruhige Fahrt', () => {
  for (const len of [0, 0.5, 2, 5]) it(`sie wartet auf Mika und auf dich, auch wenn du ${len} s bremst`, () => {
    for (let y = -60; y < 3; y += 3) {
      const r = run(pause(y, len), start('ruhig', 1));
      expect(r.frozen, `${y} m, ${len} s`).toBe(false); expect(r.end.ry).toBeGreaterThan(zone.to);
    }
  });
  it('sie ist wirklich da und lässt euch durch', () => {
    const { log } = run(roll, start('ruhig', 0));
    expect(log.some((s) => s.going && s.turn && s.cv < 0.1)).toBe(true);
  });
});

describe('Gespräch', () => {
  it('Fragen sind kurz und kommen in jeder Fahrt an denselben Stellen', () => {
    expect(STELLEN.every((y, i) => !i || y - STELLEN[i - 1] > 20)).toBe(true);
    for (const f of FRAGEN) { expect(f.frage.split(' ').length).toBeLessThanOrEqual(8); expect([f.frage, ...f.antworten, ...f.reaktion].join()).not.toContain('!'); }
  });
});

it('sitzt ein Mann im Auto, steht nirgends mehr „sie“, und umgekehrt', () => {
  for (const kind of ['abbieger', 'tuer', 'einfahrt', 'luecke'] as const) for (const mann of [true, false]) {
    const t = texteVon({ kind, spot: 0, mann }), alles = Object.entries(t).filter(([k]) => k !== 'regel').map(([, v]) => v).join(' ');
    expect(alles, kind).not.toMatch(mann ? /\b(sie|ihre?|ihr)\b/i : /\b(er|seine?|ihm|ihn)\b/i); expect(t.er).toBe(mann ? 'Seine Augen.' : undefined);
  }
});
