import type { ClassId } from '../types/ids';
import type { FixedFoe, Layout } from './layouts';
import { PLACES, layOut } from './layouts';
import type { FoeKind } from './foes';
import { HEALS, newHero, pickFinds, stats, ARMS, SUITS, type Find } from './gear';
import type { LessonId } from './kit';
import {
  BARROW_STEP,
  CELLAR_STEP,
  REGIONS,
  REST_STEP,
  STEPS,
  comers,
  depthOf,
  dieFor,
  firstStop,
  waysOn,
  type Run,
  type Stop,
} from './road';
import { Sim } from './sim';

/**
 * One life from the inn to the king: starting it, standing in the next place,
 * and what is left of it after. A `Run` is plain data, so it can be put away as
 * it stands on the way into a place and taken out again there.
 */

/** What each night adds to the one before it. The first is the game as it comes. */
export const NIGHTS = [
  'The first night',
  'One more of them everywhere',
  'The red fills quicker',
  'You carry one heal fewer',
  'Nobody gets their breath back',
  'A skull on every signpost',
] as const;
export const LAST_NIGHT = NIGHTS.length - 1;

export function setOut(classId: ClassId, seed: number, night: number, left: Find | null): Run {
  const stop = firstStop(seed);
  const hero = newHero(classId, left);
  if (night >= 3) hero.heals = Math.min(hero.heals, HEALS - 1);
  return {
    v: 1,
    seed,
    night,
    hero,
    stop,
    been: [stop.place],
    finds: stop.find ? [stop.find] : [],
    ms: 0,
    felled: 0,
    dodged: 0,
    caught: 0,
  };
}

const CELLAR: Record<FixedFoe['mark'], FoeKind> = {
  k: 'rag',
  K: 'rat',
  o: 'rag',
  O: 'rat',
  b: 'hollis',
};
const BARROW: Record<FixedFoe['mark'], FoeKind> = {
  k: 'wight',
  K: 'wisp',
  o: 'wight',
  O: 'wisp',
  b: 'king',
};

/** How good a thing found at a stop is. */
const tierAt = (stop: Stop): number => depthOf(stop.step) + 1 + (stop.hard ? 2 : 0);

/** What is lying at a stop once it is quiet: a choice, nearly always. */
export function findsAt(run: Run): Find[] {
  const { stop, hero } = run;
  const rng = dieFor(run, stop.step, 1);
  const tier = tierAt(stop);
  if (stop.step === CELLAR_STEP)
    return [
      ...pickFinds(hero, 'arms', 1, tier + 1, rng, 'hollis'),
      ...pickFinds(hero, 'suit', 1, tier + 1, rng),
      ...pickFinds(hero, 'lesson', 1, tier, rng),
    ];
  if (stop.step === REST_STEP) return pickFinds(hero, 'lesson', 2, tier, rng);
  if (!stop.find) return [];
  return pickFinds(hero, stop.find, stop.hard ? 3 : 2, tier, rng);
}

/** Stands the hero in the place the run has got to. */
export function arrive(run: Run): { sim: Sim; layout: Layout; ways: Stop[] } {
  const { stop, hero } = run;
  const layout = layOut(PLACES[stop.place]);
  const dungeon =
    stop.step === CELLAR_STEP ? CELLAR : stop.step === BARROW_STEP ? BARROW : undefined;
  const rest = stop.step === REST_STEP;
  if (rest) {
    hero.hp = stats(hero).maxHp;
    hero.heals = Math.max(hero.heals, run.night >= 3 ? HEALS - 1 : HEALS);
  }
  const sim = new Sim({
    layout,
    hero,
    depth: depthOf(stop.step),
    night: run.night,
    rng: dieFor(run, stop.step, 2),
    lots: dungeon || rest ? [] : comers(stop, run.night),
    fixed: dungeon,
    finds: findsAt(run),
    peaceful: rest,
    last: stop.step === STEPS - 1,
  });
  return { sim, layout, ways: waysOn(run) };
}

/** Adds what happened in a place to the run it was part of. */
function count(run: Run, sim: Sim): void {
  run.ms += sim.now;
  run.felled += sim.felled;
  run.dodged += sim.player.dodged;
  run.caught += sim.player.caught;
}

/** Off down one of the ways on. */
export function goOn(run: Run, sim: Sim, to: Stop): void {
  count(run, sim);
  run.stop = to;
  run.been.push(to.place);
  if (to.find) run.finds.push(to.find);
}

/** A line on the wall at the inn. */
export interface Plaque {
  classId: ClassId;
  won: boolean;
  step: number;
  where: string;
  by: string;
  night: number;
  ms: number;
  felled: number;
  arms: string;
  day: number;
}

export function epitaph(run: Run, sim: Sim, day: number): Plaque {
  count(run, sim);
  return {
    classId: run.hero.classId,
    won: sim.over === 'won',
    step: run.stop.step,
    where: REGIONS[run.stop.region].name,
    by: sim.over === 'won' ? '' : sim.killer,
    night: run.night,
    ms: Math.round(run.ms),
    felled: run.felled,
    arms: ARMS[run.hero.arms.id].name,
    day,
  };
}

/**
 * What can be left for whoever goes next: its trick and none of its numbers, so
 * a run begins with an idea in hand rather than a head start.
 */
export function leavings(run: Run): Find[] {
  const { hero } = run;
  const things: Find[] = [];
  if (ARMS[hero.arms.id].trick !== 'none') things.push({ kind: 'arms', id: hero.arms.id, tier: 0 });
  if (SUITS[hero.suit.id].trick !== 'none')
    things.push({ kind: 'suit', id: hero.suit.id, tier: 0 });
  const taught = Object.values(hero.lessons).filter((id): id is LessonId => id !== undefined);
  for (const id of taught) things.push({ kind: 'lesson', id, tier: 0 });
  return things;
}
