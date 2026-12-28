// Was eine Strecke wert war. Eine Stelle für Galerie, Wege und Duell.
import { SCENE as S } from './sim/scene';
import { geschoben } from './sim/szenen/gehweg';
import { type State, finalLuft, sTurnStart } from './sim/world';
import type { AltKind } from './sim/scene';
import { istOrt, szenario } from './orte/motor';
import { type Fahrt, type Text, MANN, TEXTE } from './content/fahrten';
import { type Rule, rule } from './content/rules';

export type Note = 'sauber' | 'knapp' | 'glueck' | 'ruhig';
export const PUNKTE: Record<Note | 'stopp', number> = { sauber: 3, knapp: 2, glueck: 1, ruhig: 0, stopp: 0 };
/** Alles, was auf dem Ergebnisblatt steht. Ohne Regel ist nichts passiert. */
export interface Result { note: Note; werte: [string, string][]; urteil: string; wie: string; rule?: Rule; zahl?: string; nochmal: boolean; her: boolean; er?: boolean; knopf?: string }
export interface Verlauf { log: State[]; reacted: boolean; looked: boolean; glanced: boolean; sawHer: boolean; heute: string; hidden: boolean; mann?: boolean }

export const sek = (n: number, d = 1) => n.toFixed(d).replace('.', ',');
export const URTEIL: Record<Note, string> = { sauber: 'Sauber.', knapp: 'Zu knapp.', glueck: 'Glück gehabt.', ruhig: 'Nichts passiert.' };

/** Welche Texte zu welcher Fahrt gehören. Ruhige Fahrten leihen sich die der Gefahr, die sie nicht haben. */
const TEXT: Record<AltKind, keyof typeof TEXTE> = { abbieger: 'abbieger', ruhig: 'abbieger', tuer: 'tuer', einfahrt: 'einfahrt', luecke: 'luecke', frei: 'luecke', gehweg: 'gehweg', roller: 'gehweg' };
const LEER: Text = { regel: '', satz: '', recht: '', zitat: '', zitatMika: '', blick: '', zahl: '' };
export const texte = (f: Fahrt): Text => { if (istOrt(f.kind)) return szenario(f).text ?? LEER; const k = TEXT[f.kind as AltKind]; return f.mann ? { ...TEXTE[k], ...MANN[k] } : TEXTE[k]; };

