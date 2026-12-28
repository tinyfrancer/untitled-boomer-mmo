import { BLOCKING_TILES } from '../data/tiles';
import { TILE_SIZE } from '../config/constants';
import {
  hasLineOfSight,
  isBlocked,
  moveWithCollision,
  type CollisionWorld,
} from '../systems/CollisionSystem';
import type { Point } from '../systems/MovementSystem';
import { Chase } from '../world/Chase';
import { FOES, NIGHTLY, scale, type FoeKind, type FoeRow } from './foes';
import {
  ARMS,
  SUITS,
  skillOf,
  stats,
  wear,
  type ArmsTrick,
  type Find,
  type Hero,
  type Stats,
  type SuitTrick,
} from './gear';
import { KIT, SLOTS, type Effect, type Skill, type SkillSlot } from './kit';
import type { FixedFoe, Layout } from './layouts';
import { dist, inside, type Shape } from './shapes';
import { TIDE, Tide, type TideState } from './tide';
import { TWISTS, type Twist, type TwistId } from './twists';

/**
 * One place, and everything that happens in it. Nothing here knows it is being
 * drawn, which is why a test can play it (`tests/run/player.ts`). Lengths are
 * simulation units, 64 to a tile and two to an art pixel; time is milliseconds.
 */

export type ThrownLook = 'coals' | 'net' | 'spit' | 'keg' | 'grave' | 'ball';

/** Something about to land: where, when, and how hard. */
export interface Danger {
  shape: Shape;
  bornAt: number;
  landsAt: number;
  power: number;
  name: string;
  by: Foe;
  /** Lands wherever it was put, whoever is behind a wall from it. */
  placed: boolean;
  /** Catches anybody, its owner included. */
  keg?: boolean;
  slows?: number;
  /** An ordinary swing: it hurts, and does not break off what you are casting. */
  light?: boolean;
  /** Something in the air on its way there: where from, and what. */
  thrown?: { from: Point; look: ThrownLook };
  /** What it leads straight into when it lands, and whether it caught you. */
  then?: (struck: boolean) => void;
}

export type FoeState =
  'rest' | 'arrive' | 'chase' | 'windup' | 'dash' | 'open' | 'change' | 'under' | 'flee' | 'dead';

export class Foe {
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  hp: number;
  readonly maxHp: number;
  state: FoeState = 'rest';
  /** How long the state it is in has left, where a state has an end. */
  leftMs = 0;
  deadForMs = 0;
  /** Gone without a body: a wisp that has flared. */
  gone = false;
  stage = 1;
  readonly row: FoeRow;
  readonly half: number;
  nextMoveAt = 0;
  nextSwingAt = 0;
  lastMove = '';
  called = 0;
  lostNerve = false;
  /** Whether it is one of those pressing you, or one waiting for its turn to. */
  pressing = false;
  /** Behind his door still: nothing thrown from the far side of it counts. */
  guarded = false;
  /** Blows it has had from you. */
  marks = 0;
  /** When it last had a go, so whoever has waited longest is next. */
  waitedFrom = 0;
  slowMs = 0;
  burnMs = 0;
  burnOf = 0;
  burnTick = 0;
  dash = { vx: 0, vy: 0, open: 0, wall: 0, then: null as null | (() => void) };
  /** What it does when it comes up again. */
  up: null | (() => void) = null;
  readonly home: Point;
  readonly chase: Chase;
  readonly kind: FoeKind;
  /** Which lot it came with: what wakes one of them wakes the rest. */
  readonly lot: number;
  /** Counts toward the way in to whoever is at the back. */
  readonly keeper: boolean;
  /** Not needed for the place to count as cleared. */
  readonly spare: boolean;
  constructor(kind: FoeKind, at: Point, hp: number, lot: number, keeper = false, spare = false) {
    this.kind = kind;
    this.lot = lot;
    this.keeper = keeper;
    this.spare = spare;
    this.x = at.x;
    this.y = at.y;
    this.home = { ...at };
    this.row = FOES[kind];
    this.half = this.row.half;
    this.maxHp = Math.round(hp);
    this.hp = this.maxHp;
    this.chase = new Chase({ halfWidth: this.half, halfHeight: this.half });
  }
  get alive(): boolean {
    return this.state !== 'dead';
  }
  get awake(): boolean {
    return this.alive && this.state !== 'rest' && this.state !== 'arrive';
  }
  /** Whether a blow can find it at all. */
  get reachable(): boolean {
    return (
      this.alive &&
      !this.guarded &&
      this.state !== 'change' &&
      this.state !== 'under' &&
      this.state !== 'arrive'
    );
  }
}

export type SimEvent =
  | { kind: 'swing'; by: Foe | null; toward: Point }
  | { kind: 'cast'; toward: Point }
  | { kind: 'shot'; from: Point; to: Point }
  | { kind: 'bolt'; from: Point; to: Point }
  | { kind: 'thrown'; what: 'knife'; from: Point; to: Point }
  | {
      kind: 'hit';
      foe: Foe | null;
      at: Point;
      amount: number;
      absorbed: number;
      heavy: boolean;
      crit: boolean;
      shell: boolean;
    }
  | { kind: 'missed'; at: Point }
  | { kind: 'land'; shape: Shape; struck: boolean; keg: boolean }
  | { kind: 'wind-up'; by: Foe; name: string; light: boolean }
  | { kind: 'open'; by: Foe }
  | { kind: 'say'; at: Point; text: string; tone: 'reward' | 'skill' | 'dim' | 'heal' }
  | { kind: 'heal'; at: Point; amount: number }
  | { kind: 'death'; foe: Foe | null; at: Point }
  | { kind: 'arrive'; at: Point; first: boolean }
  | { kind: 'met'; foe: Foe }
  | { kind: 'splash'; at: Point }
  | { kind: 'stage'; by: Foe }
  | { kind: 'seal'; shut: boolean }
  | { kind: 'tide'; state: TideState }
  | { kind: 'sack'; at: Point }
  | { kind: 'burst'; at: Point; r: number; cold: boolean }
  | { kind: 'clear' }
  | { kind: 'took'; find: Find }
  | { kind: 'leave'; index: 0 | 1 }
  | { kind: 'end'; won: boolean };

export interface Ground {
  at: Point;
  r: number;
  until: number;
  power: number;
  nextAt: number;
}

export interface FindSpot extends Point {
  find: Find;
}

/** Numbers that belong to no one foe. */
export const TUNE = {
  /** What a foe off balance takes. */
  openTakes: 1.45,
  /** How far inside a shape's edge still counts as out. Being kind here is what feels fair. */
  grace: 16,
  hurtSafeMs: 450,
  /** How long you stand in a way out before you go, with something still after you. */
  slipMs: 650,
  exitHalf: { x: 96, y: 40 },
  takeReach: 74,
  /** Which strike breaks like a wave, what that adds to it, how far it goes and what it is worth there. */
  wave: { every: 5, adds: 0.9, r: 135, share: 1.1 },
  /** What each blow on the same one adds to the next, and how many count. */
  mounts: 0.07,
  mountsTo: 8,
  /** What a cleared place gives back, as a share of your health. */
  clearMends: 0.12,
  /** How many press you at once: the rest stand off and wait their turn. */
  press: 2,
  /** How far off the ones waiting stand. */
  waitAt: 215,
  /** How long after one starts a blow before the next may, so there is one thing to read at a time. */
  breathMs: 1900,
  /** How much slower than its row a small one walks, and how much longer it takes over a blow. */
  gait: 0.86,
  slower: 1.12,
  /** What a blow is worth against its row, now there are fewer of them and every one can be seen coming. */
  hits: 1.75,
  /** An ordinary swing: how long it is red for, what it is worth against its row, and how wide. */
  jab: { ms: 720, times: 2.6, spread: 1.7, past: 34, every: 2 },
  /** How long a blow leaves them open: when it caught you, and when it missed. */
  opens: { struck: 0.75, missed: 1.5, least: 1150, bigMissed: 1.3, bigLeast: 800 },
  /** How quick you are on your feet halfway through a spell. */
  castingWalk: 0.7,
} as const;

/** The share of a boss's health each stage starts at. */
const STAGE_AT = [1, 0.67, 0.34];

export interface SimOptions {
  layout: Layout;
  hero: Hero;
  depth: number;
  night: number;
  rng: () => number;
  /** Who comes, in lots: the next turns up as the last runs out. */
  lots: readonly (readonly FoeKind[])[];
  /** What the marks in a dungeon stand for. */
  fixed?: Record<FixedFoe['mark'], FoeKind>;
  /** What is lying there once it is quiet, or when the big one falls. */
  finds: Find[];
  /** Where nobody is trying to kill you. */
  peaceful?: boolean;
  /** Whether whoever is here had a heal on them. */
  flask?: boolean;
  /** Whether its fall is the end of the run. */
  last?: boolean;
  /** The one thing harder that was asked for. */
  twist?: TwistId;
}

