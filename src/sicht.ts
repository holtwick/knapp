// Der Blickwechsel: von wo bis wo dieselben Sekunden aus ihren Augen laufen und was dabei zu lesen ist.
import { SCENE as S, type AltKind, type Kind } from './sim/scene';
import { istOrt, szenario, wo, ich } from './orte/motor';
import { type State, DT, carAt, mannX, nearCar, roadSees, sTurnStart, torFrei, you } from './sim/world';

export interface Sicht {
  /** Letztes Bild. stopp: gleich kracht es, sonst ging es gut aus. */
  bis(log: State[], stopp: boolean): number;
  von(log: State[], bis: number): number;
  /** Ihr eigener Maßstab für Tempo und Untertitel (Sekunden oder Meter). */
  mass(s: State, ziel: State): number;
  /** Wie schnell es an dieser Stelle läuft. 1 = echtes Tempo. */
  tempo(m: number): number;
  zeilen(ziel: State): [number, string][];
  /** Wann die Tür aufgeht oder das Auto losrollt. Danach richtet sich die Kamera. */
  los?(ziel: State): number;
  /** Nach dem Umdrehen erst die Mauer, dann wird sie durchsichtig. Das braucht etwas länger. */
  mauer?: boolean;
  /** Hat sie vorher Mika gesehen? Dann sagt sie das auch. */
  mika(ziel: State): boolean;
}
const erstes = (log: State[], f: (s: State) => boolean) => Math.max(0, log.findIndex(f));
const letztes = (log: State[]) => log.length - 1;

/** Am Steuer, rechts ab: gut 45 Meter vor dem Abbiegen, aber nie bei einem anderen Auto. */
const abbieger: Sicht = {
  bis: (log, stopp) => (stopp ? letztes(log) : erstes(log, (s) => s.going && s.turn && s.cs > sTurnStart + 5.6)),
  von: (log, bis) => { let i = bis; const n = log[bis].n; while (i > 0 && log[i - 1].going && log[i - 1].n === n && log[i - 1].cs > sTurnStart - 45) i--; return i; },
  mass: (s) => s.cs - sTurnStart, tempo: (m) => (m > -22 ? 0.72 : 0.95),
  mika: (z) => z.my > 2 && z.my < 18,  // Hat sie gerade noch Mika durchgelassen?
  zeilen: (z) => (abbieger.mika(z) ? [[-17, 'Spiegel. Niemand.'], [-8, 'Ein Rad. Durchlassen.'], [1.2, 'Und rechts rein.']] : [[-17, 'Spiegel. Niemand.'], [-8, 'Rechts rein.']]),
};
const tuer: Sicht = {
  bis: (log, stopp) => (stopp ? letztes(log) : erstes(log, (s) => s.da >= 1)),
  von: (log) => { const auf = log[letztes(log)].oAt; return erstes(log, (s) => s.t >= auf - 5); },
  mass: (s, z) => s.t - z.oAt, tempo: (m) => (m > -1.7 ? 0.6 : 0.95), mika: () => true,
  zeilen: () => [[-2.5, '„Ich spring hier raus.“'], [-0.95, 'Ein Rad. Vorbei.'], [0, 'Tür auf.']],
};
/** Zu Fuß: ein Moment, in dem sie kurz vor der Lücke ist und dich nicht sehen kann. */
export const verdeckt = (log: State[]) => log.findIndex((s) => s.going && Math.abs(carAt(s).y - (S.fuss.gapY - 11)) < 0.3 && !roadSees(s, 0) && you(s).x < 6);
const luecke: Sicht = {
  bis: (log, stopp) => (stopp ? Math.max(0, letztes(log) - 0.5 / DT) : verdeckt(log)),
  von: (log, bis) => Math.max(erstes(log, (s) => s.going && s.n === log[bis].n), bis - 6 / DT),
  mass: (s, z) => s.t - z.t, tempo: () => 0.85, mika: () => false,
  zeilen: () => [[-3.4, 'Freie Straße.'], [-1.9, 'Drüben wartet jemand.']],
};
/** Rückwärts aus dem Tor: bis zu dem Moment, in dem sie zum ersten Mal um die Mauer schauen könnte. */
const einfahrt: Sicht = {
  bis: (log) => { const i = log.findIndex((s) => s.tAt >= 0 && torFrei(s)); return i < 0 ? letztes(log) : Math.max(0, i - 1); },
  von: (log) => { const los = log[letztes(log)].tAt; return erstes(log, (s) => s.t >= los - 2.1); },
  mass: (s, z) => s.t - z.t, tempo: () => 0.62, mika: () => false, los: (z) => z.tAt, mauer: true,
  zeilen: () => [[-4.3, 'Rückwärtsgang rein.'], [-2.5, 'Hinten frei.'], [-1.3, 'Ein Rad. Gleich vorbei.']],
};
/** Der Mann an der Haustür: Er schaut auf den Schlüssel, nicht nach links. */
const gehweg: Sicht = {
  bis: (log, stopp) => (stopp ? Math.max(0, letztes(log) - 0.25 / DT) : erstes(log, (s) => s.tAt >= 0 && mannX(s.mw) < 9.5)),
  von: (log) => { const los = log[letztes(log)].tAt; return erstes(log, (s) => s.t >= los - 3.4); },
  mass: (s, z) => s.t - z.tAt, tempo: (m) => (m > -0.2 ? 0.5 : 0.8), mika: () => false, los: (z) => z.tAt,
  zeilen: () => [[-3.2, 'Schlüssel. Handy. Tasche.'], [-0.5, 'Tür auf.'], [0.8, 'Wo hab ich geparkt?']],
};
/** An den neuen Orten: Die letzten Sekunden vor dem Stopp. Ging es gut aus, der Moment, in dem ihr euch am nächsten wart. */
const ort: Sicht = {
  bis: (log, stopp) => {
    const s = log[letztes(log)], sz = szenario(s), n = Math.round((sz.blick?.nachher ?? 0) / DT); if (stopp || sz.filmt || sz.gefahr === undefined) return Math.max(0, letztes(log) - n);
    let b = letztes(log), d = 1e9; log.forEach((k, i) => { if (k.o!.los[sz.gefahr!] < 0) return; const p = wo(k, sz.gefahr!), m = ich(k), e = Math.hypot(p.x - m.x, p.y - m.y); if (e < d) { d = e; b = i; } }); return Math.max(0, b - n);
  },
  von: (log, bis) => Math.max(0, bis - Math.round(szenario(log[bis]).blick!.dauer / DT)),
  mass: (s, z) => s.t - z.t, tempo: () => 0.8, zeilen: (z) => szenario(z).blick!.zeilen, mika: (z) => szenario(z).blick!.mika?.(z.o!) ?? false,
};
const ALT: Record<AltKind, Sicht> = { abbieger, einfahrt, ruhig: abbieger, tuer, luecke, frei: luecke, gehweg, roller: gehweg };
export const sichtVon = (f: { kind: Kind; spot: number }): Sicht => { if (!istOrt(f.kind)) return ALT[f.kind as AltKind]; const b = szenario(f).blick!; return { ...ort, tempo: () => b.tempo ?? 0.8, mauer: !!b.nach.glas }; };
/** Zu Fuß: in welchem der beiden Autos sie sitzt. */
export const inAuto = (log: State[], stopp: boolean) => nearCar(log[stopp ? letztes(log) : verdeckt(log)]);
