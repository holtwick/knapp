// Kreuzungen, an denen das Schild entscheidet. Dieselbe Straße wie sonst im Viertel, nur stehen diesmal Schilder da.
import { RAD, type Akteur, type Bauplan, type Linie, type O, type Schild } from './motor';
import { KNAPP, ZUFALL, gerade, mikaVor, nichts, platz, zeile } from './hilfe';
import { K, V, leute, vonLinks, vonRechts, wartet } from './viertel';

const X = 4.3, Q = 3.75;
/** Schilder an der Kreuzung k. meins: für dich und den Gegenverkehr, quer: für die Seitenstraße. */
const tafeln = (k: number, meins: Schild['nr'], quer: Schild['nr']): Schild[] => [
  { x: X, y: k - 4.25, h: 0, nr: meins }, { x: -X, y: k + 4.25, h: Math.PI, nr: meins },
  { x: 5.0, y: k + Q, h: -Math.PI / 2, nr: quer }, { x: -5.0, y: k - Q, h: Math.PI / 2, nr: quer },
];
const HALT = 3.9;
const striche = (k: number, art: Linie['art']): Linie[] => [{ x: V.halb / 2, y: k - HALT, h: 0, breit: V.halb - 0.3, art }, { x: -V.halb / 2, y: k + HALT, h: 0, breit: V.halb - 0.3, art }];
/** Kommt quer und hat Vorfahrt, weil es auf dem Schild steht. */
const quer = (k: number, y0: number, links: boolean, v = 7.6): Akteur => ({
  name: links ? 'Auto von links' : 'Auto von rechts', art: 'kombi', farbe: links ? 0x35506b : 0x8c3a30, pfad: links ? vonLinks(k) : vonRechts(k), v,
  treff: { ich: k + (links ? -1.3 : 1.3) - y0, er: links ? 80 + V.spur : 80 - V.spur, ab: k - 9.5 - y0 },
});
const durch = (o: O, i: number, links: boolean) => o.los[i] >= 0 && o.a[i] > 80 + (links ? V.spur + 4.6 : 3.5);

/** Erst hast du Vorfahrt, an der nächsten Kreuzung nicht mehr. Oder erst gibt es gar kein Schild. */
export const schild: Bauplan = (spot) => {
  const k = K(spot), y0 = k - 84, weg = gerade(V.spur, y0, V.spur, k + 60), links = spot !== 2, ohne = spot === 1, ich = k + (links ? -1.3 : 1.3) - y0;
  return {
    ort: 'viertel', unterwegs: 'rad', pfad: () => weg, fahrt: () => RAD, dreh: links ? -1.05 : 1.05, gefahr: 0,
    schilder: [...tafeln(k, '205', '301'), ...(ohne ? [] : tafeln(k - 48, '301', '205'))], linien: striche(k, 'warte'),
    akteure: [quer(k, y0, links), mikaVor('rad', weg, 10.5), wartet(k - 48, y0, 0x6b7680, !ohne), ...leute(k)],
    fragen: [{ s: 12 }, { s: 50, linien: [zeile('Wetten, ich bin zuerst da?', ['Um was?', 'Nie im Leben.'], ['Um dein Pausenbrot.', 'Ich bin doch schon vorn.'])] }],
    over: (o) => durch(o, 0, links) || o.s > ich + 6,
    blick: {
      wer: 0, kabine: 'auto', auge: [0.1, -0.37, 1.2], dauer: 4.6, tempo: 0.75, folge: [[-4.6, 0, -0.06], [-2.4, links ? 0.35 : -0.35, -0.05], [-0.7, 'ich', -0.06, 56]],
      zeilen: [[-4.3, 'Vorfahrt. Weiter.'], [-1.9, 'Ein Rad ist schon drüben.']], nach: { ziel: 'ich', neig: -0.03, weit: 46, ...(links ? {} : { auge: [0.62, -0.42, 1.24] as [number, number, number] }) },
    },
    text: {
      regel: 'vorfahrtschild', satz: 'Knapp.<br>Und deins.', recht: 'Das Auto hatte Vorfahrt. Auf deinem Schild stand: warten.', er: 'Seine Augen.',
      zitat: '„Ich hab Vorfahrt.<br>Steht doch da.“', zitatMika: '„Ich hab Vorfahrt.<br>Steht doch da.“', blick: 'Auch von hinten zu erkennen:<br>Das Dreieck heißt warten.',
      zahl: 'Der Platz ist der kleinste Abstand zwischen dir und dem fahrenden Auto.',
    },
    werte: (o, _, v) => platz(o, v, 'Das Auto', ['Schild gelesen, langsamer geworden, gewartet.', KNAPP, ZUFALL]),
  };
};
/** Ruhig: An beiden Kreuzungen hast du Vorfahrt, und alle anderen warten. */
export const schildfrei: Bauplan = (spot) => {
  const k = K(spot), y0 = k - 84, weg = gerade(V.spur, y0, V.spur, k + 60);
  return {
    ort: 'viertel', unterwegs: 'rad', pfad: () => weg, fahrt: () => RAD, dreh: 1.05, schilder: [...tafeln(k, '301', '205'), ...tafeln(k - 48, '301', '205')],
    akteure: [wartet(k, y0, 0x8c3a30, spot !== 1), mikaVor('rad', weg, 10.5), wartet(k - 48, y0, 0x6b7680, true), ...leute(k)], fragen: [{ s: 12 }, { s: 50 }],
    over: (o) => o.s > k + 7 - y0, werte: () => nichts('Zweimal Vorfahrt. Zwei Autos haben gewartet.'),
  };
};

