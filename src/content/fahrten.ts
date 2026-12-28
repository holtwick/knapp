// Welche Fahrten es gibt, und was in ihnen gesagt wird. Die Reihenfolge steht in wege.ts.
import type { Kind } from '../sim/scene';

/** mann: An der ersten Straße sitzt mal eine Frau, mal ein Mann im Auto. Das entscheidet der Zufall beim Losfahren. */
export interface Fahrt { kind: Kind; spot: number; mann?: boolean }
export const ALLE: Kind[] = ['abbieger', 'tuer', 'einfahrt', 'ruhig', 'luecke', 'frei', 'gehweg', 'roller',
  'rechtsvor', 'zuzweit', 'links', 'lkw', 'gruppe', 'zebra', 'bus', 'bahn', 'falsch', 'handy', 'kreisel', 'samir', 'licht', 'party', 'hilfe', 'jonas', 'schild', 'stopp', 'blaulicht', 'pfeil',
  'viertelruhig', 'scooterruhig', 'lkwgerade', 'gruen', 'marktruhig', 'busruhig', 'einebahn', 'nachrichten', 'kreiselruhig', 'lichtan', 'schildfrei', 'stoppfrei', 'sirenefern', 'pfeilfrei'];
/** er: Diesmal schaut ein Mann, nicht die Fahrerin. */
export interface Text { regel: string; satz: string; recht: string; zitat: string; zitatMika: string; blick: string; zahl: string; er?: string; knopf?: string }

const alle = <T extends Record<string, Text>>(t: T) => t as Record<keyof T, Text>;
export const TEXTE = alle({
  abbieger: {
    regel: 'rechtsabbieger', satz: 'Recht gehabt.<br>Trotzdem knapp.', recht: 'Du durftest zuerst. Sie hätte warten müssen.',
    zitat: '„Ich hab geschaut.<br>Da war niemand.“', zitatMika: '„Ein Rad hab ich gesehen.<br>Das zweite nicht.“', blick: 'Ein Blick über die Schulter.<br>Der hat gefehlt.',
    zahl: 'Die Sekunden sagen, wie viel Zeit zwischen dem Auto und dir an derselben Stelle lag. Unter einer Sekunde ist knapp.',
  },
  tuer: {
    regel: 'autotuer', satz: 'Recht gehabt.<br>Trotzdem knapp.', recht: 'Du durftest da fahren. Sie hätte erst schauen müssen.',
    zitat: '„Das Rad war doch vorbei.“<br>Das erste.', zitatMika: '„Das Rad war doch vorbei.“<br>Das erste.', blick: 'Im Spiegel warst du zu sehen.<br>Sie hat nicht hingeschaut.',
    zahl: 'Der Platz ist das, was zwischen deinem Vorderrad und der offenen Tür übrig war.',
  },
  einfahrt: {
    regel: 'einfahrt', satz: 'Recht gehabt.<br>Trotzdem knapp.', recht: 'Du durftest zuerst. Sie hätte sich einweisen lassen müssen.',
    zitat: '„Ich seh hier erst was,<br>wenn ich draußen bin.“', zitatMika: '„Ich seh hier erst was,<br>wenn ich draußen bin.“', blick: 'Hinter der Mauer<br>warst du.',
    zahl: 'Ihr Kopf ist gut zwei Meter vom Heck entfernt. Wenn sie um die Mauer schauen kann, steht das Auto längst auf dem Gehweg.',
  },
  luecke: {
    regel: 'sichtluecke', satz: 'Sie konnte dich<br>nicht sehen.', recht: 'Und sie durfte fahren. Diesmal hättest du warten müssen.',
    zitat: '„Da waren nur Lieferwagen.“', zitatMika: '„Da waren nur Lieferwagen.“', blick: 'Dahinter warst du.<br>Einen Schritt vor der Straße.',
    zahl: 'Sie fährt gut 40 und braucht rund 20 Meter bis zum Stehen. Wer ohne Halt hervorkommt, lässt ihr keine zehn.',
  },
  gehweg: {
    regel: 'scootergehweg', satz: 'Knapp.<br>Und deins.', recht: 'Auf dem Gehweg hatte er Vorrang. Absteigen und schieben wäre gegangen.',
    zitat: '„Das ist ein Gehweg.“', zitatMika: '„Das ist ein Gehweg.“', blick: 'Von links kamst du.<br>Fast lautlos.',
    zahl: 'Mit Tempo 20 brauchst du samt Schreck knapp neun Meter bis zum Stehen. Von der Tür in deinen Weg sind es zwei Schritte.', er: 'Seine Augen.',
  },
});
/** Was anders heißt, wenn ein Mann im Auto sitzt. */
export const MANN: Partial<Record<keyof typeof TEXTE, Partial<Text>>> = {
  abbieger: { recht: 'Du durftest zuerst. Er hätte warten müssen.', er: 'Seine Augen.' },
  tuer: { recht: 'Du durftest da fahren. Er hätte erst schauen müssen.', blick: 'Im Spiegel warst du zu sehen.<br>Er hat nicht hingeschaut.', er: 'Seine Augen.' },
  einfahrt: { recht: 'Du durftest zuerst. Er hätte sich einweisen lassen müssen.', zahl: 'Sein Kopf ist gut zwei Meter vom Heck entfernt. Wenn er um die Mauer schauen kann, steht das Auto längst auf dem Gehweg.', er: 'Seine Augen.' },
  luecke: { satz: 'Er konnte dich<br>nicht sehen.', recht: 'Und er durfte fahren. Diesmal hättest du warten müssen.', zahl: 'Er fährt gut 40 und braucht rund 20 Meter bis zum Stehen. Wer ohne Halt hervorkommt, lässt ihm keine zehn.', er: 'Seine Augen.' },
};
