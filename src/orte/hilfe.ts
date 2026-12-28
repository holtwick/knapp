// Bausteine, die in vielen Szenen gleich sind.
import type { Verlauf } from '../wertung';
import type { Line } from '../content/gespraech';
import { type Akteur, type O, type Teil, haltAn } from './motor';
import { type Pfad, pfad } from './pfad';

export const zahl = (n: number, d = 1) => n.toFixed(d).replace('.', ',');
/** Der Kalender: Ab 1. März 2027 gelten für Scooter andere Regeln. main.ts setzt das beim Start. */
export const KALENDER = { neu: false };
export const gerade = (x0: number, y0: number, x1: number, y1: number): Pfad => pfad([[x0, y0], [x1, y1]]);
/** Bewertung, wenn es nur auf rechtzeitiges Bremsen ankommt. */
export function platz(o: O, v: Verlauf, wer: string, wie: [string, string, string], was = 'Platz zum Auto', gut = 1): Teil {
  const note = !v.reacted ? 'glueck' : o.nah >= gut ? 'sauber' : 'knapp';
  return { note, werte: [['Wer durfte zuerst?', wer], [was, o.nah > 9 ? 'viel' : `${zahl(o.nah)} m`]], wie: note === 'sauber' ? wie[0] : note === 'knapp' ? wie[1] : wie[2] };
}
export const nichts = (wie: string): Teil => ({ note: 'ruhig', werte: [], wie });
export const ZUFALL = 'Es hat nur zufällig gepasst.', KNAPP = 'Gebremst, aber erst auf den letzten Zentimetern.';
/** Jemand geht einfach seinen Weg. */
export const passant = (name: string, x: number, y: number, x1: number, y1: number, v: number, farbe: number, tasche = false): Akteur => ({ name, art: 'fuss', farbe, kleid: tasche ? 'tasche' : undefined, pfad: gerade(x, y, x1, y1), v, s0: 0, soll: (o, _, i) => haltAn(o.a[i], Math.hypot(x1 - x, y1 - y), v, 1.5) });
/** Mika fährt vor dir her, auf demselben Weg oder einem eigenen. */
export const mikaVor = (art: 'rad' | 'roller', p: Pfad, vor: number, bis = Infinity, v = 6, flott: [number, number] = [0, 0]): Akteur => ({
  name: 'Mika', art, kleid: 'mika', pfad: p, s0: vor, v: 5, acc: 2.4, dec: 3, trifft: false,
  // flott: Auf diesem Stück bleibt Mika nicht stehen, sonst stünde sie jemandem im Weg.
  soll: (o, _, i) => Math.min(o.a[i] >= bis ? 0 : haltAn(o.a[i], bis, v), Math.max(o.a[i] > flott[0] && o.a[i] < flott[1] ? 4.6 : 0, Math.min(v, o.v + (o.s + vor - o.a[i]) * 0.6))),
});
export const zeile = (frage: string, a: [string, string], r: [string, string]): Line => ({ frage, antworten: a, reaktion: r });
