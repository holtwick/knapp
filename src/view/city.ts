import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Bag } from './bag';
import { SCENE as S } from '../sim/scene';
import { type Spot, parkedCars } from './car';
import { type Wall, asphalt, bikeDecal, bikeSign, bikeway, facade, rng, slabs } from './paint';

// Weltachsen im Bild: x nach rechts, y nach oben, −z in Fahrtrichtung.
export const SUN = new THREE.Vector3(0.972, 0.19, 0.012).normalize();
/** Tageszeiten und Wetter: Sonnenstand, Himmel, Licht. Werte über 1 sind Absicht, die Kamera belichtet sie herunter. */
export const LICHT = {
  morgen: { sun: [0.972, 0.19, 0.012], kalt: [0.42, 0.52, 0.66], warm: [1.05, 0.66, 0.42], oben: [0.10, 0.22, 0.44], wolke: [1.35, 0.80, 0.54], scheibe: 1, fog: 0x9aa7b6, sonne: 0xffb877, stark: 6.4, rund: 1.35, hemi: 0xb4cbe8, env: 0.62, fenster: 1.1, hell: 1.05, lampen: 0 },
  nachmittag: { sun: [-0.80, 0.50, 0.33], kalt: [0.50, 0.64, 0.80], warm: [0.92, 0.86, 0.76], oben: [0.09, 0.27, 0.58], wolke: [1.15, 1.08, 0.98], scheibe: 1, fog: 0xb3c0cb, sonne: 0xffe2b8, stark: 5.2, rund: 1.5, hemi: 0xc4d8ee, env: 0.7, fenster: 0.35, hell: 1.0, lampen: 0 },
  abend: { sun: [-0.93, 0.30, -0.21], kalt: [0.10, 0.14, 0.24], warm: [0.46, 0.24, 0.20], oben: [0.018, 0.035, 0.09], wolke: [0.42, 0.24, 0.24], scheibe: 0, fog: 0x2f3a4c, sonne: 0x8fa6d8, stark: 1.1, rund: 1.05, hemi: 0x8094c0, env: 0.34, fenster: 1.7, hell: 1.2, lampen: 1 },
  mittag: { sun: [0.46, 0.74, 0.50], kalt: [0.52, 0.66, 0.84], warm: [0.82, 0.84, 0.84], oben: [0.10, 0.29, 0.62], wolke: [1.15, 1.14, 1.10], scheibe: 1, fog: 0xb9c7d4, sonne: 0xfff1d8, stark: 5.0, rund: 1.6, hemi: 0xcbdcf0, env: 0.74, fenster: 0.18, hell: 0.98, lampen: 0 },
  regen: { sun: [-0.55, 0.62, 0.40], kalt: [0.17, 0.21, 0.27], warm: [0.21, 0.23, 0.27], oben: [0.09, 0.12, 0.17], wolke: [0.24, 0.27, 0.32], scheibe: 0, fog: 0x36414d, sonne: 0xa9b8cc, stark: 0.7, rund: 1.25, hemi: 0x8b9cb4, env: 0.55, fenster: 1.5, hell: 1.15, lampen: 1 },
  nacht: { sun: [-0.40, 0.70, 0.52], kalt: [0.035, 0.05, 0.10], warm: [0.05, 0.055, 0.10], oben: [0.008, 0.014, 0.04], wolke: [0.06, 0.07, 0.11], scheibe: 0, fog: 0x121927, sonne: 0x8fa6d8, stark: 0.75, rund: 0.85, hemi: 0x7084b4, env: 0.22, fenster: 1.8, hell: 1.3, lampen: 1 },
} as const;
const himmel = { sun: { value: SUN }, kalt: { value: new THREE.Vector3() }, warmc: { value: new THREE.Vector3() }, oben: { value: new THREE.Vector3() }, wolke: { value: new THREE.Vector3() }, scheibe: { value: 1 } };
export function stelleHimmel(l: keyof typeof LICHT) {
  const k = LICHT[l]; SUN.set(...k.sun).normalize(); himmel.kalt.value.set(...k.kalt); himmel.warmc.value.set(...k.warm); himmel.oben.value.set(...k.oben); himmel.wolke.value.set(...k.wolke); himmel.scheibe.value = k.scheibe;
}
stelleHimmel('morgen');

