/** The strokes the page draws itself: warnings, blows, sparks, dust, light, words. */
import type { Shape } from '../run/shapes';
import { Camera, SIN } from './camera';
import { frameOf, type Pic, type Sheet } from './art';

export const INK = '#0b0d1c';
export const FONT = '"Alegreya Sans", "Avenir Next", system-ui, sans-serif';
type Ctx = CanvasRenderingContext2D;
type P = [number, number];
/** The same wobble every time for the same place: a cut edge, not a shaking one. */
const wob = (n: number): number => {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s) - 0.5;
};

export function put(
  ctx: Ctx,
  cam: Camera,
  on: Sheet,
  tag: number,
  dir: number,
  frame: number,
  flip: boolean,
  x: number,
  z: number,
  h = 0,
  grow = 1,
  alpha = 1,
): void {
  const f = frameOf(on, tag, dir, frame);
  if (!f) return;
  const k = on.scale * cam.scale * grow;
  const px = Math.round(cam.px(x));
  const py = Math.round(cam.py(z, h));
  if (px < -600 || px > cam.width + 600) return;
  ctx.globalAlpha = alpha;
  if (flip) {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(-1, 1);
    ctx.drawImage(on.pic, f.x, f.y, f.w, f.h, -f.ax * k, -f.ay * k, f.w * k, f.h * k);
    ctx.restore();
  } else ctx.drawImage(on.pic, f.x, f.y, f.w, f.h, px - f.ax * k, py - f.ay * k, f.w * k, f.h * k);
  ctx.globalAlpha = 1;
}

const spare = typeof document === 'undefined' ? null : document.createElement('canvas');
/** The same figure as one flat color, for the instant a blow lands. */
export function flash(
  ctx: Ctx,
  cam: Camera,
  on: Sheet,
  tag: number,
  dir: number,
  frame: number,
  flip: boolean,
  x: number,
  z: number,
  color: string,
  alpha: number,
): void {
  const f = frameOf(on, tag, dir, frame);
  if (!f || !spare) return;
  const k = on.scale * cam.scale;
  const w = Math.ceil(f.w * k);
  const h = Math.ceil(f.h * k);
  if (spare.width < w) spare.width = w;
  if (spare.height < h) spare.height = h;
  const c = spare.getContext('2d')!;
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, spare.width, spare.height);
  c.drawImage(on.pic, f.x, f.y, f.w, f.h, 0, 0, w, h);
  // The whole figure in one color, for a few frames.
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(on.pic, f.x, f.y, f.w, f.h, 0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(Math.round(cam.px(x)), Math.round(cam.py(z)));
  if (flip) ctx.scale(-1, 1);
  // The body only: its shadow runs off to one side and stays dark.
  ctx.beginPath();
  ctx.ellipse(0, -0.5 * f.ay * k, f.ay * k * 0.45, f.ay * k * 0.58, 0, 0, 7);
  ctx.clip();
  ctx.drawImage(spare, 0, 0, w, h, -f.ax * k, -f.ay * k, w, h);
  ctx.restore();
}

// --- What is about to hurt ----------------------------------------------------

/** A shape's edge in metres, as points: exactly the shape the rules use. */
function edge(shape: Shape, share: number, m: (x: number, y: number) => P, u: number): P[][] {
  const at = (r: number, a: number): P => m(shape.x + Math.cos(a) * r, shape.y + Math.sin(a) * r);
  const round = (r: number): P[] =>
    Array.from({ length: 64 }, (_, i) => at(r * (1 + wob(i + r) * 0.012), (i / 64) * Math.PI * 2));
  switch (shape.kind) {
    case 'ring':
      return [round(shape.r * share)];
    case 'hollow':
      return share <= 0
        ? []
        : [round(shape.inner + (shape.r - shape.inner) * share), round(shape.inner).reverse()];
    case 'cone': {
      const n = 22;
      return [
        [
          at(0, 0),
          ...Array.from({ length: n + 1 }, (_, i) =>
            at(shape.r * share * (1 + wob(i) * 0.012), shape.angle + (i / n - 0.5) * shape.spread),
          ),
        ],
      ];
    }
    default: {
      const c = Math.cos(shape.angle);
      const s = Math.sin(shape.angle);
      const half = shape.width / 2;
      const spot = (l: number, w: number): P => m(shape.x + c * l - s * w, shape.y + s * l + c * w);
      const long = shape.length * share;
      const side: P[] = [];
      for (let i = 0; i <= 10; i += 1) side.push(spot((long * i) / 10, half + wob(i) * u * 0.05));
      for (let i = 10; i >= 0; i -= 1)
        side.push(spot((long * i) / 10, -half + wob(i + 40) * u * 0.05));
      return [side];
    }
  }
}
export function trace(ctx: Ctx, loops: P[][]): void {
  ctx.beginPath();
  for (const loop of loops) {
    loop.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  }
}
let stripes: { at: number; of: CanvasPattern } | null = null;
function stripe(ctx: Ctx, s: number): CanvasPattern {
  if (stripes?.at === s) return stripes.of;
  const n = Math.max(8, Math.round(s * 0.2));
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const t = c.getContext('2d')!;
  t.fillStyle = 'rgb(196 22 44 / 0.42)';
  t.fillRect(0, 0, n, n);
  t.strokeStyle = '#e3202b';
  t.lineWidth = n * 0.44;
  t.beginPath();
  for (const off of [-n, 0, n]) {
    t.moveTo(off - 2, n + 2);
    t.lineTo(off + n + 2, -2);
  }
  t.stroke();
  stripes = { at: s, of: ctx.createPattern(c, 'repeat')! };
  return stripes.of;
}

