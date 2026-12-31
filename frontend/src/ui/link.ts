// Lets a dashboard card open the planetarium on something in particular.
import type { Place } from "../astro/sky.ts";
import type { Upcoming } from "../tour/events.ts";

export interface Wish {
  event?: Upcoming;
  /** Where the event is seen from, when that is not home. */
  place?: Place;
  /** Start tonight's tour straight away. */
  tour?: boolean;
}
let wish: Wish | undefined;

export function openPlanetarium(w?: Wish) {
  wish = w;
  history.pushState(null, "", "/roofless");
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
}
/** What the last card asked for, once. */
export function takeWish(): Wish | undefined {
  const w = wish;
  wish = undefined;
  return w;
}
