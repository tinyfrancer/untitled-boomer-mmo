import { TILE_SIZE } from '../config/constants';
import { SAND_TILE } from '../data/tiles';
import type { Point } from '../systems/MovementSystem';
import type { Layout } from './layouts';

/**
 * The sea, where it comes in: out, then coming, then in, and out again. What it
 * covers is a place's sand. Coming is a warning like any other, and the same
 * tiles that are red are the ones that go under.
 */
export type TideState = 'out' | 'coming' | 'in';

export const TIDE = {
  /** How long it stays out and in, by the stage its captain is at: he hurries it. */
  outMs: [13_000, 13_000, 10_500, 8500],
  inMs: [5500, 5500, 6500, 7000],
  /** How long you are told before it arrives. */
  comingMs: 3600,
  /** What the wave is worth as it lands, and then every so often to stand in. */
  wave: 15,
  chill: 3,
  chillMs: 1200,
  /** How fast anybody walks up to the waist in it. */
  wade: 0.62,
  /** What the wave does to any of them it catches: a share of your power, and off their feet. */
  batters: 2,
  opensMs: 1800,
  /** How far over the edge still counts as dry. */
  grace: 13,
} as const;

export class Tide {
  state: TideState = 'out';
  since = 0;
  until: number;
  private readonly cols: number;
  private readonly sand: ReadonlySet<number>;

  constructor({ map }: Layout) {
    this.cols = map[0]!.length;
    this.sand = new Set(
      map.flatMap((row, r) =>
        row.flatMap((tile, c) => (tile === SAND_TILE ? [r * this.cols + c] : [])),
      ),
    );
    this.until = TIDE.outMs[0];
  }

  /** Whether this is ground the sea takes. */
  low(at: Point): boolean {
    return this.sand.has(Math.floor(at.y / TILE_SIZE) * this.cols + Math.floor(at.x / TILE_SIZE));
  }
  /** Whether somebody standing here is well and truly on it, and not half on a rock. */
  takes(at: Point): boolean {
    const by = TIDE.grace;
    return (
      this.low(at) &&
      this.low({ x: at.x - by, y: at.y }) &&
      this.low({ x: at.x + by, y: at.y }) &&
      this.low({ x: at.x, y: at.y - by }) &&
      this.low({ x: at.x, y: at.y + by })
    );
  }
  /** Whether somebody here is up to the waist. */
  over(at: Point): boolean {
    return this.state === 'in' && this.takes(at);
  }
  /** How far through whatever it is doing. */
  share(now: number): number {
    return Math.max(0, Math.min(1, (now - this.since) / Math.max(1, this.until - this.since)));
  }

  /** Turns if it is time to, and says what it is doing now if that is news. */
  turn(now: number, stage: number, haste: number, calm: boolean): TideState | null {
    if (now < this.until || (calm && this.state === 'out')) return null;
    this.since = now;
    if (this.state === 'out') {
      this.state = 'coming';
      this.until = now + TIDE.comingMs * haste;
    } else if (this.state === 'coming') {
      this.state = 'in';
      this.until = now + TIDE.inMs[stage]!;
    } else {
      this.state = 'out';
      this.until = now + TIDE.outMs[stage]!;
    }
    return this.state;
  }
  /** Sent for: it starts in as soon as this. */
  hurry(at: number): void {
    if (this.state === 'out') this.until = Math.min(this.until, at);
  }
}
