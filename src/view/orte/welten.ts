// Die vier neuen Orte als Bild. Die Maße kommen aus src/orte/, damit Bild und Rechnung nie auseinanderlaufen.
import * as THREE from 'three';
import { C } from '../../orte/ampel';
import { E, FELDHECKE } from '../../orte/kreisel';
import { HECKE, M } from '../../orte/markt';
import type { OrtId } from '../../orte/motor';
import { HECKEN, V } from '../../orte/viertel';
import { clamp } from '../../sim/geom';
import { bikeDecal, sheet } from '../paint';
import { Bau, acker, kies, laubmat } from './bauen';

export interface Welt {
  scene: any; bau: Bau;
  /** Höhe des Bodens, damit Füße auf dem Gehweg stehen. */
  hoehe(x: number, y: number): number;
  ampel?(ich: number, quer: number): void;
  /** Hecke, die im Nachblick durchsichtig wird. */
  hecke?: any; zeige?(x: number, y: number): void;
}
const auf = (d: number) => 0.1 * clamp(d / 0.22 + 0.5, 0, 1);  // d: Meter hinter der Bordsteinkante
const farbe = (c: string, draw: (g: CanvasRenderingContext2D) => void, rand = '#f2f2ee') => sheet(256, 256, (g) => { g.fillStyle = rand; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill(); draw(g); }, false);
const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, s: number, c: string) => { g.fillStyle = c; g.font = `700 ${s}px "Barlow Condensed", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
const zone30 = () => sheet(256, 256, (g) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#c1271d'; g.beginPath(); g.arc(128, 104, 84, 0, 7); g.fill(); g.fillStyle = '#f2f2ee'; g.beginPath(); g.arc(128, 104, 64, 0, 7); g.fill(); text(g, '30', 128, 108, 84, '#17191c'); text(g, 'ZONE', 128, 222, 48, '#17191c'); }, false);
const gewaehren = () => sheet(256, 256, (g) => { g.beginPath(); g.moveTo(8, 24); g.lineTo(248, 24); g.lineTo(128, 236); g.closePath(); g.fillStyle = '#c1271d'; g.fill(); g.beginPath(); g.moveTo(50, 48); g.lineTo(206, 48); g.lineTo(128, 186); g.closePath(); g.fillStyle = '#f2f2ee'; g.fill(); }, false);
const kreisSchild = () => farbe('#1556a0', (g) => { g.strokeStyle = g.fillStyle = '#f2f2ee'; g.lineWidth = 18; for (let i = 0; i < 3; i++) { const a = i * 2.094 - 0.4; g.beginPath(); g.arc(128, 128, 62, a, a + 1.35); g.stroke(); const e = a, x = 128 + Math.cos(e) * 62, y = 128 + Math.sin(e) * 62; g.beginPath(); for (let j = 0; j < 3; j++) { const q = e - Math.PI / 2 + j * 2.094; g.lineTo(x + Math.cos(q) * 26, y + Math.sin(q) * 26); } g.fill(); } });
const zebraSchild = () => sheet(256, 256, (g) => { g.fillStyle = '#1556a0'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f2f2ee'; g.beginPath(); g.moveTo(128, 22); g.lineTo(236, 226); g.lineTo(20, 226); g.fill(); g.fillStyle = '#17191c'; g.beginPath(); g.arc(136, 88, 14, 0, 7); g.fill(); g.lineWidth = 14; g.lineCap = 'round'; g.strokeStyle = '#17191c'; for (const l of [[132, 108, 126, 150], [126, 150, 100, 196], [126, 150, 152, 196], [132, 114, 104, 138], [132, 114, 158, 136]]) { g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.stroke(); } for (let i = 0; i < 5; i++) { g.fillRect(52 + i * 34, 206, 18, 12); } }, false);
const halt = () => farbe('#e3b81c', (g) => text(g, 'H', 128, 136, 170, '#17633a'), '#17633a');
const zahl30 = () => sheet(256, 512, (g) => { text(g, '30', 128, 256, 230, '#e8e5db'); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.4})`; g.fillRect(Math.random() * 256, Math.random() * 512, 4, 4); } }, false);

