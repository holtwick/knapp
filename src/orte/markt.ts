// Ort D: der Markt. Zebrastreifen, Bushaltestelle und zwei Gleise. Hier endet auch die Szene nach dem Unfall.
import type { Rect } from '../sim/geom';
import { DECKEN, GEHEN, RAD, SCHIEBEN, type Akteur, type Bauplan, type Fahrt, type O, dauer, haltAn } from './motor';
import { ZUFALL, gerade, mikaVor, nichts, passant, zeile } from './hilfe';
import { pfad } from './pfad';

/** Fahrbahn ±halb, rechts Hecke, Radweg und Gehweg, links Gehweg, Gleisbett und der Platz. */
export const M = { halb: 3.25, spur: 1.65, hecke: { x: 3.98, dick: 0.7, von: -60, bis: -3.1, hoch: 1.75 }, rad: 5.4, geh: [6.4, 9.6], links: [-3.25, -7], gleis: [-9.2, -12.6], bett: [-7.4, -14.4], zebra: 4, bus: 38, bahn: 56 };
export const HECKE: Rect = { x: M.hecke.x, y: (M.hecke.von + M.hecke.bis) / 2, h: 0, len: M.hecke.bis - M.hecke.von, wid: M.hecke.dick };
DECKEN.markt = [HECKE];
const nord = gerade(M.spur, -200, M.spur, 260), sued = gerade(-M.spur, 260, -M.spur, -200);
const platzLeute: Akteur[] = [passant('Frau', 8.6, -52, 8.6, -30, 1.2, 0x7a5a48, true), passant('Mann', 7.4, -4, 7.4, -27, 1.1, 0x4a5a64), passant('Person', -5.8, -40, -5.8, -12, 1.25, 0x5a4a5a)];

/** Mit dem Rad an den Zebrastreifen. drueber: Der Weg führt hinüber zur Schule. Sonst quert jemand vor dir, und die Fahrerin hält. */
const zebraFahrt = (drueber: boolean): Bauplan => () => {
  const y0 = -66, weg = drueber ? pfad([[M.rad, y0], [M.rad, 0, 1.6], [-30, 0]]) : gerade(M.rad, y0, M.rad, 60), eck = -y0 - 1.6 + 2.5, ich = eck + (M.rad - 1.6 - M.spur), kante = eck + (M.rad - 1.6 - M.halb);
  const auto: Akteur = {
    name: 'Auto', art: 'kombi', farbe: 0x3d5a73, pfad: nord, v: 8.3, dec: 6, treff: { ich, er: 200, ab: ich - 8.4 },
    // Wer schiebt, ist lange genug zu sehen. Dann hält sie.
    soll: (o, _, i) => (o.ab && o.s < kante + 7.5 && o.a[i] < 198 ? haltAn(o.a[i], 195, 8.3, 3.4) : 8.3),
  };
  const quert: Akteur = { name: 'Mann am Zebrastreifen', art: 'fuss', farbe: 0x6b5a3c, pfad: gerade(4.3, 0.7, -5.5, 0.7), v: 1.5, trifft: false, start: (o) => o.av[1] < 4, soll: (o, _, i) => haltAn(o.a[i], 9.6, 1.5) };
  const haelt: Akteur = { name: 'Auto', art: 'kombi', farbe: 0x3d5a73, pfad: nord, v: 8.3, acc: 1.8, treff: { ich: 62, er: 196, ab: 44 }, soll: (o, _, i) => (o.a[0] < 5.4 ? haltAn(o.a[i], 194.6, 8.3, 2.8) : 8.3) };
  return {
    ort: 'markt', licht: 'mittag', unterwegs: 'rad', pfad: () => weg, fahrt: (o) => (o.ab ? SCHIEBEN : RAD), dreh: -1.0, gefahr: drueber ? 0 : undefined, absteigen: drueber ? [kante - 7, kante + 0.1] : undefined,
    akteure: drueber ? [auto, mikaVor('rad', weg, 11, eck + 13), ...platzLeute] : [quert, haelt, mikaVor('rad', weg, 11), ...platzLeute],
    fragen: [{ s: 10 }, { s: 38 }], over: (o) => (drueber ? o.s > kante + 7.6 : o.s > 74),
    blick: drueber ? {
      wer: 0, kabine: 'auto', auge: [0.1, -0.37, 1.2], dauer: 4.8, tempo: 0.75, folge: [[-4.8, 0, -0.08], [-3, 0.05, -0.08], [-1.4, 0, -0.09]],
      zeilen: [[-4.4, 'Zebrastreifen.'], [-1.9, 'Keiner da. Weiter.']], nach: { ziel: 'ich', neig: -0.04, weit: 38, glas: 'hecke' }, nachher: 0.9,
    } : undefined,
    text: drueber ? {
      regel: 'zebra', satz: 'Knapp.<br>Und deins.', recht: 'Vorrang hast du dort nur zu Fuß.', zitat: '„Da stand niemand.“', zitatMika: '„Da stand niemand.“', blick: 'Du standest auch nicht.<br>Du bist gefahren.',
      zahl: 'Zwischen Hecke und Fahrbahn liegen auf dem Rad 0,6 Sekunden. Geschoben sind es gut zwei.',
    } : undefined,
    werte: (o, _, v) => (!drueber ? nichts('Einer ging rüber. Sie hat gehalten.') : o.ab ? { note: 'sauber', werte: [['Rüber', 'geschoben'], ['Wer durfte zuerst?', 'Du']], wie: 'Abgestiegen. Sie hat dich gesehen und gehalten.' } : { note: v.reacted ? 'knapp' : 'glueck', werte: [['Rüber', 'gefahren'], ['Wer durfte zuerst?', 'Das Auto']], wie: v.reacted ? 'Gebremst. Aber über den Zebrastreifen gefahren.' : ZUFALL }),
  };
};
export const zebra = zebraFahrt(true), markt = zebraFahrt(false);

