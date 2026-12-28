// Ort C: die Ampelkreuzung. Eine Spur je Richtung, rechts ein Schutzstreifen, Haltlinien, vier Ampeln.
import { DECKEN, RAD, type Akteur, type Bauplan, type O, haltAn } from './motor';
import { ZUFALL, gerade, mikaVor, nichts, passant, zahl, zeile } from './hilfe';
import { pfad } from './pfad';

export const C = { halb: 5.1, spur: 1.75, rad: 4.25, quer: 4.6, linie: -8, querLinie: 8.2, querSpur: 2.3 };
DECKEN.ampel = [];
const Y0 = -62, weg = gerade(C.rad, Y0, C.rad, 90), linie = C.linie - Y0;
const leute: Akteur[] = [passant('Frau', 7.2, -52, 7.2, -14, 1.2, 0x7a5a48, true), passant('Mann', -7, -14, -7, -50, 1.1, 0x4a5a64), passant('Person', 8.2, 14, 8.2, 40, 1.2, 0x5a4a5a)];
const ROT: [number, number] = [0, 2];
/** Farbe, wenn vor t Sekunden der Wechsel von Rot auf Grün begann. */
const gruenAb = (t: number): [number, number] => (t < 0 ? ROT : t < 1.2 ? [0, 3] : t < 2 ? [0, 0] : t < 3 ? [1, 0] : [2, 0]);

/** Neben dem Lkw. ab: Er biegt rechts ab, sonst fährt er geradeaus. */
const lkwFahrt = (ab: boolean): Bauplan => () => {
  const front = C.linie - 0.6, los = linie - 26.6;
  const lkw: Akteur = {
    name: 'Lkw', art: 'lkw', farbe: 0x5a7a86, pfad: ab ? pfad([[C.spur, -80], [C.spur, -2.0, 6.2], [70, -2.0]]) : gerade(C.spur, -80, C.spur, 200), s0: 80 + front - 1.4, v: ab ? 3.1 : 6, acc: 0.95, dec: 5,
    start: (o) => o.x[0] > 0 && o.x[1] > 2.75, blinkt: (o) => (ab && o.x[1] > 2.4 ? 1 : 0),
  };
  return {
    ort: 'ampel', unterwegs: 'rad', pfad: () => weg, fahrt: () => RAD, dreh: -1.0, gefahr: ab ? 0 : undefined, rewind: 6,
    // x0: der Wechsel hat begonnen, x1: seit wann. Bei Rot hältst du an der Linie.
    dazu: (o, _, __, dt) => { if (o.s > los) o.x[0] = 1; if (o.x[0]) o.x[1] += dt; },
    tempo: (o) => (o.x[1] < 3 && o.s < linie ? haltAn(o.s, linie - 0.9, 5, 3) : 5), ampel: (o) => gruenAb(o.x[0] ? o.x[1] : -1),
    akteure: [lkw, mikaVor('rad', weg, 11, Infinity, 6, [linie - 14, linie + 16]), { name: 'Auto dahinter', art: 'auto', farbe: 0x7c3a30, pfad: gerade(C.spur, -80, C.spur, 200), s0: 80 + front - 9.4 - 2.2 - 1.6, v: 6, acc: 1.5, start: (o) => o.x[1] > 5.4, soll: (o, _, i) => (ab ? haltAn(o.a[i], o.a[0] > 88 ? 400 : 80 - 11, 6) : Math.min(6, o.av[0])) }, ...leute],
    fragen: [{ s: 9 }, { s: 27, linien: [zeile('Kommst du mit vor?', ['Gleich.', 'Klar.'], ['Okay. Es wird grün.', 'Es wird grün.'])] }],
    erkannt: (o) => o.x[1] > 2.2, over: (o) => (ab ? (o.los[0] >= 0 && o.a[0] > 90) || o.s > linie + 14 : o.s > linie + 14),
    blick: ab ? {
      wer: 0, kabine: 'lkw', auge: [3.6, -0.62, 2.55], dauer: 5.4, tempo: 0.8, folge: [[-5.4, 0, -0.14, 62], [-4.2, 1.1, -0.02, 44], [-2.6, 1.15, 0, 40], [-1.2, 0.5, -0.12, 60]],
      zeilen: [[-5.1, 'Grün. Rechts rum.'], [-3.9, 'Spiegel. Leer.'], [-1.5, 'Der Gehweg ist frei.']], nach: { ziel: 'ich', neig: -0.62, weit: 46, glas: 'tuer' },
    } : undefined,
    text: ab ? {
      regel: 'lkw', satz: 'Recht gehabt.<br>Trotzdem knapp.', recht: 'Du durftest zuerst. Er hätte warten müssen.', er: 'Seine Augen.', knopf: 'Was er sieht', zitat: '„Als ich geschaut hab,<br>war da niemand.“', zitatMika: '„Als ich geschaut hab,<br>war da niemand.“', blick: 'Zwei Meter neben der Tür.<br>Eineinhalb Meter tiefer.',
      zahl: 'Das Heck läuft beim Abbiegen weiter innen als die Kabine. Im Spiel ist diese Kurve gerechnet.',
    } : undefined,
    werte: (o, _, v) => (!ab ? nichts('Der Lkw ist geradeaus gefahren.') : { note: v.reacted ? (o.nah >= 1 ? 'sauber' : 'knapp') : 'glueck', werte: [['Wer durfte zuerst?', 'Du'], ['Platz zum Lkw', o.nah > 9 ? 'viel' : `${zahl(o.nah)} m`]], wie: !v.reacted ? ZUFALL : o.nah >= 1 ? 'Dahinter geblieben und ihn abbiegen lassen.' : 'Gebremst, aber schon direkt neben ihm.' }),
  };
};
export const lkw = lkwFahrt(true), lkwgerade = lkwFahrt(false);

