import type { ClassId } from '../types/ids';
import {
  KIT,
  LESSONS,
  LESSON_IDS,
  type LessonId,
  type LessonSlot,
  type Skill,
  type SkillSlot,
} from './kit';

/**
 * What the road has lying on it. A thing found is a number that says how deep it
 * was found, and one trick, and the trick is the reason to want it: no two
 * weapons in a class are told apart by their number alone.
 */
export const ARMS_TRICKS = {
  none: '',
  quick: 'Strikes a third faster.',
  keen: 'One blow in three lands twice as hard.',
  burning: 'Your buttons set them alight.',
  bleeding: 'Every blow leaves them bleeding.',
  chilling: 'Every blow slows them.',
  thirsty: 'Whoever you put down gives you 5 health.',
  long: 'Reaches a third further.',
  splitting: 'Every blow catches whoever stands beside them.',
  patient: 'Hits twice as hard while they are off balance.',
  cruel: 'Hits harder the more you are hurt.',
  bursting: 'Whoever you put down bursts, and hurts whoever is near.',
  mounting: 'Every blow on the same one lands harder than the last.',
  sudden: 'Your first blow on anybody lands three times as hard.',
  tidal: 'Every fifth strike breaks like a wave, over everyone around them.',
} as const;
export type ArmsTrick = keyof typeof ARMS_TRICKS;

export const SUIT_TRICKS = {
  none: '',
  warded: 'Soaks the first 22 of every fight.',
  light: 'You walk a sixth faster.',
  thorned: 'Whoever strikes you takes some of it back.',
  nimble: 'Step clear of the red and your next blow lands double.',
  ready: 'Step clear of the red and your buttons come back sooner.',
  stubborn: 'Once, the blow that should end you leaves you standing.',
  hale: '30 more health.',
  packed: 'Holds two more heals, and they mend more.',
  eager: 'Whoever you put down brings your buttons back sooner.',
  wary: 'Step clear of the red and it gives you 4 health.',
} as const;
export type SuitTrick = keyof typeof SUIT_TRICKS;

export interface Arms {
  classId: ClassId;
  name: string;
  trick: ArmsTrick;
  /** Only off the one who carried it. */
  from?: 'hollis' | 'brinebeard';
}

export interface Suit {
  classId: ClassId;
  name: string;
  trick: SuitTrick;
}

