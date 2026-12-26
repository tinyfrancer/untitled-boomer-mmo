import type { FacingFrames, Grid, SpriteDef } from './format';
import { isFacingFrames } from './format';
import { fighterSprite, standingSprite, type Build, type Getup } from './outfit';
import {
  BANDANA,
  BREECHES,
  CAP,
  CLOAKED_PLATE,
  CROWN,
  GREAVES,
  HOOD,
  JERKIN,
  STUDDED_JERKIN,
  TRIMMED_ROBE,
  VEST,
} from './sprites/armour';
import { CRAB } from './sprites/crab';
import { CROW } from './sprites/crow';
import { GOBLIN_EARS } from './sprites/hair';
import { LURKER } from './sprites/lurker';
import { APRON_DOWN, APRON_RIGHT, APRON_UP, CORDED, ROBE, TUNIC } from './sprites/people';
import { RAT } from './sprites/rat';
import {
  BEARDED_AXE,
  CUTLASS,
  DAGGER,
  FISHING_POLE,
  GAFF,
  LANTERN,
  LEAF_BLADE,
  MAUL,
  PICKAXE,
  ROUND_SHIELD,
  RUSTY_SWORD,
} from './sprites/weapons';

/**
 * Who is drawn with which sprite: everybody who stands and talks, and
 * everything that fights. The one going down the road is not here, since what
 * they look like is what they have on (`outfit.ts`).
 */

// Somebody in a tunic of their own colour, holding what the getup says.
const person = (cloth: Getup['cloth'], look: Getup['look'], rest: Partial<Getup> = {}): Getup => ({
  garment: TUNIC,
  cloth,
  robed: false,
  look,
  helmet: null,
  chest: null,
  legs: null,
  weapon: null,
  offhand: null,
  ...rest,
});

const APRON = {
  down: [{ grid: APRON_DOWN, x: 12, y: 23 }],
  up: [{ grid: APRON_UP, x: 12, y: 30 }],
  right: [{ grid: APRON_RIGHT, x: 19, y: 23 }],
};

/** The people met along the way, each told from the others at a glance. */
const PEOPLE = {
  // The Wet Boot's keeper: long red hair and an apron over blue.
  innkeeper: person('blue', { skin: 'fair', hair: 'red', hairstyle: 'long' }, { extra: APRON }),
  // The ferryman up from Gullwick, in a boatman's cap and the pole he pushes off with.
  ferryman: person(
    'teal',
    { skin: 'deep', hair: 'grey', hairstyle: 'bearded' },
    {
      helmet: { piece: CAP, ramp: 'blue' },
      legs: { piece: BREECHES, ramp: 'linen' },
      weapon: { art: FISHING_POLE },
    },
  ),
  // Leather over canvas: everything they deal in arrives on somebody's back.
  outfitter: person(
    'linen',
    { skin: 'deep', hair: 'black', hairstyle: 'tied' },
    { chest: { piece: VEST, ramp: 'leather' } },
  ),
  // Sooted and dark beside the outfitter, and the one person holding a hammer.
  fettler: person(
    'masonry',
    { skin: 'tan', hair: 'black', hairstyle: 'bearded' },
    { extra: APRON, weapon: { art: MAUL, blade: 'metal' } },
  ),
  // A fenfolk elder in the cloth her people weave, carrying a lantern lit.
  keeper: {
    ...person(
      'tierFenweave',
      { skin: 'tan', hair: 'grey', hairstyle: 'long' },
      {
        helmet: { piece: HOOD, ramp: 'tierFenweave' },
        chest: { piece: TRIMMED_ROBE, ramp: 'tierFenweave' },
        offhand: { art: LANTERN, ramp: 'metal', glow: 'fire' },
      },
    ),
    garment: CORDED(ROBE),
    robed: true,
  },
} satisfies Record<string, Getup>;

export type PersonId = keyof typeof PEOPLE | 'crow';

export const PEOPLE_SPRITES: readonly SpriteDef[] = [
  ...Object.entries(PEOPLE).map(([id, getup]) => standingSprite(id, getup)),
  CROW,
];

// The same red rag, jerkin and knife on a man and on whoever he answers to.
const rag = (rest: Partial<Getup> = {}): Getup =>
  person(
    'linen',
    { skin: 'fair', hair: 'brown', hairstyle: 'cropped' },
    {
      helmet: { piece: BANDANA, ramp: 'red' },
      chest: { piece: JERKIN, ramp: 'tierBrown' },
      legs: { piece: BREECHES, ramp: 'leather' },
      weapon: { art: DAGGER },
      ...rest,
    },
  );

const goblin = (rest: Partial<Getup>): Getup =>
  person(
    'ochre',
    { skin: 'fair', hair: 'black', hairstyle: 'shaved' },
    { extra: GOBLIN_EARS, eyes: 'yellow', skin: 'skinGoblin', ...rest },
  );

const dead = (rest: Partial<Getup>): Getup =>
  person(
    'grave',
    { skin: 'fair', hair: 'grey', hairstyle: 'long' },
    { skin: 'bone', eyes: 'nature', ...rest },
  );

/**
 * What fights and is built like a person, in what it wears and with what it
 * carries: told apart across a field by colour and by build. A boss is drawn
 * bigger than his men, a goblin smaller (`Build`).
 */
