// Bus, Lkw und Straßenbahn von außen und die Plätze, von denen aus man in den Blickwechseln schaut. Vorn ist −z.
import * as THREE from 'three';
import { MASS } from '../../orte/motor';
import { DIM } from '../../sim/scene';
import { Bag } from '../bag';
import { makeCar } from '../car';
import { blobShadow, sheet } from '../paint';
import { lichtkreis } from './bauen';

const DUNKEL = 0x17191c, GLAS = 0x10161c, CHROM = 0xb4babe;
const lack = (color: number) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.15 });
const lampe = (c: number) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const rad = (() => { let g: any; return (r: number, w: number) => { g ??= new Bag().add(new THREE.CylinderGeometry(1, 1, 1, 26), 0x131416, 0, 0, 0, 0, 0, Math.PI / 2).add(new THREE.CylinderGeometry(0.56, 0.56, 1.03, 20), 0x7d8286, 0, 0, 0, 0, 0, Math.PI / 2).add(new THREE.CylinderGeometry(0.2, 0.24, 1.12, 12), 0x5a6065, 0, 0, 0, 0, 0, Math.PI / 2).geometry(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })); m.scale.set(w, r, r); m.castShadow = true; return m; }; })();
let schatten: any;
const boden = (o: any, w: number, l: number) => { schatten ??= new THREE.MeshBasicMaterial({ map: blobShadow(), transparent: true, depthWrite: false, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.35, l * 1.1).rotateX(-Math.PI / 2), schatten); m.position.y = 0.014; o.add(m); };
const zeichen = (t: string) => sheet(512, 96, (g) => { g.fillStyle = '#0d0f0c'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#ffb52e'; g.font = '700 74px "Barlow Condensed", sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(t, 256, 52); }, false);
const tafel = (o: any, t: string, w: number, x: number, y: number, z: number, dreh = Math.PI) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.1875), new THREE.MeshBasicMaterial({ map: zeichen(t), toneMapped: false })); m.position.set(x, y, z); m.rotation.y = dreh; o.add(m); };
/** Blinker rechts und links, Bremslicht, Fahrlicht. */
function lichter(o: any, w: number, L: number, y: number, yh: number) {
  const g = (c: number, l: number[][]) => { const q = new THREE.Group(); for (const [x, h, z, a, b, d] of l) { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, d), lampe(c)); m.position.set(x, h, z); q.add(m); } o.add(q); return q; };
  const seite = (s: number) => g(0xffa21f, [[s * (w - 0.12), y, -L - 0.01, 0.2, 0.1, 0.05], [s * (w - 0.1), yh, L + 0.01, 0.16, 0.12, 0.05], [s * (w + 0.01), y + 0.25, -L + 1.1, 0.04, 0.09, 0.2]]);
  g(0xfff2d8, [-1, 1].map((s) => [s * (w - 0.42), y, -L - 0.015, 0.3, 0.13, 0.04])); g(0xa8221a, [-1, 1].map((s) => [s * (w - 0.1), yh - 0.2, L + 0.012, 0.15, 0.12, 0.04]));
  return { links: seite(-1), rechts: seite(1), stop: g(0xff2f22, [-1, 1].map((s) => [s * (w - 0.1), yh - 0.38, L + 0.014, 0.17, 0.16, 0.05])) };
}
const huelle = (o: any, b: Bag, mat: any) => { const g = b.geometry(), m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; o.add(m); return m; };
const scheibe = () => new THREE.MeshStandardMaterial({ color: GLAS, roughness: 0.07, metalness: 0.35, envMapIntensity: 1.5 });

