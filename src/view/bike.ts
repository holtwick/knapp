import * as THREE from 'three';
import { Bag, skin } from './bag';

const SKIN = 0xb88767, HAIR = 0x2b1f1a;
/** Haare und Haut der Leute auf dem Gehweg, je nach Jacke. */
const LEUTE = [[HAIR, 0x94623f], [0x6b4a30, 0xcf9c78], [0xb08a50, 0xe3b596], [0x8d8a86, 0xb88767], [0x1d1715, 0x5a3a29], [0x8a4a22, 0xe3b596], [0x1d1715, 0xb88767]];
/** Was unter dem Helm hervorschaut. haar wie in HAARE: 0 kurz, 1 Zopf, 2 lang. y, z: Hinterkopf, tief: so weit steht der Rucksack nach hinten. */
function frisur(b: any, haar: number, c: number, y: number, z: number, tief: number) {
  if (haar === 1) b.blob(0.022, 0.022, 0.022, 0xe8e6df, 0, y, z + 0.02).rod([0, y, z + 0.02], [0, y - 0.07, z + tief * 0.45], 0.02, c, 12, 0.027).rod([0, y - 0.07, z + tief * 0.45], [0, y - 0.18, z + tief * 0.92], 0.027, c, 12, 0.025).rod([0, y - 0.18, z + tief * 0.92], [0, y - 0.27, z + tief], 0.025, c, 12, 0.008);
  if (haar === 2) { b.blob(0.108, 0.13, 0.06, c, 0, y - 0.04, z - 0.015); for (const s of [-1, -0.5, 0, 0.5, 1]) b.rod([s * 0.06, y - 0.05, z], [s * 0.085, y - 0.23, z + tief * 0.62], 0.055, c, 12, 0.04).blob(0.042, 0.05, 0.036, c, s * 0.085, y - 0.235, z + tief * 0.62); }
  return b;
}
export interface Outfit { coat: number; dark: number; pack: number; pocket: number; helmet: number; jeans: number; tube: number; haar?: number; haarfarbe?: number; haut?: number }
export const YOU: Outfit = { coat: 0x2f4a60, dark: 0x263c4e, pack: 0xffc20e, pocket: 0xe5aa06, helmet: 0xeeebe2, jeans: 0x31363f, tube: 0xe2e3e2 };
/** Aus den gewählten Farben wird ein ganzes Outfit, die dunkleren Töne ergeben sich. */
export const outfit = (f: { rucksack: number; helm: number; jacke: number; rad: number }, haar = 0, haarfarbe = HAIR, haut = SKIN): Outfit => {
  const tief = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
  return { ...YOU, coat: f.jacke, dark: tief(f.jacke, 0.7), pack: f.rucksack, pocket: tief(f.rucksack, 0.76), helmet: f.helm, tube: f.rad, haar, haarfarbe, haut };
};
export const MIKA: Outfit = { coat: 0x8e3b34, dark: 0x6f2d28, pack: 0x4a5560, pocket: 0x3c4650, helmet: 0x2c3a3a, jeans: 0x4a5a70, tube: 0x2f6a5c, haar: 1, haarfarbe: 0x8a4a22, haut: 0xcf9c78 };
const up = new THREE.Vector3(0, 1, 0);
const span = (m: any, p: any, q: any) => { m.position.copy(p).add(q).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(up, q.clone().sub(p).normalize()); };

