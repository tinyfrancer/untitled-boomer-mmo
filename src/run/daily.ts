import type { ClassId } from '../types/ids';
import { setOut } from './climb';
import { firstStop, seeded, type Run, type Stop } from './road';

/**
 * One road a day: the same places, crowds and signposts for anybody who goes out
 * on it, and one go at it. A day is a date where the player is, written as a
 * number (20261227), so it turns over at their own midnight.
 */
export const dayOf = (at: Date): number =>
  at.getFullYear() * 10_000 + (at.getMonth() + 1) * 100 + at.getDate();

/** That date again, at noon, so nothing an hour out makes it the day before. */
export const dateOf = (day: number): Date =>
  new Date(Math.floor(day / 10_000), (Math.floor(day / 100) % 100) - 1, day % 100, 12);

/** The `count` days up to this one, oldest first. */
export const daysTo = (day: number, count: number): number[] =>
  Array.from({ length: count }, (_, i) => {
    const at = dateOf(day);
    at.setDate(at.getDate() - (count - 1 - i));
    return dayOf(at);
  });

export const seedFor = (day: number): number => Math.floor(seeded(day)() * 2 ** 32) >>> 0;

/** Where today's starts, which is all anybody is told of it. */
export const startOf = (day: number): Stop => firstStop(seedFor(day));

/**
 * Out on it: always as the first night is, with nothing off the peg, so that it
 * is the same road however far somebody has got.
 */
export const setOutOn = (day: number, classId: ClassId, won: number): Run => ({
  ...setOut(classId, seedFor(day), 0, null, won),
  day,
});