const RENNEN: Fahrt = { v: 4.5, acc: 3, dec: 6, art: 'rennen' };
/** Der Bus steht drüben. Du rennst von selbst los. */
const busFahrt = (auto: boolean): Bauplan => (spot) => {
  const y0 = 0, q = 23, weg = pfad([[7.6, y0], [7.6, q, 1.2], [-20, q]]), renn = 7, eck = q - 1.2 + 1.885, kante = eck + (7.6 - 1.2 - M.halb - 0.35), ich = eck + (7.6 - 1.2 - M.spur), drueben = eck + 7.6 - 1.2 + M.halb + 0.9;
  const zeit = (o: O) => (o.s < renn ? (renn - o.s) / 1.45 + dauer(ich - renn, 1.45, RENNEN) : dauer(ich - o.s, o.v, RENNEN));
  const bus: Akteur = { name: 'Bus', art: 'bus', farbe: 0xb23a2e, pfad: sued, s0: 260 - q - 2.4 - 2.7, v: 7, acc: 1.1, start: (o, st) => spot !== 1 && o.steht > 2.2 && o.s > kante - 1.5 && st.t > 9, trifft: false };
  const mika: Akteur = { name: 'Mika', art: 'fuss', kleid: 'mika', pfad: gerade(-4.1, q + 0.6, -4.1, q + 4), v: 1.4, trifft: false, start: (o) => o.los[0] >= 0 && o.a[0] > 235, soll: () => 0, kopf: () => 1.45 };
  const kommt: Akteur = { name: 'Auto', art: 'kombi', farbe: 0x7d6a4c, pfad: nord, v: 8.3, treff: { ich, er: 200 + q, ab: kante - 2.2, zeit }, offen: true };
  return {
    ort: 'markt', licht: 'mittag', unterwegs: 'fuss', pfad: () => weg, dreh: -1.5, gefahr: auto ? 2 : undefined, fahrt: (o) => (o.s < renn ? GEHEN : RENNEN),
    akteure: [bus, mika, ...(auto ? [kommt] : []), platzLeute[2]],
    fragen: [{ s: 0.8, wer: 1, linien: [zeile('Der Bus steht schon da.', ['Ich komme.', 'Sag ihm was.'], ['Beeil dich.', 'Hab ich.'])] }, { s: 9, wer: 1, linien: [zeile('Er fährt gleich.', ['Halt die Tür auf.', 'Bin gleich da.'], ['Mach ich.', 'Schneller.'])] }],
    erkannt: (o) => o.s > kante - 9, over: (o) => o.s > drueben,
    blick: auto ? {
      wer: 2, kabine: 'auto', auge: [0.1, -0.37, 1.2], dauer: 4.4, tempo: 0.7, folge: [[-4.4, -0.05, -0.07], [-2.9, -0.16, -0.05, 48], [-1.6, 'ich', -0.05, 50], [-0.5, 0, -0.08]],
      zeilen: [[-4.1, 'Bus steht. Langsam.'], [-1.7, 'Da steht jemand. Schaut zum Bus.']], nach: { ziel: 'ich', auge: [0.5, -0.25, 1.22], neig: -0.06, weit: 50 }, nachher: 0.7,
    } : undefined,
    text: auto ? {
      regel: 'bus', satz: 'Gesehen.<br>Trotzdem zu spät.', recht: 'Sie durfte fahren. Diesmal hättest du warten müssen.', zitat: '„Ich hab dich gesehen.<br>Auf dem Gehweg.“', zitatMika: '„Ich hab dich gesehen.<br>Auf dem Gehweg.“', blick: 'Eine Sekunde später<br>warst du vor mir.',
      zahl: 'Sie fährt 30 und braucht 12,5 Meter bis zum Stehen. Vom Bordstein vor ihr Auto rennst du in unter einer Sekunde.',
    } : undefined,
    werte: (o, _, v) => {
      if (!auto) return nichts(v.glanced ? 'Geschaut, frei, rüber. Der Bus hat gewartet.' : 'Kein Auto kam. Wissen konntest du das nicht.');
      const weg = o.los[0] >= 0; return { note: v.reacted ? (v.glanced ? 'sauber' : 'knapp') : 'glueck', werte: [['Wer durfte zuerst?', 'Das Auto'], ['Straße gesehen?', v.glanced ? 'Ja' : 'Nein']], wie: !v.reacted ? ZUFALL : !v.glanced ? 'Gewartet, aber ohne zu schauen.' : weg ? 'Der nächste kommt in neun Minuten.' : 'Der Bus stand immer noch da.' };
    },
  };
};
export const bus = busFahrt(true), busruhig = busFahrt(false);

