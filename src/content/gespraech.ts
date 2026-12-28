import type { WegId } from './wege';
// Mika redet unterwegs mit dir. Das ist keine Deko: Wer antwortet, schaut nicht auf die Straße.
// Kurz, trocken, keine Jugendsprache. Jugendliche haben hier das letzte Wort.
// Jede Frage löst sich im Gespräch auf, nie im Ergebnis: Dort versteht sie niemand.
/** nur: auf diesen Wegen, sonst überall. schieb: Diese Antwort heißt absteigen und schieben. */
export interface Line { schieb?: number; nur?: WegId[]; frage: string; antworten: [string, string]; reaktion: [string, string] }

/** Hier fragt Mika etwas. Die Stellen sind in jeder Fahrt gleich, sonst verraten sie, was kommt. */
export const STELLEN = [-112, -78, -52, -28];

export const FRAGEN: Line[] = [
  { nur: ['schule'], frage: 'Mathe schon gemacht?', antworten: ['Klar.', 'Welche Mathe?'], reaktion: ['Zeigst du mir gleich.', 'Dann sind wir schon zwei.'] },
  { nur: ['schule', 'training'], frage: 'Samstag Kino?', antworten: ['Bin dabei.', 'Was läuft?'], reaktion: ['Gut. Du zahlst.', 'Keine Ahnung. Popcorn.'] },
  { nur: ['schule'], frage: 'Rat mal, was heute ausfällt.', antworten: ['Sport?', 'Sag schon.'], reaktion: ['Besser. Mathe.', 'Mathe. Beide Stunden.'] },
  { frage: 'Hast du meinen Schlüssel gesehen?', antworten: ['Nein.', 'Welchen?'], reaktion: ['Ah. Andere Tasche.', 'Fahrradschloss. Ah, hab ihn.'] },
  { frage: 'Meine Schwester hat jetzt einen Hund.', antworten: ['Seit wann?', 'Und du?'], reaktion: ['Gestern. Er frisst Socken.', 'Keine Socken mehr.'] },
  { frage: 'Ist dein Reifen auch so weich?', antworten: ['Nein.', 'Pump halt.'], reaktion: ['Meiner schon.', 'Mit welcher Pumpe?'] },
  { nur: ['schule'], frage: 'Weißt du, wer ab heute neben dir sitzt?', antworten: ['Du?', 'Wer denn?'], reaktion: ['Schön wär’s. Niemand.', 'Niemand. Einzeltisch.'] },
  { nur: ['schule'], frage: 'Kommst du heute zum Training?', antworten: ['Ja.', 'Mal sehen.'], reaktion: ['Gut, wir sind nur sechs.', 'Also nein.'] },
  { frage: 'Regnet es heute noch?', antworten: ['Glaub nicht.', 'Bestimmt.'], reaktion: ['Gut. Jacke liegt zu Hause.', 'Schade. Jacke liegt zu Hause.'] },
  { nur: ['schule', 'training'], frage: 'Was hast du in Bio?', antworten: ['Eine Zwei.', 'Frag nicht.'], reaktion: ['Respekt.', 'Bei mir auch.'] },
  { frage: 'Wie heißt der neue Lehrer noch mal?', antworten: ['Berger.', 'Keine Ahnung.'], reaktion: ['Ich hab Bergmann gesagt.', 'Ich auch nicht.'] },
  { nur: ['training'], frage: 'Spielst du heute hinten?', antworten: ['Vorne.', 'Mal sehen.'], reaktion: ['Dann steh ich hinten.', 'Also Bank.'] },
  { nur: ['training'], frage: 'Hast du die Trikots?', antworten: ['Ja.', 'Welche Trikots?'], reaktion: ['Endlich mal.', 'Oh nein.'] },
  { nur: ['training'], frage: 'Wie viele sind wir heute?', antworten: ['Acht.', 'Keine Ahnung.'], reaktion: ['Reicht für zwei Tore.', 'Dann eben Elfmeter.'] },
  { nur: ['training'], frage: 'Sind das neue Schuhe?', antworten: ['Ja.', 'Nur geputzt.'], reaktion: ['Noch sind sie weiß.', 'Kaum zu glauben.'] },
  { nur: ['kino'], frage: 'Süß oder salzig?', antworten: ['Süß.', 'Salzig.'], reaktion: ['Dann zwei Tüten.', 'Endlich jemand mit Geschmack.'] },
  { nur: ['kino'], frage: 'Wie lang geht der Film?', antworten: ['Zwei Stunden.', 'Zu lang.'], reaktion: ['Dann brauch ich großes Popcorn.', 'Perfekt.'] },
  { nur: ['kino'], frage: 'Wer hat die Karten?', antworten: ['Du.', 'Ich.'], reaktion: ['Stimmt. Glaub ich.', 'Dann ist ja gut.'] },
  { nur: ['kino'], frage: 'Kennst du den ersten Teil?', antworten: ['Klar.', 'Es gibt einen ersten?'], reaktion: ['Erzähl. Kurz.', 'Frag nicht mich.'] },
];
export const fragenFuer = (w: WegId) => FRAGEN.filter((f) => !f.nur || f.nur.includes(w));

/** Mit dem Scooter vor dem Lieferwagen. Die Antwort ist eine Entscheidung. */
export const FRAGEN_ROLLER: Line[] = [
  { frage: 'Radweg ist dicht. Außen rum?', antworten: ['Klar.', 'Ich schieb kurz.'], reaktion: ['Mir nach.', 'Gut. Ich warte vorn.'], schieb: 1 },
  { frage: 'Da steht einer. Gehweg?', antworten: ['Geht schnell.', 'Dann schieb ich.'], reaktion: ['Eben.', 'Bis gleich.'], schieb: 1 },
  { frage: 'Steht der da jeden Tag?', antworten: ['Fahr vorbei.', 'Ich steig ab.'], reaktion: ['Bin schon dabei.', 'Okay. Ich warte.'], schieb: 1 },
];

/** Zu Fuß steht Mika drüben. Die zweite Frage kommt, wenn du zum Überqueren abbiegst. */
export const STELLEN_FUSS = [1.2, 12];
export const FRAGEN_FUSS: [Line[], Line[]] = [[
  { frage: 'Hast du abgeschlossen?', antworten: ['Klar.', 'Was denn?'], reaktion: ['Gut.', 'Die Haustür.'] },
  { frage: 'Hast du was zu essen dabei?', antworten: ['Ein Brot.', 'Nein.'], reaktion: ['Halbes für mich.', 'Schade.'] },
  { frage: 'Ich steh hier seit zehn Minuten.', antworten: ['Tut mir leid.', 'Seit zwei.'], reaktion: ['Schon gut.', 'Gefühlt zehn.'] },
], [
  { frage: 'Kommst du?', antworten: ['Gleich.', 'Bin schon da.'], reaktion: ['Okay.', 'Seh ich.'] },
  { frage: 'Wir sind spät dran.', antworten: ['Wie spät?', 'Ich weiß.'], reaktion: ['Drei Minuten.', 'Dann los.'] },
  { frage: 'Rat mal, wen ich gesehen hab.', antworten: ['Wen?', 'Berger?'], reaktion: ['Berger. Auf einem Roller.', 'Ja. Auf einem Roller.'] },
]];