let waves: { at: number; step: number; of: CanvasPattern } | null = null;
/** The red of a tide on its way: waves of it, that run together as it gets here. */
export function ripples(ctx: Ctx, cam: Camera, share: number): void {
  const n = Math.max(12, Math.round(cam.scale * 0.42));
  const step = Math.round(share * 14);
  if (waves?.at !== cam.scale || waves.step !== step) {
    const c = document.createElement('canvas');
    c.width = n * 2;
    c.height = n;
    const t = c.getContext('2d')!;
    t.fillStyle = 'rgb(196 22 44 / 0.32)';
    t.fillRect(0, 0, n * 2, n);
    t.strokeStyle = '#e3202b';
    t.lineWidth = n * (0.14 + 0.92 * (step / 14) ** 1.7);
    t.beginPath();
    for (const down of [-0.5, 0.5, 1.5]) {
      t.moveTo(-n, n * down);
      for (let x = -n; x <= n * 3; x += n / 6)
        t.lineTo(x, n * (down + 0.17 * Math.sin((x / n) * Math.PI)));
    }
    t.stroke();
    waves = { at: cam.scale, step, of: ctx.createPattern(c, 'repeat')! };
  }
  waves.of.setTransform?.(new DOMMatrix().translate(cam.px(0), cam.py(0)));
  ctx.fillStyle = waves.of;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

/** The whole of a shape, traced: for whoever wants to fill it, or cut it out. */
export const whole = (
  ctx: Ctx,
  shape: Shape,
  m: (x: number, y: number) => [number, number],
  u: number,
): void => trace(ctx, edge(shape, 1, m, u));

/** Red laid on the stones with the stones' own lines back on top, filling as it comes. */
export function danger(
  ctx: Ctx,
  cam: Camera,
  shape: Shape,
  share: number,
  m: (x: number, y: number) => P,
  u: number,
  lines: (() => void) | null,
): void {
  const all = edge(shape, 1, m, u);
  ctx.save();
  trace(ctx, all);
  ctx.clip('evenodd');
  const pattern = stripe(ctx, cam.scale);
  pattern.setTransform?.(new DOMMatrix().translate(cam.px(0), cam.py(0)));
  ctx.fillStyle = pattern;
  ctx.fill('evenodd');
  trace(ctx, edge(shape, Math.max(0.02, share), m, u));
  ctx.fillStyle = '#e3202b';
  ctx.globalAlpha = 0.94;
  ctx.fill('evenodd');
  ctx.globalAlpha = 1;
  lines?.();
  trace(ctx, all);
  ctx.strokeStyle = share > 0.86 ? '#ffd9a8' : '#ff6a45';
  ctx.lineWidth = cam.scale * 0.13;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
  trace(ctx, all);
  ctx.strokeStyle = INK;
  ctx.lineWidth = cam.scale * 0.022;
  ctx.stroke();
}
export function landed(
  ctx: Ctx,
  cam: Camera,
  shape: Shape,
  age: number,
  m: (x: number, y: number) => P,
  u: number,
): void {
  const t = age / 220;
  if (t >= 1) return;
  // A print doesn't fade: a white-hot instant, then an edge that thins to nothing.
  trace(ctx, edge(shape, 1, m, u));
  ctx.lineJoin = 'round';
  if (t < 0.22) {
    ctx.fillStyle = '#fff3cf';
    ctx.fill('evenodd');
  }
  const w = cam.scale * 0.2 * (1 - t);
  ctx.lineWidth = w + cam.scale * 0.07;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = w;
  ctx.strokeStyle = t < 0.4 ? '#fff3cf' : '#ff7a3c';
  ctx.stroke();
}

// --- Blows -------------------------------------------------------------------

/** A crescent, cut out: fat in the middle, sharp at both ends, and gone before you've looked at it. */
export function crescent(
  ctx: Ctx,
  cam: Camera,
  x: number,
  z: number,
  h: number,
  angle: number,
  r: number,
  t: number,
  back: boolean,
  fat: number,
  colors: readonly [string, string],
): void {
  if (t >= 1) return;
  const sweep = 2.5;
  const way = back ? -1 : 1;
  const head = angle + way * (-sweep / 2 + sweep * Math.min(1, t * 1.9));
  const tail = angle + way * (-sweep / 2 + sweep * Math.max(0, t * 1.5 - 0.5));
  const spot = (a: number, q: number): P => [
    cam.px(x + Math.cos(a) * q),
    cam.py(z + Math.sin(a) * q, h),
  ];
  const band = (f: number): void => {
    const outer: P[] = [];
    const inner: P[] = [];
    for (let i = 0; i <= 16; i += 1) {
      const k = i / 16;
      const a = tail + (head - tail) * k;
      const w = Math.sin(Math.PI * Math.pow(k, 1.6)) * f;
      outer.push(spot(a, r + w * 0.45));
      inner.push(spot(a, r - w));
    }
    trace(ctx, [[...outer, ...inner.reverse()]]);
  };
  band(fat);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = cam.scale * 0.075;
  ctx.stroke();
  ctx.fillStyle = colors[1];
  ctx.fill();
  band(fat * 0.55);
  ctx.fillStyle = colors[0];
  ctx.fill();
}

export interface Mote {
  x: number;
  z: number;
  h: number;
  vx: number;
  vz: number;
  vh: number;
  age: number;
  life: number;
  size: number;
  kind: 'chip' | 'dust' | 'ember' | 'soul';
  color: string;
  turn: number;
}
const G = 9;
export class Motes {
  private list: Mote[] = [];
  add(mote: Partial<Mote> & Pick<Mote, 'x' | 'z' | 'kind'>): void {
    if (this.list.length > 160) this.list.shift();
    this.list.push({
      h: 0,
      vx: 0,
      vz: 0,
      vh: 0,
      age: 0,
      life: 500,
      size: 0.1,
      color: '#fff3cf',
      turn: Math.random() * 6,
      ...mote,
    });
  }
  chips(x: number, z: number, h: number, n: number, speed: number, color: string): void {
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.5 + Math.random() * 0.8);
      this.add({
        x,
        z,
        h,
        kind: 'chip',
        vx: Math.cos(a) * v,
        vz: Math.sin(a) * v,
        vh: 1 + Math.random() * 2.6,
        life: 260 + Math.random() * 180,
        size: 0.09 + Math.random() * 0.1,
        color,
        turn: a,
      });
    }
  }
  dust(x: number, z: number, n: number, out: number, color = '#8c93ad', size = 0.26): void {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      this.add({
        x: x + Math.cos(a) * out * 0.3,
        z: z + Math.sin(a) * out * 0.3,
        h: 0.05,
        kind: 'dust',
        vx: Math.cos(a) * out,
        vz: Math.sin(a) * out,
        vh: 0.5 + Math.random() * 0.5,
        life: 480 + Math.random() * 260,
        size: size * (0.7 + Math.random() * 0.7),
        color,
      });
    }
  }
  clear(): void {
    this.list = [];
  }
  step(ms: number): void {
    const s = ms / 1000;
    for (const m of this.list) {
      m.age += ms;
      m.x += m.vx * s;
      m.z += m.vz * s;
      m.h = Math.max(0, m.h + m.vh * s);
      if (m.kind === 'chip') m.vh -= G * s;
      if (m.kind === 'dust') {
        m.vx *= 0.94;
        m.vz *= 0.94;
      }
      if (m.kind === 'soul' || m.kind === 'ember') m.vx += Math.sin(m.age / 140 + m.turn) * 0.05;
    }
    this.list = this.list.filter((m) => m.age < m.life);
  }
  draw(ctx: Ctx, cam: Camera, near: boolean): void {
    for (const m of this.list) {
      if ((m.kind === 'dust') === near) continue;
      const t = m.age / m.life;
      const x = cam.px(m.x);
      const y = cam.py(m.z, m.h);
      const s = m.size * cam.scale;
      ctx.lineJoin = 'round';
      if (m.kind === 'dust') {
        // Smoke in a print shrinks away; it doesn't fade.
        const r = s * (t < 0.2 ? 0.5 + t * 2.5 : 1 - (t - 0.2) * 1.2);
        if (r <= 0.5) continue;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 7);
        ctx.fillStyle = m.color;
        ctx.fill();
        ctx.lineWidth = cam.scale * 0.03;
        ctx.strokeStyle = INK;
        ctx.stroke();
        continue;
      }
      const long = m.kind === 'chip' ? s * 2.4 * (1 - t) : s * (1 - t * 0.7);
      const wide = m.kind === 'chip' ? s * 0.55 * (1 - t) : s * 0.6 * (1 - t * 0.7);
      const a =
        m.kind === 'chip'
          ? Math.atan2(m.vz * SIN - m.vh * 0.7, m.vx)
          : -Math.PI / 2 + Math.sin(m.age / 90 + m.turn) * 0.4;
      const c = Math.cos(a);
      const n = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(x + c * long, y + n * long);
      ctx.lineTo(x - n * wide, y + c * wide);
      ctx.lineTo(x - c * long * 0.6, y - n * long * 0.6);
      ctx.lineTo(x + n * wide, y - c * wide);
      ctx.closePath();
      ctx.lineWidth = cam.scale * 0.035;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = m.color;
      ctx.fill();
    }
  }
}

