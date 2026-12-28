import * as THREE from 'three';
import { SCENE as S } from '../sim/scene';
import { AWAY, type State, blinking, istRoller, mannX, passant, rollerPose, rollerX, tuerOffen, torLicht, torPose, carAt, doorCar, eye, passerY, riderHead, sTurnStart, start, you, zuFuss } from '../sim/world';
import { earlyY } from '../sim/fuss';
import { bearing, clamp, lerp, smooth, toWorld } from '../sim/geom';
import { glasmauer } from './paint';
import { LICHT, SUN, buildCity, reflections, stelleHimmel } from './city';
import type { AltKind } from '../sim/scene';
import { Ortsbuehne } from './orte/buehne';
import { type Lage, stand, wo as woK } from '../sim/kreuzung';
import { type Lauf, MODELL, mitte } from '../sim/crash';
import { SCHULTER } from '../sim/seite';
import type { Licht } from '../content/wege';
import { hole, lege } from '../speicher';
import { makeDummy } from './dummy';
import { makeTorCar, HER, addLights, makeCar, makeDoorCar, makeGhost, makeHerCar } from './car';
import { MIKA, type Outfit, YOU, makeHaende, makeHaustuer, makeRider, makeRoller, makeWalker } from './bike';

export interface Shot {
  /** Hinter dir oder in ihren Augen. */
  her: boolean;
  who: number;    // zu Fuß: in welchem der beiden Autos sie sitzt
  opens: number;  // wann in ihrer Sicht die Autotür aufgeht
  look: number;   // −1…1, wie weit du dich gerade umschaust
  peek: number;   // 0…1, wie weit ihr fehlender Schulterblick ist
  licht?: number; // 0…1, im Nachblick zum Vergleich: dein Licht am Rad
  handy?: number; // 0…1, wie weit du gerade aufs Handy schaust
  glas?: number;  // 0…1, wie durchsichtig die Mauer neben dem Tor ist
  push: number;   // 0…1, langsames Heranfahren
  brake: boolean;
  lift: number;   // 0…1, wie weit das Bild über das Ergebnisblatt rutscht
}
interface Cam { p: any; q: any; fov: number }
const rad = Math.PI / 180;
/** Wie smooth, aber zwischen zwei Stellen. */
const ramp = (v: number, a: number, b: number) => smooth((v - a) / (b - a));

/** Aus welchen Augen der Blickwechsel gezeigt wird. */
type Blick = 'steuer' | 'sitz' | 'strasse' | 'heck' | 'flur';
const BLICK: Record<AltKind, Blick> = { abbieger: 'steuer', ruhig: 'steuer', tuer: 'sitz', luecke: 'strasse', frei: 'strasse', einfahrt: 'heck', gehweg: 'flur', roller: 'flur' };

const LEER: State = { ...start('ruhig', 0), ry: 7, my: 300, px: 8.7, py: 400 };

export class Stage {
  readonly renderer: any;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(60, 1, 0.05, 420);
  private mirrorCam = new THREE.PerspectiveCamera(30, 1.45, 0.1, 420);
  private mirror = new THREE.WebGLRenderTarget(384, 265, { samples: 2, type: THREE.HalfFloatType });
  private sun: any; private dome: any; private rider = makeRider(YOU); private mika = makeRider(MIKA); private crosser = makeWalker(0x46505a, true); private warn = new THREE.Group();
  private self = makeWalker(YOU.coat, false, YOU);
  private ghosts = S.parked.filter((p) => p.kind === 'van' && Math.abs(p.y - S.fuss.gapY) < 5).map((p) => Object.assign(makeGhost('van', p.color), { at: p.y }));
  private grow: (y: number, back: boolean, skip: number, ghosts?: readonly number[]) => void; private tick = 0; private mCrank = 2; private mStand = 0; private lastM = 0;
  private tor = makeTorCar(S.tor.color); private mauer: any; private wand: any[] = []; private glasig = -2;
  private her = makeHerCar(); private door = makeDoorCar();
  private passers = [0x4d6072, 0x7a6f5e].map((c) => makeCar('auto', c, true)); private gone = makeCar('kombi', HER[0], true);
  private roller = makeRoller(YOU); private mikaRoller = makeRoller(MIKA); private mann = makeWalker(S.roller.mann.coat); private tuer = makeHaustuer(S.roller.tuer.breit, S.roller.tuer.hoch); private haende = makeHaende();
  private kasten = makeCar('van', S.roller.van.color); private absteigen = 0;
  private walkers: any[];
  private crank = 0.6; private lastY: number = S.rider.startY; private stand = 0; private lean = 0;
  private ratio = Math.min(window.devicePixelRatio || 1, 1.75, (Number(hole('knapp.schaerfe')) || 9) + 0.25);  // Jeder Start versucht es eine Stufe schärfer als zuletzt
  /** Mittlere Zeit je Bild in Sekunden. */
  pace = 1 / 60;
  private hemi: any; private lampen: any; private licht: Licht = 'morgen'; private warnPark = { x: 0, y: 0 }; private kleid = ''; private tuch = new THREE.Vector3(); private dummy: any = null; private linie: any = null; private dritte: any = null;
  /** Alle Orte außer der ersten Straße. */
  readonly orte = new Ortsbuehne(this);
  /** Autos, die gerade nicht am Rand stehen sollen (Seitenwechsel). */
  weg: number[] = [];
  private slow = 0; private frames = 0; private close = false;
  /** Wie stark die Sonne die Fahrerin gerade blendet, 0…1. */
  glare = 0;

