import type { SharedRampId } from './palette';
import type { Piece } from './sprites/armour';
import type { Carried, Wielded } from './sprites/figure';

/** A helmet, a chest or the legs: the piece, and what it is dyed. */
export interface Worn {
  piece: Piece;
  ramp: SharedRampId;
}

/** A weapon, and what each of its parts is drawn in. */
export interface Wield {
  art: Wielded;
  blade?: SharedRampId;
  haft?: SharedRampId;
  fitting?: SharedRampId;
  gem?: SharedRampId;
}

/** What fills the other hand, or the back: a shield, a light, a quiver. */
export interface Offhand {
  art: Carried | 'quiver';
  ramp: SharedRampId;
  /** What a light casts: the glow of a spell from the hand that holds it. */
  glow?: SharedRampId;
}
