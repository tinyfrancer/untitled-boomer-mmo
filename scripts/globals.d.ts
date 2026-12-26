import type { Desk } from '../src/main';

declare global {
  interface Window {
    /** The desk's handle on the game, in development only (`src/main.ts`). */
    boomer: Desk;
  }
}