export const ARMS = {
  'rusty-sword': {
    classId: 'warrior',
    name: 'Rusty Sword',
    trick: 'none',
  },
  'carters-axe': {
    classId: 'warrior',
    name: "Carter's Axe",
    trick: 'splitting',
  },
  'smugglers-cutlass': {
    classId: 'warrior',
    name: "Smuggler's Cutlass",
    trick: 'quick',
  },
  'salt-iron-sword': {
    classId: 'warrior',
    name: 'Salt-Iron Sword',
    trick: 'chilling',
  },
  'cut-pick': {
    classId: 'warrior',
    name: "Quarryman's Pick",
    trick: 'cruel',
  },
  'felling-axe': {
    classId: 'warrior',
    name: 'Felling Axe',
    trick: 'keen',
  },
  'goblin-maul': {
    classId: 'warrior',
    name: 'Goblin Maul',
    trick: 'patient',
  },
  'cutthroats-blade': {
    classId: 'warrior',
    name: "Cutthroat's Blade",
    trick: 'bleeding',
    from: 'hollis',
  },
  'boarding-axe': {
    classId: 'warrior',
    name: 'Boarding Axe',
    trick: 'tidal',
    from: 'brinebeard',
  },
  'barrow-blade': {
    classId: 'warrior',
    name: 'Barrow Blade',
    trick: 'thirsty',
  },
  'blasting-maul': {
    classId: 'warrior',
    name: 'Blasting Maul',
    trick: 'bursting',
  },
  'reaping-hook': {
    classId: 'warrior',
    name: 'Reaping Hook',
    trick: 'mounting',
  },
  'greyford-sword': {
    classId: 'warrior',
    name: 'Greyford Sword',
    trick: 'sudden',
  },

  'apprentice-staff': {
    classId: 'wizard',
    name: 'Apprentice Staff',
    trick: 'none',
  },
  'driftwood-staff': {
    classId: 'wizard',
    name: 'Driftwood Staff',
    trick: 'long',
  },
  'ember-staff': {
    classId: 'wizard',
    name: 'Ember Staff',
    trick: 'burning',
  },
  'reed-staff': {
    classId: 'wizard',
    name: 'Reed Staff',
    trick: 'splitting',
  },
  'sea-glass-staff': {
    classId: 'wizard',
    name: 'Sea-Glass Staff',
    trick: 'chilling',
  },
  'hedge-staff': {
    classId: 'wizard',
    name: 'Hedge Staff',
    trick: 'quick',
  },
  'stolen-staff': {
    classId: 'wizard',
    name: 'Stolen Staff',
    trick: 'keen',
    from: 'hollis',
  },
  'coral-staff': {
    classId: 'wizard',
    name: 'Coral Staff',
    trick: 'tidal',
    from: 'brinebeard',
  },
  'barrow-staff': {
    classId: 'wizard',
    name: 'Barrow Staff',
    trick: 'thirsty',
  },
  'blasting-rod': {
    classId: 'wizard',
    name: 'Blasting Rod',
    trick: 'bursting',
  },
  'millers-staff': {
    classId: 'wizard',
    name: "Miller's Staff",
    trick: 'mounting',
  },
  'greyford-staff': {
    classId: 'wizard',
    name: 'Greyford Staff',
    trick: 'sudden',
  },

  shortbow: { classId: 'ranger', name: 'Shortbow', trick: 'none' },
  'hunting-bow': {
    classId: 'ranger',
    name: 'Hunting Bow',
    trick: 'keen',
  },
  'willow-bow': {
    classId: 'ranger',
    name: 'Willow Bow',
    trick: 'quick',
  },
  'harpooners-bow': {
    classId: 'ranger',
    name: "Harpooner's Bow",
    trick: 'splitting',
  },
  'fen-longbow': {
    classId: 'ranger',
    name: 'Fen Longbow',
    trick: 'long',
  },
  'ash-bow': {
    classId: 'ranger',
    name: 'Ash Bow',
    trick: 'burning',
  },
  'salt-horn-bow': {
    classId: 'ranger',
    name: 'Salt-Horn Bow',
    trick: 'chilling',
  },
  'poachers-bow': {
    classId: 'ranger',
    name: "Poacher's Bow",
    trick: 'patient',
    from: 'hollis',
  },
  'whalebone-bow': {
    classId: 'ranger',
    name: 'Whalebone Bow',
    trick: 'tidal',
    from: 'brinebeard',
  },
  'barrow-longbow': {
    classId: 'ranger',
    name: 'Barrow Longbow',
    trick: 'thirsty',
  },
  'blasting-bow': {
    classId: 'ranger',
    name: 'Blasting Bow',
    trick: 'bursting',
  },
  'drovers-bow': {
    classId: 'ranger',
    name: "Drover's Bow",
    trick: 'mounting',
  },
  'greyford-bow': {
    classId: 'ranger',
    name: 'Greyford Bow',
    trick: 'sudden',
  },
} as const satisfies Record<string, Arms>;

