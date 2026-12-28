// Ort B: das Viertel. Tempo 30, kein Radweg, Kreuzungen ohne Schilder. Hecken verdecken, wer aus der Seitenstraße kommt.
import type { Rect } from '../sim/geom';
import { DECKEN, GEHEN, RAD, ROLLER, SCHIEBEN, ZUZWEIT, type Akteur, type Bauplan, type O, type Szenario, haltAn } from './motor';
import { KALENDER, KNAPP, ZUFALL, gerade, mikaVor, nichts, passant, platz, zahl, zeile } from './hilfe';
import { pfad } from './pfad';

/** Halbe Straßenbreiten, Gehwege, Hecken. Kreuzungen alle 48 Meter. */
export const V = { halb: 2.9, geh: 4.9, quer: 2.6, querGeh: 4.4, kreuz: [-96, -48, 0, 48, 96], hecke: { x: 5.45, dick: 0.7, hoch: 2.05, ecke: 4.75, tief: 26 }, spur: 1.9 };
const H = V.hecke;
/** Hecken entlang der Straße und um jede Ecke in die Seitenstraße hinein. */
export const HECKEN: Rect[] = V.kreuz.flatMap((k) => [-1, 1].flatMap((s) => [
  { x: s * H.x, y: k + 24, h: 0, len: 48 - 2 * H.ecke, wid: H.dick },
  ...[-1, 1].map((q) => ({ x: s * (H.x - H.dick / 2 + H.tief / 2), y: k + q * (H.ecke + H.dick / 2), h: Math.PI / 2, len: H.tief, wid: H.dick })),
]));
DECKEN.viertel = HECKEN;

export const K = (spot: number) => (spot === 1 ? 0 : 48);
/** Von rechts nach links über die Kreuzung k. Bei Meter 80 − x. */
export const vonRechts = (k: number) => gerade(80, k + 1.3, -80, k + 1.3), vonLinks = (k: number) => gerade(-80, k - 1.3, 80, k - 1.3);
/** Das Auto von links lässt dich durch. Mit Schild auch eines von rechts. */
export const wartet = (k: number, y0: number, farbe = 0x6b7680, rechts = false): Akteur => ({
  name: rechts ? 'Auto von rechts' : 'Auto von links', art: 'auto', farbe, pfad: rechts ? vonRechts(k) : vonLinks(k), v: 7, acc: 1.6, dec: 4, treff: { ich: k - 9 - y0, er: 80 - 9, ab: k - 34 - y0 },
  soll: (o, _, i) => (o.s > k + 4 - y0 || o.a[i] > 80 - 4 ? 7 : haltAn(o.a[i], 80 - 3.1 - 2.2, 7)),
});
export const leute = (k: number): Akteur[] => [passant('Frau mit Tasche', -4.1, k - 42, -4.1, k - 8, 1.2, 0x7a5a48, true), passant('Person', -4.1, k + 34, -4.1, k + 9, 1.25, 0x5a4a5a), passant('Mann', 4.1, k - 12, 4.1, k - 40, 1.1, 0x4a5a64)];
/** Kommt von rechts, verdeckt von der Hecke, und hat Vorfahrt. */
const vorfahrt = (k: number, ich: number, ab: number, v = 7.6, mehr: Partial<Akteur> = {}): Akteur => ({ name: 'Auto von rechts', art: 'kombi', farbe: 0x8c3a30, pfad: vonRechts(k), v, treff: { ich, er: 80 - V.spur, ab }, ...mehr });
const durch = (o: O, i: number, x = -3.5) => o.a[i] > 80 - x;

