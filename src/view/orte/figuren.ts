// Wer an den neuen Orten unterwegs ist. Ein Vorrat: Gleiche Figuren werden in der nächsten Szene wieder benutzt.
import * as THREE from 'three';
import type { Akteur } from '../../orte/motor';
import { Bag } from '../bag';
import { MIKA, type Outfit, YOU, makeRider, makeRoller, makeWalker } from '../bike';
import { addLights, makeCar, makeHerCar } from '../car';
import { DIM } from '../../sim/scene';
import { makeBahn, makeBus, makeLkw, makeRettung } from './fahrzeuge';
import { schein } from './bauen';

export const KLEID: Record<string, Outfit> = {
  mika: MIKA,
  gruen: { ...YOU, coat: 0x4a6a4a, dark: 0x385238, pack: 0x2f3a44, pocket: 0x26303a, helmet: 0xc8772d, tube: 0x6b2f2a, haar: 1, haarfarbe: 0x1d1715, haut: 0x6b4430 },
  blau: { ...YOU, coat: 0x3f6a86, dark: 0x30536a, pack: 0x7a4a3a, pocket: 0x643c30, helmet: 0xe8e6df, tube: 0x2a2d31, haarfarbe: 0x9a7442, haut: 0xe3b596 },
  grau: { ...YOU, coat: 0x8a8578, dark: 0x6d695f, pack: 0x35506b, pocket: 0x2a4056, helmet: 0x7d2d28, tube: 0x9aa39c, haar: 2, haarfarbe: 0xb98a4e, haut: 0xcf9c78 },
  samir: { ...YOU, coat: 0x35393e, dark: 0x282b2f, pack: 0xb8522f, pocket: 0x964224, helmet: 0x17191c, tube: 0x17191c, haar: 2, haarfarbe: 0x1d1715, haut: 0x94623f },
};
const licht = (c: number) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
/** Bremslicht und Fahrlicht auf dem Boden, für Autos, die beides noch nicht haben. */
function autoLicht(o: any, L: number, w: number) {
  const s = new THREE.Group(); for (const e of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.04), licht(0xff2f22)); m.position.set(e * (w - 0.15), 0.87, L - 0.03); s.add(m); } s.visible = false; o.add(s); return s;
}
export const strahl = (L: number, b = 5, l = 11) => { const m = schein(b, l); m.position.set(0, 0.03, -L - l * 0.42); m.visible = false; return m; };

function hund() {
  const b = new Bag(1), f = 0x8a6238; b.blob(0.13, 0.14, 0.3, f, 0, 0.42, 0).blob(0.09, 0.1, 0.12, f, 0, 0.6, -0.36).blob(0.05, 0.05, 0.09, 0x6b4a2a, 0, 0.57, -0.48).rod([0, 0.46, -0.22], [0, 0.57, -0.33], 0.07, f, 10).rod([0, 0.48, 0.27], [0, 0.66, 0.42], 0.022, f, 8);
  for (const s of [-1, 1]) { b.rod([s * 0.08, 0.36, -0.2], [s * 0.08, 0, -0.2], 0.032, f, 8).rod([s * 0.08, 0.36, 0.2], [s * 0.08, 0, 0.2], 0.036, f, 8).blob(0.025, 0.07, 0.04, 0x5a3e24, s * 0.08, 0.64, -0.33); }
  return b.rod([0, 0.6, -0.26], [-0.32, 0.86, 0.5], 0.008, 0xb8432f, 6).mesh();
}