const KLEIDER = ['mika', 'gruen', 'blau', 'grau'];
/** Fünf Räder hintereinander, du bist das letzte. rot: Die Ampel springt, wenn die anderen gerade durchfahren. */
const gruppeFahrt = (rot: boolean): Bauplan => () => {
  const gelb = linie - 17.6;
  const rad = (i: number): Akteur => { const m = mikaVor('rad', weg, 18 - i * 4.4, linie + 32 - i * 4.4); return { ...m, name: i ? `Rad ${i}` : 'Mika', kleid: KLEIDER[i], soll: (o, st, k) => (o.x[0] && rot ? haltAn(o.a[k], linie + 32 - i * 4.4, 5.1) : m.soll!(o, st, k)) }; };
  const farbe = (o: O): [number, number] => { const t = o.x[0] && rot ? o.x[1] : -1; return t < 0 ? [2, 0] : t < 3 ? [3, 0] : t < 3.5 ? [0, 0] : t < 4.1 ? [0, 1] : [0, 2]; };
  return {
    ort: 'ampel', licht: 'nachmittag', unterwegs: 'rad', pfad: () => weg, fahrt: () => RAD, dreh: 1.0, gefahr: rot ? 0 : undefined, rewind: 6.5, ampel: farbe,
    dazu: (o, _, __, dt) => { if (o.s > gelb) o.x[0] = 1; if (o.x[0]) o.x[1] += dt; },
    akteure: [{ name: 'Auto', art: 'kombi', farbe: 0x7d2d28, pfad: gerade(80, C.querSpur, -80, C.querSpur), s0: 80 - C.querLinie - 2.5, v: 7, acc: 3.4, start: (o) => rot && o.x[1] > 4.2 }, rad(0), rad(1), rad(2), rad(3), ...leute],
    fragen: [{ s: 8, wer: 1, linien: [zeile('Wie weit ist es noch?', ['Fünf Kilometer.', 'Bis zum See.'], ['Das sagst du seit zehn Minuten.', 'Danke. Sehr genau.'])] }, { s: 26, wer: 1, linien: [zeile('Bist du noch dran?', ['Klar.', 'Gerade so.'], ['Dranbleiben.', 'Dranbleiben.'])] }],
    erkannt: (o) => o.x[0] > 0, over: (o) => (rot ? (o.los[0] >= 0 && o.a[0] > 80 + 7) || o.s > linie + 14 : o.s > linie + 14),
    blick: rot ? {
      wer: 0, kabine: 'auto', auge: [0.1, -0.37, 1.2], dauer: 5.6, tempo: 0.85, folge: [[-5.6, -0.25, -0.05, 58], [-3.4, 0.12, -0.05, 58], [-1.9, 0.1, 0.02, 54], [-0.6, 0, -0.06, 58]],
      zeilen: [[-5.3, 'Eins. Zwei. Drei.'], [-3.4, 'Vier.'], [-1.5, 'Grün.']], nach: { ziel: 'ich', neig: -0.05, weit: 44 },
    } : undefined,
    text: rot ? {
      regel: 'gruppe', satz: 'Vier waren durch.<br>Du nicht.', recht: 'Sie hatte Grün. Du hattest Rot.', zitat: '„Vier. Das waren alle.“', zitatMika: '„Vier. Das waren alle.“', blick: 'Und dann kamst du.', zahl: 'Gelb dauert hier drei Sekunden. Als du an der Linie warst, war es schon rot.',
    } : undefined,
    werte: (o, _, v) => (!rot ? nichts('Die Ampel blieb grün. Alle fünf sind durch.') : o.s <= linie + 0.4 ? { note: 'sauber', werte: [['Deine Ampel', 'Rot'], ['Die anderen', 'warten drüben']], wie: 'Angehalten. Niemand hat geschimpft.' } : { note: v.reacted ? 'knapp' : 'glueck', werte: [['Deine Ampel', 'Rot'], ['Wer durfte zuerst?', 'Das Auto']], wie: 'Über die Linie gerollt, als es schon rot war.' }),
  };
};
export const gruppe = gruppeFahrt(true), gruen = gruppeFahrt(false);