type Teil = Omit<Result, 'urteil' | 'rule' | 'zahl' | 'nochmal' | 'er'>;
const nichts = (wie: string): Teil => ({ note: 'ruhig', werte: [], wie, her: false });
const WERTUNG: Record<AltKind, (s: State, v: Verlauf) => Teil> = {
  ruhig: (_, v) => nichts(`${v.mann ? 'Er' : 'Sie'} hat geblinkt, euch beide gesehen und gewartet.`),
  frei: (_, v) => nichts(v.looked ? 'Geschaut, frei, rüber.' : 'Die Straße war frei. Wissen konntest du das nicht.'),
  roller: (s) => nichts(geschoben(s) ? 'Geschoben. Es kam auch niemand.' : 'Niemand kam aus der Tür. Wissen konntest du das nicht.'),
  gehweg: (s, v) => {
    const ok = geschoben(s), note: Note = ok ? 'sauber' : v.reacted ? 'knapp' : 'glueck';
    return {
      note, werte: [['Wer durfte zuerst?', 'Er'], ['Am Lieferwagen', ok ? 'geschoben' : 'gefahren']],
      wie: ok ? 'Abgestiegen und vorbeigeschoben.' : note === 'knapp' ? 'Gebremst. Aber auf dem Gehweg gefahren.' : 'Über den Gehweg gefahren. Es hat nur zufällig gepasst.',
      her: !ok && s.tAt >= 0 && !v.sawHer,
    };
  },
  luecke: (s, v) => {
    const ok = s.air >= S.good;
    return {
      note: !ok ? 'knapp' : v.looked ? 'sauber' : 'glueck', werte: [['Wer durfte zuerst?', 'Das Auto'], ['Straße gesehen?', v.looked ? 'Ja' : 'Nein']],
      wie: !ok ? 'Das nächste Auto war schon fast da.' : v.looked ? 'Bis zur Kante, geschaut, dann rüber.' : 'Du bist losgegangen, ohne nach links zu schauen.',
      her: !v.sawHer && v.hidden,
    };
  },
  tuer: (s, v) => {
    const open = s.oAt >= 0, ok = open && s.gap >= S.door.good, note: Note = !open || !v.reacted ? 'glueck' : ok ? 'sauber' : 'knapp';
    return {
      note, werte: [['Wer musste aufpassen?', v.mann ? 'Er' : 'Sie'], ['Platz bis zur Tür', !open || s.gap > 9 ? 'viel' : `${sek(s.gap)} m`]],
      wie: note === 'glueck' ? 'Es hat nur zufällig gepasst.' : ok ? 'Rechtzeitig gebremst.' : 'Gebremst, aber erst auf den letzten Zentimetern.',
      her: open && !v.sawHer,
    };
  },
  einfahrt: (s, v) => {
    const da = s.gap < Infinity, ok = s.gap >= S.tor.good, note: Note = !da || !v.reacted ? 'glueck' : ok ? 'sauber' : 'knapp';
    return {
      note, werte: [['Wer durfte zuerst?', 'Du'], ['Abstand zum Auto', !da || s.gap > 9 ? 'viel' : `${sek(s.gap)} m`]],
      wie: note === 'glueck' ? 'Es hat nur zufällig gepasst.' : ok ? `Rechtzeitig gebremst. ${v.mann ? 'Er' : 'Sie'} ist zurück ins Tor.` : 'Gebremst, aber erst auf den letzten Zentimetern.',
      her: da && !v.sawHer,
    };
  },
  abbieger: (s, v) => {
    const yielded = s.rOut >= 0 && s.seen > 0, air = finalLuft(s), note: Note = !v.reacted && !yielded ? 'glueck' : air >= S.good ? 'sauber' : 'knapp';
    return {
      note, werte: [['Wer durfte zuerst?', 'Du'], ['Abstand zum Auto', air === Infinity ? 'viel' : `${air > 9 ? '9+' : sek(air)} s`]],
      wie: note === 'glueck' ? `Du hast nicht auf ${v.mann ? 'ihn' : 'sie'} reagiert. Es hat nur zufällig gepasst.` : v.looked ? 'Umgeschaut, gebremst, weiter.' : v.glanced ? 'Gebremst. Beim Umschauen war das Auto nicht zu sehen.' : 'Gebremst, ohne dich umzuschauen.',
      her: !v.sawHer && v.log.some((k) => k.going && k.turn && k.cs > sTurnStart + 5.6),
    };
  },
};

/** An den neuen Orten steht die Bewertung bei der Szene. Den Blickwechsel gibt es, wenn die Gefahr auch da war. */
function amOrt(f: Fahrt, v: Verlauf): Teil & { urteil?: string } {
  const s = v.log[v.log.length - 1], sz = szenario(f), t = sz.werte(s.o!, s, v);
  return { ...t, her: !!sz.blick && !v.sawHer && t.note !== 'ruhig' && s.o!.wahl !== 1 && (sz.filmt || (s.o!.los[sz.gefahr!] >= 0 && s.o!.nah < 15)) };
}
export function werte(f: Fahrt, v: Verlauf): Result {
  const r: Teil & { urteil?: string } = istOrt(f.kind) ? amOrt(f, v) : WERTUNG[f.kind as AltKind](v.log[v.log.length - 1], { ...v, mann: f.mann }), t = texte(f), regel = r.note === 'ruhig' ? {} : { rule: rule(t.regel, v.heute), zahl: t.zahl };
  return { note: r.note, werte: r.werte, urteil: r.urteil ?? URTEIL[r.note], wie: r.wie, ...regel, nochmal: r.note !== 'ruhig' && r.note !== 'sauber', her: r.her, er: !!t.er, knopf: t.knopf };
}
