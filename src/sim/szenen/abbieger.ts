import { type State, blinking, sEnter, zone } from '../strecke';
import type { Szene } from './typ';

const erkannt = (st: State) => st.going && (st.free || blinking(st));
/** Sie biegt nur ab, wenn es dich auch trifft. Sonst fährt sie weiter und das nächste Auto kommt. */
export const abbieger: Szene = {
  foot: false, erkannt,
  biegtAb: (b, brake, kracht) => b.free || (!brake && b.rv > 1.5 && kracht()),
  over: (st) => (st.cOut >= 0 && st.rIn < 0 && st.t - st.cOut > 0.35) || (st.rOut >= 0 && st.t - st.rOut > 0.25),
};
/** In der ruhigen Fahrt macht sie es richtig und wartet vor dem Radweg auf euch beide. */
export const ruhig: Szene = {
  foot: false, erkannt, biegtAb: () => true,
  wartet: (b, a) => a.cs > sEnter - 3.4 && a.cs < sEnter && b.ry - 0.9 < zone.to,
  over: (st) => st.rOut >= 0 && st.t - st.rOut > 0.8,
};