/** Jonas. Nichts zu tun, nichts zu gewinnen. Kurz vor dem Aufprall wird das Bild schwarz. */
export const jonas: Bauplan = () => ({
  ort: 'ampel', licht: 'mittag', unterwegs: 'rad', v0: 5, pfad: () => weg, fahrt: () => RAD, dreh: 0, gefahr: 0, handy: (o) => o.s > 14,
  ampel: () => [0, 2], fragen: [],
  akteure: [{ name: 'Auto', art: 'kombi', farbe: 0x5d6f7a, pfad: gerade(80, C.querSpur, -80, C.querSpur), v: 8.5, dec: 5, treff: { ich: C.querSpur - Y0, er: 80 - C.rad - 0.6, ab: linie - 6, vor: 0.1 }, soll: (o) => (o.s > linie + 4 ? 0 : 8.5) }, ...leute],
  erkannt: () => false, over: (o) => o.nah < 3.2 || o.s > linie + 14,
  blick: { wer: 0, kabine: 'auto', auge: [0.1, -0.37, 1.2], dauer: 4.4, tempo: 0.7, folge: [[-4.4, 0, 0.02, 56], [-2.8, 'ich', -0.03, 52]], zeilen: [[-4.1, 'Grün.'], [-2, 'Der schaut nicht hoch.']], nach: { ziel: 'ich', neig: -0.04, weit: 46 }, nachher: 0.9 },
  text: { regel: 'handy', satz: '', recht: '', zitat: '„Ich hab gehupt.“', zitatMika: '„Ich hab gehupt.“', blick: '', zahl: '' },
  werte: () => nichts(''),
});
