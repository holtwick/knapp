// Zeigt die Szenen an den neuen Orten: stellt alle auf, richtet die Kamera ein und kümmert sich um Licht und Wetter.
import * as THREE from 'three';
import { type Akteur, type OrtId, type Ziel, ich, istAuto, istDa, kurve, szenario, wo, zeigtAn } from '../../orte/motor';
import type { State } from '../../sim/world';
import { type P, bearing, clamp, lerp, smooth, toWorld } from '../../sim/geom';
import { SCENE as S } from '../../sim/scene';
import type { Outfit } from '../bike';
import { YOU, MIKA, makeRider, makeRoller, makeWalker } from '../bike';
import { Bag } from '../bag';
import { LICHT, SUN } from '../city';
import { sheet } from '../paint';
import type { Shot } from '../stage';
import { figur, setz, strahl, vergiss } from './figuren';
import { lichtkreis } from './bauen';
import { schildergruppe, zeichen } from './schilder';
import { type Lage, type Teil, stand, weg, wo as woK } from '../../sim/kreuzung';
import { type Welt, welt } from './welten';

const ramp = (v: number, a: number, b: number) => smooth((v - a) / (b - a));
const kurz = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
interface Cam { p: any; q: any; fov: number }

export class Ortsbuehne {
  private pool = new Map<string, any[]>(); private wer: { k: string; f: any[] } = { k: '', f: [] };
  private leute = new THREE.Group(); private ort: OrtId | '' = ''; private stimmung = ''; private w: Welt | null = null;
  private leerRad: any = null; private sozius: any = null; private abgestellt: any = null; private kleid: Outfit = YOU;
  private lampe = new THREE.Group(); private strahl = strahl(0.6, 2.6, 7); private regen: any; private tropfen: any; private telefon: any; private merk = new Map<any, { v: number; a: number; steh: number }>();
  private absteigen = 0; private bremse = 0; private steh = 0;
  /** Wer gerade spricht: Nummer in der Szene. */
  sprecher = -1;

