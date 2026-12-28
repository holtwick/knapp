// Der Schulweg, 7:42. Eine Straße, fünf Wege. Mit dem Rad: Ein Auto biegt rechts ab, eine Autotür geht auf, eines setzt aus der Einfahrt zurück,
// oder es passiert nichts. Mit dem Scooter: Ein Lieferwagen steht auf dem Radweg, der Gehweg ist verlockend. Zu Fuß: Zwischen Lieferwagen auf die Straße, mit Auto oder ohne.
// Alles hier sind Daten. Maße in Metern, Sekunden, m/s.
export type Kind = 'abbieger' | 'tuer' | 'einfahrt' | 'ruhig' | 'luecke' | 'frei' | 'gehweg' | 'roller' | OrtsKind;
/** Szenen an den neuen Orten, siehe src/orte/. */
export type OrtsKind = 'rechtsvor' | 'viertelruhig' | 'zuzweit' | 'scooterruhig' | 'links' | 'licht' | 'lichtan' | 'party' | 'zebra' | 'marktruhig' | 'bus' | 'busruhig' | 'bahn' | 'einebahn' | 'hilfe'
  | 'lkw' | 'lkwgerade' | 'gruppe' | 'gruen' | 'jonas' | 'falsch' | 'handy' | 'nachrichten' | 'kreisel' | 'kreiselruhig' | 'samir'
  | 'schild' | 'schildfrei' | 'stopp' | 'stoppfrei' | 'blaulicht' | 'sirenefern' | 'pfeil' | 'pfeilfrei';
export type AltKind = Exclude<Kind, OrtsKind>;
export interface Parked { y: number; x?: number; kind: 'auto' | 'kombi' | 'van'; color: number }

export const DIM = {
  auto: { len: 4.3, wid: 1.78, height: 1.46 },
  kombi: { len: 4.6, wid: 1.82, height: 1.5 },
  van: { len: 5.6, wid: 2.0, height: 2.45 },
  rad: { len: 1.8, wid: 0.6, height: 1.75 },
} as const;