/** Du oder Mika. Ohne Gesicht. Dein gelber Rucksack ist auch von Weitem zu erkennen. */
export function makeRider(c: Outfit, leer = false): any {
  const o = new THREE.Group(), body = new Bag(), rechts = new Bag(), bike = new Bag();
  const tube = c.tube, haut = c.haut ?? SKIN, black = 0x17191b, R = 0.345, F = -0.56, B = 0.52;
  bike.rod([0, 0.3, 0.05], [0, 0.84, 0.21], 0.019, tube, 12).rod([0, 0.3, 0.05], [0, 0.79, -0.385], 0.024, tube, 12).rod([0, 0.79, 0.19], [0, 0.85, -0.37], 0.019, tube, 12);
  bike.rod([0, 0.98, -0.345], [0, 0.72, -0.415], 0.023, tube, 12).rod([0, 0.84, 0.21], [0, 0.93, 0.235], 0.014, 0x9da2a6);
  for (const s of [-1, 1]) {
    bike.rod([s * 0.05, 0.73, -0.41], [s * 0.05, R, F], 0.014, tube).rod([s * 0.05, 0.3, 0.05], [s * 0.05, R, B], 0.011, tube).rod([s * 0.03, 0.8, 0.19], [s * 0.05, R, B], 0.01, tube);
    bike.rod([0, 1.0, -0.34], [s * 0.24, 1.035, -0.29], 0.0125, black, 10).rod([s * 0.22, 1.033, -0.295], [s * 0.31, 1.03, -0.24], 0.018, 0x5b4030, 10).rod([s * 0.2, 1.02, -0.31], [s * 0.27, 1.0, -0.33], 0.006, 0x9da2a6);
    bike.rod([s * 0.06, 0.36, B + 0.02], [s * 0.07, 0.75, 0.62], 0.006, black);
  }
  bike.blob(0.075, 0.035, 0.14, black, 0, 0.945, 0.25).add(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 24), 0x8d9296, 0.06, 0.3, 0.05, 0, 0, Math.PI / 2);
  bike.box(0.13, 0.012, 0.42, black, 0, 0.765, 0.56);                                            // Gepäckträger
  for (const [z, a] of [[F, 1.05], [B, 0.75]]) bike.add(new THREE.TorusGeometry(R + 0.035, 0.022, 6, 20, 2.2), black, 0, R, z, 0, Math.PI / 2, a); // Schutzbleche
  bike.soft(0.07, 0.07, 0.07, 0.02, 0x2a2d30, 0, 0.9, -0.405).soft(0.09, 0.05, 0.03, 0.01, 0x8a1a16, 0, 0.72, 0.775);
  o.add(bike.mesh({ rough: 0.4, metal: 0.25 }));
  const lichter: any[] = [], glow = (c: number, w: number, h: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(0, y, z); o.add(m); lichter.push(m); };
  glow(0xfff4d6, 0.045, 0.045, 0.9, -0.436); glow(0xff3a2a, 0.07, 0.028, 0.72, 0.79);

  // Oberkörper: eine durchgehende Haut von der Hüfte bis zum Hals, leicht vorgebeugt
  const torso = skin([
    { c: [0, 0.9, 0.205], a: 0.02, b: 0.02 }, { c: [0, 0.93, 0.2], a: 0.145, b: 0.115 }, { c: [0, 1.03, 0.175], a: 0.158, b: 0.122 }, { c: [0, 1.15, 0.13], a: 0.162, b: 0.122 },
    { c: [0, 1.27, 0.078], a: 0.178, b: 0.128 }, { c: [0, 1.37, 0.03], a: 0.18, b: 0.115 }, { c: [0, 1.435, -0.005], a: 0.125, b: 0.088 }, { c: [0, 1.475, -0.025], a: 0.07, b: 0.068 }, { c: [0, 1.5, -0.038], a: 0.062, b: 0.06 },
  ]);
  body.add(torso.geo, c.coat).add(torso.band([[1.1, 0], [1.1, 180], [1.1, 360]], 0.05, 0.004), c.dark);
  body.add(new THREE.TorusGeometry(0.066, 0.024, 7, 16), c.dark, 0, 1.468, -0.008, Math.PI / 2 - 0.45, 0, 0, [1.12, 1.2, 1.1]);
  body.rod([0, 1.46, -0.02], [0, 1.56, -0.075], 0.05, haut, 10);
  // Gurte laufen auf der Jacke: Rücken, Schulter, Brust, unter dem Arm zurück
  for (const side of [1, -1]) {
    const w = (d: number) => (side > 0 ? d : 180 - d);
    body.add(torso.band([[4.6, -62], [5.4, -48], [5.95, -22], [5.98, 22], [5.4, 52], [4.6, 62], [3.8, 50], [3.2, 22], [2.95, -12], [2.9, -44]].map(([u, d]) => [u, w(d)]), 0.034, 0.007), c.pocket);
  }
  // Der Rucksack sitzt mit etwas Abstand hinter dem Rücken
  body.soft(0.27, 0.4, 0.15, 0.06, c.pack, 0, 1.235, 0.292, -0.4).soft(0.2, 0.17, 0.06, 0.028, c.pocket, 0, 1.11, 0.402, -0.4).box(0.19, 0.018, 0.012, 0xf4f4ee, 0, 1.208, 0.42, -0.4);
  // Kopf mit Helm
  body.blob(0.088, 0.115, 0.1, haut, 0, 1.6, -0.105).blob(0.094, 0.085, 0.085, c.haarfarbe ?? HAIR, 0, 1.585, -0.06); frisur(body, c.haar ?? 0, c.haarfarbe ?? HAIR, 1.585, 0.015, 0.35);
  for (const s of [-1, 1]) body.blob(0.015, 0.028, 0.02, haut, s * 0.09, 1.59, -0.09);
  body.add(new THREE.SphereGeometry(1, 22, 12, 0, 6.2832, 0, 1.62), c.helmet, 0, 1.63, -0.1, 0.1, 0, 0, [0.122, 0.125, 0.152]);
  for (const x of [-0.055, 0, 0.055]) body.blob(0.012, 0.012, 0.085, 0x24282c, x, 1.752 - Math.abs(x) * 0.42, -0.075, 0.12);
  for (const s of [-1, 1]) {
    // Ärmel beginnt im Oberkörper und endet am Handschuh
    const q = s > 0 ? rechts : body;
    q.add(skin([{ c: [s * 0.1, 1.385, 0.02], a: 0.05, b: 0.05 }, { c: [s * 0.165, 1.375, 0.012], a: 0.068, b: 0.07 }, { c: [s * 0.222, 1.31, -0.02], a: 0.06, b: 0.062 }, { c: [s * 0.262, 1.23, -0.058], a: 0.051, b: 0.052 }, { c: [s * 0.282, 1.175, -0.105], a: 0.046, b: 0.047 }, { c: [s * 0.281, 1.125, -0.175], a: 0.041, b: 0.041 }, { c: [s * 0.276, 1.082, -0.235], a: 0.034, b: 0.034 }, { c: [s * 0.275, 1.07, -0.252], a: 0.02, b: 0.02 }], [0, 0.5, 0.87], 10, 2).geo, c.coat);
    q.blob(0.035, 0.032, 0.05, 0x1d2226, s * 0.272, 1.058, -0.262);
  }
  const cloth = body.mesh({ rough: 0.88, env: 0.8 }); cloth.material.side = THREE.DoubleSide; const arm = rechts.mesh({ rough: 0.88, env: 0.8 }); arm.material.side = THREE.DoubleSide; if (!leer) o.add(cloth, arm);
  // Ausgestreckter Arm: das Zeichen nach rechts
  const zeichen = new Bag().rod([0.12, 1.37, 0.01], [0.24, 1.35, -0.01], 0.066, c.coat, 14, 0.06).rod([0.24, 1.35, -0.01], [0.56, 1.33, -0.05], 0.06, c.coat, 14, 0.048).rod([0.56, 1.33, -0.05], [0.82, 1.33, -0.09], 0.048, c.coat, 14, 0.038).blob(0.065, 0.028, 0.036, 0x1d2226, 0.88, 1.33, -0.1).mesh({ rough: 0.88, env: 0.8 }); zeichen.visible = false; if (!leer) o.add(zeichen);
  const zeige = (an: boolean) => { zeichen.visible = an; arm.visible = !an; };

  const spokes = new Bag().add(new THREE.TorusGeometry(R - 0.017, 0.017, 6, 32), 0x131416).add(new THREE.TorusGeometry(R - 0.042, 0.009, 4, 32), 0xb4babe).rod([0, 0, -0.04], [0, 0, 0.04], 0.018, 0x9da2a6);
  for (let i = 0; i < 16; i++) spokes.rod([0, 0, i % 2 ? 0.02 : -0.02], [Math.cos(i * 0.3927) * (R - 0.045), Math.sin(i * 0.3927) * (R - 0.045), 0], 0.0022, 0xb9bdc0, 4);
  spokes.box(0.05, 0.02, 0.012, 0xffb020, 0.2, 0, 0).box(0.05, 0.02, 0.012, 0xffb020, -0.2, 0, 0);
  const rim = spokes.mesh({ rough: 0.5, metal: 0.3 });
  const wheels = [F, B].map((z) => { const m = rim.clone(), g = new THREE.Group(); m.rotation.y = Math.PI / 2; g.add(m); g.position.set(0, R, z); o.add(g); return g; });

  // Beine: Hüfte – Knie – Pedal, zwei Gelenke gerechnet
  const mat = new THREE.MeshStandardMaterial({ color: c.jeans, roughness: 0.92 });
  const part = (g: any) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.visible = !leer; o.add(m); return m; };
  const limb = (len: number, r1: number, r2: number) => part(new THREE.CylinderGeometry(r1, r2, len, 16));
  const T = 0.42, U = 0.43;
  const shoe = new Bag().blob(0.047, 0.045, 0.125, 0xe9e6de, 0, 0.012, -0.03).soft(0.084, 0.022, 0.25, 0.01, 0xb9b6ae, 0, -0.027, -0.03).box(0.1, 0.018, 0.08, black, 0, -0.05, -0.02);
  const legs = [-1, 1].map((s) => {
    const f = shoe.mesh(); f.visible = !leer; o.add(f);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.165, 8), new THREE.MeshStandardMaterial({ color: 0x8d9296, roughness: 0.4, metalness: 0.5 })); o.add(arm);
    // Unten ist b das Schienbein: von Knie (dick) zu Knöchel (schmal)
    return { s, a: limb(T, 0.062, 0.085), b: limb(U, 0.042, 0.06), knee: part(new THREE.SphereGeometry(0.063, 14, 12)), hip: part(new THREE.SphereGeometry(0.088, 14, 12)), f, arm };
  });

  function pose(dist: number, crank: number, sway: number, stand = 0) {
    for (const w of wheels) w.rotation.x = -dist / R;
    for (const l of legs) {
      const a = crank + (l.s > 0 ? Math.PI : 0), down = l.s < 0 ? stand : 0;  // im Stand ein Fuß auf dem Boden
      const pedal = new THREE.Vector3(l.s * 0.11, 0.33 + Math.cos(a) * 0.165, 0.05 - Math.sin(a) * 0.165);
      const hip = new THREE.Vector3(l.s * 0.085, 0.97, 0.2), foot = pedal.clone().lerp(new THREE.Vector3(-0.27, 0.06, 0.02), down);
      const d = foot.clone().sub(hip); if (d.length() > T + U - 0.005) foot.copy(hip).addScaledVector(d.normalize(), T + U - 0.005);
      const n = foot.distanceTo(hip), along = (T * T - U * U + n * n) / (2 * n), off = Math.sqrt(Math.max(0, T * T - along * along));
      const dir = foot.clone().sub(hip).normalize(), out = new THREE.Vector3(0, 0, -1); out.addScaledVector(dir, -out.dot(dir)).normalize();
      const knee = hip.clone().addScaledVector(dir, along).addScaledVector(out, off);
      span(l.a, knee, hip); span(l.b, foot, knee); l.a.rotateX(Math.PI); l.b.rotateX(Math.PI);
      l.knee.position.copy(knee); l.hip.position.copy(hip); l.f.position.copy(foot).add(new THREE.Vector3(0, -0.01, 0));
      span(l.arm, new THREE.Vector3(l.s * 0.075, 0.3, 0.05), new THREE.Vector3(l.s * 0.08, pedal.y - 0.03, pedal.z));
    }
    o.rotation.z = sway + stand * 0.06;
  }
  pose(0, 0.6, 0);
  return Object.assign(o, { pose, lichter, zeige });
}