/** Lenkrad, Anzeigen und Rahmen für die großen Kabinen. e: Augpunkt [rechts, hoch, vor als −z]. */
function fuehrerstand(e: number[], w: number, vorn: number, o: { holm?: number; offen?: boolean; pult: number; rad: boolean; dach: number }) {
  const g = new THREE.Group(), b = new Bag(1), leder = 0x24272b, weich = 0x353a3f, [x, y, z] = e;
  b.soft(w * 2 - 0.1, 0.42, 0.55, 0.08, leder, 0, o.pult - 0.2, vorn + 0.42).soft(w * 2 - 0.1, 0.05, 0.62, 0.02, weich, 0, o.pult + 0.02, vorn + 0.4).box(w * 2, 0.7, 0.08, leder, 0, o.pult - 0.6, vorn + 0.12);
  for (const s of [-1, 1]) b.rod([s * (w - 0.06), o.pult - 0.1, vorn + 0.05], [s * (w - 0.12), o.dach, vorn + 0.2], o.holm ?? 0.055, weich, 14).soft(0.1, s > 0 && o.offen ? 0.04 : 1.1, 1.7, 0.02, leder, s * (w - 0.02), s > 0 && o.offen ? o.pult - 1.2 : o.pult - 0.62, z + 0.1).rod([s * (w - 0.04), o.pult, z + 0.75], [s * (w - 0.1), o.dach, z + 0.75], 0.07, weich, 12);
  b.soft(w * 2, 0.16, 0.5, 0.05, weich, 0, o.dach + 0.04, vorn + 0.3).box(w * 2, 0.05, 2.4, 0x8b8a86, 0, o.dach + 0.12, z + 0.6).box(w * 2, 0.05, 2.6, 0x101214, 0, o.pult - 1.05, z + 0.2);
  b.soft(0.52, 0.2, 0.04, 0.02, 0x0c0e11, x, o.pult + 0.12, vorn + 0.52, -0.5);
  for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.07, 0.006, 6, 24), CHROM, x + s * 0.13, o.pult + 0.13, vorn + 0.55, -0.5);
  if (o.rad) {
    b.add(new THREE.TorusGeometry(0.24, 0.018, 12, 44), 0x141619, x, y - 0.47, z - 0.44, -0.95).soft(0.42, 0.04, 0.03, 0.012, 0x1e2125, x, y - 0.47, z - 0.44, -0.95).rod([x, y - 0.5, z - 0.42], [x, y - 0.95, z - 0.62], 0.04, 0x1e2125);
    for (const s of [-1, 1]) b.blob(0.05, 0.04, 0.06, 0xa87b5e, x + s * 0.235, y - 0.45, z - 0.42, 0.4).rod([x + s * 0.25, y - 0.47, z - 0.38], [x + s * 0.32, y - 0.62, z + 0.05], 0.045, 0x4a5a6a, 12, 0.06);
  } else b.rod([x - 0.24, o.pult + 0.02, vorn + 0.62], [x - 0.24, o.pult + 0.17, vorn + 0.6], 0.02, CHROM, 10).blob(0.045, 0.05, 0.045, 0x0e1012, x - 0.24, o.pult + 0.2, vorn + 0.6).blob(0.05, 0.05, 0.06, 0xa87b5e, x - 0.24, o.pult + 0.21, vorn + 0.63).rod([x - 0.24, o.pult + 0.18, vorn + 0.68], [x - 0.3, y - 0.6, z + 0.02], 0.045, 0x4a5a6a, 12, 0.06);
  g.add(b.mesh({ rough: 0.75, env: 0.45 })); g.visible = false; return g;
}

