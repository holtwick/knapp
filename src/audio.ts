// Alles wird im Browser erzeugt, es gibt keine Tondateien.
import { SCENE as S } from './sim/scene';
import { type State, blinking, carAt, istRoller, passerY, torPose, you, zuFuss } from './sim/world';
import { carY, earlyY } from './sim/fuss';
import { clamp } from './sim/geom';
import { hole, lege } from './speicher';
import { istAuto, istDa, szenario, wo } from './orte/motor';

export type Mix = 'ride' | 'pov' | 'still';

export class Sound {
  private ctx?: AudioContext; private out!: GainNode; private noise!: AudioBuffer;
  private ch: Record<string, { g: GainNode; p: StereoPannerNode; f: BiquadFilterNode }> = {};
  private nextTick = 0; private lastBlink = false; private lastDoor = 0; private lastStep = 0; private lastTuer = false;
  on = hole('knapp.ton') !== 'aus';

  /** Erst nach der ersten Berührung erlaubt der Browser Ton. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const c = this.ctx = new AudioContext();
    this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(c.destination);
    const b = this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < d.length; i++) { last = last * 0.86 + (Math.random() * 2 - 1) * 0.3; d[i] = last; }
    this.layer('city', 'lowpass', 340); this.layer('tyre', 'bandpass', 1500); this.layer('wind', 'bandpass', 480);
    this.layer('her', 'lowpass', 700); this.layer('passer', 'lowpass', 900); this.layer('cabin', 'lowpass', 150);
    this.layer('motor', 'bandpass', 420); this.ch.motor.f.Q.value = 14; this.layer('regen', 'highpass', 2600);
  }

  private layer(name: string, type: BiquadFilterType, freq: number) {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner();
    s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = 0.6; g.gain.value = 0;
    s.connect(f).connect(g).connect(p).connect(this.out); s.start(0, Math.random() * 2.5);
    this.ch[name] = { g, p, f };
  }

  private set(name: string, vol: number, pan = 0, freq?: number) {
    const t = this.ctx!.currentTime, k = this.ch[name];
    k.g.gain.setTargetAtTime(vol, t, 0.06); k.p.pan.setTargetAtTime(clamp(pan, -1, 1), t, 0.06);
    if (freq) k.f.frequency.setTargetAtTime(freq, t, 0.08);
  }

  private click(freq: number, vol: number, len: number, pan = 0) {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(), t = c.currentTime;
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 5; p.pan.value = pan;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g).connect(p).connect(this.out); s.start(t, Math.random() * 2.5, len + 0.02);
  }

  /** Stille, solange ein Blatt alles verdeckt. */
  still() { if (this.ctx) this.out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05); }
  /** „Ampel aus“: Stadt, anfahrende Autos und manchmal eine Sirene. */
  kreuzung(rollt: number, sirene: number) {
    if (!this.ctx) return; const t = this.ctx.currentTime; this.out.gain.setTargetAtTime(this.on ? 0.9 : 0, t, 0.1);
    for (const n of ['wind', 'cabin', 'motor', 'tyre', 'passer', 'regen']) this.set(n, 0); this.set('city', 0.4); this.set('her', Math.min(0.5, rollt * 0.22), 0, 480);
    if (sirene > 0 && t > this.horn) this.martin(sirene, 0);
  }
  private martin(v: number, pan: number) { const t = this.ctx!.currentTime; this.horn = Math.max(t, this.horn) + 0.46; this.hoch = !this.hoch; for (const [k, q] of [[1, 1], [2, 0.42], [3, 0.24]]) this.ton((this.hoch ? 585 : 440) * k, v * q, 0.5, pan, true); }
  /** Crashtest: ein Auto, das näher kommt, und quietschende Reifen. */
  crash(v: number, d: number, bremst: boolean) {
    if (!this.ctx) return; this.out.gain.setTargetAtTime(this.on ? 0.9 : 0, this.ctx.currentTime, 0.1);
    for (const n of ['wind', 'passer', 'cabin', 'motor']) this.set(n, 0);
    this.set('city', 0.35); this.set('her', (v > 0.2 ? 0.25 + v * 0.1 : 0.12) / (1 + (d / 9) ** 2), 0, 380 + v * 50); this.set('tyre', bremst ? 0.5 : 0, 0, 2300);
  }
  bums(k: number) { if (!this.ctx || !this.on) return; this.click(75, 9 * k, 0.4); this.click(420, 4 * k, 0.16); this.click(1900, 1.6 * k, 0.07); }

  private takt = 0; private glocke = 0; private horn = 0; private hoch = false;
  /** An den neuen Orten: die zwei nächsten Fahrzeuge, dazu Regen, Schritte, Klingel und Musik im Ohr. */
  private ort(st: State, mix: Mix, brake: boolean, rate: number) {
    const t = this.ctx!.currentTime, loud = this.on && mix !== 'still' ? 0.9 : 0; this.out.gain.setTargetAtTime(loud, t, loud ? 0.25 : 0.012); if (!loud) return;
    const sz = szenario(st), o = st.o!, pov = mix === 'pov', me = you(st), art = sz.fahrt(o).art, geht = art === 'gehen' || art === 'rennen' || art === 'schieben', B = sz.blick, ohr = !!sz.musik && !pov;
    const nah = sz.akteure.map((a, i) => { if (!istAuto(a.art) || !istDa(st, i) || (pov && B?.wer === i)) return { v: 0, pan: 0, f: 400 }; const p = wo(st, i), dx = p.x - me.x, dy = p.y - me.y, d = Math.hypot(dx, dy), g = a.art === 'lkw' || a.art === 'bus' ? 1.7 : a.art === 'bahn' ? 1.5 : 1; return { v: (g * (0.16 + o.av[i] * 0.13)) / (1 + (d / 7) ** 2), pan: (dx * Math.cos(me.h) - dy * Math.sin(me.h)) / Math.max(d, 3), f: (g > 1 ? 240 : 380) + o.av[i] * 55 }; }).sort((a, b) => b.v - a.v);
    const leise = ohr ? 0.22 : pov ? 0.25 : 1; this.set('city', (sz.ort === 'markt' || sz.ort === 'ampel' ? 0.55 : 0.28) * leise); this.set('regen', sz.regen ? (pov ? 0.1 : 0.2) : 0);
    this.set('her', (nah[0]?.v ?? 0) * leise, nah[0]?.pan ?? 0, nah[0]?.f); this.set('passer', (nah[1]?.v ?? 0) * leise, nah[1]?.pan ?? 0, nah[1]?.f);
    this.set('tyre', pov || geht ? 0 : st.rv * 0.05, 0, 900 + st.rv * 180); this.set('wind', pov ? 0 : st.rv ** 2 * 0.011); const surr = art === 'roller' || art === 'zuzweit'; this.set('motor', pov || !surr || st.rv < 0.1 ? 0 : 0.35 + st.rv * 0.09, 0, 240 + st.rv * 95);
    this.set('cabin', pov && B?.kabine ? 0.5 + (typeof B.wer === 'number' ? o.av[B.wer] : 0) * 0.05 : 0);
    if (!pov && brake && st.rv > 0.3 && !geht && t > this.nextTick) { this.click(4200, 0.5, 0.016); this.nextTick = t + 0.24 / (st.rv * rate + 0.6); }
    const tritt = Math.floor((o.s * (art === 'rennen' ? 2.7 : 4.3)) / Math.PI); if (geht && !pov && tritt !== this.lastStep) this.click(420, 0.5 * leise, 0.05); this.lastStep = tritt;
    // Martinshorn: zwei Töne im Wechsel, zwischen Häusern erst dumpf, dann laut
    const S1 = sz.sirene?.(o, st), wagen = S1?.wer !== undefined && istDa(st, S1.wer) ? wo(st, S1.wer) : null;
    if (S1 && S1.laut > 0.01 && t > this.horn) {
      const dx = wagen ? wagen.x - me.x : 0, dy = wagen ? wagen.y - me.y : 0, d = Math.hypot(dx, dy), drin = pov && B?.wer === S1.wer, v = S1.laut * (drin ? 0.09 : wagen ? 0.42 / (1 + (d / 16) ** 1.6) : 0.3), pan = wagen && !drin ? (dx * Math.cos(me.h) - dy * Math.sin(me.h)) / Math.max(d, 6) : S1.pan ?? 0;
      this.martin(v, pan);
    }
    // Klingel: hell und deutlich, mit Musik im Ohr nur dumpf dahinter
    if (sz.klingel?.(o, st) && t > this.glocke) { this.glocke = t + 0.38; for (const [f, k] of [[1480, 1], [2210, 0.5]]) this.ton(f, (ohr ? 0.035 : 0.14) * k, 0.5, 0.6); }
    if (ohr && t > this.takt) { this.takt = Math.max(t, this.takt) + 0.25; const n = Math.round(this.takt * 4) % 8; if (n % 4 === 0) this.ton(62, 0.34, 0.16); if (n % 2 === 1) this.click(6200, 0.35, 0.03); this.ton([110, 110, 131, 110, 147, 110, 131, 98][n], 0.09, 0.2); }
  }
  /** halten: Der Ton bleibt gleich laut und bricht am Ende ab, statt auszuklingen. */
  private ton(f: number, vol: number, len: number, pan = 0, halten = false) { const c = this.ctx!, s = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(), t = c.currentTime; s.frequency.value = f; s.type = f < 200 ? 'triangle' : 'sine'; p.pan.value = pan; g.gain.setValueAtTime(vol, t); if (halten) g.gain.setValueAtTime(vol, t + len * 0.86); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(g).connect(p).connect(this.out); s.start(t); s.stop(t + len + 0.02); }

  toggle() { this.on = !this.on; lege('knapp.ton', this.on ? 'an' : 'aus'); if (this.on) this.unlock(); }
  sleep() { void this.ctx?.suspend(); }

  update(st: State, mix: Mix, brake: boolean, clock: number, rate = 1) {
    if (!this.ctx) return;
    if (st.o) { this.ort(st, mix, brake, rate); return; } this.set('regen', 0);
    const t = this.ctx.currentTime, loud = this.on && mix !== 'still' ? 0.9 : 0;
    // Der Stopp schneidet hart ab, das Zurückkommen ist weich.
    this.out.gain.setTargetAtTime(loud, t, loud ? 0.25 : 0.012);
    if (!loud) return;
    const pov = mix === 'pov', foot = zuFuss(st.kind), me = you(st);
    const near = (x: number, y: number) => { const dx = x - me.x, dy = y - me.y, d = Math.hypot(dx, dy); return { v: 1 / (1 + (d / 6) ** 2), pan: (dx * Math.cos(me.h) - dy * Math.sin(me.h)) / Math.max(d, 3) }; };
    this.set('city', pov ? 0.12 : 0.5);
    this.set('tyre', pov ? 0 : st.rv * 0.05, 0, 900 + st.rv * 180);
    // Der Scooter surrt leise, mit dem Tempo wird es höher.
    const surr = istRoller(st.kind) && !st.ab; this.set('motor', pov || !surr || st.rv < 0.1 ? 0 : 0.35 + st.rv * 0.09, 0, 240 + st.rv * 95);
    this.set('wind', pov ? 0 : st.rv ** 2 * 0.011);
    const c = carAt(st), h = near(c.x, c.y), p = near(S.lane, foot ? earlyY(st.t) : Math.max(...S.passers.map((_, i) => passerY(st.t, i)).filter((y) => y < st.ry + 40), -400));
    // Entweder das Auto auf der Straße oder der Kombi, der aus dem Tor rollt, je nachdem, was lauter ist
    const g = near(torPose(st.tr).x, S.tor.y), motor = !foot && st.kind === 'einfahrt' && st.tAt >= 0 ? g.v * (0.5 + Math.abs(st.tv) * 0.4) : 0, laut = st.going ? h.v * (0.25 + st.cv * 0.13) : 0;
    this.set('her', pov ? 0 : Math.max(laut, motor), motor > laut ? g.pan : h.pan, motor > laut ? 420 + Math.abs(st.tv) * 110 : 380 + st.cv * 60);
    const e = near(S.lane, foot && st.going ? carY(st, 1) : st.ey);
    this.set('passer', pov ? 0 : Math.max(p.v, e.v) * 1.6, p.v > e.v ? p.pan : e.pan);
    this.set('cabin', pov ? (st.kind === 'tuer' ? 0.25 : istRoller(st.kind) ? 0.1 : st.kind === 'einfahrt' ? 0.55 + Math.abs(st.tv) * 0.15 : 0.6 + st.cv * 0.06) : 0);
    if (!pov && brake && st.rv > 0.3 && t > this.nextTick) { this.click(4200, 0.5, 0.016); this.nextTick = t + 0.24 / (st.rv * rate + 0.6); }
    const tread = Math.floor(((foot ? st.w : st.ry) * 4.3) / Math.PI);
    if ((foot || (st.ab && st.rv > 0.1)) && !pov && tread !== this.lastStep) this.click(420, 0.5, 0.05); this.lastStep = tread;
    if ((st.da > 0) !== (this.lastDoor > 0)) { this.click(st.da > 0 ? 900 : 260, st.da > 0 ? 1.1 : 1.6, st.da > 0 ? 0.05 : 0.12, -0.3); this.lastDoor = st.da; }
    if ((st.tAt >= 0 && st.kind === 'gehweg') !== this.lastTuer) { this.lastTuer = !this.lastTuer; if (this.lastTuer) this.click(520, 1.2, 0.09, pov ? 0 : 0.5); }
    const b = blinking(st) && Math.floor(clock * 3) % 2 === 0;
    if (pov && st.kind !== 'tuer' && b !== this.lastBlink && blinking(st)) this.click(b ? 1900 : 1500, 1.6, 0.03, -0.1);
    this.lastBlink = b;
  }
}
