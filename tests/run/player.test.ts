import { describe, expect, it } from 'vitest';
import { CLASS_IDS } from '../../src/run/kit';
import { HANDS, playRun } from './player';

/**
 * Whole runs, played start to finish by a hand that dodges as a person might.
 * The numbers in the game are set by hundreds of these (`player.ts`); this holds
 * what must never stop being true of them.
 */
describe('a whole run', () => {
  const seeds = [1, 2, 3, 4, 5, 6];
  const play = (hand: keyof typeof HANDS) =>
    CLASS_IDS.flatMap((classId) => seeds.map((seed) => playRun(classId, HANDS[hand], seed)));

  it('can always be finished, one way or the other', () => {
    const sharp = play('sharp');
    const first = play('first');
    expect([...sharp, ...first].map(({ stuck }) => stuck).filter(Boolean)).toEqual([]);
    const won = sharp.filter((run) => run.won);
    // Quick hands mostly get there and slow ones mostly don't.
    expect(won.length).toBeGreaterThan(sharp.length * 0.4);
    expect(first.filter((run) => run.won).length).toBeLessThan(first.length * 0.4);
    // One sitting: a machine that never looks about takes half what a person does.
    for (const run of won) {
      expect(run.ms).toBeGreaterThan(3.5 * 60_000);
      expect(run.ms).toBeLessThan(9 * 60_000);
    }
  }, 60_000);

  it('can be won by a wizard who stands their ground and only steps off the red', () => {
    const hand = { ...HANDS.decent, stands: true };
    const runs = seeds.concat(7, 8, 9, 10, 11, 12).map((seed) => playRun('wizard', hand, seed));
    expect(runs.filter((run) => run.won).length).toBeGreaterThan(3);
  }, 60_000);

  it('can be won on the last night by quick hands, though not often', () => {
    const last = CLASS_IDS.flatMap((classId) =>
      seeds.concat(7, 8, 9, 10).map((seed) => playRun(classId, HANDS.sharp, seed, 5)),
    );
    expect(last.map(({ stuck }) => stuck).filter(Boolean)).toEqual([]);
    const won = last.filter((run) => run.won).length;
    expect(won).toBeGreaterThan(2);
    expect(won).toBeLessThan(last.length * 0.7);
  }, 60_000);
});
