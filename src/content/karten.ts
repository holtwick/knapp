// Zwei weitere Stapel für „Geht das?“: Rad und Schilder. Nachgelesen in StVO und StVZO am 28.12.2026.
export type Stapelbild = 'radneben' | 'radpack' | 'radohr' | 'radhandy' | 'radstrasse' | 'radgehweg' | 'radstau' | 'radlinks' | 'radlicht' | 'radfrei'
  | 'z260' | 'z267' | 'z267frei' | 'z239' | 'z239frei' | 'z240' | 'z242' | 'z244' | 'z250' | 'z254';
export interface Regelkarte { bild: Stapelbild; lage: string; geht: boolean; antwort: string; warum: string; quelle: string }

export const RAD: Regelkarte[] = [
  { bild: 'radneben', lage: 'Zu zweit nebeneinander. Die Straße ist leer.', geht: true, antwort: 'Erlaubt', warum: 'Solange ihr niemanden aufhaltet. Sonst hintereinander.', quelle: '§ 2 Abs. 4 StVO' },
  { bild: 'radpack', lage: 'Jemand aus deiner Klasse sitzt hinten auf dem Gepäckträger.', geht: false, antwort: 'Verboten', warum: 'Ein Gepäckträger ist kein Sitz.', quelle: '§ 21 Abs. 3 StVO' },
  { bild: 'radhandy', lage: 'Eine Nachricht lesen, im Fahren, Handy in der Hand.', geht: false, antwort: 'Verboten', warum: 'Anhalten geht immer. Dann darfst du schauen.', quelle: '§ 23 Abs. 1a StVO' },
  { bild: 'radohr', lage: 'Musik auf den Ohren. So leise, dass du alles hörst.', geht: true, antwort: 'Erlaubt', warum: 'Es zählt, was du noch hörst. Auch eine Klingel von hinten.', quelle: '§ 23 Abs. 1 StVO' },
  { bild: 'radstrasse', lage: 'Daneben ist ein Radweg ohne blaues Schild. Du fährst auf der Straße.', geht: true, antwort: 'Du hast die Wahl', warum: 'Pflicht ist der Radweg nur mit blauem Schild.', quelle: '§ 2 Abs. 4 StVO' },
  { bild: 'radgehweg', lage: 'Du bist 12 und fährst auf dem Gehweg.', geht: false, antwort: 'Verboten', warum: 'Allein darf man das nur bis zum zehnten Geburtstag.', quelle: '§ 2 Abs. 5 StVO' },
  { bild: 'radstau', lage: 'Autos warten an der Ampel. Du fährst rechts langsam vorbei.', geht: true, antwort: 'Erlaubt', warum: 'Nur mit genug Platz. Und nie neben einen Lkw.', quelle: '§ 5 Abs. 8 StVO' },
  { bild: 'radlinks', lage: 'Der Radweg liegt links. Ein Schild steht da nicht.', geht: false, antwort: 'Verboten', warum: 'Links geht nur, wenn ein Schild es erlaubt.', quelle: '§ 2 Abs. 4 StVO' },
  { bild: 'radlicht', lage: 'Mittags, klare Sicht. Dein Stecklicht liegt zu Hause.', geht: true, antwort: 'Erlaubt', warum: 'Sobald es dämmert, muss es dran sein.', quelle: '§ 67 Abs. 2 StVZO' },
  { bild: 'radfrei', lage: 'Freihändig, nur bis zur Ecke.', geht: false, antwort: 'Verboten', warum: 'Zum Bremsen brauchst du die Hände am Lenker.', quelle: '§ 23 Abs. 3 StVO' },
];
export const SCHILDER: Regelkarte[] = [
  { bild: 'z260', lage: 'Die Abkürzung am Fluss.', geht: true, antwort: 'Mit dem Rad erlaubt', warum: 'Gesperrt ist sie für Autos, Motorräder und Mofas.', quelle: '§ 41 StVO, Zeichen 260' },
  { bild: 'z267', lage: 'Es sind nur hundert Meter bis zu Samira.', geht: false, antwort: 'Einfahrt verboten', warum: 'Von vorn kommt dir jemand entgegen. Schieben geht, auf dem Gehweg.', quelle: '§ 41 StVO, Zeichen 267' },
  { bild: 'z267frei', lage: 'Eine Straße weiter. Hier hängt noch etwas darunter.', geht: true, antwort: 'Mit dem Rad erlaubt', warum: 'Das kleine Schild macht die Ausnahme. Autos dürfen nicht hinein.', quelle: '§ 41 StVO, Zeichen 267' },
  { bild: 'z239', lage: 'Breit, glatt und kein Mensch zu sehen.', geht: false, antwort: 'Nur zu Fuß', warum: 'Schieben darfst du.', quelle: '§ 41 StVO, Zeichen 239' },
  { bild: 'z250', lage: 'Der Weg dahinter ist völlig leer.', geht: false, antwort: 'Für alle Fahrzeuge gesperrt', warum: 'Dein Rad ist auch eines. Schieben darfst du es.', quelle: '§ 41 StVO, Zeichen 250' },
  { bild: 'z240', lage: 'Neben der Hauptstraße, zusammen mit einer Joggerin.', geht: true, antwort: 'Hier musst du sogar rein', warum: 'Ihr teilt euch den Weg. Nimm Rücksicht und fahr notfalls langsamer.', quelle: '§ 41 StVO, Zeichen 240' },
  { bild: 'z244', lage: 'Mitten auf der Straße, zu zweit nebeneinander.', geht: true, antwort: 'Deine Straße', warum: 'Hier dürft ihr immer nebeneinander fahren.', quelle: '§ 41 StVO, Zeichen 244.1' },
  { bild: 'z242', lage: 'Einmal quer durch die Einkaufsstraße.', geht: false, antwort: 'Nur zu Fuß', warum: 'Außer ein Zusatzschild erlaubt es. Sonst schieben.', quelle: '§ 41 StVO, Zeichen 242.1' },
  { bild: 'z239frei', lage: 'Am Park entlang. Vor dir geht jemand mit Hund.', geht: true, antwort: 'Erlaubt, Schritttempo', warum: 'Wer zu Fuß geht, hat hier Vorrang.', quelle: '§ 41 StVO, Zeichen 239' },
  { bild: 'z254', lage: 'Autos fahren hier ständig rein.', geht: false, antwort: 'Für Räder verboten', warum: 'Meist gibt es daneben einen besseren Weg.', quelle: '§ 41 StVO, Zeichen 254' },
];
