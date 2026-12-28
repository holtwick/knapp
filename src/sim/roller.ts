// Mit dem Scooter: der Weg um den Lieferwagen und der Mann aus der Haustür. Der Zeitschritt steht in szenen/gehweg.ts.
import { DIM, SCENE as S, type Kind } from './scene';
import { type Rect, lerp, smooth } from './geom';

const R = S.roller, T = R.tuer, M = R.mann;
export const istRoller = (k: Kind) => k === 'gehweg' || k === 'roller';
/** Wo der Weg an dieser Stelle verläuft: auf dem Radweg, neben dem Lieferwagen auf dem Gehweg. */
export const rollerX = (y: number) => lerp(S.bikeX, R.x, smooth((y - R.raus[0]) / (R.raus[1] - R.raus[0])) - smooth((y - R.rein[0]) / (R.rein[1] - R.rein[0])));
export const rollerPose = (y: number) => ({ x: rollerX(y), y, h: Math.atan2(rollerX(y + 0.3) - rollerX(y - 0.3), 0.6) });
export const ROLLER = { len: 1.2, wid: 0.56 };
export const rollerRect = (y: number): Rect => ({ ...rollerPose(y), ...ROLLER });
export const vanRect: Rect = { x: R.van.x, y: R.van.y, h: R.van.h, len: DIM.van.len, wid: DIM.van.wid };
/** Der Mann: Weg seit dem Losgehen, von drinnen quer über den Gehweg zu seinem Auto. */
export const mannX = (mw: number) => M.von - mw;
export const mannRect = (mw: number): Rect => ({ x: mannX(mw), y: T.y, h: 0, len: 0.45, wid: 0.45 });
/** Wie weit die Haustür offen ist, 0…1. */
export const tuerOffen = (t: number, los: number) => (los < 0 ? 0 : smooth((t - los) / M.schwung));
export const mannDraussen = (mw: number) => mannX(mw) < T.wand + 0.3;
/** Zeit für die Strecke d, wenn du einfach weiterrollst. */
export function rollerZeit(d: number, v: number) {
  const up = (R.vmax ** 2 - v ** 2) / (2 * R.acc);
  return d <= up ? (-v + Math.sqrt(v * v + 2 * R.acc * d)) / R.acc : (R.vmax - v) / R.acc + (d - up) / R.vmax;
}
