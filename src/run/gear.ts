import type { Outfit } from '../art/outfit';
import {
  BANDANA,
  BREECHES,
  CAP,
  CLOAKED_PLATE,
  COWL,
  GREAVES,
  HAT,
  HELM,
  HOOD,
  JERKIN,
  PLATE,
  ROBE_PIECE,
  STUDDED_JERKIN,
  TRIMMED_ROBE,
  VEST,
} from '../art/sprites/armour';
import {
  APPRENTICE_STAFF,
  BARROW_STAFF,
  BEARDED_AXE,
  CRYSTAL_STAFF,
  CUTLASS,
  FELLING_AXE,
  HEATER_SHIELD,
  LANTERN,
  LEAF_BLADE,
  LONGBOW,
  MAUL,
  ORB,
  PICKAXE,
  ROUND_SHIELD,
  RUSTY_SWORD,
  SHORT_BOW,
  SICKLE,
} from '../art/sprites/weapons';
import type { ClassId } from '../types/ids';
import type { Wield } from '../art/wardrobe';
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
} as const;
export type ArmsTrick = keyof typeof ARMS_TRICKS;

export const SUIT_TRICKS = {
  none: '',
  warded: 'Soaks the first 22 of every fight.',
  light: 'You walk a sixth faster.',
  thorned: 'Whoever swings at you takes it back.',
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
  wield: Wield;
  /** Only off the one who carried it. */
  from?: 'hollis' | 'orlath';
}

export interface Suit {
  classId: ClassId;
  name: string;
  trick: SuitTrick;
  worn: Omit<Outfit, 'weapon'>;
}

const plate = (ramp: 'tierIron' | 'tierSteel' | 'grave') => ({
  helmet: { piece: HELM, ramp },
  chest: { piece: ramp === 'tierIron' ? PLATE : CLOAKED_PLATE, ramp },
  legs: { piece: GREAVES, ramp },
});
const oilskins = {
  helmet: { piece: CAP, ramp: 'oilskin' },
  chest: { piece: VEST, ramp: 'oilskin' },
  legs: { piece: BREECHES, ramp: 'linen' },
} as const;

