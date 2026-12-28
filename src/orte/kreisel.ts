// Ort E: der Kreisverkehr am Ortsrand und der Feldweg daneben.
import type { Rect } from '../sim/geom';
import { DECKEN, RAD, ROLLER, type Akteur, type Bauplan, type Fahrt, haltAn } from './motor';
import { KNAPP, ZUFALL, gerade, mikaVor, nichts, platz, zeile } from './hilfe';
import { type Pfad, bogen, pfad } from './pfad';

/** Kreis um den Nullpunkt, vier Arme. Der Feldweg liegt 200 Meter weiter östlich. */
export const E = { innen: 7, aussen: 13.2, bahn: 11.6, arm: 3.4, spur: 1.75, feld: { x: 200, breit: 3.2, ecke: 34 } };
export const FELDHECKE: Rect[] = [{ x: E.feld.x + 2.35, y: 14, h: 0, len: 35, wid: 0.9 }, { x: E.feld.x + 2.35 + 10, y: 31.05, h: Math.PI / 2, len: 20, wid: 0.9 }];
DECKEN.kreisel = FELDHECKE;
const R = E.bahn;
/** Von Süden hinein, gegen den Uhrzeigersinn, im Westen hinaus. */
const ring = (y0: number): Pfad => pfad([[2.4, y0], [2.4, -17], ...bogen(0, 0, R, -68, 158), [-17, 2.6], [-60, 2.6]]);
const vorne = (p: Pfad, x: number, y: number) => { let b = 0, d = 1e9; for (let s = 0; s < p.len; s += 0.1) { const q = p.at(s), e = Math.hypot(q.x - x, q.y - y); if (e < d) { d = e; b = s; } } return b; };

const kreisFahrt = (faehrt: boolean): Bauplan => () => {
  const y0 = -44, weg = ring(y0), ich = vorne(weg, Math.cos(1.72) * R, Math.sin(1.72) * R), aus = vorne(weg, -15, 2.6), ein = vorne(weg, 2.4, -14.6);
  const hinein = pfad([[-1.9, 70], [-1.9, 15, 5], ...bogen(0, 0, 10, 112, 170), [-18, 2], [-90, 2]]), s0 = 70 - 14.6 - 2.7;
  const busAn: Akteur = { name: 'Bus', art: 'bus', farbe: 0x3f6d8c, pfad: hinein, s0, v: 4, acc: 1.3, dec: 4, start: (o) => faehrt && o.s > ich - 13.2 };
  return {
    ort: 'kreisel', licht: 'nachmittag', unterwegs: 'rad', pfad: () => weg, fahrt: () => ({ ...RAD, v: 4.6 }), dreh: -0.9, links: 'Zeichen geben', zeichenAb: ein, gefahr: faehrt ? 0 : undefined, rewind: 6,
    // x0: zu früh gezeigt, x1: beim Hinausfahren gezeigt, x2: vor dem Hineinfahren geschaut
    dazu: (o) => { if (o.schau) { if (o.s > ein - 16 && o.s < ein) o.x[2] = 1; else if (o.s > ich - 26 && o.s < ich - 1) o.x[0] = 1; else if (o.s >= ich - 1 && o.s < aus) o.x[1] = 1; } },
    akteure: [busAn, mikaVor('rad', weg, 11, Infinity, 5.4, [ich - 12, 999]), { name: 'Auto wartet', art: 'auto', farbe: 0x8d8f8c, pfad: gerade(70, 1.9, 0, 1.9), s0: 70 - 17.4, v: 0, trifft: false }],
    fragen: [{ s: 6, linien: [zeile('Dritte raus, oder?', ['Ja. Richtung See.', 'Glaub schon.'], ['Gut. Mir nach.', 'Das Schild auch.'])] }],
    erkannt: (o) => o.los[0] >= 0, over: (o) => o.s > aus + 5,
    blick: faehrt ? {
      wer: 0, kabine: 'bus', auge: [5.3, -0.62, 2.1], dauer: 5, tempo: 0.75, folge: [[-5, -0.35, -0.1, 62], [-3, -0.6, -0.1, 60], [-1.6, -0.1, -0.1, 60]],
      zeilen: [[-4.6, 'Ein Rad. Vorbei.'], [-1.9, 'Also los.']], nach: { ziel: 'ich', auge: [5.75, -0.25, 2.1], neig: -0.16, weit: 48 },
      mika: (o) => o.x[0] === 1,
    } : undefined,
    text: faehrt ? {
      regel: 'kreisel', satz: 'Recht gehabt.<br>Trotzdem knapp.', recht: 'Wer im Kreis fährt, darf zuerst. Er hätte warten müssen.', er: 'Seine Augen.', knopf: 'Was er sieht', zitat: '„Hinter dem Holm<br>war nichts.“', zitatMika: '„Du hast doch<br>rausgezeigt.“', blick: 'Den Kopf ein Stück vor.<br>Da warst du.',
      zahl: 'Zeichen gibst du erst, wenn du an der vorletzten Ausfahrt vorbei bist.',
    } : undefined,
    werte: (o, _, v) => {
      const zeichen = o.x[1] ? (o.x[0] ? 'zu früh' : 'ja') : o.x[0] ? 'zu früh' : 'keins', gut = o.x[1] === 1 && !o.x[0], sah = o.x[2] === 1;
      if (!faehrt) return nichts(!sah ? 'Der Bus hat gewartet. In den Kreis geschaut hast du vorher nicht.' : gut ? 'Der Bus hat gewartet. Dein Zeichen kam genau richtig.' : 'Der Bus hat gewartet.');
      const t = platz(o, v, 'Du', ['', KNAPP, ZUFALL], 'Platz zum Bus'); return { note: t.note === 'sauber' && !(gut && sah) ? 'knapp' : t.note, werte: [['Vor dem Kreis geschaut', sah ? 'ja' : 'nein'], ['Zeichen beim Rausfahren', zeichen]], wie: t.note !== 'sauber' ? t.wie : !sah ? 'Gebremst. Aber ohne zu schauen in den Kreis gefahren.' : gut ? 'Geschaut, den Bus gelassen und das Rausfahren angezeigt.' : zeichen === 'keins' ? 'Gebremst. Aber niemand wusste, wo du rauswillst.' : 'Gebremst. Aber zu früh rausgezeigt.' };
    },
  };
};
export const kreisel = kreisFahrt(true), kreiselruhig = kreisFahrt(false);