export class Sim {
  now = 0;
  over: 'won' | 'fell' | null = null;
  readonly layout: Layout;
  readonly hero: Hero;
  readonly world: CollisionWorld;
  private readonly sight: CollisionWorld;
  readonly foes: Foe[] = [];
  readonly boss: Foe | null = null;
  /** The sea, where it comes in. */
  readonly tide: Tide | null;
  readonly sacks: (Point & { taken: boolean })[];
  readonly night: number;
  finds: FindSpot[] = [];
  grounds: Ground[] = [];
  dangers: Danger[] = [];
  cleared = false;
  /** Whether the way in to the boss is barred, and whether he has seen you. */
  sealed: boolean;
  met = false;
  metAt = 0;
  player: Player;
  /** Who the next blow goes to. */
  target: Foe | null = null;
  /** What put you down, for the wall. */
  killer = '';
  /** How long you have stood in a way out, and which. */
  slipping: { index: 0 | 1; ms: number } | null = null;
  readonly rng: () => number;
  private readonly scaled: { hp: number; power: number; haste: number };
  private readonly waiting: (readonly FoeKind[])[];
  private lot = 0;
  /** When the next small one may start a blow. */
  private quietUntil = 0;
  private events: SimEvent[] = [];
  private later: { at: number; by: Foe | null; run: () => void }[] = [];
  private readonly chamber: ReadonlySet<number>;
  private readonly options: SimOptions;
  private readonly twist: Twist;
  private chilledAt = 0;

  constructor(options: SimOptions) {
    this.options = options;
    const { layout, hero } = options;
    this.layout = layout;
    this.hero = hero;
    this.rng = options.rng;
    this.night = options.night;
    this.scaled = scale(options.depth, options.night);
    this.twist = options.twist ? TWISTS[options.twist] : { name: '', line: '' };
    this.tide = layout.tidal ? new Tide(layout) : null;
    this.world = {
      grid: layout.map,
      blockingTiles: new Set(BLOCKING_TILES),
      worldWidth: layout.width,
      worldHeight: layout.height,
      blockers: layout.gate ? [...layout.blockers, layout.gate] : layout.blockers,
    };
    this.sight = { ...this.world, blockers: layout.gate ? [layout.gate] : [] };
    this.sealed = layout.gate !== null;
    this.player = new Player(hero, layout.start);
    // A run put away before the numbers changed may hold more than there is room for.
    hero.hp = Math.min(hero.hp, this.player.stats.maxHp);
    this.sacks = layout.sacks.map((at) => ({ ...at, taken: false }));
    this.waiting = options.lots.filter((lot) => lot.length > 0);
    if (options.fixed) {
      let along = 0;
      for (const spot of layout.foes) {
        const foe = this.add(
          options.fixed[spot.mark],
          spot,
          this.lot,
          spot.mark === 'k' || spot.mark === 'K',
          spot.mark === 'o' || spot.mark === 'O',
        );
        // Bad Company in a dungeon: every other one of them has somebody along.
        if (this.twist.skulls && (spot.mark === 'k' || spot.mark === 'K') && (along += 1) % 2 === 1)
          for (const [dx, dy] of [
            [56, 0],
            [-56, 0],
            [0, 56],
            [0, -56],
          ] as const) {
            const at = { x: spot.x + dx, y: spot.y + dy };
            if (isBlocked(this.world, { ...at, halfWidth: 22, halfHeight: 20 })) continue;
            this.add(options.fixed[spot.mark], at, this.lot);
            break;
          }
        if (spot.mark !== 'b') continue;
        this.boss = foe;
        foe.guarded = true;
      }
    } else this.nextLot(true);
    this.chamber = this.boss ? this.roomOf(this.boss) : new Set();
    if (options.peaceful) this.clear();
  }

  get peaceful(): boolean {
    return this.options.peaceful ?? false;
  }
  /** Whether there is nothing to see by but the lamp. */
  get dark(): boolean {
    return this.twist.dark ?? false;
  }
  get moreComing(): boolean {
    return this.waiting.length > 0;
  }
  /** Every kind there is to come, so what they are drawn from can be got ready. */
  get kinds(): FoeKind[] {
    return [...this.foes.map((foe) => foe.kind), ...this.waiting.flat()];
  }
  get keepersLeft(): number {
    return this.foes.filter((foe) => foe.keeper && foe.alive).length;
  }
  get felled(): number {
    return this.foes.filter((foe) => !foe.alive && !foe.gone).length;
  }
  /** Whoever has a name and is still standing. */
  get named(): Foe | null {
    return (
      this.foes.find((foe) => foe.row.big && foe.awake && (foe !== this.boss || this.met)) ?? null
    );
  }
  get exits(): Layout['exits'] {
    return this.layout.exits;
  }
  /**
   * Whether a blow or an eye can cross from one spot to another. Walls and his
   * door stop it; a tree or a crate is a thing to walk round and strike over,
   * or every trunk would be a place where two of you stand and nothing happens.
   */
  sees(from: Point, to: Point): boolean {
    return hasLineOfSight(this.sight, from, to);
  }
  /** Whether you can walk out without being chased. */
  get quiet(): boolean {
    return this.cleared || !this.foes.some((foe) => foe.awake);
  }

  /** One step. `move` is the stick: a direction, up to one long. */
  update(ms: number, move: Point): SimEvent[] {
    if (!this.over) {
      this.now += ms;
      this.player.tick(ms);
      if (this.player.shieldGone) this.flare();
      this.walk(ms, move);
      this.sea();
      this.cast(ms);
      const due = this.later.filter((job) => job.at <= this.now);
      this.later = this.later.filter((job) => job.at > this.now);
      for (const job of due) if (!job.by || (job.by.alive && job.by.state !== 'change')) job.run();
      this.takeTurns();
      for (const foe of [...this.foes]) this.think(foe, ms);
      this.apart(ms);
      this.land();
      this.burn();
      this.swing();
      this.pickUp();
      this.doors();
      this.count();
      this.leaving(ms);
    } else {
      for (const foe of this.foes) if (!foe.alive) foe.deadForMs += ms;
    }
    const events = this.events;
    this.events = [];
    return events;
  }

  // --- Who comes ------------------------------------------------------------

  private add(kind: FoeKind, at: Point, lot: number, keeper = false, spare = false): Foe {
    const foe = new Foe(
      kind,
      at,
      FOES[kind].hp *
        (FOES[kind].boss
          ? this.night === 5
            ? NIGHTLY.lastBoss
            : 1 + this.night * NIGHTLY.hp
          : this.scaled.hp) *
        (this.twist.hp ?? 1),
      lot,
      keeper,
      spare,
    );
    this.foes.push(foe);
    return foe;
  }

  /** The next lot: standing about if they were here first, out of the edges if not. */
  private nextLot(first: boolean): void {
    const kinds = this.waiting.shift();
    if (!kinds) return;
    this.lot += 1;
    // The first lot is standing about in the middle of the place; the rest come
    // in from wherever is furthest from you.
    const how = (at: Point): number =>
      first ? dist(at, this.layout.find) : -dist(at, this.player);
    const from = [...this.layout.spawns]
      .map((at) => ({ at, off: how(at) + this.rng() * 90 }))
      .sort((a, b) => a.off - b.off);
    kinds.forEach((kind, i) => {
      const spot = from[i % Math.max(1, from.length)]?.at ?? this.layout.find;
      const round = i >= from.length ? 46 : 0;
      const foe = this.add(
        kind,
        { x: spot.x + (this.rng() - 0.5) * 30 + round, y: spot.y + (this.rng() - 0.5) * 24 },
        this.lot,
      );
      if (first) return;
      foe.state = 'arrive';
      foe.leftMs = 650 + i * 160;
      this.events.push({ kind: 'arrive', at: { x: foe.x, y: foe.y }, first: i === 0 });
    });
  }

  /** Quiet here: what was promised is lying in the middle of it. */
  private count(): void {
    if (this.cleared || this.over) return;
    const left = this.foes.filter((foe) => foe.alive && !foe.spare);
    if (this.moreComing) {
      const fresh = this.foes.filter((foe) => foe.lot === this.lot && foe.alive).length;
      if (fresh === 0 && !left.some((foe) => foe.row.big && foe.hp > foe.maxHp * 0.6))
        this.nextLot(false);
      return;
    }
    if (left.length === 0) this.clear();
  }

  private clear(): void {
    this.cleared = true;
    this.dangers = this.dangers.filter((danger) => danger.keg);
    this.finds = this.layFinds(this.boss ? this.boss : this.layout.find);
    if (this.options.peaceful) return;
    this.mend(this.player.stats.maxHp * TUNE.clearMends * (this.night < 4 ? 1 : 0.5));
    if (this.options.flask) {
      this.hero.heals += 1;
      this.say(this.player, `Found: +1 ${KIT[this.hero.classId].skills.heal.name}`, 'reward');
    }
    this.events.push({ kind: 'clear' });
  }