function viertel(scene: any): Welt {
  const b = new Bau(scene).standard(), Y0 = -110, Y1 = 150, X = 82, k = V.kreuz.filter((y) => y > Y0 && y < Y1);
  b.platte('gras', -120, 120, Y0 - 60, Y1 + 60, -0.03).platte('strasse', -V.halb, V.halb, Y0 - 40, Y1 + 40, 0);
  const grenzen = [Y0 - 40, ...k.flatMap((q) => [q - V.quer, q + V.quer]), Y1 + 40];
  for (const q of k) { b.platte('strasse', V.halb, X, q - V.quer, q + V.quer, 0).platte('strasse', -X, -V.halb, q - V.quer, q + V.quer, 0); for (const s of [-1, 1]) for (const e of [-1, 1]) { const [x0, x1] = s > 0 ? [V.geh, X] : [-X, -V.geh], [a, c] = e > 0 ? [q + V.quer, q + V.querGeh] : [q - V.querGeh, q - V.quer]; b.platte('gehweg', x0, x1, a, c, 0.1); for (let x = s > 0 ? V.geh : -X; x < (s > 0 ? X : -V.geh); x += 39) b.kante(x, Math.min(x + 39, s > 0 ? X : -V.geh), e > 0 ? q + V.quer : q - V.quer - 0.16, e > 0 ? q + V.quer + 0.16 : q - V.quer); } }
  for (let i = 0; i < grenzen.length; i += 2) for (const s of [-1, 1]) { const [a, c] = [grenzen[i], grenzen[i + 1]]; b.platte('gehweg', s > 0 ? V.halb : -V.geh, s > 0 ? V.geh : -V.halb, a, c, 0.1).kante(s > 0 ? V.halb : -V.halb - 0.16, s > 0 ? V.halb + 0.16 : -V.halb, a, c); }
  for (const h of HECKEN) if (h.y > Y0 && h.y < Y1) b.hecke(h, V.hecke.hoch);
  // Gärten: Häuser in der zweiten Reihe, damit die Kreuzungen offen bleiben
  k.slice(0, -1).forEach((q, i) => { for (const s of [-1, 1]) { b.heim(s * 13.5, q + 15.5, 0).heim(s * 13.5, q + 32.5, 0).heim(s * 35, q + 15.5, Math.PI / 2).heim(s * 35, q + 32.5, Math.PI / 2).heim(s * 58, q + 24, 0); b.baum(s * 8.4, q + 24 + s * 1.2).baum(s * 24.5, q + 18 + (i % 2) * 9); if ((i + s) % 2) b.baum(s * 8, q + 9.6); b.an(s * 7.5, q + 40).blob(0.9, 0.8, 0.9, 0x6b7a3f, s * 7.6, 0.7, -(q + 39)).blob(0.6, 0.6, 0.6, 0x8a5a38, s * 9.1, 0.5, -(q + 38)); } });
  for (let y = -92; y < 130; y += 24) b.laterne((Math.round(y / 24) % 2 ? 1 : -1) * 4.72, y + 6, Math.round(y / 24) % 2 ? -1 : 1);
  b.schild(4.75, -40, 0, zone30(), 'eck', 2.3, 0.34).schild(4.75, 8, 0, zone30(), 'eck', 2.3, 0.34); const z = zahl30(); for (const y of [-70, -30, 22, 70]) b.bild(z, 0, y, 1.6, 3.4);
  for (const [x, y] of [[4.6, 18], [-4.6, 30], [4.6, -22], [-4.6, -30]]) b.an(x, y).soft(0.55, 1.0, 0.6, 0.05, 0x33383c, x, 0.6, -y).soft(0.57, 0.08, 0.64, 0.03, y > 0 ? 0x2f5a8a : 0xc9a227, x, 1.13, -y);  // Mülltonnen
  b.fertig();
  const hoehe = (x: number, y: number) => { const q = Math.min(...V.kreuz.map((e) => Math.abs(y - e))); return auf(Math.min(Math.abs(x) - V.halb, q - V.quer)); };
  return { scene, bau: b, hoehe };
}