const SCHNELL: Fahrt = { v: 9.7, acc: 2.2, dec: 4, art: 'roller' };
/** Der Feldweg. Hinter der Hecke kommt jemand mit Hund. */
export const samir: Bauplan = () => {
  const X = E.feld.x, y0 = -40, weg = pfad([[X, y0], [X, E.feld.ecke, 5], [X + 60, E.feld.ecke]]), halt = 7, ich = 30.3 - y0;
  return {
    ort: 'kreisel', licht: 'nachmittag', unterwegs: 'roller', pfad: () => weg, dreh: 1.0, gefahr: 0, rewind: 6, fahrt: (o) => (o.wahl === 0 ? SCHNELL : ROLLER), tempo: (o) => (o.wahl < 0 ? haltAn(o.s, halt, 5.5, 2.4) : o.wahl === 0 ? 9.7 : 5.5),
    akteure: [
      // Kommt um die Hecke herum. Sieht sie dich früh genug, geht sie zur Seite.
      { name: 'Frau mit Hund', art: 'fuss', farbe: 0x3f6a78, kleid: 'hund', trifft: true, pfad: pfad([[X + 12, E.feld.ecke - 0.4], [X + 1.2, E.feld.ecke - 0.4, 1.4], [X + 0.3, 24]]), v: 1.4, treff: { ich, er: 12.6, ab: ich - 21 }, soll: (o, _, i) => (o.wahl === 1 && o.a[i] > 9.4 ? 0 : haltAn(o.a[i], 14.4, 1.4)) },
      { name: 'Samira', art: 'fuss', kleid: 'samir', pfad: gerade(X + 1.15, y0 + halt + 1.2, X + 1.15, y0 + halt + 0.2), v: 0, trifft: false, kopf: () => -0.4 },
      { name: 'Polizistin', art: 'fuss', kleid: 'polizei', pfad: gerade(X - 2.6, 38.2, X - 1.6, 36.2), v: 0, trifft: false },
    ],
    fragen: [{ s: halt - 5, wahl: true, warte: halt, stumm: 1, wer: 1, linien: [zeile('Fahr mal. Der geht 35.', ['Gib her.', 'Lass mal.'], ['Nur bis zur Kurve.', 'Dann nimm deinen.'])] }],
    erkannt: (o) => o.wahl === 1 || o.los[0] >= 0,
    // Mit 20 weicht sie dir aus und du ihr: hier zählt nur der direkte Weg.
    over: (o) => (o.wahl === 1 ? o.s > ich - 5 : (o.steht > 0.6 && o.s > ich - 20) || o.s > ich + 4),
    blick: {
      wer: 2, auge: [0, 0, 1.64], dauer: 4, tempo: 0.7, folge: [[-4, 'ich', 0.0, 40], [-1.6, 'ich', -0.02, 34]], zeilen: [[-3.7, 'Ein Scooter. Leise.'], [-1.8, 'Der ist zu schnell.']], nach: { ziel: 'ich', neig: -0.02, weit: 28 },
    },
    text: {
      regel: 'tuning', satz: 'Nicht deiner.<br>Trotzdem deins.', recht: 'Die Frau durfte da gehen. Du warst zu schnell.', er: 'Die Augen der Polizistin.', zitat: '„Dir gehört er nicht, oder?<br>Gefahren bist trotzdem du.“', zitatMika: '„Dir gehört er nicht, oder?<br>Gefahren bist trotzdem du.“', blick: 'Mit 20 hättest du<br>längst gestanden.',
      zahl: 'Gerechnet mit 0,9 Sekunden Schreck und Bremsen wie im Spiel: knapp 9 Meter bei Tempo 20, gut 20 bei Tempo 35.',
    },
    werte: (o, _, v) => (o.wahl === 1 ? { note: 'sauber', werte: [['Tempo', '20 km/h'], ['Anhalteweg', '9 m']], wie: 'Deinen eigenen genommen. Die Polizistin hat genickt.' } : { note: v.reacted ? 'knapp' : 'glueck', urteil: 'Ging gut. Diesmal.', werte: [['Tempo', '35 km/h'], ['Anhalteweg', '20 statt 9 m']], wie: 'Die Polizistin fragt nach der Plakette. Es gibt keine.' }),
  };
};
