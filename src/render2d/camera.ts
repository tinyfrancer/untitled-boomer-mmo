import { ART_PIXEL, TILE_PIXELS } from '../art/budget';
import type { Point } from '../systems/MovementSystem';

/** How many tiles are framed across a screen's narrow side: room to see it coming, and nobody a speck. */
const TILES_ACROSS = 9.4;

/**
 * A window on the world, in art pixels. The picture is drawn at the screen's
 * own pixels rather than the art's, so the window may sit between two of the
 * art's and a walk scrolls smoothly under a thumb instead of a step at a time.
 */
export class Camera2D {
  /** Device pixels to an art one, always whole. */
  scale = 4;
  cssPerArt = 4 / 3;
  artWidth = 1;
  artHeight = 1;
  /** The whole art pixel at the corner, and how far past it the window really is. */
  left = 0;
  top = 0;
  fx = 0;
  fy = 0;
  private at: Point | null = null;
  private focusX = 0;
  private focusY = 0;

  resize(width: number, height: number, dpr: number, thrift: number): void {
    const small = Math.min(width, height);
    const most = Math.max(1, Math.floor(2 * dpr));
    let scale = 1;
    const miss = (n: number): number => Math.abs((small * dpr) / n / TILE_PIXELS - TILES_ACROSS);
    for (let s = 1; s <= most; s += 1) if (miss(s) < miss(scale)) scale = s;
    this.cssPerArt = scale / dpr;
    this.scale = Math.max(1, Math.round(scale / thrift));
    this.artWidth = Math.ceil(width / this.cssPerArt) + 1;
    this.artHeight = Math.ceil(height / this.cssPerArt) + 1;
    this.focusX = width / 2 / this.cssPerArt;
    // Above the middle on a tall screen, where two thumbs have the bottom of it.
    this.focusY = (height * (height > width ? 0.43 : 0.5)) / this.cssPerArt;
  }

  /** How far down the screen the one being followed is. */
  get focusTop(): number {
    return this.focusY;
  }

  jump(): void {
    this.at = null;
  }

  follow(to: Point, ms: number, shake: Point): void {
    if (!this.at) this.at = { ...to };
    const share = 1 - Math.exp(-ms / 65);
    this.at.x += (to.x - this.at.x) * share;
    this.at.y += (to.y - this.at.y) * share;
    const x = this.snap(this.at.x / ART_PIXEL - this.focusX + shake.x);
    const y = this.snap(this.at.y / ART_PIXEL - this.focusY + shake.y);
    this.left = Math.floor(x);
    this.top = Math.floor(y);
    this.fx = x - this.left;
    this.fy = y - this.top;
  }

  /** The nearest device pixel, in art ones. */
  snap(v: number): number {
    return Math.round(v * this.scale) / this.scale;
  }

  toCanvas(x: number, y: number): Point {
    return { x: this.snap(x / ART_PIXEL) - this.left, y: this.snap(y / ART_PIXEL) - this.top };
  }

  toWorld(cssX: number, cssY: number): Point {
    return {
      x: (cssX / this.cssPerArt + this.left + this.fx) * ART_PIXEL,
      y: (cssY / this.cssPerArt + this.top + this.fy) * ART_PIXEL,
    };
  }
}