function ampel(scene: any): Welt {
  const b = new Bau(scene).standard(), W = 130, G = 9.8, Q = 9;
  b.platte('strasse', -C.halb, C.halb, -W, W, 0).platte('strasse', C.halb, W, -C.quer, C.quer, 0).platte('strasse', -W, -C.halb, -C.quer, C.quer, 0).platte('gehweg', -W, W, -W, W, -0.04);
  for (const s of [-1, 1]) for (const e of [-1, 1]) { const [x0, x1] = s > 0 ? [C.halb, G + 1] : [-G - 1, -C.halb], [a, c] = e > 0 ? [C.quer, W] : [-W, -C.quer]; b.platte('gehweg', x0, x1, a, c, 0.1); for (let y = a; y < c; y += 42) b.kante(s > 0 ? C.halb : -C.halb - 0.16, s > 0 ? C.halb + 0.16 : -C.halb, y, Math.min(c, y + 42)); const [u, v] = s > 0 ? [G + 1, W] : [-W, -G - 1], [m, n] = e > 0 ? [C.quer, Q + 1] : [-Q - 1, -C.quer]; b.platte('gehweg', u, v, m, n, 0.1); for (let x = s > 0 ? C.halb : -W; x < (s > 0 ? W : -C.halb); x += 42) b.kante(x, Math.min(x + 42, s > 0 ? W : -C.halb), e > 0 ? C.quer : -C.quer - 0.16, e > 0 ? C.quer + 0.16 : -C.quer); }
  // Mittellinie, Schutzstreifen, Haltlinien und die Furten für Fußgänger
  for (const [a, c] of [[-W, C.linie], [-C.linie, W]]) { b.striche(0, a, c, 0.12, a < 0 && c > -20 ? 3 : 3, 3).striche(3.42, a, c, 0.12, 1, 1).striche(-3.42, a, c, 0.12, 1, 1); }
  b.querStriche(0, C.querLinie, W).querStriche(0, -W, -C.querLinie).striche(3.42, -C.quer, C.quer, 0.12, 0.6, 0.6);
  b.linie(1.71, C.linie, 3.3, 0.4).linie(C.rad, C.linie, 1.5, 0.4).linie(-1.71, -C.linie, 3.3, 0.4); b.an(8, 2).box(0.4, 0.012, 4.4, 0xdedbd1, C.querLinie, 0.004, -2.35).box(0.4, 0.012, 4.4, 0xdedbd1, -C.querLinie, 0.004, 2.35);
  for (const e of [-1, 1]) { for (let x = -4.8; x < 5; x += 0.9) b.linie(x, e * 5.1, 0.45, 0.12).linie(x, e * 7.3, 0.45, 0.12); for (let y = -4.3; y < 4.5; y += 0.9) for (const q of [5.7, 7.6]) b.linie(e * q, y, 0.12, 0.45); }
  const d = bikeDecal(); for (const y of [-52, -34, -17, 18, 40]) b.bild(d, C.rad, y, 1.05, 1.3); b.bild(d, C.rad, -9.6, 1.05, 1.3);
  for (const s of [-1, 1]) for (const e of [-1, 1]) { b.zeile(s * (G + 6.5), e > 0 ? Q + 1 : -118, e > 0 ? 118 : -Q - 1, 11, 3); for (let x = 29; x < 118; x += 13) b.haus(s * x, e * (Q + 6.5), 12.9, 11, 3 + ((x + e) % 2)); for (const y of [18, 34, 52, 74]) b.baum(s * 8.2, e * y); for (const x of [26, 44, 66]) b.baum(s * x, e * 7.6); for (const y of [12, 42, 72]) b.laterne(s * 5.6, e * y, -s); }
  for (const [x, y] of [[6.0, 11], [-6.0, -11]]) b.bank(x + Math.sign(x) * 2.6, y + 4, x > 0 ? Math.PI / 2 : -Math.PI / 2);
  // Ampeln: Mast am Rand, dazu eine über der Fahrbahn
  const lampen: { m: any; quer: boolean; k: number }[] = [], aus = [0x3a1512, 0x3a2c10, 0x123020].map((c) => new THREE.MeshBasicMaterial({ color: c })), an = [0xff3a26, 0xffb428, 0x3ff09a].map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  const kopf = (x: number, y: number, h: number, hoch: number, quer: boolean) => { const f = b.an(x, y), c = Math.cos(h), s = Math.sin(h); f.soft(0.3, 0.92, 0.2, 0.05, 0x1b1f22, x, hoch, -y, 0, -h); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.105, 20), aus[i]); m.position.set(x - s * 0.112, hoch + 0.28 - i * 0.28, -(y - c * 0.112)); m.rotation.y = -h; scene.add(m); lampen.push({ m, quer, k: i }); f.box(0.24, 0.02, 0.12, 0x1b1f22, x - s * 0.15, hoch + 0.4 - i * 0.28, -(y - c * 0.15), 0, -h); } };
  const mast = (x: number, y: number, h: number, quer: boolean, arm: number) => { const f = b.an(x, y), c = Math.cos(h), s = Math.sin(h), hx = x - c * arm, hy = y + s * arm; f.rod([x, 0, -y], [x, 5.5, -y], 0.075, 0x5d6468, 12, 0.055).rod([x, 5.45, -y], [hx, 5.6, -hy], 0.045, 0x5d6468, 10); kopf(x, y, h, 2.75, quer); kopf(hx, hy, h, 5.15, quer); };
  mast(5.55, C.linie + 0.4, 0, false, 3.8); mast(-5.55, -C.linie - 0.4, Math.PI, false, 3.8); mast(C.querLinie - 0.4, 5.1, -Math.PI / 2, true, 2.8); mast(-C.querLinie + 0.4, -5.1, Math.PI / 2, true, 2.8);
  b.fertig(); let alt = '';
  return { scene, bau: b, hoehe: (x, y) => auf(Math.min(Math.abs(x) - C.halb, Math.abs(y) - C.quer)), ampel: (i, q) => { if (alt === `${i}${q}`) return; alt = `${i}${q}`; for (const l of lampen) { const z = l.quer ? q : i, leuchtet = l.k === 0 ? z === 0 || z === 1 : l.k === 1 ? z === 1 || z === 3 : z === 2; l.m.material = leuchtet ? an[l.k] : aus[l.k]; } } };
}

