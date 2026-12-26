import { frameKey, variantId } from './compile';
import type { Recolour, SpriteDef } from './format';
import type { SharedRampId } from './palette';
import * as ABILITY from './sprites/abilityIcons';
import {
  BANDANA,
  BREECHES,
  CAP,
  CLOAKED_PLATE,
  COWL,
  CROWN,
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
  type Piece,
} from './sprites/armour';
import type { Wielded } from './sprites/figure';
import * as ITEM from './sprites/itemIcons';
import * as MARK from './sprites/markIcons';
import {
  APPRENTICE_STAFF,
  BARROW_STAFF,
  BEARDED_AXE,
  CRYSTAL_STAFF,
  CUTLASS,
  FELLING_AXE,
  FISHING_POLE,
  LEAF_BLADE,
  LONGBOW,
  MAUL,
  PICKAXE,
  RUSTY_SWORD,
  SHORT_BOW,
  SICKLE,
} from './sprites/weapons';
import type { Wield, Worn } from './wardrobe';

/**
 * What a thing found, a button and a mark are drawn as. A piece's icon is dyed
 * as the piece is and a weapon's as the weapon is, so the thing lying on the
 * ground is the thing seen on the figure a moment later.
 */
const PIECE_ICONS = new Map<Piece, SpriteDef>([
  [CAP, ITEM.CAP],
  [HELM, ITEM.HELM],
  [HAT, ITEM.HAT],
  [HOOD, ITEM.HOOD],
  [COWL, ITEM.COWL],
  [BANDANA, ITEM.BANDANA],
  [CROWN, ITEM.CROWN],
  [JERKIN, ITEM.JERKIN],
  [STUDDED_JERKIN, ITEM.STUDDED_JERKIN],
  [PLATE, ITEM.PLATE],
  [CLOAKED_PLATE, ITEM.CLOAKED_PLATE],
  [ROBE_PIECE, ITEM.ROBE],
  [TRIMMED_ROBE, ITEM.TRIMMED_ROBE],
  [VEST, ITEM.VEST],
  [BREECHES, ITEM.BREECHES],
  [GREAVES, ITEM.GREAVES],
]);

const WIELDED_ICONS = new Map<Wielded, SpriteDef>([
  [RUSTY_SWORD, ITEM.RUSTY_SWORD],
  [CUTLASS, ITEM.CUTLASS],
  [LEAF_BLADE, ITEM.LEAF_BLADE],
  [APPRENTICE_STAFF, ITEM.APPRENTICE_STAFF],
  [CRYSTAL_STAFF, ITEM.CRYSTAL_STAFF],
  [BARROW_STAFF, ITEM.BARROW_STAFF],
  [FELLING_AXE, ITEM.FELLING_AXE],
  [BEARDED_AXE, ITEM.BEARDED_AXE],
  [PICKAXE, ITEM.PICKAXE],
  [MAUL, ITEM.MAUL],
  [SICKLE, ITEM.SICKLE],
  [FISHING_POLE, ITEM.FISHING_POLE],
  [SHORT_BOW, ITEM.SHORT_BOW],
  [LONGBOW, ITEM.LONGBOW],
]);

function swaps(pairs: readonly (readonly [SharedRampId, SharedRampId | undefined])[]): Recolour {
  return Object.fromEntries(pairs.filter(([from, to]) => to !== undefined && to !== from));
}

/** A drawing dyed, as a sprite of its own under `id`. */
const dyed = (art: SpriteDef, id: string, recolour: Recolour): SpriteDef => ({
  ...art,
  id: `${art.id}-${id}`,
  variants: { dyed: recolour },
});

/** A weapon's icon, as a sprite and the id its dyed frame goes by. */
export function weaponIcon(id: string, wield: Wield): { def: SpriteDef; sprite: string } {
  const art = WIELDED_ICONS.get(wield.art) ?? ITEM.RUSTY_SWORD;
  const def = dyed(
    art,
    id,
    swaps([
      ['metal', wield.blade],
      ['wood', wield.haft],
      ['gold', wield.fitting],
      ['arcane', wield.gem],
    ]),
  );
  return { def, sprite: variantId(def.id, 'dyed') };
}

/** A suit's icon: its chest, which is the most of it. */
export function suitIcon(id: string, chest: Worn | null): { def: SpriteDef; sprite: string } {
  const art = (chest && PIECE_ICONS.get(chest.piece)) ?? ITEM.JERKIN;
  const def = dyed(art, id, swaps([['tier', chest?.ramp]]));
  return { def, sprite: variantId(def.id, 'dyed') };
}

const SKILL_ICONS = {
  fireball: ABILITY.FIREBALL,
  'mana-shield': ABILITY.MANA_SHIELD,
  mend: ABILITY.MEND,
  firestorm: ABILITY.FIRESTORM,
  'power-slash': ABILITY.POWER_SLASH,
  'battle-fury': ABILITY.BATTLE_FURY,
  'second-wind': ABILITY.SECOND_WIND,
  'crushing-blow': ABILITY.CRUSHING_BLOW,
  'aimed-shot': ABILITY.AIMED_SHOT,
  'rapid-fire': ABILITY.RAPID_FIRE,
  'field-dressing': ABILITY.FIELD_DRESSING,
  'piercing-shot': ABILITY.PIERCING_SHOT,
} as const;
export type SkillIcon = keyof typeof SKILL_ICONS;
export const SKILL_ICON_SPRITES: readonly SpriteDef[] = Object.values(SKILL_ICONS);
export const skillPicture = (icon: SkillIcon): SpriteDef => SKILL_ICONS[icon];
export const stillKey = (sprite: string): string => frameKey(sprite, 'still', null, 0);

/** What a signpost says is up the road, and the marks a card uses. */
export const MARKS = {
  arms: MARK.SWORDS,
  suit: MARK.BUST,
  lesson: MARK.BOOK,
  mend: MARK.CANDLE,
  skull: MARK.SKULL,
} as const;
export const MARK_SPRITES: readonly SpriteDef[] = Object.values(MARKS);
export const MEAL = ITEM.MEAT;
