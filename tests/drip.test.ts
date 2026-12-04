import { describe, expect, it } from 'vitest';
import { dayFromISO, isoFromDay, lagosDay, lessonState, lessonsAvailable, nextSeq, openingDay, streakDays, weekdayIndex } from '@/lib/drip';

const mon = dayFromISO('2026-12-07');

describe('drip calendar', () => {
  it('knows weekdays', () => {
    expect(weekdayIndex(mon)).toBe(0);
    expect(weekdayIndex(dayFromISO('2026-12-04'))).toBe(4); // Friday
    expect(weekdayIndex(dayFromISO('2026-12-06'))).toBe(6); // Sunday
  });
  it('uses the Lagos day, not UTC', () => {
    // 23:30 UTC on Sunday 6 Dec is 00:30 Monday 7 Dec in Lagos
    expect(lagosDay(Date.UTC(2026, 11, 6, 23, 30))).toBe(mon);
    expect(lagosDay(Date.UTC(2026, 11, 6, 22, 30))).toBe(mon - 1);
  });
  it('opens one lesson per school day', () => {
    expect(lessonsAvailable(mon, mon - 1, true)).toBe(0);
    expect(lessonsAvailable(mon, mon, true)).toBe(1);
    expect(lessonsAvailable(mon, mon + 4, true)).toBe(5);
    expect(lessonsAvailable(mon, mon + 5, true)).toBe(5); // Saturday: nothing new
    expect(lessonsAvailable(mon, mon + 6, true)).toBe(5);
    expect(lessonsAvailable(mon, mon + 7, true)).toBe(6); // next Monday
    expect(lessonsAvailable(mon, mon + 14, true)).toBe(11);
  });
  it('can include weekends', () => {
    expect(lessonsAvailable(mon, mon + 6, false)).toBe(7);
  });
  it('starting mid-week counts from that day', () => {
    const wed = mon + 2;
    expect(lessonsAvailable(wed, wed, true)).toBe(1);
    expect(lessonsAvailable(wed, wed + 2, true)).toBe(3); // Fri
    expect(lessonsAvailable(wed, wed + 5, true)).toBe(4); // Mon
  });
  it('a weekend start opens on the next Monday', () => {
    const sat = mon - 2;
    expect(lessonsAvailable(sat, sat, true)).toBe(0);
    expect(lessonsAvailable(sat, mon, true)).toBe(1);
  });
  it('computes opening days', () => {
    expect(openingDay(mon, 1, true)).toBe(mon);
    expect(openingDay(mon, 5, true)).toBe(mon + 4);
    expect(openingDay(mon, 6, true)).toBe(mon + 7);
    expect(isoFromDay(openingDay(mon, 6, true))).toBe('2026-12-14');
  });
});

describe('lesson state', () => {
  it('opens only today\'s lesson once yesterday\'s is done', () => {
    expect(lessonState({ seq: 1, available: 1, doneSeqs: new Set() })).toBe('open');
    expect(lessonState({ seq: 2, available: 1, doneSeqs: new Set([1]) })).toBe('waiting');
    expect(lessonState({ seq: 2, available: 2, doneSeqs: new Set([1]) })).toBe('open');
    expect(lessonState({ seq: 3, available: 3, doneSeqs: new Set([1]) })).toBe('locked');
    expect(lessonState({ seq: 1, available: 3, doneSeqs: new Set([1]) })).toBe('done');
  });
  it('finds the next lesson', () => {
    expect(nextSeq(3, new Set([1, 2]))).toBe(3);
    expect(nextSeq(2, new Set([1, 2]))).toBeNull();
  });
});

describe('streak', () => {
  it('counts consecutive school days and skips weekends', () => {
    expect(streakDays([mon, mon + 1, mon + 2], mon + 2, true)).toBe(3);
    expect(streakDays([mon - 3, mon], mon, true)).toBe(2); // Fri + Mon
    expect(streakDays([mon], mon + 1, true)).toBe(1); // today not done yet keeps it
    expect(streakDays([mon], mon + 2, true)).toBe(0); // missed a day
  });
});
