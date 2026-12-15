import type { Entry } from "./log";

/** Same matching as "Last time": ignore capital letters and extra spaces. */
export const normalizeName = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

/**
 * The calendar day of a moment as "YYYY-MM-DD". With no time zone it uses the device's local zone;
 * the chat route passes the lifter's zone so server dates match what they see.
 */
export function dayKey(iso: string | Date, timeZone?: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(typeof iso === "string" ? new Date(iso) : iso);
}

/** Adds whole days to a "YYYY-MM-DD" key, using UTC arithmetic so daylight saving never shifts it. */
export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Monday of the week containing `key` (weeks run Monday to Sunday). */
export function mondayOf(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
  return addDays(key, -((weekday + 6) % 7));
}

export type WeeklyStats = { start: string; end: string; workouts: number; sets: number; reps: number; volumeLb: number };

/**
 * S9: this week's totals, Monday to Sunday in the lifter's time zone. A workout is a day with at least
 * one set. Volume is weight × reps summed over sets; bodyweight sets (0 lb) add no volume.
 */
export function weeklyStats(entries: Entry[], now: Date = new Date(), timeZone?: string): WeeklyStats {
  const start = mondayOf(dayKey(now, timeZone));
  const end = addDays(start, 6);
  const days = new Set<string>();
  let sets = 0, reps = 0, volume = 0;
  for (const e of entries) {
    const day = dayKey(e.createdAt, timeZone);
    if (day < start || day > end) continue;
    days.add(day);
    sets += 1;
    reps += e.reps;
    volume += e.weightLb * e.reps;
  }
  return { start, end, workouts: days.size, sets, reps, volumeLb: Math.round(volume * 100) / 100 };
}

/** Distinct exercise names, most recently logged first, shown with the spelling of their newest set. */
export function exerciseNames(entries: Entry[]): string[] {
  const newest = new Map<string, Entry>();
  for (const e of entries) {
    const k = normalizeName(e.exercise);
    const seen = newest.get(k);
    if (!seen || Date.parse(e.createdAt) > Date.parse(seen.createdAt)) newest.set(k, e);
  }
  return [...newest.values()].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).map(e => e.exercise);
}

export type ProgressPoint = { day: string; weightLb: number; reps: number };

/**
 * S8: one point per day for an exercise: the heaviest set that day (most reps breaks a tie),
 * oldest day first.
 */
export function progressPoints(entries: Entry[], exercise: string, timeZone?: string): ProgressPoint[] {
  const name = normalizeName(exercise);
  const best = new Map<string, ProgressPoint>();
  for (const e of entries) {
    if (normalizeName(e.exercise) !== name) continue;
    const day = dayKey(e.createdAt, timeZone);
    const seen = best.get(day);
    if (!seen || e.weightLb > seen.weightLb || (e.weightLb === seen.weightLb && e.reps > seen.reps)) {
      best.set(day, { day, weightLb: e.weightLb, reps: e.reps });
    }
  }
  return [...best.values()].sort((a, b) => a.day.localeCompare(b.day));
}
