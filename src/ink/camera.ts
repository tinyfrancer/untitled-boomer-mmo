/** Metres on the ground (x across, z toward you, h up) to pixels, at the slant everything is drawn at. */
export const SIN = Math.sin(0.78);
export const COS = Math.cos(0.78);
/** The rules' own units to a metre. */
export const U = 70;
export interface Room {
  w: number;
  h: number;
  top: number;
  px: number;
}

export class Camera {
  width = 1;
  height = 1;
  /** Canvas pixels to a metre, and to a CSS pixel. */
  scale = 1;
  ratio = 1;
  x = 0;
  y = 0;
  shakeX = 0;
  shakeY = 0;
  /** The size of the place in the rules' units: its middle is where metres are counted from. */
  layout = { width: 0, height: 0 };
  private most = 2.5;
  resize(cssW: number, cssH: number): void {
    this.ratio = Math.min(window.devicePixelRatio || 1, this.most);
    this.width = Math.round(cssW * this.ratio);
    this.height = Math.round(cssH * this.ratio);
    // Room to see it coming, and nobody a speck.
    this.scale = Math.max(cssW / 13, Math.min(cssW / 7.8, cssH / 9.2)) * this.ratio;
  }
  /** A slow phone gets fewer pixels, not fewer frames. */
  thrift(): boolean {
    if (this.most <= 1.25) return false;
    this.most = this.most > 2 ? 2 : this.most > 1.5 ? 1.5 : 1.25;
    return true;
  }
  mx(x: number): number {
    return (x - this.layout.width / 2) / U;
  }
  mz(y: number): number {
    return (y - this.layout.height / 2) / U;
  }
  look(x: number, z: number, room: Room, ms: number, sure = false): void {
    const half = this.width / this.scale / 2;
    const tall = this.height / this.scale / 2;
    const upright = this.height > this.width;
    const wide = room.w / room.px / 2;
    const cx = half >= wide ? 0 : Math.max(half - wide, Math.min(wide - half, x));
    // Above the middle on a tall screen, where two thumbs have the bottom of it.
    const want = -z * SIN - (upright ? tall * 0.14 : 0);
    const high = room.top - tall + (upright ? 0.5 : 0.3);
    // Over the near edge a little, and as far as it takes to keep them clear of what is said to them.
    const low = Math.min(
      room.top - room.h / room.px + tall - (upright ? 1.2 : 0.2),
      -z * SIN + tall * (upright ? 0.1 : 0.5),
    );
    const cy = Math.max(low, Math.min(high, want));
    const k = sure ? 1 : 1 - Math.exp(-ms / 90);
    this.x += (cx - this.x) * k;
    this.y += (cy - this.y) * k;
  }
  px(x: number): number {
    return (x - this.x) * this.scale + this.width / 2 + this.shakeX;
  }
  py(z: number, h = 0): number {
    return this.height / 2 - (h * COS - z * SIN - this.y) * this.scale + this.shakeY;
  }
  /** A spot on the glass, on the ground, as the rules count it. */
  toWorld(cssX: number, cssY: number): { x: number; y: number } {
    const x = (cssX * this.ratio - this.width / 2) / this.scale + this.x;
    const z = -((this.height / 2 - cssY * this.ratio) / this.scale + this.y) / SIN;
    return { x: x * U + this.layout.width / 2, y: z * U + this.layout.height / 2 };
  }
}