export function makeBus(farbe: number): any {
  const o = new THREE.Group(), aussen = new THREE.Group(), w = MASS.bus.wid / 2, L = 6, K = new Bag(1), G = new Bag(), d = new Bag();
  K.soft(w * 2, 1.02, 12, 0.12, 0xffffff, 0, 0.82, 0).soft(w * 2, 0.55, 12, 0.14, 0xffffff, 0, 2.86, 0);
  for (const z of [-5.86, -3.0, -1.55, 0, 1.55, 3.1, 4.6, 5.88]) for (const s of [-1, 1]) K.box(0.05, 1.5, z < -5 || z > 5 ? 0.16 : 0.09, 0xffffff, s * (w - 0.03), 1.95, z);
  G.soft(w * 2 - 0.04, 1.42, 11.88, 0.08, 0, 0, 1.95, 0);
  d.box(w * 2 - 0.2, 0.3, 11.6, DUNKEL, 0, 0.32, 0).soft(w * 1.7, 0.25, 0.06, 0.02, DUNKEL, 0, 0.5, -L - 0.01).soft(0.5, 0.11, 0.03, 0.01, 0xe9e9e4, 0, 0.5, -L - 0.03).soft(0.5, 0.11, 0.03, 0.01, 0xe9e9e4, 0, 0.62, L + 0.02);
  for (const z of [-4.75, 0.35]) d.box(0.03, 2.05, 1.25, 0x1d2329, w, 1.45, z).box(0.04, 2.05, 0.04, 0x565c61, w + 0.005, 1.45, z).box(0.04, 0.06, 1.35, 0x565c61, w + 0.005, 2.5, z);
  for (const s of [-1, 1]) { d.soft(0.12, 0.42, 0.18, 0.04, DUNKEL, s * (w + 0.2), 2.2, -L - 0.18).rod([s * (w - 0.1), 2.75, -L], [s * (w + 0.2), 2.5, -L - 0.18], 0.025, DUNKEL); for (const z of [-3.3, 2.6]) d.add(new THREE.CylinderGeometry(0.58, 0.58, 0.1, 24), 0x0b0c0d, s * (w - 0.03), 0.52, z, 0, 0, Math.PI / 2); }
  const mat = lack(farbe); huelle(aussen, K, mat); huelle(aussen, G, scheibe()); aussen.add(d.mesh({ rough: 0.6 }));
  const raeder = [-3.3, 2.6].flatMap((z) => [-1, 1].map((s) => { const m = rad(0.48, 0.28); m.position.set(s * (w - 0.12), 0.48, z); aussen.add(m); return m; }));
  tafel(aussen, '9  AM SEE', 1.7, 0, 2.86, -L - 0.012); tafel(aussen, '9', 0.6, 0.6, 2.86, L + 0.012, 0); boden(aussen, w * 2, 12);
  const innen = fuehrerstand([-0.62, 2.1, -5.3], w, -L, { holm: 0.001, pult: 1.35, rad: true, dach: 2.75 });
  /** Der Holm links vorn: breit genug, um ein Rad zu verdecken. */
  const holm = new THREE.Mesh(new Bag(1).soft(0.17, 1.55, 0.13, 0.04, 0x353a3f, 0, 0, 0).geometry(), new THREE.MeshStandardMaterial({ color: 0x353a3f, roughness: 0.8 })); innen.add(holm);
  const l = lichter(aussen, w, L, 0.78, 1.5); o.add(aussen, innen);
  return Object.assign(o, { body: mat, aussen, innen, holm, ...l, roll: (s: number) => { for (const r of raeder) r.rotation.x = -s / 0.48; } });
}

