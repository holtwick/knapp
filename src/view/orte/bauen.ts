// Baukasten für die neuen Orte. Alles wird in Stücke von 45 Metern gelegt, gezeichnet wird nur, was in der Nähe und im Bild ist.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Rect } from '../../sim/geom';
import { Bag } from '../bag';
import { baumformen, waende } from '../city';
import { asphalt, bikeway, grain, ground, rng, sheet, slabs, stains } from '../paint';

const FELD = 45, stein = 0xa3a6a5, eisen = 0x2c3135, weiss = 0xdedbd1;
export const gras = () => ground(sheet(512, 512, (g) => { g.fillStyle = '#5d6b3f'; g.fillRect(0, 0, 512, 512); stains(g, 512, 30, 5, 'rgba(50,48,22,.25)', 'rgba(150,150,80,.16)'); grain(g, 512, 512, 34, 9); }), 1);
export const acker = () => ground(sheet(256, 256, (g) => { g.fillStyle = '#6d5a40'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(30,20,10,.3)' : 'rgba(190,170,120,.12)'; g.fillRect(i * 16, 0, 7, 256); } grain(g, 256, 256, 30, 3); }), 1);
export const kies = () => ground(sheet(512, 512, (g) => { g.fillStyle = '#8b8374'; g.fillRect(0, 0, 512, 512); stains(g, 512, 24, 8, 'rgba(60,50,40,.25)', 'rgba(230,220,200,.16)'); grain(g, 512, 512, 44, 11); }), 1);

let laub: any = null;
export function laubmat() {
  if (laub) return laub;
  const r = rng(5), t = sheet(512, 512, (g) => { g.fillStyle = '#2a3820'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5200; i++) { const x = r() * 512, y = r() * 512, f = i / 5200; g.fillStyle = `hsl(${74 + r() * 34} ${24 + r() * 18}% ${13 + f * 14 + r() * 8}%)`; for (const dx of [0, 512, -512]) { g.beginPath(); g.ellipse(x + dx, y, 5 + r() * 5, 3 + r() * 2.5, r() * 3.1, 0, 7); g.fill(); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (laub = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, bumpMap: t, bumpScale: 1.4 }));
}
/** Weicher Lichtkreis, einmal gemalt und überall benutzt. */
let kreis: any = null;
export function lichtkreis() {
  if (kreis) return kreis;
  return (kreis = sheet(128, 128, (g) => { const k = g.createRadialGradient(64, 64, 4, 64, 64, 64); k.addColorStop(0, 'rgba(255,214,150,.62)'); k.addColorStop(0.45, 'rgba(255,196,120,.24)'); k.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); }, false));
}
export const schein = (w: number, l: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: lichtkreis(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.renderOrder = 1; return m; };

export class Bau {
  private boden: Record<string, { mat: any; tile: number; g: any[] }> = {};
  private stueck = new Map<string, Bag>(); private hell = new Map<string, Bag>(); private haeuser = new Map<string, any[]>(); private hecken = new Map<string, any[]>(); private baeume: number[][] = []; private lampen: number[][] = [];
  private teile: { o: any; x: number; y: number }[] = []; private r = rng(17); private k = 0;
  readonly nachts = new THREE.Group(); readonly boeden: any[] = [];
  constructor(readonly scene: any) {}

  belag(name: string, mat: any, tile: number) { this.boden[name] = { mat, tile, g: [] }; return this; }
  standard() { return this.belag('strasse', asphalt(), 4.5).belag('gehweg', slabs(), 2.4).belag('rad', bikeway(), 1.7).belag('gras', gras(), 6); }
  /** Fläche in Weltmaßen, oben auf Höhe top. */
  platte(k: string, x0: number, x1: number, y0: number, y1: number, top = 0) {
    const g = new THREE.BoxGeometry(x1 - x0, 0.3, y1 - y0).toNonIndexed(); g.translate((x0 + x1) / 2, top - 0.15, -(y0 + y1) / 2); return this.flaeche(k, g);
  }
  flaeche(k: string, g: any) { const p = g.attributes.position, uv = g.attributes.uv, q = this.boden[k].tile; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / q, p.getZ(i) / q); this.boden[k].g.push(g.index ? g.toNonIndexed() : g); return this; }
  private topf<T>(m: Map<string, T>, x: number, y: number, neu: () => T): T { const k = `${Math.floor(x / FELD)}|${Math.floor(y / FELD)}`; let b = m.get(k); if (!b) m.set(k, (b = neu())); return b; }
  /** Sammelkorb für feste Dinge an dieser Stelle. */
  an(x: number, y: number): Bag { return this.topf(this.stueck, x, y, () => new Bag()); }
  /** Was von selbst leuchtet, sobald es dunkel ist. */
  leuchtet(x: number, y: number): Bag { return this.topf(this.hell, x, y, () => new Bag()); }

  kante(x0: number, x1: number, y0: number, y1: number, top = 0.105) { this.an((x0 + x1) / 2, (y0 + y1) / 2).box(Math.max(0.16, x1 - x0), 0.3, Math.max(0.16, y1 - y0), stein, (x0 + x1) / 2, top - 0.15, -(y0 + y1) / 2); return this; }
  linie(x: number, y: number, w: number, l: number, farbe = weiss, h = 0.004) { this.an(x, y).box(w, 0.012, l, farbe, x, h, -y); return this; }
  striche(x: number, a: number, b: number, w = 0.12, l = 3, luecke = 3) { for (let y = a; y + l <= b; y += l + luecke) this.linie(x, y + l / 2, w, l); return this; }
  querStriche(y: number, a: number, b: number, l = 3, luecke = 3) { for (let x = a; x + l <= b; x += l + luecke) this.linie(x + l / 2, y, l, 0.12); return this; }

  /** Eine geschnittene Hecke: glatte Quader mit gemaltem Laub, ein paar Triebe stehen über. */
  hecke(q: Rect, hoch: number) { const g = this.laub(q, hoch), k = `${Math.floor(q.x / FELD)}|${Math.floor(q.y / FELD)}`; this.hecken.set(k, [...(this.hecken.get(k) ?? []), g]); return this; }
  laub(q: Rect, hoch: number) {
    const teile: any[] = [], n = Math.max(1, Math.round(q.len / 3));
    for (let i = 0; i < n; i++) { const l = q.len / n, w = q.wid * (0.95 + this.r() * 0.07), h = hoch * (0.975 + this.r() * 0.035), g = new THREE.BoxGeometry(w, h, l + 0.02, 1, 2, 1).toNonIndexed(), p = g.attributes.position, uv = g.attributes.uv, m = g.attributes.normal; for (let j = 0; j < p.count; j++) { if (p.getY(j) > h * 0.4) p.setX(j, p.getX(j) * 0.88); const z = p.getZ(j) + i * l; uv.setXY(j, Math.abs(m.getX(j)) > 0.5 ? z / 1.6 : p.getX(j) / 1.6, (Math.abs(m.getY(j)) > 0.5 ? z : p.getY(j)) / 1.6); } g.translate(0, h / 2, -(-q.len / 2 + (i + 0.5) * l)); teile.push(g); }
    const g = mergeGeometries(teile); g.rotateY(-q.h); g.translate(q.x, 0, -q.y); return g;
  }
  baum(x: number, y: number) { this.baeume.push([x, y]); return this; }

  /** Stadthaus mit Läden unten, auf allen Seiten Fenster. */
  haus(x: number, y: number, w: number, d: number, stock: number) {
    const v = this.k++ % 4, LOW = 3.7, FL = 3.2, BAY = 2.75, h = LOW + stock * FL, trim = [0xcfc3ac, 0xb9bebd, 0xdbd2bf, 0xc9b9a3][v], schiefer = [0x4a4442, 0x3d4349, 0x5a4038][this.k % 3];
    const teil = (y0: number, hoch: number, low: boolean) => {
      const g = new THREE.BoxGeometry(w, hoch, d).toNonIndexed(), uv = g.attributes.uv, n = g.attributes.normal;
      for (let i = 0; i < uv.count; i++) { const s = Math.max(1, Math.round((Math.abs(n.getX(i)) > 0.5 ? d : w) / BAY)) / 4; uv.setXY(i, uv.getX(i) * s + (this.k % 4) / 4, low ? uv.getY(i) : (uv.getY(i) * Math.round(hoch / FL)) / 4); }
      g.translate(x, y0 + hoch / 2, -y); const k = `${v}${low ? 'l' : 'u'}|${Math.floor(x / 60)}|${Math.floor(y / 60)}`; let a = this.haeuser.get(k); if (!a) this.haeuser.set(k, (a = [])); a.push(g);
    };
    teil(0.08, LOW, true); teil(LOW, h - LOW, false);
    const b = this.an(x, y); b.box(w + 0.24, 0.2, d + 0.24, trim, x, LOW + 0.05, -y).box(w + 0.5, 0.17, d + 0.5, trim, x, h + 0.02, -y).box(w + 0.1, 0.45, d + 0.1, 0x4b4845, x, 0.3, -y);
    const quer = w > d, a = quer ? d : w, l = quer ? w : d, p = new THREE.Shape(); [[-a / 2 - 0.2, 0], [-a / 2 + 1.1, 2.2], [0, 3], [a / 2 - 1.1, 2.2], [a / 2 + 0.2, 0]].forEach(([i, j], n) => (n ? p.lineTo(i, j) : p.moveTo(i, j)));
    const dach = new THREE.ExtrudeGeometry(p, { depth: l + 0.2, bevelEnabled: false }); dach.translate(0, 0, -l / 2 - 0.1); b.add(dach, schiefer, x, h + 0.1, -y, 0, quer ? Math.PI / 2 : 0);
    b.box(0.8, 1.6, 0.62, 0x6b4a3e, x + w * 0.14, h + 3, -y + d * 0.2);
    // Fensterbänke geben der Fassade Tiefe
    for (let f = 0; f < stock; f++) { b.box(w + 0.16, 0.05, d + 0.16, trim, x, LOW + f * FL + 0.42, -y); }
    return this;
  }
  zeile(x: number, a: number, b: number, tief: number, stock = 3) { let y = a; while (y < b - 3) { const d = b - y < 16 ? b - y : 11 + Math.floor(this.r() * 3) * 2.75; this.haus(x, y + d / 2, tief, d, stock + Math.floor(this.r() * 2)); y += d; } return this; }

  /** Einfamilienhaus. dreh: Giebel zur Straße oder längs. */
  heim(x: number, y: number, dreh = 0) {
    const i = this.k++, b = this.an(x, y), L = this.leuchtet(x, y), w = 8.6, d = 10, h = 4.9, putz = [0xd8cdb8, 0xb9c2c0, 0xc9a98a, 0xe0dace][i % 4], dach = [0x6b3f33, 0x44474b, 0x7a4a3a][i % 3], c = Math.cos(dreh), s = Math.sin(dreh);
    const an = (u: number, v: number): [number, number] => [x + u * c + v * s, -(y + v * c - u * s)];
    b.box(w, h, d, putz, x, h / 2, -y, 0, -dreh).box(w + 0.08, 0.5, d + 0.08, 0x77726a, x, 0.25, -y, 0, -dreh);
    const p = new THREE.Shape(); p.moveTo(-w / 2 - 0.5, -0.25); p.lineTo(0, 3.6); p.lineTo(w / 2 + 0.5, -0.25); p.lineTo(w / 2 + 0.5, -0.02); p.lineTo(0, 3.85); p.lineTo(-w / 2 - 0.5, -0.02);
    const g = new THREE.ExtrudeGeometry(p, { depth: d + 1, bevelEnabled: false }); g.translate(0, 0, -d / 2 - 0.5); b.add(g, dach, x, h, -y, 0, -dreh);
    const q = new THREE.Shape(); q.moveTo(-w / 2, 0); q.lineTo(0, 3.55); q.lineTo(w / 2, 0); const gi = new THREE.ExtrudeGeometry(q, { depth: d - 0.02, bevelEnabled: false }); gi.translate(0, 0, -d / 2 + 0.01); b.add(gi, putz, x, h - 0.05, -y, 0, -dreh);
    const [sx, sz] = an(1.6, 1.8); b.box(0.7, 1.8, 0.6, 0x6b4a3e, sx, h + 2.9, sz);
    const fenster = (u: number, v: number, hoch: number, quer: boolean, licht: boolean) => { const [a, z] = an(u, v), W = quer ? 0.09 : 1.25, D = quer ? 1.25 : 0.09; b.box(W + (quer ? 0 : 0.2), 1.45, D + (quer ? 0.2 : 0), 0xeceae4, a, hoch, z, 0, -dreh); (licht ? L : b).box(W + (quer ? 0.05 : 0), 1.22, D + (quer ? 0 : 0.05), licht ? 0xffc67a : 0x26303a, a, hoch, z, 0, -dreh); if (licht) b.box(W + (quer ? 0.03 : 0), 1.22, D + (quer ? 0 : 0.03), 0x33404c, a, hoch, z, 0, -dreh); };
    for (const e of [-1, 1]) { for (const v of [-3, 0, 3]) for (const y1 of [1.75, 4.05]) if (!(v === 0 && y1 < 2 && e > 0)) fenster(e * w / 2, v, y1, true, this.r() < 0.4); for (const u of [-2.2, 2.2]) for (const y1 of [1.75, 4.05]) fenster(u, e * d / 2, y1, false, this.r() < 0.35); fenster(0, e * d / 2, 6.3, false, this.r() < 0.2); }
    for (const e of [-1, 1]) { const [a, z] = an(e * w / 2, 0); b.box(0.12, 2.15, 1.05, [0x4a3428, 0x2f4a3f, 0x3a4550][i % 3], a, 1.25, z, 0, -dreh); }
    return this;
  }

  /** Straßenlaterne, arm: wohin der Ausleger zeigt (±1 in x). */
  laterne(x: number, y: number, arm: number) {
    const f = this.an(x, y); f.rod([x, 0, -y], [x, 1.1, -y], 0.085, eisen, 10).rod([x, 1.1, -y], [x, 5.4, -y], 0.055, eisen, 10, 0.042).rod([x, 5.4, -y], [x + arm * 1.1, 5.75, -y], 0.036, eisen).soft(0.75, 0.1, 0.26, 0.04, eisen, x + arm * 1.2, 5.76, -y);
    this.leuchtet(x, y).box(0.55, 0.02, 0.18, 0xffe0a8, x + arm * 1.2, 5.7, -y); this.lampen.push([x + arm * 2, y]); return this;
  }
  /** Schild am Pfosten. h: Richtung, aus der man es liest (Blickrichtung des Lesenden). */
  schild(x: number, y: number, h: number, bild: any, form: 'kreis' | 'eck' | 'drei' = 'kreis', hoch = 2.4, gross = 0.32) {
    this.an(x, y).rod([x, 0, -y], [x, hoch + gross + 0.1, -y], 0.03, 0x9ba0a3, 10);
    const g = form === 'kreis' ? new THREE.CircleGeometry(gross, 32) : form === 'eck' ? new THREE.PlaneGeometry(gross * 2, gross * 2) : new THREE.PlaneGeometry(gross * 2.3, gross * 2.3);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: bild, roughness: 0.5, transparent: form === 'drei', alphaTest: form === 'drei' ? 0.5 : 0, side: THREE.DoubleSide })); m.position.set(x - Math.sin(h) * 0.045, hoch, -(y - Math.cos(h) * 0.045)); m.rotation.y = -h; this.scene.add(m); this.teile.push({ o: m, x, y }); return this;
  }
  bild(tex: any, x: number, y: number, w: number, l: number, h = 0, hoch = 0.008) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, hoch, -y); m.rotation.y = -h; m.receiveShadow = true; this.scene.add(m); this.teile.push({ o: m, x, y }); return m; }
  poller(x: number, y: number) { this.an(x, y).rod([x, 0, -y], [x, 0.92, -y], 0.055, eisen, 12).blob(0.06, 0.045, 0.06, eisen, x, 0.93, -y).rod([x, 0.76, -y], [x, 0.84, -y], 0.058, 0xd6d4cc, 12); return this; }
  bank(x: number, y: number, dreh = 0) { const c = Math.cos(dreh), s = Math.sin(dreh), b = this.an(x, y); for (let i = 0; i < 4; i++) b.box(1.7, 0.035, 0.09, 0x7a5636, x + s * (i * 0.12 - 0.2), 0.47, -y - c * (i * 0.12 - 0.2), 0, dreh); for (let i = 0; i < 3; i++) b.box(1.7, 0.09, 0.03, 0x7a5636, x + s * 0.26, 0.6 + i * 0.13, -y - c * 0.26, 0, dreh); for (const e of [-0.7, 0.7]) b.box(0.06, 0.46, 0.5, eisen, x + c * e, 0.25, -y - s * e, 0, dreh); return this; }

  /** Alles zusammenfassen. Danach kostet jedes Stück nur einen Aufruf. */
  fertig() {
    for (const f of Object.values(this.boden)) if (f.g.length) { const m = new THREE.Mesh(mergeGeometries(f.g), f.mat); m.receiveShadow = true; this.scene.add(m); this.boeden.push(m); }
    const W = waende(), lege = (o: any, k: string, feld: number) => { const [x, y] = k.split('|').slice(-2).map((q) => (Number(q) + 0.5) * feld); this.scene.add(o); this.teile.push({ o, x, y }); };
    for (const [k, b] of this.stueck) lege(b.mesh({ env: 0.7 }), k, FELD);
    for (const [k, b] of this.hell) { const m = new THREE.Mesh(b.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); this.nachts.add(m); this.teile.push({ o: m, x: (Number(k.split('|')[0]) + 0.5) * FELD, y: (Number(k.split('|')[1]) + 0.5) * FELD }); }
    for (const [k, g] of this.hecken) { const m = new THREE.Mesh(mergeGeometries(g), laubmat()); m.castShadow = m.receiveShadow = true; lege(m, k, FELD); }
    for (const [k, g] of this.haeuser) { const m = new THREE.Mesh(mergeGeometries(g), k[1] === 'l' ? W[Number(k[0])].low : W[Number(k[0])].up); m.castShadow = m.receiveShadow = true; lege(m, k, 60); }
    if (this.lampen.length) { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(12, 13).rotateX(-Math.PI / 2), schein(1, 1).material, this.lampen.length); this.lampen.forEach(([x, y], i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.125, -y))); m.frustumCulled = false; m.renderOrder = 1; this.nachts.add(m); }
    const { forms, barkMat } = baumformen(), je = new Map<string, number[][]>(); this.baeume.forEach((b, i) => { const k = `${i % 3}|${Math.floor(b[0] / FELD)}|${Math.floor(b[1] / FELD)}`; je.set(k, [...(je.get(k) ?? []), [...b, i]]); });
    for (const [k, l] of je) { const m = new THREE.InstancedMesh(forms[Number(k[0])], barkMat, l.length); l.forEach(([x, y, i], j) => m.setMatrixAt(j, new THREE.Matrix4().makeRotationY(i * 2.1).setPosition(x, 0.02, -y))); m.castShadow = m.receiveShadow = true; lege(m, k, FELD); }
    this.nachts.visible = false; this.scene.add(this.nachts); return this;
  }
  /** Was weit weg ist, bleibt aus. */
  zeige(x: number, y: number, weit = 105) { for (const t of this.teile) t.o.visible = Math.hypot(t.x - x, t.y - y) < weit; }
}
