import { SHARED_RAMPS, type SharedRampId, type Step } from './palette';

/** A step on one of the art's ramps as a CSS colour, which is all a page or a canvas wants of it. */
export const tone = (ramp: SharedRampId, step: Step): string =>
  `#${SHARED_RAMPS[ramp][step].toString(16).padStart(6, '0')}`;

/** What each kind of word and number over the world is drawn in. */
export const TONES = {
  damage: tone('yellow', 4),
  hurt: tone('red', 3),
  heal: tone('nature', 3),
  reward: tone('gold', 3),
  skill: tone('arcane', 3),
  crit: tone('fire', 3),
  dim: tone('linen', 2),
  plain: tone('bone', 4),
  soft: tone('bone', 3),
} as const;
export type Tone = keyof typeof TONES;