export const rechtsvor: Bauplan = (spot) => {
  const k = K(spot), y0 = k - 84, weg = gerade(V.spur, y0, V.spur, k + 60), ich = k + 1.3 - y0;
  return {
    ort: 'viertel', unterwegs: 'rad', pfad: () => weg, fahrt: () => RAD, dreh: 1.05, gefahr: 0,
    akteure: [vorfahrt(k, ich, k - 9.5 - y0), mikaVor('rad', weg, 10.5), wartet(k - 48, y0), ...leute(k)],
    fragen: [{ s: 12 }, { s: 48, linien: [zeile('Hast du die Vokabeln?', ['Zwölf davon.', 'Welche Vokabeln?'], ['Es sind dreizehn.', 'Oh.'])] }],
    over: (o) => (o.los[0] >= 0 && durch(o, 0)) || o.s > ich + 6,
    blick: {
      wer: 0, kabine: 'rueck', auge: [-0.66, -0.03, 1.2], dauer: 4.4, tempo: 0.72,
      folge: [[-4.4, 0.05, -0.12], [-2.5, 0.2, -0.06], [-1.5, 'ich', -0.05, 58]],
      zeilen: [[-4.1, 'Papa sucht einen Parkplatz.'], [-0.85, 'Da ist ein Rad.']],
      nach: { ziel: 1.18, auge: [0.1, -0.37, 1.2], neig: -0.05, weit: 60 },
    },
    text: {
      regel: 'rechtsvorlinks', satz: 'Knapp.<br>Und deins.', recht: 'Das Auto kam von rechts. Es durfte zuerst.', er: 'Die Augen vom Rücksitz.', knopf: 'Was das Kind sieht',
      zitat: '„Ich dachte, Papa<br>hat es auch gesehen.“', zitatMika: '„Ich dachte, Papa<br>hat es auch gesehen.“', blick: 'Er hat nach rechts geschaut.<br>Da muss er selbst warten.',
      zahl: 'Der Platz ist der kleinste Abstand zwischen dir und dem fahrenden Auto.',
    },
    werte: (o, _, v) => platz(o, v, 'Das Auto', ['Rechtzeitig langsamer geworden und gewartet.', KNAPP, ZUFALL]),
  };
};
/** Ruhige Fahrt im Viertel: Zweimal kommt jemand von links und wartet. */
export const viertelruhig: Bauplan = (spot) => {
  const k = K(spot), y0 = k - 84, weg = gerade(V.spur, y0, V.spur, k + 60);
  return {
    ort: 'viertel', unterwegs: 'rad', pfad: () => weg, fahrt: () => RAD, dreh: 1.05,
    akteure: [wartet(k, y0, 0x3f5b52), mikaVor('rad', weg, 10.5), wartet(k - 48, y0), ...leute(k)], fragen: [{ s: 12 }, { s: 48 }],
    over: (o) => o.s > k + 7 - y0, werte: () => nichts('Zwei Autos kamen von links. Beide haben gewartet.'),
  };
};