/** Über die Gleise, mit Musik im Ohr. Hinter der abfahrenden Bahn kommt aus der anderen Richtung die nächste. */
const bahnFahrt = (zweite: boolean): Bauplan => () => {
  const y0 = 37, q = M.bahn, weg = pfad([[-5.7, y0], [-5.7, q, 0.8], [-40, q]]), eck = q - y0 - 0.8 + 1.257, kante = eck + (M.gleis[0] * -1 - 5.7 - 0.8 - 1.9), ich = eck + (-M.gleis[1] - 5.7 - 0.8);
  const erste: Akteur = { name: 'Erste Bahn', art: 'bahn', farbe: 0xc9a227, pfad: gerade(M.gleis[0], 0, M.gleis[0], 400), s0: q - 1 + 14, v: 9, acc: 1.25, start: (o) => o.s > eck - 5.4 };
  const andere: Akteur = { name: 'Zweite Bahn', art: 'bahn', farbe: 0xc9a227, pfad: gerade(M.gleis[1], 260, M.gleis[1], -200), s0: 260 - q - 14 - 52, v: 8.3, schnell: true, start: (o) => o.s > ich - 8.75 };
  return {
    ort: 'markt', licht: 'mittag', unterwegs: 'fuss', pfad: () => weg, fahrt: () => GEHEN, dreh: 1.35, gefahr: zweite ? 1 : undefined, musik: true, rewind: 7,
    hinweis: (o) => (zweite && o.los[1] >= 0 && o.a[1] < 260 - q - 10 ? 'Eine Klingel. Von rechts.' : ''), klingel: (o, st) => zweite && o.los[1] >= 0 && st.t - o.los[1] > 2.6 && st.t - o.los[1] < 4.4,
    akteure: [erste, ...(zweite ? [andere] : []), { name: 'Mika', art: 'fuss', kleid: 'mika', pfad: gerade(-17.5, q + 1.4, -17.5, q + 4), v: 1, trifft: false, soll: () => 0, kopf: () => 1.4 }, passant('Mann', -15.6, 78, -15.6, 66, 1, 0x4a5a64), passant('Frau', -6.6, 74, -6.6, 62, 1.15, 0x7a5a48, true)],
    fragen: [{ s: 1.2, wer: zweite ? 2 : 1, linien: [zeile('Hörst du mich?', ['Halb.', 'Was?'], ['Nimm die Dinger raus.', 'Genau das.'])] }, { s: eck - 5, wer: zweite ? 2 : 1, linien: [zeile('Ich steh hier drüben.', ['Seh dich.', 'Komme.'], ['Gut.', 'Okay.'])] }],
    erkannt: (o) => o.s > kante - 4, over: (o) => o.s > ich + 2.6,
    blick: zweite ? {
      wer: 1, kabine: 'bahn', auge: [12.7, 0, 1.95], dauer: 4.8, tempo: 0.7, folge: [[-4.8, 0, -0.1, 62], [-2.6, 0, -0.12, 56], [-1.3, 'ich', -0.12, 50]],
      zeilen: [[-4.4, 'Haltestelle frei.'], [-1.4, 'Schau hoch.']], nach: { ziel: 'ich', neig: -0.13, weit: 40 },
    } : undefined,
    text: zweite ? {
      regel: 'bahn', satz: 'Sie hat zweimal<br>geklingelt.', recht: 'Die Bahn durfte zuerst. Vor Schienen wartest du.', zitat: '„Ich kann nur bremsen.<br>Ausweichen kann ich nicht.“', zitatMika: '„Ich kann nur bremsen.<br>Ausweichen kann ich nicht.“', blick: 'Dieselbe Sekunde.<br>Nur ohne Musik.',
      zahl: 'Die zweite Bahn war hinter der ersten verdeckt. Zu hören war sie, zu sehen erst am Schluss.',
    } : undefined,
    werte: (_, __, v) => (!zweite ? nichts(v.glanced ? 'Geschaut, frei, rüber.' : 'Es kam nur eine Bahn. Wissen konntest du das nicht.')
      : { note: v.reacted ? (v.glanced ? 'sauber' : 'knapp') : 'glueck', werte: [['Wer durfte zuerst?', 'Die Bahn'], ['Kopf hoch?', v.glanced ? 'Ja' : 'Nein']], wie: !v.reacted ? ZUFALL : v.glanced ? 'Gewartet, geschaut, dann rüber.' : 'Gewartet, aber ohne zu schauen.' }),
  };
};
export const bahn = bahnFahrt(true), einebahn = bahnFahrt(false);

