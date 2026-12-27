import type { Point } from '../systems/MovementSystem';

/**
 * Two thumbs. The left one puts the stick down wherever it lands and walks with
 * it; the right one has the buttons (`hud.ts`). A quick tap picks somebody out.
 * A keyboard works too, for a desk.
 */
const REACH = 46;
const KEYS: Readonly<Record<string, readonly [number, number]>> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};
/** What the page keeps to itself: a touch there is never a walk. */
const TAKEN = 'button, .card';
/** What is pressed by a click. Stopping a touch there stops the click it would have been. */
const CLICKED = 'button:not(.pad), .card';

export class Stick {
  private finger: number | null = null;
  private from: Point = { x: 0, y: 0 };
  private to: Point = { x: 0, y: 0 };
  private down: Point & { at: number } = { x: 0, y: 0, at: 0 };
  private readonly held = new Set<string>();
  private readonly base = document.createElement('div');
  private readonly knob = document.createElement('div');
  private readonly stage: HTMLElement;
  private readonly onTap: (at: Point) => void;

  constructor(stage: HTMLElement, onTap: (at: Point) => void) {
    this.stage = stage;
    this.onTap = onTap;
    this.base.className = 'stick';
    this.knob.className = 'knob';
    this.base.append(this.knob);
    stage.append(this.base);
    stage.addEventListener('pointerdown', this.start);
    stage.addEventListener('pointermove', this.moved);
    stage.addEventListener('pointerup', this.end);
    stage.addEventListener('pointercancel', this.end);
    // iOS would otherwise scroll, zoom or offer to copy the picture.
    for (const name of ['touchstart', 'touchmove', 'touchend']) {
      stage.addEventListener(
        name,
        (event) => {
          if (!(event.target as HTMLElement).closest(CLICKED)) event.preventDefault();
        },
        { passive: false },
      );
    }
    stage.addEventListener('contextmenu', (event) => {
      if (!(event.target as HTMLElement).closest('textarea')) event.preventDefault();
    });
    window.addEventListener('keydown', (event) => {
      if (KEYS[event.code]) this.held.add(event.code);
    });
    window.addEventListener('keyup', (event) => this.held.delete(event.code));
    window.addEventListener('blur', () => this.release());
  }

  /** Where the walk is headed, up to one long. */
  get vector(): Point {
    if (this.finger !== null) {
      const dx = this.to.x - this.from.x;
      const dy = this.to.y - this.from.y;
      const size = Math.hypot(dx, dy);
      if (size < 5) return { x: 0, y: 0 };
      const share = Math.min(1, size / REACH) / size;
      return { x: dx * share, y: dy * share };
    }
    let x = 0;
    let y = 0;
    for (const code of this.held) {
      const [dx, dy] = KEYS[code] ?? [0, 0];
      x += dx;
      y += dy;
    }
    const size = Math.hypot(x, y) || 1;
    return { x: x / size, y: y / size };
  }

  release(): void {
    this.held.clear();
    this.finger = null;
    this.rest();
  }

  private rest(): void {
    this.base.classList.remove('on');
    this.base.style.transform = '';
    this.knob.style.transform = '';
  }

  private readonly start = (event: PointerEvent): void => {
    if ((event.target as HTMLElement).closest(TAKEN)) return;
    this.down = { x: event.clientX, y: event.clientY, at: event.timeStamp };
    const box = this.stage.getBoundingClientRect();
    const across = (event.clientX - box.left) / box.width;
    if (this.finger !== null || (event.pointerType !== 'mouse' && across > 0.62)) return;
    this.finger = event.pointerId;
    this.stage.setPointerCapture(event.pointerId);
    this.from = { x: event.clientX, y: event.clientY };
    this.to = { ...this.from };
    this.show();
  };

  private readonly moved = (event: PointerEvent): void => {
    if (event.pointerId !== this.finger) return;
    this.to = { x: event.clientX, y: event.clientY };
    // A thumb that slides past the rim drags the stick along, so turning back
    // answers at once however far it has wandered.
    const dx = this.to.x - this.from.x;
    const dy = this.to.y - this.from.y;
    const size = Math.hypot(dx, dy);
    if (size > REACH * 1.25) {
      const over = 1 - (REACH * 1.25) / size;
      this.from = { x: this.from.x + dx * over, y: this.from.y + dy * over };
    }
    this.show();
  };

  private readonly end = (event: PointerEvent): void => {
    const still = Math.hypot(event.clientX - this.down.x, event.clientY - this.down.y) < 10;
    const quick = event.timeStamp - this.down.at < 260 && still;
    if (event.pointerId === this.finger) {
      this.finger = null;
      this.rest();
    }
    if (event.type === 'pointerup' && quick && !(event.target as HTMLElement).closest(TAKEN)) {
      this.onTap({ x: event.clientX, y: event.clientY });
    }
  };

  private show(): void {
    const box = this.stage.getBoundingClientRect();
    const v = this.vector;
    this.base.classList.add('on');
    this.base.style.transform = `translate(${this.from.x - box.left}px, ${this.from.y - box.top}px)`;
    this.knob.style.transform = `translate(${v.x * REACH}px, ${v.y * REACH}px)`;
  }
}