export const ARMS = {
  'rusty-sword': {
    classId: 'warrior',
    name: 'Rusty Sword',
    trick: 'none',
    wield: { art: RUSTY_SWORD },
  },
  'carters-axe': {
    classId: 'warrior',
    name: "Carter's Axe",
    trick: 'splitting',
    wield: { art: BEARDED_AXE, blade: 'tierBrown' },
  },
  'smugglers-cutlass': {
    classId: 'warrior',
    name: "Smuggler's Cutlass",
    trick: 'quick',
    wield: { art: CUTLASS, blade: 'tierIron' },
  },
  'salt-iron-sword': {
    classId: 'warrior',
    name: 'Salt-Iron Sword',
    trick: 'chilling',
    wield: { art: RUSTY_SWORD, blade: 'spray' },
  },
  'cut-pick': {
    classId: 'warrior',
    name: "Quarryman's Pick",
    trick: 'cruel',
    wield: { art: PICKAXE, blade: 'tierSteel' },
  },
  'felling-axe': {
    classId: 'warrior',
    name: 'Felling Axe',
    trick: 'keen',
    wield: { art: FELLING_AXE, blade: 'tierSteel' },
  },
  'goblin-maul': {
    classId: 'warrior',
    name: 'Goblin Maul',
    trick: 'patient',
    wield: { art: MAUL, blade: 'masonry' },
  },
  'cutthroats-blade': {
    classId: 'warrior',
    name: "Cutthroat's Blade",
    trick: 'bleeding',
    wield: { art: CUTLASS, blade: 'crimson' },
    from: 'hollis',
  },
  'barrow-blade': {
    classId: 'warrior',
    name: 'Barrow Blade',
    trick: 'thirsty',
    wield: { art: LEAF_BLADE, blade: 'grave', fitting: 'gold' },
  },
  'blasting-maul': {
    classId: 'warrior',
    name: 'Blasting Maul',
    trick: 'bursting',
    wield: { art: MAUL, blade: 'fire', haft: 'char' },
  },
  'reaping-hook': {
    classId: 'warrior',
    name: 'Reaping Hook',
    trick: 'mounting',
    wield: { art: SICKLE, blade: 'tierSteel', haft: 'crimson' },
  },
  'greyford-sword': {
    classId: 'warrior',
    name: 'Greyford Sword',
    trick: 'sudden',
    wield: { art: LEAF_BLADE, blade: 'gold', fitting: 'crimson' },
  },

  'apprentice-staff': {
    classId: 'wizard',
    name: 'Apprentice Staff',
    trick: 'none',
    wield: { art: APPRENTICE_STAFF },
  },
  'driftwood-staff': {
    classId: 'wizard',
    name: 'Driftwood Staff',
    trick: 'long',
    wield: { art: APPRENTICE_STAFF, haft: 'bone', gem: 'spray' },
  },
  'ember-staff': {
    classId: 'wizard',
    name: 'Ember Staff',
    trick: 'burning',
    wield: { art: CRYSTAL_STAFF, gem: 'fire' },
  },
  'reed-staff': {
    classId: 'wizard',
    name: 'Reed Staff',
    trick: 'splitting',
    wield: { art: APPRENTICE_STAFF, haft: 'oilskin', gem: 'nature' },
  },
  'sea-glass-staff': {
    classId: 'wizard',
    name: 'Sea-Glass Staff',
    trick: 'chilling',
    wield: { art: CRYSTAL_STAFF, haft: 'tierIron', gem: 'teal' },
  },
  'hedge-staff': {
    classId: 'wizard',
    name: 'Hedge Staff',
    trick: 'quick',
    wield: { art: APPRENTICE_STAFF, haft: 'leather', gem: 'yellow' },
  },
  'stolen-staff': {
    classId: 'wizard',
    name: 'Stolen Staff',
    trick: 'keen',
    wield: { art: CRYSTAL_STAFF, gem: 'purple' },
    from: 'hollis',
  },
  'barrow-staff': {
    classId: 'wizard',
    name: 'Barrow Staff',
    trick: 'thirsty',
    wield: { art: BARROW_STAFF, haft: 'grave', gem: 'purple' },
  },
  'blasting-rod': {
    classId: 'wizard',
    name: 'Blasting Rod',
    trick: 'bursting',
    wield: { art: CRYSTAL_STAFF, haft: 'char', gem: 'red' },
  },
  'millers-staff': {
    classId: 'wizard',
    name: "Miller's Staff",
    trick: 'mounting',
    wield: { art: APPRENTICE_STAFF, haft: 'linen', gem: 'blood' },
  },
  'greyford-staff': {
    classId: 'wizard',
    name: 'Greyford Staff',
    trick: 'sudden',
    wield: { art: BARROW_STAFF, haft: 'gold', gem: 'red' },
  },

  shortbow: { classId: 'ranger', name: 'Shortbow', trick: 'none', wield: { art: SHORT_BOW } },
  'hunting-bow': {
    classId: 'ranger',
    name: 'Hunting Bow',
    trick: 'keen',
    wield: { art: SHORT_BOW, haft: 'tierBrown' },
  },
  'willow-bow': {
    classId: 'ranger',
    name: 'Willow Bow',
    trick: 'quick',
    wield: { art: SHORT_BOW, haft: 'thatch' },
  },
  'harpooners-bow': {
    classId: 'ranger',
    name: "Harpooner's Bow",
    trick: 'splitting',
    wield: { art: LONGBOW, haft: 'tierSteel' },
  },
  'fen-longbow': {
    classId: 'ranger',
    name: 'Fen Longbow',
    trick: 'long',
    wield: { art: LONGBOW, haft: 'oilskin' },
  },
  'ash-bow': {
    classId: 'ranger',
    name: 'Ash Bow',
    trick: 'burning',
    wield: { art: SHORT_BOW, haft: 'crimson' },
  },
  'salt-horn-bow': {
    classId: 'ranger',
    name: 'Salt-Horn Bow',
    trick: 'chilling',
    wield: { art: SHORT_BOW, haft: 'spray' },
  },
  'poachers-bow': {
    classId: 'ranger',
    name: "Poacher's Bow",
    trick: 'patient',
    wield: { art: SHORT_BOW, haft: 'leather' },
    from: 'hollis',
  },
  'barrow-longbow': {
    classId: 'ranger',
    name: 'Barrow Longbow',
    trick: 'thirsty',
    wield: { art: LONGBOW, haft: 'bone' },
  },
  'blasting-bow': {
    classId: 'ranger',
    name: 'Blasting Bow',
    trick: 'bursting',
    wield: { art: LONGBOW, haft: 'fire' },
  },
  'drovers-bow': {
    classId: 'ranger',
    name: "Drover's Bow",
    trick: 'mounting',
    wield: { art: SHORT_BOW, haft: 'ochre' },
  },
  'greyford-bow': {
    classId: 'ranger',
    name: 'Greyford Bow',
    trick: 'sudden',
    wield: { art: LONGBOW, haft: 'gold' },
  },
} as const satisfies Record<string, Arms>;