  /** What there is to choose from, side by side and all of it where you can stand. */
  private layFinds(at: Point): FindSpot[] {
    const things = this.options.finds;
    const spots = (from: Point, gap: number, shift: number): FindSpot[] =>
      things.map((find, i) => ({
        find,
        x: from.x + shift + (i - (things.length - 1) / 2) * gap,
        y: from.y,
      }));
    const clear = (spot: Point): boolean =>
      !isBlocked(this.world, { x: spot.x, y: spot.y, halfWidth: 30, halfHeight: 24 });
    const near = [0, 64, -64, 128, -128].map((down) => ({ x: at.x, y: at.y + down }));
    for (const from of this.boss ? [...near, this.boss.home] : near) {
      for (const gap of [104, 76]) {
        for (const shift of [0, 40, -40, 80, -80, 130, -130]) {
          const tried = spots(from, gap, shift);
          if (tried.every(clear)) return tried;
        }
      }
    }
    return spots(this.boss?.home ?? at, 76, 0);
  }

  // --- The one with the stick -------------------------------------------------

  private walk(ms: number, move: Point): void {
    const p = this.player;
    const size = Math.min(1, Math.hypot(move.x, move.y));
    let vx = 0;
    let vy = 0;
    if (p.push.ms > 0) {
      vx = p.push.vx;
      vy = p.push.vy;
      p.push.ms -= ms;
    } else if (size > 0.12) {
      const speed =
        p.stats.speed *
        (p.casting ? TUNE.castingWalk : 1) *
        (p.slowMs > 0 ? 0.5 : 1) *
        (this.tide?.over(p) ? TIDE.wade : 1) *
        (size > 0.45 ? 1 : 0.55);
      const length = Math.hypot(move.x, move.y);
      vx = (move.x / length) * speed;
      vy = (move.y / length) * speed;
      p.facing = { x: move.x / length, y: move.y / length };
    }
    p.vx = vx;
    p.vy = vy;
    if (vx || vy) p.stillMs = 0;
    else p.stillMs += ms;
    // A body a little slimmer than a tile, so a thumb never catches on a corner.
    const to = moveWithCollision(
      { x: p.x, y: p.y, halfWidth: 20, halfHeight: 18 },
      (vx * ms) / 1000,
      (vy * ms) / 1000,
      this.world,
    );
    p.x = to.x;
    p.y = to.y;
  }

  /**
   * The sea, turning. The wave hurts whoever is still on the sand when it comes,
   * theirs as well as you, and then the water is slow and cold to stand in.
   */
  private sea(): void {
    const { tide, player: p } = this;
    if (!tide) return;
    const now = tide.turn(
      this.now,
      this.met ? (this.boss?.stage ?? 0) : 0,
      this.scaled.haste,
      this.cleared,
    );
    if (now) this.events.push({ kind: 'tide', state: now });
    if (now === 'in') {
      this.chilledAt = this.now;
      if (tide.takes(p) && p.safeMs <= 0) {
        p.caught += 1;
        this.hurt(TIDE.wave, true, 'The Tide');
      }
      for (const foe of this.foes) {
        if (foe.row.salt || foe.row.floats || !foe.reachable || !tide.takes(foe)) continue;
        this.take(foe, Math.round(p.stats.power * TIDE.batters), true, false);
        if (!foe.alive) continue;
        this.stop(foe);
        this.stagger(foe, TIDE.opensMs);
      }
    } else if (tide.over(p) && this.now - this.chilledAt >= TIDE.chillMs) {
      this.chilledAt = this.now;
      this.hurt(TIDE.chill, false, 'The Tide');
    }
  }

  /** The nearest foes a blow could find, within `reach` and in sight. */
  private near(reach: number): Foe[] {
    return this.foes
      .filter((foe) => foe.reachable)
      .map((foe) => ({ foe, gap: dist(foe, this.player) }))
      .filter(({ foe, gap }) => gap < reach + foe.half * 0.5 && this.sees(this.player, foe))
      .sort((a, b) => a.gap - b.gap)
      .map(({ foe }) => foe);
  }

  /** What a button can do right now, which is all the button has to draw. */
  skillState(slot: SkillSlot): {
    skill: Skill;
    cooling: number;
    left: number | null;
    ready: boolean;
  } {
    const p = this.player;
    const skill = skillOf(this.hero, slot);
    const cooling = Math.max(0, (p.readyAt[slot] - this.now) / Math.max(1, skill.cooldownMs));
    const left = skill.effect.kind === 'heal' ? this.hero.heals : null;
    return { skill, cooling, left, ready: cooling === 0 && left !== 0 };
  }

  /**
   * A press. It finds its own foe, the nearest, so there is never a button that
   * says you need a target while something is hitting you.
   */
  press(slot: SkillSlot): boolean {
    const p = this.player;
    if (this.over || p.casting) return false;
    const { skill, ready } = this.skillState(slot);
    if (!ready) return false;
    const effect = skill.effect;
    if (effect.kind === 'heal' && this.hero.hp >= p.stats.maxHp) {
      this.say(p, 'Not hurt', 'dim');
      return false;
    }
    let foe: Foe | null = null;
    if (effect.kind === 'strike') {
      const picked =
        this.target?.reachable &&
        dist(this.target, p) < skill.range + 60 &&
        this.sees(p, this.target)
          ? this.target
          : null;
      foe = picked ?? this.near(skill.range + 60)[0] ?? null;
      if (!foe) {
        this.say(p, 'Nobody near', 'dim');
        return false;
      }
      this.target = foe;
      if (skill.lunge) this.lunge(foe);
    }
    if (skill.castMs > 0) {
      p.casting = { slot, ms: 0, of: skill.castMs, foe };
      if (foe) this.events.push({ kind: 'cast', toward: { x: foe.x, y: foe.y } });
    } else this.resolve(slot, foe);
    return true;
  }

  private lunge(foe: Foe): void {
    const p = this.player;
    const gap = dist(foe, p) - foe.half - 34;
    if (gap <= 8) return;
    const ms = gap > 190 ? 210 : 130;
    const angle = Math.atan2(foe.y - p.y, foe.x - p.x);
    p.push = {
      vx: (Math.cos(angle) * gap * 1000) / ms,
      vy: (Math.sin(angle) * gap * 1000) / ms,
      ms,
    };
    // In the air for a long one, and nothing on the ground can reach you there.
    if (gap > 190) p.safeMs = Math.max(p.safeMs, ms + 60);
  }

  private cast(ms: number): void {
    const p = this.player;
    const casting = p.casting;
    if (!casting) return;
    casting.ms += ms;
    if (casting.ms < casting.of) return;
    p.casting = null;
    this.resolve(casting.slot, casting.foe);
  }

  private resolve(slot: SkillSlot, foe: Foe | null): void {
    const p = this.player;
    const skill = skillOf(this.hero, slot);
    const effect = skill.effect;
    p.readyAt[slot] = this.now + skill.cooldownMs;
    switch (effect.kind) {
      case 'heal':
        this.hero.heals -= 1;
        this.mend(
          p.stats.maxHp *
            (p.suit === 'packed' ? p.stats.healShare : effect.share) *
            (this.twist.heals ?? 1),
        );
        return;
      case 'haste':
        p.hasteMs = effect.ms;
        p.looseMs = effect.loose ? effect.ms : 0;
        this.say(p, skill.name, 'reward');
        return;
      case 'shield':
        p.raise(effect.amount * this.shieldTimes, effect.ms, effect.bursts ?? 0);
        this.say(p, skill.name, 'skill');
        return;
      case 'dash': {
        const ms = 170;
        p.push = {
          vx: (p.facing.x * effect.length * 1000) / ms,
          vy: (p.facing.y * effect.length * 1000) / ms,
          ms,
        };
        p.safeMs = Math.max(p.safeMs, ms + 160);
        if (effect.hasteMs) p.hasteMs = Math.max(p.hasteMs, effect.hasteMs);
        if (effect.shield) p.raise(effect.shield * this.shieldTimes, 3500, 0);
        this.events.push({ kind: 'burst', at: { x: p.x, y: p.y }, r: 60, cold: true });
        return;
      }
      case 'shout':
        p.hasteMs = effect.ms;
        this.say(p, skill.name, 'reward');
        this.events.push({ kind: 'burst', at: { x: p.x, y: p.y }, r: effect.r, cold: false });
        for (const other of this.foes.filter(
          (o) => o.reachable && o.state !== 'rest' && dist(o, p) < effect.r + o.half,
        )) {
          this.stop(other);
          this.stagger(other, other.row.big ? 500 : 900);
          if (!other.row.boss) this.shove(other, p, other.row.big ? 60 : 130);
        }
        return;
      case 'strike':
        this.strike(skill, effect, foe);
    }
  }

  /** A shield is worth more as everything else grows. */
  private get shieldTimes(): number {
    return this.player.stats.maxHp / KIT[this.hero.classId].hp;
  }

