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

/** How one day's road went. */
export interface Walked {
  day: number;
  classId: ClassId;
  step: number;
  won: boolean;
}

/** How many of those are kept. Only the last week is ever shown. */
const DAYS = 60;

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
  /** The days' roads: how many were walked and won, and the last of them. */
  daily: { walked: number; won: number; days: Walked[] };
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
  daily: { walked: 0, won: 0, days: [] },
  visits: {},
  secrets: [],
  learned: [],
  asked: {},
});

export function load(): Kept {
  try {
    return settle(JSON.parse(localStorage.getItem(KEY) ?? 'null')) ?? fresh();
  } catch {
    // A browser that keeps nothing still plays.
  }
  return fresh();
}

/** Whatever was read, brought up to now, or null if it was never one of these. */
function settle(found: unknown): Kept | null {
  if (!found || typeof found !== 'object' || (found as Kept).v !== 1) return null;
  const kept = { ...fresh(), ...(found as Kept) };
  if (!('nights' in found)) catchUp(kept);
  return kept;
}

/**
 * A game on the Home Screen keeps its own things and can't see the browser's, so
 * there has to be a way to take what is kept from one to the other: as a line of
 * text, to copy there and paste here.
 */
const CARRIED = 'candle-coast-nightfall';
/** What was here before something was brought over it. */
const BEFORE = `${KEY}:before`;

export function carry(kept: Kept): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ game: CARRIED, kept }));
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text);
}

/** Reads one back. Null is anything that isn't one, or isn't all of one. */
export function read(text: string): Kept | null {
  try {
    const bytes = Uint8Array.from(atob(text.replace(/\s+/g, '')), (c) => c.charCodeAt(0));
    const found = JSON.parse(new TextDecoder().decode(bytes)) as { game?: unknown; kept?: object };
    if (found.game !== CARRIED || !found.kept || !alike(found.kept)) return null;
    return settle(found.kept);
  } catch {
    return null;
  }
}

/** Whether each thing in it is the sort of thing it ought to be. */
function alike(found: object): boolean {
  const sort = (value: unknown): string => (Array.isArray(value) ? 'list' : typeof value);
  return Object.entries(fresh()).every(
    ([name, value]) =>
      !(name in found) || sort((found as Record<string, unknown>)[name]) === sort(value),
  );
}

/**
 * Puts something brought over in the place of what is here, which is put by. An
 * empty one isn't: it would push out something put by that is worth having back.
 */
export function bring(brought: Kept): void {
  const here = load();
  const old = before();
  if (here.runs > 0 || !old) localStorage.setItem(BEFORE, JSON.stringify(here));
  else if (JSON.stringify(old) === JSON.stringify(brought)) localStorage.removeItem(BEFORE);
  localStorage.setItem(KEY, JSON.stringify(brought));
}

/** What was here before that, if anything was. */
export function before(): Kept | null {
  try {
    return settle(JSON.parse(localStorage.getItem(BEFORE) ?? 'null'));
  } catch {
    return null;
  }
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

/** Today's go at it, if it has been had. */
export const walked = (kept: Kept, day: number): Walked | null =>
  kept.daily.days.find((one) => one.day === day) ?? null;

/** Out of the door on a day's road, which is the go at it, however it ends. */
export function setOff(kept: Kept, run: Run): void {
  if (!run.day) return;
  const { days } = kept.daily;
  days.push({ day: run.day, classId: run.hero.classId, step: run.stop.step, won: false });
  kept.daily.walked += 1;
  kept.daily.days = days.slice(-DAYS);
}

/** How far it has got, written down as it goes so nothing is lost by closing the page. */
export function reached(kept: Kept, run: Run, won: boolean): void {
  const line = run.day ? walked(kept, run.day) : null;
  if (!line) return;
  line.step = run.stop.step;
  if (won && !line.won) kept.daily.won += 1;
  line.won ||= won;
}

export function save(kept: Kept): void {
  try {
    if (kept.wall.length > WALL) kept.wall = kept.wall.slice(-WALL);
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // As above.
  }
}