const round = (ramp: 'tierBrown' | 'grave' | 'red') => ({ art: ROUND_SHIELD, ramp }) as const;
const orb = { art: ORB, ramp: 'arcane', glow: 'arcane' } as const;
const quiver = (ramp: 'leather' | 'tierStudded' | 'grave') => ({ art: 'quiver', ramp }) as const;

export const SUITS = {
  'road-leathers': {
    classId: 'warrior',
    name: 'Road Leathers',
    trick: 'none',
    worn: {
      helmet: null,
      chest: { piece: JERKIN, ramp: 'tierBrown' },
      legs: { piece: BREECHES, ramp: 'tierBrown' },
      offhand: round('tierBrown'),
    },
  },
  'studded-set': {
    classId: 'warrior',
    name: 'Studded Leathers',
    trick: 'light',
    worn: {
      helmet: { piece: CAP, ramp: 'tierStudded' },
      chest: { piece: STUDDED_JERKIN, ramp: 'tierStudded' },
      legs: { piece: BREECHES, ramp: 'tierStudded' },
      offhand: round('tierBrown'),
    },
  },
  'iron-plate': {
    classId: 'warrior',
    name: 'Iron Plate',
    trick: 'hale',
    worn: { ...plate('tierIron'), offhand: { art: HEATER_SHIELD, ramp: 'tierIron' } },
  },
  'steel-plate': {
    classId: 'warrior',
    name: 'Steel Plate',
    trick: 'thorned',
    worn: { ...plate('tierSteel'), offhand: { art: HEATER_SHIELD, ramp: 'tierSteel' } },
  },
  'militia-plate': {
    classId: 'warrior',
    name: 'Militia Plate',
    trick: 'warded',
    worn: {
      helmet: { piece: CAP, ramp: 'crimson' },
      chest: { piece: PLATE, ramp: 'tierBrown' },
      legs: { piece: GREAVES, ramp: 'tierBrown' },
      offhand: round('red'),
    },
  },
  'red-rags': {
    classId: 'warrior',
    name: 'Stolen Rags',
    trick: 'nimble',
    worn: {
      helmet: { piece: BANDANA, ramp: 'crimson' },
      chest: { piece: STUDDED_JERKIN, ramp: 'leather' },
      legs: { piece: BREECHES, ramp: 'leather' },
      offhand: round('tierBrown'),
    },
  },
  'dockers-oilskins': {
    classId: 'warrior',
    name: "Docker's Oilskins",
    trick: 'packed',
    worn: { ...oilskins, offhand: round('tierBrown') },
  },
  'grave-plate': {
    classId: 'warrior',
    name: 'Grave Plate',
    trick: 'stubborn',
    worn: { ...plate('grave'), offhand: round('grave') },
  },
  'drovers-coat': {
    classId: 'warrior',
    name: "Drover's Coat",
    trick: 'eager',
    worn: {
      helmet: { piece: CAP, ramp: 'ochre' },
      chest: { piece: VEST, ramp: 'ochre' },
      legs: { piece: BREECHES, ramp: 'leather' },
      offhand: round('red'),
    },
  },
  'watchmans-plate': {
    classId: 'warrior',
    name: "Watchman's Plate",
    trick: 'wary',
    worn: {
      helmet: { piece: HELM, ramp: 'blue' },
      chest: { piece: CLOAKED_PLATE, ramp: 'blue' },
      legs: { piece: GREAVES, ramp: 'blue' },
      offhand: { art: HEATER_SHIELD, ramp: 'gold' },
    },
  },

  'plain-robe': {
    classId: 'wizard',
    name: 'Plain Robe',
    trick: 'none',
    worn: {
      helmet: null,
      chest: { piece: ROBE_PIECE, ramp: 'tierBrown' },
      legs: null,
      offhand: null,
    },
  },
  'hedge-robe': {
    classId: 'wizard',
    name: 'Hedge Robe',
    trick: 'ready',
    worn: {
      helmet: { piece: HAT, ramp: 'violet' },
      chest: { piece: ROBE_PIECE, ramp: 'violet' },
      legs: null,
      offhand: orb,
    },
  },
  'fenweave-robe': {
    classId: 'wizard',
    name: 'Fenweave Robe',
    trick: 'warded',
    worn: {
      helmet: { piece: HOOD, ramp: 'tierFenweave' },
      chest: { piece: TRIMMED_ROBE, ramp: 'tierFenweave' },
      legs: null,
      offhand: orb,
    },
  },
  'fenhide-coat': {
    classId: 'wizard',
    name: 'Fenhide Coat',
    trick: 'light',
    worn: {
      helmet: { piece: COWL, ramp: 'tierFenhide' },
      chest: { piece: VEST, ramp: 'tierFenhide' },
      legs: { piece: BREECHES, ramp: 'tierFenhide' },
      offhand: orb,
    },
  },
  'nettle-robe': {
    classId: 'wizard',
    name: 'Nettle Robe',
    trick: 'thorned',
    worn: {
      helmet: { piece: HAT, ramp: 'forest' },
      chest: { piece: TRIMMED_ROBE, ramp: 'forest' },
      legs: null,
      offhand: orb,
    },
  },
  'wool-robe': {
    classId: 'wizard',
    name: 'Winter Wool',
    trick: 'hale',
    worn: {
      helmet: { piece: HOOD, ramp: 'crimson' },
      chest: { piece: ROBE_PIECE, ramp: 'crimson' },
      legs: null,
      offhand: null,
    },
  },
  'ferrymans-oilskins': {
    classId: 'wizard',
    name: "Ferryman's Oilskins",
    trick: 'packed',
    worn: { ...oilskins, offhand: orb },
  },
  'grave-shroud': {
    classId: 'wizard',
    name: 'Grave Shroud',
    trick: 'stubborn',
    worn: {
      helmet: { piece: HOOD, ramp: 'grave' },
      chest: { piece: TRIMMED_ROBE, ramp: 'grave' },
      legs: null,
      offhand: { art: LANTERN, ramp: 'grave', glow: 'nature' },
    },
  },
  'millers-whites': {
    classId: 'wizard',
    name: "Miller's Whites",
    trick: 'eager',
    worn: {
      helmet: { piece: HAT, ramp: 'linen' },
      chest: { piece: ROBE_PIECE, ramp: 'linen' },
      legs: null,
      offhand: orb,
    },
  },
  'watchmans-robe': {
    classId: 'wizard',
    name: "Watchman's Robe",
    trick: 'wary',
    worn: {
      helmet: { piece: HOOD, ramp: 'blue' },
      chest: { piece: TRIMMED_ROBE, ramp: 'blue' },
      legs: null,
      offhand: { art: LANTERN, ramp: 'gold', glow: 'fire' },
    },
  },

  'hide-jerkin': {
    classId: 'ranger',
    name: 'Hide Jerkin',
    trick: 'none',
    worn: {
      helmet: null,
      chest: { piece: JERKIN, ramp: 'leather' },
      legs: { piece: BREECHES, ramp: 'leather' },
      offhand: quiver('leather'),
    },
  },
  'poachers-greens': {
    classId: 'ranger',
    name: "Poacher's Greens",
    trick: 'light',
    worn: {
      helmet: { piece: HOOD, ramp: 'forest' },
      chest: { piece: VEST, ramp: 'forest' },
      legs: { piece: BREECHES, ramp: 'leather' },
      offhand: quiver('leather'),
    },
  },
  'studded-hide': {
    classId: 'ranger',
    name: 'Studded Hide',
    trick: 'hale',
    worn: {
      helmet: { piece: CAP, ramp: 'tierStudded' },
      chest: { piece: STUDDED_JERKIN, ramp: 'tierStudded' },
      legs: { piece: BREECHES, ramp: 'tierStudded' },
      offhand: quiver('tierStudded'),
    },
  },
  'red-scarf': {
    classId: 'ranger',
    name: 'Stolen Rags',
    trick: 'nimble',
    worn: {
      helmet: { piece: BANDANA, ramp: 'crimson' },
      chest: { piece: JERKIN, ramp: 'tierBrown' },
      legs: { piece: BREECHES, ramp: 'tierBrown' },
      offhand: quiver('leather'),
    },
  },
  'fenweave-wraps': {
    classId: 'ranger',
    name: 'Fenweave Wraps',
    trick: 'ready',
    worn: {
      helmet: { piece: HOOD, ramp: 'tierFenweave' },
      chest: { piece: VEST, ramp: 'tierFenweave' },
      legs: { piece: BREECHES, ramp: 'tierFenweave' },
      offhand: quiver('leather'),
    },
  },
  'boiled-leather': {
    classId: 'ranger',
    name: 'Boiled Leather',
    trick: 'warded',
    worn: {
      helmet: { piece: CAP, ramp: 'tierFenhide' },
      chest: { piece: STUDDED_JERKIN, ramp: 'tierFenhide' },
      legs: { piece: BREECHES, ramp: 'tierFenhide' },
      offhand: quiver('tierStudded'),
    },
  },
  'fishers-oilskins': {
    classId: 'ranger',
    name: "Fisher's Oilskins",
    trick: 'packed',
    worn: { ...oilskins, offhand: quiver('leather') },
  },
  'grave-wraps': {
    classId: 'ranger',
    name: 'Grave Wraps',
    trick: 'stubborn',
    worn: {
      helmet: { piece: HOOD, ramp: 'grave' },
      chest: { piece: STUDDED_JERKIN, ramp: 'grave' },
      legs: { piece: BREECHES, ramp: 'grave' },
      offhand: quiver('grave'),
    },
  },
  'carters-coat': {
    classId: 'ranger',
    name: "Carter's Coat",
    trick: 'eager',
    worn: {
      helmet: { piece: HAT, ramp: 'ochre' },
      chest: { piece: VEST, ramp: 'ochre' },
      legs: { piece: BREECHES, ramp: 'leather' },
      offhand: quiver('leather'),
    },
  },
  'watchmans-cloak': {
    classId: 'ranger',
    name: "Watchman's Cloak",
    trick: 'wary',
    worn: {
      helmet: { piece: COWL, ramp: 'blue' },
      chest: { piece: VEST, ramp: 'blue' },
      legs: { piece: BREECHES, ramp: 'blue' },
      offhand: quiver('tierStudded'),
    },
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
  from?: 'hollis',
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