  private strike(skill: Skill, effect: Extract<Effect, { kind: 'strike' }>, foe: Foe | null): void {
    const p = this.player;
    // The one it was meant for may have died on the way: take the next.
    const at = foe?.reachable ? foe : (this.near(skill.range + 60)[0] ?? null);
    if (!at && !effect.around) return;
    const to = at ? { x: at.x, y: at.y } : { x: p.x, y: p.y };
    let caught: Foe[];
    const up = this.foes.filter((other) => other.reachable);
    if (effect.around) {
      caught = up.filter((other) => dist(other, p) < effect.around! + other.half);
      this.flight(skill.look === 'swing' ? 'swing' : 'none', to);
      this.events.push({
        kind: 'burst',
        at: { x: p.x, y: p.y },
        r: effect.around,
        cold: skill.look === 'bolt',
      });
    } else if (effect.fan) {
      caught = this.near(skill.range + 60).slice(0, effect.fan);
      if (at && !caught.includes(at)) caught[Math.max(0, caught.length - 1)] = at;
      for (const other of caught) this.flight(skill.look, { x: other.x, y: other.y });
      // What has nobody to go to goes to the first.
      for (let i = caught.length; i < effect.fan && caught[0]; i += 1)
        if (i === 1) this.wound(caught[0], p.stats.power * effect.times * 0.45, true);
    } else if (effect.pierces) {
      const angle = Math.atan2(to.y - p.y, to.x - p.x);
      const lane: Shape = { kind: 'lane', x: p.x, y: p.y, angle, length: 460, width: 54 };
      caught = up.filter(
        (other) => other === at || (inside(lane, other, -other.half * 0.6) && this.sees(p, other)),
      );
      this.flight(skill.look, { x: p.x + Math.cos(angle) * 440, y: p.y + Math.sin(angle) * 440 });
      if (skill.look === 'swing') this.events.push({ kind: 'burst', at: to, r: 70, cold: false });
    } else if (effect.splash) {
      caught = up.filter((other) => other === at || dist(other, to) <= effect.splash! + other.half);
      this.flight(skill.look, to);
      this.events.push({ kind: 'burst', at: to, r: effect.splash, cold: false });
    } else {
      caught = at ? [at] : [];
      this.flight(skill.look, to);
    }
    for (const other of caught) {
      // Whoever it was aimed at takes the whole of it; a fireball's edge is worth half.
      const share = effect.splash && other !== at ? 0.6 : 1;
      this.wound(other, p.stats.power * effect.times * share, true);
      if (effect.opens && other.alive) {
        this.stop(other);
        this.stagger(other, other.row.boss ? effect.opens * 0.5 : effect.opens);
      }
      if (effect.slows) other.slowMs = Math.max(other.slowMs, effect.slows);
      if (p.arms === 'burning') this.ignite(other, p.stats.power * 1.1);
    }
    if (effect.burns)
      this.grounds.push({
        at: to,
        r: effect.splash ?? 100,
        until: this.now + effect.burns,
        power: p.stats.power * 0.42,
        nextAt: this.now + 450,
      });
  }

  private flight(look: Skill['look'] | 'none', to: Point): void {
    const from = { x: this.player.x, y: this.player.y };
    if (look === 'shot') this.events.push({ kind: 'shot', from, to });
    else if (look === 'bolt') this.events.push({ kind: 'bolt', from, to });
    else if (look === 'swing') this.events.push({ kind: 'swing', by: null, toward: to });
  }

  /** The weapon in hand, swinging by itself at whoever is in reach. */
  private swing(): void {
    const p = this.player;
    const kit = KIT[this.hero.classId];
    const reach = p.stats.reach;
    if (this.target && (!this.target.alive || dist(this.target, p) > reach + this.target.half + 90))
      this.target = null;
    if (p.casting || this.now < p.nextSwingAt) return;
    // A bow and a staff are used standing still, so every shot is a moment you
    // chose not to be moving. A sword swings on the move.
    if (kit.standToStrike && p.stillMs < 90 && p.looseMs <= 0) return;
    const inReach = (foe: Foe): boolean =>
      foe.reachable && dist(foe, p) <= reach + foe.half && this.sees(p, foe);
    const foe =
      this.target && inReach(this.target) ? this.target : this.near(reach + 60).find(inReach);
    if (!foe) return;
    this.target = foe;
    p.nextSwingAt = this.now + p.stats.swingMs * (p.hasteMs > 0 ? 0.5 : 1);
    this.flight(kit.strikes, { x: foe.x, y: foe.y });
    const power = p.stats.power;
    p.strikes += 1;
    const wave = p.arms === 'tidal' && p.strikes % TUNE.wave.every === 0;
    this.wound(foe, power * (wave ? 1 + TUNE.wave.adds : 1), wave);
    if (wave) {
      const { r, share } = TUNE.wave;
      this.events.push({ kind: 'burst', at: { x: foe.x, y: foe.y }, r, cold: true });
      for (const other of this.foes)
        if (other !== foe && other.reachable && dist(other, foe) < r + other.half)
          this.wound(other, power * share, true);
    }
    if (p.arms === 'splitting') {
      for (const other of this.foes)
        if (other !== foe && other.reachable && dist(other, foe) < 96 + other.half)
          this.wound(other, power * 0.6, false);
    }
  }

  private wound(foe: Foe, power: number, heavy: boolean): void {
    if (!foe.reachable) return;
    const p = this.player;
    const crit = this.rng() < p.stats.crit;
    const roll = 0.92 + this.rng() * 0.16;
    const open = foe.state === 'open';
    let times = roll * (crit ? p.stats.critTimes : 1);
    if (open) times *= p.arms === 'patient' ? 2 : TUNE.openTakes;
    else if (foe.row.shell) times *= foe.row.shell;
    if (p.arms === 'cruel') times *= 1 + 0.7 * (1 - this.hero.hp / p.stats.maxHp);
    if (p.arms === 'sudden' && foe.marks === 0) times *= 3;
    if (p.arms === 'mounting') times *= 1 + TUNE.mounts * Math.min(TUNE.mountsTo, foe.marks);
    foe.marks += 1;
    if (p.primed) {
      times *= 2;
      p.primed = false;
    }
    const amount = Math.max(1, Math.round(power * times));
    if (p.arms === 'chilling') foe.slowMs = Math.max(foe.slowMs, 1400);
    if (p.arms === 'bleeding') this.ignite(foe, p.stats.power * 0.55);
    this.take(foe, amount, heavy, crit);
  }

  /** Alight, or bleeding: so much more, over three seconds. */
  private ignite(foe: Foe, amount: number): void {
    if (!foe.alive) return;
    foe.burnOf = Math.max(foe.burnOf, amount / 6);
    foe.burnMs = 3000;
  }

  private take(foe: Foe, amount: number, heavy: boolean, crit: boolean): void {
    foe.hp = Math.max(0, foe.hp - amount);
    this.player.dealt += amount;
    this.events.push({
      kind: 'hit',
      foe,
      at: { x: foe.x, y: foe.y },
      amount,
      absorbed: 0,
      heavy,
      crit,
      shell: foe.row.shell !== undefined && foe.state !== 'open',
    });
    if (foe.state === 'rest') this.wake(foe);
    const next = STAGE_AT[foe.stage];
    if (foe.row.boss && next !== undefined && foe.hp <= foe.maxHp * next) {
      foe.hp = Math.max(foe.hp, Math.round(foe.maxHp * next));
      this.change(foe);
      return;
    }
    if (foe.hp === 0) this.fell(foe);
  }

  private fell(foe: Foe): void {
    foe.state = 'dead';
    foe.vx = foe.vy = 0;
    this.dangers = this.dangers.filter((danger) => danger.by !== foe || danger.keg);
    this.events.push({ kind: 'death', foe, at: { x: foe.x, y: foe.y } });
    if (this.target === foe) this.target = null;
    const p = this.player;
    if (p.arms === 'thirsty') this.mend(5);
    if (p.suit === 'eager') this.hurry(1000);
    if (foe !== this.boss) {
      if (p.arms === 'bursting') this.blast(foe);
      return;
    }
    // Whoever is left has nobody to be afraid of.
    for (const other of this.foes) {
      if (!other.alive || other.spare) continue;
      other.state = 'dead';
      this.events.push({ kind: 'death', foe: other, at: { x: other.x, y: other.y } });
    }
    this.dangers = [];
    if (this.options.last) this.end(true);
    else {
      this.sealed = false;
      this.bar(false);
      this.events.push({ kind: 'seal', shut: false });
    }
  }

  /** Whoever was near one that burst. One of them may go the same way. */
  private blast(from: Foe): void {
    this.events.push({ kind: 'burst', at: { x: from.x, y: from.y }, r: 110, cold: false });
    for (const foe of this.foes)
      if (foe !== from && foe.reachable && foe.state !== 'rest' && dist(foe, from) < 110 + foe.half)
        this.take(foe, Math.round(this.player.stats.power * 1.1), true, false);
  }

  /** Every button but the heal, this much nearer to ready. */
  private hurry(ms: number): void {
    for (const slot of SLOTS) if (slot !== 'heal') this.player.readyAt[slot] -= ms;
  }

  private mend(amount: number): void {
    const p = this.player;
    const healed = Math.min(amount, p.stats.maxHp - this.hero.hp);
    if (healed <= 0) return;
    this.hero.hp += healed;
    this.events.push({ kind: 'heal', at: { x: p.x, y: p.y }, amount: Math.round(healed) });
  }

