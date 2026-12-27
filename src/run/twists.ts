/**
 * What can be asked for on the way out of the door: one thing harder, whatever
 * night it is, and better things on the road for it. Each changes one number a
 * player can feel and nothing about how a fight is read, so every blow is still
 * red on the ground first, for as long as it ever was.
 */
export interface Twist {
  name: string;
  line: string;
  /** What their blows are worth, how much there is to them, what a heal mends. */
  power?: number;
  hp?: number;
  heals?: number;
  /** A skull on every signpost, whatever night it is. */
  skulls?: boolean;
  /** The lamp is all there is to see by. */
  dark?: boolean;
}

export const TWISTS = {
  angry: { name: 'Bad Tempers', line: 'Their blows hurt a quarter more.', power: 1.25 },
  skulls: { name: 'Thick Skulls', line: 'They take half as much again putting down.', hp: 1.5 },
  company: {
    name: 'Bad Company',
    line: 'A big one at every stop, and one more in every crowd.',
    skulls: true,
  },
  rations: { name: 'Short Rations', line: 'Your heals mend half as much.', heals: 0.5 },
  lamps: {
    name: 'Unlit Lamps',
    line: 'You only see as far as Wick can light.',
    dark: true,
  },
} as const satisfies Record<string, Twist>;

export type TwistId = keyof typeof TWISTS;
export const TWIST_IDS = Object.keys(TWISTS) as TwistId[];

/** What it pays: how many steps better everything lying about is, and how many more there are to choose from. */
export const TWIST_PAYS = { tiers: 2, more: 1 } as const;
export const TWIST_LINE = 'Everything you find is two steps better, with one more to choose from.';
