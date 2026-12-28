// Ort A, die bekannte Schulstraße, noch einmal anders: auf der falschen Seite und mit Nachrichten auf dem Handy.
import { SCENE as S } from '../sim/scene';
import type { Rect } from '../sim/geom';
import { cover } from '../sim/strecke';
import { DECKEN, RAD, type Akteur, type Bauplan, haltAn } from './motor';
import { KNAPP, ZUFALL, gerade, mikaVor, nichts, passant, platz, zahl, zeile } from './hilfe';
import { pfad } from './pfad';

const T = S.tor, wand = (s: number): Rect => ({ x: T.wand + T.tief / 2, y: T.y + s * (T.breit / 2 + 10), h: 0, len: 20, wid: T.tief });
DECKEN.schule = [wand(-1), wand(1), ...cover];
const leute: Akteur[] = [passant('Mann', 8.6, -20, 8.6, -44, 1.1, 0x6a5a48), passant('Frau', 8.9, -92, 8.9, -64, 1.1, 0x5a4a5a, true)];

/** Nach Hause auf derselben Seite wie morgens. Das Auto kommt vorwärts aus dem Tor. */
export const falsch: Bauplan = () => {
  const y0 = 4, weg = gerade(S.bikeX, y0, S.bikeX, -130), ich = y0 - T.y;
  return {
    ort: 'schule', licht: 'nachmittag', unterwegs: 'rad', pfad: () => weg, fahrt: () => RAD, dreh: -1.0, gefahr: 0,
    akteure: [
      { name: 'Auto aus dem Tor', art: 'kombi', farbe: 0x6b4a52, pfad: pfad([[17.6, T.y], [1.55, T.y, 4.2], [1.55, 80]]), v: 3.2, acc: 2.4, treff: { ich, er: 17.6 - S.bikeX - 1.4, ab: ich - 11.2 }, soll: (_, st) => (st.o!.a[0] > 13 ? 7 : 3.2) },
      mikaVor('rad', weg, 11), ...leute, { name: 'Auto auf der Straße', art: 'auto', farbe: 0x4d6072, pfad: gerade(S.lane, -190, S.lane, 200), s0: 52, v: 10, trifft: false },
    ],
    fragen: [{ s: 6, linien: [zeile('Falsche Seite, oder?', ['Sind nur 200 Meter.', 'Merkt keiner.'], ['Stimmt auch wieder.', 'Ich schon.'])] }, { s: 32 }],
    over: (o) => (o.los[0] >= 0 && o.a[0] > 19) || o.s > ich + 7,
    blick: {
      wer: 0, kabine: 'auto', auge: [0.1, -0.37, 1.2], dauer: 3, tempo: 0.5, folge: [[-3, 0, -0.08], [-1.15, -1.05, -0.03, 56], [-0.15, -0.5, -0.05, 58]],
      zeilen: [[-2.8, 'Raus auf die Straße.'], [-1.05, 'Von links kommt noch einer.']], nach: { ziel: 'ich', neig: -0.04, weit: 50 },
    },
    text: {
      regel: 'falscheseite', satz: 'Beide falsch.<br>Du auf dem Rad.', recht: 'Er hätte in beide Richtungen schauen müssen. Du durftest da nicht fahren.', er: 'Seine Augen.', knopf: 'Was er sieht', zitat: '„Von rechts kommt da nie einer.“', zitatMika: '„Von rechts kommt da nie einer.“', blick: 'Heute schon.',
      zahl: 'Der Platz ist der kleinste Abstand zwischen dir und dem fahrenden Auto.',
    },
    werte: (o, _, v) => { const t = platz(o, v, '', ['Rechtzeitig gebremst und ihn rausgelassen.', KNAPP, ZUFALL]); return { ...t, werte: [['Richtige Seite?', 'Nein'], t.werte[1]] }; },
  };
};