/** Stoppschild. Es sieht frei aus, aber die Hecke steht im Weg. Wer rollt, sieht das Auto zu spät. */
const stoppFahrt = (kommt: boolean): Bauplan => (spot) => {
  const k = K(spot), y0 = k - 84, weg = gerade(V.spur, y0, V.spur, k + 60), ich = k - 1.3 - y0, linie = k - HALT - 0.9 - y0;
  // Eines fährt lange vor dir durch. Danach sieht die Kreuzung leer aus.
  const vorher: Akteur = { name: 'Auto voraus', art: 'auto', farbe: 0xb9bcbc, pfad: vonRechts(k), s0: 25, v: 8.3, acc: 9, start: (o) => o.s > 36 };
  return {
    ort: 'viertel', unterwegs: 'rad', pfad: () => weg, fahrt: () => RAD, dreh: -1.15, gefahr: kommt ? 0 : undefined,
    schilder: tafeln(k, '206', '301'), linien: striche(k, 'halt'),
    akteure: [...(kommt ? [{ ...quer(k, y0, true, 8.3), farbe: 0x4f6a5e }] : []), mikaVor('rad', weg, 10.5), wartet(k - 48, y0), vorher, ...leute(k)],
    fragen: [{ s: 12 }, { s: 52, linien: [zeile('Siehst du was?', ['Nein.', 'Eine Hecke.'], ['Ich auch nicht.', 'Sehr witzig.'])] }],
    dazu: (o) => { if (o.steht > 0.25 && o.s > linie - 2.4 && o.s < linie + 0.8) o.x[0] = 1; },
    over: (o) => (kommt && durch(o, 0, true)) || o.s > ich + 8,
    blick: kommt ? {
      wer: 0, kabine: 'auto', auge: [0.1, -0.37, 1.2], dauer: 4.8, tempo: 0.75, folge: [[-4.8, 0, -0.06], [-2.8, 0.3, -0.05, 50], [-1.2, 0, -0.06], [-0.5, 'ich', -0.06, 56]],
      zeilen: [[-4.5, 'Vorfahrt.'], [-2.7, 'Da steht ein Stoppschild.'], [-1.1, 'Die halten schon.']], nach: { ziel: 'ich', neig: -0.04, weit: 48 },
    } : undefined,
    text: kommt ? {
      regel: 'stoppschild', satz: 'Knapp.<br>Und deins.', recht: 'Das Auto hatte Vorfahrt. Du hättest anhalten müssen.', er: 'Seine Augen.',
      zitat: '„Da steht ein Stoppschild.<br>Ich dachte, du hältst.“', zitatMika: '„Da steht ein Stoppschild.<br>Ich dachte, du hältst.“', blick: 'Die Hecke verdeckt<br>euch beide.',
      zahl: 'An der Haltlinie siehst du an der Hecke vorbei. Drei Meter davor siehst du nur Blätter.',
    } : undefined,
    werte: (o, _, v) => {
      if (!kommt) return nichts(o.x[0] ? 'Angehalten und geschaut. Es kam niemand.' : 'Es kam niemand. Stehen bleiben musst du hier trotzdem.');
      const t = platz(o, v, 'Das Auto', ['An der Linie gestanden und das Auto vorbeigelassen.', KNAPP, ZUFALL]);
      return t.note === 'sauber' && !o.x[0] ? { ...t, note: 'knapp', wie: 'Gebremst, aber nicht an der Linie gestanden.' } : t;
    },
  };
};
export const stopp = stoppFahrt(true), stoppfrei = stoppFahrt(false);