function markt(scene: any): Welt {
  const b = new Bau(scene).standard().belag('platz', kies(), 3), Y0 = -120, Y1 = 160, [B1, B0] = M.bett;
  b.platte('strasse', -M.halb, M.halb, Y0, Y1, 0).platte('rad', 4.4, 6.4, Y0, Y1, 0.095).platte('gehweg', M.halb, 4.4, Y0, Y1, 0.09).platte('gehweg', 6.4, 9.8, Y0, Y1, 0.1).platte('gehweg', B1, -M.halb, Y0, Y1, 0.1).platte('gehweg', B0, B1, Y0, Y1, 0.02).platte('gehweg', -40, B0, Y0, Y1, 0.1);
  for (let y = Y0; y < Y1; y += 40) b.kante(M.halb, M.halb + 0.16, y, y + 40).kante(-M.halb - 0.16, -M.halb, y, y + 40).kante(B1 - 0.14, B1 + 0.02, y, y + 40).kante(B0 - 0.02, B0 + 0.14, y, y + 40);
  // Gleise
  for (const x of M.gleis) for (const s of [-1, 1]) for (let y = Y0; y < Y1; y += 40) b.an(x, y + 20).box(0.07, 0.02, 40, 0xb9c0c4, x + s * 0.72, 0.026, -(y + 20)).box(0.05, 0.012, 40, 0x24282b, x + s * 0.72 - s * 0.07, 0.024, -(y + 20));
  for (let y = -100; y < 150; y += 36) b.an(-10.9, y).rod([-10.9, 0, -y], [-10.9, 6.3, -y], 0.07, 0x4a5258, 10).rod([-13, 5.95, -y], [-8.8, 5.95, -y], 0.03, 0x4a5258);
  for (const x of M.gleis) for (let y = Y0; y < Y1; y += 40) b.an(x, y + 20).box(0.018, 0.018, 40, 0x24282b, x, 5.42, -(y + 20));
  // Übergänge: der Zebrastreifen und der Weg über die Gleise
  for (let x = -M.halb + 0.45; x < M.halb; x += 1) b.linie(x, 0, 0.5, M.zebra);
  for (const y of [0, M.bahn]) { for (let i = 0; i < 2; i++) for (const e of [-1, 1]) b.an(-11, y).box(7, 0.012, 0.12, 0xdedbd1, (B0 + B1) / 2, 0.03, -(y + e * 1.9)); for (const x of [B1 + 0.3, B0 - 0.3]) for (let i = 0; i < 12; i++) b.an(x, y).box(0.05, 0.02, 3.4, 0xe9e7df, x + (x > -10 ? 1 : -1) * (i % 4) * 0.12, 0.105, -y); }
  b.striche(0, Y0, -4).striche(0, 4, Y1); const d = bikeDecal(); for (const y of [-54, -36, -18, 14, 34, 60]) b.bild(d, M.rad, y, 1.2, 1.4, 0, 0.1);
  const zs = zebraSchild(); b.schild(3.8, 2.7, 0, zs, 'eck', 2.5, 0.32).schild(-3.6, 2.7, Math.PI, zs, 'eck', 2.5, 0.32);
  // Die Hecke steht für sich, im Nachblick wird sie durchsichtig
  const hecke = new THREE.Mesh(b.laub(HECKE, M.hecke.hoch), laubmat().clone()); hecke.castShadow = hecke.receiveShadow = true; hecke.material.transparent = true; scene.add(hecke);
  b.zeile(15.6, Y0, Y1, 11.4, 3).zeile(-45, Y0, Y1, 11, 3); for (const y of [-66, -46, -24, 12, 30, 50, 72, 96]) b.baum(8.9, y); for (const y of [-70, -44, -20, 14, 84, 108]) b.baum(-20, y); for (let y = -96; y < 130; y += 28) b.laterne(-3.7, y + 8, 1).laterne(6.65, y + 22, -1);
  // Marktstände
  [[-22, -30, 0xb8432f], [-22, -14, 0x2f6a5a], [-30, -22, 0xc9a227], [-24, 24, 0x2f5a8a], [-31, 34, 0xb8432f], [-23, 74, 0xc9a227], [-31, -4, 0x2f5a8a]].forEach(([x, y, c], i) => {
    const f = b.an(x, y); for (const u of [-1.5, 1.5]) for (const v of [-1.1, 1.1]) f.rod([x + u, 0.1, -(y + v)], [x + u, 2.5, -(y + v)], 0.035, 0x8d9296, 8);
    for (let j = 0; j < 6; j++) for (const e of [-1, 1]) f.box(0.58, 0.04, 1.55, j % 2 ? 0xeeebe2 : c, x - 1.45 + j * 0.58, 2.72, -(y + e * 0.68), e * 0.32);
    f.soft(3.1, 0.75, 0.9, 0.03, 0x7a5a3c, x, 0.55, -y); for (let j = 0; j < 5; j++) { f.box(0.52, 0.16, 0.8, 0xa98055, x - 1.2 + j * 0.6, 1.0, -y, 0.1); for (let q = 0; q < 7; q++) f.blob(0.075, 0.07, 0.075, [0xb8432f, 0xd9852b, 0x6b8a3a, 0xd6b13c, 0x8a3a5a][(i + j) % 5], x - 1.38 + j * 0.6 + (q % 3) * 0.18, 1.12, -y - 0.22 + Math.floor(q / 3) * 0.2); }
  });
  // Bushaltestelle drüben, Haltestelle der Bahn hinter dem Übergang
  b.schild(-3.7, 24.4, Math.PI / 2, halt(), 'kreis', 2.7, 0.27).schild(-7.05, 60, Math.PI, halt(), 'kreis', 2.7, 0.27).bank(-6.4, 30, -Math.PI / 2);
  for (const [x, y] of [[-6.6, 34], [-15.4, 88]]) { const f = b.an(x, y); for (const v of [-1.6, 1.6]) f.rod([x, 0.1, -(y + v)], [x, 2.45, -(y + v)], 0.04, 0x4a5258, 10); f.soft(1.5, 0.08, 3.6, 0.03, 0x4a5258, x + 0.4, 2.5, -y).box(0.03, 1.7, 3.1, 0x7c8d97, x, 1.35, -y); }
  for (const y of [-3.4, 3.4]) b.poller(-16, y).poller(-17.6, y);
  b.fertig();
  const hoehe = (x: number, y: number) => (Math.abs(x) < M.halb + 0.3 ? auf(Math.abs(x) - M.halb) : x < B1 + 0.2 && x > B0 - 0.2 ? 0.02 : 0.1) + y * 0;
  return { scene, bau: b, hoehe, hecke };
}

