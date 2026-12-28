// Alle Szenen an den neuen Orten. Eine neue kommt hier dazu, in scene.ts (Kind) und in wege.ts.
import { melde } from './motor';
import * as ampel from './ampel';
import * as kreisel from './kreisel';
import * as markt from './markt';
import * as schule from './schule';
import * as viertel from './viertel';

const { rechtsvor, viertelruhig, zuzweit, scooterruhig, links, licht, lichtan, party } = viertel;
const { zebra, markt: marktruhig, bus, busruhig, bahn, einebahn, hilfe } = markt;
const { lkw, lkwgerade, gruppe, gruen, jonas } = ampel;
export const BAUPLAENE = {
  rechtsvor, viertelruhig, zuzweit, scooterruhig, links, licht, lichtan, party, zebra, marktruhig, bus, busruhig, bahn, einebahn, hilfe, lkw, lkwgerade, gruppe, gruen, jonas,
  falsch: schule.falsch, handy: schule.handy, nachrichten: schule.nachrichten, kreisel: kreisel.kreisel, kreiselruhig: kreisel.kreiselruhig, samir: kreisel.samir,
};
melde(BAUPLAENE);
