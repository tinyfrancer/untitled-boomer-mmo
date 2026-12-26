import { BEAST_SPRITES, FIGHTER_SPRITES, PEOPLE_SPRITES } from './cast';
import type { SpriteDef } from './format';
import { MARK_SPRITES, MEAL, SKILL_ICON_SPRITES } from './icons';
import { CRIT, FIREBALL, HIT, KNIFE, LEVEL_UP, LOOT_SACK } from './sprites/effects';
import {
  BED,
  BENCH,
  BENCH_SIDE,
  CHEST,
  COUNTER,
  CRATES,
  HEARTH,
  PLAQUE,
  SHELVES,
  STAND,
} from './sprites/fittings';
import { HERB } from './sprites/herbs';
import { SIGNPOST } from './sprites/props';
import { SCATTER_SPRITES } from './sprites/scatter';
import {
  BACK_ROOM,
  BRIDGE_KEYSTONE,
  BROKEN_CELL,
  CELLAR_HATCH,
  CHARTER_LEDGER,
  DROWNED_VILLAGE,
  KEPT_LANTERN,
  LAMP_NICHE,
  LAMP_STONE,
  MAKERS_MARK,
  POND_SHRINE,
  SEALED_DOOR,
  SEA_LIGHT_FRIEZE,
  STRONGBOX,
  WARDEN_NICHE,
} from './sprites/secrets';
import { CAMPFIRE, STILL, TANNERY } from './sprites/stations';
import { TERRAIN_SPRITES } from './sprites/terrain';
import { HARDWOOD, TREE, WILLOW } from './sprites/trees';
import { RICH_VEIN, SEAM, VEIN } from './sprites/veins';
import { WICK, WICK_CALLING, WISP } from './sprites/wick';

/** Every sprite the world is drawn with, compiled onto one sheet a setting. */
export const SPRITES: readonly SpriteDef[] = [
  ...TERRAIN_SPRITES,
  ...SCATTER_SPRITES,
  ...PEOPLE_SPRITES,
  ...FIGHTER_SPRITES,
  ...BEAST_SPRITES,
  HIT,
  CRIT,
  FIREBALL,
  KNIFE,
  LEVEL_UP,
  LOOT_SACK,
  SIGNPOST,
  LAMP_STONE,
  CELLAR_HATCH,
  WARDEN_NICHE,
  BROKEN_CELL,
  LAMP_NICHE,
  STRONGBOX,
  SEA_LIGHT_FRIEZE,
  POND_SHRINE,
  CHARTER_LEDGER,
  BRIDGE_KEYSTONE,
  BACK_ROOM,
  DROWNED_VILLAGE,
  KEPT_LANTERN,
  SEALED_DOOR,
  MAKERS_MARK,
  TREE,
  HARDWOOD,
  WILLOW,
  VEIN,
  SEAM,
  RICH_VEIN,
  HERB,
  CAMPFIRE,
  TANNERY,
  STILL,
  SHELVES,
  HEARTH,
  BENCH,
  BENCH_SIDE,
  CRATES,
  BED,
  COUNTER,
  STAND,
  CHEST,
  PLAQUE,
  WICK,
  WICK_CALLING,
  WISP,
  ...MARK_SPRITES,
  ...SKILL_ICON_SPRITES,
  MEAL,
];

export { TILE_SPRITES } from './sprites/terrain';