  constructor(canvas: HTMLCanvasElement) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    const s = this.scene;
    const city = buildCity(s); this.dome = city.sky; this.grow = city.update; this.lampen = city.lampen;
    if (hole('knapp.schaerfe')) lege('knapp.schaerfe', String(this.ratio));
    s.environment = this.spiegelung('morgen'); s.environmentIntensity = 0.62;
    s.add(this.hemi = new THREE.HemisphereLight(0xb4cbe8, 0x5a5650, 1.35));
    const sun = this.sun = new THREE.DirectionalLight(0xffb877, 6.4);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.035;
    for (const p of this.passers) addLights(p, 'auto'); addLights(this.gone, 'kombi');
    s.add(sun, sun.target, this.rider, this.mika, this.crosser, this.warn, this.her, this.tor, this.door, ...this.passers, this.gone, this.self, ...this.ghosts, this.roller, this.mikaRoller, this.mann, this.tuer, this.haende, this.kasten);
    const VR = S.roller.van, TR = S.roller.tuer; this.kasten.position.set(VR.x, 0.06, -VR.y); this.kasten.rotation.y = -VR.h; this.tuer.position.set(TR.wand + 0.12, 0.1, -(TR.y + TR.breit / 2)); this.mann.rotation.y = Math.PI / 2;
    for (const g of this.ghosts) g.position.set(S.parkX, 0, -g.at);
    const amber = new THREE.MeshBasicMaterial({ color: 0xffa21f, toneMapped: false }), van = S.parked.find((p) => p.y === S.hazard)!;
    for (const x of [-0.85, 0.85]) for (const z of [-2.72, 2.78]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), amber); q.position.set(x, z < 0 ? 0.86 : 1.62, z); this.warn.add(q); }
    this.warnPark = { x: S.parkX, y: van.y }; this.crosser.rotation.y = -Math.PI / 2;
    // Die Hauswand neben dem Tor als Glas: Im Nachblick zeigt sie, wer dahinter war.
    const T = S.tor, mw = glasmauer(), innen = new THREE.PlaneGeometry(T.tief, 2.9), uv = innen.attributes.uv, rand = T.y - T.breit / 2;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * T.tief / 1.05, uv.getY(i) * 2.9 / 1.05);
    this.mauer = new THREE.Mesh(innen.translate(T.wand + T.tief / 2, 1.55, -rand), new THREE.MeshBasicMaterial({ map: mw, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); this.mauer.renderOrder = 1; s.add(this.mauer);
    s.traverse((o: any) => { if (o.userData.torwand) this.wand.push(o); });
    this.walkers = S.walkers.map((w) => { const o = makeWalker(w.coat, w.bag); s.add(o); if (w.v < 0) o.rotation.y = Math.PI; return o; });
    this.her.glass.material.map = this.door.glass.material.map = this.mirror.texture;
    this.mirror.texture.wrapS = THREE.RepeatWrapping; this.mirror.texture.repeat.x = -1;
    this.shadow(false); this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
  }

  /** Wird es ruckelig, sinkt die Auflösung, nicht die Bildrate. */
  measure(dt: number) {
    if (document.hidden || dt > 0.25) return;
    this.pace += (dt - this.pace) * 0.05;
    this.frames++; if (dt > 0.024) this.slow++;
    if (this.frames < 60) return;
    if (this.slow > 24) {
      if (this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.25); lege('knapp.schaerfe', String(this.ratio)); this.resize(); }
      else if (this.sun.shadow.mapSize.x > 1024) { this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    }
    this.frames = this.slow = 0;
  }

  /** Im Auto braucht der Schatten einen kleinen, scharfen Ausschnitt. */
  private shadow(close: boolean) {
    const c = this.sun.shadow.camera; this.close = close;
    Object.assign(c, close ? { left: -15, right: 15, top: 15, bottom: -9 } : { left: -34, right: 34, top: 32, bottom: -14 }, { near: 1, far: 260 });
    c.updateProjectionMatrix();
  }

  /** Waagerechtes Blickfeld festhalten, damit Hoch- und Querformat dasselbe zeigen. */
  private fov(hDeg: number, min: number, max: number) {
    return clamp((2 * Math.atan(Math.tan((hDeg * rad) / 2) / this.cam.aspect)) / rad, min, max);
  }

  /** Wo Mikas Kopf auf dem Bildschirm ist, für die Sprechblase. side: nicht im Bild, sondern links (-1) oder rechts (1) davon. */
  mikaAt(ort = false) {
    const v = ((ort && this.orte.mund()) || new THREE.Vector3(this.mika.position.x, 2.05, this.mika.position.z)).applyMatrix4(this.cam.matrixWorldInverse), dir = v.x < 0 ? -1 : 1, front = v.z < 0;
    v.applyMatrix4(this.cam.projectionMatrix);
    return { x: ((v.x + 1) / 2) * window.innerWidth, y: ((1 - v.y) / 2) * window.innerHeight, side: front && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 1 ? 0 : dir };
  }
  /** Spiegelungen je Tageszeit, einmal gerechnet und behalten. Der Himmel muss schon passend eingestellt sein. */
  private spiegelungen = new Map<Licht, any>();
  private spiegelung(l: Licht) {
    let t = this.spiegelungen.get(l);
    if (!t) {
      const pm = new THREE.PMREMGenerator(this.renderer), w = reflections(); this.spiegelungen.set(l, (t = pm.fromScene(w, 0.02, 0.1, 100).texture)); pm.dispose();
      w.traverse((o: any) => { o.geometry?.dispose(); o.material?.dispose(); });
    }
    return t;
  }
  /** Tageszeit einstellen: Himmel, Sonne, Fenster, Laternen und die Spiegelungen auf dem Lack. */
  tageszeit(l: Licht) {
    if (l === this.licht) return; this.licht = l; const k = LICHT[l], s = this.scene; stelleHimmel(l);
    this.sun.color.setHex(k.sonne); this.sun.intensity = k.stark; this.hemi.color.setHex(k.hemi); this.hemi.intensity = k.rund; s.fog.color.setHex(k.fog); this.renderer.toneMappingExposure = k.hell; this.lampen.visible = k.lampen > 0;
    s.environment = this.spiegelung(l); s.environmentIntensity = k.env;
    s.traverse((o: any) => { if (o.material?.emissiveMap) o.material.emissiveIntensity = k.fenster; });
    this.tick = 0;
  }

  /** Wer im parkenden Auto sitzt. */
  amSteuer(mann: boolean) { this.door.sitzt(mann); }
  /** Rad, Helm, Rucksack und Jacke umfärben, Haare ändern. */
  zieheAn(c: Outfit) {
    const k = JSON.stringify(c); if (k === this.kleid) return; this.kleid = k;
    for (const o of [this.rider, this.self, this.roller]) { o.removeFromParent(); o.traverse((m: any) => { m.geometry?.dispose(); m.material?.dispose(); }); }
    this.orte.zieheAn(c); this.rider = makeRider(c); this.self = makeWalker(c.coat, false, c); this.self.visible = false; this.roller = makeRoller(c); this.roller.visible = false; this.scene.add(this.rider, this.self, this.roller); this.tick = 0;
  }

  /** Ein kleines Bild dieser Stelle für die Galerie. Muss vor dem nächsten Bild fertig sein, deshalb alles in einem Zug. */
  foto(st: State, shot: Partial<Shot> = {}) {
    const c = this.renderer.domElement, b = document.createElement('canvas'); b.width = 330; b.height = 220;
    this.tick = 0; this.render(st, 0.2, { her: false, who: 0, opens: 0, look: 0, peek: 0, push: 0.6, brake: false, lift: 0, ...shot });
    const w = Math.min(c.width, c.height * 1.5), h = w / 1.5; b.getContext('2d')!.drawImage(c, (c.width - w) / 2, (c.height - h) * 0.62, w, h, 0, 0, 330, 220);
    return b.toDataURL('image/jpeg', 0.78);
  }

  /** Seitenwechsel: Du steuerst ihr Auto. blick 0…1: erst in den Spiegel, kurz vor dem Bogen über die Schulter. */
  steuer(st: State, clock: number, blick: number, raeder: { y: number }[], bremst: boolean, ziel?: number) {
    this.place(st, clock, { her: true, who: 0, opens: 0, look: 0, peek: 0, push: 0, brake: false, lift: 0 });
    if (!this.dritte) { this.dritte = makeRider({ ...MIKA, haar: 0, haarfarbe: 0xc9a05a, haut: 0xe3b596, coat: 0x3d6048, dark: 0x2f4a38, pack: 0xc8772d, pocket: 0xa86222, helmet: 0xe8e6df, tube: 0x2a2d31 }); this.scene.add(this.dritte); }
    [this.rider, this.mika, this.dritte].forEach((o, i) => { const r = raeder[i]; o.visible = !!r; if (r) { o.position.set(S.bikeX, 0.092, -r.y); o.rotation.x = 0; o.pose(r.y, r.y * 1.35 + i, Math.sin(r.y * 1.35 + i) * 0.02, 0); } });
    this.crosser.visible = this.haende.visible = false; this.her.stop.visible = bremst; this.gone.visible = false; for (const p of this.passers) p.visible = false;
    const k = st.cs - sTurnStart, c = carAt(st), z = smooth(blick), nah = ziel === undefined ? ramp(k, -9, -3) : 1, into = ramp(k, -5, 0) * (1 - ramp(k, 9.4, 13.5)) * 0.35, cam = this.cam;
    const zur = lerp(1.02, ziel ?? SCHULTER, nah), yaw = c.h + lerp(into, zur, z), p = toWorld(c, 0.1 + z * nah * 0.12, -0.37 + z * nah * 0.16);
    cam.clearViewOffset(); cam.position.set(p.x, 1.2 + Math.sin(st.cs * 1.7) * 0.003, -p.y); cam.quaternion.setFromEuler(new THREE.Euler(lerp(-0.1, -0.05, z), -yaw, 0, 'YXZ'));
    cam.fov = lerp(this.fov(58, 48, 82), lerp(this.fov(34, 30, 60), this.fov(64, 52, 86), nah), z); cam.updateProjectionMatrix();
    const dir = cam.getWorldDirection(new THREE.Vector3()); this.glare = Math.pow(clamp(dir.dot(SUN), 0, 1), 7) * clamp((k - 1) / 4, 0, 1) * 0.6 * LICHT[this.licht].scheibe;
    if (blick > 0.05 && nah < 0.9 && this.tick % 2 === 0) this.reflect(st, 0);
    this.dome.position.set(cam.position.x, 0, cam.position.z); this.renderer.render(this.scene, cam);
  }

  /** Wo auf der Straße getestet wird: mitten in der Einmündung, da steht nichts im Weg. */
  crash(l: Lauf, clock: number, dt: number, deckt: [number, number]) {
    const Y0 = 7, leer: State = { ...LEER, t: clock };
    if (!this.dummy) {
      this.dummy = makeDummy(); this.dummy.position.set(S.lane, 0, -Y0); this.scene.add(this.dummy);
      this.linie = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc20e, polygonOffset: true, polygonOffsetFactor: -3 })); this.linie.position.set(S.lane, 0.012, -(Y0 - MODELL.sicht - 0.35)); this.scene.add(this.linie);
    }
    this.place(leer, clock, { her: false, who: 0, opens: 0, look: 0, peek: 0, push: 0, brake: true, lift: 0 });
    for (const o of [this.rider, this.mika, this.crosser, this.gone, this.self, this.haende, ...this.passers, ...this.walkers]) o.visible = false;
    if (this.dritte) this.dritte.visible = false;
    this.dummy.visible = this.linie.visible = true; this.dummy.setze(l);
    const h = this.her, y = Y0 + l.front - 2.3; h.visible = h.outer.visible = true; h.inside.visible = h.blink.visible = false; h.stop.visible = l.bremst; h.position.set(S.lane, 0, -y); h.rotation.set(l.bremst && l.v > 0 ? -0.012 : 0, 0, 0); h.outer.roll(y);
    const m = mitte(l), ziel = new THREE.Vector3(S.lane + m[0] * 0.6, clamp(m[1], 0.7, 4.5) * 0.8, -(Y0 + m[2] - (l.getroffen < 0 ? 1.2 : 0.4)));
    if (l.t < 0.05) this.tuch.copy(ziel); else this.tuch.lerp(ziel, 1 - Math.exp(-dt * 7));
    const t = this.tuch, cam = this.cam; this.frei(deckt); cam.position.set(-2.5, 2.1 + t.y * 0.35, t.z - 7.6); cam.lookAt(t.x, t.y + 0.1, t.z); cam.fov = this.fov(46, 40, 74); cam.updateProjectionMatrix();
    this.sun.target.position.set(1, 0, Math.round(t.z)); this.sun.position.copy(this.sun.target.position).addScaledVector(SUN, 130);
    this.grow(-t.z, true, NaN, []); this.glare = 0; this.dome.position.set(cam.position.x, 0, cam.position.z); this.renderer.render(this.scene, cam);
  }
  /** Schiebt das Bild in den Teil, den kein Blatt verdeckt (Pixel unten, Pixel rechts). */
  private frei([unten, rechts]: [number, number]) { const w = window.innerWidth, h = window.innerHeight; if (unten + rechts > 4) this.cam.setViewOffset(w, h, rechts / 2, unten / 2, w, h); else this.cam.clearViewOffset(); }
  /** Dein Rad von der Seite, langsam hin und her, zum Aussuchen der Farben. */
  anprobe(clock: number, deckt: [number, number]) {
    const st: State = { ...LEER, t: 1, ry: 2, my: 300 }, a = 2.35 + Math.sin(clock * 0.45) * 0.75, cam = this.cam, x = S.bikeX + 0.4, y = -20;
    this.place({ ...st, ry: y }, clock, { her: false, who: 0, opens: 0, look: 0, peek: 0, push: 0, brake: false, lift: 0 }); this.crosser.visible = this.gone.visible = this.her.visible = this.haende.visible = false; for (const o of this.walkers) o.visible = false; this.rider.visible = true;
    this.frei(deckt); cam.position.set(x - 0.4 + Math.sin(a) * 3.1, 1.55, -(y + Math.cos(a) * 3.1)); cam.lookAt(S.bikeX, 0.95, -y);
    const platz = Math.max(0.2, 1 - deckt[0] / window.innerHeight); cam.fov = Math.max(this.fov(44, 40, 66), (2 * Math.atan(1.02 / 3.1 / platz)) / rad); cam.updateProjectionMatrix();  // Helm bis Reifen passen auch über das Blatt
    this.glare = 0; this.dome.position.set(cam.position.x, 0, cam.position.z); this.renderer.render(this.scene, cam);
  }
  /** „Ampel aus“: von oben auf die Kreuzung. Liefert, wo die Fahrzeuge im Bild stehen. */
  kreuzung(l: Lage, clock: number, dran: number): { x: number; y: number }[] {
    const scene = this.orte.oben(l, clock, dran), cam = this.cam, H = 62, w = 0.2, halb = Math.atan(15.2 / H), W = window.innerWidth, h = window.innerHeight;
    cam.clearViewOffset(); cam.position.set(0, H * Math.cos(w), H * Math.sin(w)); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.fov = (2 * Math.atan(Math.tan(halb) / Math.min(1, W / h)) * 180) / Math.PI; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.glare = 0; this.dome.position.set(0, 0, 0); this.renderer.render(scene, cam);
    return l.k.teile.map((t, i) => { const p = woK(t, stand(l, i)), v = new THREE.Vector3(p.x, 0.8, -p.y).project(cam); return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * h }; });
  }
  /** Zurück auf die normale Straße. */
  aufraeumen() { this.weg = []; if (this.dummy) this.dummy.visible = this.linie.visible = false; if (this.dritte) this.dritte.visible = false; for (const o of this.walkers) o.visible = true; this.her.rotation.x = 0; this.tick = 0; }
  report() { const r = this.renderer.info.render; return `${Math.round(1 / this.pace)} Bilder/s · Schärfe ${this.ratio.toFixed(2)} · ${r.calls} Aufrufe · ${Math.round(r.triangles / 1000)}k Dreiecke`; }

  /** Die erste Straße als Kulisse für die Szenen, die auch dort spielen: Häuser, Bäume und parkende Autos, sonst niemand. */
  kulisse(y: number, clock: number, spot: number) {
    this.heim(); const d = doorCar(spot); this.door.position.set(d.x!, 0, -d.y); this.door.outer.body.color.setHex(d.color); this.door.update(0, false, 0); this.glas(-1);
    for (const o of [this.mika, this.crosser, this.her, this.tor, this.gone, this.mikaRoller, this.mann, this.haende, this.kasten, ...this.passers, ...this.ghosts, ...this.walkers]) o.visible = false;
    this.warn.position.set(this.warnPark.x, 0, -this.warnPark.y); this.warn.rotation.y = 0; this.warn.visible = Math.floor(clock * 2.6) % 2 === 0; this.tuer.rotation.y = 0; this.grow(y, true, d.y, []);
  }
  /** Sonne, Himmel und du stehen wieder an der ersten Straße. */
  private heim() { if (this.sun.parent !== this.scene) { this.scene.add(this.sun, this.sun.target, this.hemi, this.dome, this.rider, this.self, this.roller); this.tick = 0; } }

  private place(st: State, clock: number, shot: Shot) {
    this.heim(); this.orte.geh(); for (const o of this.walkers) o.visible = true; this.rider.rotation.y = 0; for (const o of this.rider.lichter) o.visible = true; this.rider.zeige(false);
    const d = st.ry - this.lastY; this.lastY = st.ry;
    if (!shot.brake && st.rv > 0.3 && Math.abs(d) < 1) this.crank += d * 1.35;
    this.stand += ((st.rv < 0.25 && st.t > 0.2 ? 1 : 0) - this.stand) * 0.14;
    this.lean += ((shot.brake && st.rv > 0.3 ? 1 : 0) - this.lean) * 0.12;
    this.rider.position.set(S.bikeX, 0.092, -st.ry); this.rider.rotation.x = this.lean * -0.018;
    this.rider.pose(st.ry, this.crank, Math.sin(this.crank) * 0.02 * clamp(st.rv, 0, 1), smooth(this.stand));

    const foot = zuFuss(st.kind), me = you(st), ground = 0.1 * Math.max(ramp(me.x, 5.2, 5.42), ramp(-me.x, 3.2, 3.42));
    this.self.visible = foot && (shot.her || Math.abs(shot.look) < 0.33); this.self.position.set(me.x, ground, -me.y); this.self.rotation.y = -me.h; if (foot) this.self.walk(st.w, st.t);
    for (const g of this.ghosts) { g.visible = foot && shot.her; g.fade(smooth(shot.peek)); }
    const rolle = istRoller(st.kind), flur = shot.her && BLICK[st.kind as AltKind] === 'flur', R = S.roller;
    this.absteigen += ((st.ab ? 1 : 0) - this.absteigen) * (st.t < 0.1 ? 1 : 0.12);
    for (const [o, y, ab, pend] of [[this.roller, st.ry, smooth(this.absteigen), Math.sin(st.t * 2.1) * 0.012 * clamp(st.rv, 0, 1)], [this.mikaRoller, st.my, 0, Math.sin(st.t * 1.8 + 1) * 0.014]] as const) { o.visible = rolle && y < 140; if (!rolle) continue; const p = rollerPose(y); o.position.set(p.x, 0.092, -y); o.rotation.y = -p.h * 0.8; o.pose(y, st.t, ab, pend); }
    this.kasten.visible = rolle; this.warn.position.set(rolle ? R.van.x : this.warnPark.x, 0, rolle ? -R.van.y : -this.warnPark.y); this.warn.rotation.y = rolle ? -R.van.h : 0;
    const offen = st.kind === 'gehweg' ? tuerOffen(st.t, st.tAt) : 0; this.tuer.rotation.y = offen * 1.45; this.tuer.visible = Math.abs(R.tuer.y - st.ry) < 80;
    this.mann.visible = st.kind === 'gehweg' && st.tAt >= 0 && !flur; this.mann.position.set(mannX(st.mw), 0.1, -R.tuer.y); this.mann.walk(st.mw, st.t); this.mann.kopf.rotation.x = -0.35;
    const h = this.her, c = carAt(st, shot.who), blick = BLICK[st.kind as AltKind], d2 = doorCar(st.spot), sit = shot.her && blick === 'sitz', heck = shot.her && blick === 'heck', pov = shot.her && !sit && !heck && !flur, tp = torPose(st.tr), f = sit ? { x: d2.x!, y: d2.y } : heck ? tp : flur ? { x: mannX(st.mw), y: R.tuer.y } : c, inside = shot.her;
    const f0 = inside ? f.y : st.ry, k = this.tor; k.visible = Math.abs(tp.y - f0) < 62 && tp.y > f0 - (inside ? 40 : 9); k.position.set(tp.x, 0.1 * ramp(tp.x, 5.2, 5.6), -tp.y); k.rotation.y = -tp.h; k.outer.roll(-st.tr); k.back.visible = torLicht(st); k.stop.visible = st.kind === 'einfahrt' && st.tAt >= 0 && (st.ts > S.tor.react || st.tHalt >= 0) && st.tv >= 0; k.outer.visible = !heck; k.inside.visible = heck;
    this.door.position.set(d2.x!, 0, -d2.y); this.door.outer.body.color.setHex(d2.color); this.door.update(st.da, sit, st.t - shot.opens);
    h.visible = st.going; h.position.set(c.x, 0, -c.y); h.rotation.y = -c.h; h.outer.roll(st.cs);
    h.outer.body.color.setHex(HER[(Math.max(0, st.n) + shot.who) % HER.length]);
    h.blink.visible = blinking(st) && Math.floor(clock * 3) % 2 === 0;
    h.stop.visible = foot ? st.going && st.cv < S.fuss.car.v - 0.3 : st.cs > sTurnStart - 24 && st.cs < sTurnStart + 1;
    h.navi.visible = !foot; h.inside.visible = pov; h.outer.visible = !pov;
    h.steer(foot ? 0 : clamp((st.cs - sTurnStart + 2.5) / 5, 0, 1) * (1 - ramp(st.cs, sTurnStart + 7, sTurnStart + 11)) * 0.95);
    this.passers.forEach((p, i) => { const y = foot ? (i ? -400 : earlyY(st.t)) : passerY(st.t, i); p.position.set(S.lane, 0, -y); p.visible = y < 150 && y > -300; p.roll(y); });
    const dm = st.my - this.lastM; this.lastM = st.my; if (st.mv > 0.3 && Math.abs(dm) < 1) this.mCrank += dm * 1.3;
    this.mStand += ((st.mv < 0.25 && st.t > 0.2 ? 1 : 0) - this.mStand) * 0.14;
    this.mika.position.set(S.bikeX - 0.12, 0.092, -st.my); this.mika.pose(st.my, this.mCrank, Math.sin(this.mCrank) * 0.022 * clamp(st.mv, 0, 1), smooth(this.mStand)); this.mika.visible = st.my < 140;
    if (rolle) { this.mika.visible = false; this.mika.position.x = rollerX(st.my); }
    if (foot) { this.mStand = 1; this.mika.position.x = S.fuss.mika.x; this.mika.pose(0, 2, 0, 1); }
    // Wer über den Radweg will, schaut dir entgegen und biegt drüben auf den Gehweg ein.
    const o = this.crosser, look = Math.atan2(st.px - S.bikeX, st.ry - S.cross.y) + Math.PI / 2;
    o.position.set(st.px, st.px < 5.2 ? 0 : 0.1, -(S.cross.y - st.py)); o.rotation.y = -Math.PI / 2 * (1 + ramp(st.py, 0, 0.7));
    o.walk(st.px + st.py, st.t, st.px < 5.6 ? clamp(look > Math.PI ? look - 2 * Math.PI : look, -1.25, 1.1) : 0); o.visible = !foot && st.ry < -20;
    this.warn.visible = Math.floor(clock * 2.6) % 2 === 0; this.grow(inside ? f.y : st.ry, inside || shot.look < -0.01, d2.y, foot && inside ? this.ghosts.map((g) => g.at) : rolle ? [R.statt] : this.weg);
    this.gone.visible = st.ey < AWAY; this.gone.position.set(S.lane, 0, -st.ey); this.gone.roll(st.ey); this.gone.body.color.setHex(HER[Math.max(0, st.n - (st.going ? 1 : 0)) % HER.length]);
    if (foot) { const e = carAt(st, 1 - shot.who); this.gone.visible = st.going; this.gone.position.set(S.lane, 0, -e.y); this.gone.roll(e.y); this.gone.body.color.setHex(HER[(Math.max(0, st.n) + 1 - shot.who) % HER.length]); }
    this.walkers.forEach((o, i) => { const p = passant(st, i); o.position.set(p.x, 0.1, -p.y); o.rotation.y = p.v < 0 ? Math.PI : 0; o.walk(p.y * Math.sign(p.v), st.t); });

    // Der Schatten wandert nur in jedem zweiten Bild mit, das spart fast die halbe Arbeit.
    if (inside !== this.close) { this.shadow(inside); this.tick = 0; }
    if (this.tick++ % 2 === 0) this.renderer.shadowMap.needsUpdate = true;
    const step = inside ? 0.25 : 1, fx = inside ? f.x : 3, fy = inside ? f.y : clamp(st.ry + 5, -60, 40);
    this.sun.target.position.set(Math.round(fx / step) * step, 0, -Math.round(fy / step) * step);
    this.sun.position.copy(this.sun.target.position).addScaledVector(SUN, 130);
  }

  private chase(st: State, look: number, push: number): Cam {
    const k = smooth(Math.abs(look) * 1.5);
    // Die Kamera steht links von dir, damit dein Rücken die Parkreihe nicht verdeckt. Bei der Autotür schwenkt sie im Stopp noch weiter.
    const s = st.kind === 'tuer' ? push : 0;
    const rolle = istRoller(st.kind), hier = rolle ? rollerX(st.ry) : S.bikeX, hinten = rolle ? rollerX(st.ry - 1.6) : S.bikeX, vorn = rolle ? rollerX(st.ry + 3.2) : S.bikeX;
    // Auf dem Gehweg rückt sie hinter dich und im Stopp nach rechts, sonst verdeckt dein Rücken die Haustür.
    const g = rolle ? clamp((hier - S.bikeX) / 2, 0, 1) : 0, gp = g * push;
    const from = new THREE.Vector3(hinten - 0.62 - s * 0.55 + g * 0.6 + gp * 0.5, 2.35 + s * 0.3 + g * 0.2 + gp * 0.25, -(st.ry - 4.3 + push * 0.9)), to = new THREE.Vector3(vorn + 0.25 - s * 0.3 + g * 0.25, 0.85, -(st.ry + 6.5 - s * 3));
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(from, to, new THREE.Vector3(0, 1, 0)));
    const own = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.07, -look * S.look, 0, 'YXZ'));
    return { p: from.lerp(new THREE.Vector3(hier - k * 0.12, 1.78, -(st.ry + 0.12)), k), q: q.slerp(own, k), fov: lerp(this.fov(50, 44, 78), this.fov(62, 50, 84), k) };
  }

  /** Zu Fuß: hinter dir her. Beim Umschauen beugst du dich vor und siehst nach links, im Stopp steigt das Bild über die Lieferwagen. */
  private follow(st: State, look: number, push: number): Cam {
    const m = you(st), k = smooth(Math.abs(look) * 1.5), turn = -m.h / (Math.PI / 2), back = toWorld(m, -3.7, -0.55), ahead = toWorld(m, 5, -0.2);
    const from = new THREE.Vector3(back.x, 2.72, -back.y), to = new THREE.Vector3(ahead.x, 0.75, -ahead.y);
    from.lerp(new THREE.Vector3(6.2, 6.6, -(S.fuss.gapY + 1.2)), push); to.lerp(new THREE.Vector3(2.3, 0.3, -(S.fuss.gapY - 1.5)), push);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(from, to, new THREE.Vector3(0, 1, 0)));
    const own = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.05, -m.h - look * S.fuss.look, 0, 'YXZ')), eyes = toWorld(m, 0.12 + 0.25 * turn, 0);
    return { p: from.lerp(new THREE.Vector3(eyes.x, 1.66, -eyes.y), k), q: q.slerp(own, k), fov: lerp(this.fov(52, 46, 78), this.fov(62, 50, 84), k) };
  }

  /** Am Steuer, geradeaus: Straße, kurz zu Mika hinüber, nie auf die Lücke. */
  private cruise(st: State, who: number, peek: number): Cam {
    const c = carAt(st, who), e = toWorld(c, 0.1, -0.37), z = smooth(peek), d = S.fuss.gapY - c.y;
    const side = ramp(-d, -33, -26) * (1 - ramp(-d, -15.5, -11.5)), yaw = lerp(side * bearing(e, 0, S.fuss.mika) * 1.5, bearing(e, 0, you(st)) * 0.9, z);
    return { p: new THREE.Vector3(e.x + z * 0.12, 1.2 + Math.sin(c.y * 1.7) * 0.003, -e.y), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(lerp(-0.08, -0.03, z), -yaw, 0, 'YXZ')), fov: lerp(lerp(this.fov(56, 46, 80), this.fov(42, 36, 66), side), this.fov(34, 28, 56), z) };
  }

  /** Ihr Blick, fürs Auge weich: erst Straße, dann Spiegel, dann in die Seitenstraße. */
  private driver(st: State, peek: number): Cam {
    const k = st.cs - sTurnStart, c = carAt(st), e = eye(st.cs), z = smooth(peek);
    const mirror = ramp(k, -21, -15.5) * (1 - ramp(k, -10.5, -5)), into = ramp(k, -9.5, -4.5) * (1 - ramp(k, 9.4, 13.5));
    const gaze = mirror * 1.02 + into * 0.4;
    const yaw = c.h + lerp(gaze, bearing(e, c.h, riderHead(st.ry)), z), side = toWorld(c, 0.1 + z * 0.1, -0.37 + z * 0.16);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(lerp(-0.1 - mirror * 0.03, -0.04, z), -yaw, 0, 'YXZ'));
    return { p: new THREE.Vector3(side.x, 1.2 + Math.sin(st.cs * 1.7) * 0.003, -side.y), q, fov: lerp(lerp(this.fov(56, 46, 80), this.fov(34, 30, 60), mirror), this.fov(46, 40, 72), z) };
  }

  /** Beifahrersitz: erst das Handy, dann Mika, dann der Türgriff. Nach hinten schaut sie nicht. */
  private seat(st: State, u: number, peek: number): Cam {
    const p = doorCar(st.spot), z = smooth(peek), lean = ramp(u, 0.15, 0.8);
    const phone = 1 - ramp(u, -2.7, -1.9), watch = ramp(u, -2.1, -1.3) * (1 - ramp(u, -0.3, 0.05)), grip = ramp(u, -0.3, 0.1);
    const at = { x: p.x! + 0.37 + lean * 0.1 + z * 0.3, y: p.y + 0.06 + lean * 0.05 + z * 0.3 };
    const yaw = lerp(watch * clamp(bearing(at, 0, riderHead(st.my)), 0.35, 1.45) + grip * 1.12, bearing(at, 0, riderHead(st.ry)), z), pitch = lerp(-0.1 - phone * 0.5 - grip * 0.16, -0.05, z);
    return { p: new THREE.Vector3(at.x, 1.2, -at.y), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, -yaw, 0, 'YXZ')), fov: lerp(this.fov(56, 46, 80), this.fov(50, 42, 76), z) };
  }

  /** Erst am Lenkrad mit Blick aufs Hoftor, dann über die rechte Schulter durch die Heckscheibe. Im Nachblick durchs rechte Fenster. */
  private heck(st: State, u: number, peek: number): Cam {
    const c = torPose(st.tr), z = smooth(peek), dreh = ramp(u, -0.75, -0.05);
    const vorn = toWorld(c, 0.02, -0.37), hinten = toWorld(c, -0.5, -0.06), seite = toWorld(c, 0.36, -0.15), a = { x: lerp(vorn.x, hinten.x, dreh), y: lerp(vorn.y, hinten.y, dreh) }, p = { x: lerp(a.x, seite.x, z), y: lerp(a.y, seite.y, z) };
    const yaw = lerp(lerp(Math.PI / 2 + 0.24, 1.5 * Math.PI, dreh) + Math.sin(st.tr * 5) * 0.01, bearing(p, 0, riderHead(st.ry)) + 2 * Math.PI, z);
    return { p: new THREE.Vector3(p.x, 1.24, -p.y), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(lerp(lerp(-0.24, -0.13, dreh), -0.03, z), -yaw, 0, 'YXZ')), fov: lerp(lerp(this.fov(64, 60, 84), this.fov(42, 38, 70), dreh), this.fov(33, 28, 52), z) };
  }
  /** Im Hausflur: erst der Blick auf Schlüssel und Handy, dann zur Tür und hinaus. Im Nachblick nach links, von wo du kommst. */
  private flur(st: State, u: number, peek: number): Cam {
    const z = smooth(peek), x = mannX(st.mw) - 0.1, y = S.roller.tuer.y, runter = 1 - ramp(u, -1.5, -0.7), wieder = ramp(u, 0.55, 1.1), p = { x, y };
    const yaw = lerp(-Math.PI / 2, bearing(p, 0, { x: rollerX(st.ry), y: st.ry }), z), schritt = Math.sin(st.mw * 4.3) * 0.012;
    return { p: new THREE.Vector3(x, 1.68 + schritt, -y), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(lerp(-0.08 - runter * 0.62 - wieder * 0.34, -0.1, z), -yaw, 0, 'YXZ')), fov: lerp(this.fov(60, 52, 84), this.fov(48, 42, 74), z) };
  }
  /** Die Wand neben dem Tor wird durchsichtig, aber erst, wenn man sie als Wand gesehen hat. */
  private glas(k: number) {   // k < 0: normale Wand von außen, 0: Mauerwerk aus ihrer Sicht, 1: durchsichtig
    if (k === this.glasig) return; this.glasig = k;
    this.mauer.visible = k >= 0; this.mauer.material.opacity = 1 - smooth(Math.max(0, k)) * 0.62;
    for (const o of this.wand) o.visible = k < 0;
  }

  render(st: State, clock: number, shot: Shot) {
    if (st.o) { this.orte.render(st, clock, shot); return; }
    this.place(st, clock, shot);
    const cam = this.cam, blick = BLICK[st.kind as AltKind], sit = blick === 'sitz', foot = zuFuss(st.kind);
    const view = !shot.her ? (foot ? this.follow(st, shot.look, shot.push) : this.chase(st, shot.look, shot.push))
      : { strasse: () => this.cruise(st, shot.who, shot.peek), sitz: () => this.seat(st, st.t - shot.opens, shot.peek), heck: () => this.heck(st, st.t - shot.opens, shot.peek), flur: () => this.flur(st, st.t - shot.opens, shot.peek), steuer: () => this.driver(st, shot.peek) }[blick]();
    this.glas(shot.her && blick === 'heck' ? shot.glas ?? 0 : -1);
    cam.position.copy(view.p); cam.quaternion.copy(view.q); cam.fov = view.fov;
    const w = window.innerWidth, t = window.innerHeight;
    if (shot.lift > 0.004) cam.setViewOffset(w, t, 0, shot.lift * t, w, t); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
    const rolle = istRoller(st.kind), ich = shot.her || Math.abs(shot.look) < 0.33; this.rider.visible = !foot && !rolle && ich; this.roller.visible = rolle && ich;
    // Seine Hände gehen mit dem Blick mit. Dreht er sich um, sinken sie weg.
    const hd = this.haende; hd.visible = shot.her && blick === 'flur'; if (hd.visible) { const tief = smooth(shot.peek * 2) * 0.5; hd.position.set(view.p.x, view.p.y - 0.34 - tief, view.p.z); hd.rotation.y = Math.PI / 2; hd.translateZ(-0.34); }
    const dir = cam.getWorldDirection(new THREE.Vector3()), k = st.cs - sTurnStart;
    this.glare = shot.her && blick === 'steuer' ? Math.pow(clamp(dir.dot(SUN), 0, 1), 7) * clamp((k - 1) / 4, 0, 1) * LICHT[this.licht].scheibe : 0;
    const u = st.t - shot.opens, live = shot.her && (foot ? shot.peek < 0.5 : sit ? u > -3.2 && u < 0.4 : blick === 'steuer' && k > -24 && k < 1);
    if (live && this.tick % 2 === 0) this.reflect(st, shot.who);
    // Von hinten gesehen reicht ein dunkles Glas.
    this.door.glass.material.color.setHex(shot.her && sit ? 0xffffff : 0x1b232b);
    this.dome.position.set(cam.position.x, 0, cam.position.z);
    this.renderer.render(this.scene, cam);
  }

  private reflect(st: State, who: number) {
    const m = this.mirrorCam, sit = st.kind === 'tuer', d = doorCar(st.spot), c = sit ? { x: d.x!, y: d.y, h: 0 } : carAt(st, who), p = toWorld(c, 0.72, 1.12);
    const own = sit ? this.door : this.her, fov = sit ? 21 : 30; if (m.fov !== fov) { m.fov = fov; m.updateProjectionMatrix(); }
    m.position.set(p.x, 1.08, -p.y); m.rotation.set(sit ? 0.01 : -0.05, -(c.h + Math.PI - 0.16 - (sit ? st.da * S.door.angle * 2 : 0)), 0, 'YXZ');
    own.visible = false; this.dome.position.set(p.x, 0, -p.y);
    this.renderer.setRenderTarget(this.mirror); this.renderer.render(this.scene, m); this.renderer.setRenderTarget(null);
    own.visible = true;
  }
}