interface Word {
  text: string;
  x: number;
  z: number;
  h: number;
  age: number;
  life: number;
  size: number;
  color: string;
  drift: number;
}
export class Words {
  private list: Word[] = [];
  say(
    text: string,
    x: number,
    z: number,
    h: number,
    size: number,
    color: string,
    life = 700,
  ): void {
    if (this.list.length > 14) this.list.shift();
    this.list.push({
      text,
      x: x + (Math.random() - 0.5) * 0.4,
      z,
      h,
      age: 0,
      life,
      size,
      color,
      drift: (Math.random() - 0.5) * 0.5,
    });
  }
  clear(): void {
    this.list = [];
  }
  draw(ctx: Ctx, cam: Camera, ms: number): void {
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const w of this.list) {
      w.age += ms;
      const t = w.age / w.life;
      const pop = t < 0.12 ? 0.6 + (t / 0.12) * 0.6 : 1.2 - Math.min(0.2, (t - 0.12) * 1.6);
      ctx.globalAlpha = t > 0.75 ? Math.max(0, 1 - (t - 0.75) * 4) : 1;
      ctx.font = `800 ${Math.round(w.size * cam.ratio * pop)}px ${FONT}`;
      const x = cam.px(w.x + w.drift * t);
      const y = cam.py(w.z, w.h + 0.7 * (1 - (1 - t) * (1 - t)));
      ctx.lineWidth = w.size * cam.ratio * 0.26;
      ctx.strokeStyle = INK;
      ctx.strokeText(w.text, x, y);
      ctx.fillStyle = w.color;
      ctx.fillText(w.text, x, y);
    }
    ctx.globalAlpha = 1;
    this.list = this.list.filter((w) => w.age < w.life);
  }
}

