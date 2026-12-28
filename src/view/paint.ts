import * as THREE from 'three';

// Alle Oberflächen werden beim Start gezeichnet, es gibt keine Bilddateien.
export const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export type G = CanvasRenderingContext2D;

export function sheet(w: number, h: number, draw: (g: G) => void, repeat = true): any {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export function grain(g: G, w: number, h: number, amount: number, seed: number) {
  const r = rng(seed), d = g.getImageData(0, 0, w, h);
  for (let i = 0; i < d.data.length; i += 4) { const k = (r() + r() - 1) * amount; d.data[i] += k; d.data[i + 1] += k; d.data[i + 2] += k; }
  g.putImageData(d, 0, 0);
}
/** Weiche Flecken, die sich am Rand fortsetzen. */
export function stains(g: G, s: number, n: number, seed: number, dark: string, light: string) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * s, y = r() * s, q = s * (0.06 + r() * 0.2), c = r() < 0.6 ? dark : light;
    for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) {
      const k = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q);
      k.addColorStop(0, c); k.addColorStop(1, 'transparent'); g.fillStyle = k; g.fillRect(x + dx - q, y + dy - q, 2 * q, 2 * q);
    }
  }
}
export const ground = (map: any, rough: number) => new THREE.MeshStandardMaterial({ map, roughness: rough, envMapIntensity: 0.7 });

export const asphalt = () => ground(sheet(512, 512, (g) => {
  g.fillStyle = '#5a5e63'; g.fillRect(0, 0, 512, 512);
  stains(g, 512, 26, 5, 'rgba(25,28,32,.20)', 'rgba(150,152,150,.10)');
  const r = rng(9);
  for (let i = 0; i < 5200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(20,22,25,.45)' : 'rgba(190,190,184,.32)'; g.fillRect(r() * 512, r() * 512, 1.6, 1.6); }
  g.strokeStyle = 'rgba(18,20,23,.55)'; g.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) { let x = r() * 512, y = 60 + r() * 380; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo((x += 9 + r() * 12), (y += (r() - 0.5) * 22)); g.stroke(); }
  grain(g, 512, 512, 16, 3);
}), 0.78);

export const slabs = () => ground(sheet(512, 512, (g) => {
  const r = rng(21);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
    const v = 142 + r() * 26; g.fillStyle = `rgb(${v},${v - 1},${v - 5})`; g.fillRect(i * 128, k * 128, 128, 128);
    g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(i * 128 + 3, k * 128 + 3, 122, 2);
    g.fillStyle = 'rgba(45,46,48,.75)'; g.fillRect(i * 128, k * 128, 128, 3); g.fillRect(i * 128, k * 128, 3, 128);
  }
  stains(g, 512, 18, 8, 'rgba(50,50,52,.16)', 'rgba(230,228,220,.08)'); grain(g, 512, 512, 16, 4);
}), 0.85);

export const bikeway = () => ground(sheet(512, 512, (g) => {
  const r = rng(33); g.fillStyle = '#5e3029'; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 16; k++) for (let i = -1; i < 8; i++) {
    const v = 0.86 + r() * 0.26; g.fillStyle = `rgb(${158 * v},${80 * v},${66 * v})`;
    g.fillRect(i * 64 + (k % 2) * 32 + 1.5, k * 32 + 1.5, 61, 29);
  }
  stains(g, 512, 16, 6, 'rgba(40,20,18,.20)', 'rgba(220,160,140,.08)'); grain(g, 512, 512, 14, 5);
}), 0.82);