/** Jemand auf dem Gehweg. */
export function makeWalker(coat: number, bag = false, you?: Outfit): any {
  const o = new THREE.Group(), b = new Bag(), [leutHaar, leutHaut] = LEUTE[coat % LEUTE.length], haut = you ? you.haut ?? SKIN : leutHaut, legs = you?.jeans ?? 0x262a31, shoes = you ? 0xe9e6de : 0x16181a;
  if (you) {
    // Du von hinten, bildfüllend: durchgehende Jacke, Gurte und Rucksack wie auf dem Rad
    const torso = skin([{ c: [0, 0.8, 0], a: 0.02, b: 0.02 }, { c: [0, 0.82, 0], a: 0.165, b: 0.125 }, { c: [0, 0.95, 0], a: 0.17, b: 0.128 }, { c: [0, 1.12, 0], a: 0.168, b: 0.125 }, { c: [0, 1.28, 0], a: 0.182, b: 0.128 }, { c: [0, 1.39, 0], a: 0.178, b: 0.112 }, { c: [0, 1.45, 0], a: 0.115, b: 0.085 }, { c: [0, 1.49, -0.005], a: 0.07, b: 0.066 }]);
    b.add(torso.geo, coat).add(torso.band([[1.2, 0], [1.2, 180], [1.2, 360]], 0.05, 0.004), you.dark).add(new THREE.TorusGeometry(0.07, 0.03, 8, 18), you.dark, 0, 1.475, 0.01, Math.PI / 2 - 0.2, 0, 0, [1.1, 1.2, 1]);
    for (const side of [1, -1]) {
      const w = (d: number) => (side > 0 ? d : 180 - d);
      b.add(torso.band([[4.3, -60], [5, -46], [5.5, -20], [5.5, 22], [5, 50], [4.2, 60], [3.4, 48], [2.9, 20], [2.7, -14], [2.7, -44]].map(([u, d]) => [u, w(d)]), 0.034, 0.007), you.pocket);
    }
    b.soft(0.28, 0.42, 0.16, 0.06, you.pack, 0, 1.2, 0.215).soft(0.21, 0.18, 0.06, 0.028, you.pocket, 0, 1.08, 0.315).box(0.2, 0.018, 0.012, 0xf4f4ee, 0, 1.19, 0.342);
  } else b.blob(0.2, 0.2, 0.13, coat, 0, 1.33, 0).blob(0.18, 0.27, 0.13, coat, 0, 1.1, 0).add(new THREE.CylinderGeometry(0.17, 0.21, 0.34, 16), coat, 0, 0.87, 0, 0, 0, 0, [1, 1, 0.72]);
  b.rod([0, 1.46, 0], [0, 1.56, -0.01], 0.05, haut, 10).blob(0.105, 0.06, 0.09, you ? you.dark : 0x8b3f35, 0, 1.49, 0);
  const head = new THREE.Group(); head.position.y = 1.55;
  const hc = you ? you.haarfarbe ?? HAIR : leutHaar; head.add(frisur(new Bag().blob(0.085, 0.115, 0.1, haut, 0, 0.09, -0.015).blob(0.096, 0.1, 0.105, hc, 0, 0.13, 0.015).blob(0.014, 0.018, 0.02, haut, 0, 0.08, -0.115), you ? you.haar ?? 0 : bag ? 2 : 0, hc, 0.09, 0.1, you ? 0.24 : 0.08).mesh({ rough: 0.92 }));
  if (bag) b.soft(0.1, 0.26, 0.3, 0.03, 0x6a4a30, 0.27, 0.92, 0.02).rod([0.24, 1.05, 0.02], [-0.12, 1.45, 0], 0.012, 0x6a4a30);
  o.add(b.mesh({ rough: 0.92 }), head);
  const limb = (s: number, arm: boolean) => {
    const g = new THREE.Group(), q = new Bag();
    if (arm) q.blob(0.059, 0.057, 0.059, coat, 0, -0.012, 0).rod([0, 0, 0], [s * 0.05, -0.3, 0.02], 0.056, coat, 12, 0.046).rod([s * 0.05, -0.3, 0.02], [s * 0.05, -0.55, -0.05], 0.046, coat, 12, 0.037).blob(0.033, 0.045, 0.035, haut, s * 0.05, -0.6, -0.06);
    else q.rod([0, 0, 0], [0, -0.42, -0.01], 0.085, legs, 12, 0.062).rod([0, -0.42, -0.01], [0, -0.8, 0.02], 0.062, legs, 12, 0.045).blob(0.05, 0.045, 0.13, shoes, 0, -0.81, -0.04);
    g.add(q.mesh()); g.position.set(s * (arm ? 0.21 : 0.085), arm ? 1.42 : 0.86, 0); o.add(g); return { g, k: arm ? -0.32 * s : 0.42 * s };
  };
  const all = [limb(-1, false), limb(1, false), limb(-1, true), limb(1, true)];
  let last = NaN, stand = 0;
  /** d: gegangene Strecke, t: Zeit, look: Kopfdrehung. Wer steht, stellt die Füße zusammen und verlagert das Gewicht. */
  const walk = (d: number, t: number, look = 0) => {
    const still = Math.abs(d - last) < 1e-5 ? 1 : 0; stand = Number.isNaN(last) ? still : stand + (still - stand) * 0.14; last = d;
    const shift = Math.sin(t * 1.5) * stand;
    all.forEach((l, i) => { l.g.rotation.x = Math.sin(d * 4.3) * l.k * (1 - stand) + (i > 1 ? shift * 0.07 * (i === 2 ? 1 : -1) : 0); l.g.rotation.z = i < 2 ? -shift * 0.035 : 0; });
    o.rotation.z = shift * 0.035; head.rotation.y += (look - head.rotation.y) * 0.12;
  };
  return Object.assign(o, { walk, glieder: all.map((l) => l.g), kopf: head });
}

