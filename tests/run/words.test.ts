import { describe, expect, it } from 'vitest';
import { REGIONS, type RegionId } from '../../src/run/road';
import {
  KNEW,
  NEXT,
  SECRETS,
  TAUNTS,
  TODAY,
  WAKING,
  WICK,
  talk,
  type Standing,
} from '../../src/run/words';

const now: Standing = { runs: 3, wins: 1, best: 8, last: 'fell', heirloom: 'Ash Bow' };

describe('what anybody says', () => {
  const lines = [
    WAKING,
    ...NEXT,
    ...TODAY,
    ...KNEW,
    ...Object.values(WICK).flat(),
    ...Object.values(SECRETS).map(({ line }) => line),
    ...Object.values(TAUNTS).flat(),
    ...(['innkeeper', 'ferryman', 'outfitter', 'fettler', 'keeper', 'crow'] as const).flatMap(
      (who) => Array.from({ length: 8 }, (_, asked) => talk(who, now, asked)),
    ),
  ];

  it('is short enough to read on the move', () => {
    for (const line of lines) expect(line.length, line).toBeLessThanOrEqual(125);
  });

  it('is written in plain marks', () => {
    for (const line of lines) expect(line, line).not.toMatch(/[—–…“”‘’]/);
  });

  it('has something for the light to say everywhere there is', () => {
    for (const id of Object.keys(REGIONS) as RegionId[])
      expect(WICK[id].length, id).toBeGreaterThan(1);
  });
});