/** Der Unfall ist schon passiert. Du kommst dazu und entscheidest dreimal. */
export const hilfe: Bauplan = () => {
  const weg = pfad([[-5.6, -30], [-5.6, -9, 3], [-4.6, -5.5]]), halt = weg.len - 0.2;
  const steht = (name: string, x: number, y: number, h: number, farbe: number, mehr: Partial<Akteur> = {}): Akteur => ({ name, art: 'fuss', farbe, trifft: false, pfad: gerade(x, y, x + Math.sin(h), y + Math.cos(h)), v: 0, ...mehr });
  return {
    ort: 'markt', licht: 'nachmittag', unterwegs: 'fuss', pfad: () => weg, fahrt: () => GEHEN, dreh: 1.0, filmt: true, wach: true,
    tempo: (o) => haltAn(o.s, halt, 1.45, 1.5),
    dazu: (o, _, __, dt) => { if ((o.w[2] ?? -1) >= 0) o.x[0] += dt; },
    akteure: [
      steht('Junge', -4.3, -2.6, -2.7, 0x5b7d8c, { kleid: 'sitzt' }), { ...steht('Fahrer', -3.0, -1.4, -2.2, 0x4d5257), pfad: pfad([[-3.0, -1.4], [-3.0, 3]]), v: 1.3, start: (o) => o.w[1] === 1, soll: (o, _, i) => haltAn(o.a[i], 2.2, 1.3) },
      { name: 'Auto', art: 'kombi', farbe: 0x8d959b, pfad: gerade(-M.spur, 260, -M.spur, -200), s0: 258, v: 6, acc: 1.5, trifft: false, start: (o) => o.w[1] === 1 && o.a[1] > 2 },
      { ...steht('Mika', -6.1, -3.2, 2.2, 0, { kleid: 'mika' }) }, steht('Frau', -6.6, -0.6, 2.4, 0x7a5a48, { kleid: 'tasche' }),
      { name: 'Rad', art: 'rad', kleid: 'liegt', pfad: gerade(-3.5, -4.4, -3.2, -3.4), v: 0, trifft: false },
    ],
    fragen: [
      { s: halt - 1, warte: 99, wer: 3, linien: [zeile('Der steht doch schon wieder.', ['Setz dich mal hin.', 'Na dann.'], ['Stimmt. Er ist ganz blass.', 'Er sagt, es geht schon.'])] },
      { s: halt - 0.9, warte: 99, wer: 1, linien: [zeile('Ich muss zur Arbeit.', ['Name und Nummer?', 'Okay.'], ['Ja. Klar. Moment.', 'Danke. Tut mir leid.'])] },
      { s: halt - 0.8, warte: 99, wer: 3, linien: [zeile('Lohnt sich das?', ['Ich ruf an.', 'Eher nicht.'], ['Eins eins zwei. Gut.', 'Dann warten wir.'])] },
    ],
    over: (o) => o.x[0] > 2.6,
    blick: {
      wer: 0, auge: [0.05, 0, 0.78], dauer: 5, tempo: 1, folge: [[-5, 1.75, 0.18, 62], [-3.3, 0.8, 0.22, 60], [-1.8, -0.3, 0.16, 58], [-0.8, 0.1, -0.35, 58]], zeilen: [[-4.6, 'Alle schauen.'], [-2, 'Mir ist schlecht.']], nach: { ziel: 'ich', neig: 0.16, weit: 50 },
    },
    text: {
      regel: 'helfen', satz: 'Du bist geblieben.', recht: '', er: 'Seine Augen.', knopf: 'Was er sieht', zitat: '„Ich hab gesagt, geht schon.<br>Ging nicht.“', zitatMika: '„Ich hab gesagt, geht schon.<br>Ging nicht.“', blick: 'Zehn Minuten später<br>wird ihm schwindlig.',
      zahl: 'Unter Schock merkt man Verletzungen oft erst später. Im Zweifel lieber einmal zu viel anrufen.',
    },
    werte: (o) => {
      const sitzt = o.w[0] === 0, name = o.w[1] === 0, ruf = o.w[2] === 0;
      const a = ruf ? (sitzt ? 'Er saß schon, und der Rettungswagen war da.' : 'Er ist umgekippt. Der Rettungswagen war da.') : sitzt ? 'Er saß zum Glück. Der Rettungswagen kam erst danach.' : 'Er ist umgekippt. Gerufen hat erst danach jemand.';
      return { note: ruf && name ? 'sauber' : 'knapp', urteil: 'Du bist geblieben.', werte: [['Hilfe gerufen?', ruf ? 'Ja' : 'Zu spät'], ['Weiß jemand, wer fuhr?', name ? 'Ja' : 'Nein']], wie: `${a} ${name ? 'Und der Fahrer ist noch da.' : 'Wer gefahren ist, weiß niemand.'}` };
    },
  };
};