/** Light laid over the print: a soft round of it, once drawn and then only stretched. */
const pools = new Map<string, HTMLCanvasElement>();
export function glow(
  ctx: Ctx,
  cam: Camera,
  x: number,
  z: number,
  h: number,
  r: number,
  color: string,
  alpha: number,
): void {
  let pool = pools.get(color);
  if (!pool) {
    pool = document.createElement('canvas');
    pool.width = pool.height = 128;
    const c = pool.getContext('2d')!;
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgb(${color} / 1)`);
    g.addColorStop(0.4, `rgb(${color} / 0.45)`);
    g.addColorStop(1, `rgb(${color} / 0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    pools.set(color, pool);
  }
  const s = r * cam.scale;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.drawImage(pool, cam.px(x) - s, cam.py(z, h) - s, s * 2, s * 2);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

export interface Cut {
  pic: Pic;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
}
/** The room itself, and a piece cut out of it, in the same place to the pixel. */
export function plate(
  ctx: Ctx,
  cam: Camera,
  pic: Pic,
  room: { w: number; h: number; top: number; px: number },
  cut?: Cut,
  down = 0,
): void {
  const k = cam.scale / room.px;
  const left = cam.width / 2 - (room.w / room.px / 2 + cam.x) * cam.scale + cam.shakeX;
  const top = cam.height / 2 - (room.top - cam.y) * cam.scale + cam.shakeY;
  if (cut)
    ctx.drawImage(
      cut.pic,
      left + cut.x * k,
      top + cut.y * k + down * cam.scale,
      cut.w * k,
      cut.h * k,
    );
  else ctx.drawImage(pic, left, top, room.w * k, room.h * k);
}
