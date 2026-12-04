// Daily-unlock ("drip") logic for the Daily Library. Pure and dependency-free.
// MIRRORED in firebase/firestore.rules (dripAvailable): keep both in step. All days are Africa/Lagos
// (UTC+1, no daylight saving) day numbers: whole days since 1970-01-01 in Lagos time.

const DAY_MS = 86_400_000;
const LAGOS_OFFSET_MS = 3_600_000;

/** Whole Lagos days since 1970-01-01 for an instant. */
export function lagosDay(ms: number): number {
  return Math.floor((ms + LAGOS_OFFSET_MS) / DAY_MS);
}

/** 0 = Monday ... 6 = Sunday. (1970-01-01 was a Thursday.) */
export function weekdayIndex(day: number): number {
  return (((day + 3) % 7) + 7) % 7;
}

export function isSchoolDay(day: number): boolean {
  return weekdayIndex(day) < 5;
}

/** Number of Monday-Friday days with day number strictly below `day`, offset by a constant (cancels in differences). */
function weekdaysBefore(day: number): number {
  const n = day + 3;
  const rem = ((n % 7) + 7) % 7;
  return Math.floor(n / 7) * 5 + (rem < 5 ? rem : 5);
}

/** Lagos day number for a 'YYYY-MM-DD' date (the date as written, in Lagos). */
export function dayFromISO(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.floor(Date.UTC(y!, (m ?? 1) - 1, d ?? 1) / DAY_MS);
}

export function isoFromDay(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** How many lessons the calendar has opened so far for a learner who started on `startDay` (lesson 1 opens on the start day). */
export function lessonsAvailable(startDay: number, today: number, schoolDaysOnly: boolean): number {
  if (today < startDay) return 0;
  if (!schoolDaysOnly) return today - startDay + 1;
  return weekdaysBefore(today + 1) - weekdaysBefore(startDay);
}

/** The first Lagos day on which lesson number `seq` (1-based) opens. */
export function openingDay(startDay: number, seq: number, schoolDaysOnly: boolean): number {
  if (seq < 1) return startDay;
  if (!schoolDaysOnly) return startDay + seq - 1;
  let day = startDay;
  while (lessonsAvailable(startDay, day, true) < seq) day += 1;
  return day;
}

export type DripState = 'done' | 'open' | 'waiting' | 'locked';

/**
 * done    = completed
 * open    = the calendar has opened it AND the previous lesson is finished
 * waiting = finished the previous one but the calendar has not opened this yet ("come back tomorrow")
 * locked  = the previous lesson is not finished yet
 */
export function lessonState(args: { seq: number; available: number; doneSeqs: Set<number> }): DripState {
  const { seq, available, doneSeqs } = args;
  if (doneSeqs.has(seq)) return 'done';
  const prevDone = seq <= 1 || doneSeqs.has(seq - 1);
  if (!prevDone) return 'locked';
  return seq <= available ? 'open' : 'waiting';
}

/** The lesson number a learner should do next (first not-done), or null when finished. */
export function nextSeq(total: number, doneSeqs: Set<number>): number | null {
  for (let s = 1; s <= total; s++) if (!doneSeqs.has(s)) return s;
  return null;
}

/** Consecutive school days (ending today, or the last school day if today has no lesson yet) with a completed lesson. */
export function streakDays(completedDays: number[], today: number, schoolDaysOnly: boolean): number {
  const set = new Set(completedDays);
  let d = today;
  if (!set.has(d)) d -= 1; // today is not finished yet: do not break the streak until the day is over
  let n = 0;
  for (let guard = 0; guard < 400; guard++) {
    if (schoolDaysOnly && !isSchoolDay(d)) { d -= 1; continue; }
    if (!set.has(d)) break;
    n += 1; d -= 1;
  }
  return n;
}