export function sky(r = 300): any {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: himmel,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 sun, kalt, warmc, oben, wolke; uniform float scheibe;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      float fb(vec2 p){ float a = 0., w = .5; for(int i=0;i<4;i++){ a += w*ns(p); p = p*2.03+7.; w *= .5; } return a; }
      void main(){
        vec3 n = normalize(d); float h = clamp(n.y, 0., 1.), s = max(dot(n, sun), 0.);
        float warm = pow(s * .5 + .5, 3.);
        vec3 c = mix(mix(kalt, warmc, warm), oben, pow(h, .5));
        vec2 q = n.xz / (n.y + .16);
        float cl = smoothstep(.46, .82, fb(q * vec2(1.1, 2.6))) * smoothstep(.02, .22, h);
        c = mix(c, mix(kalt * 1.08, wolke, warm), cl * .62);
        c += scheibe * (vec3(1.,.62,.32) * pow(s, 22.) * .5 + vec3(1.,.8,.55) * pow(s, 260.) * 1.2 + vec3(6.,5.,3.6) * smoothstep(.9990, .9995, s));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const k = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m);
  k.frustumCulled = false; k.renderOrder = -1;
  return k;
}

/** Kleine Ersatzwelt, aus der die Spiegelungen auf Lack und Glas entstehen. */
export function reflections(): any {
  const w = new THREE.Scene(); w.add(sky(80));
  const b = (c: number, x: number, h: number, z: number, d: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(6, h, d), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, h / 2 - 1.2, z); w.add(m); };
  for (let i = 0; i < 6; i++) { b([0x6d5140, 0x8a6a4c, 0x5d5148][i % 3], -14, 15 + (i % 3) * 2, -40 + i * 16, 15); if (i !== 2) b([0x2d333b, 0x353a40, 0x292f37][i % 3], 14, 14 + (i % 2) * 3, -40 + i * 16, 15); }
  const g = new THREE.Mesh(new THREE.CircleGeometry(80, 24), new THREE.MeshBasicMaterial({ color: 0x33373c })); g.rotation.x = -Math.PI / 2; g.position.y = -1.2; w.add(g);
  return w;
}

/** Abschnitte von 45 Metern: Was hinter der Kamera liegt, wird gar nicht erst gezeichnet. */
function pieces() {
  const all = new Map<number, Bag>();
  return { at: (y: number) => { const k = Math.floor(y / 45); let b = all.get(k); if (!b) all.set(k, (b = new Bag())); return b; }, all };
}

let WAENDE: Wall[] | null = null, BAEUME: { forms: any[]; barkMat: any } | null = null;
/** Vier Fassaden, die sich alle Orte teilen. */
export const waende = (): Wall[] => (WAENDE ??= [facade(11, '#a8957a', '#d3c7b0', 0.24), facade(27, '#71808a', '#c3c7c5', 0.3), facade(53, '#b9a88c', '#e0d7c4', 0.18), facade(91, '#94685a', '#cfbfa9', 0.27)]);
/** Drei Bäume im Herbst, für alle Orte dieselben. */
export function baumformen() {
  if (BAEUME) return BAEUME;
  const barkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const forms = [1, 2, 3].map((q) => {
    const t = new Bag(), z = rng(q * 971), bark = 0x4a4038;
    const grow = (p: any, d: any, len: number, rad: number, depth: number) => {
      const e = p.clone().addScaledVector(d, len); t.rod(p.toArray(), e.toArray(), rad, bark, depth > 3 ? 8 : depth > 1 ? 4 : 3, rad * 0.7);
      if (depth < 2) for (let i = 0; i < 2; i++) if (z() < 0.62) t.add(new THREE.PlaneGeometry(0.15, 0.12), [0xb8772f, 0x9a5a26, 0xc79a3e, 0x7d4a22][Math.floor(z() * 4)], e.x + (z() - 0.5) * 0.35, e.y - z() * 0.2, e.z + (z() - 0.5) * 0.35, z() * 3, z() * 3, z() * 3);
      if (!depth) return;
      const n = depth > 3 ? 4 : z() < 0.45 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + z() * 1.6, s = 0.42 + z() * 0.3, v = new THREE.Vector3(Math.cos(a) * s, 0, Math.sin(a) * s).add(d).normalize(); v.y += 0.12;
        grow(e, v.normalize(), len * (depth > 3 ? 0.56 : 0.76) * (0.85 + z() * 0.3), rad * 0.62, depth - 1);
      }
    };
    grow(new THREE.Vector3(), new THREE.Vector3((z() - 0.5) * 0.06, 1, (z() - 0.5) * 0.06).normalize(), 2.5, 0.15, 5);
    return t.geometry();
  });
  return (BAEUME = { forms, barkMat });
}

