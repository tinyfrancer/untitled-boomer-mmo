import type { SpriteDef } from '../../src/art/format';
import { playerSprite, type Outfit } from '../../src/art/outfit';
import { ARMS, FIRST, SUITS, type ArmsId, type SuitId } from '../../src/run/gear';
import { KIT } from '../../src/run/kit';
import type { ClassId } from '../../src/types/ids';

/**
 * Figures put together for the art tests to hold to the budget, the palette
 * and the outline: each class as it sets out, and everything the road has, one
 * thing at a time on the class it suits.
 */
function dressed(id: string, classId: ClassId, arms: ArmsId, suit: SuitId): SpriteDef {
  const outfit: Outfit = { ...SUITS[suit].worn, weapon: ARMS[arms].wield };
  return { ...playerSprite(classId, KIT[classId].face, outfit), id };
}

/** A class as it sets out. */
export function starting(classId: ClassId): SpriteDef {
  return dressed(`start-${classId}`, classId, FIRST[classId].arms, FIRST[classId].suit);
}

export const WARRIOR = starting('warrior');
export const WIZARD = starting('wizard');
export const RANGER = starting('ranger');

/** Every figure the tests hold to what a sprite must be. */
export const OUTFITS: readonly SpriteDef[] = [
  WARRIOR,
  WIZARD,
  RANGER,
  ...(Object.keys(ARMS) as ArmsId[]).map((id) => {
    const { classId } = ARMS[id];
    return dressed(`holding-${id}`, classId, id, FIRST[classId].suit);
  }),
  ...(Object.keys(SUITS) as SuitId[]).map((id) => {
    const { classId } = SUITS[id];
    return dressed(`wearing-${id}`, classId, FIRST[classId].arms, id);
  }),
];
