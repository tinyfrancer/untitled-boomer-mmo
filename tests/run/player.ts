/**
 * Plays whole runs by itself, well or badly, so the numbers are set by runs and
 * not by guesses. `bun tests/run/player.ts 40` prints how a hundred-odd went.
 */
import { hasLineOfSight, isBlocked } from '../../src/systems/CollisionSystem';
import type { Point } from '../../src/systems/MovementSystem';
import { arrive, goOn, setOut } from '../../src/run/climb';
import { ARMS, SUITS, type Find } from '../../src/run/gear';
import { CLASS_IDS, KIT, SLOTS } from '../../src/run/kit';
import { seeded } from '../../src/run/road';
import { dist, inside } from '../../src/run/shapes';
import { TUNE, type Danger, type Foe, type Sim } from '../../src/run/sim';
import type { TwistId } from '../../src/run/twists';
import type { ClassId } from '../../src/types/ids';

/** How somebody plays: how long they take to see a warning, how often they miss one, how they fight. */
export interface Hand {
  reactMs: number;
  misses: number;
  /** Presses a button that is ready about this often a second. */
  press: number;
  /** Goes for the skulls. */
  bold: boolean;
  /** Never backs off to shoot: only ever moves to get in reach, or off the red. */
  stands?: boolean;
}
export const HANDS = {
  sharp: { reactMs: 280, misses: 0.06, press: 6, bold: true },
  decent: { reactMs: 420, misses: 0.2, press: 3.5, bold: true },
  first: { reactMs: 560, misses: 0.42, press: 2, bold: false },
} as const satisfies Record<string, Hand>;

export interface Report {
  won: boolean;
  stuck: string;
  step: number;
  ms: number;
  by: string;
  stepMs: number[];
  /** Share of health and heals held on the way into each step. */
  hpAt: number[];
  healsAt: number[];
  /** How long each of the two bosses took. */
  bossMs: number[];
}

const worth = (find: Find): number => {
  if (find.kind === 'lesson') return 2;
  if (find.kind === 'mend') return 1;
  const trick = find.kind === 'arms' ? ARMS[find.id].trick : SUITS[find.id].trick;
  return ['quick', 'keen', 'splitting', 'hale', 'packed', 'thirsty', 'warded'].includes(trick)
    ? 3
    : 2;
};

/** The way there a tile at a time, however far: the game's own pathing stops looking after a screen or two. */
function way(sim: Sim, to: Point): Point[] {
  const cols = sim.world.grid[0]!.length;
  const cell = (p: Point): number => Math.floor(p.y / 64) * cols + Math.floor(p.x / 64);
  const mid = (key: number): Point => ({
    x: ((key % cols) + 0.5) * 64,
    y: (Math.floor(key / cols) + 0.5) * 64,
  });
  const from = cell(sim.player);
  const goal = cell(to);
  const came = new Map<number, number>([[from, from]]);
  const queue = [from];
  for (let i = 0; i < queue.length && !came.has(goal); i += 1) {
    const here = queue[i]!;
    for (const step of [1, -1, cols, -cols]) {
      const next = here + step;
      if (
        came.has(next) ||
        next < 0 ||
        next >= cols * sim.world.grid.length ||
        Math.abs((next % cols) - (here % cols)) > 1
      )
        continue;
      if (next !== goal && isBlocked(sim.world, { ...mid(next), halfWidth: 20, halfHeight: 18 }))
        continue;
      came.set(next, here);
      queue.push(next);
    }
  }
  if (!came.has(goal)) return [to];
  const route = [to];
  for (let at = came.get(goal)!; at !== from; at = came.get(at)!) route.unshift(mid(at));
  // Straight to the furthest leg in plain sight, as a thumb would.
  while (
    route.length > 1 &&
    hasLineOfSight(sim.world, sim.player, route[1]!) &&
    !isBlocked(sim.world, {
      x: (sim.player.x + route[1]!.x) / 2,
      y: (sim.player.y + route[1]!.y) / 2,
      halfWidth: 24,
      halfHeight: 22,
    }) &&
    dist(route[1]!, sim.player) < 180
  )
    route.shift();
  return route;
}

