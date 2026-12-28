import type { ClassId } from '../types/ids';

/**
 * The three who go, what each has under the right thumb, and what the road can
 * teach them. A lesson replaces one button with another way of doing it, so two
 * runs with the same class stop being the same run.
 */
export type SkillSlot = 'main' | 'power' | 'buff' | 'heal';
export type LessonSlot = Exclude<SkillSlot, 'heal'>;
export const SLOTS: readonly SkillSlot[] = ['main', 'power', 'buff', 'heal'];
export const CLASS_IDS: readonly ClassId[] = ['warrior', 'wizard', 'ranger'];

export type Effect =
  | {
      kind: 'strike';
      times: number;
      /** Everyone this near where it lands. */
      splash?: number;
      /** Everyone along the line of it. */
      pierces?: boolean;
      /** Everyone this near you, wherever you are looking. */
      around?: number;
      /** How many different foes it goes out to, nearest first. */
      fan?: number;
      /** Leaves them off balance this long. */
      opens?: number;
      /** Leaves them slow this long. */
      slows?: number;
      /** Leaves the ground burning this long. */
      burns?: number;
    }
  | { kind: 'heal'; share: number }
  | { kind: 'haste'; ms: number; loose?: boolean }
  | { kind: 'shield'; amount: number; ms: number; bursts?: number }
  | { kind: 'shout'; ms: number; r: number }
  | { kind: 'dash'; length: number; hasteMs: number; shield: number };

/** What is on a button: each is drawn in `ink/icons.ts`. */
export type SkillIcon =
  | 'fireball'
  | 'mana-shield'
  | 'mend'
  | 'firestorm'
  | 'power-slash'
  | 'battle-fury'
  | 'second-wind'
  | 'crushing-blow'
  | 'aimed-shot'
  | 'rapid-fire'
  | 'field-dressing'
  | 'piercing-shot';

export interface Skill {
  icon: SkillIcon;
  name: string;
  /** The word on its button. */
  tag: string;
  /** What it does, in a line. */
  line: string;
  cooldownMs: number;
  castMs: number;
  /** How far off the nearest foe may be. */
  range: number;
  /** Whether it carries you to them. */
  lunge?: boolean;
  look: 'swing' | 'shot' | 'bolt';
  effect: Effect;
}

export interface Kit {
  name: string;
  how: string;
  hp: number;
  power: number;
  reach: number;
  swingMs: number;
  /** A bow and a staff are used standing still, so every shot is a moment not spent moving. */
  standToStrike: boolean;
  strikes: 'swing' | 'shot' | 'bolt';
  skills: Record<SkillSlot, Skill>;
}