function kreisel(scene: any): Welt {
  const b = new Bau(scene).standard().belag('acker', acker(), 8).belag('kies', kies(), 5), W = 130, FX = E.feld.x, F = E.feld.breit / 2;
  const flach = (g: any, h: number) => { g.rotateX(-Math.PI / 2); g.translate(0, h, 0); return g; };
  b.platte('gras', -190, 330, -160, 160, -0.03).flaeche('strasse', flach(new THREE.RingGeometry(E.innen, E.aussen, 72, 1), 0.002));
  for (const s of [-1, 1]) {
    b.platte('strasse', -E.arm, E.arm, s > 0 ? 12.4 : -W, s > 0 ? W : -12.4, 0).platte('strasse', s > 0 ? 12.4 : -W, s > 0 ? (s > 0 ? 130 : W) : -12.4, -E.arm, E.arm, 0);
    for (const e of [-1, 1]) { const t = new THREE.Shape(); t.moveTo(s * E.arm, e * 12.3); t.lineTo(s * (E.arm + 3.2), e * 11.2); t.lineTo(s * E.arm, e * 19); const u = new THREE.Shape(); u.moveTo(s * 12.3, e * E.arm); u.lineTo(s * 11.2, e * (E.arm + 3.2)); u.lineTo(s * 19, e * E.arm); for (const f of [t, u]) { const g = new THREE.ShapeGeometry(f), n = g.toNonIndexed(), p = n.attributes.position; if (p.getX(0) * 0 === 0) { const a = [p.getX(1) - p.getX(0), p.getY(1) - p.getY(0)], c = [p.getX(2) - p.getX(0), p.getY(2) - p.getY(0)]; if (a[0] * c[1] - a[1] * c[0] < 0) { const [x, y] = [p.getX(1), p.getY(1)]; p.setXY(1, p.getX(2), p.getY(2)); p.setXY(2, x, y); } } b.flaeche('strasse', flach(n, 0.001)); } }
  }
  const k = b.an(0, 0); for (const [r, h] of [[E.innen, 0.05], [E.innen - 0.2, 0.09]]) k.add(new THREE.TorusGeometry(r, 0.09, 6, 64), 0xa3a6a5, 0, h, 0, Math.PI / 2);
  // Insel in der Mitte: Hügel mit Gras, Steinen und einem Baum
  k.add(new THREE.SphereGeometry(1, 28, 8, 0, 6.2832, 0, Math.PI / 2), 0x66743f, 0, 0.02, 0, 0, 0, 0, [E.innen - 0.2, 0.85, E.innen - 0.2]); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 2 + (i % 3) * 1.2; k.blob(0.5, 0.35, 0.4, [0x8d8a82, 0xa39f95, 0x6f6c66][i % 3], Math.cos(a) * r, 0.75, Math.sin(a) * r, 0, a); } b.baum(0.6, -0.4);
  for (const [x, y, q] of [[1, 0, 0], [-1, 0, 0], [0, 1, 1], [0, -1, 1]]) for (let j = 0; j < 7; j++) { const u = -3 + j * 0.9; if (q) b.linie(u, y * 14.1, 0.5, 0.3); else b.an(x * 14, 0).box(0.3, 0.012, 0.5, 0xdedbd1, x * 14.1, 0.004, u); }
  for (const s of [-1, 1]) { b.striche(0, s > 0 ? 18 : -W, s > 0 ? W : -18); b.querStriche(0, s > 0 ? 18 : -W, s > 0 ? W : -18); }
  const ks = kreisSchild(), vg = gewaehren(); for (const [x, y, h] of [[4.2, -15, 0], [-4.2, 15, Math.PI], [15, 4.2, -Math.PI / 2], [-15, -4.2, Math.PI / 2]] as const) b.schild(x, y, h, vg, 'drei', 2.6, 0.32).schild(x + Math.cos(h) * 0.02, y, h, ks, 'kreis', 1.95, 0.27);
  b.schild(-13.6, 5.2, -Math.PI / 2, sheet(256, 256, (g) => { g.fillStyle = '#d8b21f'; g.fillRect(0, 40, 256, 150); text(g, '← See 3', 128, 118, 76, '#17191c'); }, false), 'eck', 2.2, 0.5);
  b.platte('acker', 16, 120, 18, 120, 0.0).platte('acker', -120, -20, -120, -16, 0.0); for (const [x, y] of [[-26, 24], [-40, 38], [-58, 26], [24, -26], [42, -34], [60, -22]]) b.heim(x, y, (x + y) % 3 ? 0 : Math.PI / 2);
  for (const [x, y] of [[7, -30], [7, -50], [-7, -42], [7, 32], [-7, 48], [-7, 30], [30, 7], [50, 7], [-34, -7], [-52, 7], [-18, 16], [18, -17]]) b.baum(x, y); for (const y of [-58, -32, 28, 56]) b.laterne(-4.4, y, 1); for (const x of [-46, -24, 26, 50]) b.laterne(x, 4.6, 0.01);
  // Der Feldweg: Schotter, zwei Fahrspuren, eine hohe Hecke in der Kurve
  b.platte('kies', FX - F, FX + F, -80, E.feld.ecke + F, 0.01).platte('kies', FX + F, FX + 100, E.feld.ecke - F, E.feld.ecke + F, 0.01).platte('acker', FX - 90, FX - F - 1.2, -120, 120, 0).platte('acker', FX + 6, FX + 110, -120, 26, 0); b.an(FX, 0);
  for (let y = -80; y < E.feld.ecke; y += 20) b.an(FX, y + 9).box(0.5, 0.03, 20, 0x6e7446, FX, 0.012, -(y + 10));
  for (const h of FELDHECKE) b.hecke(h, 2.25); for (const [x, y] of [[-4, 6], [-4.5, -26], [-5, 30], [5.5, -30], [9, 42], [24, 38], [-9, 48], [4.6, -46]]) b.baum(FX + x, y); b.bank(FX - 3, 20, -Math.PI / 2);
  for (let i = 0; i < 26; i++) { const y = -78 + i * 4.4; b.an(FX - 2.6, y).rod([FX - 2.6, 0, -y], [FX - 2.6, 1.0, -y], 0.045, 0x6b5a45, 6); if (i < 25) b.an(FX - 2.6, y).rod([FX - 2.6, 0.85, -y], [FX - 2.6, 0.85, -y - 4.4], 0.012, 0x8d9296, 4); }
  b.fertig();
  return { scene, bau: b, hoehe: () => 0 };
}

const BAUT: Partial<Record<OrtId, (s: any) => Welt>> = { viertel, ampel, markt, kreisel }, da = new Map<OrtId, Welt>();
/** Baut einen Ort beim ersten Betreten. Das dauert einen Moment, deshalb passiert es hinter der Blende. */
export function welt(ort: OrtId): Welt | null {
  if (ort === 'schule') return null;
  let w = da.get(ort); if (!w) { const s = new THREE.Scene(); da.set(ort, (w = BAUT[ort]!(s))); } return w;
}
