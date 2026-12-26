import type { Plaque } from '../run/climb';
import type { Find } from '../run/gear';
import type { RegionId, Run } from '../run/road';
import type { SecretId } from '../run/words';
import type { ClassId } from '../types/ids';

/**
 * What outlives a hero: the wall, what was left on the pegs, what the light has
 * already said, and a run put down half way. It has a name of its own in the
 * browser. The old game's saves are under another, and nothing here reads,
 * changes or removes them.
 */
export const KEY = 'boomer-run:v1';

/** How much of the wall there is room for. */
const WALL = 60;

export interface Kept {
  v: 1;
  muted: boolean;
  runs: number;
  wins: number;
  best: number;
  last: 'none' | 'won' | 'fell';
  /** The hardest night open, and the one picked. */
  open: number;
  night: number;
  wall: Plaque[];
  left: Partial<Record<ClassId, Find>>;
  run: Run | null;
  visits: Partial<Record<RegionId, number>>;
  secrets: SecretId[];
  learned: string[];
  asked: Record<string, number>;
}

export const fresh = (): Kept => ({
  v: 1,
  muted: false,
  runs: 0,
  wins: 0,
  best: 0,
  last: 'none',
  open: 0,
  night: 0,
  wall: [],
  left: {},
  run: null,
  visits: {},
  secrets: [],
  learned: [],
  asked: {},
});

export function load(): Kept {
  try {
    const found: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (found && typeof found === 'object' && (found as Kept).v === 1)
      return { ...fresh(), ...(found as Kept) };
  } catch {
    // A browser that keeps nothing still plays.
  }
  return fresh();
}

export function save(kept: Kept): void {
  try {
    if (kept.wall.length > WALL) kept.wall = kept.wall.slice(-WALL);
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // As above.
  }
}
