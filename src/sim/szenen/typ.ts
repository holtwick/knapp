import type { State } from '../strecke';

/** Was eine Szene von den anderen unterscheidet. Der Rest steht in strecke.ts und world.ts. */
export interface Szene {
  foot: boolean;
  /** Zu Fuß: der ganze Schritt. */
  schritt?(a: State, brake: boolean, dt: number): State;
  /** Mit dem Rad: was zusätzlich zur normalen Fahrt passiert. */
  dazu?(b: State, brake: boolean, dt: number): void;
  /** Biegt das Auto hinter dir ab? kracht() rechnet voraus. Ohne Angabe fährt es geradeaus weiter. */
  biegtAb?(b: State, brake: boolean, kracht: () => boolean): boolean;
  /** Hält sie vor dem Radweg an und lässt euch durch? */
  wartet?(b: State, a: State): boolean;
  /** Kann es gerade überhaupt krachen, außer mit dem abbiegenden Auto? */
  gefahr?(st: State): boolean;
  hit?(st: State): boolean;
  over(st: State): boolean;
  /** Ist die Gefahr zu erkennen? Erst dann zählt Bremsen als Reaktion. */
  erkannt(st: State): boolean;
  /** Zeitpunkt, zu dem es nach dem Zurückdrehen wieder passiert. */
  wieder?(st: State): number;
}