  private hurt(power: number, heavy: boolean, name: string, by?: Foe): void {
    const p = this.player;
    if (this.over) return;
    if (p.safeMs > 0) return;
    if (heavy) p.safeMs = TUNE.hurtSafeMs;
    const amount = Math.max(
      1,
      Math.round(
        power *
          TUNE.hits *
          this.scaled.power *
          (this.twist.power ?? 1) *
          (0.93 + this.rng() * 0.14) *
          (1 - p.stats.guard),
      ),
    );
    const absorbed = Math.min(p.shield, amount);
    p.shield -= absorbed;
    if (absorbed > 0 && p.shield <= 0) this.flare();
    this.hero.hp = Math.max(0, this.hero.hp - (amount - absorbed));
    p.taken += amount - absorbed;
    this.events.push({
      kind: 'hit',
      foe: null,
      at: { x: p.x, y: p.y },
      amount,
      absorbed,
      heavy,
      crit: false,
      shell: false,
    });
    if (heavy && amount > absorbed && p.casting) {
      p.casting = null;
      this.say(p, 'Broken off!', 'dim');
    }
    if (this.hero.hp > 0) return;
    if (p.suit === 'stubborn' && !this.hero.spent) {
      this.hero.spent = true;
      this.hero.hp = Math.round(p.stats.maxHp * 0.25);
      p.safeMs = 1600;
      this.say(p, 'Not yet', 'reward');
      this.events.push({ kind: 'burst', at: { x: p.x, y: p.y }, r: 150, cold: true });
      return;
    }
    this.killer = by ? (name ? `${by.row.name}: ${name}` : by.row.name) : name;
    this.events.push({ kind: 'death', foe: null, at: { x: p.x, y: p.y } });
    this.end(false);
  }

  /** A shield with a flare in it, gone. */
  private flare(): void {
    const p = this.player;
    p.shieldGone = false;
    const times = p.bursts;
    p.bursts = 0;
    if (!times) return;
    this.events.push({ kind: 'burst', at: { x: p.x, y: p.y }, r: 150, cold: true });
    for (const foe of this.foes.filter(
      (other) => other.reachable && dist(other, p) < 150 + other.half,
    ))
      this.wound(foe, p.stats.power * times, true);
  }

  private end(won: boolean): void {
    this.over = won ? 'won' : 'fell';
    this.dangers = [];
    for (const foe of this.foes) foe.vx = foe.vy = 0;
    this.player.vx = this.player.vy = 0;
    this.player.casting = null;
    this.events.push({ kind: 'end', won });
  }

  private pickUp(): void {
    const p = this.player;
    for (const sack of this.sacks) {
      if (sack.taken || dist(sack, p) > 52) continue;
      sack.taken = true;
      this.hero.heals += 2;
      this.events.push({ kind: 'sack', at: { x: sack.x, y: sack.y } });
      this.say(p, `+2 ${skillOf(this.hero, 'heal').name}`, 'reward');
      this.mend(p.stats.maxHp * 0.25);
    }
  }

  /** The thing you are standing over, if there is one. */
  get underfoot(): FindSpot | null {
    let best: FindSpot | null = null;
    for (const spot of this.finds)
      if (
        dist(spot, this.player) < TUNE.takeReach &&
        (!best || dist(spot, this.player) < dist(best, this.player))
      )
        best = spot;
    return best;
  }

  /** Takes it and puts it on. Whatever it was lying beside is left. */
  takeFind(): Find | null {
    const spot = this.underfoot;
    if (!spot || this.over) return null;
    this.finds = [];
    wear(this.hero, spot.find);
    this.player.dress();
    this.events.push({ kind: 'took', find: spot.find });
    return spot.find;
  }

  // --- Ways in and out --------------------------------------------------------

  private roomOf(foe: Foe): Set<number> {
    const { grid } = this.world;
    const cols = grid[0]!.length;
    const gate = this.layout.gate;
    const shut = (c: number, r: number): boolean =>
      gate !== null &&
      (c + 0.5) * TILE_SIZE > gate.left &&
      (c + 0.5) * TILE_SIZE < gate.right &&
      (r + 0.5) * TILE_SIZE > gate.top &&
      (r + 0.5) * TILE_SIZE < gate.bottom;
    const seen = new Set<number>();
    const queue: [number, number][] = [
      [Math.floor(foe.x / TILE_SIZE), Math.floor(foe.y / TILE_SIZE)],
    ];
    while (queue.length > 0) {
      const [c, r] = queue.pop()!;
      const key = r * cols + c;
      if (
        seen.has(key) ||
        grid[r]?.[c] === undefined ||
        this.world.blockingTiles.has(grid[r]![c]!) ||
        shut(c, r)
      )
        continue;
      seen.add(key);
      queue.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
    }
    return seen;
  }

  private bar(shut: boolean): void {
    const gate = this.layout.gate;
    this.sight.blockers = shut && gate ? [gate] : [];
    this.world.blockers = [...this.layout.blockers, ...this.sight.blockers];
  }

  private doors(): void {
    const gate = this.layout.gate;
    if (!gate || !this.boss || this.met) return;
    if (this.sealed && this.keepersLeft === 0) {
      this.sealed = false;
      this.bar(false);
      this.events.push({ kind: 'seal', shut: false });
    }
    if (this.sealed) return;
    const p = this.player;
    const cols = this.world.grid[0]!.length;
    if (!this.chamber.has(Math.floor(p.y / TILE_SIZE) * cols + Math.floor(p.x / TILE_SIZE))) return;
    const clear = Math.max(gate.top - p.y, p.y - gate.bottom, gate.left - p.x, p.x - gate.right);
    if (clear < 24) return;
    this.met = true;
    this.metAt = this.now;
    this.sealed = true;
    this.bar(true);
    this.events.push({ kind: 'seal', shut: true });
    this.boss.guarded = false;
    this.wake(this.boss);
    this.boss.nextMoveAt = this.now + 1200;
    // Anybody left outside stays there.
    for (const foe of this.foes)
      if (foe !== this.boss && foe.alive && !foe.spare) foe.state = 'rest';
  }

  private leaving(ms: number): void {
    const p = this.player;
    const { x, y } = TUNE.exitHalf;
    const way = this.exits.find(({ at }) => Math.abs(p.x - at.x) < x && Math.abs(p.y - at.y) < y);
    if (!way || (this.boss && !this.cleared)) {
      this.slipping = null;
      return;
    }
    if (this.slipping?.index !== way.index) this.slipping = { index: way.index, ms: 0 };
    this.slipping.ms += ms;
    // Nobody after you: you just go. Otherwise you have to mean it.
    if (this.slipping.ms >= (this.quiet ? 60 : TUNE.slipMs)) {
      this.slipping = null;
      this.events.push({ kind: 'leave', index: way.index });
    }
  }

  // --- Them -------------------------------------------------------------------

  private wake(foe: Foe): void {
    if (foe.state !== 'rest') return;
    foe.state = 'chase';
    if (foe.row.big) this.events.push({ kind: 'met', foe });
    foe.nextMoveAt = this.now + 700 + this.rng() * 900;
    foe.nextSwingAt = this.now + 500;
    // What came together wakes together; in a dungeon, only whoever is close by.
    for (const other of this.foes) {
      if (other.state !== 'rest' || other.lot !== foe.lot || other === this.boss) continue;
      if (this.boss && (dist(other, foe) > 330 || !this.sees(foe, other))) continue;
      other.state = 'chase';
      if (other.row.big) this.events.push({ kind: 'met', foe: other });
      other.nextMoveAt = this.now + 1100 + this.rng() * 1800;
      other.nextSwingAt = this.now + 700;
    }
  }