export function makeLkw(farbe: number): any {
  const o = new THREE.Group(), aussen = new THREE.Group(), w = MASS.lkw.wid / 2, L = 4.7, K = new Bag(1), G = new Bag(), d = new Bag(1), kasten = new Bag(1);
  // Fahrerhaus
  K.soft(w * 2 - 0.06, 1.15, 1.95, 0.12, 0xffffff, 0, 1.22, -L + 0.98).soft(w * 2 - 0.12, 0.5, 1.8, 0.14, 0xffffff, 0, 2.98, -L + 1.05);
  for (const s of [-1, 1]) K.rod([s * (w - 0.1), 1.75, -L + 0.08], [s * (w - 0.16), 2.85, -L + 0.22], 0.06, 0xffffff).box(0.06, 1.2, 0.5, 0xffffff, s * (w - 0.07), 2.3, -L + 1.7);
  G.soft(w * 2 - 0.16, 1.1, 1.75, 0.08, 0, 0, 2.3, -L + 1.02);
  d.soft(w * 1.7, 0.5, 0.06, 0.03, DUNKEL, 0, 1.15, -L - 0.005).soft(w * 2 - 0.1, 0.34, 0.16, 0.05, DUNKEL, 0, 0.56, -L + 0.02).box(0.9, 0.35, 8.6, 0x24272a, 0, 0.72, 0.2).box(0.5, 0.11, 0.03, 0xe9e9e4, 0, 0.56, -L - 0.07);
  for (const s of [-1, 1]) {
    d.soft(0.1, 0.62, 0.24, 0.04, DUNKEL, s * (w + 0.2), 2.35, -L + 0.02).rod([s * (w - 0.1), 2.8, -L + 0.2], [s * (w + 0.2), 2.72, -L + 0.02], 0.022, DUNKEL).rod([s * (w - 0.1), 1.95, -L + 0.2], [s * (w + 0.2), 2.02, -L + 0.02], 0.022, DUNKEL);
    d.box(0.05, 0.38, 3.4, 0xb9bdbf, s * (w - 0.04), 0.72, -0.35).box(0.05, 0.03, 3.4, 0x7d8286, s * (w - 0.02), 0.72, -0.35);  // Unterfahrschutz
    d.box(0.02, 0.05, 6.8, 0xc7352a, s * (w + 0.002), 1.16, 1.15); for (const z of [-3.3, 1.9]) d.add(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 24, 1, false, -Math.PI / 2, Math.PI), 0x0b0c0d, s * (w - 0.08), 0.56, z, 0, 0, Math.PI / 2);
  }
  kasten.soft(w * 2, 2.75, 7.05, 0.04, 0xe8e6df, 0, 2.48, 1.17).box(w * 2 + 0.02, 0.08, 7.07, 0x9aa0a3, 0, 1.12, 1.17).box(0.04, 2.6, 0.02, 0x8d9296, 0, 2.48, L + 0.01);
  const mat = lack(farbe); huelle(aussen, K, mat); huelle(aussen, G, scheibe()); aussen.add(d.mesh({ rough: 0.6 }), kasten.mesh({ rough: 0.55 }));
  const plane = sheet(512, 200, (g) => { g.clearRect(0, 0, 512, 200); g.fillStyle = '#2f5a52'; g.font = '700 92px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.fillText('Obst vom See', 256, 120); g.fillStyle = '#c8772d'; g.fillRect(40, 146, 432, 8); }, false);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.95), new THREE.MeshStandardMaterial({ map: plane, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(s * (w + 0.006), 2.6, 1.2); m.rotation.y = s * Math.PI / 2; aussen.add(m); }
  const raeder = [-3.3, 1.9].flatMap((z) => [-1, 1].map((s) => { const m = rad(0.5, z > 0 ? 0.5 : 0.3); m.position.set(s * (w - (z > 0 ? 0.28 : 0.18)), 0.5, z); aussen.add(m); return m; })); boden(aussen, w * 2, 9.4);
  const innen = fuehrerstand([-0.62, 2.55, -3.6], w, -L, { offen: true, pult: 1.85, rad: true, dach: 3.05 });
  // Rechte Tür mit Spiegel. Sie wird im Nachblick durchsichtig.
  const tuer = new THREE.Mesh(new Bag(1).soft(0.1, 1.3, 1.6, 0.04, 0x24272b, w - 0.02, 1.28, -3.6).soft(0.1, 0.06, 1.6, 0.02, 0x353a3f, w - 0.03, 1.94, -3.6).geometry(), new THREE.MeshStandardMaterial({ color: 0x2c3035, roughness: 0.8, transparent: true })); innen.add(tuer);
  innen.add(new Bag(1).soft(0.3, 0.52, 0.07, 0.04, DUNKEL, w + 0.24, 2.42, -4.55, 0, -0.5).rod([w - 0.05, 2.75, -4.5], [w + 0.2, 2.62, -4.5], 0.02, DUNKEL).mesh({ rough: 0.6 }));
  const glas = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.45), new THREE.MeshBasicMaterial({ color: 0xffffff })); glas.position.set(w + 0.24 - Math.sin(0.5) * 0.04, 2.42, -4.55 + Math.cos(0.5) * 0.04); glas.rotation.y = -0.5; innen.add(glas);
  const l = lichter(aussen, w, L, 0.86, 1.15); o.add(aussen, innen);
  return Object.assign(o, { body: mat, aussen, innen, tuer, glas, ...l, roll: (s: number) => { for (const r of raeder) r.rotation.x = -s / 0.5; } });
}

