import { describe, expect, it } from 'vitest';
import { arrive, epitaph, goOn, setOut } from '../../src/run/climb';
import { dateOf, dayOf, daysTo, seedFor, setOutOn, startOf } from '../../src/run/daily';
import { CLASS_IDS } from '../../src/run/kit';
import { waysOn, type Run } from '../../src/run/road';

/** Everywhere a run goes, always taking the same side, and what each sign said. */
function walk(run: Run): unknown[] {
  const been: unknown[] = [run.stop];
  for (;;) {
    const ways = waysOn(run);
    if (ways.length === 0) return been;
    been.push(...ways);
    goOn(run, arrive(run).sim, ways[0]!);
  }
}

describe('a day', () => {
  it('is the date where the player is, until their own midnight', () => {
    expect(dayOf(new Date(2026, 11, 27, 0, 0, 0))).toBe(20261227);
    expect(dayOf(new Date(2026, 11, 27, 23, 59, 59))).toBe(20261227);
    expect(dayOf(new Date(2026, 11, 28, 0, 0, 0))).toBe(20261228);
  });

  it('comes back from its number, over months, years and the clocks changing', () => {
    expect(daysTo(20270102, 4)).toEqual([20261230, 20261231, 20270101, 20270102]);
    expect(daysTo(20280301, 3)).toEqual([20280228, 20280229, 20280301]);
    for (const day of daysTo(20271231, 400)) expect(dayOf(dateOf(day))).toBe(day);
    expect(new Set(daysTo(20271231, 400)).size).toBe(400);
  });
});

describe("a day's road", () => {
  it('is the same all day, for whoever goes and however much they have won', () => {
    const roads = CLASS_IDS.flatMap((id) => [0, 6].map((won) => walk(setOutOn(20261228, id, won))));
    for (const road of roads) expect(road).toEqual(roads[0]);
    expect(roads[0]![0]).toEqual(startOf(20261228));
  });

  it('is another one tomorrow', () => {
    const days = daysTo(20271231, 365);
    expect(new Set(days.map(seedFor)).size).toBe(365);
    const roads = days.map((day) => JSON.stringify(walk(setOutOn(day, 'wizard', 0))));
    expect(new Set(roads).size).toBe(365);
    // And nowhere is where it always starts.
    const starts = days.map((day) => startOf(day).place);
    for (const place of new Set(starts))
      expect(starts.filter((one) => one === place).length).toBeLessThan(80);
    expect(new Set(starts).size).toBe(9);
  });

  it('is the first night, with nothing off the peg, and says so on the wall', () => {
    const run = setOutOn(20261228, 'ranger', 6);
    const own = setOut('ranger', 1, 0, null);
    expect(run.night).toBe(0);
    expect(run.hero).toEqual(own.hero);
    expect(run).not.toHaveProperty('twist');
    expect(epitaph(run, arrive(run).sim, 0).daily).toBe(true);
    expect(epitaph(own, arrive(own).sim, 0)).not.toHaveProperty('daily');
  });
});
