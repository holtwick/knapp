// Was sich für E-Scooter am 1. März 2027 ändert. Quelle: BGBl. 2026 I Nr. 32, Art. 2 bis 5. „Vorher“ nach eKFV und BKat, Stand 28.12.2026.
export const STICHTAG = '2027-03-01', GEPRUEFT = '28.12.2026';
export const QUELLE = 'https://www.recht.bund.de/bgbl/1/2026/32/VO.html';

/** Kalendertag am Ort des Spielers. toISOString wäre kurz nach Mitternacht noch der Vortag. */
export const tag = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const neu = (heute: string) => heute >= STICHTAG;
/** Wie viele Tage es noch dauert. */
export const tageBis = (heute: string) => Math.max(0, Math.round((Date.parse(STICHTAG) - Date.parse(heute)) / 864e5));
export const worte = (heute: string) => neu(heute)
  ? { wann: 'Seit 1. März 2027', kurz: 'Seit 1. März', frage: 'Geht das?', links: 'Früher', rechts: 'Jetzt', rest: '' }
  : { wann: 'Ab 1. März 2027', kurz: 'Ab 1. März', frage: 'Geht das ab 1. März?', links: 'Heute', rechts: 'Ab 1. März', rest: 'Bis 28. Februar gilt noch das Alte.' };

export type Bild = 'neben' | 'zuzweit' | 'einbahn' | 'gehweg' | 'pfeil' | 'strasse' | 'handy' | 'gehwegfrei' | 'dreizehn' | 'bier';
export interface Karte { bild: Bild; lage: string; geht: boolean; vorher: string; nachher: string; warum: string; quelle: string }

export const KARTEN: Karte[] = [
  { bild: 'neben', lage: 'Zwei Scooter fahren nebeneinander.', geht: true, vorher: 'Verboten', nachher: 'Erlaubt', warum: 'Aber nur, solange ihr niemanden behindert. Sonst hintereinander.', quelle: '§ 2 Abs. 4 StVO' },
  { bild: 'zuzweit', lage: 'Zwei Leute auf einem Scooter.', geht: false, vorher: 'Verboten', nachher: 'Verboten, 25 €', warum: 'Daran ändert sich nichts. Jeder braucht einen eigenen.', quelle: '§ 21 Abs. 1 StVO' },
  { bild: 'einbahn', lage: 'Gegen die Einbahnstraße. Am Schild steht: Rad frei.', geht: true, vorher: 'Verboten', nachher: 'Erlaubt', warum: 'Schilder mit Fahrrad gelten dann auch für Scooter.', quelle: '§ 39 Abs. 7a StVO' },
  { bild: 'gehweg', lage: 'Nur kurz über den Gehweg. Ganz langsam.', geht: false, vorher: 'Verboten, 15 €', nachher: 'Verboten, 25 €', warum: 'Schieben geht immer.', quelle: '§ 2 Abs. 1 StVO' },
  { bild: 'pfeil', lage: 'Rot. Daneben ein grüner Pfeil, nur für Räder.', geht: true, vorher: 'Verboten', nachher: 'Erlaubt', warum: 'Erst ganz anhalten. Dann rechts, wenn frei ist.', quelle: '§ 37 Abs. 2 StVO' },
  { bild: 'dreizehn', lage: 'Du bist 13 und fährst.', geht: false, vorher: 'Ab 14', nachher: 'Ab 14', warum: 'Das bleibt so. Auch in ruhigen Straßen.', quelle: '§ 3 eKFV' },
  { bild: 'strasse', lage: 'Daneben ist ein Radweg ohne blaues Schild. Du fährst auf der Straße.', geht: true, vorher: 'Radweg ist Pflicht', nachher: 'Du hast die Wahl', warum: 'Pflicht ist der Radweg nur noch mit blauem Schild.', quelle: '§ 2 Abs. 4 StVO' },
  { bild: 'handy', lage: 'Beim Fahren kurz aufs Handy, in der Hand.', geht: false, vorher: 'Verboten, 100 €', nachher: 'Verboten, 55 €', warum: 'Billiger, aber weiter verboten. Anhalten, dann schauen.', quelle: '§ 23 Abs. 1a StVO' },
  { bild: 'gehwegfrei', lage: 'Gehweg. Am Schild steht: Rad frei.', geht: true, vorher: 'Verboten, 15 €', nachher: 'Erlaubt, Schritttempo', warum: 'Wer zu Fuß geht, hat dort Vorrang.', quelle: '§ 39 Abs. 7a StVO, Zeichen 239' },
  { bild: 'bier', lage: 'Ein Bier getrunken. Du bist 16 und fährst heim.', geht: false, vorher: 'Verboten', nachher: 'Verboten', warum: 'Unter 21 gilt auf dem Scooter: gar kein Alkohol.', quelle: '§ 24c StVG' },
];