export const SCENE = {
  id: 'mo-1',
  when: '7:42',
  lane: 1.5,            // Mitte der Fahrspur nach Norden
  parkX: 4.15,          // Mitte des Parkstreifens
  bikeX: 6.3,           // Mitte des Radwegs
  side: { from: 3.5, to: 10.5 },   // Seitenstraße
  rider: { startY: -118, vmax: 5, acc: 1.7, brake: 4.4 },
  car: {
    triggerY: -35,      // Rollst du hier vorbei, kommt sie von hinten
    lastY: -17,         // Danach taucht kein Auto mehr knapp hinter dir auf
    decide: 14,         // so viele Meter vorher entscheidet sich: abbiegen oder geradeaus
    startY: -60.5,
    cruise: 11, turn: 5, dec: 2.2, acc: 1.6,
    radius: 6, turnY: -0.75,        // Beginn des Bogens
    blinkBefore: 13.5,              // so viele Meter vorher setzt sie den Blinker
    glance: [-17, -10] as const,    // Blick in den Spiegel, Meter relativ zum Bogenbeginn
    gaze: 0.62,                     // halbes Blickfeld geradeaus (rad)
    react: 0.7,                     // Reaktionszeit, wenn sie dich vor sich hat
  },
  again: -84,           // Ab der zweiten Fahrt geht es hier los, der Anfang wiederholt sich nicht
  // In einem dieser Autos sitzt in jeder Fahrt jemand auf dem Beifahrersitz. Nur manchmal geht die Tür auf.
  spots: [-65.4, -42.9, -31.4],
  door: {
    len: 1.08, hinge: 0.8,          // Türlänge, Scharnier vor der Wagenmitte
    angle: 1.27,                    // so weit schwingt sie auf (rad)
    lead: 1.1,                      // so viele Sekunden, bevor du da wärst, geht sie auf
    swing: 0.5, hold: 2.6,          // aufschwingen, offen stehen
    good: 0.5,                      // ab so viel Platz (m) ist es „sauber“
  },
  // Tordurchfahrt rechts im Haus. Darin steht in jeder Fahrt ein Kombi mit dem Heck zur Straße.
  tor: {
    y: -53.125, breit: 2.6, wand: 10.3, tief: 7.2, color: 0x4f6a5e,
    rest: 12.7,                     // so weit steht das Heck im Tor (x): von Weitem sieht man weder Auto noch Licht
    lead: 3.6,                     // so viele Sekunden, bevor du da wärst, rollt sie los
    v: 1.95, acc: 1.8, dec: 5,       // rückwärts hinaus, bremsen
    schaut: 7.1, react: 0.7,        // ab hier schaut sie zur Seite, dann Reaktionszeit
    halt: 0.8, vor: 2, vorAcc: 2,  // stehen, dann wieder hinein
    licht: 19.8,                    // so weit vor dem Tor geht in ruhigen Fahrten das Rückfahrlicht an
    good: 0.5,
  },
  mika: { gap: 10.5 },  // Mika fährt so weit vor dir
  // Jemand kommt zwischen den Autos hervor und will über den Radweg. Geht nur, wenn du Platz lässt, sonst nach dir.
  cross: { y: -86.4, start: 3.35, appear: 21, from: 5.0, to: 8.7, v: 1.35 },
  passers: [{ t: 0, startY: -168, v: 11.5 }, { t: 6.5, startY: -172, v: 11.5 }],  // Autos, die einfach geradeaus fahren
  // Leute auf den Gehwegen. Rechts quert niemand die Einmündung: Wer dort geht, geht von ihr weg oder bleibt davor.
  walkers: [
    { x: 8.0, y: -110, v: 1.1, coat: 0x6a5a48, bag: false }, { x: 8.5, y: -8, v: -1.3, coat: 0x5a4a5a, bag: true },
    { x: 9.15, y: -57, v: -1.2, coat: 0x7b6a52, bag: false }, { x: 8.3, y: 15, v: 1.05, coat: 0x8a3f35, bag: false },
    { x: -5.5, y: -80, v: 1.4, coat: 0x3e5a57, bag: true }, { x: -4.7, y: 12, v: -1.2, coat: 0x2d3440, bag: false },
  ],
  hazard: -58.6,        // der geparkte Lieferwagen hier hat die Warnblinker an
  parked: [
    { y: -8.1, kind: 'van', color: 0xd9dcdc },
    { y: -14.6, kind: 'van', color: 0x3c5468 },
    { y: -20.6, kind: 'auto', color: 0x74787c },
    { y: -26.0, kind: 'kombi', color: 0x2a2f36 },
    { y: -31.4, x: 4.3, kind: 'auto', color: 0x6d2f2b },
    { y: -36.9, kind: 'kombi', color: 0x59606a },
    { y: -42.9, x: 4.3, kind: 'auto', color: 0xb9bcbc },
    { y: -48.4, kind: 'kombi', color: 0x3b4a44 },
    { y: -58.6, kind: 'van', color: 0xc9a23a },
    { y: -65.4, x: 4.3, kind: 'auto', color: 0x8d8f8c },
    { y: -71.0, kind: 'kombi', color: 0x3a4656 },
    { y: -76.6, kind: 'auto', color: 0x7c3a30 },
    { y: -82.0, kind: 'auto', color: 0xa9acab },
    { y: -90.8, kind: 'kombi', color: 0x4b5a50 },
    { y: -96.5, kind: 'auto', color: 0x30363d },
    { y: -107.4, kind: 'kombi', color: 0x3b4a44 },
    { y: -113.0, kind: 'auto', color: 0xb9bcbc },
    { y: -124.0, kind: 'auto', color: 0x59606a },
    { y: 21.0, kind: 'auto', color: 0x2f3b4a },
    { y: 26.6, kind: 'kombi', color: 0xa7a59f },
    { y: 37.0, kind: 'auto', color: 0x54585c },
  ] as Parked[],
  look: 1.2,            // So weit drehst du auf dem Rad den Kopf (rad): zur Seite. Weiter hinten verdecken geparkte Autos alles.
  fuss: {
    look: 1.7,                      // an der Kante: die Fahrbahn hinunter
    x: 7.8, startY: -23, r: 0.8,    // den Gehweg entlang, dann im Bogen nach links
    gapY: -11.35,                   // Lücke zwischen den beiden Lieferwagen
    v: 1.45, acc: 2.5, dec: 5, creep: 0.6,
    edge: 3.25,                     // hier endet das Blech: vorgehen, stehen bleiben, schauen
    end: -3.75,
    mika: { x: -3.95, y: -12.6 },    // Mika steht drüben
    car: { v: 12, lag: 1.9, see: 6.5, far: 46, again: 75, react: 0.9, dec: 7 },
  },
  // Mit dem Scooter. Der Weg führt von selbst um den Lieferwagen herum, über den Gehweg.
  roller: {
    vmax: 5.5, acc: 1.5, brake: 4, schieb: 1.6, again: -96,
    van: { x: 5.7, y: -48.2, h: 0.3, color: 0xd9dbd6 }, statt: -48.4,   // steht schräg auf dem Radweg, dieses parkende Auto fehlt dafür
    x: 8.5, raus: [-57.5, -49], rein: [-40, -33],    // auf den Gehweg und wieder zurück
    ab: -70, halt: -55,             // ab hier heißt Anhalten: absteigen. Und hier steigst du ab.
    frage: -76,                     // Mika fragt, wie ihr vorbeikommt
    tuer: { y: -42.125, wand: 10.3, breit: 1.05, hoch: 2.25, tief: 4 },
    mann: { von: 11.6, bis: 5.75, v: 1.3, lead: 2.15, schwung: 0.5, coat: 0x4a4f45 },  // geht zu seinem Auto
  },
  freeze: 0.3,          // so viele Sekunden vor dem Aufprall steht die Zeit
  rewind: 5,            // so weit lässt sie sich zurückziehen
  good: 1,              // ab so viel Luft ist es „sauber“
} as const;
