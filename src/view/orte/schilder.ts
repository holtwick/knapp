// Verkehrszeichen, die nur in einzelnen Szenen stehen. Vorn das Zeichen, hinten graues Blech in derselben Form.
import * as THREE from 'three';
import type { Linie, Schild } from '../../orte/motor';
import { Bag } from '../bag';
import { sheet } from '../paint';

type G = CanvasRenderingContext2D;
const ROT = '#c1121c', WEISS = '#f4f3ee', SCHWARZ = '#16181a', GELB = '#f7b500';
const eck = (g: G, p: number[][], c: string) => { g.fillStyle = c; g.beginPath(); for (const [x, y] of p) g.lineTo(x, y); g.closePath(); g.fill(); };
const unten = [[10, 24], [246, 24], [128, 230]], oben = [[10, 232], [246, 232], [128, 26]], raute = [[128, 6], [250, 128], [128, 250], [6, 128]];
const acht = (r: number) => Array.from({ length: 8 }, (_, i) => [128 + Math.cos((i + 0.5) * Math.PI / 4) * r, 128 + Math.sin((i + 0.5) * Math.PI / 4) * r]);
/** Dieselbe Form, um den Schwerpunkt verkleinert. */
const klein = (p: number[][], k: number) => { const x = p.reduce((a, q) => a + q[0], 0) / p.length, y = p.reduce((a, q) => a + q[1], 0) / p.length; return p.map((q) => [x + (q[0] - x) * k, y + (q[1] - y) * k]); };
const FORM: Record<Schild['nr'], number[][]> = { 205: unten, 206: acht(126), 301: oben, 306: raute, 721: [[4, 4], [252, 4], [252, 252], [4, 252]] };
const MALE: Record<Schild['nr'], (g: G) => void> = {
  205: (g) => { eck(g, unten, ROT); eck(g, klein(unten, 0.6), WEISS); },
  206: (g) => { eck(g, acht(126), WEISS); eck(g, acht(118), ROT); g.fillStyle = WEISS; g.font = '700 98px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 128, 134, 196); },
  301: (g) => { eck(g, oben, ROT); eck(g, klein(oben, 0.68), WEISS); eck(g, [[128, 100], [146, 136], [136, 136], [136, 206], [120, 206], [120, 136], [110, 136]], SCHWARZ); g.fillStyle = SCHWARZ; g.fillRect(98, 160, 60, 9); },
  306: (g) => { eck(g, raute, SCHWARZ); eck(g, klein(raute, 0.97), WEISS); eck(g, klein(raute, 0.68), SCHWARZ); eck(g, klein(raute, 0.65), GELB); },
  721: (g) => {
    g.fillStyle = WEISS; g.fillRect(4, 4, 248, 248); g.fillStyle = '#0c0d0f'; g.fillRect(12, 12, 232, 232); eck(g, [[40, 68], [140, 68], [140, 36], [216, 86], [140, 136], [140, 104], [40, 104]], '#25b45a');
    g.strokeStyle = WEISS; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; for (const x of [86, 172]) { g.beginPath(); g.arc(x, 198, 25, 0, 7); g.stroke(); } g.beginPath(); for (const [x, y] of [[86, 198], [104, 164], [150, 164], [172, 198]]) g.lineTo(x, y); g.stroke(); g.beginPath(); g.moveTo(104, 164); g.lineTo(127, 198); g.lineTo(150, 164); g.stroke(); g.beginPath(); g.moveTo(94, 156); g.lineTo(112, 156); g.moveTo(150, 164); g.lineTo(146, 150); g.lineTo(162, 150); g.stroke();
  },
};
const stoff = new Map<string, any>();
const mat = (nr: Schild['nr'], hinten: boolean) => {
  const k = nr + hinten; let m = stoff.get(k);
  if (!m) stoff.set(k, (m = new THREE.MeshStandardMaterial({ map: sheet(256, 256, (g) => (hinten ? eck(g, FORM[nr], '#8d9396') : MALE[nr](g)), false), roughness: 0.55, metalness: hinten ? 0.3 : 0, alphaTest: 0.5, side: hinten ? THREE.BackSide : THREE.FrontSide })));
  return m;
};
let weiss: any;
const GROSS = 0.96;
/** liegt: flach auf dem Boden, für den Blick von oben. */
export function zeichen(nr: Schild['nr'], gross = GROSS) { const o = new THREE.Group(), g = new THREE.PlaneGeometry(gross, gross); for (const h of [false, true]) { const m = new THREE.Mesh(g, mat(nr, h)); m.castShadow = !h; o.add(m); } return o; }
export function schildergruppe(schilder: Schild[], linien: Linie[] = []): any {
  const o = new THREE.Group();
  for (const s of schilder) {
    const hoch = s.hoch ?? 2.35, m = zeichen(s.nr, s.nr === '721' ? 0.46 : GROSS); m.position.set(s.x - Math.sin(s.h) * 0.045, hoch, -(s.y - Math.cos(s.h) * 0.045)); m.rotation.y = -s.h; o.add(m);
    if (!s.frei) o.add(new Bag().rod([s.x, 0, -s.y], [s.x, hoch + 0.42, -s.y], 0.03, 0x9ba0a3, 10).mesh());
  }
  weiss ??= new THREE.MeshStandardMaterial({ color: 0xdedbd1, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const l of linien) {
    const n = l.art === 'halt' ? 1 : Math.floor(l.breit / 0.75);
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(l.art === 'halt' ? l.breit : 0.5, l.art === 'halt' ? 0.5 : 0.25).rotateX(-Math.PI / 2), weiss); m.position.set(l.x + (l.art === 'halt' ? 0 : (i - (n - 1) / 2) * 0.75), 0.006, -l.y); m.receiveShadow = true; o.add(m); }
  }
  return o;
}