export function makeBahn(farbe: number): any {
  const o = new THREE.Group(), aussen = new THREE.Group(), w = MASS.bahn.wid / 2, L = 14, K = new Bag(1), G = new Bag(), d = new Bag();
  for (const [z, l] of [[-9.5, 9], [0, 9.2], [9.5, 9]]) { K.soft(w * 2, 1.0, l, 0.14, 0xffffff, 0, 0.86, z).soft(w * 2, 0.42, l, 0.14, 0xffffff, 0, 3.05, z); G.soft(w * 2 - 0.05, 1.72, l - 0.1, 0.1, 0, 0, 2.1, z); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) K.box(0.05, 1.6, 0.12, 0xffffff, s * (w - 0.04), 2.1, z + i * 1.9); }
  for (const z of [-4.8, 4.8]) d.soft(w * 1.86, 2.7, 0.55, 0.06, 0x2b2f33, 0, 1.85, z);
  d.box(w * 1.7, 0.4, 26.5, DUNKEL, 0, 0.3, 0).rod([0, 3.3, 1], [0, 4.4, 0.1], 0.035, DUNKEL).rod([0, 4.4, 0.1], [0, 5.35, 1.0], 0.03, DUNKEL).box(1.5, 0.04, 0.08, DUNKEL, 0, 5.38, 1.0);
  for (const e of [-1, 1]) { K.soft(w * 1.9, 1.05, 0.7, 0.2, 0xffffff, 0, 0.88, e * (L - 0.33)); d.soft(1.2, 0.2, 0.06, 0.03, DUNKEL, 0, 0.42, e * (L + 0.01)); for (const z of [-9.5, 0.2, 9.5]) d.box(0.03, 2.1, 1.3, 0x1a2026, e * w, 1.5, z).box(0.035, 2.1, 0.04, 0x565c61, e * (w + 0.002), 1.5, z); }
  const mat = lack(farbe); huelle(aussen, K, mat); huelle(aussen, G, scheibe()); aussen.add(d.mesh({ rough: 0.6 })); tafel(aussen, '4  BAHNHOF', 1.6, 0, 3.05, -L - 0.012); boden(aussen, w * 2, 28);
  const innen = fuehrerstand([0, 1.95, -12.7], w, -L, { pult: 1.5, rad: false, dach: 2.75 }), l = lichter(aussen, w, L, 0.95, 1.5); o.add(aussen, innen);
  return Object.assign(o, { body: mat, aussen, innen, ...l, roll: () => {} });
}

/** Rettungswagen: ein Lieferwagen mit Aufbau, Streifen und Blaulicht. blau(t) lässt es blitzen. */
export function makeRettung(farbe: number): any {
  const o = makeCar('van', farbe, true), w = DIM.van.wid / 2, d = new Bag(1), L = DIM.van.len / 2;
  d.soft(w * 2 - 0.02, 0.5, 3.5, 0.06, farbe, 0, 2.42, 0.98).soft(w * 2 - 0.3, 0.12, 0.42, 0.04, 0xe9e7e0, 0, 2.52, -0.95);
  for (const s of [-1, 1]) d.box(0.012, 0.2, L * 2 - 0.5, 0xc7352a, s * (w + 0.006), 0.95, 0.05).box(0.012, 0.07, L * 2 - 0.5, 0xd8e02a, s * (w + 0.006), 1.1, 0.05);
  o.add(d.mesh({ rough: 0.5 }));
  const wort = sheet(512, 96, (g) => { g.clearRect(0, 0, 512, 96); g.fillStyle = '#c7352a'; g.font = '700 74px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RETTUNGSDIENST', 256, 52, 490); }, false), schrift = new THREE.MeshStandardMaterial({ map: wort, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.43), schrift); m.position.set(s * (w + 0.004), 2.42, 1.0); m.rotation.y = s * Math.PI / 2; o.add(m); }
  const blau = [[-0.62, -0.95], [0.62, -0.95], [-0.8, 2.6], [0.8, 2.6]].map(([x, z], i) => {
    const g = new THREE.Group(), vorn = i < 2, m = new THREE.Mesh(new THREE.BoxGeometry(vorn ? 0.46 : 0.2, 0.15, 0.24), new THREE.MeshBasicMaterial({ color: 0x4a8cff, toneMapped: false })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: lichtkreis(), color: 0x3a78ff, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    h.scale.setScalar(2.3); g.add(m, h); g.position.set(x, vorn ? 2.64 : 2.74, z); const aus = new THREE.Mesh(m.geometry, new THREE.MeshStandardMaterial({ color: 0x1c3f86, roughness: 0.3 })); aus.position.copy(g.position); o.add(aus, g); return g;
  });
  return Object.assign(o, { blau: (t: number, an = true) => blau.forEach((g, i) => { const k = (t * 2.2 + (i % 2) * 0.5) % 1; g.visible = an && (k < 0.12 || (k > 0.2 && k < 0.32)); }) });
}