/** Zu zweit auf dem Scooter oder zu Fuß nebeneinander. */
export const zuzweit: Bauplan = () => {
  const k = 48, y0 = k - 50, halt = 27, faehrt = gerade(V.spur, y0, V.spur, k + 60), laeuft = pfad([[V.spur, y0], [V.spur, y0 + halt + 0.4], [3.75, y0 + halt + 3], [3.75, k + 40]]), ich = k + 1.3 - y0;
  const mikaWeg = pfad([[4.35, y0 + halt + 0.6], [4.6, y0 + halt + 4], [4.6, k + 40]]);
  return {
    ort: 'viertel', licht: 'mittag', unterwegs: 'roller', pfad: (o) => (o.wahl === 1 ? laeuft : faehrt), dreh: 1.05, gefahr: 0, rewind: 9.5,
    fahrt: (o) => (o.wahl === 1 ? SCHIEBEN : o.wahl === 0 ? ZUZWEIT : ROLLER),
    tempo: (o) => (o.wahl < 0 ? haltAn(o.s, halt, 5.5, 2.4) : o.wahl === 1 ? haltAn(o.s, k - 5.2 - y0, 1.5) : 9),
    akteure: [
      vorfahrt(k, ich, ich - 11, 7.6, { treff: (o) => ({ ich, er: 80 - V.spur, ab: o.wahl === 1 ? halt + 5 : ich - 11, zeit: o.wahl === 1 ? () => 4 : undefined }) }),
      { name: 'Mika', art: 'fuss', kleid: 'mika', pfad: mikaWeg, s0: 0, v: 1.5, trifft: false, da: (o) => o.wahl !== 0, soll: (o, _, i) => (o.wahl === 1 ? haltAn(o.a[i], k - 5.4 - y0 - halt, 1.5) : 0), kopf: (o) => (o.wahl < 0 ? -1.2 : -0.3) },
      ...leute(k).slice(0, 2),
    ],
    fragen: [{ s: halt - 9, wahl: true, warte: halt, stumm: 0, wer: 1, linien: [zeile('Nimmst du mich mit?', ['Steig auf.', 'Lauf lieber.'], ['Woran halte ich mich fest?', 'Na gut. Ist ja nicht weit.'])] }],
    erkannt: (o) => o.wahl === 1 || o.los[0] >= 0,
    over: (o) => (o.los[0] >= 0 && durch(o, 0)) || (o.wahl === 0 && o.s > ich + 6),
    blick: {
      wer: 'ich', auge: [-0.52, 0.02, 1.62], dauer: 4.2, tempo: 0.72, folge: [[-4.2, 0, -0.22, 62], [-2, 0.04, -0.16, 62], [-0.6, 0, -0.2, 62]],
      zeilen: [[-3.9, '„Halt dich fest.“'], [-2, '„Woran denn?“']], nach: { ziel: { x: 7, y: k + 1.3 }, auge: [-0.45, 0.42, 1.62], neig: -0.06, weit: 60 },
    },
    text: {
      regel: 'zuzweit', satz: 'Zu zweit bremst<br>es sich schlecht.', recht: 'Das Auto kam von rechts und durfte zuerst.', er: 'Die Augen hinter dir.', knopf: 'Der Blick von hinten',
      zitat: '„Ich hab nichts gesehen.<br>Nur deinen Rucksack.“', zitatMika: '„Ich hab nichts gesehen.<br>Nur deinen Rucksack.“', blick: 'Neben deinem Rucksack<br>war das Auto.',
      zahl: 'Der Bremsweg zu zweit ist im Spiel eine Annahme: fast doppelt so lang wie allein.',
    },
    werte: (o, _, v) => {
      if (o.wahl === 1) return { note: 'sauber', werte: [['Wie viele auf dem Scooter?', 'Keiner'], ['Wer durfte zuerst?', 'Das Auto']], wie: 'Gelaufen. Das Auto ist einfach vorbeigefahren.' };
      const t = platz(o, v, 'Das Auto', ['', '', '']); return { note: v.reacted ? 'knapp' : 'glueck', urteil: 'Ging gut. Diesmal.', werte: [['Wie viele auf dem Scooter?', 'Zwei'], t.werte[1]], wie: 'Zu zweit gefahren und trotzdem durchgekommen.' };
    },
  };
};
/** Ruhige Fahrt mit dem Scooter durchs Viertel. */
export const scooterruhig: Bauplan = () => {
  const k = 48, y0 = k - 62, weg = gerade(V.spur, y0, V.spur, k + 60);
  return {
    ort: 'viertel', licht: 'mittag', unterwegs: 'roller', pfad: () => weg, fahrt: () => ROLLER, dreh: 1.05,
    akteure: [wartet(k, y0, 0x3f5b52), mikaVor('roller', weg, 9), ...leute(k)],
    fragen: [{ s: 14 }, { s: 34, linien: [zeile('Läufst du morgen mit?', ['Mal sehen.', 'Wohin?'], ['Heißt nein.', 'Zum See. Ist nicht weit.'])] }],
    over: (o) => o.s > k + 7 - y0, werte: () => nichts('Das Auto kam von links und hat gewartet.'),
  };
};