  private think(foe: Foe, ms: number): void {
    const p = this.player;
    if (!foe.alive) {
      foe.deadForMs += ms;
      return;
    }
    if (foe.burnMs > 0) {
      foe.burnMs -= ms;
      foe.burnTick += ms;
      if (foe.burnTick >= 500) {
        foe.burnTick -= 500;
        if (foe.reachable) this.take(foe, Math.max(1, Math.round(foe.burnOf)), false, false);
        if (!foe.alive) return;
      }
      if (foe.burnMs <= 0) foe.burnOf = 0;
    }
    foe.slowMs = Math.max(0, foe.slowMs - ms);
    foe.leftMs -= ms;
    const gap = dist(foe, p);
    const speed =
      foe.row.speed *
      (foe.row.big ? 1 : TUNE.gait) *
      (foe.slowMs > 0 ? 0.55 : 1) *
      (!foe.row.salt && !foe.row.floats && this.tide?.over(foe) ? TIDE.wade : 1);
    switch (foe.state) {
      case 'rest':
        if (foe !== this.boss && gap < foe.row.notice && this.sees(foe, p)) this.wake(foe);
        return;
      case 'arrive':
        if (foe.leftMs <= 0) {
          foe.state = 'chase';
          foe.nextMoveAt = this.now + 500 + this.rng() * 1200;
          foe.nextSwingAt = this.now + 400;
        }
        return;
      case 'windup':
        foe.vx = foe.vy = 0;
        return;
      case 'open':
      case 'change':
        foe.vx = foe.vy = 0;
        if (foe.leftMs <= 0) {
          foe.state = 'chase';
          foe.nextMoveAt = Math.max(foe.nextMoveAt, this.now + 350);
        }
        return;
      case 'dash': {
        const before = { x: foe.x, y: foe.y };
        this.step(foe, foe.dash.vx, foe.dash.vy, ms);
        const went = dist(before, foe);
        const meant = (Math.hypot(foe.dash.vx, foe.dash.vy) * ms) / 1000;
        // Into a wall at full tilt: that is a long time sitting down.
        const wall = foe.dash.wall > 0 && meant > 2 && went < meant * 0.35;
        if (foe.leftMs > 0 && !wall) return;
        foe.vx = foe.vy = 0;
        const next = foe.dash.then;
        if (next && !wall) {
          foe.dash.then = null;
          next();
          return;
        }
        this.stagger(foe, wall ? Math.max(foe.dash.wall, foe.dash.open) : foe.dash.open);
        foe.pressing = false;
        foe.waitedFrom = this.now;
        foe.nextSwingAt = Math.max(foe.nextSwingAt, this.now + foe.leftMs + 500);
        return;
      }
      case 'under': {
        const away = Math.max(1, gap);
        // Quicker than it is on its feet, and it stops for nothing.
        if (gap > 14) {
          foe.vx = ((p.x - foe.x) / away) * 250;
          foe.vy = ((p.y - foe.y) / away) * 250;
          foe.x += (foe.vx * ms) / 1000;
          foe.y += (foe.vy * ms) / 1000;
        }
        if (foe.leftMs <= 0 || (gap < 30 && foe.leftMs < 1500)) foe.up?.();
        return;
      }
      case 'flee': {
        if (foe.leftMs <= 0) {
          foe.state = 'chase';
          return;
        }
        // Away, and round whatever it backs into.
        const base = Math.atan2(foe.y - p.y, foe.x - p.x);
        for (const off of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) {
          const a = base + off;
          if (
            isBlocked(this.world, {
              x: foe.x + Math.cos(a) * 34,
              y: foe.y + Math.sin(a) * 34,
              halfWidth: foe.half - 6,
              halfHeight: foe.half - 6,
            })
          )
            continue;
          this.step(foe, Math.cos(a) * speed * 1.05, Math.sin(a) * speed * 1.05, ms);
          return;
        }
        foe.vx = foe.vy = 0;
        return;
      }
      case 'chase': {
        if (
          this.now >= foe.nextMoveAt &&
          (foe.row.floats || this.sees(foe, p)) &&
          this.turnFor(foe) &&
          foe.row.moves(this, foe, gap)
        )
          return;
        if (foe.state !== 'chase') return;
        const sees = this.sees(foe, p);
        if (foe.row.reach > 0 && gap <= foe.row.reach && sees) {
          foe.vx = foe.vy = 0;
          foe.chase.hold();
          if (this.now >= foe.nextSwingAt && this.turnFor(foe)) this.jab(foe);
          return;
        }
        // Not its turn: it stands off, and gives ground if you come at it slowly.
        if (!foe.pressing && !foe.row.floats && sees && gap < TUNE.waitAt) {
          foe.chase.hold();
          if (gap > TUNE.waitAt - 45) foe.vx = foe.vy = 0;
          else {
            const away = Math.max(1, gap);
            this.step(
              foe,
              ((foe.x - p.x) / away) * speed * 0.55,
              ((foe.y - p.y) / away) * speed * 0.55,
              ms,
            );
          }
          return;
        }
        if (foe.row.floats) {
          const away = Math.max(1, gap);
          foe.vx = ((p.x - foe.x) / away) * speed;
          foe.vy = ((p.y - foe.y) / away) * speed;
          foe.x += (foe.vx * ms) / 1000;
          foe.y += (foe.vy * ms) / 1000;
          return;
        }
        const legs = foe.chase.legs(foe, p, this.world, speed, ms);
        const to = legs[0] ?? p;
        const away = Math.max(1, Math.hypot(to.x - foe.x, to.y - foe.y));
        this.step(foe, ((to.x - foe.x) / away) * speed, ((to.y - foe.y) / away) * speed, ms);
      }
    }
  }

  /** Who presses you and who waits. Whoever has just had a go stands off, if there is anybody to take over. */
  private takeTurns(): void {
    const up = this.foes.filter((foe) => foe.awake && !foe.row.big && !foe.row.floats);
    const most = this.foes.some((foe) => foe.row.big && foe.awake) ? TUNE.press - 1 : TUNE.press;
    let pressing = up.filter((foe) => foe.pressing).length;
    if (pressing >= most) return;
    const waiting = up
      .filter((foe) => !foe.pressing && foe.state === 'chase')
      .sort((a, b) => a.waitedFrom - b.waitedFrom || dist(a, this.player) - dist(b, this.player));
    for (const foe of waiting) {
      if (pressing >= most) return;
      foe.pressing = true;
      pressing += 1;
    }
  }

  /**
   * Whether it is this one's turn to start a blow. One at a time, with a breath
   * between them, and two only further on: a thing to read, and never a noise.
   */
  private turnFor(foe: Foe): boolean {
    if (foe.row.big) return true;
    const winding = this.foes.filter(
      (other) => other.state === 'windup' || other.state === 'under',
    ).length;
    const most = this.foes.some((other) => other.row.big && other.awake)
      ? 1
      : this.options.depth >= 5 || this.night >= 2
        ? 2
        : 1;
    if (winding < most && this.now >= this.quietUntil) return true;
    foe.nextMoveAt = Math.max(foe.nextMoveAt, this.now + 200 + this.rng() * 300);
    return false;
  }

  /** An ordinary swing, which is red on the ground first like everything else. */
  private jab(foe: Foe): void {
    const { ms, times, spread, past, every } = TUNE.jab;
    const { reach, swing, swingMs, jab } = foe.row;
    foe.nextSwingAt = this.now + swingMs * every * (foe.slowMs > 0 ? 1.4 : 1);
    foe.nextMoveAt = Math.max(foe.nextMoveAt, this.now + 1200);
    this.cone(foe, jab, {
      r: reach + past,
      spread,
      ms,
      power: swing * times,
      open: 700,
      jab: true,
    });
  }

  private step(foe: Foe, vx: number, vy: number, ms: number): void {
    foe.vx = vx;
    foe.vy = vy;
    const half = foe.half - 4;
    const to = moveWithCollision(
      { x: foe.x, y: foe.y, halfWidth: half, halfHeight: half },
      (vx * ms) / 1000,
      (vy * ms) / 1000,
      this.world,
    );
    foe.x = to.x;
    foe.y = to.y;
  }

  /** Nobody stands in anybody: they shuffle off each other, so a crowd is a crowd and not a stack. */
  private apart(ms: number): void {
    const up = this.foes.filter((foe) => foe.state === 'chase' || foe.state === 'flee');
    for (const foe of up) {
      let px = 0;
      let py = 0;
      for (const other of this.foes) {
        if (other === foe || !other.alive || other.state === 'under') continue;
        const want = (foe.half + other.half) * 1.05;
        const dx = foe.x - other.x;
        const dy = foe.y - other.y;
        const gap = Math.hypot(dx, dy);
        if (gap >= want) continue;
        const share = (want - gap) / want;
        const a = gap > 1 ? Math.atan2(dy, dx) : this.rng() * Math.PI * 2;
        px += Math.cos(a) * share;
        py += Math.sin(a) * share;
      }
      if (!px && !py) continue;
      const half = foe.half - 4;
      const to = moveWithCollision(
        { x: foe.x, y: foe.y, halfWidth: half, halfHeight: half },
        (px * 170 * ms) / 1000,
        (py * 170 * ms) / 1000,
        this.world,
      );
      foe.x = to.x;
      foe.y = to.y;
    }
  }

  // --- What a foe can do, for foes.ts to choose from ---------------------------

  private threaten(
    foe: Foe,
    name: string,
    shape: Shape,
    ms: number,
    power: number,
    rest: Partial<Danger> = {},
  ): void {
    const fills = ms * this.scaled.haste * (foe.row.big ? 1 : TUNE.slower);
    this.dangers.push({
      shape,
      bornAt: this.now,
      landsAt: this.now + fills,
      power,
      name,
      by: foe,
      placed: false,
      ...rest,
    });
  }

  private shout(foe: Foe, name: string, light = false): void {
    this.quietUntil = this.now + TUNE.breathMs;
    this.events.push({ kind: 'wind-up', by: foe, name, light });
  }

  /** Off balance for so long, or straight back to it. */
  private stagger(foe: Foe, ms: number): void {
    if (ms <= 0) {
      foe.state = 'chase';
      return;
    }
    foe.state = 'open';
    foe.leftMs = ms;
    foe.vx = foe.vy = 0;
    this.events.push({ kind: 'open', by: foe });
  }

  /** After a blow of its own: a moment if it caught you, and a good long one if it did not. */
  private spent(foe: Foe, ms: number, struck: boolean): void {
    this.stagger(foe, this.opening(foe, ms, struck));
    foe.pressing = false;
    foe.waitedFrom = this.now;
    foe.nextSwingAt = Math.max(foe.nextSwingAt, this.now + foe.leftMs + 500);
  }