/** Du oder Mika auf dem Scooter. Wer schiebt, geht links daneben, eine Hand am Lenker. */
export function makeRoller(c: Outfit): any {
  const o = new THREE.Group(), fahrzeug = new THREE.Group(), b = new Bag(1), black = 0x17191b, R = 0.115, V = -0.56, H = 0.46;
  b.soft(0.17, 0.05, 0.74, 0.02, black, 0, 0.15, -0.02).box(0.14, 0.008, 0.62, 0x2c3034, 0, 0.178, -0.02).box(0.012, 0.018, 0.6, c.tube, 0.088, 0.15, -0.02).box(0.012, 0.018, 0.6, c.tube, -0.088, 0.15, -0.02);
  b.rod([0, 0.16, -0.36], [0, 0.3, -0.5], 0.03, black, 12).rod([0, 0.24, -0.52], [0, 1.13, -0.4], 0.024, c.tube, 14).rod([0, 0.3, -0.515], [0, 0.42, -0.5], 0.034, black, 14);
  for (const s of [-1, 1]) b.rod([s * 0.045, R, V], [s * 0.035, 0.28, -0.52], 0.013, black, 8).rod([0, 1.13, -0.4], [s * 0.16, 1.14, -0.39], 0.014, black, 10).rod([s * 0.15, 1.14, -0.39], [s * 0.27, 1.14, -0.37], 0.019, 0x33383c, 10).rod([s * 0.14, 1.13, -0.41], [s * 0.21, 1.1, -0.45], 0.006, 0x9da2a6);
  b.soft(0.06, 0.035, 0.09, 0.012, 0x24282c, 0, 1.155, -0.4).add(new THREE.TorusGeometry(R + 0.03, 0.02, 6, 16, 1.9), black, 0, R, H, 0, Math.PI / 2, 0.5).box(0.07, 0.085, 0.006, 0xe9e9e4, 0, 0.27, H + 0.15, 0.25).box(0.05, 0.012, 0.007, 0x2f5ea8, 0, 0.247, H + 0.155, 0.25);
  fahrzeug.add(b.mesh({ rough: 0.45, metal: 0.25 }));
  const rad = new Bag(1).add(new THREE.TorusGeometry(R - 0.03, 0.03, 10, 26), 0x131416, 0, 0, 0, 0, Math.PI / 2, 0).add(new THREE.CylinderGeometry(R - 0.045, R - 0.045, 0.045, 20), 0x8d9296, 0, 0, 0, 0, 0, Math.PI / 2).box(0.05, 0.02, 0.09, 0x3a3f44, 0, 0, 0).mesh({ rough: 0.6 });
  const raeder = [V, H].map((z) => { const m = rad.clone(); m.position.set(0, R, z); fahrzeug.add(m); return m; });
  for (const [f, y, z] of [[0xfff4d6, 1.04, -0.445], [0xff3a2a, 0.33, H + 0.135]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.02), new THREE.MeshBasicMaterial({ color: f, toneMapped: false })); m.position.set(0, y, z); fahrzeug.add(m); }
  const mensch = makeWalker(c.coat, false, c), helm = new Bag(1).add(new THREE.SphereGeometry(1, 22, 12, 0, 6.2832, 0, 1.62), c.helmet, 0, 0.135, 0, 0.06, 0, 0, [0.123, 0.128, 0.148]);
  for (const x of [-0.055, 0, 0.055]) helm.blob(0.012, 0.012, 0.085, 0x24282c, x, 0.26 - Math.abs(x) * 0.42, 0.02, 0.06);
  mensch.kopf.add(helm.mesh({ rough: 0.5 })); o.add(fahrzeug, mensch);
  /** dist: gefahrene Strecke, t: Zeit, ab: 0 steht drauf, 1 schiebt, sway: leichtes Pendeln. */
  const pose = (dist: number, t: number, ab: number, sway = 0) => {
    for (const r of raeder) r.rotation.x = -dist / R;
    const [bl, br, al, ar] = mensch.glieder, k = 1 - ab;
    mensch.walk(ab > 0.5 ? dist : 0, t);
    mensch.position.set(-0.42 * ab, 0.165 * k, 0.07 * k + 0.02);
    // Auf dem Brett: ein Fuß vorn, einer hinten, Knie locker, beide Hände am Lenker.
    bl.rotation.x = bl.rotation.x * ab + 0.24 * k; br.rotation.x = br.rotation.x * ab - 0.22 * k; bl.rotation.z = 0.05 * k; br.rotation.z = -0.05 * k;
    al.rotation.x = al.rotation.x * ab + 0.8 * k; al.rotation.z = 0.06 * k; ar.rotation.x = 0.8 * k + 0.7 * ab; ar.rotation.z = -0.06 * k - 0.04 * ab;
    mensch.rotation.x = -0.03 * k; o.rotation.z = sway * k;
  };
  pose(0, 0, 0);
  return Object.assign(o, { pose, mensch });
}