/** Drei Nachrichten. Wer während der Fahrt liest, sieht zwei Sekunden lang nur das Handy. */
const handyFahrt = (haelt: boolean): Bauplan => () => {
  const y0 = -116, weg = gerade(S.bikeX, y0, S.bikeX, 60), dritte = T.y - 1 - y0 - 15.5, ziel = T.y - y0, n = (frage: string) => zeile(frage, ['Lesen', 'Später'], ['', '']);
  return {
    ort: 'schule', licht: 'mittag', unterwegs: 'rad', pfad: () => weg, fahrt: () => RAD, dreh: -1.0, gefahr: haelt ? 0 : undefined, rewind: 6, wach: true,
    // x0: Restzeit mit Blick aufs Handy, x1: blind gefahrene Meter, x2: gelesene Nachrichten
    dazu: (o, _, __, dt) => { const n = o.w.filter((k) => k === 0).length; if (n > o.x[2]) { o.x[2] = n; o.x[0] = 2; } if (o.x[0] > 0) { o.x[0] -= dt; if (o.v > 0.3) o.x[1] += o.v * dt; } },
    handy: (o) => o.x[0] > 0,
    akteure: [
      { name: 'Auto', art: 'kombi', farbe: 0xa7a59f, pfad: pfad([[S.lane, -200], [S.lane, T.y, 4.2], [20, T.y]]), v: 9, acc: 2, dec: 6, treff: { ich: ziel, er: 200 + T.y + 2.6, ab: dritte - 5.5, vor: -1.5 }, offen: true, da: () => haelt,
        soll: (o, _, i) => { const k = 200 + T.y - 4.2; return o.a[i] < k ? Math.max(3.6, Math.min(9, Math.sqrt(3.6 ** 2 + 9 * (k - o.a[i])))) : haltAn(o.a[i], k + 7.7, 3.6, 3); } },
      ...leute,
    ],
    fragen: [{ s: 8, nachricht: 'Jonas', linien: [n('Bist du schon da?')] }, { s: 26, nachricht: 'Jonas', linien: [n('Welcher Raum?')] }, { s: dritte, nachricht: 'Jonas', linien: [n('ok')] }],
    erkannt: (o) => o.los[0] >= 0 && o.s > dritte - 1, over: (o) => (haelt ? (o.steht > 0.7 && o.los[0] >= 0 && o.av[0] < 0.3 && o.s > dritte - 1 && o.s < ziel) || o.s > ziel + 6 : o.s > ziel + 6),
    blick: haelt ? {
      wer: 'ich', auge: [2.7, 0.55, 1.45], dauer: 2.6, tempo: 0.55, folge: [[-2.6, Math.PI + 0.2, -0.06, 50], [0, Math.PI + 0.2, -0.03, 40]], zeilen: [[-2.5, 'Zwei Sekunden.'], [-1.2, 'Zehn Meter.']], nach: { ziel: 0, auge: [-0.3, 0.1, 1.75], neig: -0.1, weit: 56 },
    } : undefined,
    text: haelt ? {
      regel: 'handy', satz: '10 Meter.<br>Für ein ok.', recht: 'Das Auto stand falsch. Gesehen hättest du es.', er: 'Diesmal von vorn.', knopf: 'Von vorn sehen', zitat: 'Jonas: ok', zitatMika: 'Jonas: ok', blick: 'Dieselben Meter.<br>Ohne Handy.', zahl: 'Zwei Sekunden bei Tempo 18 sind zehn Meter.',
    } : undefined,
    werte: (o, _, v) => {
      const m = Math.round(o.x[1]); if (!haelt) return nichts(m ? `${m} Meter ohne hinzusehen. Diesmal war nichts.` : 'Drei Nachrichten. Keine war eilig.');
      return { note: m ? (v.reacted ? 'knapp' : 'glueck') : v.reacted ? 'sauber' : 'glueck', werte: [['Ohne hinzusehen', `${m} m`], ['Platz zum Auto', o.nah > 9 ? 'viel' : `${zahl(o.nah)} m`]], wie: m ? 'Ging gut. Gesehen hast du davon nichts.' : v.reacted ? 'Nicht gelesen, das Auto gesehen, gebremst.' : ZUFALL };
    },
  };
};
export const handy = handyFahrt(true), nachrichten = handyFahrt(false);