/** Plays the place a sim is standing in until it is left, won or lost. */
export function playPlace(
  sim: Sim,
  hand: Hand,
  rng: () => number,
  want: 0 | 1,
  limitMs = 6 * 60_000,
): 'left' | 'over' | 'stuck' {
  const kit = KIT[sim.hero.classId];
  const seen = new Map<Danger, { at: number; ignored: boolean }>();
  const dt = 1000 / 60;
  let route: Point[] = [];
  let routeFor: Point | null = null;
  let plannedAt = -1e9;
  const go = (to: Point): Point => {
    if (!routeFor || dist(routeFor, to) > 60 || route.length === 0 || sim.now - plannedAt > 1200) {
      route = way(sim, to);
      routeFor = { ...to };
      plannedAt = sim.now;
    }
    while (route[0] && dist(route[0], sim.player) < 14) route.shift();
    const leg = route[0] ?? to;
    const d = dist(leg, sim.player) || 1;
    return { x: (leg.x - sim.player.x) / d, y: (leg.y - sim.player.y) / d };
  };
  let strafe = 1;
  let wave = { from: -1, ignored: false };
  while (!sim.over && sim.now < limitMs) {
    const p = sim.player;
    let move: Point = { x: 0, y: 0 };
    for (const danger of sim.dangers)
      if (!seen.has(danger)) seen.set(danger, { at: sim.now, ignored: rng() < hand.misses });
    const live = sim.dangers.filter((d) => {
      const s = seen.get(d)!;
      return !s.ignored && sim.now - s.at >= hand.reactMs;
    });
    // The sea is one more thing to be off the red for, and no place to walk while it is in.
    const { tide } = sim;
    if (tide && tide.state === 'coming' && wave.from !== tide.since)
      wave = { from: tide.since, ignored: rng() < hand.misses / 2 };
    const wet =
      tide !== null &&
      (tide.state === 'in' ||
        (tide.state === 'coming' && !wave.ignored && sim.now - tide.since > hand.reactMs * 2));
    const threatened =
      live.some((d) => inside(d.shape, p, TUNE.grace - 22)) || (wet && tide.takes(p));
    const awake = sim.foes.filter((f) => f.awake && f.state !== 'under');
    if (threatened) {
      let best = Infinity;
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * Math.PI * 2;
        for (let step = 1; step <= 14; step += 1) {
          const at = { x: p.x + Math.cos(a) * step * 26, y: p.y + Math.sin(a) * step * 26 };
          if (
            !hasLineOfSight(sim.world, p, at) ||
            isBlocked(sim.world, { ...at, halfWidth: 20, halfHeight: 18 })
          )
            break;
          if (live.some((d) => inside(d.shape, at, TUNE.grace - 26))) continue;
          if (wet && tide.low(at) && !(tide.state === 'in' && tide.takes(p) && live.length > 0))
            continue;
          if (step < best) {
            best = step;
            move = { x: Math.cos(a), y: Math.sin(a) };
          }
          break;
        }
      }
    }
    if (awake.length > 0) {
      const share = sim.hero.hp / p.stats.maxHp;
      // Open ones first, then whoever is nearest and hurt.
      const score = (f: Foe): number =>
        dist(f, p) -
        (f.state === 'open' ? 150 : 0) +
        (f.hp / f.maxHp) * 60 +
        (f.row.shell && f.state !== 'open' ? 120 : 0);
      const foe = awake.reduce((a, b) => (score(a) < score(b) ? a : b));
      const gap = dist(foe, p) - foe.half;
      const sees = sim.sees(p, foe);
      const reach = p.stats.reach;
      const near = kit.standToStrike ? reach - 25 : reach - 8;
      const nearest = awake.reduce((a, b) => (dist(a, p) < dist(b, p) ? a : b));
      const close = dist(nearest, p) - nearest.half;
      if (!threatened) {
        if (gap > near || !sees) move = go(foe);
        else if (!hand.stands && kit.standToStrike && close < 60 && rng() < 0.6) {
          // Backs off to shoot again, along whichever way is open.
          if (rng() < 0.01) strafe = -strafe;
          const away = Math.atan2(p.y - nearest.y, p.x - nearest.x) + strafe * 0.7;
          move = { x: Math.cos(away), y: Math.sin(away) };
        }
      }
      if (share < 0.4 && sim.hero.heals > 0 && rng() < 0.2) sim.press('heal');
      else if (sees && rng() < (hand.press * dt) / 1000) {
        for (const slot of SLOTS) {
          const s = sim.skillState(slot);
          if (!s.ready || slot === 'heal') continue;
          if (slot === 'buff' ? gap < near + 20 : gap < s.skill.range - 10) {
            sim.press(slot);
            break;
          }
        }
      }
    } else if (!threatened && sim.cleared) {
      if (sim.finds.length > 0) {
        const best = [...sim.finds].sort((a, b) => worth(b.find) - worth(a.find))[0]!;
        if (dist(best, p) < 40) sim.takeFind();
        else move = go(best);
      } else {
        const way = sim.exits.find((exit) => exit.index === want) ?? sim.exits[0]!;
        move = go(way.at);
      }
    } else if (!threatened && sim.boss) {
      if (sim.hero.hp < p.stats.maxHp * 0.5 && sim.hero.heals > 0) sim.press('heal');
      const up = sim.foes.filter((f) => f.alive && f !== sim.boss);
      const near = (list: Foe[]): Foe => list.reduce((a, b) => (dist(a, p) < dist(b, p) ? a : b));
      const keepers = up.filter((f) => f.keeper);
      const sack = sim.sacks.find((s) => !s.taken);
      if (keepers.length > 0) move = go(near(keepers));
      else if (sack && !sim.met) move = go(sack);
      else move = go(sim.boss);
    } else if (!threatened) {
      const up = sim.foes.filter((f) => f.alive);
      if (up.length > 0) move = go(up[0]!);
    }
    // Waits on the rock for it to go out, unless something is about to land there.
    if (
      wet &&
      !threatened &&
      tide.low({ x: p.x + move.x * 40, y: p.y + move.y * 40 }) &&
      !tide.takes(p)
    )
      move = { x: 0, y: 0 };
    for (const event of sim.update(dt, move)) if (event.kind === 'leave') return 'left';
  }
  return sim.over ? 'over' : 'stuck';
}

