// Things that happen: meteor showers, close pairs, eclipses, Moon phases.
import {
  astro as A, DAY, HOUR, PLANETS, altAzOf, angleDiff, apply, bodyAltAz,
  bodyVector, horizonMatrix, nightOf, noonSpan, observerOf, radec, separation, zoneOffset,
  type BodyId, type Night, type Place, type Vec,
} from "../astro/sky.ts";
import { starByName } from "../data/index.ts";
import { SHOWERS, type Shower } from "./content.ts";
import { capital, compass, the } from "./words.ts";

/** Solar longitude for J2000, the coordinate meteor showers keep time by. */
export function solarLongitude(t: Date): number {
  const years = (+t - Date.UTC(2000, 0, 1, 12)) / (365.25 * DAY);
  return A.SunPosition(t).elon - 0.01397 * years;
}
/** Days from t to the shower's nearest peak; negative once it is past. */
export const daysToPeak = (s: Shower, t: Date) =>
  angleDiff(s.peak, solarLongitude(t)) / 0.9856;

export function activeShower(t: Date): { shower: Shower; days: number } | null {
  const found = SHOWERS.map((shower) => ({ shower, days: daysToPeak(shower, t) }))
    .filter(({ shower, days }) => days <= shower.before && days >= -shower.after)
    .sort((a, b) => b.shower.zhr - a.shower.zhr);
  return found[0] ?? null;
}

/** Meteors an hour one person can expect. */
export function meteorRate(
  s: Shower, days: number, radiantAlt: number, limit: number,
): number {
  const fade = Math.exp(-Math.abs(days) / Math.max(0.6, (s.before + s.after) / 4));
  const dark = 2.3 ** (Math.min(6.5, limit) - 6.5);
  return s.zhr * fade * dark * Math.max(0, Math.sin((radiantAlt * Math.PI) / 180));
}

export interface Pair {
  a: BodyId;
  b: string;
  dirA: Vec;
  dirB: Vec;
  degrees: number;
}
const BRIGHT = ["Aldebaran", "Regulus", "Spica", "Antares", "Pollux"];
const WANDERERS: BodyId[] = ["Moon", "Venus", "Jupiter", "Mars", "Saturn", "Mercury"];

/** Close pairs of bright things, tightest first. */
export function pairs(p: Place, t: Date, max = 5): Pair[] {
  const at = WANDERERS.map((id) => ({ id: id as string, v: bodyVector(id, p, t).dir }));
  const fixed = [
    ...BRIGHT.map((id) => ({ id, v: starByName(id)!.v })),
    { id: "the Pleiades", v: radec(56.75, 24.12) },
  ];
  const out: Pair[] = [];
  at.forEach((a, i) => {
    for (const b of [...at.slice(i + 1), ...fixed]) {
      const degrees = separation(a.v, b.v);
      if (degrees <= max)
        out.push({ a: a.id as BodyId, b: b.id, dirA: a.v, dirB: b.v, degrees });
    }
  });
  return out.sort((x, y) => x.degrees - y.degrees);
}

export interface LunarEclipse {
  kind: string;
  peak: Date;
  /** Partial phase, or the whole penumbral one when it never gets darker. */
  begin: Date;
  end: Date;
  total: boolean;
}
const minutes = (t: Date, m: number) => new Date(+t + m * 60_000);

/** A lunar eclipse whose peak this night can see. */
export function lunarEclipse(n: Night, p: Place): LunarEclipse | null {
  const e = A.SearchLunarEclipse(n.start);
  const peak = e.peak.date;
  if (peak > n.end || bodyAltAz("Moon", p, peak).alt < 3) return null;
  const half = e.sd_partial || e.sd_penum;
  return {
    kind: e.kind, peak, total: e.kind === "total",
    begin: minutes(peak, -half), end: minutes(peak, half),
  };
}

export interface Upcoming {
  /** When it happens, or noon before the night it belongs to when no hour matters. */
  date: Date;
  title: string;
  note?: string;
  /** The hour itself is worth telling. */
  timed?: boolean;
  /** The best moment to see it, and where it is then. */
  at?: Date;
  target?: Vec | BodyId;
  fov?: number;
  radiant?: Vec;
}
export interface Span {
  /** Start here instead of after the night. */
  from?: Date;
  days?: number;
  max?: number;
  /** Take the first ones, rather than the most remarkable. */
  soonest?: boolean;
  /** How many nights to search for close pairs, the slow part. */
  nights?: number;
}

/** Noon on the calendar day of a moment, in the place's own time. */
export function noonOf(t: Date, timeZone: string): Date {
  const [before, after] = noonSpan(t, timeZone);
  const dayOf = (x: Date) => Math.floor((+x + zoneOffset(x, timeZone)) / DAY);
  return dayOf(before) === dayOf(t) ? before : after;
}
/** Calendar days from one moment to another. */
export const daysBetween = (a: Date, b: Date, timeZone: string) =>
  Math.round((+noonOf(b, timeZone) - +noonOf(a, timeZone)) / DAY);

/** The dark hour a direction stands highest, if it clears the haze at all. */
function highest(v: Vec, start: Date, p: Place): Date | null {
  let best: Date | null = null, top = 12;
  for (let h = 0; h <= 24; h++) {
    const t = new Date(+start + h * HOUR);
    const alt = altAzOf(v, p, t).alt;
    if (alt > top && bodyAltAz("Sun", p, t).alt < -8) (top = alt), (best = t);
  }
  return best;
}