export const SUITS = {
  'road-leathers': {
    classId: 'warrior',
    name: 'Road Leathers',
    trick: 'none',
  },
  'studded-set': {
    classId: 'warrior',
    name: 'Studded Leathers',
    trick: 'light',
  },
  'iron-plate': {
    classId: 'warrior',
    name: 'Iron Plate',
    trick: 'hale',
  },
  'steel-plate': {
    classId: 'warrior',
    name: 'Steel Plate',
    trick: 'thorned',
  },
  'militia-plate': {
    classId: 'warrior',
    name: 'Militia Plate',
    trick: 'warded',
  },
  'red-rags': {
    classId: 'warrior',
    name: 'Stolen Rags',
    trick: 'nimble',
  },
  'dockers-oilskins': {
    classId: 'warrior',
    name: "Docker's Oilskins",
    trick: 'packed',
  },
  'grave-plate': {
    classId: 'warrior',
    name: 'Grave Plate',
    trick: 'stubborn',
  },
  'drovers-coat': {
    classId: 'warrior',
    name: "Drover's Coat",
    trick: 'eager',
  },
  'watchmans-plate': {
    classId: 'warrior',
    name: "Watchman's Plate",
    trick: 'wary',
  },

  'plain-robe': {
    classId: 'wizard',
    name: 'Plain Robe',
    trick: 'none',
  },
  'hedge-robe': {
    classId: 'wizard',
    name: 'Hedge Robe',
    trick: 'ready',
  },
  'fenweave-robe': {
    classId: 'wizard',
    name: 'Fenweave Robe',
    trick: 'warded',
  },
  'fenhide-coat': {
    classId: 'wizard',
    name: 'Fenhide Coat',
    trick: 'light',
  },
  'nettle-robe': {
    classId: 'wizard',
    name: 'Nettle Robe',
    trick: 'thorned',
  },
  'wool-robe': {
    classId: 'wizard',
    name: 'Winter Wool',
    trick: 'hale',
  },
  'ferrymans-oilskins': {
    classId: 'wizard',
    name: "Ferryman's Oilskins",
    trick: 'packed',
  },
  'grave-shroud': {
    classId: 'wizard',
    name: 'Grave Shroud',
    trick: 'stubborn',
  },
  'millers-whites': {
    classId: 'wizard',
    name: "Miller's Whites",
    trick: 'eager',
  },
  'watchmans-robe': {
    classId: 'wizard',
    name: "Watchman's Robe",
    trick: 'wary',
  },

  'hide-jerkin': {
    classId: 'ranger',
    name: 'Hide Jerkin',
    trick: 'none',
  },
  'poachers-greens': {
    classId: 'ranger',
    name: "Poacher's Greens",
    trick: 'light',
  },
  'studded-hide': {
    classId: 'ranger',
    name: 'Studded Hide',
    trick: 'hale',
  },
  'red-scarf': {
    classId: 'ranger',
    name: 'Stolen Rags',
    trick: 'nimble',
  },
  'fenweave-wraps': {
    classId: 'ranger',
    name: 'Fenweave Wraps',
    trick: 'ready',
  },
  'boiled-leather': {
    classId: 'ranger',
    name: 'Boiled Leather',
    trick: 'warded',
  },
  'fishers-oilskins': {
    classId: 'ranger',
    name: "Fisher's Oilskins",
    trick: 'packed',
  },
  'grave-wraps': {
    classId: 'ranger',
    name: 'Grave Wraps',
    trick: 'stubborn',
  },
  'carters-coat': {
    classId: 'ranger',
    name: "Carter's Coat",
    trick: 'eager',
  },
  'watchmans-cloak': {
    classId: 'ranger',
    name: "Watchman's Cloak",
    trick: 'wary',
  },
} as const satisfies Record<string, Suit>;

export type ArmsId = keyof typeof ARMS;
export type SuitId = keyof typeof SUITS;

/** A thing that can be picked up, and how deep it was found. */
export type Find =
  | { kind: 'arms'; id: ArmsId; tier: number }
  | { kind: 'suit'; id: SuitId; tier: number }
  | { kind: 'lesson'; id: LessonId; tier: number }
  | { kind: 'mend'; tier: number };
export type FindKind = Find['kind'];

/** A thing to be found, whatever depth it turns up at. */
export type Thing = Exclude<Find, { kind: 'mend' }>;
export type ThingId = Thing['id'];

/**
 * What each night won puts on the road from then on, first night first: a trick
 * nothing else has, so a win is somewhere new to go and not a bigger number.
 */
export const NIGHT_GEAR: Record<ClassId, readonly Thing[]> = {
  warrior: [
    { kind: 'arms', id: 'blasting-maul', tier: 0 },
    { kind: 'suit', id: 'drovers-coat', tier: 0 },
    { kind: 'lesson', id: 'charge', tier: 0 },
    { kind: 'arms', id: 'reaping-hook', tier: 0 },
    { kind: 'suit', id: 'watchmans-plate', tier: 0 },
    { kind: 'arms', id: 'greyford-sword', tier: 0 },
  ],
  wizard: [
    { kind: 'arms', id: 'blasting-rod', tier: 0 },
    { kind: 'suit', id: 'millers-whites', tier: 0 },
    { kind: 'lesson', id: 'quicken', tier: 0 },
    { kind: 'arms', id: 'millers-staff', tier: 0 },
    { kind: 'suit', id: 'watchmans-robe', tier: 0 },
    { kind: 'arms', id: 'greyford-staff', tier: 0 },
  ],
  ranger: [
    { kind: 'arms', id: 'blasting-bow', tier: 0 },
    { kind: 'suit', id: 'carters-coat', tier: 0 },
    { kind: 'lesson', id: 'fire-rain', tier: 0 },
    { kind: 'arms', id: 'drovers-bow', tier: 0 },
    { kind: 'suit', id: 'watchmans-cloak', tier: 0 },
    { kind: 'arms', id: 'greyford-bow', tier: 0 },
  ],
};
const HELD_BACK: ReadonlySet<ThingId> = new Set(
  Object.values(NIGHT_GEAR).flatMap((things) => things.map(({ id }) => id)),
);
/** What a class has opened, with so many nights won. */
export const opened = (classId: ClassId, won: number): ThingId[] =>
  NIGHT_GEAR[classId].slice(0, won).map(({ id }) => id);