/** Links abbiegen: gleich in die Mitte oder erst drüben, in zwei Schritten. Bis Februar mit dem Rad, ab März mit dem Scooter. */
export const links: Bauplan = () => {
  const neu = KALENDER.neu, f = neu ? ROLLER : RAD, k = 48, y0 = k - 72, mitte = k - 33;
  const direkt = pfad([[V.spur, y0], [V.spur, mitte - 4, 14], [0.15, mitte + 3, 14], [0.15, k + 1.3, 1.6], [-40, k + 1.3]]), zwei = pfad([[V.spur, y0], [V.spur, k - 3], [2.35, k + 0.6], [2.35, k + 1.7, 0.7], [-40, k + 1.35]]);
  const ich = mitte + 1.2 - y0, warten = k + 1.1 - y0;
  const ueberholt: Akteur = {
    name: 'Auto von hinten', art: 'kombi', farbe: 0x4a5f78, v: 9, acc: 1.6, dec: 6, pfad: pfad([[1.3, k - 170], [1.3, mitte - 26, 60], [-0.95, mitte - 9, 60], [-0.95, mitte + 14, 50], [1.3, mitte + 26, 50], [1.3, k + 120]]),
    treff: { ich, er: 170 - 33 + 1.8, ab: ich - 9 },
  };
  return {
    ort: 'viertel', licht: 'mittag', unterwegs: neu ? 'roller' : 'rad', pfad: (o) => (o.wahl === 1 ? zwei : direkt), fahrt: () => f, dreh: -2.15, weit: 78, gefahr: 0, rewind: 6.5,
    tempo: (o) => (o.wahl === 1 && o.x[1] < 1.4 ? haltAn(o.s, warten, f.v, 2.4) : f.v),
    dazu: (o, _, __, dt) => { if (o.wahl === 1 && o.steht > 0) o.x[1] += dt; },
    akteure: [ueberholt, mikaVor(neu ? 'roller' : 'rad', zwei, 26, Infinity, 6, [ich + 8, 999]), { name: 'Gegenverkehr', art: 'auto', farbe: 0xb9bcbc, pfad: gerade(-1.3, k + 90, -1.3, k - 160), v: 8.3, s0: 125 }, ...leute(k)],
    fragen: [{ s: 8 }, { s: ich - 27, wahl: true, bis: ich - 9, stumm: 0, wer: 1, linien: [zeile('Hier links.', ['Gleich hier.', 'Erst drüben.'], ['Mir nach.', 'Okay. Ich warte.'])] }],
    erkannt: (o) => o.wahl === 1 || o.los[0] >= 0,
    over: (o) => (o.wahl === 1 ? o.s > warten + 5.5 : o.s > ich + 9 || (o.los[0] >= 0 && o.a[0] > 170 - 6 && o.s > ich - 6)),
    blick: {
      wer: 0, kabine: 'auto', auge: [0.1, -0.37, 1.2], dauer: 4.6, tempo: 0.75, folge: [[-4.6, 0, -0.08], [-2.6, -0.06, -0.06], [-0.9, 0.05, -0.08], [-0.2, 'ich', -0.1, 56]],
      zeilen: [[-4.3, 'Gegenverkehr frei.'], [-2, 'Der fährt geradeaus.']], nach: { ziel: 'ich', neig: -0.09, weit: 48 },
    },
    text: {
      regel: 'linksabbiegen', satz: 'Knapp.<br>Und deins.', recht: 'Er war schon am Überholen. Du bist nach links gezogen.', er: 'Seine Augen.',
      zitat: '„Kein Zeichen.<br>Nichts.“', zitatMika: '„Kein Zeichen.<br>Nichts.“', blick: 'Ein Arm nach links.<br>Dann wäre er hinter dir geblieben.',
      zahl: 'Der Platz ist der kleinste Abstand zwischen dir und dem fahrenden Auto. Beim Überholen muss er innerorts anderthalb Meter lassen.',
    },
    werte: (o, _, v) => {
      if (o.wahl === 1) return { note: 'sauber', werte: [['Abgebogen', 'in zwei Schritten'], ['Platz zum Auto', o.nah > 9 ? 'viel' : `${zahl(o.nah)} m`]], wie: 'Ein paar Sekunden länger. Keine davon knapp.' };
      const t = platz(o, v, 'Das Auto', ['Umgeschaut, gewartet, dann in die Mitte.', KNAPP, ZUFALL]); return t.note === 'sauber' && !v.glanced ? { ...t, note: 'knapp', wie: 'Gebremst. Aber ohne nach hinten zu schauen.' } : t;
    },
  };
};