const FIGHTERS = {
  rag: { getup: rag(), build: 'man' },
  // Whoever is running the ones on the road tonight, a head over the rest.
  'big-rag': {
    getup: rag({
      look: { skin: 'deep', hair: 'black', hairstyle: 'tied' },
      cloth: 'crimson',
      chest: { piece: STUDDED_JERKIN, ramp: 'tierStudded' },
      weapon: { art: MAUL, blade: 'metal' },
    }),
    build: 'boss',
  },
  hollis: {
    getup: person(
      'ochre',
      { skin: 'tan', hair: 'black', hairstyle: 'cropped' },
      {
        helmet: { piece: BANDANA, ramp: 'crimson' },
        chest: { piece: STUDDED_JERKIN, ramp: 'leather' },
        legs: { piece: BREECHES, ramp: 'leather' },
        weapon: { art: CUTLASS },
      },
    ),
    build: 'boss',
  },
  goblin: { getup: goblin({ weapon: { art: BEARDED_AXE } }), build: 'goblin' },
  // Everything shiny it has ever taken, on at once.
  'big-goblin': {
    getup: goblin({
      cloth: 'crimson',
      helmet: { piece: CAP, ramp: 'gold' },
      chest: { piece: STUDDED_JERKIN, ramp: 'gold' },
      weapon: { art: MAUL, blade: 'gold' },
    }),
    build: 'boss',
  },
  // The same goblin gone pale underground, sooted, in a cap, with its pick.
  miner: {
    getup: goblin({
      cloth: 'masonry',
      skin: 'skinGoblinPale',
      helmet: { piece: CAP, ramp: 'leather' },
      weapon: { art: PICKAXE },
    }),
    build: 'goblin',
  },
  // Oilskin against the water under a fenweave hood, and a boat's gaff.
  raider: {
    getup: person(
      'oilskin',
      { skin: 'tan', hair: 'black', hairstyle: 'bearded' },
      {
        helmet: { piece: HOOD, ramp: 'tierFenweave' },
        legs: { piece: BREECHES, ramp: 'tierFenweave' },
        weapon: { art: GAFF },
      },
    ),
    build: 'man',
  },
  // Bone under a grave-shroud, and what it was buried with gone to verdigris.
  wight: {
    getup: {
      ...dead({
        helmet: { piece: BANDANA, ramp: 'linen' },
        weapon: { art: RUSTY_SWORD, blade: 'grave' },
        offhand: { art: ROUND_SHIELD, ramp: 'grave' },
      }),
      garment: CORDED(ROBE),
      robed: true,
    },
    build: 'man',
  },
  // Their king, bigger than any of them, crowned, in plate gone green.
  king: {
    getup: dead({
      look: { skin: 'fair', hair: 'grey', hairstyle: 'bearded' },
      helmet: { piece: CROWN, ramp: 'gold' },
      chest: { piece: CLOAKED_PLATE, ramp: 'grave' },
      legs: { piece: GREAVES, ramp: 'grave' },
      weapon: { art: LEAF_BLADE, blade: 'tierIron', fitting: 'gold' },
      cloak: 'violet',
    }),
    build: 'boss',
  },
} satisfies Record<string, { getup: Getup; build: Build }>;

/** Every fighter as a sprite, for the sheet compiled at boot. */
export const FIGHTER_SPRITES: readonly SpriteDef[] = Object.entries(FIGHTERS).map(([id, foe]) =>
  fighterSprite(id, foe.getup, foe.build),
);

/**
 * A grid at twice the size, its corners cut rather than its squares doubled:
 * each pixel becomes four, and one of the four takes the neighbours' colour
 * where two of them agree. An animal drawn at one size grown to another stays
 * a drawing instead of a blown-up picture.
 */
export function doubled(grid: Grid): Grid {
  const at = (x: number, y: number): string => grid[y]?.[x] ?? '.';
  const rows: string[] = [];
  for (let y = 0; y < grid.length; y += 1) {
    let upper = '';
    let lower = '';
    for (let x = 0; x < (grid[y]?.length ?? 0); x += 1) {
      const p = at(x, y);
      const up = at(x, y - 1);
      const right = at(x + 1, y);
      const left = at(x - 1, y);
      const down = at(x, y + 1);
      upper += left === up && left !== down && up !== right ? up : p;
      upper += up === right && up !== left && right !== down ? right : p;
      lower += down === left && down !== right && left !== up ? left : p;
      lower += right === down && right !== up && down !== left ? down : p;
    }
    rows.push(upper, lower);
  }
  return rows;
}

/** An animal grown: the ones a place is known for. */
function grown(def: SpriteDef, id: string): SpriteDef {
  const each = (frames: readonly Grid[]): Grid[] => frames.map(doubled);
  const animations = Object.fromEntries(
    Object.entries(def.animations).map(([name, frames]) => {
      if (!frames || !isFacingFrames(frames)) return [name, frames && each(frames)];
      const side = (own: FacingFrames['left']) => (own === 'mirror' ? own : each(own));
      return [
        name,
        {
          down: each(frames.down),
          up: each(frames.up),
          left: side(frames.left),
          right: side(frames.right),
        },
      ];
    }),
  );
  return { ...def, id, width: def.width * 2, height: def.height * 2, animations };
}

export const BEAST_SPRITES: readonly SpriteDef[] = [
  RAT,
  CRAB,
  LURKER,
  grown(RAT, 'big-rat'),
  grown(CRAB, 'big-crab'),
  grown(LURKER, 'big-lurker'),
];
