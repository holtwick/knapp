// Ort C: die Ampelkreuzung. Eine Spur je Richtung, rechts ein Schutzstreifen, Haltlinien, vier Ampeln.
import { DECKEN, RAD, type Akteur, type Bauplan, type O, haltAn } from './motor';
import { ZUFALL, gerade, mikaVor, nichts, passant, zahl, zeile } from './hilfe';
import { pfad } from './pfad';

export const C = { halb: 5.1, spur: 1.75, rad: 4.25, quer: 4.6, linie: -8, querLinie: 8.2, querSpur: 2.3 };
/** Die Häuser an den vier Ecken: Wer von der Seite kommt, ist erst kurz vor der Kreuzung zu sehen. */
DECKEN.ampel = [-1, 1].flatMap((s) => [-1, 1].map((e) => ({ x: s * 70.8, y: e * 64, h: 0, len: 108, wid: 120 })));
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

/** Grün für dich, und irgendwo eine Sirene. nah: Der Rettungswagen kommt von rechts über die Kreuzung, sonst fährt er zwei Straßen weiter. */
const sirene = (nah: boolean): Bauplan => () => {
  const ich = C.querSpur - Y0, ab = ich - 37, er = 80 - C.rad;
  const seit = (o: O) => o.x[1];
  return {
    ort: 'ampel', unterwegs: 'rad', pfad: () => weg, fahrt: () => RAD, dreh: 1.0, gefahr: nah ? 0 : undefined, rewind: 6, ampel: () => [2, 0],
    akteure: [...(nah ? [{ name: 'Rettungswagen', art: 'rettung', farbe: 0xf4f1ea, pfad: gerade(80, C.querSpur, -80, C.querSpur), v: 7.6, treff: { ich, er, ab } } as Akteur] : []), mikaVor('rad', weg, 14, Infinity, 6, [ab + 11, ich + 30]), { name: 'Gegenverkehr', art: 'auto', farbe: 0x59606a, pfad: gerade(-C.spur, 90, -C.spur, -120), v: 8, s0: 0 }, ...leute],
    fragen: [{ s: 8 }, { s: 32, linien: [zeile('Hörst du das auch?', ['Was denn?', 'Die Sirene?'], ['Na, die Sirene.', 'Irgendwo da drüben.'])] }],
    // x1: wie lange man sie schon hört, x2: wo du warst, als er über die Kreuzung fuhr
    dazu: (o, _, __, dt) => { if (o.s > ab) o.x[1] += dt; if (nah && !o.x[2] && o.a[0] > er - 4) o.x[2] = o.s; },
    sirene: (o) => (seit(o) <= 0 ? null : nah ? { wer: 0, laut: Math.min(1, seit(o) / 1.5) } : { laut: 0.16 * Math.max(0, Math.sin(Math.min(Math.PI, seit(o) * 0.42))), pan: Math.min(1, -0.8 + seit(o) * 0.25) }),
    hinweis: (o) => (seit(o) <= 0 ? '' : nah ? (seit(o) > 3 ? 'Sirene, ganz nah' : 'Sirene, leise') : seit(o) < 5.5 ? 'Sirene, leise' : ''),
    over: (o) => (nah && o.los[0] >= 0 && o.a[0] > 80 + 9) || o.s > ich + 9,
    blick: nah ? {
      wer: 0, kabine: 'auto', auge: [0.1, -0.37, 1.2], dauer: 5, tempo: 0.8, folge: [[-5, 0, -0.03, 56], [-3.2, 0.3, -0.04, 54], [-1.8, -0.35, -0.05, 56], [-0.5, 'ich', -0.06, 56]],
      zeilen: [[-4.7, 'Rot. Langsam rein.'], [-3, 'Rechts frei.'], [-1.7, 'Links ist einer durch.']], nach: { ziel: 'ich', neig: -0.05, weit: 46, auge: [0.62, -0.42, 1.24] },
    } : undefined,
    text: nah ? {
      regel: 'blaulicht', satz: 'Du hattest Grün.<br>Er hatte es eilig.', recht: 'Mit Blaulicht und Sirene hat er freie Bahn. Dein Grün zählt dann nicht.', er: 'Seine Augen.',
      zitat: '„Auf uns wartet jemand.“', zitatMika: '„Auf uns wartet jemand.“', blick: 'Du hast ihn gehört.<br>Drei Sekunden lang.',
      zahl: 'Zwischen Häusern hört man eine Sirene früh, aber nicht, woher sie kommt.',
    } : undefined,
    werte: (o, _, v) => (!nah ? nichts('Die Sirene war zwei Straßen weiter.') : {
      note: !v.reacted ? 'glueck' : o.x[2] > 0 && o.x[2] <= linie + 0.6 ? 'sauber' : 'knapp', werte: [['Deine Ampel', 'Grün'], ['Wer durfte zuerst?', 'Blaulicht']],
      wie: !v.reacted ? ZUFALL : o.x[2] > 0 && o.x[2] <= linie + 0.6 ? 'Vor der Linie gewartet, bis er durch war.' : 'Gebremst, aber schon mitten auf der Kreuzung.',
    }),
  };
};
export const blaulicht = sirene(true), sirenefern = sirene(false);

