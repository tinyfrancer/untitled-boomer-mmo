import type { Plaque } from '../run/climb';
import { NIGHTS } from '../run/climb';
import { ARMS, everyFind, wearing, type Find, type ThingId } from '../run/gear';
import { CLASS_IDS } from '../run/kit';
import type { RegionId, Run } from '../run/road';
import type { TwistId } from '../run/twists';
import type { SecretId } from '../run/words';
import type { ClassId } from '../types/ids';

/**
 * What outlives a hero: the wall, the book, the nights each class has won, what
 * was left on the pegs, what the light has already said, and a run put down half
 * way. It has a name of its own in the
 * browser. The old game's saves are under another, and nothing here reads,
 * changes or removes them.
 */
export const KEY = 'boomer-run:v1';

/** How much of the wall there is room for. */
const WALL = 60;

export interface Entry {
  used: number;
  won: number;
}

export interface Kept {
  v: 1;
  muted: boolean;
  runs: number;
  wins: number;
  best: number;
  last: 'none' | 'won' | 'fell';
  /** How many nights each class has won, in order, and which one it goes out on next. */
  nights: Record<ClassId, number>;
  pick: Record<ClassId, number>;
  /** The one thing harder each goes out with next, if any, and which each has come back from. */
  twist: Record<ClassId, TwistId | null>;
  twists: Record<ClassId, TwistId[]>;
  /** Everything ever worn: in how many runs, and in how many that were won. */
  book: Partial<Record<ThingId, Entry>>;
  /** Written in the book since it was last looked at. */
  unread: ThingId[];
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
  nights: { warrior: 0, wizard: 0, ranger: 0 },
  pick: { warrior: 0, wizard: 0, ranger: 0 },
  twist: { warrior: null, wizard: null, ranger: null },
  twists: { warrior: [], wizard: [], ranger: [] },
  book: {},
  unread: [],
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
    if (found && typeof found === 'object' && (found as Kept).v === 1) {
      const kept = { ...fresh(), ...(found as Kept) };
      if (!('nights' in found)) catchUp(kept);
      return kept;
    }
  } catch {
    // A browser that keeps nothing still plays.
  }
  return fresh();
}

/**
 * A save from before there was a book, when one count of nights did for all
 * three: what it can be shown to have done is read off the wall and the pegs.
 */
function catchUp(kept: Kept): void {
  for (const was of ['open', 'night']) delete (kept as unknown as Record<string, unknown>)[was];
  for (const line of kept.wall) {
    const thing = everyFind(line.classId).find(
      (one) => one.kind === 'arms' && ARMS[one.id].name === line.arms,
    );
    if (thing) wrote(kept, thing.id, line.won);
    if (line.won) win(kept, line.classId, line.night);
  }
  for (const id of CLASS_IDS) {
    const left = kept.left[id];
    if (left && left.kind !== 'mend' && !kept.book[left.id]) wrote(kept, left.id, false);
  }
  if (kept.run) {
    kept.run.open = [];
    kept.run.worn = [];
    for (const { id } of wearing(kept.run.hero)) wear(kept, kept.run, id);
  }
  kept.unread = [];
}

function wrote(kept: Kept, id: ThingId, won: boolean): void {
  const entry = (kept.book[id] ??= { used: 0, won: 0 });
  if (entry.used === 0) kept.unread.push(id);
  entry.used += 1;
  if (won) entry.won += 1;
}

/** Writes down that a run had this on, once a run however often it goes on and off. */
export function wear(kept: Kept, run: Run, id: ThingId): void {
  if (run.worn.includes(id)) return;
  run.worn.push(id);
  wrote(kept, id, false);
}

/** A night won: the next one opens, for whoever won it. Says whether that was news. */
export function win(kept: Kept, classId: ClassId, night: number): boolean {
  const before = kept.nights[classId];
  kept.nights[classId] = Math.min(NIGHTS.length, Math.max(before, night + 1));
  if (kept.nights[classId] === before) return false;
  kept.pick[classId] = Math.min(NIGHTS.length - 1, kept.nights[classId]);
  return true;
}

export function save(kept: Kept): void {
  try {
    if (kept.wall.length > WALL) kept.wall = kept.wall.slice(-WALL);
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // As above.
  }
}
