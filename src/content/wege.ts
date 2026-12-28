// Die Wege auf dem Stadtplan: welche Strecken sie haben, was man auf ihnen schaffen kann und was das freischaltet.
import type { Kind } from '../sim/scene';
import type { Fahrt } from './fahrten';

export type WegId = 'schule' | 'training' | 'kino' | 'finale';
export type Licht = 'morgen' | 'mittag' | 'nachmittag' | 'abend' | 'regen' | 'nacht';
export interface Weg { id: WegId; name: string; ziel: string; tag: string; um: [number, number]; licht: Licht; strecken: number; braucht?: WegId }

export const SPULEN = 3;
export const WEGE: Weg[] = [
  { id: 'schule', name: 'Zur Schule', ziel: 'Schule', tag: 'Mo', um: [7, 42], licht: 'morgen', strecken: 4 },
  { id: 'training', name: 'Zum Training', ziel: 'Sportplatz', tag: 'Mi', um: [16, 20], licht: 'nachmittag', strecken: 5, braucht: 'schule' },
  { id: 'kino', name: 'Ins Kino', ziel: 'Kino', tag: 'Sa', um: [17, 35], licht: 'abend', strecken: 6, braucht: 'training' },
  { id: 'finale', name: 'Der ganze Schulweg', ziel: 'Schule', tag: 'Mo', um: [7, 42], licht: 'morgen', strecken: 5, braucht: 'kino' },
];
export const ZIELE = ['Angekommen', 'Ohne Zurückspulen', 'Alles sauber'] as const;
export const uhr = (w: Weg, i = 0) => { const m = w.um[1] + i * 2; return `${w.tag} ${w.um[0] + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

/** Welche Strecken zu welchem Weg passen. Licht und Wetter wechseln unterwegs nicht, deshalb hat jeder Weg seine eigenen. */
interface Topf { roll: Kind[]; fuss: Kind[]; ruhig: Kind[]; ruhigFuss: Kind[]; schluss?: Kind[] }
const RAD_GEFAHR: Kind[] = ['tuer', 'abbieger', 'einfahrt'];
export const TOEPFE: Record<Exclude<WegId, 'finale'>, Topf> = {
  schule: { roll: [...RAD_GEFAHR, 'gehweg', 'rechtsvor', 'lkw', 'zebra', 'handy', 'schild', 'stopp'], ruhig: ['ruhig', 'roller', 'viertelruhig', 'schildfrei', 'stoppfrei', 'lkwgerade', 'marktruhig', 'nachrichten'], fuss: ['luecke', 'bahn'], ruhigFuss: ['frei', 'einebahn'] },
  training: { roll: ['tuer', 'einfahrt', 'gehweg', 'zuzweit', 'links', 'gruppe', 'falsch', 'kreisel', 'samir', 'blaulicht', 'pfeil'], ruhig: ['scooterruhig', 'gruen', 'kreiselruhig', 'ruhig', 'sirenefern', 'pfeilfrei'], fuss: ['bus', 'hilfe', 'luecke'], ruhigFuss: ['busruhig', 'frei'] },
  kino: { roll: ['tuer', 'abbieger', 'einfahrt', 'gehweg', 'rechtsvor', 'gruppe', 'lkw', 'schild', 'blaulicht'], ruhig: ['ruhig', 'roller', 'viertelruhig', 'gruen', 'schildfrei', 'sirenefern'], fuss: ['luecke', 'bus', 'bahn'], ruhigFuss: ['frei', 'busruhig', 'einebahn'], schluss: ['licht', 'party', 'lichtan'] },
};
/** Der letzte Montag: fünf Stellen aus dem ganzen Spiel, an verschiedenen Orten. */
export const FINALE: Kind[][] = [['tuer', 'abbieger', 'einfahrt'], ['rechtsvor', 'schild', 'stopp'], ['lkw', 'gruppe', 'blaulicht', 'pfeil'], ['zebra', 'bus', 'bahn'], ['gehweg', 'handy', 'luecke', 'kreisel']];

/** Was auf einem Weg passiert. Beim allerersten Mal steht die Reihenfolge fest, danach mischt der Zufall. */
export function ablauf(id: WegId, erstes: boolean, zufall: () => number = Math.random): Fahrt[] {
  const pick = <T>(a: T[]) => a[Math.min(a.length - 1, Math.floor(zufall() * a.length))];
  const misch = <T>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const k = Math.min(i, Math.floor(zufall() * (i + 1))); [b[i], b[k]] = [b[k], b[i]]; } return b; };
  let arten: Kind[];
  if (id === 'finale') arten = misch(FINALE.map(pick));
  else if (id === 'schule' && erstes) arten = ['tuer', 'ruhig', 'abbieger', 'luecke'];
  else {
    // Ungefähr jede vierte Strecke geht einfach gut aus, eine davon ist zu Fuß.
    const T = TOEPFE[id], n = WEGE.find((w) => w.id === id)!.strecken - (T.schluss ? 1 : 0), fussRuhig = zufall() < 0.3, ruhig = fussRuhig && n < 5 ? 0 : 1;
    arten = misch([...misch(T.roll).slice(0, n - 1 - ruhig), ...misch(T.ruhig).slice(0, ruhig), pick(fussRuhig ? T.ruhigFuss : T.fuss)]);
    if (T.schluss) arten.push(pick(T.schluss));
  }
  let vor = -1;
  return arten.map((kind) => ({ kind, spot: (vor = pick([0, 1, 2].filter((s) => s !== vor))) }));
}

/** Gefahren mit Rad und Scooter. */
export const ROLLEND: Kind[] = [...RAD_GEFAHR, 'gehweg', 'rechtsvor', 'zebra', 'links', 'gruppe', 'schild', 'stopp', 'blaulicht'];
/** Ein Duell: beide bekommen dieselben drei Gefahren, jeweils in eigener Reihenfolge. mit: welche beiden Gefahren mit Rad oder Scooter. */
export const duellPaar = (zufall: () => number = Math.random): Kind[] => { const a = [...ROLLEND]; while (a.length > 2) a.splice(Math.min(a.length - 1, Math.floor(zufall() * a.length)), 1); return a; };
export const duell = (mit: Kind[], zufall: () => number = Math.random): Fahrt[] => {
  const a: Kind[] = [...mit, 'luecke'], i = Math.min(5, Math.floor(zufall() * 6)), [x] = a.splice(i % 3, 1);
  return [x, ...(i < 3 ? a : a.reverse())].map((kind) => ({ kind, spot: Math.min(2, Math.floor(zufall() * 3)) }));
};

/** Reihenfolge in der Galerie: erst die Gefahren, dann die ruhigen Fahrten. */
export const reihe = (alle: Kind[]) => [...alle].sort((a, b) => Number(SZENEN[a].bild === 'ruhig') - Number(SZENEN[b].bild === 'ruhig'));
/** Namen für Galerie und Ankunft. Verraten erst etwas, wenn man die Stelle kennt. */
export const SZENEN: Record<Kind, { name: string; bild: 'gefahr' | 'ruhig' }> = {
  tuer: { name: 'Die Autotür', bild: 'gefahr' }, abbieger: { name: 'Rechts ab', bild: 'gefahr' }, luecke: { name: 'Zwischen Lieferwagen', bild: 'gefahr' },
  einfahrt: { name: 'Aus der Einfahrt', bild: 'gefahr' },
  gehweg: { name: 'Über den Gehweg', bild: 'gefahr' }, roller: { name: 'Radweg dicht', bild: 'ruhig' },
  ruhig: { name: 'Sie wartet', bild: 'ruhig' }, frei: { name: 'Freie Straße', bild: 'ruhig' },
  rechtsvor: { name: 'Von rechts', bild: 'gefahr' }, zuzweit: { name: 'Zu zweit', bild: 'gefahr' }, links: { name: 'Links ab', bild: 'gefahr' }, lkw: { name: 'Neben dem Lkw', bild: 'gefahr' }, gruppe: { name: 'Die Fünfte', bild: 'gefahr' },
  zebra: { name: 'Zebrastreifen', bild: 'gefahr' }, bus: { name: 'Zum Bus', bild: 'gefahr' }, bahn: { name: 'Die zweite Bahn', bild: 'gefahr' }, falsch: { name: 'Falsche Seite', bild: 'gefahr' }, handy: { name: 'Drei Nachrichten', bild: 'gefahr' },
  kreisel: { name: 'Im Kreis', bild: 'gefahr' }, samir: { name: 'Samiras Scooter', bild: 'gefahr' }, licht: { name: 'Ohne Licht', bild: 'gefahr' }, party: { name: 'Nach der Party', bild: 'gefahr' }, hilfe: { name: 'Es hat gekracht', bild: 'gefahr' }, jonas: { name: 'Jonas', bild: 'gefahr' },
  schild: { name: 'Anderes Schild', bild: 'gefahr' }, stopp: { name: 'Stoppschild', bild: 'gefahr' }, blaulicht: { name: 'Sirene bei Grün', bild: 'gefahr' }, pfeil: { name: 'Grüner Pfeil', bild: 'gefahr' },
  schildfrei: { name: 'Zweimal Vorfahrt', bild: 'ruhig' }, stoppfrei: { name: 'Hinter der Hecke nichts', bild: 'ruhig' }, sirenefern: { name: 'Zwei Straßen weiter', bild: 'ruhig' }, pfeilfrei: { name: 'Rechts herum', bild: 'ruhig' },
  viertelruhig: { name: 'Von links', bild: 'ruhig' }, scooterruhig: { name: 'Durchs Viertel', bild: 'ruhig' }, lkwgerade: { name: 'Lkw geradeaus', bild: 'ruhig' }, gruen: { name: 'Alle fünf', bild: 'ruhig' }, marktruhig: { name: 'Einer geht rüber', bild: 'ruhig' },
  busruhig: { name: 'Bus wartet', bild: 'ruhig' }, einebahn: { name: 'Eine Bahn', bild: 'ruhig' }, nachrichten: { name: 'Nichts Eiliges', bild: 'ruhig' }, kreiselruhig: { name: 'Bus bleibt stehen', bild: 'ruhig' }, lichtan: { name: 'Mit Licht', bild: 'ruhig' },
};