/** Rot, daneben der grüne Pfeil für Räder. Diesmal bist du die Gefahr. */
const pfeilFahrt = (kommt: boolean): Bauplan => () => {
  const y = -6.2, ecke = pfad([[C.rad, Y0], [C.rad, -3.9, 3.2], [70, -3.9]]), ich = y - Y0, da = 4.3 + 6.8, van = { x: C.spur, y: C.linie - 0.6 - 2.8 };
  const frau: Akteur = { name: 'Fußgängerin', art: 'fuss', farbe: 0x7d4a3a, kleid: 'tasche', pfad: kommt ? gerade(-6.8, y, 9.5, y) : pfad([[-6.8, y], [-7.6, y - 1.5, 1], [-7.6, -44]]), s0: 0.5, v: 1.35, acc: 3, start: (o) => o.s > 21.5, trifft: kommt, kopf: () => -0.5 };
  return {
    ort: 'ampel', unterwegs: 'rad', pfad: () => ecke, fahrt: () => RAD, tempo: (o) => (o.s > linie - 11 ? 3.4 : 5), dreh: -0.95, gefahr: kommt ? 0 : undefined, rewind: 5, ampel: () => ROT,
    schilder: [{ x: 5.96, y: C.linie + 0.34, h: 0, nr: '721', hoch: 2.95, frei: true }], decken: [{ ...van, h: 0, len: 5.6, wid: 2 }],
    akteure: [frau, mikaVor('rad', ecke, 11, Infinity, 6, [31, ich + 30]), { name: 'Lieferwagen', art: 'van', farbe: 0xc9a23a, pfad: gerade(C.spur, -80, C.spur, 200), s0: 80 + van.y, v: 0, start: () => false }, { name: 'Auto quer', art: 'auto', farbe: 0x3b4a44, pfad: gerade(80, C.querSpur, -80, C.querSpur), s0: -10, v: 8 }, ...leute.slice(1)],
    fragen: [{ s: 9 }, { s: 30, linien: [zeile('Da ist ein grüner Pfeil.', ['Seh ich.', 'Wo?'], ['Dann rechts rum.', 'Rechts neben dem Rot.'])] }],
    dazu: (o) => { if (o.steht > 0.25 && o.s > linie - 3.5 && o.s < linie + 0.2) o.x[0] = 1; },
    erkannt: (o) => kommt && o.s > linie - 13, over: (o) => (kommt && o.a[0] > da + 1.9 && o.s < ich - 0.5) || o.s > ich + 8,
    blick: kommt ? {
      wer: 0, auge: [0.1, 0, 1.58], dauer: 4.8, tempo: 0.8, folge: [[-4.8, 0, -0.04, 58], [-3, 1, -0.05, 54], [-1.3, 0.1, -0.05, 58], [-0.6, 'ich', -0.05, 58]],
      zeilen: [[-4.5, 'Grün. Los.'], [-2.8, 'Einer rollt einfach durch.'], [-0.7, 'Und noch einer.']], nach: { ziel: 'ich', neig: -0.06, weit: 52 },
    } : undefined,
    text: kommt ? {
      regel: 'gruenpfeil', satz: 'Diesmal<br>warst du das Auto.', recht: 'Sie hatte Grün. Du hättest erst anhalten müssen.', zitat: '„Ich hatte Grün.“', zitatMika: '„Ich hatte Grün.“', blick: 'Der Pfeil erlaubt es dir.<br>Aber erst nach ihr.',
      zahl: 'Der Platz ist der kleinste Abstand zwischen dir und ihr. Der Lieferwagen verdeckt sie, bis sie an ihm vorbei ist.',
    } : undefined,
    werte: (o, _, v) => {
      if (!kommt) return nichts(o.x[0] ? 'Erst gestanden, dann rechts herum. Es kam niemand.' : 'Es kam niemand. Stehen bleiben musst du hier trotzdem.');
      const note = !v.reacted ? 'glueck' : o.x[0] && o.nah >= 0.5 ? 'sauber' : 'knapp';
      return { note, werte: [['Wer durfte zuerst?', 'Sie'], ['Platz zu ihr', o.nah > 9 ? 'viel' : `${zahl(o.nah)} m`]], wie: note === 'sauber' ? 'An der Linie gestanden und sie vorbeigelassen.' : note === 'knapp' ? 'Gebremst, aber nicht an der Linie gestanden.' : ZUFALL };
    },
  };
};
export const pfeil = pfeilFahrt(true), pfeilfrei = pfeilFahrt(false);