export function playRun(
  classId: ClassId,
  hand: Hand,
  seed: number,
  night = 0,
  won = night,
  left: Find | null = null,
  twist: TwistId | null = null,
): Report {
  const run = setOut(classId, seed, night, left, won, twist);
  const rng = seeded(seed * 31 + 7);
  const report: Report = {
    won: false,
    stuck: '',
    step: 0,
    ms: 0,
    by: '',
    stepMs: [],
    hpAt: [],
    healsAt: [],
    bossMs: [],
  };
  for (;;) {
    const { sim, ways } = arrive(run);
    report.step = run.stop.step;
    report.hpAt.push(sim.hero.hp / sim.player.stats.maxHp);
    report.healsAt.push(sim.hero.heals);
    const hard = ways.findIndex((way) => way.hard);
    const want = (
      ways.length < 2
        ? 0
        : hard >= 0 && hand.bold && sim.hero.hp > sim.player.stats.maxHp * 0.5
          ? hard
          : hard >= 0
            ? 1 - hard
            : rng() < 0.5
              ? 0
              : 1
    ) as 0 | 1;
    const how = playPlace(sim, hand, rng, want);
    report.stepMs.push(sim.now);
    report.ms += sim.now;
    if (sim.metAt > 0) report.bossMs.push(sim.now - sim.metAt);
    if (how === 'over') {
      report.won = sim.over === 'won';
      report.by = sim.killer;
      return report;
    }
    if (how === 'stuck') {
      report.stuck = `${run.stop.place} seed ${seed} at ${Math.round(sim.player.x / 64)},${Math.round(sim.player.y / 64)} left ${sim.foes
        .filter((f) => f.alive)
        .map((f) => `${f.kind}:${f.state}@${Math.floor(f.x / 64)},${Math.floor(f.y / 64)}`)
        .join(' ')}`;
      return report;
    }
    goOn(run, sim, ways[want] ?? ways[0]!);
  }
}

declare const process: { argv: string[] };
if ((import.meta as { main?: boolean }).main) {
  const runs = Number(process.argv[2] ?? 30);
  const night = Number(process.argv[3] ?? 0);
  const only = process.argv[4]?.split('/');
  for (const [name, hand] of Object.entries(HANDS)) {
    for (const classId of CLASS_IDS) {
      if (only && (only[0] !== name || only[1] !== classId)) continue;
      const all = Array.from({ length: runs }, (_, i) => playRun(classId, hand, i + 1, night));
      const mean = (of: number[]): number =>
        of.length ? of.reduce((a, b) => a + b, 0) / of.length : 0;
      const won = all.filter((r) => r.won);
      const at = (step: number): string =>
        `${Math.round((all.filter((r) => r.step >= step).length / runs) * 100)}`;
      const ends = Array.from(
        { length: 9 },
        (_, step) => all.filter((r) => !r.won && !r.stuck && r.step === step).length,
      ).join(' ');
      const secs = Array.from({ length: 9 }, (_, step) =>
        Math.round(
          mean(
            all
              .filter((r) => r.stepMs[step] !== undefined && (r.step > step || r.won))
              .map((r) => r.stepMs[step]!),
          ) / 1000,
        ),
      ).join(' ');
      const hp = Array.from({ length: 9 }, (_, step) =>
        Math.round(
          mean(all.filter((r) => r.hpAt[step] !== undefined).map((r) => r.hpAt[step]!)) * 100,
        ),
      ).join(' ');
      const heals = Array.from({ length: 9 }, (_, step) =>
        mean(all.filter((r) => r.healsAt[step] !== undefined).map((r) => r.healsAt[step]!)).toFixed(
          1,
        ),
      ).join(' ');
      const by = new Map<string, number>();
      for (const r of all) if (r.by) by.set(r.by, (by.get(r.by) ?? 0) + 1);
      const worst = [...by]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([what, n]) => `${what} ${n}`)
        .join(', ');
      console.log(
        `${name.padEnd(7)}${classId.padEnd(8)} won ${Math.round((won.length / runs) * 100)}% in ${(mean(won.map((r) => r.ms)) / 60000).toFixed(1)}m | cellar ${at(3)} rest ${at(4)} barrow ${at(8)} | ends ${ends} | secs ${secs} | hp ${hp} | heals ${heals} | bosses ${[0, 1].map((i) => Math.round(mean(all.filter((r) => r.bossMs[i + 1] !== undefined || (i === 1 && r.won)).map((r) => r.bossMs[i]!)) / 1000)).join(' ')}\n    ${worst}`,
      );
      for (const r of all) if (r.stuck) console.log('   STUCK', r.stuck);
    }
  }
}