export const KIT: Record<ClassId, Kit> = {
  warrior: {
    name: 'Warrior',
    how: 'Swings on the move',
    hp: 90,
    power: 26,
    reach: 66,
    swingMs: 950,
    standToStrike: false,
    strikes: 'swing',
    skills: {
      main: {
        icon: 'power-slash',
        name: 'Power Slash',
        tag: 'Slash',
        line: 'Carries you to the nearest, with one hard blow.',
        cooldownMs: 3600,
        castMs: 0,
        range: 190,
        lunge: true,
        look: 'swing',
        effect: { kind: 'strike', times: 2.4 },
      },
      power: {
        icon: 'crushing-blow',
        name: 'Crushing Blow',
        tag: 'Crush',
        line: 'Slower and much harder. Hits whoever stands close by them too.',
        cooldownMs: 10000,
        castMs: 320,
        range: 150,
        lunge: true,
        look: 'swing',
        effect: { kind: 'strike', times: 4.2, splash: 95 },
      },
      buff: {
        icon: 'battle-fury',
        name: 'Battle Fury',
        tag: 'Fury',
        line: 'You swing much faster for a few seconds.',
        cooldownMs: 17000,
        castMs: 0,
        range: 0,
        look: 'swing',
        effect: { kind: 'haste', ms: 6500 },
      },
      heal: {
        icon: 'second-wind',
        name: 'Second Wind',
        tag: 'Wind',
        line: 'Heals nearly half of you. The number is how many are left.',
        cooldownMs: 1500,
        castMs: 0,
        range: 0,
        look: 'swing',
        effect: { kind: 'heal', share: 0.45 },
      },
    },
  },
  wizard: {
    name: 'Wizard',
    how: 'Stands to cast',
    hp: 84,
    power: 27,
    reach: 270,
    swingMs: 1100,
    standToStrike: true,
    strikes: 'bolt',
    skills: {
      main: {
        icon: 'fireball',
        name: 'Fireball',
        tag: 'Fire',
        line: 'One hard hit, and it burns whoever stands close by them too.',
        cooldownMs: 3300,
        castMs: 550,
        range: 330,
        look: 'bolt',
        effect: { kind: 'strike', times: 2.5, splash: 60 },
      },
      power: {
        icon: 'firestorm',
        name: 'Firestorm',
        tag: 'Storm',
        line: 'Slow to cast, and the biggest you have. Best on a crowd.',
        cooldownMs: 11000,
        castMs: 1000,
        range: 330,
        look: 'bolt',
        effect: { kind: 'strike', times: 4.2, splash: 130 },
      },
      buff: {
        icon: 'mana-shield',
        name: 'Mana Shield',
        tag: 'Shield',
        line: 'Soaks up the next 30 that would hurt you.',
        cooldownMs: 14000,
        castMs: 0,
        range: 0,
        look: 'bolt',
        effect: { kind: 'shield', amount: 30, ms: 9000 },
      },
      heal: {
        icon: 'mend',
        name: 'Mend',
        tag: 'Mend',
        line: 'Heals nearly half of you. The number is how many are left.',
        cooldownMs: 1500,
        castMs: 450,
        range: 0,
        look: 'bolt',
        effect: { kind: 'heal', share: 0.45 },
      },
    },
  },
  ranger: {
    name: 'Ranger',
    how: 'Stands to shoot',
    hp: 92,
    power: 26,
    reach: 285,
    swingMs: 950,
    standToStrike: true,
    strikes: 'shot',
    skills: {
      main: {
        icon: 'aimed-shot',
        name: 'Aimed Shot',
        tag: 'Aim',
        line: 'One slow, hard shot at the nearest.',
        cooldownMs: 3600,
        castMs: 500,
        range: 345,
        look: 'shot',
        effect: { kind: 'strike', times: 2.7 },
      },
      power: {
        icon: 'piercing-shot',
        name: 'Piercing Shot',
        tag: 'Pierce',
        line: 'Goes through everyone in a line. Best on a crowd.',
        cooldownMs: 9500,
        castMs: 0,
        range: 345,
        look: 'shot',
        effect: { kind: 'strike', times: 3.6, pierces: true },
      },
      buff: {
        icon: 'rapid-fire',
        name: 'Rapid Fire',
        tag: 'Rapid',
        line: 'You shoot much faster for a few seconds.',
        cooldownMs: 17000,
        castMs: 0,
        range: 0,
        look: 'shot',
        effect: { kind: 'haste', ms: 6500 },
      },
      heal: {
        icon: 'field-dressing',
        name: 'Field Dressing',
        tag: 'Bind',
        line: 'Heals nearly half of you. The number is how many are left.',
        cooldownMs: 1500,
        castMs: 450,
        range: 0,
        look: 'shot',
        effect: { kind: 'heal', share: 0.45 },
      },
    },
  },
};

export interface Lesson {
  classId: ClassId;
  slot: LessonSlot;
  /** What it does, in a line. */
  line: string;
  skill: Skill;
}

const lesson = (
  classId: ClassId,
  slot: LessonSlot,
  line: string,
  change: Partial<Skill> & Pick<Skill, 'name' | 'tag' | 'effect'>,
): Lesson => ({
  classId,
  slot,
  line,
  skill: { ...KIT[classId].skills[slot], line, ...change },
});