/** Everything a class can find, as the book has it: what the road starts with, then what nights add. */
export function everyFind(classId: ClassId): Thing[] {
  const things: Thing[] = [
    ...(Object.keys(ARMS) as ArmsId[])
      .filter((id) => ARMS[id].classId === classId && ARMS[id].trick !== 'none')
      .map((id): Thing => ({ kind: 'arms', id, tier: 0 })),
    ...(Object.keys(SUITS) as SuitId[])
      .filter((id) => SUITS[id].classId === classId && SUITS[id].trick !== 'none')
      .map((id): Thing => ({ kind: 'suit', id, tier: 0 })),
    ...LESSON_IDS.filter((id) => LESSONS[id].classId === classId).map((id): Thing => ({
      kind: 'lesson',
      id,
      tier: 0,
    })),
  ];
  return things;
}

/** What somebody has on that is worth writing down. */
export function wearing(hero: Hero): Thing[] {
  const things: Thing[] = [];
  if (ARMS[hero.arms.id].trick !== 'none') things.push({ kind: 'arms', id: hero.arms.id, tier: 0 });
  if (SUITS[hero.suit.id].trick !== 'none')
    things.push({ kind: 'suit', id: hero.suit.id, tier: 0 });
  for (const id of Object.values(hero.lessons))
    if (id) things.push({ kind: 'lesson', id, tier: 0 });
  return things;
}

export const FIRST: Record<ClassId, { arms: ArmsId; suit: SuitId }> = {
  warrior: { arms: 'rusty-sword', suit: 'road-leathers' },
  wizard: { arms: 'apprentice-staff', suit: 'plain-robe' },
  ranger: { arms: 'shortbow', suit: 'hide-jerkin' },
};

export interface Hero {
  classId: ClassId;
  arms: { id: ArmsId; tier: number };
  suit: { id: SuitId; tier: number };
  lessons: Partial<Record<LessonSlot, LessonId>>;
  hp: number;
  heals: number;
  /** Whether a stubborn suit has already done the one thing it does. */
  spent: boolean;
}

export const HEALS = 3;

export function newHero(classId: ClassId, left: Find | null = null): Hero {
  const hero: Hero = {
    classId,
    arms: { id: FIRST[classId].arms, tier: 0 },
    suit: { id: FIRST[classId].suit, tier: 0 },
    lessons: {},
    hp: 1,
    heals: HEALS,
    spent: false,
  };
  if (left) wear(hero, left);
  hero.hp = stats(hero).maxHp;
  return hero;
}

export interface Stats {
  maxHp: number;
  power: number;
  /** The share of a blow the suit keeps off. */
  guard: number;
  speed: number;
  reach: number;
  swingMs: number;
  crit: number;
  critTimes: number;
  healShare: number;
}

/** What each step deeper adds to a thing found there. */
export const TIER = { power: 0.1, hp: 5, guard: 0.022 } as const;

export function stats(hero: Hero): Stats {
  const kit = KIT[hero.classId];
  const arms: ArmsTrick = ARMS[hero.arms.id].trick;
  const suit: SuitTrick = SUITS[hero.suit.id].trick;
  return {
    maxHp: Math.round(kit.hp + hero.suit.tier * TIER.hp + (suit === 'hale' ? 30 : 0)),
    power: kit.power * (1 + hero.arms.tier * TIER.power),
    guard: Math.min(0.4, 0.04 + hero.suit.tier * TIER.guard),
    speed: suit === 'light' ? 350 : 300,
    reach: kit.reach * (arms === 'long' ? 1.33 : 1),
    swingMs: kit.swingMs * (arms === 'quick' ? 0.72 : 1),
    crit: arms === 'keen' ? 0.33 : 0.08,
    critTimes: arms === 'keen' ? 2 : 1.6,
    healShare: suit === 'packed' ? 0.55 : 0.45,
  };
}

export function skillOf(hero: Hero, slot: SkillSlot): Skill {
  const taught = slot === 'heal' ? undefined : hero.lessons[slot];
  return taught ? LESSONS[taught].skill : KIT[hero.classId].skills[slot];
}