export function buildCity(scene: any): { sky: any; lampen: any; update: (y: number, back: boolean, skip: number, ghosts?: readonly number[]) => void } {
  const dome = sky(); scene.add(dome);
  scene.fog = new THREE.Fog(0x9aa7b6, 30, 210);
  const { from, to } = S.side, W = 230, r = rng(7);

  // Boden, je Belag ein Netz. Die Bilder liegen in Weltmaßen darauf.
  const floors: Record<string, { mat: any; tile: number; g: any[] }> = {
    road: { mat: asphalt(), tile: 4.5, g: [] }, walk: { mat: slabs(), tile: 2.4, g: [] }, bike: { mat: bikeway(), tile: 1.7, g: [] },
  };
  const plate = (k: string, x0: number, x1: number, y0: number, y1: number, top: number) => {
    const g = new THREE.BoxGeometry(x1 - x0, 0.3, y1 - y0).toNonIndexed(); g.translate((x0 + x1) / 2, top - 0.15, -(y0 + y1) / 2);
    const p = g.attributes.position, uv = g.attributes.uv, q = floors[k].tile;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / q, p.getZ(i) / q);
    floors[k].g.push(g);
  };
  const kerb = new Bag(), stone = 0xa3a6a5;
  const edge = (x0: number, x1: number, y0: number, y1: number) => kerb.box(x1 - x0, 0.3, y1 - y0, stone, (x0 + x1) / 2, -0.045, -(y0 + y1) / 2);
  plate('road', -3.2, 5.2, -W, W, 0); plate('road', 5.2, 120, from, to, 0.0);
  for (const [a, b] of [[-W, from], [to, W]]) {
    edge(5.2, 5.38, a, b); plate('bike', 5.38, 7.2, a, b, 0.092); plate('walk', 7.2, 10.3, a, b, 0.1);
  }
  plate('walk', 10.3, 120, from - 3, from - 0.16, 0.1); plate('walk', 10.3, 120, to + 0.16, to + 3, 0.1);
  edge(7.2, 120, from - 0.16, from); edge(7.2, 120, to, to + 0.16);
  // Vor dem Tor: Pflaster quer über den Gehweg, damit man die Einfahrt erkennt
  kerb.box(S.tor.wand - 7.2, 0.02, S.tor.breit + 0.3, 0x85827b, (S.tor.wand + 7.2) / 2, 0.098, -S.tor.y);
  edge(-3.38, -3.2, -W, W); plate('walk', -7.1, -3.38, -W, W, 0.1);
  for (const f of Object.values(floors)) { const m = new THREE.Mesh(mergeGeometries(f.g), f.mat); m.receiveShadow = true; scene.add(m); }

  // Rinne, Gullys und Kanaldeckel
  for (const [a, b] of [[-W, from], [to, W]]) kerb.box(0.22, 0.02, b - a, 0x6b6e70, 5.09, 0, -(a + b) / 2);
  for (let y = -80; y < 80; y += 19) if (y < from - 1 || y > to + 1) kerb.box(0.34, 0.02, 0.5, 0x24272a, 5.0, 0.004, -y);
  for (const [x, y] of [[1.2, -31], [-1.4, -12], [2.1, 6.4], [0.6, 27], [-0.9, -52]]) kerb.add(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 28), 0x3b3e41, x, 0.001, -y).add(new THREE.TorusGeometry(0.25, 0.012, 4, 24), 0x26282b, x, 0.011, -y, Math.PI / 2);
  scene.add(kerb.mesh({ cast: false }));

  // Markierungen
  const m = new Bag(), white = 0xdedbd1;
  const line = (x: number, y: number, w: number, l: number, h = 0) => m.box(w, 0.012, l, white, x, h + 0.004, -y);
  for (let y = -W; y < W; y += 6) if (y < from - 4 || y > to + 1) line(-0.1, y + 1.5, 0.12, 3);
  for (const [a, b] of [[-W, from - 1], [to + 1, W]]) line(3.05, (a + b) / 2, 0.1, b - a);
  for (let y = from + 0.4; y < to; y += 1) { line(5.4, y, 0.25, 0.5); line(7.2, y, 0.25, 0.5); }
  for (let x = 14; x < 110; x += 6) m.box(3, 0.012, 0.12, white, x, 0.004, -(from + to) / 2);
  scene.add(m.mesh({ cast: false, rough: 0.7 }));
  // In der Einmündung ist der Radweg rot eingefärbt
  const red = new THREE.Mesh(new THREE.PlaneGeometry(1.55, to - from), new THREE.MeshStandardMaterial({ color: 0x8a4238, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1 }));
  red.rotation.x = -Math.PI / 2; red.position.set(S.bikeX, 0.003, -(from + to) / 2); red.receiveShadow = true; scene.add(red);
  const decal = new THREE.MeshStandardMaterial({ map: bikeDecal(), transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const [y, h] of [[-104, 0.096], [-83, 0.096], [-62, 0.096], [-41, 0.096], [-22, 0.096], [-3.5, 0.096], [7, 0.008], [16, 0.096], [44, 0.096]]) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.5), decal); d.rotation.x = -Math.PI / 2; d.position.set(S.bikeX, h, -y); d.receiveShadow = true; scene.add(d);
  }

  // ---- Häuser: Putz, Gesimse, Fensterbänke, Balkone, Dach mit Gauben
  const walls = waende();
  const bodies: any[][] = walls.map(() => []), shops: any[][] = walls.map(() => []), trims = pieces(), sills: number[][] = [];
  const LOW = 3.7, FL = 3.2, BAY = 2.75;
  const block = (x: number, y: number, w: number, d: number, y0: number, h: number, v: number, low: boolean, shift: number, weg?: any[]) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const s = Math.max(1, Math.round((Math.abs(n.getX(i)) > 0.5 ? d : w) / BAY)) / 4;
      uv.setXY(i, uv.getX(i) * s + shift / 4, low ? uv.getY(i) : (uv.getY(i) * Math.round(h / FL)) / 4);
    }
    g.translate(x, y0 + h / 2, -y); if (weg) weg.push(g); else (low ? shops : bodies)[v].push(g);
  };
  const house = (x: number, y: number, w: number, d: number, floorsUp: number, k: number, side: number) => {
    const extra = trims.at(y), v = k % walls.length, h = LOW + floorsUp * FL, trim = [0xcfc3ac, 0xb9bebd, 0xdbd2bf, 0xc9b9a3][v], slate = [0x4a4442, 0x3d4349, 0x5a4038][k % 3];
    const T = S.tor, tor = side < 0 && y - d / 2 < T.y && y + d / 2 > T.y;
    const H = S.roller.tuer, flur = side < 0 && y - d / 2 < H.y && y + d / 2 > H.y;
    if (flur) {
      // Links und rechts die Läden wie sonst, dazwischen die Haustür. Dahinter ein kurzer Flur, den man nur sieht, wenn sie aufgeht.
      const a = H.y - BAY / 2, b = H.y + BAY / 2, u = y - d / 2, o = y + d / 2, putz = 0x8a6152, m = H.wand + H.tief / 2, seite = (BAY - H.breit) / 2, bw = 0.92, dunkel = 0x8d8474;
      block(x, (o + b) / 2, w, o - b, 0.08, LOW, v, true, k % 4); block(x, (a + u) / 2, w, a - u, 0.08, LOW, v, true, (k + Math.round((o - a) / BAY)) % 4);
      for (const s of [-1, 1]) {
        extra.box(0.36, LOW, seite, putz, H.wand + 0.18, LOW / 2 + 0.08, -(H.y + s * (H.breit + seite) / 2)).box(0.42, 0.45, seite, 0x4b4845, H.wand + 0.18, 0.3, -(H.y + s * (H.breit + seite) / 2));
        extra.box(0.14, H.hoch + 0.12, 0.14, trim, H.wand - 0.01, H.hoch / 2 + 0.14, -(H.y + s * (H.breit / 2 + 0.06)));
        extra.box(H.tief - 0.3, 3, 0.08, dunkel, m + 0.2, 1.58, -(H.y + s * (bw + 0.04))).box(H.tief - 0.3, 1.15, 0.03, 0x5f665c, m + 0.2, 0.66, -(H.y + s * (bw - 0.015)));
      }
      extra.box(0.36, LOW - H.hoch, H.breit, putz, H.wand + 0.18, (LOW + H.hoch) / 2 + 0.09, -H.y).box(0.16, 0.16, H.breit + 0.4, trim, H.wand - 0.03, H.hoch + 0.24, -H.y);
      extra.box(H.tief, 0.04, bw * 2, 0x6f6a62, m, 0.085, -H.y).box(H.tief, 0.05, bw * 2, 0xa39a88, m, 3, -H.y).box(0.08, 3, bw * 2, dunkel, H.wand + H.tief, 1.58, -H.y);
      for (let i = 0; i < 8; i++) extra.box(0.26, 0.13, 0.03, 0xa9aeb0, H.wand + 0.75 + (i % 4) * 0.3, 1.38 + Math.floor(i / 4) * 0.17, -(H.y - bw + 0.02));  // Briefkästen
      extra.box(0.03, 0.34, 0.2, 0xb9bdbf, H.wand - 0.02, 1.4, -(H.y + H.breit / 2 + 0.34)).box(0.5, 0.05, H.breit + 0.1, 0x8a867d, H.wand - 0.12, 0.09, -H.y);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.3), new THREE.MeshBasicMaterial({ color: 0xffdfae, toneMapped: false })); l.position.set(H.wand + 2.6, 2.95, -H.y); scene.add(l);
    } else if (!tor) block(x, y, w, d, 0.08, LOW, v, true, k % 4);
    else {
      // Ein Feld der Fassade ist offen: links und rechts Läden, dazwischen die Durchfahrt mit Decke, Wänden und Hoftor
      const a = T.y - BAY / 2, b = T.y + BAY / 2, u = y - d / 2, o = y + d / 2, m = T.wand + T.tief / 2, putz = 0xd9ceb8, h0 = 3.05;
      // Die Wand, hinter der du herkommst, steht für sich: Im Nachblick wird sie durchsichtig.
      const eck: any[] = [], putzig = new Bag(); block(x, (a + u) / 2, w, a - u, 0.08, LOW, v, true, k % 4, eck);
      const laden = new THREE.Mesh(eck[0], walls[v].low.clone()); laden.castShadow = laden.receiveShadow = true;
      if (o - b > 0.1) block(x, (o + b) / 2, w, o - b, 0.08, LOW, v, true, (k + 1) % 4);
      for (const s of [-1, 1]) {
        (s < 0 ? putzig : extra).box(T.tief, h0, 0.09, putz, m, h0 / 2 + 0.08, -(T.y + s * (T.breit / 2 + 0.035))).box(T.tief, 0.5, 0.05, 0x6d675d, m, 0.33, -(T.y + s * (T.breit / 2 - 0.02)));
        (s < 0 ? putzig : extra).box(0.16, h0 + 0.1, 0.2, trim, T.wand - 0.02, h0 / 2 + 0.05, -(T.y + s * (BAY / 2))).soft(0.26, 0.5, 0.26, 0.05, 0x77726a, T.wand + 0.02, 0.33, -(T.y + s * (T.breit / 2 + 0.02)));
      }
      extra.box(T.tief, LOW - h0, BAY, putz, m, (LOW + h0) / 2 + 0.06, -T.y).box(0.16, LOW - h0 + 0.02, BAY + 0.2, trim, T.wand - 0.03, (LOW + h0) / 2 + 0.05, -T.y);
      extra.box(T.tief, 0.04, T.breit, 0x7d7a74, m, 0.082, -T.y).box(0.12, h0, T.breit, 0x3b3128, T.wand + T.tief, h0 / 2 + 0.08, -T.y);
      for (let i = -2; i <= 2; i++) extra.box(0.02, h0 - 0.2, 0.03, 0x2a231c, T.wand + T.tief - 0.07, h0 / 2 + 0.08, -(T.y + i * 0.5));
      // Lampe an der Decke: In der Durchfahrt ist es sonst schwarz
      extra.box(0.5, 0.05, 0.16, 0x33373a, T.wand + 2.4, h0 + 0.04, -T.y);
      extra.box(w, 0.04, a - u, 0x55524d, x, 0.06, -(a + u) / 2);  // Boden dahinter, sonst schaut man ins Leere
      putzig.box(w + 0.1, 0.45, a - u, 0x4b4845, x, 0.3, -(a + u) / 2); const innen = putzig.mesh({ env: 0.6 }); for (const m of [laden, innen]) { m.userData.torwand = true; scene.add(m); }
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.12), new THREE.MeshBasicMaterial({ color: 0xffe2b0, toneMapped: false })); l.position.set(T.wand + 2.4, h0 + 0.005, -T.y); scene.add(l);
    }
    block(x, y, w, d, LOW, h - LOW, v, false, k % 4);
    extra.box(w + 0.24, 0.2, d + 0.02, trim, x, LOW + 0.05, -y).box(w + 0.62, 0.17, d + 0.02, trim, x, h + 0.02, -y).box(w + 0.36, 0.22, d + 0.01, trim, x, h - 0.16, -y);
    if (flur) for (const [a, b] of [[H.y + BAY / 2, y + d / 2], [y - d / 2, H.y - BAY / 2]]) extra.box(w + 0.1, 0.45, b - a, 0x4b4845, x, 0.3, -(a + b) / 2);
    else if (!tor) extra.box(w + 0.1, 0.45, d + 0.01, 0x4b4845, x, 0.3, -y);
    else for (const [a, b] of [[T.y + BAY / 2, y + d / 2]]) if (b - a > 0.1) extra.box(w + 0.1, 0.45, b - a, 0x4b4845, x, 0.3, -(a + b) / 2);
    const p = new THREE.Shape(); [[-w / 2 - 0.25, 0], [-w / 2 + 1.1, 2.2], [0, 3], [w / 2 - 1.1, 2.2], [w / 2 + 0.25, 0]].forEach(([a, b], i) => (i ? p.lineTo(a, b) : p.moveTo(a, b)));
    const roof = new THREE.ExtrudeGeometry(p, { depth: d, bevelEnabled: false }); extra.add(roof, slate, x, h + 0.1, -y - d / 2);
    extra.box(0.8, 1.7, 0.62, 0x6b4a3e, x + w * 0.12, h + 3.2, -y + d * 0.36);
    if (!side) return;
    const fx = x + (side * w) / 2, bays = Math.max(1, Math.round(d / BAY));
    extra.rod([fx + side * 0.09, 0.1, -y - d / 2 + 0.16], [fx + side * 0.09, h, -y - d / 2 + 0.16], 0.055, 0x5d6468, 7);
    for (let i = 0; i < bays; i++) {
      const z = -y - d / 2 + ((i + 0.5) * d) / bays;
      if (i % 2 === k % 2) extra.box(1.5, 1.35, 1.15, slate, x + side * (w / 2 - 0.95), h + 1.05, z).box(0.03, 0.85, 0.72, 0x222a32, x + side * (w / 2 - 0.18), h + 1.0, z).box(1.7, 0.09, 1.35, 0x35373a, x + side * (w / 2 - 0.95), h + 1.76, z);
      for (let f = 0; f < floorsUp; f++) sills.push([fx + side * 0.07, LOW + f * FL + 0.42, z]);
      // Balkone über der Tür, auf der Straßenseite
      if (k % 3 !== 1 && (i + 4 + (k % 4)) % 4 === 2) for (let f = 1; f < floorsUp; f++) {
        const by = LOW + f * FL + 0.12, bx = fx + side * 0.55;
        extra.box(1.1, 0.14, 2.3, trim, bx, by, z).box(0.04, 0.05, 2.3, 0x23272b, bx + side * 0.53, by + 1.0, z);
        for (let j = 0; j <= 8; j++) extra.box(0.022, 0.95, 0.022, 0x23272b, bx + side * 0.53, by + 0.52, z - 1.13 + j * 0.2825);
        for (const e of [-1.13, 1.13]) extra.box(1.06, 0.05, 0.04, 0x23272b, bx, by + 1.0, z + e).box(0.022, 0.95, 0.022, 0x23272b, bx, by + 0.52, z + e);
        if (r() < 0.6) extra.box(0.2, 0.18, 1.1, 0x7a4a34, bx + side * 0.42, by + 0.95, z).blob(0.17, 0.14, 0.55, 0x4a5a38, bx + side * 0.42, by + 1.12, z);
      }
    }
    if (k % 2) extra.box(1.15, 0.05, BAY * 1.5, [0x8c3b30, 0x2f5a52, 0xb0893e][k % 3], fx + side * 0.5, 3.05, -y + d / 2 - BAY * 0.9, 0, 0, side * -0.32);
  };
  let k = 0;
  const row = (x: number, a: number, b: number, side: number) => { let y = a; while (y < b - 3) { const d = b - y < 16 ? b - y : 11 + Math.floor(r() * 3) * BAY; house(x, y + d / 2, 11, d, 3 + Math.floor(r() * 2.4), k++, side); y += d; } };
  row(-12.6, -170, 135, 1); row(15.8, -170, from - 3.2, -1); row(15.8, to + 3.2, 135, -1);
  for (let x = 28; x < 105; x += 13) { house(x, from - 9, 13, 11, 3 + Math.floor(r() * 2), k++, 0); house(x, to + 9, 13, 11, 3 + Math.floor(r() * 2), k++, 0); }
  walls.forEach((w, i) => { for (const [g, mat] of [[bodies[i], w.up], [shops[i], w.low]]) if (g.length) { const q = new THREE.Mesh(mergeGeometries(g), mat); q.castShadow = q.receiveShadow = true; scene.add(q); } });
  for (const b of trims.all.values()) scene.add(b.mesh({ env: 0.6 }));
  const sill = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.07, 1.62), new THREE.MeshStandardMaterial({ color: 0xc4bcab, roughness: 0.9 }), sills.length), mx = new THREE.Matrix4();
  sills.forEach((p, i) => sill.setMatrixAt(i, mx.makeTranslation(p[0], p[1], p[2]))); sill.receiveShadow = true; sill.frustumCulled = false; scene.add(sill);

  // ---- Bäume: drei Formen, mehrfach gesetzt
  const { forms, barkMat } = baumformen();
  const spots = [[9.6, -142], [9.6, -121], [9.6, -99], [9.6, -72], [9.6, -46], [9.6, -28], [9.6, -13], [9.6, 21], [9.6, 38], [9.6, 58], [-6.3, -134], [-6.3, -108], [-6.3, -84], [-6.3, -60], [-6.3, -33], [-6.3, -8], [-6.3, 17], [-6.3, 36], [-6.3, 58]];
  const trees: ((from: number, to: number) => void)[] = [];
  forms.forEach((g, i) => {
    const at = spots.filter((_, j) => j % 3 === i), t = new THREE.InstancedMesh(g, barkMat, at.length);
    trees.push((from, to) => { let n = 0; at.forEach(([x, y], j) => { if (y > from && y < to) t.setMatrixAt(n++, new THREE.Matrix4().makeRotationY(j * 2.1 + i).setPosition(x, 0.08, -y)); }); t.count = n; t.instanceMatrix.needsUpdate = true; });
    t.castShadow = t.receiveShadow = true; t.frustumCulled = false; scene.add(t);
  });
  const things = pieces();
  for (const [x, y] of spots) {
    const f = things.at(y);
    f.box(1.3, 0.02, 1.3, 0x3f342b, x, 0.1, -y);
    for (let i = 0; i < 44; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 2.7, lx = x + Math.cos(a) * q; if (x > 0 ? lx > 5.5 : lx < -3.5) f.add(new THREE.PlaneGeometry(0.14, 0.11), [0xb8772f, 0x9a5a26, 0xc79a3e, 0x7d4a22][i % 4], lx, 0.115 + r() * 0.02, -y + Math.sin(a) * q, -Math.PI / 2 + (r() - 0.5) * 0.4, 0, r() * 6); }
  }
  // Laternen, Poller, Räder am Bügel, Mülleimer, Stromkasten
  const iron = 0x2c3135, bulbs = new Bag();
  for (let y = -155; y < 120; y += 27) {
    const f = things.at(y);
    f.rod([-3.85, 0, -y], [-3.85, 1.1, -y], 0.085, iron, 12).rod([-3.85, 1.1, -y], [-3.85, 6.1, -y], 0.055, iron, 12, 0.042);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 1.5, b = ((i + 1) / 6) * 1.5; f.rod([-3.85 + (1 - Math.cos(a)) * 0.9, 6.1 + Math.sin(a) * 0.7, -y], [-3.85 + (1 - Math.cos(b)) * 0.9, 6.1 + Math.sin(b) * 0.7, -y], 0.036, iron); }
    f.soft(0.75, 0.1, 0.26, 0.04, iron, -2.72, 6.8, -y); bulbs.box(0.55, 0.02, 0.18, 0xffe0a8, -2.72, 6.742, -y);
  }
  const glowing = new THREE.Mesh(bulbs.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); scene.add(glowing);
  // Lichtkreise auf dem Pflaster, nur am Abend
  const kreis = document.createElement('canvas'); kreis.width = kreis.height = 128; const kg = kreis.getContext('2d')!, kk = kg.createRadialGradient(64, 64, 4, 64, 64, 64); kk.addColorStop(0, 'rgba(255,206,130,.62)'); kk.addColorStop(0.45, 'rgba(255,190,110,.24)'); kk.addColorStop(1, 'rgba(255,170,90,0)'); kg.fillStyle = kk; kg.fillRect(0, 0, 128, 128);
  const orte: number[] = []; for (let y = -155; y < 120; y += 27) orte.push(y);
  const lampen = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(kreis), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), orte.length * 2);
  orte.forEach((y, i) => { lampen.setMatrixAt(i * 2, new THREE.Matrix4().makeTranslation(-1.6, 0.13, -y)); lampen.setMatrixAt(i * 2 + 1, new THREE.Matrix4().makeTranslation(7.6, 0.13, -(y + 13))); }); lampen.frustumCulled = false; lampen.visible = false; scene.add(lampen);
  let f = things.at(5);
  for (const x of [7.9, 9.0, 10.0]) for (const y of [from - 0.5, to + 0.5]) f.rod([x, 0, -y], [x, 0.92, -y], 0.055, iron, 14).blob(0.06, 0.045, 0.06, iron, x, 0.93, -y).rod([x, 0.76, -y], [x, 0.84, -y], 0.058, 0xd6d4cc, 14);
  f.soft(0.42, 0.72, 0.36, 0.05, 0xc2621f, -4.0, 0.95, 16).rod([-4.0, 0, 16], [-4.0, 0.7, 16], 0.04, iron);
  f.soft(0.4, 1.15, 1.0, 0.03, 0x8b908c, 10.05, 0.66, 21).soft(0.4, 1.15, 1.0, 0.03, 0x8b908c, 10.05, 0.66, -29);
  for (const y of [-34, -35.1, -36.2, 29, 30.1, -104, -105.1, -106.2]) {
    f = things.at(y);
    for (const z of [-0.35, 0.35]) f.rod([9.9 + z, 0, -y], [9.9 + z, 0.8, -y], 0.022, 0x8d9296);
    f.rod([9.55, 0.8, -y], [10.25, 0.8, -y], 0.022, 0x8d9296);
    for (const z of [-0.5, 0.5]) f.add(new THREE.TorusGeometry(0.32, 0.016, 6, 24), 0x17191b, 9.7 + z, 0.44, -y + 0.09);
    const c = [0x3f6b5a, 0x7a2f2a, 0x33424f][Math.abs(Math.round(y)) % 3]; f.rod([9.2, 0.44, -y + 0.09], [9.5, 0.88, -y + 0.09], 0.016, c).rod([9.5, 0.88, -y + 0.09], [9.98, 0.86, -y + 0.09], 0.016, c).rod([9.5, 0.88, -y + 0.09], [9.68, 0.42, -y + 0.09], 0.016, c).rod([9.68, 0.42, -y + 0.09], [10.0, 0.86, -y + 0.09], 0.016, c).rod([10.2, 0.44, -y + 0.09], [9.96, 1.02, -y + 0.09], 0.016, c);
  }
  // Schild „Radweg“, vor dem Pfosten (Radius 0,03) zur Fahrerseite (+z)
  f = things.at(-100);
  f.rod([7.45, 0, 100], [7.45, 2.75, 100], 0.03, 0x9ba0a3, 12); f.add(new THREE.CylinderGeometry(0.26, 0.26, 0.015, 32), 0x7d8286, 7.45, 2.5, 100.04, Math.PI / 2);
  const sign = new THREE.Mesh(new THREE.CircleGeometry(0.26, 36), new THREE.MeshStandardMaterial({ map: bikeSign(), roughness: 0.5 })); sign.position.set(7.45, 2.5, 100.05); scene.add(sign);
  // Lieferung: Kisten hinter dem Wagen mit Warnblinker
  f = things.at(S.hazard);
  for (const [x, y, z, w] of [[4.3, 0.17, -3.5, 0.5], [4.75, 0.14, -3.7, 0.36], [4.35, 0.48, -3.45, 0.38]]) f.box(w, w * 0.64, w * 0.8, 0xa98055, x, y, -(S.hazard + z), 0, y);
  for (const b of things.all.values()) scene.add(b.mesh());

  const cars: Spot[] = S.parked.map((p) => ({ x: p.x ?? S.parkX, y: p.y, kind: p.kind, color: p.color }));
  for (const [x, y, color, rot] of [[24, to - 1.1, 0x59616b, Math.PI / 2], [31, to - 1.1, 0x9ea2a3, Math.PI / 2], [38, from + 1.1, 0x6d2f2b, -Math.PI / 2]]) cars.push({ x, y, rot, kind: 'auto', color });
  const row2 = parkedCars(cars); scene.add(row2.group);
  let last = NaN;
  const update = (y: number, back: boolean, skip: number, ghosts: readonly number[] = []) => {
    row2.update(y, back, skip, ghosts);
    const key = Math.round(y / 4) * 2 + (back ? 1 : 0); if (key === last) return; last = key;
    for (const t of trees) t(y - (back ? 60 : 16), y + 90);
  };
  return { sky: dome, lampen, update };
}
