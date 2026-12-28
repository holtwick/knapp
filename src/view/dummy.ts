// Der Crashtest-Dummy: gelb, ohne Gesicht, mit Messmarken. Seine Gelenke kommen aus der Simulation.
import * as THREE from 'three';
import { Bag } from './bag';
import { type Lauf, TEILE } from '../sim/crash';
import { makeRider, YOU } from './bike';

const GELB = 0xf2b90f, DUNKEL = 0x1d2023, up = new THREE.Vector3(0, 1, 0);
function marke() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
  g.fillStyle = '#f2efe8'; g.beginPath(); g.arc(32, 32, 32, 0, 7); g.fill(); g.fillStyle = '#16181a';
  for (const a of [0, Math.PI]) { g.beginPath(); g.moveTo(32, 32); g.arc(32, 32, 26, a, a + Math.PI / 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function makeDummy(): any {
  const o = new THREE.Group(), nr = (n: string) => TEILE.indexOf(n);
  const mat = new THREE.MeshStandardMaterial({ color: GELB, roughness: 0.55 }), dark = new THREE.MeshStandardMaterial({ color: DUNKEL, roughness: 0.6 });
  const add = (g: any, m: any) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; o.add(q); return q; };
  const glied = (a: string, b: string, r1: number, r2: number) => { const m = add(new THREE.CylinderGeometry(r2, r1, 1, 14), mat); return { a: nr(a), b: nr(b), m }; };
  const glieder = ['L', 'R'].flatMap((s) => [glied(`schulter${s}`, `ellbogen${s}`, 0.052, 0.045), glied(`ellbogen${s}`, `hand${s}`, 0.045, 0.036), glied(`huefte${s}`, `knie${s}`, 0.082, 0.062), glied(`knie${s}`, `fuss${s}`, 0.06, 0.044)]);
  const kugeln = TEILE.filter((t) => t !== 'kopf').map((t) => ({ i: nr(t), m: add(new THREE.SphereGeometry(/huefte|knie/.test(t) ? 0.07 : /fuss/.test(t) ? 0.062 : 0.05, 14, 10), /knie|ellbogen|schulter/.test(t) ? dark : mat) }));
  const rumpf = add(new Bag(1).blob(0.2, 0.31, 0.135, 0xffffff, 0, 0.02, 0).soft(0.33, 0.13, 0.25, 0.05, 0xffffff, 0, -0.2, 0).geometry(), mat), gurt = add(new THREE.TorusGeometry(0.2, 0.012, 8, 28), dark); gurt.scale.set(1, 1, 0.7);
  const kopf = new THREE.Group(); const k = new THREE.Mesh(new THREE.SphereGeometry(0.125, 22, 16), mat); k.scale.set(0.88, 1.08, 1); k.castShadow = true; kopf.add(k);
  const bild = new THREE.MeshBasicMaterial({ map: marke() }); for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.CircleGeometry(0.06, 24), bild); q.position.x = s * 0.115; q.rotation.y = s * Math.PI / 2; kopf.add(q); } o.add(kopf);
  const brust = new THREE.Mesh(new THREE.CircleGeometry(0.075, 24), bild); rumpf.add(brust); brust.position.set(0, 0.06, 0.142);
  const ruecken = brust.clone(); ruecken.rotation.y = Math.PI; ruecken.position.z = -0.142; rumpf.add(ruecken);
  const P = (l: Lauf, i: number) => { const p = l.punkte[i].p; return new THREE.Vector3(p[0], p[1], -p[2]); };
  const setze = (l: Lauf) => {
    for (const g of glieder) { const a = P(l, g.a), b = P(l, g.b), d = b.clone().sub(a); g.m.position.copy(a).add(b).multiplyScalar(0.5); g.m.scale.y = d.length(); g.m.quaternion.setFromUnitVectors(up, d.normalize()); }
    for (const q of kugeln) q.m.position.copy(P(l, q.i));
    const sl = P(l, nr('schulterL')), sr = P(l, nr('schulterR')), hl = P(l, nr('huefteL')), hr = P(l, nr('huefteR'));
    const oben = sl.clone().add(sr).multiplyScalar(0.5), unten = hl.clone().add(hr).multiplyScalar(0.5), y = oben.clone().sub(unten).normalize(), x = sr.clone().sub(sl); x.addScaledVector(y, -x.dot(y)).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
    rumpf.position.copy(oben).add(unten).multiplyScalar(0.5); rumpf.quaternion.copy(q); gurt.position.copy(rumpf.position).addScaledVector(y, -0.12); gurt.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
    kopf.position.copy(P(l, nr('kopf'))); kopf.quaternion.copy(q);
  };
  const rad = makeRider({ ...YOU, tube: 0xe2e3e2 }, true), dreh = new THREE.Group(); rad.position.y = -0.32; dreh.add(rad); o.add(dreh);
  return Object.assign(o, { setze: (l: Lauf) => {
    setze(l); const r = l.rad, s = r.liegt;
    dreh.position.set(r.p[0], r.p[1] + 0.32 * (1 - s) + 0.1 * s, -r.p[2]);
    // Erst dreht es sich in der Luft, am Ende liegt es auf der Seite.
    dreh.quaternion.setFromEuler(new THREE.Euler(r.dreh[0], Math.PI / 2 + r.dreh[1], r.dreh[2], 'YXZ')).slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2 + r.dreh[1], 1.42, 'YXZ')), s);
  } });
}
