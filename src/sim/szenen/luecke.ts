import { footHit, footStep, inGap, wEnd, wOut } from '../fuss';
import type { Szene } from './typ';

/** Zu Fuß zwischen den Lieferwagen. In der ruhigen Fassung kommt kein Auto (siehe footStep). */
export const luecke: Szene = {
  foot: true, schritt: footStep, hit: footHit,
  gefahr: (st) => st.going && (inGap(st.w + 0.2) || st.w <= wOut),
  over: (st) => st.w >= wEnd - 0.01, erkannt: (st) => inGap(st.w),
};
export const frei: Szene = luecke;