  private opening(foe: Foe, ms: number, struck: boolean): number {
    const { struck: hit, missed, least, bigMissed, bigLeast } = TUNE.opens;
    if (foe.row.big) return struck ? ms : Math.max(bigLeast, ms * bigMissed);
    return struck ? ms * hit : Math.max(least, ms * missed);
  }

  /** Whatever it was starting, it is not now. */
  private stop(foe: Foe): void {
    this.dangers = this.dangers.filter((danger) => danger.by !== foe || danger.placed);
    this.later = this.later.filter((job) => job.by !== foe);
    foe.dash.then = null;
  }

  private shove(foe: Foe, from: Point, by: number): void {
    const a = Math.atan2(foe.y - from.y, foe.x - from.x);
    const half = foe.half - 4;
    const to = moveWithCollision(
      { x: foe.x, y: foe.y, halfWidth: half, halfHeight: half },
      Math.cos(a) * by,
      Math.sin(a) * by,
      this.world,
    );
    foe.x = to.x;
    foe.y = to.y;
  }

  ring(
    foe: Foe,
    name: string,
    move: { r: number; ms: number; power: number; open: number; gone?: boolean },
  ): void {
    foe.state = 'windup';
    this.shout(foe, name);
    this.threaten(foe, name, { kind: 'ring', x: foe.x, y: foe.y, r: move.r }, move.ms, move.power, {
      then: (struck) => {
        if (move.gone) {
          foe.gone = true;
          foe.state = 'dead';
          foe.deadForMs = 1e6;
        } else this.spent(foe, move.open, struck);
      },
    });
  }

  /** A swing let out, and let out again: each ring is wider than the last, so one step back is not enough. */
  swell(
    foe: Foe,
    name: string,
    move: { r: readonly number[]; ms: number; power: number; open: number },
  ): void {
    const [r, ...wider] = move.r;
    foe.state = 'windup';
    this.shout(foe, name);
    this.threaten(foe, name, { kind: 'ring', x: foe.x, y: foe.y, r: r! }, move.ms, move.power, {
      then: (struck) => {
        this.events.push({
          kind: 'swing',
          by: foe,
          toward: { x: this.player.x, y: this.player.y },
        });
        if (wider.length > 0) this.swell(foe, name, { ...move, r: wider });
        else this.spent(foe, move.open, struck);
      },
    });
  }

  /** Out, and then everywhere but beside it. */
  hollow(
    foe: Foe,
    first: string,
    second: string,
    out: { r: number; ms: number; power: number },
    back: { inner: number; r: number; ms: number; power: number },
  ): void {
    foe.state = 'windup';
    this.shout(foe, first);
    this.threaten(foe, first, { kind: 'ring', x: foe.x, y: foe.y, r: out.r }, out.ms, out.power, {
      then: () => {
        this.shout(foe, second);
        this.threaten(
          foe,
          second,
          { kind: 'hollow', x: foe.x, y: foe.y, inner: back.inner, r: back.r },
          back.ms,
          back.power,
          { then: (struck) => this.spent(foe, 0, struck) },
        );
      },
    });
  }

  cone(
    foe: Foe,
    name: string,
    move: { r: number; spread: number; ms: number; power: number; open: number; jab?: boolean },
  ): void {
    foe.state = 'windup';
    this.shout(foe, name, move.jab);
    const p = this.player;
    this.threaten(
      foe,
      name,
      {
        kind: 'cone',
        x: foe.x,
        y: foe.y,
        angle: Math.atan2(p.y - foe.y, p.x - foe.x),
        spread: move.spread,
        r: move.r,
      },
      move.ms,
      move.power,
      {
        light: move.jab,
        then: (struck) => {
          this.events.push({ kind: 'swing', by: foe, toward: { x: p.x, y: p.y } });
          this.spent(foe, move.open, struck);
          if (move.jab && p.suit === 'thorned' && struck && foe.alive)
            this.take(foe, Math.round(p.stats.power * 1.2), false, false);
        },
      },
    );
  }

  /** One line out from it, or several fanned: a thrust, or a handful of knives. */
  lanes(
    foe: Foe,
    name: string,
    move: {
      length: number;
      width: number;
      count: number;
      fan: number;
      ms: number;
      power: number;
      open?: number;
      thrown?: 'knife';
    },
  ): void {
    foe.state = 'windup';
    this.shout(foe, name);
    const p = this.player;
    const middle = Math.atan2(p.y - foe.y, p.x - foe.x);
    for (let i = 0; i < move.count; i += 1) {
      const angle = middle + (move.count > 1 ? (i / (move.count - 1) - 0.5) * move.fan : 0);
      this.threaten(
        foe,
        name,
        { kind: 'lane', x: foe.x, y: foe.y, angle, length: move.length, width: move.width },
        move.ms,
        move.power,
        {
          then: (struck) => {
            const to = {
              x: foe.x + Math.cos(angle) * move.length,
              y: foe.y + Math.sin(angle) * move.length,
            };
            if (move.thrown)
              this.events.push({
                kind: 'thrown',
                what: move.thrown,
                from: { x: foe.x, y: foe.y },
                to,
              });
            if (i > 0) return;
            this.events.push({ kind: 'swing', by: foe, toward: { x: p.x, y: p.y } });
            this.spent(foe, move.open ?? 0, struck);
          },
        },
      );
    }
  }

  /** Down a line itself, and off balance at the end of it. */
  rush(
    foe: Foe,
    name: string,
    move: { length: number; width: number; ms: number; power: number; open: number; wall?: number },
    then: (() => void) | null = null,
  ): void {
    const p = this.player;
    foe.state = 'windup';
    this.shout(foe, name);
    const angle = Math.atan2(p.y - foe.y, p.x - foe.x);
    this.threaten(
      foe,
      name,
      { kind: 'lane', x: foe.x, y: foe.y, angle, length: move.length, width: move.width },
      move.ms,
      move.power,
      {
        then: (struck) => {
          const ms = 120 + move.length * 0.22;
          foe.state = 'dash';
          foe.leftMs = ms;
          const speed = ((move.length - foe.half) * 1000) / ms;
          foe.dash = {
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            open: this.opening(foe, move.open, struck),
            wall: move.wall ?? 0,
            then,
          };
        },
      },
    );
  }

  /** A rush, and another off the end of it, each quicker than the last. */
  chain(
    foe: Foe,
    name: string,
    move: Parameters<Sim['rush']>[2],
    times: number,
    quicker: number,
  ): void {
    const next =
      times > 1
        ? (): void => this.chain(foe, name, { ...move, ms: move.ms * quicker }, times - 1, quicker)
        : null;
    this.rush(foe, name, move, next);
  }

  /** Something thrown to come down where you are, or several, following you or scattered round. */
  lob(
    foe: Foe,
    name: string,
    move: {
      r: number;
      ms: number;
      power: number;
      count: number;
      apart: number;
      spread: number;
      look: ThrownLook;
      slows?: number;
      /** In a line through where you were, this far apart, and not after you. */
      row?: number;
      /** How long somebody big stands there with nothing left to throw, after the last. */
      open?: number;
    },
  ): void {
    this.shout(foe, name);
    this.events.push({ kind: 'swing', by: foe, toward: { x: this.player.x, y: this.player.y } });
    if (!foe.row.big) foe.state = 'windup';
    const turnBy = this.rng() * Math.PI * 2;
    const was = { x: this.player.x, y: this.player.y };
    for (let i = 0; i < move.count; i += 1) {
      const drop = (): void => {
        const p = this.player;
        const a = turnBy + (i / move.count) * Math.PI * 2;
        const off = move.spread && i > 0 ? move.spread : 0;
        const along = move.row ? (i - (move.count - 1) / 2) * move.row : 0;
        const at = move.row
          ? { x: was.x + Math.cos(turnBy) * along, y: was.y + Math.sin(turnBy) * along }
          : { x: p.x + Math.cos(a) * off, y: p.y + Math.sin(a) * off };
        // Shot comes in over everybody's heads, from somewhere behind him.
        const from =
          move.look === 'ball' ? { x: at.x + 60, y: at.y - 620 } : { x: foe.x, y: foe.y };
        this.threaten(foe, name, { kind: 'ring', ...at, r: move.r }, move.ms, move.power, {
          placed: true,
          keg: move.look === 'keg',
          slows: move.slows,
          thrown: { from, look: move.look },
          // Whoever threw it stands and watches it come down, unless they are somebody.
          then: (struck) => {
            if (i < move.count - 1) return;
            if (foe.state === 'windup') this.spent(foe, 450, struck);
            else if (move.open && foe.alive && foe.state === 'chase')
              this.spent(foe, move.open, struck);
          },
        });
      };
      if (i === 0 || move.apart === 0) drop();
      else this.later.push({ at: this.now + i * move.apart, by: foe, run: drop });
    }
  }