/** Was der Mann in den Händen hat: Schlüsselbund und Handy, nur aus seiner Sicht zu sehen. */
export function makeHaende(): any {
  const b = new Bag(1), haut = 0xb98a6c, metall = 0xb9bdc1, jacke = 0x4a4f45;
  for (const s of [-1, 1]) {
    b.rod([s * 0.21, -0.12, 0.22], [s * 0.115, 0, 0.02], 0.043, jacke, 14, 0.036).blob(0.036, 0.026, 0.05, haut, s * 0.1, 0.008, -0.02, 0.2, s * 0.25);
    for (let i = 0; i < 4; i++) b.blob(0.0095, 0.0095, 0.03, haut, s * (0.082 + i * 0.016), 0.004 - i * 0.003, -0.066 + i * 0.004, 0.35, s * 0.2);
    b.blob(0.011, 0.012, 0.03, haut, s * 0.064, 0.02, -0.03, 0.1, s * -0.5);
  }
  b.soft(0.075, 0.011, 0.15, 0.006, 0x14171a, -0.098, 0.032, -0.06, 0.18, 0.12).box(0.066, 0.001, 0.136, 0x3b5a78, -0.098, 0.0385, -0.061, 0.18, 0.12);
  b.add(new THREE.TorusGeometry(0.02, 0.0025, 6, 20), metall, 0.066, 0.03, -0.08, 1.2);
  for (const [a, l] of [[-0.5, 0.055], [0.05, 0.062], [0.6, 0.05]]) b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.003, 14), metall, 0.066 + Math.sin(a) * 0.022, 0.026, -0.1 - Math.cos(a) * 0.012).box(0.007, 0.003, l, metall, 0.066 + Math.sin(a) * (0.03 + l / 2), 0.026, -0.106 - Math.cos(a) * (0.012 + l / 2), 0, -a);
  return b.mesh({ rough: 0.55, metal: 0.1 });
}

/** Die Haustür: geht nach innen auf. Nullpunkt ist das Scharnier. */
export function makeHaustuer(breit: number, hoch: number): any {
  const o = new THREE.Group(), b = new Bag(1), holz = 0x2f4a3f;
  b.soft(0.06, hoch, breit, 0.012, holz, 0, hoch / 2, breit / 2).soft(0.075, 0.6, breit * 0.62, 0.01, 0x294137, 0, 0.55, breit / 2);
  for (const s of [-1, 1]) b.rod([s * 0.03, 1.05, breit - 0.1], [s * 0.075, 1.05, breit - 0.1], 0.011, 0xc2c6c8, 10).rod([s * 0.075, 1.05, breit - 0.1], [s * 0.075, 1.05, breit - 0.23], 0.011, 0xc2c6c8, 10);
  const glas = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.82, breit * 0.56), new THREE.MeshStandardMaterial({ color: 0x9fb0b8, roughness: 0.25, emissive: 0xffd9a0, emissiveIntensity: 0.22 })); glas.position.set(0, 1.55, breit / 2);
  o.add(b.mesh({ rough: 0.6 }), glas); return o;
}