/** The highlights after a night, or from a moment on, soonest first. */
export function upcoming(n: Night, p: Place, o: Span = {}): Upcoming[] {
  const { from = n.end, days = 35, max = 4, nights = 21 } = o;
  const until = +from + days * DAY;
  const out: (Upcoming & { weight: number })[] = [];
  const add = (weight: number, e: Upcoming) => {
    if (+e.date >= +from && +e.date < until) out.push({ ...e, weight });
  };
  const noon = (t: Date) => noonOf(t, p.timeZone);

  for (const s of SHOWERS) {
    if (s.zhr < 10) continue;
    let peak = from;
    // The Earth's speed varies, so home in on the peak rather than trust one guess.
    for (let i = 0; i < 4; i++) peak = new Date(+peak + daysToPeak(s, peak) * DAY);
    if (+peak < +from - DAY || +peak > until + DAY) continue;
    // The night nearest the peak, and only where the radiant rises.
    const [night] = noonSpan(peak, p.timeZone);
    const radiant = radec(s.ra, s.dec);
    const at = highest(radiant, night, p);
    if (at)
      add(3 + s.zhr / 50, {
        date: night, title: `${s.name} meteor shower`, note: +at - +night > 15 * HOUR ? "Best before dawn" : "Best overnight",
        at, target: radiant, radiant, fov: 85,
      });
  }

  const eclipsed: number[] = [];
  for (let e = A.SearchLunarEclipse(from); +e.peak.date < until; e = A.NextLunarEclipse(e.peak)) {
    const t = e.peak.date;
    if (e.kind === "penumbral" || bodyAltAz("Moon", p, t).alt <= 0) continue;
    eclipsed.push(+t);
    add(9, { date: t, title: `${capital(e.kind)} lunar eclipse`, timed: true, at: t, target: "Moon", fov: 16 });
  }
  try {
    for (let e = A.SearchLocalSolarEclipse(from, observerOf(p)); +e.peak.time.date < until; e = A.NextLocalSolarEclipse(e.peak.time, observerOf(p))) {
      const t = e.peak.time.date;
      if (e.peak.altitude > 0)
        add(10, {
          date: t, title: `${capital(e.kind)} solar eclipse`, note: "Eclipse glasses are a must",
          timed: true, at: t, target: "Sun", fov: 9,
        });
    }
  } catch {
    // None found for this place: nothing to announce.
  }

  for (const [phase, weight, title, note] of [
    [0, 2, "New Moon", "Dark nights for faint things"], [180, 1, "Full Moon", undefined],
  ] as [number, number, string, string?][])
    for (let t = new Date(+from - DAY); +t < until; t = new Date(+t + 20 * DAY)) {
      const found = A.SearchMoonPhase(phase, t, 35)?.date;
      if (!found) break;
      t = found;
      // A total or partial eclipse already says the Moon is full.
      if (phase && eclipsed.some((x) => Math.abs(x - +t) < DAY)) continue;
      add(weight, { date: noon(t), title, note });
    }

  const south = p.latitude < 0;
  const equal: [string, string] = ["Equinox", "Day and night are nearly equal"];
  const longest: [string, string] = ["Winter solstice", "The longest night of the year"];
  const shortest: [string, string] = ["Summer solstice", "The shortest night of the year"];
  if (Math.abs(p.latitude) > 15)
    for (const y of [0, 1]) {
      const year = A.Seasons(from.getUTCFullYear() + y);
      for (const [t, [title, note]] of [
        [year.mar_equinox, equal], [year.jun_solstice, south ? longest : shortest],
        [year.sep_equinox, equal], [year.dec_solstice, south ? shortest : longest],
      ] as [A.AstroTime, [string, string]][])
        add(1.5, { date: noon(t.date), title, note });
    }

  // Closest approach of each pair, sampled at dusk and before dawn. The Moon
  // comes round every month, so a pair can meet more than once.
  const met = new Map<string, { last: number; deg: number; e: Upcoming }[]>();
  // A night more on either side tells a closest approach from one cut short.
  const searched = Math.min(days, nights);
  for (let d = -1; d <= searched; d++) {
    const night = nightOf(new Date(+from + d * DAY + HOUR), p);
    for (const t of [night.nautical, night.nauticalEnd]) {
      if (!t) continue;
      const m = horizonMatrix(p, t);
      for (const pair of pairs(p, t, 4)) {
        if (Math.asin(apply(m, pair.dirA)[2]) < 0.12) continue;
        if (!PLANETS.includes(pair.a) && !PLANETS.includes(pair.b as BodyId)) continue;
        const key = `${pair.a}/${pair.b}`;
        const all = met.get(key) ?? met.set(key, []).get(key)!;
        const same = all.find((x) => +t - x.last < 5 * DAY);
        if (same) {
          same.last = +t;
          if (same.deg <= pair.degrees) continue;
        }
        const when = +t < +night.darkest ? "after sunset" : "before sunrise";
        const e: Upcoming = {
          date: t, at: t, target: pair.a, fov: 24,
          title: `${capital(the(pair.a))} close to ${the(pair.b as BodyId)}`,
          note: `In the ${compass(altAzOf(pair.dirA, p, t).az)} ${when}`,
        };
        if (same) (same.deg = pair.degrees), (same.e = e);
        else all.push({ last: +t, deg: pair.degrees, e });
      }
    }
  }
  for (const { deg, e } of [...met.values()].flat())
    if (+e.date < +from + searched * DAY) add(5 - deg / 2, e);

  return out
    .sort((a, b) => (o.soonest ? +a.date - +b.date : b.weight - a.weight))
    .slice(0, max)
    .sort((a, b) => +a.date - +b.date)
    .map(({ weight: _, ...e }) => e);
}