export const LESSONS = {
  whirl: lesson('warrior', 'main', 'Slash hits everyone round you.', {
    name: 'Whirl',
    tag: 'Whirl',
    lunge: false,
    range: 130,
    effect: { kind: 'strike', times: 2.1, around: 130 },
  }),
  leap: lesson('warrior', 'main', 'Slash jumps twice as far and lands on whoever is there.', {
    name: 'Leap',
    tag: 'Leap',
    range: 340,
    effect: { kind: 'strike', times: 2.2, splash: 85 },
  }),
  sunder: lesson('warrior', 'power', 'Crush leaves whoever it hits off balance.', {
    name: 'Sunder',
    tag: 'Sunder',
    effect: { kind: 'strike', times: 3.2, splash: 95, opens: 2200 },
  }),
  quake: lesson('warrior', 'power', 'Crush runs along the ground, through everyone in line.', {
    name: 'Quake',
    tag: 'Quake',
    lunge: false,
    range: 330,
    effect: { kind: 'strike', times: 3.6, pierces: true },
  }),
  shout: lesson(
    'warrior',
    'buff',
    'Fury also throws them back and stops what they were starting.',
    { name: 'War Shout', tag: 'Shout', effect: { kind: 'shout', ms: 4500, r: 210 } },
  ),
  guard: lesson('warrior', 'buff', 'Fury becomes a guard that soaks the next 40.', {
    name: 'Shield Wall',
    tag: 'Guard',
    cooldownMs: 13000,
    effect: { kind: 'shield', amount: 40, ms: 7000 },
  }),
  charge: lesson('warrior', 'buff', 'Fury carries you forward behind your shield.', {
    name: 'Charge',
    tag: 'Charge',
    cooldownMs: 9000,
    effect: { kind: 'dash', length: 220, hasteMs: 2500, shield: 18 },
  }),
  'three-fires': lesson('wizard', 'main', 'Fire goes out to the three nearest.', {
    name: 'Three Fires',
    tag: 'Fires',
    effect: { kind: 'strike', times: 1.8, fan: 3 },
  }),
  quickfire: lesson('wizard', 'main', 'Fire leaves your hand at once, even walking.', {
    name: 'Quickfire',
    tag: 'Quick',
    castMs: 0,
    cooldownMs: 3000,
    effect: { kind: 'strike', times: 2 },
  }),
  'burning-ground': lesson('wizard', 'power', 'Storm leaves the ground alight.', {
    name: 'Burning Ground',
    tag: 'Burn',
    effect: { kind: 'strike', times: 2.4, splash: 130, burns: 4500 },
  }),
  'cold-ring': lesson('wizard', 'power', 'Storm bursts round you at once, and slows them.', {
    name: 'Cold Ring',
    tag: 'Cold',
    castMs: 0,
    range: 190,
    effect: { kind: 'strike', times: 2.8, around: 190, slows: 3500 },
  }),
  step: lesson('wizard', 'buff', 'Shield carries you a jump the way you are walking.', {
    name: 'Side Step',
    tag: 'Step',
    cooldownMs: 6500,
    effect: { kind: 'dash', length: 210, hasteMs: 0, shield: 14 },
  }),
  flare: lesson('wizard', 'buff', 'Shield bursts when it breaks or runs out.', {
    name: 'Flare',
    tag: 'Flare',
    effect: { kind: 'shield', amount: 28, ms: 5000, bursts: 3 },
  }),
  quicken: lesson('wizard', 'buff', 'Shield becomes haste, and you cast while you walk.', {
    name: 'Quicken',
    tag: 'Quicken',
    cooldownMs: 16000,
    effect: { kind: 'haste', ms: 5500, loose: true },
  }),
  'split-shot': lesson('ranger', 'main', 'Aim looses at the three nearest.', {
    name: 'Split Shot',
    tag: 'Split',
    effect: { kind: 'strike', times: 1.9, fan: 3 },
  }),
  'snap-shot': lesson('ranger', 'main', 'Aim is loosed at once, even walking.', {
    name: 'Snap Shot',
    tag: 'Snap',
    castMs: 0,
    cooldownMs: 3100,
    effect: { kind: 'strike', times: 2.1 },
  }),
  volley: lesson('ranger', 'power', 'Pierce comes down in a ring instead of a line.', {
    name: 'Volley',
    tag: 'Volley',
    castMs: 350,
    effect: { kind: 'strike', times: 3.2, splash: 140 },
  }),
  pinning: lesson('ranger', 'power', 'Pierce also pins them, off balance.', {
    name: 'Pinning Shot',
    tag: 'Pin',
    effect: { kind: 'strike', times: 2.8, pierces: true, opens: 2000 },
  }),
  'fire-rain': lesson('ranger', 'power', 'Pierce comes down burning, and the ground stays lit.', {
    name: 'Fire Rain',
    tag: 'Rain',
    castMs: 350,
    effect: { kind: 'strike', times: 2.2, splash: 130, burns: 4500 },
  }),
  roll: lesson('ranger', 'buff', 'Rapid becomes a roll the way you are walking.', {
    name: 'Roll',
    tag: 'Roll',
    cooldownMs: 6500,
    effect: { kind: 'dash', length: 200, hasteMs: 1800, shield: 0 },
  }),
  'run-and-loose': lesson('ranger', 'buff', 'Rapid lets you shoot while you walk.', {
    name: 'Run and Loose',
    tag: 'Loose',
    effect: { kind: 'haste', ms: 6500, loose: true },
  }),
} as const satisfies Record<string, Lesson>;

export type LessonId = keyof typeof LESSONS;
export const LESSON_IDS = Object.keys(LESSONS) as LessonId[];
