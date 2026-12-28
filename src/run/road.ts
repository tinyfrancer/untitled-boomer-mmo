import type { FoeKind } from './foes';
import type { FindKind, Hero, ThingId } from './gear';
import type { PlaceId } from './layouts';
import { TWISTS, type Twist, type TwistId } from './twists';

/**
 * The shape of a run: three places on the road, the Cellar or the Grotto, a
 * night's rest at Greyford, three more, the Barrow. Between any two you are
 * shown two ways on and what each has, and walk down the one you want.
 */
export type RegionId =
  'strand' | 'cut' | 'road' | 'mill' | 'fen' | 'deep' | 'cellar' | 'grotto' | 'greyford' | 'barrow';

/** Who comes, in the order they come: each lot turns up as the last runs out. */
export type Lots = readonly (readonly FoeKind[])[];

export interface Region {
  name: string;
  places: readonly PlaceId[];
  /** Who is there, by how far along the act. */
  fights: readonly Lots[];
  /** Who the skull on the signpost is. */
  big?: Lots;
}

export const REGIONS: Record<RegionId, Region> = {
  strand: {
    name: 'Candle Strand',
    places: ['strand-1', 'strand-2', 'strand-3'],
    fights: [
      [
        ['crab', 'rat'],
        ['crab', 'rat'],
      ],
      [
        ['crab', 'rag'],
        ['crab', 'rat'],
        ['crab', 'rag'],
      ],
      [
        ['crab', 'rag'],
        ['crab', 'crab'],
        ['crab', 'rag', 'rat'],
      ],
    ],
    big: [['big-crab'], ['crab', 'rat'], ['crab', 'rag']],
  },
  cut: {
    name: 'The New Cut',
    places: ['cut-1', 'cut-2', 'cut-3'],
    fights: [
      [
        ['rat', 'rat'],
        ['rat', 'rat', 'rat'],
      ],
      [
        ['rat', 'rat', 'rat'],
        ['rag', 'rat'],
        ['rat', 'rat', 'rat'],
      ],
      [
        ['rag', 'rat', 'rat'],
        ['rag', 'rag'],
        ['rag', 'rat', 'rat'],
      ],
    ],
    big: [['big-rat'], ['rat', 'rat', 'rat'], ['rag', 'rat']],
  },
  road: {
    name: 'The East Road',
    places: ['road-1', 'road-2', 'road-3'],
    fights: [
      [['rag'], ['rag', 'rat']],
      [
        ['rag', 'rag'],
        ['rag', 'rat'],
        ['rag', 'rag'],
      ],
      [
        ['rag', 'rag'],
        ['rag', 'rag', 'rat'],
        ['rag', 'rag'],
      ],
    ],
    big: [['big-rag'], ['rag', 'rat'], ['rag', 'rag']],
  },
  mill: {
    name: 'Old Mill Road',
    places: ['mill-1', 'mill-2', 'mill-3'],
    fights: [
      [
        ['goblin', 'goblin'],
        ['goblin', 'goblin'],
        ['goblin', 'goblin', 'goblin'],
      ],
      [
        ['goblin', 'goblin', 'goblin'],
        ['goblin', 'goblin', 'rag'],
        ['goblin', 'goblin', 'goblin'],
      ],
      [
        ['goblin', 'goblin', 'goblin'],
        ['goblin', 'goblin', 'goblin'],
        ['goblin', 'goblin', 'goblin'],
        ['goblin', 'goblin'],
      ],
    ],
    big: [
      ['big-goblin', 'goblin'],
      ['goblin', 'goblin'],
      ['goblin', 'goblin', 'goblin'],
    ],
  },
  fen: {
    name: 'Blackwater Fen',
    places: ['fen-1', 'fen-2', 'fen-3'],
    fights: [
      [['lurker'], ['raider', 'wisp'], ['lurker', 'raider']],
      [
        ['raider', 'wisp'],
        ['lurker', 'raider'],
        ['raider', 'raider', 'wisp'],
      ],
      [
        ['raider', 'raider'],
        ['raider', 'lurker', 'wisp'],
        ['lurker', 'raider', 'wisp'],
      ],
    ],
    big: [['big-lurker'], ['raider', 'wisp'], ['raider', 'lurker']],
  },
  deep: {
    name: 'The Deep Cut',
    places: ['deep-1', 'deep-2', 'deep-3'],
    fights: [
      [['miner'], ['crawler', 'miner'], ['miner', 'miner']],
      [
        ['miner', 'crawler'],
        ['miner', 'miner'],
        ['crawler', 'miner'],
      ],
      [
        ['miner', 'crawler'],
        ['crawler', 'miner'],
        ['miner', 'miner', 'crawler'],
      ],
    ],
    big: [['big-crawler'], ['miner', 'miner'], ['miner', 'crawler']],
  },
  cellar: { name: "The Cutthroat's Cellar", places: ['cellar'], fights: [] },
  grotto: { name: "Brinebeard's Grotto", places: ['grotto'], fights: [] },
  greyford: { name: 'Greyford', places: ['greyford'], fights: [] },
  barrow: { name: 'The Sunken Barrow', places: ['barrow'], fights: [] },
};

const NEAR: readonly RegionId[] = ['strand', 'cut', 'road'];
const FAR: readonly RegionId[] = ['mill', 'fen', 'deep'];