  /** Something lit, put down where it stands, and walked away from. */
  leave(foe: Foe, name: string, move: { r: number; ms: number; power: number }): void {
    this.shout(foe, name);
    this.threaten(foe, name, { kind: 'ring', x: foe.x, y: foe.y, r: move.r }, move.ms, move.power, {
      placed: true,
      keg: true,
      thrown: { from: { x: foe.x, y: foe.y }, look: 'keg' },
    });
    foe.state = 'flee';
    foe.leftMs = 1100;
  }

  /** Under the ground, after you, and up through it. */
  sink(
    foe: Foe,
    move: { r: number; ms: number; power: number; open: number; under: number },
  ): void {
    foe.state = 'under';
    foe.leftMs = move.under;
    foe.slowMs = 0;
    if (this.target === foe) this.target = null;
    this.events.push({ kind: 'splash', at: { x: foe.x, y: foe.y } });
    foe.up = () => {
      foe.up = null;
      foe.state = 'windup';
      foe.vx = foe.vy = 0;
      // Never up through a wall.
      const here = { x: foe.x, y: foe.y, halfWidth: foe.half - 4, halfHeight: foe.half - 4 };
      if (isBlocked(this.world, here)) {
        const p = this.player;
        foe.x = p.x;
        foe.y = p.y;
      }
      this.shout(foe, 'Under You');
      this.threaten(
        foe,
        'Under You',
        { kind: 'ring', x: foe.x, y: foe.y, r: move.r },
        move.ms,
        move.power,
        {
          placed: true,
          then: (struck) => {
            this.events.push({ kind: 'splash', at: { x: foe.x, y: foe.y } });
            this.spent(foe, move.open, struck);
          },
        },
      );
    };
  }

  /** Whether it is out of sight under the ground, warning or no. */
  hidden(foe: Foe): boolean {
    return (
      foe.state === 'under' ||
      (foe.state === 'windup' &&
        this.dangers.some((danger) => danger.by === foe && danger.name === 'Under You'))
    );
  }

  flee(foe: Foe, ms: number): void {
    foe.state = 'flee';
    foe.leftMs = ms;
    foe.nextMoveAt = this.now + ms + 400;
    this.say(foe, 'Not fair!', 'dim');
  }

  /** Calls for more. */
  call(foe: Foe, name: string, kinds: readonly FoeKind[]): void {
    this.shout(foe, name);
    kinds.forEach((kind, i) => {
      const a = (i / kinds.length) * Math.PI * 2 + 0.6;
      let at = { x: foe.x + Math.cos(a) * 170, y: foe.y + Math.sin(a) * 130 };
      if (isBlocked(this.world, { ...at, halfWidth: 26, halfHeight: 26 }))
        at = { x: foe.x, y: foe.y };
      const more = this.add(kind, at, foe.lot);
      more.state = 'arrive';
      more.leftMs = 700 + i * 180;
      this.events.push({ kind: 'arrive', at, first: i === 0 });
    });
  }

  // --- What lands ---------------------------------------------------------------

  private land(): void {
    const due = this.dangers.filter((danger) => danger.landsAt <= this.now);
    if (due.length === 0) return;
    this.dangers = this.dangers.filter((danger) => danger.landsAt > this.now);
    const clean = new Set<string>();
    for (const danger of due) {
      if ((!danger.by.alive && !danger.keg) || this.over) continue;
      const p = this.player;
      const { shape } = danger;
      const seen = danger.placed || this.sees(danger.by, p) || dist(danger.by, p) < 60;
      const struck = seen && inside(shape, p, TUNE.grace);
      this.events.push({ kind: 'land', shape, struck, keg: danger.keg ?? false });
      if (struck) {
        const safe = p.safeMs > 0;
        this.hurt(danger.power, !danger.light, danger.name, danger.by);
        if (!safe) {
          p.caught += 1;
          if (danger.slows) p.slowMs = Math.max(p.slowMs, danger.slows);
        }
      } else if (inside(shape, p, -120)) {
        // Near enough to have mattered. Three knives stepped round is one thing dodged.
        clean.add(danger.name);
      }
      if (danger.keg) {
        for (const foe of this.foes) {
          if (!foe.reachable || !inside(shape, foe, -foe.half * 0.4)) continue;
          this.take(
            foe,
            Math.round(this.player.stats.power * (foe.row.boss ? 2 : 3.2)),
            true,
            false,
          );
          if (foe.alive && foe.state !== 'change') {
            this.stop(foe);
            this.stagger(foe, 1500);
          }
        }
      }
      if (danger.by.alive && danger.by.state !== 'change') danger.then?.(struck);
    }
    if (clean.size > 0 && !this.over) this.dodged(clean.size);
  }

  private dodged(times: number): void {
    const p = this.player;
    p.dodged += times;
    this.events.push({ kind: 'missed', at: { x: p.x, y: p.y } });
    if (p.suit === 'nimble') p.primed = true;
    if (p.suit === 'ready') this.hurry(1300);
    if (p.suit === 'wary') this.mend(4);
  }

  /** Ground you have set alight. */
  private burn(): void {
    this.grounds = this.grounds.filter((ground) => ground.until > this.now);
    for (const ground of this.grounds) {
      if (this.now < ground.nextAt) continue;
      ground.nextAt = this.now + 450;
      for (const foe of this.foes)
        if (foe.reachable && dist(foe, ground.at) < ground.r + foe.half * 0.5)
          this.take(
            foe,
            Math.max(1, Math.round(ground.power * (foe.row.shell ?? 1))),
            false,
            false,
          );
    }
  }

  /** A third of him gone: he throws you off and starts again, worse. */
  private change(foe: Foe): void {
    foe.stage += 1;
    this.stop(foe);
    foe.state = 'change';
    foe.leftMs = 1500;
    foe.lastMove = '';
    foe.vx = foe.vy = 0;
    foe.burnMs = 0;
    foe.nextMoveAt = this.now + 1900;
    this.dangers = this.dangers.filter((danger) => danger.by !== foe);
    const p = this.player;
    const angle = Math.atan2(p.y - foe.y, p.x - foe.x);
    const gap = dist(p, foe);
    if (gap < 240)
      p.push = {
        vx: (Math.cos(angle) * (240 - gap) * 1000) / 220,
        vy: (Math.sin(angle) * (240 - gap) * 1000) / 220,
        ms: 220,
      };
    p.safeMs = 900;
    this.events.push({ kind: 'stage', by: foe });
    // He sends for it, and it comes.
    this.tide?.hurry(this.now + 1700);
    if (foe.kind === 'hollis' && foe.stage === 2)
      this.later.push({
        at: this.now + 900,
        by: null,
        run: () =>
          foe.alive &&
          this.call(foe, 'To me!', this.night >= 3 ? ['rag', 'rag', 'rag'] : ['rag', 'rag']),
      });
  }

  private say(at: Point, text: string, tone: 'reward' | 'skill' | 'dim' | 'heal'): void {
    this.events.push({ kind: 'say', at: { x: at.x, y: at.y }, text, tone });
  }
}

export class Player {
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  facing: Point = { x: 0, y: -1 };
  stats: Stats;
  arms: ArmsTrick;
  suit: SuitTrick;
  shield = 0;
  shieldMs = 0;
  /** What a shield does when it goes, in blows; and that it just did. */
  bursts = 0;
  shieldGone = false;
  hasteMs = 0;
  /** Shooting while walking. */
  looseMs = 0;
  safeMs = 0;
  slowMs = 0;
  stillMs = 0;
  nextSwingAt = 0;
  /** How many times the weapon has swung here. */
  strikes = 0;
  /** The next blow lands double. */
  primed = false;
  dealt = 0;
  taken = 0;
  dodged = 0;
  caught = 0;
  push = { vx: 0, vy: 0, ms: 0 };
  casting: { slot: SkillSlot; ms: number; of: number; foe: Foe | null } | null = null;
  readonly readyAt: Record<SkillSlot, number> = { main: 0, power: 0, buff: 0, heal: 0 };

  private readonly hero: Hero;

  constructor(hero: Hero, at: Point) {
    this.hero = hero;
    this.x = at.x;
    this.y = at.y;
    this.stats = stats(hero);
    this.arms = ARMS[hero.arms.id].trick;
    this.suit = SUITS[hero.suit.id].trick;
    if (this.suit === 'warded') this.raise(22, 1e9, 0);
  }

  /** Something new on: every number again. */
  dress(): void {
    this.stats = stats(this.hero);
    this.arms = ARMS[this.hero.arms.id].trick;
    this.suit = SUITS[this.hero.suit.id].trick;
  }

  raise(amount: number, ms: number, bursts: number): void {
    this.shield = Math.max(this.shield, Math.round(amount));
    this.shieldMs = ms;
    this.bursts = bursts;
  }

  tick(ms: number): void {
    this.hasteMs = Math.max(0, this.hasteMs - ms);
    this.looseMs = Math.max(0, this.looseMs - ms);
    this.safeMs = Math.max(0, this.safeMs - ms);
    this.slowMs = Math.max(0, this.slowMs - ms);
    if (this.shieldMs > 0) {
      this.shieldMs = Math.max(0, this.shieldMs - ms);
      if (this.shieldMs === 0) {
        if (this.shield > 0) this.shieldGone = true;
        this.shield = 0;
      }
    }
  }
}
