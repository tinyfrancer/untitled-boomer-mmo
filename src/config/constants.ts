export const TILE_SIZE = 64;

/**
 * Half the player's collision box, which is one tile square. Named rather than
 * measured off anything drawn: the renderer decides how tall a figure looks,
 * and the simulation may not inherit that decision.
 */
export const PLAYER_HALF_EXTENT = TILE_SIZE / 2;