/** Regen, Dämmerung, kein Licht. Das Auto aus der Seitenstraße müsste warten, sieht aber niemanden. */
const imDunkeln = (an: boolean): Bauplan => () => {
  const k = 48, y0 = k - 72, weg = gerade(V.spur, y0, V.spur, k + 60), geschoben = pfad([[V.spur, y0], [V.spur, y0 + 34], [3.8, y0 + 40], [3.8, k + 40]]), ich = k - 1.3 - y0, frage = 20;
  return {
    ort: 'viertel', licht: 'regen', regen: true, unterwegs: 'rad', pfad: (o) => (o.wahl === 1 ? geschoben : weg), dreh: -1.0, gefahr: 0, rewind: 9,
    fahrt: (o) => (o.wahl === 1 && o.s > 33 ? { ...SCHIEBEN, v: 1.8 } : RAD), tempo: (o) => (o.wahl === 1 ? (o.s < 33 ? 4 : haltAn(o.s, k - 5.4 - y0, 1.8)) : 5),
    lichtAus: () => !an,
    akteure: [
      { name: 'Auto von links', art: 'kombi', farbe: 0x39424c, pfad: vonLinks(k), s0: 80 - 3.2 - 2.3, v: 6.5, acc: 2.1,
        start: (o) => (an ? o.s > ich + 4 : o.wahl === 1 ? o.s > 38 : o.s > ich - 12.2 && o.s < ich) },
      mikaVor('rad', weg, 10.5, Infinity, 6, [ich - 14, 999]), ...leute(k).slice(0, 2),
    ],
    fragen: an ? [{ s: frage, linien: [zeile('Geht dein Licht?', ['Ja.', 'Seit gestern wieder.'], ['Gut. Man sieht ja nichts.', 'Wurde Zeit.'])] }]
      : [{ s: frage, wahl: true, bis: 33, stumm: 0, wer: 1, linien: [zeile('Dein Licht ist aus.', ['Sieht man doch.', 'Dann schieb ich.'], ['Wenn du meinst.', 'Besser ist das.'])] }],
    erkannt: (o) => o.wahl === 1 || o.los[0] >= 0,
    over: (o) => (an ? o.s > ich + 7 : (o.los[0] >= 0 && o.a[0] > 80 + 6) || o.s > ich + 7),
    blick: an ? undefined : {
      wer: 0, kabine: 'auto', auge: [0.1, -0.37, 1.2], dauer: 5, tempo: 0.8, folge: [[-5, -0.9, -0.05], [-3.7, -0.9, -0.05], [-2.6, 1.05, -0.04, 58], [-0.9, 1.05, -0.04, 58], [-0.1, 0.4, -0.05, 60]],
      zeilen: [[-4.8, 'Von links? Nichts.'], [-2.5, 'Von rechts?'], [-1.4, 'Auch nichts.']], nach: { ziel: 'ich', neig: -0.04, weit: 46, licht: true }, nachher: 1.2,
    },
    text: an ? undefined : {
      regel: 'licht', satz: 'Du hast ihn gesehen.<br>Er dich nicht.', recht: 'Du kamst von rechts und durftest zuerst.', er: 'Seine Augen.',
      zitat: '„Da war kein Licht.“', zitatMika: '„Da war kein Licht.“', blick: 'Dieselbe Sekunde.<br>Nur mit Licht.',
      zahl: 'Unter den Laternen siehst du alles. Durch eine nasse Scheibe sieht er nur, was leuchtet.',
    },
    werte: an ? () => nichts('Er hat dein Licht gesehen und gewartet.') : (o, _, v) => (o.wahl === 1
      ? { note: 'sauber', werte: [['Licht', 'aus'], ['Unterwegs', 'geschoben']], wie: 'Abgestiegen und auf dem Gehweg geschoben.' }
      : { note: v.reacted ? 'knapp' : 'glueck', werte: [['Wer durfte zuerst?', 'Du'], ['Licht', 'aus']], wie: v.reacted ? 'Gebremst. Gesehen hat er dich bis zum Schluss nicht.' : ZUFALL }),
  };
};
export const licht = imDunkeln(false), lichtan = imDunkeln(true);