/** Puts a thing on, there and then. Health goes up with the most of it, never down. */
export function wear(hero: Hero, find: Find): void {
  const before = stats(hero).maxHp;
  switch (find.kind) {
    case 'arms':
      hero.arms = { id: find.id, tier: find.tier };
      return;
    case 'suit': {
      const packed = SUITS[hero.suit.id].trick === 'packed';
      hero.suit = { id: find.id, tier: find.tier };
      hero.spent = false;
      const after = stats(hero).maxHp;
      hero.hp = Math.min(after, hero.hp + Math.max(0, after - before));
      if (SUITS[find.id].trick === 'packed' && !packed) hero.heals += 2;
      return;
    }
    case 'lesson':
      hero.lessons[LESSONS[find.id].slot] = find.id;
      return;
    case 'mend':
      hero.heals += 1;
      hero.hp = Math.min(before, hero.hp + before * 0.4);
  }
}

export function findName(find: Find): string {
  if (find.kind === 'arms') return ARMS[find.id].name;
  if (find.kind === 'suit') return SUITS[find.id].name;
  if (find.kind === 'lesson') return LESSONS[find.id].skill.name;
  return 'A hot meal';
}

export function findLine(find: Find): string {
  if (find.kind === 'arms') return ARMS_TRICKS[ARMS[find.id].trick];
  if (find.kind === 'suit') return SUIT_TRICKS[SUITS[find.id].trick];
  if (find.kind === 'lesson') return LESSONS[find.id].line;
  return 'Mends two fifths of you, and one more heal to carry.';
}

/** What a thing would change, against what is worn now: "Hits 12% harder." */
export function findChange(hero: Hero, find: Find): string {
  if (find.kind === 'mend') return '';
  if (find.kind === 'lesson') {
    const slot = LESSONS[find.id].slot;
    return `Replaces ${skillOf(hero, slot).name}.`;
  }
  const after: Hero = { ...hero, lessons: { ...hero.lessons } };
  const was = stats(hero);
  wear(after, find);
  const now = stats(after);
  if (find.kind === 'arms') {
    const share = Math.round((now.power / was.power - 1) * 100);
    return share === 0
      ? 'Hits as hard as yours.'
      : `Hits ${Math.abs(share)}% ${share > 0 ? 'harder' : 'softer'} than yours.`;
  }
  const hp = now.maxHp - was.maxHp;
  const kept = Math.round((now.guard - was.guard) * 100);
  const parts = [
    hp ? `${hp > 0 ? '+' : ''}${hp} health` : '',
    kept ? `${kept > 0 ? '+' : ''}${kept}% kept off` : '',
  ].filter(Boolean);
  return parts.length ? `${parts.join(', ')}.` : 'As tough as yours.';
}

/** Things to choose between, none of them worn already and no two alike. */
export function pickFinds(
  hero: Hero,
  kind: FindKind,
  count: number,
  tier: number,
  rng: () => number,
  open: readonly ThingId[] = [],
  from?: Arms['from'],
): Find[] {
  if (kind === 'mend') return [{ kind, tier }];
  const shut = (id: ThingId): boolean => HELD_BACK.has(id) && !open.includes(id);
  const pool: Find[] = [];
  if (kind === 'arms') {
    for (const id of Object.keys(ARMS) as ArmsId[]) {
      const arms: Arms = ARMS[id];
      if (
        arms.classId !== hero.classId ||
        arms.trick === 'none' ||
        id === hero.arms.id ||
        arms.from !== from ||
        shut(id)
      )
        continue;
      if (arms.trick === 'thirsty' && tier < 6) continue;
      pool.push({ kind, id, tier });
    }
  } else if (kind === 'suit') {
    for (const id of Object.keys(SUITS) as SuitId[]) {
      const suit: Suit = SUITS[id];
      if (suit.classId !== hero.classId || suit.trick === 'none' || id === hero.suit.id || shut(id))
        continue;
      if (suit.trick === 'stubborn' && tier < 5) continue;
      pool.push({ kind, id, tier });
    }
  } else {
    for (const id of LESSON_IDS) {
      const lesson = LESSONS[id];
      if (lesson.classId === hero.classId && hero.lessons[lesson.slot] !== id && !shut(id))
        pool.push({ kind, id, tier });
    }
  }
  const picked: Find[] = [];
  while (picked.length < count && pool.length > 0)
    picked.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]!);
  return picked;
}