/** Fahrradzeichen, für den Boden und das Schild. */
function bike(g: G, x: number, y: number, s: number) {
  g.lineWidth = s * 0.075; g.lineCap = g.lineJoin = 'round';
  const p = (a: number, b: number): [number, number] => [x + a * s, y + b * s];
  for (const a of [-0.52, 0.52]) { g.beginPath(); g.arc(...p(a, 0.2), s * 0.31, 0, 7); g.stroke(); }
  g.beginPath(); g.moveTo(...p(-0.52, 0.2)); g.lineTo(...p(-0.24, -0.28)); g.lineTo(...p(0.32, -0.28)); g.lineTo(...p(0, 0.2)); g.lineTo(...p(-0.52, 0.2)); g.stroke();
  g.beginPath(); g.moveTo(...p(0, 0.2)); g.lineTo(...p(-0.3, -0.44)); g.moveTo(...p(-0.42, -0.45)); g.lineTo(...p(-0.18, -0.45)); g.moveTo(...p(0.52, 0.2)); g.lineTo(...p(0.28, -0.5)); g.lineTo(...p(0.46, -0.52)); g.stroke();
}
export const bikeDecal = () => sheet(256, 256, (g) => { g.strokeStyle = '#eeebe2'; bike(g, 128, 128, 112); g.globalCompositeOperation = 'destination-out'; const r = rng(4); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.5})`; g.fillRect(r() * 256, r() * 256, 3, 3); } }, false);
export const bikeSign = () => sheet(256, 256, (g) => { g.fillStyle = '#f2f2ee'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#1556a0'; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill(); g.strokeStyle = '#f2f2ee'; bike(g, 128, 122, 78); }, false);
export const blobShadow = () => sheet(128, 128, (g) => { const k = g.createRadialGradient(64, 64, 14, 64, 64, 64); k.addColorStop(0, 'rgba(0,0,0,.85)'); k.addColorStop(0.55, 'rgba(0,0,0,.5)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); }, false);

/** Ein Fenster samt Laibung. lit zeichnet nur das Leuchten in die zweite Fläche. */
function window_(g: G, e: G, r: () => number, x: number, y: number, w: number, h: number, lit: boolean) {
  g.fillStyle = 'rgba(20,18,16,.55)'; g.fillRect(x - 5, y - 6, w + 10, h + 8);
  const k = g.createLinearGradient(0, y, 0, y + h);
  if (lit) { k.addColorStop(0, '#f3cd8d'); k.addColorStop(1, '#b97b3c'); } else { k.addColorStop(0, '#7f93a6'); k.addColorStop(0.45, '#3a4653'); k.addColorStop(1, '#20272f'); }
  g.fillStyle = k; g.fillRect(x, y, w, h);
  const deko = r();
  if (lit) { const q = e.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#d99a50'); q.addColorStop(1, '#7a4a1e'); e.fillStyle = q; e.fillRect(x, y, w, h); }
  for (const c of lit ? [g, e] : [g]) {
    if (deko < 0.45) { c.fillStyle = lit ? 'rgba(120,70,35,.55)' : 'rgba(205,208,205,.42)'; c.fillRect(x, y, w * 0.22, h); c.fillRect(x + w * 0.78, y, w * 0.22, h); }
    else if (deko < 0.62) { c.fillStyle = lit ? 'rgba(150,95,50,.6)' : 'rgba(190,186,174,.5)'; c.fillRect(x, y, w, h * 0.36); }
    if (deko > 0.7) { c.fillStyle = 'rgba(14,22,14,.85)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(x + w * (0.25 + r() * 0.3), y + h * (0.72 + r() * 0.16), 5, 13, r() * 3, 0, 7); c.fill(); } }
    c.fillStyle = c === g ? '#d8d4c9' : '#000';
    c.fillRect(x, y, 5, h); c.fillRect(x + w - 5, y, 5, h); c.fillRect(x, y, w, 5); c.fillRect(x, y + h - 6, w, 6); c.fillRect(x + w / 2 - 3, y, 6, h); c.fillRect(x, y + h * 0.29, w, 5);
  }
  g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(x, y, w, 9); g.fillRect(x, y, 6, h);
}

export interface Wall { up: any; low: any }
/** Vier Fensterachsen mal vier Stockwerke, dazu ein eigenes Erdgeschoss mit Tür und Läden. */
export function facade(seed: number, wall: string, trim: string, lit: number): Wall {
  const r = rng(seed), mat = (w: number, h: number, draw: (g: G, e: G) => void) => {
    const e = document.createElement('canvas'); e.width = w; e.height = h; const eg = e.getContext('2d')!; eg.fillStyle = '#000'; eg.fillRect(0, 0, w, h);
    const map = sheet(w, h, (g) => draw(g, eg)), glow = sheet(w / 2, h / 2, (g) => g.drawImage(e, 0, 0, w / 2, h / 2));
    return new THREE.MeshStandardMaterial({ map, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: 1.1, roughness: 0.9, envMapIntensity: 0.55 });
  };
  const up = mat(1024, 1024, (g, e) => {
    g.fillStyle = wall; g.fillRect(0, 0, 1024, 1024);
    stains(g, 1024, 22, seed, 'rgba(30,26,22,.13)', 'rgba(255,250,235,.09)'); grain(g, 1024, 1024, 11, seed);
    for (let k = 0; k < 4; k++) {
      g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(0, k * 256 + 250, 1024, 6); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, k * 256 + 244, 1024, 6);
      for (let i = 0; i < 4; i++) {
        const x = i * 256 + 72, y = k * 256 + 52;
        g.fillStyle = trim; g.fillRect(x - 17, y - 18, 146, 186);
        g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(x - 17, y + 166, 146, 5); g.fillRect(x - 24, y + 178, 160, 7);
        g.fillStyle = trim; g.fillRect(x - 24, y - 28, 160, 13); g.fillRect(x - 24, y + 166, 160, 13);
        g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x - 24, y - 28, 160, 3); g.fillRect(x - 24, y + 166, 160, 3);
        const q = g.createLinearGradient(0, y + 185, 0, y + 225); q.addColorStop(0, 'rgba(40,34,30,.20)'); q.addColorStop(1, 'transparent'); g.fillStyle = q; g.fillRect(x - 10, y + 185, 132, 40);
        window_(g, e, r, x, y, 112, 160, r() < lit);
      }
    }
  });
  const names = ['BÄCKEREI', 'BLUMEN', 'KIOSK', 'FAHRRÄDER', 'CAFÉ', 'SCHNEIDEREI'];
  const low = mat(1024, 320, (g, e) => {
    g.fillStyle = '#57534e'; g.fillRect(0, 0, 1024, 320); g.fillStyle = wall; g.globalAlpha = 0.35; g.fillRect(0, 0, 1024, 320); g.globalAlpha = 1;
    for (let y = 0; y < 320; y += 46) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, y, 1024, 4); }
    grain(g, 1024, 320, 12, seed + 1);
    for (let i = 0; i < 4; i++) {
      const x = i * 256;
      if (i === 2) { // Haustür
        g.fillStyle = trim; g.fillRect(x + 62, 48, 132, 272); g.fillStyle = '#2d3b36'; g.fillRect(x + 74, 62, 108, 258);
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 126, 62, 4, 258); g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 3; for (const a of [84, 138]) { g.strokeRect(x + a, 200, 34, 100); }
        for (const c of [g, e]) { c.fillStyle = '#c08c4c'; c.fillRect(x + 84, 76, 34, 104); c.fillRect(x + 138, 76, 34, 104); }
      } else if (r() < 0.62) { // Laden
        const on = r() < 0.65; g.fillStyle = ['#22302f', '#3a2528', '#27303c'][Math.floor(r() * 3)]; g.fillRect(x + 10, 22, 236, 298);
        const k = g.createLinearGradient(0, 84, 0, 290); k.addColorStop(0, on ? '#ffe0a6' : '#5b6b7a'); k.addColorStop(1, on ? '#b0763a' : '#1c232b');
        g.fillStyle = k; g.fillRect(x + 24, 84, 208, 190);
        if (on) { const q = e.createLinearGradient(0, 84, 0, 290); q.addColorStop(0, '#f0b868'); q.addColorStop(1, '#6d4018'); e.fillStyle = q; e.fillRect(x + 24, 84, 208, 190); }
        for (const c of [g, e]) { c.fillStyle = 'rgba(28,18,10,.72)'; for (let j = 0; j < 9; j++) { const h = 16 + r() * 46; c.fillRect(x + 30 + j * 22, 274 - h, 14 + r() * 7, h); } c.fillRect(x + 126, 84, 5, 190); }
        g.fillStyle = '#efe7d6'; g.font = '700 32px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.fillText(names[Math.floor(r() * names.length)], x + 128, 64);
      } else { g.fillStyle = trim; g.fillRect(x + 54, 66, 148, 172); window_(g, e, r, x + 68, 80, 120, 144, r() < 0.3); }
    }
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 292, 1024, 28);
  });
  return { up, low };
}

/** Leuchtende Anzeigen in ihrem Auto. */
export const dials = () => sheet(512, 200, (g) => {
  g.fillStyle = '#07090b'; g.fillRect(0, 0, 512, 200); g.lineCap = 'round';
  for (const [x, a] of [[120, 0.36], [392, 0.52]]) {
    g.strokeStyle = '#8d98a2'; g.lineWidth = 3; for (let i = 0; i <= 12; i++) { const k = 2.3 + (i / 12) * 4.8; g.beginPath(); g.moveTo(x + Math.cos(k) * 74, 100 + Math.sin(k) * 74); g.lineTo(x + Math.cos(k) * (i % 2 ? 66 : 58), 100 + Math.sin(k) * (i % 2 ? 66 : 58)); g.stroke(); }
    const k = 2.3 + a * 4.8; g.strokeStyle = '#ff6a3c'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 100); g.lineTo(x + Math.cos(k) * 60, 100 + Math.sin(k) * 60); g.stroke();
  }
  g.fillStyle = '#dfe6ea'; g.font = '600 40px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.fillText('7:42', 256, 92); g.font = '500 25px "Barlow Condensed", sans-serif'; g.fillStyle = '#8d98a2'; g.fillText('6 °C', 256, 126);
}, false);
export const navi = () => sheet(384, 224, (g) => {
  g.fillStyle = '#12202b'; g.fillRect(0, 0, 384, 224); g.strokeStyle = '#2f4657'; g.lineWidth = 16;
  for (const p of [[60, 0, 60, 224], [310, 0, 330, 224], [0, 176, 384, 176]]) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); }
  g.strokeStyle = '#4aa3df'; g.lineWidth = 13; g.lineJoin = 'round'; g.beginPath(); g.moveTo(190, 224); g.lineTo(190, 92); g.lineTo(384, 92); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(190, 142); g.lineTo(206, 178); g.lineTo(190, 169); g.lineTo(174, 178); g.fill();
  g.fillStyle = '#0a1219'; g.fillRect(0, 0, 384, 46); g.fillStyle = '#e8eef2'; g.font = '600 29px "Barlow Condensed", sans-serif'; g.fillText('Rechts abbiegen', 16, 33);
}, false);
/** Ihr Handy: der Grund, warum sie nicht nach hinten schaut. */
export const chat = () => sheet(264, 552, (g) => {
  g.fillStyle = '#14181c'; g.fillRect(0, 0, 264, 552); g.fillStyle = '#20262c'; g.fillRect(0, 0, 264, 74);
  g.fillStyle = '#e8eef2'; g.font = '600 28px "Barlow Condensed", sans-serif'; g.fillText('Büro', 22, 50); g.fillStyle = '#8d98a2'; g.font = '500 20px "Barlow Condensed", sans-serif'; g.fillText('7:42', 210, 50);
  const say = (y: number, own: boolean, lines: string[]) => { const w = 196, h = 22 + lines.length * 30, x = own ? 264 - w - 14 : 14; g.fillStyle = own ? '#2f6a5c' : '#2b333b'; g.beginPath(); g.roundRect(x, y, w, h, 12); g.fill(); g.fillStyle = '#eef2f4'; g.font = '500 24px "Barlow Condensed", sans-serif'; lines.forEach((t, i) => g.fillText(t, x + 14, y + 34 + i * 30)); };
  say(100, false, ['Wo bleibst du?']); say(176, true, ['Stehe draußen.', 'Zwei Minuten.']); say(282, false, ['Alle warten.']); say(358, true, ['Springe raus.']);
  g.fillStyle = '#20262c'; g.beginPath(); g.roundRect(14, 484, 236, 48, 24); g.fill();
}, false);

/** Mauerwerk, durch das man hindurchsehen kann: Fugen deckend, Steine nur angedeutet. */
export function glasmauer() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!;
  g.fillStyle = '#8d6a58'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#c9bba5';
  for (let r = 0; r < 8; r++) { g.fillRect(0, r * 32, 256, 3); for (let i = 0; i < 4; i++) g.fillRect(i * 64 + (r % 2 ? 32 : 0), r * 32, 3, 32); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