/** Heimweg nach der Party: Alles wirkt normal, nur kommt die Bremse 0,4 Sekunden später. */
export const party: Bauplan = () => {
  const k = 48, y0 = k - 46, faehrt = gerade(V.spur, y0, V.spur, k + 60), laeuft = pfad([[V.spur, y0], [V.spur, y0 + 0.8], [3.7, y0 + 3], [3.7, k + 40]]), ich = k + 1.3 - y0, geht = pfad([[4.45, y0 - 0.6], [4.45, k + 40]]);
  return {
    ort: 'viertel', licht: 'nacht', unterwegs: 'roller', pfad: (o) => (o.wahl === 1 ? laeuft : faehrt), dreh: 1.05, gefahr: 0, rewind: 13, verzug: 0.4,
    fahrt: (o) => (o.wahl === 1 ? GEHEN : ROLLER), tempo: (o) => (o.wahl < 0 ? 0 : 9),
    akteure: [
      vorfahrt(k, ich, ich - 9.6, 7.6, { treff: (o) => ({ ich, er: 80 - V.spur, ab: o.wahl === 1 ? 6 : ich - 9.6, zeit: o.wahl === 1 ? () => 3 : undefined }) }),
      { name: 'Mika', art: 'fuss', kleid: 'mika', pfad: geht, s0: 0, v: 1.6, trifft: false, soll: (o, _, i) => (o.wahl < 0 ? 0 : o.wahl === 1 ? haltAn(o.a[i], o.s + 1.2, 1.7) : 1.6), kopf: (o) => (o.wahl < 0 ? -1.4 : 0) },
    ],
    fragen: [{ s: -1, wahl: true, warte: 0, stumm: 0, wer: 1, linien: [zeile('Du hattest doch was.', ['Nur zwei.', 'Ich lauf mit.'], ['Schreib, wenn du da bist.', 'Gut. Sind zehn Minuten.'])] }],
    erkannt: (o) => o.wahl === 1 || o.los[0] >= 0,
    over: (o) => (o.wahl === 1 ? o.s > 9 && durch(o, 0, 30) : (o.los[0] >= 0 && durch(o, 0)) || o.s > ich + 6),
    blick: {
      wer: 1, auge: [0.15, 0, 1.62], dauer: 4.6, tempo: 0.75, folge: [[-4.6, 'ich', -0.04, 44], [-2.2, 'ich', -0.03, 34], [-0.9, { x: 7, y: k }, -0.03, 32]],
      zeilen: [[-4.3, 'Das geht schnell.'], [-1.9, 'Da kommt ein Auto.'], [-0.8, '„Brems.“']], nach: { ziel: 'ich', neig: -0.03, weit: 26 },
    },
    text: {
      regel: 'alkohol', satz: 'Gebremst.<br>Nur zu spät.', recht: 'Das Auto kam von rechts und durfte zuerst.', er: 'Die Augen von hinten.', knopf: 'Der Blick von hinten',
      zitat: '„Ich hab gerufen.“', zitatMika: '„Ich hab gerufen.“', blick: 'Zwischen Taste und Bremse:<br>0,4 Sekunden. Zwei Meter.',
      zahl: 'Im Spiel kommt jede Bremsung 0,4 Sekunden später an. Bei 20 km/h sind das 2,2 Meter.',
    },
    werte: (o, _, v) => (o.wahl === 1 ? { note: 'sauber', werte: [['Scooter', 'stehen gelassen'], ['Unterwegs', 'zu Fuß']], wie: 'Gelaufen. Der Scooter steht morgen auch noch da.' }
      : { note: v.reacted ? 'knapp' : 'glueck', urteil: 'Ging gut. Diesmal.', werte: [['Wer durfte zuerst?', 'Das Auto'], ['Deine Bremse kam', '0,4 s später']], wie: 'Durchgekommen. Mit etwas mehr Tempo nicht.' }),
  } satisfies Szenario;
};