export function figur(a: Akteur, her: boolean): any {
  const c = KLEID[a.kleid ?? ''];
  if (her) { const o = makeHerCar(); o.navi.visible = false; o.strahl = strahl(2.2); o.outer.add(o.strahl); // Papa am Steuer, vom Rücksitz aus zu sehen
    o.papa = new Bag(1).blob(0.09, 0.12, 0.1, 0x2b1f1a, -0.37, 1.27, 0.12).blob(0.07, 0.08, 0.06, 0xb88767, -0.37, 1.18, 0.1).blob(0.24, 0.16, 0.13, 0x54606e, -0.37, 0.98, 0.16).mesh({ rough: 0.9 }); o.inside.add(o.papa);
    if (a.art === 'rettung') { o.remove(o.outer); o.outer.body.color.setHex(a.farbe!); o.outer = makeRettung(a.farbe!); addLights(o.outer, 'van'); o.outer.add(o.strahl); o.add(o.outer); o.blau = o.outer.blau; o.blink = new THREE.Group(); o.stop = autoLicht(o.outer, DIM.van.len / 2, DIM.van.wid / 2); } return o; }
  if (a.art === 'rettung') { const o = makeRettung(a.farbe!); addLights(o, 'van'); o.stop = autoLicht(o, DIM.van.len / 2, DIM.van.wid / 2); o.strahl = strahl(DIM.van.len / 2); o.add(o.strahl); return o; }
  if (a.art === 'bus' || a.art === 'lkw' || a.art === 'bahn') { const o = (a.art === 'bus' ? makeBus : a.art === 'lkw' ? makeLkw : makeBahn)(a.farbe!); o.strahl = strahl(a.art === 'bahn' ? 14 : a.art === 'bus' ? 6 : 4.7, 6, 13); o.aussen.add(o.strahl); return o; }
  if (a.art === 'auto' || a.art === 'kombi' || a.art === 'van') { const o = makeCar(a.art, a.farbe ?? 0x6b7680, true); addLights(o, a.art); o.stop = autoLicht(o, DIM[a.art].len / 2, DIM[a.art].wid / 2); o.strahl = strahl(DIM[a.art].len / 2); o.add(o.strahl); return o; }
  if (a.art === 'rad') return makeRider(c && a.kleid !== 'liegt' ? c : { ...YOU, tube: 0x3f6d8c }, a.kleid === 'liegt');
  if (a.art === 'roller') return makeRoller(c ?? MIKA);
  if (c) { const o = makeWalker(c.coat, false, c); if (a.kleid === 'samir') { const r = makeRoller(c); r.mensch.visible = false; r.position.set(-0.55, 0, 0.1); r.rotation.y = 0.12; o.add(r); } return o; }
  const o = makeWalker(a.kleid === 'polizei' ? 0x24304a : a.farbe ?? 0x5a5a5a, a.kleid === 'tasche');
  if (a.kleid === 'polizei') {
    o.kopf.add(new Bag(1).add(new THREE.CylinderGeometry(0.125, 0.105, 0.07, 22), 0xf0eee8, 0, 0.235, 0.01).add(new THREE.CylinderGeometry(0.108, 0.108, 0.035, 22), 0x24304a, 0, 0.19, 0.01).box(0.15, 0.012, 0.08, 0x111418, 0, 0.18, -0.11, 0.2).mesh({ rough: 0.6 }));
    o.add(new Bag(1).add(new THREE.CylinderGeometry(0.205, 0.205, 0.34, 20), 0xd8e02a, 0, 1.18, 0, 0, 0, 0, [1, 1, 0.7]).add(new THREE.CylinderGeometry(0.208, 0.208, 0.045, 20), 0xe9ecea, 0, 1.12, 0, 0, 0, 0, [1, 1, 0.71]).mesh({ rough: 0.7 }));
  }
  if (a.kleid === 'hund') { const h = hund(); h.position.set(0.52, 0, -0.55); o.add(h); o.hund = h; }
  return o;
}
/** Auf dem Boden sitzen: Beine nach vorn, eine Hand hinter dem Rücken, Kopf gesenkt. */
export function setz(o: any, t: number) {
  const [bl, br, al, ar] = o.glieder; bl.rotation.set(1.42, 0, 0.12); br.rotation.set(1.36, 0, -0.16); al.rotation.set(-0.62, 0, 0.12); ar.rotation.set(0.75 + Math.sin(t * 1.3) * 0.03, 0, -0.35); o.rotation.x = 0.1; o.rotation.z = 0; o.kopf.rotation.x = -0.3 + Math.sin(t * 0.9) * 0.03;
}
export const vergiss = (a: Akteur, her: boolean) => (her ? (a.art === 'rettung' ? 'her-rettung' : 'her') : `${a.art}|${a.farbe ?? ''}|${a.kleid ?? ''}`);