/** Half way: down one of the two dungeons on this side of Greyford. */
export const CELLAR_STEP = 3;
export const REST_STEP = 4;
export const BARROW_STEP = 8;
export const STEPS = 9;

/** One place on the way, and what it is worth to whoever clears it. */
export interface Stop {
  step: number;
  region: RegionId;
  place: PlaceId;
  /** The skull: somebody big, and better things for it. */
  hard: boolean;
  find: FindKind | null;
}

/** How hard a step is, counted in fights rather than stops: the rest is not one. */
export const depthOf = (step: number): number => (step > REST_STEP ? step - 1 : step);

export interface Run {
  v: 1;
  seed: number;
  /** How many times harder than the first night. */
  night: number;
  hero: Hero;
  stop: Stop;
  /** Every place so far, for the wall and so none comes up twice. */
  been: PlaceId[];
  finds: FindKind[];
  ms: number;
  felled: number;
  dodged: number;
  caught: number;
  /** What nights won before it set out had put on the road, so the dice deal the same twice. */
  open: ThingId[];
  /** Everything worn so far, for the book. */
  worn: ThingId[];
  /** The one thing harder it went out with, if it asked for one. */
  twist?: TwistId;
  /** The date whose road it is, if it is a day's road (`daily.ts`). */
  day?: number;
}

export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A die for one purpose at one step, so opening the game again deals the same place. */
export const dieFor = (run: Pick<Run, 'seed'>, step: number, what: number): (() => number) => {
  const die = seeded(run.seed ^ Math.imul(step + 1, 0x9e3779b1) ^ Math.imul(what + 1, 0x85ebca6b));
  die();
  return die;
};

const pick = <T>(from: readonly T[], rng: () => number): T =>
  from[Math.floor(rng() * from.length)]!;

function stopAt(
  step: number,
  region: RegionId,
  been: readonly PlaceId[],
  hard: boolean,
  find: FindKind | null,
  rng: () => number,
): Stop {
  const fresh = REGIONS[region].places.filter((place) => !been.includes(place));
  return {
    step,
    region,
    place: pick(fresh.length ? fresh : REGIONS[region].places, rng),
    hard,
    find,
  };
}

/** Where a run starts: the first way out of town, and always something to fight with at the end of it. */
export function firstStop(seed: number): Stop {
  const rng = dieFor({ seed }, 0, 0);
  return stopAt(0, pick(NEAR, rng), [], false, rng() < 0.5 ? 'arms' : 'lesson', rng);
}

/** The ways on from here. */
export function waysOn(
  run: Pick<Run, 'seed' | 'stop' | 'been' | 'finds' | 'night' | 'twist'>,
): Stop[] {
  const step = run.stop.step + 1;
  if (step >= STEPS) return [];
  const rng = dieFor(run, step, 0);
  if (step === CELLAR_STEP) {
    const both = (['cellar', 'grotto'] as const).map((region) =>
      stopAt(step, region, [], false, null, rng),
    );
    return rng() < 0.5 ? both : both.reverse();
  }
  if (step === REST_STEP) return [stopAt(step, 'greyford', [], false, null, rng)];
  if (step === BARROW_STEP) return [stopAt(step, 'barrow', [], false, null, rng)];
  const act = step < CELLAR_STEP ? NEAR : FAR;
  const regions = [...act];
  // Two different lands, and not only the one you are standing in.
  const first = regions.splice(Math.floor(rng() * regions.length), 1)[0]!;
  const second = pick(regions, rng);
  // Two different things to want, and seldom the one you were just given.
  const kinds: FindKind[] = ['arms', 'suit', 'lesson', 'mend'];
  const last = run.finds[run.finds.length - 1];
  const wanted = kinds.filter(
    (kind) => kind !== last && !(kind === 'mend' && step === REST_STEP + 1),
  );
  const one = wanted.splice(Math.floor(rng() * wanted.length), 1)[0]!;
  const two = wanted[Math.floor(rng() * wanted.length)]!;
  const every = run.night >= 5 || (run.twist ? (TWISTS[run.twist] as Twist).skulls : false);
  const skull = step === 1 ? -1 : rng() < 0.75 ? (rng() < 0.5 ? 0 : 1) : -1;
  return [
    stopAt(step, first, run.been, (every || skull === 0) && one !== 'mend', one, rng),
    stopAt(step, second, run.been, (every || skull === 1) && two !== 'mend', two, rng),
  ];
}

/** Who is waiting at a stop, in the lots they come in. */
export function comers(stop: Stop, night: number, twist?: TwistId): FoeKind[][] {
  const region = REGIONS[stop.region];
  const along = stop.step < CELLAR_STEP ? stop.step : stop.step - REST_STEP - 1;
  const set = stop.hard && region.big ? region.big : (region.fights[along] ?? []);
  // From the second night there is one more in the last lot of them. A
  // skull is more enough, until the last night.
  const more = night >= 1 && (!stop.hard || night === 5) ? 1 : 0;
  // Bad Company is one more in every lot of them, and never two of the big one.
  const company = stop.hard && twist && (TWISTS[twist] as Twist).skulls;
  return set.map((lot, i) => [
    ...lot,
    ...(company ? [(set[i + 1] ?? lot).at(-1)!] : []),
    ...(more && i === set.length - 1 ? [lot.at(-1)!] : []),
  ]);
}