  constructor(private s: any) {
    const halo = (c: number, y: number, z: number, g: number) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: lichtkreis(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); q.position.set(0, y, z); q.scale.setScalar(g); this.lampe.add(q); };
    halo(0xffffff, 0.92, -0.5, 1.3); halo(0xffffff, 0.92, -0.5, 0.5); halo(0xff5040, 0.72, 0.84, 0.5); this.lampe.add(this.strahl); this.strahl.visible = true;
    // Regen: ein Block aus Strichen, der sich alle fünf Meter wiederholt
    const pos: number[] = []; for (let i = 0; i < 650; i++) { const x = Math.random() * 30 - 15, z = Math.random() * 30 - 15, y = Math.random() * 5; for (const e of [0, 5, 10]) pos.push(x, y + e, z, x + 0.03, y + e + 0.42, z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.regen = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xb9c8d8, transparent: true, opacity: 0.3, depthWrite: false })); this.regen.frustumCulled = false;
    // Tropfen auf der Scheibe
    const t = sheet(512, 512, (c) => { c.clearRect(0, 0, 512, 512); for (let i = 0; i < 520; i++) { const x = Math.random() * 512, y = Math.random() * 512, r = 1 + Math.random() ** 3 * 7, k = c.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r); k.addColorStop(0, 'rgba(225,235,245,.55)'); k.addColorStop(0.6, 'rgba(120,140,160,.28)'); k.addColorStop(1, 'rgba(20,28,38,.34)'); c.fillStyle = k; c.beginPath(); c.ellipse(x, y, r * 0.85, r * (1 + Math.random() * 0.5), 0, 0, 7); c.fill(); } }, false);
    this.tropfen = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.62, depthWrite: false, depthTest: false, fog: false })); this.tropfen.renderOrder = 5;
    this.telefon = new Bag(1).soft(0.078, 0.155, 0.01, 0.005, 0x14171a, 0, 0, 0).mesh(); const bild = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.142), new THREE.MeshBasicMaterial({ color: 0xcfe3f2, toneMapped: false })); bild.position.z = 0.0075; this.telefon.add(bild);
    this.leute.add(this.lampe, this.telefon, this.regen, this.tropfen);
  }

  zieheAn(c: Outfit) { this.kleid = c; if (this.leerRad) { this.leute.remove(this.leerRad); this.leerRad = null; } if (this.abgestellt) { this.leute.remove(this.abgestellt); this.abgestellt = null; } }
  /** Die Figuren dieser Szene aus dem Vorrat holen. */
  private besetze(st: State) {
    const k = st.kind + st.spot; if (k === this.wer.k) return this.wer.f;
    for (const f of this.wer.f) f.visible = false; const sz = szenario(st), frei = new Map<string, number>();
    const f = sz.akteure.map((a, i) => {
      const her = sz.blick?.wer === i && (sz.blick.kabine === 'auto' || sz.blick.kabine === 'rueck'), key = vergiss(a, her), n = frei.get(key) ?? 0; frei.set(key, n + 1);
      let l = this.pool.get(key); if (!l) this.pool.set(key, (l = [])); if (!l[n]) { l[n] = figur(a, her); this.leute.add(l[n]); }
      if (her) l[n].outer.body.color.setHex(a.farbe ?? 0x6b7680); return l[n];
    });
    this.merk.clear(); this.absteigen = 0; this.steh = 0; this.wer = { k, f }; return f;
  }
  /** Sonne, Himmel und deine Figur ziehen mit um. */
  private betritt(ort: OrtId) {
    const s = this.s; this.w = welt(ort); const scene = this.w?.scene ?? s.scene, l = s.licht as keyof typeof LICHT, k = LICHT[l];
    if (this.ort !== ort || s.sun.parent !== scene) { scene.add(s.sun, s.sun.target, s.hemi, s.dome, s.rider, s.self, s.roller, this.leute); this.ort = ort; this.stimmung = ''; s.tick = 0; }
    if (this.w && this.stimmung !== l) {
      this.stimmung = l; scene.fog ??= new THREE.Fog(k.fog, 30, 210); scene.fog.color.setHex(k.fog); scene.fog.near = l === 'regen' ? 14 : 30; scene.fog.far = l === 'regen' ? 120 : l === 'nacht' ? 130 : 210; scene.environment = s.scene.environment; scene.environmentIntensity = k.env; this.w.bau.nachts.visible = k.lampen > 0;
      for (const m of this.w.bau.boeden) { m.material.userData.rau ??= m.material.roughness; m.material.roughness = l === 'regen' ? 0.34 : m.material.userData.rau; m.material.envMapIntensity = l === 'regen' ? 1.8 : 1; }
    }
    return scene;
  }
  private tafeln = new Map<string, any>();
  /** Schilder und Haltlinien, die nur in dieser Szene stehen. */
  private beschildere(scene: any, st: State) {
    const sz = szenario(st), k = st.kind + st.spot; for (const [n, g] of this.tafeln) g.visible = n === k; if (!sz.schilder) return;
    let g = this.tafeln.get(k); if (!g) this.tafeln.set(k, (g = schildergruppe(sz.schilder, sz.linien))); if (g.parent !== scene) scene.add(g);
  }
  private hoch(p: P) { return this.w ? this.w.hoehe(p.x, p.y) : 0.095 * clamp((Math.abs(p.x - 1) - 4.2) / 0.22, 0, 1); }

  private stelle(st: State, clock: number, shot: Shot) {
    const s = this.s, sz = szenario(st), o = st.o!, f = this.besetze(st), B = sz.blick, pov = shot.her && B, dunkel = LICHT[s.licht as keyof typeof LICHT].lampen > 0, me = ich(st), nah = pov && B.wer !== 'ich' ? wo(st, B.wer) : me;
    sz.akteure.forEach((a: Akteur, i: number) => {
      const g = f[i], p = wo(st, i); g.visible = istDa(st, i) && Math.hypot(p.x - nah.x, p.y - nah.y) < 125; if (!g.visible) return;
      let m = this.merk.get(g); if (!m) this.merk.set(g, (m = { v: o.av[i], a: o.a[i], steh: o.av[i] < 0.25 ? 1 : 0 }));
      m.steh += ((o.av[i] < 0.25 ? 1 : 0) - m.steh) * 0.14; const brems = o.av[i] < m.v - 0.004; m.v = o.av[i];
      g.position.set(p.x, this.hoch(p), -p.y); g.rotation.set(0, -p.h, 0); const innen = !!pov && B.wer === i;
      if (istAuto(a.art)) {
        const blinkt = (a.blinkt?.(o, st, i) ?? 0) * (Math.floor(clock * 3) % 2 === 0 ? 1 : 0), stop = o.av[i] < 0.2 || brems; if (a.art !== 'bus' && a.art !== 'lkw' && a.art !== 'bahn') g.position.y = 0;
        g.blau?.(clock); g.strahl.visible = dunkel; if (g.stop) g.stop.visible = stop;
        if (g.inside) { g.outer.visible = !innen; g.inside.visible = innen; g.blink.visible = false; g.outer.roll(o.a[i]); g.steer(clamp(kurve(st, i) * 1.6, -1.4, 1.4)); g.papa.visible = innen && B!.kabine === 'rueck' && shot.peek < 0.45; }
        else if (g.innen) { g.aussen.visible = !innen; g.innen.visible = innen; g.roll(o.a[i]); g.links.visible = blinkt < 0; g.rechts.visible = blinkt > 0; } else g.roll(o.a[i]);
      } else if (a.kleid === 'liegt') { g.rotation.set(0, -p.h, 1.42); g.position.y += 0.12; g.pose(0, 0.6, 0); }
      else if (a.art === 'rad') { g.pose(o.a[i], o.a[i] * 1.35 + i, Math.sin(o.a[i] * 1.35 + i) * 0.02 * clamp(o.av[i], 0, 1), smooth(m.steh)); g.rotation.x = 0; }
      else if (a.art === 'roller') g.pose(o.a[i], st.t, 0, Math.sin(st.t * 1.8 + i) * 0.014);
      else { g.visible = !innen; const blick = o.av[i] < 0.3 ? a.kopf?.(o, st) ?? 0 : 0; if (a.kleid === 'sitzt') { g.walk(0, st.t, 0.3); g.position.y -= 0.7; setz(g, st.t); } else g.walk(o.a[i], st.t + i * 1.7, -blick); if (g.hund) g.hund.position.y = Math.abs(Math.sin(o.a[i] * 8)) * 0.02; }
    });
    // Du selbst
    const art = sz.fahrt(o).art, eigen = !shot.her && Math.abs(shot.look) >= 0.33, zeig = !eigen, h = this.hoch(me); this.absteigen += ((art === 'schieben' ? 1 : 0) - this.absteigen) * (st.t < 0.1 ? 1 : 0.12);
    this.bremse += ((shot.brake && o.v > 0.3 ? 1 : 0) - this.bremse) * 0.12; this.steh += ((o.v < 0.25 && st.t > 0.2 ? 1 : 0) - this.steh) * 0.14;
    const rollt = art === 'roller' || art === 'zuzweit' || (art === 'schieben' && sz.unterwegs === 'roller'), radelt = art === 'rad', fuss = art === 'gehen' || art === 'rennen' || (art === 'schieben' && !rollt), crank = o.s * 1.35 - (o.v < 0.3 ? 0 : 0);
    s.rider.visible = zeig && radelt; s.roller.visible = zeig && rollt; s.self.visible = zeig && fuss;
    const setze = (g: any, q: P = me) => { g.position.set(q.x, h, -q.y); g.rotation.set(0, -me.h, 0); };
    if (radelt) { setze(s.rider); s.rider.pose(o.s, crank, Math.sin(crank) * 0.02 * clamp(o.v, 0, 1), smooth(this.steh)); s.rider.rotation.x = this.bremse * -0.018; s.rider.zeige(o.schau && zeigtAn(st)); for (const q of s.rider.lichter) q.visible = !sz.lichtAus?.(o); }
    if (rollt) { setze(s.roller); s.roller.pose(o.s, st.t, smooth(this.absteigen), Math.sin(st.t * 2.1) * 0.012 * clamp(o.v, 0, 1)); }
    if (fuss) {
      const schiebt = art === 'schieben'; setze(s.self, schiebt ? toWorld(me, 0, -0.42) : me); s.self.walk(o.s * (art === 'rennen' ? 0.62 : 1), st.t); if (schiebt) s.self.glieder[3].rotation.set(0.85, 0, 0.12);
      if (art === 'rennen' && o.v > 2) for (const [i, k] of [0.95, 0.95, 1.1, 1.1].entries()) s.self.glieder[i].rotation.x *= 1 + k;
    }
    const schiebeRad = art === 'schieben' && !rollt; if (schiebeRad && !this.leerRad) this.leute.add((this.leerRad = makeRider(this.kleid, true)));
    if (this.leerRad) { this.leerRad.visible = schiebeRad && zeig; if (schiebeRad) { setze(this.leerRad); this.leerRad.pose(o.s, 0.6, 0); for (const q of this.leerRad.lichter) q.visible = !sz.lichtAus?.(o); } }
    if (art === 'zuzweit' && !this.sozius) this.leute.add((this.sozius = makeWalker(MIKA.coat, false, MIKA)));
    if (this.sozius) { this.sozius.visible = art === 'zuzweit' && !pov && zeig; if (this.sozius.visible) { const q = toWorld(me, -0.3, 0); this.sozius.position.set(q.x, h + 0.17, -q.y); this.sozius.rotation.set(0, -me.h, 0); this.sozius.walk(0, st.t); const [bl, br, al, ar] = this.sozius.glieder; bl.rotation.set(-0.12, 0, 0.05); br.rotation.set(0.1, 0, -0.05); al.rotation.set(0.95, 0, 0.12); ar.rotation.set(0.95, 0, -0.12); } }
    // Wer zu Fuß heimgeht, lässt den Scooter stehen
    const laeuft = sz.unterwegs === 'roller' && art === 'gehen'; if (laeuft && !this.abgestellt) { this.abgestellt = makeRoller(this.kleid); this.abgestellt.mensch.visible = false; this.leute.add(this.abgestellt); }
    if (this.abgestellt) { this.abgestellt.visible = laeuft; const q = sz.pfad(o).at(0); this.abgestellt.position.set(q.x + 0.5, 0, -q.y); }
    // Licht am Rad: ausgeschaltet, eingeschaltet oder im Nachblick zum Vergleich
    const probe = !!pov && !!B.nach.licht && shot.peek > 0.05, an = dunkel && !fuss && zeig && (probe || !sz.lichtAus?.(o)); this.lampe.visible = an; if (an) { setze(this.lampe); const k = probe ? smooth(clamp((shot.licht ?? 1), 0, 1)) : 1; for (const c of this.lampe.children) c.material.opacity = k; }
    this.telefon.visible = zeig && !!sz.handy?.(o, st); if (this.telefon.visible) { const q = toWorld(me, 0.34, 0.09); this.telefon.position.set(q.x, h + 1.19, -q.y); this.telefon.rotation.set(-0.75, -me.h, 0, 'YXZ'); }
    this.w?.ampel?.(...(sz.ampel?.(o, st) ?? ([0, 2] as [number, number])));
  }

  /** Hinter dir her. Beim Umschauen deine eigenen Augen. */
  private verfolger(st: State, shot: Shot): Cam {
    const s = this.s, sz = szenario(st), o = st.o!, weg = sz.pfad(o), me = ich(st), art = sz.fahrt(o).art, geht = art === 'gehen' || art === 'rennen' || art === 'schieben', h = this.hoch(me);
    const k = smooth(Math.abs(shot.look) * 1.5), a = weg.at(o.s - 2.6), b = weg.at(o.s + (geht ? 1.6 : 3)), kurs = Math.atan2(b.x - a.x, b.y - a.y), mich = { x: me.x, y: me.y, h: kurs }, push = shot.push;
    const hinten = geht ? toWorld(mich, -3.8, -0.6) : toWorld(mich, -4.3 + push * 0.5, -0.7), vorn = geht ? toWorld(mich, 5, 0.3) : toWorld(mich, 6.5, 0.4);
    const from = new THREE.Vector3(hinten.x, (geht ? 2.55 : 2.35) + h, -hinten.y), to = new THREE.Vector3(vorn.x, 0.85, -vorn.y);
    if (push > 0 && sz.gefahr !== undefined && istDa(st, sz.gefahr)) { const g = wo(st, sz.gefahr); from.y += push * 1.1; to.lerp(new THREE.Vector3(lerp(me.x, g.x, 0.6), 0.7, -lerp(me.y, g.y, 0.6)), push * 0.75); }
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(from, to, new THREE.Vector3(0, 1, 0))), auge = toWorld(me, geht ? 0.14 : 0.12, 0);
    const own = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.06, -(me.h + Math.abs(shot.look) * sz.dreh), 0, 'YXZ'));
    let c: Cam = { p: from.lerp(new THREE.Vector3(auge.x, (geht ? 1.64 : 1.78) + h, -auge.y), k), q: q.slerp(own, k), fov: lerp(geht ? s.fov(52, 46, 78) : s.fov(50, 44, 78), s.fov(sz.weit ?? 62, 50, 88), k) };
    // Blick aufs Handy: Von der Straße bleibt nur ein Streifen Boden
    const lesen = shot.handy ?? 0; if (lesen > 0.001) { const z = smooth(lesen), e = toWorld(me, 0.1, 0), hand = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.02, -me.h, 0, 'YXZ')); c = { p: c.p.lerp(new THREE.Vector3(e.x, 1.62 + h, -e.y), z), q: c.q.slerp(hand, z), fov: lerp(c.fov, s.fov(58, 50, 76), z) }; if (z > 0.55) for (const f of [s.rider, s.roller]) f.visible = f.visible && z < 0.55; }
    return c;
  }
  /** Mit fremden Augen: erst wohin sie wirklich schaut, dann, was sie hätte sehen können. */
  private augen(st: State, u: number, shot: Shot): Cam {
    const s = this.s, B = szenario(st).blick!, wer = B.wer === 'ich' ? ich(st) : wo(st, B.wer), z = smooth(shot.peek), N = B.nach, A = B.auge, E = N.auge ?? A, innen = !!B.kabine;
    const [v, r, h] = [0, 1, 2].map((i) => lerp(A[i], E[i], z)), um = B.kabine === 'rueck' ? Math.sin(Math.PI * z) * 0.05 : 0, p = toWorld(wer, v, r + um), boden = innen && B.kabine !== 'bahn' ? 0 : this.hoch(wer);
    const richt = (t: Ziel) => (typeof t === 'number' && B.wer !== 'ich' ? t : typeof t === 'number' && t !== 0 && B.wer === 'ich' ? t : (() => { const g: P = t === 'ich' ? ich(st) : typeof t === 'number' ? wo(st, t) : t; return kurz(bearing(p, wer.h, g)); })());
    let yaw = 0, neig = -0.06, weit = 58; B.folge.forEach(([t, ziel, n = -0.06, w = 58], i) => { const k = i ? ramp(u, t - 0.1, t + 0.5) : 1; if (k <= 0) return; const y = richt(ziel); yaw = i ? yaw + (y - yaw) * k : y; neig = lerp(neig, n, k); weit = lerp(weit, w, k); });
    if (z > 0) { const y = richt(N.ziel); yaw += (y - yaw) * z; neig = lerp(neig, N.neig ?? -0.04, z); weit = lerp(weit, N.weit ?? 46, z); }
    const faehrt = B.wer !== 'ich' ? st.o!.a[B.wer] : st.o!.s, wipp = B.kabine ? Math.sin(faehrt * 1.7) * 0.003 : Math.sin(st.t * 1.1) * 0.004;
    return { p: new THREE.Vector3(p.x, h + boden + wipp, -p.y), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(neig, -(wer.h + yaw), 0, 'YXZ')), fov: s.fov(weit, weit * 0.78, weit * 1.4) };
  }

  render(st: State, clock: number, shot: Shot) {
    const s = this.s, sz = szenario(st), r = s.renderer, cam = s.cam, me = ich(st), B = sz.blick, pov = shot.her && !!B;
    if (sz.ort === 'schule') s.kulisse(me.y, clock, st.spot);
    if (this.kreuz?.g.visible) { this.kreuz.g.visible = false; this.stimmung = ''; }
    const scene = this.betritt(sz.ort); this.leute.visible = true; this.stelle(st, clock, shot); this.beschildere(scene, st);
    const c = pov ? this.augen(st, st.t - shot.opens, shot) : this.verfolger(st, shot);
    cam.position.copy(c.p); cam.quaternion.copy(c.q); cam.fov = c.fov; const w = window.innerWidth, t = window.innerHeight; if (shot.lift > 0.004) cam.setViewOffset(w, t, 0, shot.lift * t, w, t); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // Was im Weg war, wird im Nachblick durchsichtig
    const g = pov ? smooth(shot.glas ?? 0) : 0, F = pov && typeof B.wer === 'number' ? this.wer.f[B.wer] : null; if (this.w?.hecke) { const m = this.w.hecke.material, d = B?.nach.glas === 'hecke' ? g : 0; m.opacity = 1 - d * 0.74; m.depthWrite = d < 0.02; }
    if (F?.tuer) { F.tuer.material.opacity = 1 - g * 0.76; F.tuer.material.depthWrite = g < 0.02; } if (F?.holm) { F.holm.position.set(-0.98, 2.05, -5.78); }
    const nass = !!sz.regen; this.regen.visible = nass; if (nass) this.regen.position.set(Math.round(cam.position.x / 5) * 5, -((clock * 11) % 5), Math.round(cam.position.z / 5) * 5);
    this.tropfen.visible = nass && pov; if (this.tropfen.visible) { this.tropfen.position.copy(cam.position).add(new THREE.Vector3(0, 0, -0.62).applyQuaternion(cam.quaternion)); this.tropfen.quaternion.copy(cam.quaternion); this.tropfen.material.opacity = 0.62 - 0.25 * smooth(shot.peek); }
    // Im Nachblick mit eigenen Augen ist der eigene Kopf nicht im Bild
    if (pov && B.wer === 'ich' && shot.peek > 0.3) for (const f of [s.rider, s.roller, s.self, this.telefon]) f.visible = false;
    // Schatten dort, wo hingeschaut wird
    const innen = pov && !!B.kabine; if (innen !== s.close) { s.shadow(innen); s.tick = 0; } if (s.tick++ % 2 === 0) r.shadowMap.needsUpdate = true;
    const dir = cam.getWorldDirection(new THREE.Vector3()), step = innen ? 0.25 : 1, vor = innen ? 0 : 9, fx = cam.position.x + dir.x * vor, fz = cam.position.z + dir.z * vor;
    s.sun.target.position.set(Math.round(fx / step) * step, 0, Math.round(fz / step) * step); s.sun.position.copy(s.sun.target.position).addScaledVector(SUN, 130); s.sun.target.updateMatrixWorld();
    s.glare = 0; this.w?.bau.zeige(cam.position.x + dir.x * 38, -(cam.position.z + dir.z * 38), sz.ort === 'viertel' ? 88 : 105);
    if (innen && F?.inside && s.tick % 2 === 0 && shot.peek < 0.5) this.spiegel(scene, F, [1.12, 1.08, 0.72], 0.16, 30);
    if (innen && F?.tuer && s.tick % 2 === 0 && shot.peek < 0.6) this.spiegel(scene, F, [1.62, 2.42, 4.55], 0.1, 24);
    s.dome.position.set(cam.position.x, 0, cam.position.z); r.render(scene, cam);
  }
  /** Der rechte Außenspiegel zeigt, was wirklich hinter dem Fahrzeug ist. at: rechts, hoch, vorn. */
  private spiegel(scene: any, F: any, at: number[], aus: number, weit: number) {
    const s = this.s, m = s.mirrorCam, h = -F.rotation.y, p = toWorld({ x: F.position.x, y: -F.position.z, h }, at[2], at[0]); if (m.fov !== weit) { m.fov = weit; m.updateProjectionMatrix(); }
    const glas = F.inside ? F.glass : F.glas; glas.material.map ??= s.mirror.texture; if (glas.material.version === 0) glas.material.needsUpdate = true;
    m.position.set(p.x, at[1], -p.y); m.rotation.set(-0.05, -(h + Math.PI - aus), 0, 'YXZ'); F.visible = false; this.tropfen.visible = false; s.dome.position.set(p.x, 0, -p.y);
    s.renderer.setRenderTarget(s.mirror); s.renderer.render(scene, m); s.renderer.setRenderTarget(null); F.visible = true; this.tropfen.visible = !!this.regen.visible;
  }
  // ---------- „Ampel aus“: dieselbe Kreuzung von oben
  private kreuz: { g: any; k: unknown; f: any[]; pfeile: any[]; ring: any; vorrat: Map<string, any>; tafeln: Record<string, any> } | null = null;
  /** Der Weg als Pfeil auf der Straße, vom Kühler bis hinter die Mitte. */
  private pfeil(t: Teil) {
    const L = weg(t).m.len / 2, von = L + 0.6, bis = L + (t.ziel === 'gerade' ? 6.4 : t.ziel === 'rechts' ? 8.6 : 12), b = 0.26, pos: number[] = [], idx: number[] = [], n = 22;
    for (let i = 0; i <= n; i++) { const p = woK(t, lerp(von, bis, i / n)); for (const e of [-1, 1]) { const q = toWorld(p, 0, e * b); pos.push(q.x, 0, -q.y); } if (i) { const a = i * 2; idx.push(a - 2, a - 1, a, a - 1, a + 1, a); } }
    const e = woK(t, bis), m = pos.length / 3; for (const [v, r] of [[-0.05, -0.95], [-0.05, 0.95], [1.5, 0]]) { const q = toWorld(e, v, r); pos.push(q.x, 0, -q.y); } idx.push(m, m + 1, m + 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffc20e, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, toneMapped: false, fog: false })); o.position.y = 0.05; return o;
  }
  /** Stellt alle auf und liefert die Szene. dran: wer im Stopp Vorrang gehabt hätte, sonst −1. */
  oben(l: Lage, clock: number, dran: number) {
    this.geh(); const s = this.s, scene = this.betritt('ampel'), T = l.k.teile;
    const K: NonNullable<typeof this.kreuz> = this.kreuz ??= { g: new THREE.Group(), k: null, f: [], pfeile: [], ring: null, vorrat: new Map(), tafeln: {} }; if (K.g.parent !== scene) scene.add(K.g); K.g.visible = true;
    scene.fog.near = 120; scene.fog.far = 500; s.rider.visible = s.self.visible = s.roller.visible = false; for (const g of this.tafeln.values()) g.visible = false; this.w!.ampel!(4, 4);
    if (K.k !== l.k) {
      K.k = l.k; for (const f of K.f) f.visible = false; for (const p of K.pfeile) { K.g.remove(p); p.geometry.dispose(); p.material.dispose(); }
      const zahl = new Map<string, number>();
      K.f = T.map((t) => {
        const a = { name: '', art: t.art, farbe: t.farbe, kleid: t.kleid } as Akteur, key = vergiss(a, false), n = zahl.get(key) ?? 0; zahl.set(key, n + 1); let f = K.vorrat.get(key + n);
        if (!f) {
          f = figur(a, false); K.g.add(f); K.vorrat.set(key + n, f);
          if (t.art === 'rad') f.scale.setScalar(1.45);   // von oben ist ein Rad fast nur ein Strich
          if (t.art !== 'rad') { const m = weg(t).m; f.blinker = [-1, 1].map((e) => { const q = new THREE.Group(); for (const z of [-1, 1]) { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: lichtkreis(), color: 0xffa21f, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false })); h.scale.setScalar(1.9); h.position.set(e * (m.wid / 2 - 0.05), 0.9, z * (m.len / 2 - 0.1)); q.add(h); } f.add(q); return q; }); }
        }
        return f;
      });
      K.pfeile = T.map((t) => { const p = this.pfeil(t); K.g.add(p); return p; });
      if (!K.ring) { K.ring = new THREE.Mesh(new THREE.RingGeometry(3.1, 3.6, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, depthTest: false, transparent: true, fog: false })); K.ring.renderOrder = 4; K.g.add(K.ring); }
      for (const g of Object.values(K.tafeln)) g.visible = false;
      if (l.k.muster !== 'keine') {
        const m = l.k.muster; let g = K.tafeln[m];
        if (!g) { g = K.tafeln[m] = new THREE.Group(); for (const [i, x, y] of [[0, 7.3, -9.7], [1, -9.9, -6.9], [2, -7.3, 9.7], [3, 9.9, 6.9]]) { const q = zeichen((m === 'laengs') === (i % 2 === 0) ? '306' : '205', 3); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.3, -y); g.add(q); } K.g.add(g); }
        g.visible = true;
      }
    }
    T.forEach((t, i) => {
      const f = K.f[i], S = stand(l, i), p = woK(t, S), rollt = l.start[i] >= 0 && l.t > l.start[i], blinkt = Math.floor(clock * 2.6) % 2 === 0; f.visible = S < 62; f.position.set(p.x, 0, -p.y); f.rotation.set(0, -p.h, 0); K.pfeile[i].visible = l.start[i] < 0;
      if (t.art === 'rad') f.pose(S, S * 1.35, rollt ? Math.sin(S * 1.35) * 0.02 : 0, rollt ? 0 : 1);
      else { f.roll(S); f.stop.visible = !rollt; f.strahl.visible = false; f.blau?.(clock); f.blinker[0].visible = t.ziel === 'links' && blinkt && S < 16; f.blinker[1].visible = t.ziel === 'rechts' && blinkt && S < 13; }
    });
    K.ring.visible = dran >= 0; if (dran >= 0) K.ring.position.copy(K.f[dran].position).setY(2.6);
    if (s.close) { s.shadow(false); s.tick = 0; } if (s.tick++ % 2 === 0) s.renderer.shadowMap.needsUpdate = true;
    s.sun.target.position.set(0, 0, 0); s.sun.position.set(52, 110, 46); s.sun.target.updateMatrixWorld(); this.w!.bau.zeige(0, 0, 100);   // hohe Sonne, sonst liegt die halbe Kreuzung im Schatten der Häuser
    return scene;
  }
  /** Der Kopf dessen, der spricht, in Weltmaßen. */
  mund() { const f = this.wer.f[this.sprecher]; return f ? new THREE.Vector3(f.position.x, f.position.y + 2.0, f.position.z) : null; }
  /** Beim Zurückkehren in die erste Straße. */
  geh() { this.leute.visible = false; this.wer.k = ''; for (const f of this.wer.f) f.visible = false; }
}
export type { Welt }; export const TORHOEHE = S.tor.y;
