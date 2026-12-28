import { MASONRY_TILE, SAND_TILE, WALL_TILE, WATER_TILE } from '../data/tiles';
import { findName, type Find, type Hero, type Thing } from '../run/gear';
import type { FoeKind } from '../run/foes';
import { KIT } from '../run/kit';
import type { Layout, PlaceId } from '../run/layouts';
import { REGIONS, type Stop } from '../run/road';
import type { Shape } from '../run/shapes';
import { dist } from '../run/shapes';
import type { Danger, Foe, Sim, SimEvent } from '../run/sim';
import type { Point } from '../systems/MovementSystem';
import type { ClassId } from '../types/ids';
import {
  ART,
  file,
  Heading,
  keepOnly,
  picture,
  sheet,
  unpack,
  type Pic,
  type PlaceArt,
  type Sheet,
} from './art';
import { Camera, SIN, U } from './camera';
import {
  crescent,
  danger,
  FONT,
  flash,
  glow,
  INK,
  landed,
  Motes,
  put,
  ripples,
  trace,
  whole,
  Words,
} from './ink';
import { findKey, markPicture } from './icons';

/**
 * Draws a place and whoever is in it, in ink. It reads a `Sim` and never writes
 * one: everything it needs is a layout, a sim, the ways on, and the events of
 * the last step.
 */
export interface Waiting extends Point {
  hero: Hero;
  /** How many of the six nights they have won. */
  won: number;
}
export interface Scene {
  sim: Sim | null;
  ways: readonly Stop[];
  waiting: readonly Waiting[];
  racks: readonly (readonly { thing: Thing; hung: boolean }[])[];
  asking: Point | null;
}

const TITLE = '"Grenze Gotisch", "Alegreya", Georgia, serif';
const PAPER = '#f3ead2';
const GOLD = '#ffd66e';
const RED = '#e3202b';
const COLD = '#a8f5f0';
/** The rows of a hero's sheet: the fourth and the third are each class's own two. */
const HERO = {
  idle: 0,
  run: 1,
  strike: 2,
  heavy: 3,
  raise: 4,
  hurt: 5,
  dead: 6,
  stand: 7,
} as const;
const FOE = { walk: 0, aim: 1, swing: 2, dash: 3, open: 4, dead: 5, stand: 6 } as const;
/** Whoever has two legs stands on them until they have seen you. */
const STOOD: ReadonlySet<FoeKind> = new Set([
  'rag',
  'raider',
  'goblin',
  'miner',
  'big-rag',
  'big-goblin',
  'hollis',
  'deckhand',
  'monkey',
  'brinebeard',
]);
const KING = { walk: 0, wail: 1, grave: 2, aim: 3, dash: 4, swing: 5, open: 6, dead: 7 } as const;
const WIGHT = { walk: 0, aim: 1, swing: 2, open: 3, dead: 4 } as const;
const STEEL = ['#fffdf0', '#ffc35a'] as const;
const HOT = ['#fff3cf', '#ff7a3c'] as const;
const RUST = ['#f4eede', '#c9524a'] as const;
const PALE = ['#e9f7ef', '#5da39c'] as const;

interface Standing {
  z: number;
  draw: () => void;
}
type Doing = 'swing' | 'crush' | 'raise' | 'loose' | 'cast';
interface Body {
  heading: Heading;
  at: number;
  long: number;
  doing: Doing;
  back: boolean;
  walked: number;
  x: number;
  y: number;
  hitAt: number;
  name: string;
  side: number;
}
const body = (angle = 0): Body => ({
  heading: new Heading(angle),
  at: -1e9,
  long: 300,
  doing: 'swing',
  back: false,
  walked: 0,
  x: NaN,
  y: 0,
  hitAt: -1e9,
  name: '',
  side: 0,
});
interface Arc {
  x: number;
  z: number;
  h: number;
  angle: number;
  r: number;
  age: number;
  long: number;
  back: boolean;
  fat: number;
  colors: readonly [string, string];
}
interface Flight {
  from: Point;
  to: Point;
  age: number;
  long: number;
  look: 'arrow' | 'bolt' | 'knife';
  color: string;
}

/** What a bolt burns like, by the staff it leaves. */
const BOLT: Partial<Record<string, string>> = {
  'driftwood-staff': '#9fe3f2',
  'reed-staff': '#8fe07a',
  'sea-glass-staff': '#6fe6cf',
  'hedge-staff': '#ffd95e',
  'stolen-staff': '#c79bff',
  'barrow-staff': '#c79bff',
  'apprentice-staff': '#a5c8ff',
  'blasting-rod': '#ff6a45',
};

export const sheetsOf = (hero: Hero): string[] => [hero.suit.id, hero.arms.id];
export const standsOf = (hero: Hero): string[] => [`${hero.suit.id}-s`, `${hero.arms.id}-s`];
const CALLS: Partial<Record<FoeKind, readonly FoeKind[]>> = { 'big-rat': ['rat'], hollis: ['rag'] };
export function sheetsFor(kinds: Iterable<FoeKind>): string[] {
  const all = new Set<string>();
  for (const kind of kinds) {
    for (const one of [kind, ...(CALLS[kind] ?? [])]) {
      if (one === 'wight') {
        all.add('wight0');
        all.add('wight1');
      } else all.add(one);
    }
  }
  return [...all];
}
const platesOf = (place: PlaceId): string[] => [
  place,
  `${place}-lamp`,
  ...(ART.places[place]?.up.length ? [`${place}-up`, `${place}-up-lamp`] : []),
  ...(ART.files[`${place}-sea`] ? [`${place}-sea`] : []),
];
/** Pixels to a metre of a place's sea, which is drawn at half the size of the rest. */
const SEA_PX = 68;
const FOAM = '#d9f6f4';

export class InkView {
  readonly canvas: HTMLCanvasElement;
  readonly camera = new Camera();
  now = 0;
  /** Whether there is anything to look at yet. */
  ready = false;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly parent: HTMLElement;
  private readonly hurt = document.createElement('div');
  private layout: Layout | null = null;
  private place: PlaceId = 'inn';
  private art: PlaceArt | null = null;
  private night = 0;
  private lines: HTMLCanvasElement | null = null;
  private dusk: { floor: Pic; up: Pic | undefined } | null = null;
  private floor: Path2D | null = null;
  private water: { x: number; z: number; n: number }[] = [];
  /** The ground the sea takes, a spot to a tile. */
  private sands: { x: number; z: number; n: number }[] = [];
  private bodies = new Map<object, Body>();
  private worn = new Map<object, { suit: string; arms: string }>();
  private arcs: Arc[] = [];
  private flights: Flight[] = [];
  private lands: { shape: Shape; age: number }[] = [];
  private readonly motes = new Motes();
  private readonly words = new Words();
  private shakeBy = 0;
  private shakeMs = 0;
  private emberMs = 0;
  private sure = true;
  private wick = { x: 0, z: 0 };
  private slow = 0;
  /** Where the sea comes up to, as a line: as foam and as a warning. */
  private shore: Record<'foam' | 'red' | 'hot', HTMLCanvasElement> | null = null;
  /** When the tide last came in, and when it last turned to go. */
  private wavedAt = -1e9;
  private ebbedAt = -1e9;
  private darkLayer = document.createElement('canvas');
  private seaLayer = document.createElement('canvas');
  private lampLayer = document.createElement('canvas');
  private wallLayer = document.createElement('canvas');
  private lampMask: HTMLCanvasElement | null = null;
  private wounded = '';
  private fell = -1;

  constructor(parent: HTMLElement) {
    this.parent = parent;
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-label', 'The road');
    this.hurt.className = 'hurt';
    const ctx = this.canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('this browser has no 2D canvas');
    this.ctx = ctx;
    parent.prepend(this.canvas, this.hurt);
    this.resize();
  }

  resize(): void {
    this.camera.resize(this.parent.clientWidth || 1, this.parent.clientHeight || 1);
    if (this.canvas.width !== this.camera.width) this.canvas.width = this.camera.width;
    if (this.canvas.height !== this.camera.height) this.canvas.height = this.camera.height;
    this.sure = true;
  }

  /** Told how long each frame took, and draws fewer pixels if a phone can't keep up. */
  measure(ms: number): void {
    this.slow = this.slow * 0.97 + (ms > 24 && ms < 90 ? 1 : 0) * 0.03;
    if (this.slow > 0.6 && this.camera.thrift()) {
      this.slow = 0;
      this.resize();
    }
  }

  // --- Getting the prints ---------------------------------------------------------

  /** Everything a place and whoever is in it are drawn from. Lets go of the last place first. */
  async load(
    place: PlaceId,
    sheets: readonly string[],
    told?: (share: number) => void,
  ): Promise<void> {
    this.ready = false;
    const names = [
      ...new Set([
        ...platesOf(place),
        ...(ART.places[place]?.flames.length ? ['flame'] : []),
        'wick',
        'calling',
        ...sheets,
      ]),
    ];
    keepOnly(new Set(names));
    this.dusk = null;
    this.lines = null;
    this.shore = null;
    let got = 0;
    // The files side by side, and the unpacking one after another, which is what a phone minds.
    await Promise.all(
      names.map(async (name) => {
        await file(name);
        told?.((got += 1) / (names.length * 1.25));
      }),
    );
    for (const name of names) {
      await unpack(name);
      told?.(Math.min(1, (got += 0.25) / (names.length * 1.25)));
    }
  }
  /** Fetched for later, and not unpacked. */
  fetch(place: PlaceId | null, sheets: readonly string[]): void {
    for (const name of [...(place ? platesOf(place) : []), ...sheets])
      void file(name).catch(() => undefined);
  }
  /** Something put on, which nobody waits for: the old one is drawn until it is there. */
  want(sheets: readonly string[]): Promise<unknown> {
    return Promise.all(sheets.map(unpack)).catch(() => undefined);
  }

  /** Somewhere new, with nothing of the last place still in the air. */
  enter(layout: Layout, place: PlaceId, night: number, at: Point): void {
    this.layout = layout;
    this.place = place;
    this.art = ART.places[place];
    this.night = night;
    this.camera.layout = { width: layout.width, height: layout.height };
    this.bodies = new Map();
    this.worn = new Map();
    this.arcs = [];
    this.flights = [];
    this.lands = [];
    this.motes.clear();
    this.words.clear();
    this.shakeMs = 0;
    this.fell = -1;
    this.sure = true;
    this.wavedAt = this.ebbedAt = -1e9;
    this.wick = { x: this.camera.mx(at.x) - 0.55, z: this.camera.mz(at.y) - 0.15 };
    this.ground(layout);
    this.lines = null;
    this.inked();
    this.darken();
    this.ready = true;
    this.wound('');
  }

  /** Where the red may go, and where the water is. */
  private ground(layout: Layout): void {
    const floor = new Path2D();
    this.water = [];
    this.sands = [];
    const T = 64 / U;
    const left = -layout.width / U / 2;
    const top = -layout.height / U / 2;
    layout.map.forEach((row, r) => {
      const wall = (c: number): boolean => row[c] === WALL_TILE || row[c] === MASONRY_TILE;
      for (let c = 0; c < row.length; c += 1) {
        if (row[c] === WATER_TILE)
          this.water.push({ x: left + (c + 0.5) * T, z: top + (r + 0.5) * T, n: r * 7 + c * 3 });
        if (layout.tidal && row[c] === SAND_TILE)
          this.sands.push({ x: left + (c + 0.5) * T, z: top + (r + 0.5) * T, n: r * 7 + c * 3 });
        if (wall(c)) continue;
        const from = c;
        while (c + 1 < row.length && !wall(c + 1)) c += 1;
        // Off the edge of the map too, where there is no wall to stop it.
        const x0 = from === 0 ? left - 9 : left + from * T;
        const x1 = c === row.length - 1 ? -left + 9 : left + (c + 1) * T;
        const z0 = r === 0 ? top - 9 : top + r * T;
        const z1 = r === layout.map.length - 1 ? -top + 9 : top + (r + 1) * T;
        floor.rect(x0, z0 * SIN, x1 - x0, (z1 - z0) * SIN + 0.004);
      }
    });
    this.floor = floor;
  }

  /** The place's own ink and nothing else, to go back over the red. */
  private inked(): HTMLCanvasElement | null {
    if (this.lines) return this.lines;
    const pic = picture(`${this.place}-lamp`);
    if (!pic || !this.art) return null;
    const c = document.createElement('canvas');
    c.width = Math.round(this.art.w * 0.6);
    c.height = Math.round(this.art.h * 0.6);
    const x = c.getContext('2d', { willReadFrequently: true })!;
    x.imageSmoothingQuality = 'high';
    x.drawImage(pic, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height);
    const p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const v = p[i]! * 0.4 + p[i + 1]! * 0.45 + p[i + 2]! * 0.15;
      p[i] = 11;
      p[i + 1] = 13;
      p[i + 2] = 28;
      p[i + 3] = v < 34 ? 235 : v < 74 ? (74 - v) * 5.9 : 0;
    }
    x.putImageData(d, 0, 0);
    this.lines = c;
    return c;
  }

  /** The edge of the sea, three ways: worn off the print of it, so it is where the water really stops. */
  private shoreline(): Record<'foam' | 'red' | 'hot', HTMLCanvasElement> | null {
    if (this.shore) return this.shore;
    const sea = picture(`${this.place}-sea`);
    if (!sea) return null;
    const w = Math.round(sea.width / 2);
    const h = Math.round(sea.height / 2);
    const blank = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return [c, c.getContext('2d')!];
    };
    const [inner, i] = blank();
    i.drawImage(sea, 0, 0, w, h);
    i.globalCompositeOperation = 'destination-in';
    const by = SEA_PX * 0.042;
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2;
      i.drawImage(sea, Math.cos(a) * by, Math.sin(a) * by, w, h);
    }
    const line = (color: string): HTMLCanvasElement => {
      const [c, x] = blank();
      x.drawImage(sea, 0, 0, w, h);
      x.globalCompositeOperation = 'destination-out';
      x.drawImage(inner, 0, 0);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = color;
      x.fillRect(0, 0, w, h);
      return c;
    };
    this.shore = { foam: line(FOAM), red: line('#ff6a45'), hot: line('#ffd9a8') };
    return this.shore;
  }

  /** The near shore is printed by a low sun. Each step on, the evening is laid over it, and the lamp counts for more. */
  private darken(): void {
    this.dusk = null;
    if (!['strand', 'cut', 'road'].includes(this.place.split('-')[0]!) || this.night < 0.1) return;
    const share = Math.min(1, this.night * 1.45);
    const mix = (to: number): number => Math.round(255 + (to - 255) * share);
    const tint = (name: string): Pic | undefined => {
      const pic = picture(name);
      if (!pic) return undefined;
      const c = document.createElement('canvas');
      c.width = pic.width;
      c.height = pic.height;
      const x = c.getContext('2d')!;
      x.drawImage(pic, 0, 0);
      x.globalCompositeOperation = 'multiply';
      x.fillStyle = `rgb(${mix(104)} ${mix(112)} ${mix(186)})`;
      x.fillRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = 'destination-in';
      x.drawImage(pic, 0, 0);
      return c;
    };
    const floor = tint(this.place);
    if (floor) this.dusk = { floor, up: tint(`${this.place}-up`) };
  }

  // --- The moments ------------------------------------------------------------------

  private of(who: object): Body {
    let b = this.bodies.get(who);
    if (!b) this.bodies.set(who, (b = body()));
    return b;
  }
  private shake(by: number, ms: number): void {
    if (this.shakeMs > 0 && by < this.shakeBy * 0.7) return;
    this.shakeBy = by;
    this.shakeMs = ms;
  }
  private act(b: Body, doing: Doing, long: number): void {
    b.at = this.now;
    b.long = long;
    b.doing = doing;
  }
  /** What a foot or a fall kicks up here. */
  private dustOf(): string {
    const land = this.place.split('-')[0]!;
    return (
      {
        strand: '#f0cd97',
        cut: '#e6bd8c',
        road: '#d8c58c',
        mill: '#a9b98a',
        greyford: '#a9b98a',
        fen: '#8fa98c',
        inn: '#c9a273',
      }[land] ?? '#8c93ad'
    );
  }
  private tall(foe: Foe): number {
    const s = sheet(this.sheetOf(foe));
    const f = s?.frames.get(0);
    return f && s ? (f.ay * s.scale) / Math.cos(0.78) + (foe.row.floats ? 0.5 : 0) : 1.8;
  }
  private sheetOf(foe: Foe): string {
    return foe.kind === 'wight'
      ? Math.round(foe.home.x + foe.home.y) % 2
        ? 'wight1'
        : 'wight0'
      : foe.kind;
  }

  hear(events: readonly SimEvent[], sim: Sim): void {
    const cam = this.camera;
    const p = sim.player;
    const px = cam.mx(p.x);
    const pz = cam.mz(p.y);
    const { motes, words } = this;
    for (const e of events) {
      switch (e.kind) {
        case 'cast': {
          const b = this.of(p);
          b.heading.face(e.toward.x - p.x, e.toward.y - p.y);
          if (sim.hero.classId === 'warrior') this.act(b, 'crush', 620);
          break;
        }
        case 'swing': {
          const who = e.by ?? p;
          const b = this.of(who);
          const angle = Math.atan2(e.toward.y - who.y, e.toward.x - who.x);
          b.heading.face(e.toward.x - who.x, e.toward.y - who.y);
          if (e.by) {
            const big = e.by.row.boss ?? false;
            const mid = e.by.row.big ?? false;
            this.act(b, 'swing', big ? 420 : 340);
            const claws = [
              'rat',
              'crab',
              'crawler',
              'lurker',
              'big-rat',
              'big-crab',
              'big-crawler',
              'big-lurker',
              'wisp',
              'monkey',
            ].includes(e.by.kind);
            if (!claws)
              this.arcs.push({
                x: cam.mx(e.by.x),
                z: cam.mz(e.by.y),
                h: big ? 1.1 : 0.7,
                angle,
                r: big ? 1.75 : mid ? 1.35 : 1.05,
                age: -90,
                long: 190,
                back: false,
                fat: big ? 0.42 : 0.26,
                colors: e.by.kind === 'wight' || e.by.kind === 'king' ? PALE : RUST,
              });
          } else {
            const slam = b.doing === 'crush' && this.now - b.at < 620;
            if (!slam) {
              b.back = !b.back;
              this.act(b, 'swing', 280);
            }
            this.arcs.push({
              x: px,
              z: pz,
              h: slam ? 0.4 : 0.75,
              angle,
              r: slam ? 1.7 : 1.3,
              age: 0,
              long: slam ? 260 : 190,
              back: b.back,
              fat: slam ? 0.62 : 0.36,
              colors: slam ? HOT : STEEL,
            });
          }
          break;
        }
        case 'shot':
        case 'bolt': {
          const b = this.of(p);
          b.heading.face(e.to.x - p.x, e.to.y - p.y);
          this.act(b, e.kind === 'shot' ? 'loose' : 'cast', e.kind === 'shot' ? 260 : 300);
          this.flights.push({
            from: { ...e.from },
            to: { ...e.to },
            age: 0,
            long: e.kind === 'shot' ? 110 : 150,
            look: e.kind === 'shot' ? 'arrow' : 'bolt',
            color: BOLT[sim.hero.arms.id] ?? '#ffb03a',
          });
          break;
        }
        case 'thrown':
          this.flights.push({
            from: { ...e.from },
            to: { ...e.to },
            age: 0,
            long: 130,
            look: 'knife',
            color: '#dfe8ec',
          });
          break;
        case 'burst':
          if (e.r > 65) {
            this.lands.push({ shape: { kind: 'ring', x: e.at.x, y: e.at.y, r: e.r }, age: 60 });
            motes.dust(
              cam.mx(e.at.x),
              cam.mz(e.at.y),
              7,
              1.9,
              e.cold ? '#bfeef0' : this.dustOf(),
              0.2,
            );
          }
          if (e.r > 80) this.shake(0.07, 170);
          break;
        case 'hit': {
          const hx = cam.mx(e.at.x);
          const hz = cam.mz(e.at.y);
          const got = e.amount - e.absorbed;
          if (e.foe) {
            const tall = this.tall(e.foe);
            const big = e.foe.row.big ?? false;
            this.of(e.foe).hitAt = this.now;
            motes.chips(
              hx,
              hz + 0.1,
              tall * 0.5,
              e.heavy ? 9 : 4,
              e.heavy ? 3.4 : 2.2,
              e.shell ? '#b9c4d0' : e.crit ? '#ffb03a' : '#fff3cf',
            );
            if (got > 0)
              words.say(
                String(got),
                hx,
                hz,
                tall + (big ? 0.1 : 0.2),
                e.heavy || e.crit ? 26 : 18,
                e.crit ? '#ffc247' : e.shell ? '#a9b3c2' : e.heavy ? '#fff3cf' : '#e6e2d2',
                e.heavy ? 850 : 620,
              );
            if (e.heavy) this.shake(e.crit ? 0.09 : 0.06, 160);
          } else {
            this.of(p).hitAt = this.now;
            if (got > 0) words.say(`-${got}`, hx, hz, 1.9, e.heavy ? 26 : 19, '#ff6a4d', 800);
            if (e.absorbed > 0) words.say(`(${e.absorbed})`, hx, hz, 2.2, 16, COLD, 620);
            motes.chips(hx, hz, 0.9, e.heavy ? 8 : 3, 2.6, got > 0 ? '#ff6a4d' : COLD);
            if (e.heavy && got > 0) {
              this.shake(0.15, 260);
              this.hurt.classList.remove('on');
              void this.hurt.offsetWidth;
              this.hurt.classList.add('on');
            }
          }
          break;
        }
        case 'missed':
          words.say('Missed you', cam.mx(e.at.x), cam.mz(e.at.y), 1.9, 17, COLD, 620);
          break;
        case 'land':
          this.lands.push({ shape: e.shape, age: 0 });
          if (e.shape.kind === 'ring')
            motes.dust(
              cam.mx(e.shape.x),
              cam.mz(e.shape.y),
              e.shape.r > 120 ? 12 : 6,
              (e.shape.r / U) * 1.1,
              this.dustOf(),
              0.2,
            );
          if (e.keg) {
            for (let i = 0; i < 22; i += 1)
              motes.add({
                x: cam.mx(e.shape.x) + (Math.random() - 0.5) * 1.4,
                z: cam.mz(e.shape.y) + (Math.random() - 0.5),
                h: Math.random() * 0.8,
                vh: 1.5 + Math.random() * 2.5,
                kind: 'ember',
                color: i % 3 ? '#ff9a2e' : '#ff5a3c',
                size: 0.16,
                life: 700,
              });
            this.shake(0.16, 300);
          } else if (e.shape.kind !== 'lane') this.shake(e.struck ? 0.11 : 0.05, 190);
          break;
        case 'wind-up':
          this.of(e.by).name = e.name;
          if (!e.light && (e.by.row.big || sim.foes.filter((foe) => foe.awake).length < 3))
            words.say(
              e.name,
              cam.mx(e.by.x),
              cam.mz(e.by.y),
              this.tall(e.by) + 0.2,
              e.by.row.big ? 19 : 16,
              '#ff9d86',
              900,
            );
          break;
        case 'open':
          if (e.by.row.big)
            words.say(
              'Off balance',
              cam.mx(e.by.x),
              cam.mz(e.by.y),
              this.tall(e.by) + 0.2,
              19,
              GOLD,
              1100,
            );
          break;
        case 'heal': {
          if (e.amount > 8) {
            this.act(this.of(p), 'raise', 420);
            for (let i = 0; i < 9; i += 1)
              motes.add({
                x: px + (Math.random() - 0.5) * 0.8,
                z: pz + (Math.random() - 0.5) * 0.4,
                h: Math.random() * 0.6,
                vh: 1.1 + Math.random(),
                kind: 'soul',
                color: '#9be08a',
                size: 0.12,
                life: 800,
              });
          }
          words.say(
            `+${e.amount}`,
            cam.mx(e.at.x),
            cam.mz(e.at.y),
            2,
            e.amount > 8 ? 24 : 16,
            '#9be08a',
            900,
          );
          break;
        }
        case 'say':
          if (e.tone === 'reward' && !sim.peaceful) this.act(this.of(p), 'raise', 420);
          words.say(
            e.text,
            cam.mx(e.at.x),
            cam.mz(e.at.y),
            2.15,
            e.tone === 'dim' ? 16 : 20,
            { reward: '#ffc247', skill: COLD, dim: '#c9cfe0', heal: '#9be08a' }[e.tone],
            e.tone === 'dim' ? 750 : 1100,
          );
          break;
        case 'took':
          this.act(this.of(p), 'raise', 520);
          for (let i = 0; i < 14; i += 1)
            motes.add({
              x: px + (Math.random() - 0.5) * 0.9,
              z: pz,
              h: Math.random() * 1.2,
              vh: 1.4 + Math.random() * 1.4,
              kind: 'ember',
              color: i % 2 ? GOLD : '#ff9a2e',
              size: 0.13,
              life: 800,
            });
          words.say(findName(e.find), px, pz, 2.2, 21, GOLD, 1300);
          break;
        case 'arrive':
        case 'splash':
          motes.dust(
            cam.mx(e.at.x),
            cam.mz(e.at.y),
            7,
            1.1,
            e.kind === 'splash' ? '#9fc4d6' : this.dustOf(),
            0.22,
          );
          break;
        case 'sack':
          for (let i = 0; i < 8; i += 1)
            motes.add({
              x: cam.mx(e.at.x),
              z: cam.mz(e.at.y),
              h: 0.3,
              vx: (Math.random() - 0.5) * 2,
              vh: 2 + Math.random() * 2,
              kind: 'chip',
              color: GOLD,
              size: 0.12,
              life: 520,
            });
          break;
        case 'stage': {
          this.shake(0.22, 520);
          const x = cam.mx(e.by.x);
          const z = cam.mz(e.by.y);
          const color = e.by.kind === 'king' ? COLD : '#ff8a4a';
          for (let i = 0; i < 22; i += 1)
            motes.add({
              x: x + (Math.random() - 0.5) * 2,
              z: z + (Math.random() - 0.5) * 1.2,
              h: Math.random() * 1.5,
              vh: 1.5 + Math.random() * 2,
              kind: 'soul',
              color,
              size: 0.17,
              life: 1200 + Math.random() * 500,
            });
          break;
        }
        case 'tide':
          if (e.state === 'in') {
            this.wavedAt = this.now;
            this.shake(0.1, 420);
          } else if (e.state === 'out') this.ebbedAt = this.now;
          break;
        case 'seal':
          this.shake(e.shut ? 0.15 : 0.08, 350);
          break;
        case 'death': {
          const x = cam.mx(e.at.x);
          const z = cam.mz(e.at.y);
          const big = e.foe?.row.big ?? false;
          const dead = e.foe?.kind === 'wight' || e.foe?.kind === 'king' || e.foe?.kind === 'wisp';
          motes.dust(
            x,
            z,
            big ? 18 : 8,
            big ? 2.4 : 1.3,
            dead ? '#6d7898' : this.dustOf(),
            big ? 0.36 : 0.2,
          );
          if (dead)
            for (let i = 0; i < (big ? 26 : 9); i += 1)
              motes.add({
                x: x + (Math.random() - 0.5) * (big ? 1.8 : 0.7),
                z: z + (Math.random() - 0.5) * 0.6,
                h: Math.random() * 1.4,
                vh: 0.8 + Math.random() * 1.6,
                kind: 'soul',
                color: e.foe?.kind === 'wisp' ? '#a6f08a' : COLD,
                size: big ? 0.2 : 0.14,
                life: 1100 + Math.random() * 1200,
              });
          this.shake(big ? 0.3 : 0.07, big ? 900 : 170);
          break;
        }
        default:
          break;
      }
    }
  }

  // --- A frame ----------------------------------------------------------------------

  /** Draws a plate, or a cut-out in the same place to the pixel. */
  private plate(
    ctx: CanvasRenderingContext2D,
    pic: Pic,
    up?: PlaceArt['up'][number],
    ox = 0,
    oy = 0,
  ): void {
    const { camera: cam } = this;
    const art = this.art!;
    const k = cam.scale / art.px;
    const left = cam.width / 2 - (art.w / art.px / 2 + cam.x) * cam.scale + cam.shakeX - ox;
    const top = cam.height / 2 - (art.top - cam.y) * cam.scale + cam.shakeY - oy;
    if (up) {
      const [x, y, w, h, ax, ay] = up;
      if (
        left + (x + w) * k < 0 ||
        left + x * k > ctx.canvas.width ||
        top + (y + h) * k < 0 ||
        top + y * k > ctx.canvas.height
      )
        return;
      ctx.drawImage(pic, ax, ay, w, h, left + x * k, top + y * k, w * k, h * k);
      return;
    }
    // Only the part that shows: these are big.
    const sx = Math.max(0, Math.floor(-left / k));
    const sy = Math.max(0, Math.floor(-top / k));
    const sw = Math.min(art.w, Math.ceil((ctx.canvas.width - left) / k)) - sx;
    const sh = Math.min(art.h, Math.ceil((ctx.canvas.height - top) / k)) - sy;
    if (sw <= 0 || sh <= 0) return;
    const q = pic.width / art.w;
    ctx.drawImage(pic, sx * q, sy * q, sw * q, sh * q, left + sx * k, top + sy * k, sw * k, sh * k);
  }

  render(ms: number, scene: Scene): void {
    const { layout, art, ctx, camera: cam } = this;
    if (!this.ready || !layout || !art) return;
    this.now += ms;
    const { sim } = scene;
    const at = this.focus(sim, layout);
    cam.look(at.x, at.z, art, ms, this.sure);
    this.sure = false;
    this.shakeMs = Math.max(0, this.shakeMs - ms);
    const s = this.shakeMs > 0 ? this.shakeBy * Math.min(1, this.shakeMs / 160) * cam.scale : 0;
    cam.shakeX = Math.round(Math.sin(this.now * 0.09) * s * 0.7);
    cam.shakeY = Math.round(Math.cos(this.now * 0.117) * s * 0.7);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, cam.width, cam.height);
    const plain = this.dusk?.floor ?? picture(this.place);
    if (plain) this.plate(ctx, plain);
    this.light(ms, sim, layout);
    const lamp = this.lamp(sim);
    this.lampOnGround(lamp);
    this.waters();
    if (sim) this.sea(sim);
    if (sim) this.reds(sim);

    const standing: Standing[] = [];
    this.pieces(standing, sim, lamp);
    this.hangs(scene, standing);
    if (sim)
      for (const { at: way, index } of layout.exits)
        if ((scene.ways[index] ?? scene.ways[0]) && (sim.cleared || !sim.boss))
          this.arrow(way, sim);
    for (const person of layout.people) this.person(person, standing);
    for (const one of scene.waiting) this.stands(one, standing);
    if (sim) {
      this.sacks(sim, standing);
      this.finds(sim, standing);
      this.foes(sim, standing);
      this.player(sim, standing);
      if (sim.sealed && layout.gate) this.seal(sim, layout.gate, standing);
    }
    this.candle(sim, standing);
    this.motes.step(ms);
    this.motes.draw(ctx, cam, false);
    standing.sort((a, b) => a.z - b.z);
    for (const thing of standing) thing.draw();

    if (sim?.dark && !sim.over) this.unlit(lamp, sim);
    this.fade();
    if (sim) for (const d of sim.dangers) this.inTheAir(d, sim);
    for (const a of this.arcs) {
      a.age += ms;
      if (a.age >= 0)
        crescent(ctx, cam, a.x, a.z, a.h, a.angle, a.r, a.age / a.long, a.back, a.fat, a.colors);
    }
    this.arcs = this.arcs.filter((a) => a.age < a.long);
    this.flying(ms);
    this.motes.draw(ctx, cam, true);
    for (const [x, z, h, size] of art.flames)
      glow(
        ctx,
        cam,
        x,
        z,
        h + 0.3,
        (1.9 + 0.12 * Math.sin(this.now / 90 + x * 2)) * size,
        '255 132 48',
        0.15 + 0.03 * Math.sin(this.now / 63 + x),
      );
    if (sim) this.bars(sim);
    this.signs(scene, layout);
    this.words.draw(ctx, cam, ms);
    this.wound(
      sim && !sim.over && !sim.peaceful && sim.hero.hp < sim.player.stats.maxHp * 0.3 ? 'low' : '',
    );
  }

  /** The near edge of the print: it goes out in strokes, under the thumbs, instead of being cut off. */
  private fade(): void {
    const { camera: cam, ctx } = this;
    const art = this.art!;
    const s = cam.scale;
    const edge = cam.height / 2 - (art.top - art.h / art.px - cam.y) * s + cam.shakeY;
    if (edge > cam.height + s * 1.9) return;
    const left = cam.width / 2 - (art.w / art.px / 2 + cam.x) * s;
    const step = s * 0.115;
    const n = Math.ceil(((art.w / art.px) * s) / step);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(left, edge + 2);
    for (let i = 0; i <= n; i += 1) {
      const x = left + i * step;
      const w = Math.sin(i * 12.9898) * 43758.5453;
      const tall = (i % 3 === 0 ? 1.55 : i % 3 === 1 ? 1.05 : 0.7) + (w - Math.floor(w)) * 0.35;
      ctx.lineTo(x - step * 0.42, edge - s * 0.34);
      ctx.lineTo(x + step * 0.3, edge - s * tall);
      ctx.lineTo(x + step * 0.58, edge - s * 0.34);
    }
    ctx.lineTo(left + (art.w / art.px) * s, edge + 2);
    ctx.fill();
  }

  private wound(to: string): void {
    if (to === this.wounded) return;
    this.wounded = to;
    document.body.classList.toggle('low-hp', to !== '');
  }

  private focus(sim: Sim | null, layout: Layout): { x: number; z: number } {
    const { camera: cam } = this;
    if (!sim) return { x: 0, z: cam.mz(layout.start.y - 40) };
    const p = { x: cam.mx(sim.player.x), z: cam.mz(sim.player.y) };
    const { boss } = sim;
    // Leaning a little toward whoever has the bar across the top, so a wind-up is on the screen.
    if (boss?.alive && sim.met) {
      p.x += (cam.mx(boss.x) - p.x) * 0.2;
      p.z += (cam.mz(boss.y) - p.z) * 0.2;
    }
    return p;
  }

  // --- The light ----------------------------------------------------------------------

  private light(ms: number, sim: Sim | null, layout: Layout): void {
    const { camera: cam } = this;
    const to = sim
      ? { x: cam.mx(sim.player.x) - 0.62, z: cam.mz(sim.player.y) - 0.12 }
      : {
          x: cam.mx(layout.start.x) + Math.sin(this.now / 1900) * 0.9,
          z: cam.mz(layout.start.y) - 1.25,
        };
    const k = 1 - Math.exp(-ms / 220);
    this.wick.x += (to.x - this.wick.x) * k;
    this.wick.z += (to.z - this.wick.z) * k;
  }
  /** How far the lamp reaches, and how much it matters by this light. */
  private lamp(sim: Sim | null): { x: number; z: number; r: number; alpha: number } {
    const flicker = 1 + 0.012 * Math.sin(this.now / 97) + 0.01 * Math.sin(this.now / 41);
    return {
      x: this.wick.x + 0.3,
      z: this.wick.z + 0.2,
      r: (sim?.dark ? 3.3 : 3.9) * flicker,
      alpha: Math.max(0, Math.min(1, this.night * 1.35 + 0.12)),
    };
  }
  /** A round of light with its edge cut in strokes, thinning out the way an engraver ends a glow. */
  private mask(): HTMLCanvasElement {
    if (this.lampMask) return this.lampMask;
    const n = 1024;
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d')!;
    const mid = n / 2;
    x.translate(mid, mid);
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(0, 0, mid * 0.6, 0, 7);
    x.fill();
    const strokes = 230;
    for (let i = 0; i < strokes; i += 1) {
      const a = (i / strokes) * Math.PI * 2;
      const w = Math.sin(i * 127.1) * 43758.5453;
      const long =
        mid *
        (i % 3 === 0 ? 0.97 : i % 3 === 1 ? 0.86 : 0.76) *
        (0.95 + 0.05 * (w - Math.floor(w)));
      const half = (Math.PI / strokes) * (i % 3 === 0 ? 0.78 : 1.0);
      x.beginPath();
      x.moveTo(Math.cos(a - half) * mid * 0.58, Math.sin(a - half) * mid * 0.58);
      x.lineTo(Math.cos(a) * long, Math.sin(a) * long);
      x.lineTo(Math.cos(a + half) * mid * 0.58, Math.sin(a + half) * mid * 0.58);
      x.fill();
    }
    this.lampMask = c;
    return c;
  }
  private lampOnGround(lamp: { x: number; z: number; r: number; alpha: number }): void {
    const pic = picture(`${this.place}-lamp`);
    if (!pic || lamp.alpha < 0.03) return;
    const { camera: cam, ctx, lampLayer: c } = this;
    const w = Math.ceil(lamp.r * 2 * cam.scale);
    const h = Math.ceil(w * 0.86);
    const want = Math.ceil(4.1 * 2 * cam.scale);
    if (c.width !== want) {
      c.width = want;
      c.height = Math.ceil(want * 0.86);
    }
    const x = Math.round(cam.px(lamp.x) - w / 2);
    // A little up from the feet, since the walls behind catch it as well.
    const y = Math.round(cam.py(lamp.z, 0.35) - h / 2);
    const l = c.getContext('2d')!;
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, c.width, c.height);
    this.plate(l, pic, undefined, x, y);
    l.globalCompositeOperation = 'destination-in';
    l.drawImage(this.mask(), 0, 0, w, h);
    ctx.globalAlpha = lamp.alpha;
    ctx.drawImage(c, 0, 0, w, h, x, y, w, h);
    ctx.globalAlpha = 1;
  }

  /** No lamps but Wick's: past where it reaches is the ink itself, and whatever is red on the ground. */
  private unlit(lamp: { x: number; z: number; r: number }, sim: Sim): void {
    const { camera: cam, ctx, darkLayer: c } = this;
    // Small, since it is all one color, and only its edge is anything to look at.
    const k = 0.5;
    const w = Math.ceil(cam.width * k);
    const h = Math.ceil(cam.height * k);
    if (c.width !== w) c.width = w;
    if (c.height !== h) c.height = h;
    const l = c.getContext('2d')!;
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, w, h);
    l.fillStyle = INK;
    l.fillRect(0, 0, w, h);
    l.globalCompositeOperation = 'destination-out';
    const wide = lamp.r * 2.3 * cam.scale * k;
    const tall = wide * 0.86;
    l.drawImage(
      this.mask(),
      cam.px(lamp.x) * k - wide / 2,
      cam.py(lamp.z, 0.5) * k - tall / 2,
      wide,
      tall,
    );
    l.setTransform(k, 0, 0, k, 0, 0);
    for (const d of sim.dangers) {
      whole(l, d.shape, (x, y) => [cam.px(cam.mx(x)), cam.py(cam.mz(y))], U);
      l.fill('evenodd');
    }
    if (sim.tide?.state === 'coming' && this.shore) this.seaPlate(l, this.shore.hot, 0.5);
    l.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.86;
    ctx.drawImage(c, 0, 0, cam.width, cam.height);
    ctx.globalAlpha = 1;
  }

  private waters(): void {
    const { camera: cam, ctx } = this;
    ctx.lineCap = 'round';
    ctx.lineWidth = cam.scale * 0.032;
    ctx.strokeStyle = 'rgb(214 236 244 / 0.62)';
    ctx.beginPath();
    for (const { x, z, n } of this.water) {
      const px = cam.px(x);
      const py = cam.py(z);
      if (px < -60 || px > cam.width + 60 || py < -60 || py > cam.height + 60) continue;
      const t = (this.now / 2600 + ((n * 0.37) % 1)) % 1;
      const long = Math.sin(t * Math.PI) * 0.2 * cam.scale;
      if (long < 2) continue;
      const cx = px + Math.sin(n * 2.3) * 0.28 * cam.scale + (t - 0.5) * 0.25 * cam.scale;
      const cy = py + Math.cos(n * 1.7) * 0.16 * cam.scale;
      ctx.moveTo(cx - long, cy);
      ctx.quadraticCurveTo(cx, cy - long * 0.28, cx + long, cy);
    }
    ctx.stroke();
  }

  /** The print of the sea, or of its edge, where it lies: it has a size of its own. */
  private seaPlate(to: CanvasRenderingContext2D, pic: Pic, share: number): void {
    const { camera: cam } = this;
    const k = cam.scale / (SEA_PX * share);
    to.drawImage(
      pic,
      cam.width / 2 - cam.x * cam.scale - (pic.width * k) / 2 + cam.shakeX,
      cam.height / 2 - (this.art!.top - cam.y) * cam.scale + cam.shakeY,
      pic.width * k,
      pic.height * k,
    );
  }

  /** The tide: red over all the ground it is coming for, and then the water itself. */
  private sea(sim: Sim): void {
    const { tide } = sim;
    const pic = picture(`${this.place}-sea`);
    const shore = tide && pic ? this.shoreline() : null;
    if (!tide || !pic || !shore) return;
    const { camera: cam, ctx, seaLayer: c } = this;
    if (tide.state === 'coming') {
      const share = tide.share(sim.now);
      if (c.width !== cam.width) c.width = cam.width;
      if (c.height !== cam.height) c.height = cam.height;
      const l = c.getContext('2d')!;
      l.globalCompositeOperation = 'source-over';
      l.clearRect(0, 0, c.width, c.height);
      ripples(l, cam, share);
      l.globalCompositeOperation = 'destination-in';
      this.seaPlate(l, pic, 1);
      ctx.drawImage(c, 0, 0);
      const lines = this.inked();
      if (lines) this.plate(ctx, lines);
      this.seaPlate(ctx, share > 0.8 ? shore.hot : shore.red, 0.5);
      return;
    }
    // In all at once, and off again over most of a second.
    const gone = (this.now - this.ebbedAt) / 850;
    const there = tide.state === 'in' ? 1 : 1 - gone;
    if (there <= 0) return;
    ctx.globalAlpha = Math.min(1, there * 1.2);
    this.seaPlate(ctx, pic, 1);
    ctx.globalAlpha = there * (0.45 + 0.4 * Math.sin(this.now / 420) ** 2);
    this.seaPlate(ctx, shore.foam, 0.5);
    const t = (this.now - this.wavedAt) / 260;
    if (t < 1) {
      ctx.globalAlpha = 1 - t;
      this.seaPlate(ctx, shore.foam, 0.5);
    }
    ctx.globalAlpha = there;
    this.swells();
    ctx.globalAlpha = 1;
  }
  /** Long strokes going over it, the way the sea does, and never the same two together. */
  private swells(): void {
    const { camera: cam, ctx } = this;
    ctx.lineCap = 'round';
    ctx.lineWidth = cam.scale * 0.045;
    ctx.strokeStyle = FOAM;
    ctx.beginPath();
    for (const { x, z, n } of this.sands) {
      const px = cam.px(x);
      const py = cam.py(z);
      if (px < -60 || px > cam.width + 60 || py < -60 || py > cam.height + 60) continue;
      const t = (this.now / 2100 + ((n * 0.61) % 1)) % 1;
      const long = Math.sin(t * Math.PI) * 0.3 * cam.scale;
      if (long < 3 || n % 3 === 0) continue;
      const cx = px + Math.sin(n * 2.3) * 0.2 * cam.scale + (t - 0.5) * 0.5 * cam.scale;
      const cy = py + Math.cos(n * 1.7) * 0.2 * cam.scale;
      ctx.moveTo(cx - long, cy);
      ctx.quadraticCurveTo(cx, cy - long * 0.32, cx + long, cy);
    }
    ctx.stroke();
  }
  /** Whoever is up to the waist in it: the water in front of them, and the ring they make. */
  private wading(at: Point, r: number, sim: Sim): void {
    if (!sim.tide?.over(at)) return;
    const { camera: cam, ctx } = this;
    const s = cam.scale;
    const x = cam.px(cam.mx(at.x));
    const y = cam.py(cam.mz(at.y));
    ctx.beginPath();
    ctx.ellipse(x, y + s * 0.02, r * s, r * 0.62 * s, 0, 0, Math.PI);
    ctx.ellipse(x, y - s * 0.1, r * s, r * 0.3 * s, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fillStyle = '#15406a';
    ctx.fill();
    for (let k = 0; k < 2; k += 1) {
      const t = (this.now / 900 + k * 0.5 + at.x * 0.01) % 1;
      ctx.beginPath();
      ctx.ellipse(
        x,
        y - s * 0.03,
        r * s * (0.85 + t * 0.5),
        r * SIN * s * (0.6 + t * 0.5),
        0,
        0,
        7,
      );
      ctx.lineWidth = s * 0.05 * (1 - t);
      ctx.strokeStyle = FOAM;
      ctx.stroke();
    }
  }

  // --- What is about to land -------------------------------------------------------------

  private reds(sim: Sim): void {
    const { camera: cam, ctx } = this;
    for (const g of sim.grounds) this.burning(g.at, g.r);
    if (sim.dangers.length === 0 && this.lands.length === 0) return;
    const m = (x: number, y: number): [number, number] => [cam.px(cam.mx(x)), cam.py(cam.mz(y))];
    const ink = sim.dangers.length > 0 ? this.inked() : null;
    const lines = ink ? (): void => this.plate(ctx, ink) : null;
    ctx.save();
    if (this.floor) {
      ctx.setTransform(cam.scale, 0, 0, cam.scale, cam.px(0), cam.py(0));
      ctx.clip(this.floor);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    for (const d of sim.dangers)
      danger(
        ctx,
        cam,
        d.shape,
        Math.min(1, (sim.now - d.bornAt) / (d.landsAt - d.bornAt)),
        m,
        U,
        lines,
      );
    for (const l of this.lands) landed(ctx, cam, l.shape, (l.age += 16.7), m, U);
    this.lands = this.lands.filter((l) => l.age < 220);
    ctx.restore();
  }

  private burning(at: Point, r: number): void {
    const { camera: cam, ctx } = this;
    const x = cam.px(cam.mx(at.x));
    const y = cam.py(cam.mz(at.y));
    const wide = (r / U) * cam.scale;
    ctx.beginPath();
    ctx.ellipse(x, y, wide, wide * SIN, 0, 0, 7);
    ctx.fillStyle = 'rgb(255 106 40 / 0.34)';
    ctx.fill();
    for (let i = 0; i < 22; i += 1) {
      const a = i * 2.39996;
      const off = Math.sqrt((i + 0.5) / 22) * wide;
      const t = (this.now / 420 + i * 0.29) % 1;
      this.flameAt(
        x + Math.cos(a) * off,
        y + Math.sin(a) * off * SIN,
        cam.scale * (0.36 * (1 - t) + 0.08),
        i % 3 ? '#ff9a2e' : '#ff5a3c',
        Math.sin(this.now / 120 + i) * 0.25,
      );
    }
  }
  /** One tongue of flame, cut out. */
  private flameAt(x: number, y: number, tall: number, color: string, lean: number): void {
    const { ctx } = this;
    const w = tall * 0.32;
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.quadraticCurveTo(x - w * 1.1, y - tall * 0.5, x + lean * w * 2, y - tall);
    ctx.quadraticCurveTo(x + w * 1.1, y - tall * 0.45, x + w, y);
    ctx.quadraticCurveTo(x, y + w * 0.7, x - w, y);
    ctx.lineWidth = this.camera.scale * 0.035;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
  }

  /** Whatever was thrown, on its way down to where the ground is red. */
  private inTheAir(d: Danger, sim: Sim): void {
    const { thrown, shape } = d;
    if (!thrown) return;
    const { camera: cam, ctx } = this;
    const share = Math.min(1, (sim.now - d.bornAt) / (d.landsAt - d.bornAt));
    const s = cam.scale;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    if (thrown.look === 'grave') {
      if (share < 0.55) return;
      const h = (1 - (share - 0.55) / 0.45) * 5;
      const x = cam.px(cam.mx(shape.x));
      const y = cam.py(cam.mz(shape.y), h);
      trace(ctx, [
        [
          [x, y],
          [x - s * 0.17, y - s * 0.95],
          [x, y - s * 1.25],
          [x + s * 0.17, y - s * 0.95],
        ],
      ]);
      ctx.lineWidth = s * 0.08;
      ctx.stroke();
      ctx.fillStyle = COLD;
      ctx.fill();
      return;
    }
    if (thrown.look === 'ball') {
      // Fired from the ship, wherever that is: out of the dark, and down.
      if (share < 0.5) return;
      const k = (share - 0.5) * 2;
      const bx = cam.px(cam.mx(thrown.from.x + (shape.x - thrown.from.x) * k));
      const by = cam.py(
        cam.mz(thrown.from.y + (shape.y - thrown.from.y) * k),
        2.6 * (1 - k * k) + 0.1,
      );
      ctx.beginPath();
      ctx.arc(bx, by, s * 0.17, 0, 7);
      ctx.fillStyle = '#ff9a2e';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, by, s * 0.14, 0, 7);
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx - s * 0.045, by - s * 0.05, s * 0.04, 0, 7);
      ctx.fillStyle = '#8fa3b8';
      ctx.fill();
      return;
    }
    // A keg is thrown early and sits there; the rest come down as they land.
    const t = thrown.look === 'keg' ? Math.min(1, share * 3) : share;
    const x = cam.px(cam.mx(thrown.from.x + (shape.x - thrown.from.x) * t));
    const y = cam.py(
      cam.mz(thrown.from.y + (shape.y - thrown.from.y) * t),
      1.1 * (1 - t) + Math.sin(t * Math.PI) * 1.9 + 0.12,
    );
    ctx.lineWidth = s * 0.075;
    if (thrown.look === 'keg') {
      const w = s * 0.24;
      const h = s * 0.44;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((1 - t) * 5);
      ctx.beginPath();
      ctx.moveTo(-w * 0.8, h * 0.1);
      ctx.quadraticCurveTo(-w * 1.2, -h * 0.45, -w * 0.8, -h);
      ctx.lineTo(w * 0.8, -h);
      ctx.quadraticCurveTo(w * 1.2, -h * 0.45, w * 0.8, h * 0.1);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#b9732a';
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.fillRect(-w, -h * 0.84, w * 2, h * 0.1);
      ctx.fillRect(-w, -h * 0.16, w * 2, h * 0.1);
      ctx.fillStyle = '#ffcf7a';
      ctx.fillRect(-w * 0.62, -h * 0.7, w * 0.35, h * 0.5);
      ctx.restore();
      const beat = Math.floor(this.now / (share > 0.7 ? 50 : 110)) % 2 === 0;
      this.flameAt(x, y - s * 0.44, s * (beat ? 0.3 : 0.2), beat ? '#fff3cf' : '#ff9a2e', 0.2);
      return;
    }
    if (thrown.look === 'coals')
      return this.flameAt(x, y + s * 0.12, s * 0.42, '#ff7a3c', Math.sin(this.now / 60));
    ctx.beginPath();
    if (thrown.look === 'net') {
      const r = s * (0.18 + 0.3 * t);
      ctx.ellipse(x, y, r, r * 0.6, 0, 0, 7);
      for (let i = -1; i <= 1; i += 1) {
        ctx.moveTo(x + i * r * 0.55, y - r * 0.5);
        ctx.lineTo(x + i * r * 0.55, y + r * 0.5);
        ctx.moveTo(x - r * 0.85, y + i * r * 0.3);
        ctx.lineTo(x + r * 0.85, y + i * r * 0.3);
      }
      ctx.stroke();
      ctx.lineWidth = s * 0.035;
      ctx.strokeStyle = PAPER;
      ctx.stroke();
      return;
    }
    ctx.ellipse(x, y, s * 0.13, s * 0.17, 0.4, 0, 7);
    ctx.stroke();
    ctx.fillStyle = '#a6d86a';
    ctx.fill();
  }

  private flying(ms: number): void {
    const { camera: cam, ctx } = this;
    const s = cam.scale;
    ctx.lineJoin = 'round';
    for (const f of this.flights) {
      f.age += ms;
      const t = Math.min(1, f.age / f.long);
      const spot = (k: number): [number, number] => [
        cam.px(cam.mx(f.from.x + (f.to.x - f.from.x) * k)),
        cam.py(cam.mz(f.from.y + (f.to.y - f.from.y) * k), 1.05 - 0.25 * k),
      ];
      const [x, y] = spot(t);
      const [x0, y0] = spot(Math.max(0, t - 0.34));
      const a = Math.atan2(y - y0, x - x0);
      const c = Math.cos(a);
      const n = Math.sin(a);
      const cut = (long: number, wide: number, back: number): void =>
        trace(ctx, [
          [
            [x + c * long, y + n * long],
            [x - n * wide, y + c * wide],
            [x - c * back, y - n * back],
            [x + n * wide, y - c * wide],
          ],
        ]);
      ctx.strokeStyle = INK;
      if (f.look === 'bolt') {
        const back = Math.hypot(x - x0, y - y0);
        cut(s * 0.2, s * 0.19, back);
        ctx.lineWidth = s * 0.08;
        ctx.stroke();
        ctx.fillStyle = f.color;
        ctx.fill();
        cut(s * 0.1, s * 0.1, back * 0.55);
        ctx.fillStyle = '#fffdf0';
        ctx.fill();
      } else {
        const long = f.look === 'arrow' ? 0.62 : 0.32;
        ctx.beginPath();
        ctx.moveTo(x - c * s * long, y - n * s * long);
        ctx.lineTo(x, y);
        ctx.lineWidth = s * 0.11;
        ctx.stroke();
        ctx.strokeStyle = f.look === 'arrow' ? '#e8c992' : f.color;
        ctx.lineWidth = s * 0.045;
        ctx.stroke();
        cut(s * 0.16, s * 0.07, s * 0.05);
        ctx.strokeStyle = INK;
        ctx.lineWidth = s * 0.05;
        ctx.stroke();
        ctx.fillStyle = '#fffdf0';
        ctx.fill();
      }
    }
    this.flights = this.flights.filter((f) => f.age < f.long);
  }

  // --- What stands there ----------------------------------------------------------------

  private pieces(
    standing: Standing[],
    sim: Sim | null,
    lamp: { x: number; z: number; r: number; alpha: number },
  ): void {
    const { camera: cam, ctx } = this;
    const art = this.art!;
    const plain = this.dusk?.up ?? picture(`${this.place}-up`);
    const lit = picture(`${this.place}-up-lamp`);
    if (!plain) return;
    const people: { x: number; z: number }[] = [];
    if (sim)
      for (const one of [sim.player, ...sim.foes.filter((foe) => foe.awake)])
        people.push({ x: cam.mx(one.x), z: cam.mz(one.y) });
    for (const up of art.up) {
      const [x, y, w, h, , , z] = up;
      const mid = (x + w / 2) / art.px - art.w / art.px / 2;
      const wide = w / art.px;
      const top = art.top - y / art.px;
      const foot = art.top - (y + h) / art.px;
      // Nobody fights behind a tree without being seen: it thins while they do.
      const thin =
        h / art.px > 1.1 &&
        people.some(
          (one) =>
            one.z < z &&
            Math.abs(one.x - mid) < wide * 0.42 + 0.3 &&
            -one.z * SIN + 0.6 < top &&
            -one.z * SIN + 1.1 > foot + 0.3,
        );
      const away = Math.hypot(mid - lamp.x, z - lamp.z);
      const share =
        lamp.alpha * Math.max(0, Math.min(1, (lamp.r + (up[7] >= 2000 ? 1 : 0) - away) / 1.3));
      standing.push({
        z,
        draw: () => {
          const a = thin ? 0.42 : 1;
          ctx.globalAlpha = a;
          this.plate(ctx, plain, up);
          if (lit && share > 0.03 && up[7] >= 2000 && !thin) this.litWall(lit, up, lamp);
          else if (lit && share > 0.03) {
            ctx.globalAlpha = a * share;
            this.plate(ctx, lit, up);
          }
          ctx.globalAlpha = 1;
        },
      });
    }
    const flame = sheet('flame');
    if (flame)
      for (const [x, z, h, size] of art.flames)
        standing.push({
          z: z + 0.06,
          draw: () =>
            put(
              ctx,
              cam,
              flame,
              0,
              0,
              Math.floor(this.now / 85 + x * 3) % 10,
              Math.floor(x * 7) % 2 === 0,
              x,
              z,
              h + 0.12,
              size,
            ),
        });
  }

  /** A length of low wall takes the same edge of light as the ground it stands on. */
  private litWall(
    pic: Pic,
    up: PlaceArt['up'][number],
    lamp: { x: number; z: number; r: number; alpha: number },
  ): void {
    const { camera: cam, ctx, wallLayer: c } = this;
    const art = this.art!;
    const k = cam.scale / art.px;
    const x = Math.floor(
      cam.width / 2 - (art.w / art.px / 2 + cam.x) * cam.scale + cam.shakeX + up[0] * k,
    );
    const y = Math.floor(cam.height / 2 - (art.top - cam.y) * cam.scale + cam.shakeY + up[1] * k);
    const w = Math.ceil(up[2] * k) + 1;
    const h = Math.ceil(up[3] * k) + 1;
    if (x > cam.width || y > cam.height || x + w < 0 || y + h < 0) return;
    if (c.width < w) c.width = w;
    if (c.height < h) c.height = h;
    const l = c.getContext('2d')!;
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, c.width, c.height);
    this.plate(l, pic, up, x, y);
    l.globalCompositeOperation = 'destination-in';
    const s = Math.ceil(lamp.r * 2 * cam.scale);
    const tall = Math.ceil(s * 0.86);
    l.drawImage(
      this.mask(),
      Math.round(cam.px(lamp.x) - s / 2) - x,
      Math.round(cam.py(lamp.z, 0.35) - tall / 2) - y,
      s,
      tall,
    );
    ctx.globalAlpha = lamp.alpha;
    ctx.drawImage(c, 0, 0, w, h, x, y, w, h);
    ctx.globalAlpha = 1;
  }

  private person(person: Layout['people'][number], standing: Standing[]): void {
    const { camera: cam, ctx } = this;
    const on = sheet(person.id);
    if (!on) return;
    const many = person.id === 'ferryman' || person.id === 'crow' ? 8 : 4;
    const x = cam.mx(person.x);
    const z = cam.mz(person.y);
    standing.push({
      z,
      draw: () =>
        put(ctx, cam, on, 0, 0, Math.floor((this.now + person.x * 3) / 240) % many, false, x, z),
    });
  }

  private stands(one: Waiting, standing: Standing[]): void {
    const { camera: cam, ctx } = this;
    const x = cam.mx(one.x);
    const z = cam.mz(one.y);
    const [suit, arms] = standsOf(one.hero).map((id) => sheet(id));
    const frame = Math.floor((this.now + one.x * 3) / 260) % 4;
    standing.push({
      z,
      draw: () => {
        if (suit) put(ctx, cam, suit, HERO.stand, 0, frame, false, x, z);
        if (arms) put(ctx, cam, arms, HERO.stand, 0, frame, false, x, z);
      },
    });
  }

  /** What they are drawn in: what they have on, or what they had on until that has come. */
  private dressed(sim: Sim): { suit?: Sheet; arms?: Sheet } {
    const { hero } = sim;
    let worn = this.worn.get(sim);
    if (!worn) this.worn.set(sim, (worn = { suit: hero.suit.id, arms: hero.arms.id }));
    for (const slot of ['suit', 'arms'] as const) {
      if (worn[slot] === hero[slot].id) continue;
      if (sheet(hero[slot].id)) worn[slot] = hero[slot].id;
      else void this.want([hero[slot].id]);
    }
    return { suit: sheet(worn.suit), arms: sheet(worn.arms) };
  }

  private player(sim: Sim, standing: Standing[]): void {
    const { camera: cam, ctx } = this;
    const p = sim.player;
    const b = this.of(p);
    const x = cam.mx(p.x);
    const z = cam.mz(p.y);
    if (Number.isNaN(b.x)) {
      b.x = p.x;
      b.y = p.y;
      if (this.place !== 'inn') b.heading = new Heading(Math.PI);
    }
    b.walked += Math.hypot(p.x - b.x, p.y - b.y) / U;
    b.x = p.x;
    b.y = p.y;
    const speed = Math.hypot(p.vx, p.vy);
    const since = this.now - b.at;
    const acting = since < b.long;
    const steady = sim.hero.classId !== 'warrior';
    if (!acting && speed > 20 && p.push.ms <= 0 && !(steady && p.casting))
      b.heading.face(p.vx, p.vy);
    else if (!acting && sim.target?.alive && sim.target.reachable && dist(sim.target, p) < 460)
      b.heading.face(sim.target.x - p.x, sim.target.y - p.y);
    let tag: number = HERO.idle;
    let frame = Math.floor(this.now / 260) % 4;
    if (sim.over === 'fell') {
      if (this.fell < 0) this.fell = this.now;
      tag = HERO.dead;
      frame = this.now - this.fell > 240 ? 1 : 0;
    } else if (acting) {
      if (b.doing === 'swing') {
        tag = HERO.strike;
        frame = Math.min(3, Math.floor((since / b.long) * 4.4));
        if (b.back) frame = 3 - frame;
      } else if (b.doing === 'crush') {
        tag = HERO.heavy;
        frame = since < 330 ? 0 : since < 400 ? 1 : 2;
      } else if (b.doing === 'loose') {
        tag = HERO.strike;
        frame = since < 120 ? 1 : 2;
      } else if (b.doing === 'cast') {
        tag = HERO.strike;
        frame = since < 60 ? 0 : since < 190 ? 1 : 2;
      } else {
        tag = HERO.raise;
        frame = Math.floor(since / 110) % 2;
      }
    } else if (p.casting && steady) {
      tag = HERO.heavy;
      frame = sim.hero.classId === 'wizard' ? Math.floor(this.now / 110) % 2 : 0;
    } else if (p.push.ms > 0) {
      tag = steady ? HERO.run : HERO.strike;
      frame = steady ? 3 : 1;
    } else if (this.now - b.hitAt < 130 && speed < 20) {
      tag = HERO.hurt;
      frame = 0;
    } else if (speed > 20) {
      tag = HERO.run;
      frame = Math.floor(b.walked * 3.4) % 8;
    } else if (
      steady &&
      sim.target?.alive &&
      sim.target.reachable &&
      dist(sim.target, p) < 460 &&
      sim.foes.some((foe) => foe.awake)
    ) {
      // Stood still with somebody in reach: drawn, and waiting on the next.
      const left = p.nextSwingAt - sim.now;
      if (left < 420) {
        tag = sim.hero.classId === 'ranger' ? HERO.heavy : HERO.strike;
        frame = 0;
      }
    }
    let { suit, arms } = this.dressed(sim);
    // Just up from the fire, and the rest of them still on the way.
    if (!suit || !arms) {
      [suit, arms] = standsOf(sim.hero).map((id) => sheet(id));
      tag = HERO.stand;
      frame = Math.floor(this.now / 260) % 4;
    }
    const jolt = sim.over ? 0 : Math.max(0, 1 - (this.now - b.hitAt) / 110);
    const { dir, flip } = b.heading;
    if (p.hasteMs > 0 && (this.emberMs -= 16) < 0) {
      this.emberMs = 90;
      this.motes.add({
        x: x + (Math.random() - 0.5) * 0.5,
        z: z - 0.05,
        h: 0.3 + Math.random(),
        vh: 1.2,
        kind: 'ember',
        color: Math.random() < 0.5 ? '#ff9a2e' : '#ff5a3c',
        size: 0.1,
        life: 520,
      });
    }
    if (!sim.over) {
      if (p.primed) this.ring(x, z, 0.62, GOLD, true);
      if (p.slowMs > 0) this.ring(x, z, 0.5, '#c9cfe0', true);
    }
    standing.push({
      z: sim.over === 'fell' ? z - 0.3 : z,
      draw: () => {
        // Pale for a beat is what says the next blow can't land yet.
        const alpha = p.safeMs > 0 && !sim.over && Math.floor(this.now / 60) % 2 === 0 ? 0.5 : 1;
        if (suit) put(ctx, cam, suit, tag, dir, frame, flip, x, z, 0, 1, alpha);
        if (arms) put(ctx, cam, arms, tag, dir, frame, flip, x, z, 0, 1, alpha);
        if (jolt > 0 && suit)
          flash(ctx, cam, suit, tag, dir, frame, flip, x, z, '#ff5a3c', jolt * 0.55);
        this.wading(p, 0.44, sim);
        if (p.shield > 0 && !sim.over) this.shell(x, z);
      },
    });
  }

  /** A ring on the ground, cut in dashes or whole. */
  private ring(x: number, z: number, r: number, color: string, broken = false): void {
    const { camera: cam, ctx } = this;
    const s = cam.scale;
    ctx.beginPath();
    ctx.ellipse(cam.px(x), cam.py(z), r * s, r * SIN * s, 0, 0, 7);
    if (broken) {
      ctx.setLineDash([s * 0.22, s * 0.12]);
      ctx.lineDashOffset = -this.now * 0.02 * cam.ratio;
    }
    ctx.lineWidth = s * 0.085;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = s * 0.04;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  /** The shield up: cold strokes round them, turning. */
  private shell(x: number, z: number): void {
    const { camera: cam, ctx } = this;
    const s = cam.scale;
    const cx = cam.px(x);
    const cy = cam.py(z, 0.85);
    ctx.lineCap = 'butt';
    for (const [w, color] of [
      [0.09, INK],
      [0.045, COLD],
    ] as const) {
      ctx.lineWidth = s * w;
      ctx.strokeStyle = color;
      for (let i = 0; i < 5; i += 1) {
        const a = this.now / 700 + (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, s * 0.62, s * 0.82, 0, a, a + 0.78);
        ctx.stroke();
      }
    }
  }

  private pose(foe: Foe, b: Body, sim: Sim): { tag: number; frame: number } {
    const since = this.now - b.at;
    const swinging = since < b.long;
    const loop = Math.floor((b.walked * 2.6 + this.now / 420) % 4);
    if (foe.kind === 'king') {
      if (!foe.alive)
        return { tag: KING.dead, frame: Math.min(2, Math.floor(foe.deadForMs / 260)) };
      if (foe.state === 'change') return { tag: KING.wail, frame: Math.floor(this.now / 70) % 2 };
      if (foe.state === 'windup')
        return b.name.includes('Wail')
          ? { tag: KING.wail, frame: Math.floor(this.now / 110) % 2 }
          : { tag: KING.aim, frame: 0 };
      if (foe.state === 'dash') return { tag: KING.dash, frame: Math.floor(this.now / 60) % 2 };
      if (foe.state === 'open') return { tag: KING.open, frame: Math.floor(this.now / 380) % 2 };
      if (swinging)
        return { tag: KING.swing, frame: Math.min(2, Math.floor((since / b.long) * 3.2)) };
      if (sim.dangers.some((d) => d.by === foe && d.thrown)) return { tag: KING.grave, frame: 0 };
      return { tag: KING.walk, frame: loop };
    }
    if (foe.kind === 'wight') {
      if (!foe.alive) return { tag: WIGHT.dead, frame: foe.deadForMs > 170 ? 1 : 0 };
      if (foe.state === 'windup') return { tag: WIGHT.aim, frame: 0 };
      if (foe.state === 'dash') return { tag: WIGHT.swing, frame: 0 };
      if (foe.state === 'open') return { tag: WIGHT.open, frame: 0 };
      if (swinging) return { tag: WIGHT.swing, frame: since > 110 ? 1 : 0 };
      return { tag: WIGHT.walk, frame: loop };
    }
    if (!foe.alive) return { tag: FOE.dead, frame: foe.deadForMs > 170 ? 1 : 0 };
    // Thrown, and nothing left in the hands that threw it.
    if (foe.kind === 'monkey' && foe.state === 'windup' && since > 150)
      return { tag: FOE.swing, frame: 1 };
    if (foe.state === 'windup' || foe.state === 'change') return { tag: FOE.aim, frame: 0 };
    if (foe.state === 'dash') return { tag: FOE.dash, frame: Math.floor(this.now / 70) % 2 };
    if (foe.state === 'open') return { tag: FOE.open, frame: 0 };
    if (swinging) return { tag: FOE.swing, frame: since > 110 ? 1 : 0 };
    // Small quick things patter; the rest stride.
    const quick = foe.kind === 'rat' || foe.kind === 'big-rat' ? 1.5 : 1;
    if (foe.state === 'rest' && STOOD.has(foe.kind))
      return { tag: FOE.stand, frame: Math.floor((this.now + foe.home.x * 9) / 300) % 4 };
    return {
      tag: FOE.walk,
      frame: Math.hypot(foe.vx, foe.vy) < 12 ? 1 : Math.floor(b.walked * 3 * quick) % 4,
    };
  }

  private foes(sim: Sim, standing: Standing[]): void {
    const { camera: cam, ctx } = this;
    const p = sim.player;
    for (const foe of sim.foes) {
      if (foe.gone) continue;
      const x = cam.mx(foe.x);
      const z = cam.mz(foe.y);
      const b = this.of(foe);
      if (Number.isNaN(b.x)) {
        b.x = foe.x;
        b.y = foe.y;
      }
      b.walked += Math.hypot(foe.x - b.x, foe.y - b.y) / U;
      b.x = foe.x;
      b.y = foe.y;
      const sx = cam.px(x);
      const sy = cam.py(z);
      if (
        sx < -cam.scale * 2 ||
        sx > cam.width + cam.scale * 2 ||
        sy < -cam.scale ||
        sy > cam.height + cam.scale * 3
      )
        continue;
      if (sim.hidden(foe)) {
        this.ripple(x, z, foe);
        continue;
      }
      const on = sheet(this.sheetOf(foe));
      if (!on) continue;
      const target = foe === sim.target && foe.reachable;
      if (target) this.ring(x, z, Math.max(0.42, (foe.half / U) * 1.25), '#ffd98a');
      if (foe.row.floats) {
        if (!foe.alive) continue;
        const h = 0.5 + 0.08 * Math.sin(this.now / 280 + foe.home.x);
        standing.push({
          z,
          draw: () =>
            put(ctx, cam, on, 0, 0, Math.floor(this.now / 100 + foe.home.x) % 8, false, x, z, h),
        });
        glow(ctx, cam, x, z, 0.1, 0.9, '140 230 110', 0.3);
        continue;
      }
      if (
        foe.alive &&
        (foe.state === 'chase' || foe.state === 'rest' || foe.state === 'arrive') &&
        this.now - b.at > b.long
      ) {
        if (
          foe.state === 'chase' &&
          Math.hypot(foe.vx, foe.vy) > 40 &&
          foe.vx * (p.x - foe.x) + foe.vy * (p.y - foe.y) < 0
        )
          b.heading.face(foe.vx, foe.vy);
        else if (foe.state !== 'rest') b.heading.face(p.x - foe.x, p.y - foe.y);
      }
      if (foe.state === 'dash' || foe.state === 'flee') b.heading.face(foe.vx, foe.vy);
      if (foe.state === 'windup') {
        const aim = sim.dangers.find((d) => d.by === foe);
        if (aim && 'angle' in aim.shape)
          b.heading.face(Math.cos(aim.shape.angle), Math.sin(aim.shape.angle));
        else b.heading.face(p.x - foe.x, p.y - foe.y);
      }
      const { tag, frame } = this.pose(foe, b, sim);
      const ghost = foe.kind === 'king' || foe.kind === 'wight';
      const bob =
        ghost && foe.alive && foe.state === 'chase'
          ? 0.03 + 0.03 * Math.sin(this.now / 260 + foe.home.x)
          : 0;
      const jolt = Math.max(0, 1 - (this.now - b.hitAt) / 90);
      const tremble =
        foe.state === 'windup' || foe.state === 'change' ? Math.sin(this.now / 16) * 0.018 : 0;
      const gone = foe.alive
        ? 1
        : foe.row.boss
          ? 1
          : Math.max(0, 1 - Math.max(0, foe.deadForMs - 2600) / 700);
      if (gone <= 0) continue;
      const rising = foe.state === 'arrive' ? Math.max(0, Math.min(1, 1 - foe.leftMs / 650)) : 1;
      const { dir, flip } = b.heading;
      standing.push({
        z: foe.alive ? z : z - 0.4,
        draw: () => {
          const away = jolt * 0.05 * (flip ? -1 : 1);
          put(ctx, cam, on, tag, dir, frame, flip, x + tremble + away, z, bob, 1, gone * rising);
          if (jolt > 0 && foe.alive)
            flash(ctx, cam, on, tag, dir, frame, flip, x + away, z, '#fff3cf', jolt * 0.42);
          this.wading(foe, (foe.half / U) * (foe.alive ? 1.1 : 1.6), sim);
          if (!foe.alive) return;
          if (foe.state === 'open') this.dizzy(x, z, this.tall(foe));
          if (foe.burnMs > 0)
            for (let i = 0; i < 4; i += 1)
              this.flameAt(
                cam.px(x + Math.sin(i * 2.4) * (foe.half / U) * 0.7),
                cam.py(z, ((this.now / 420 + i * 0.37) % 1) * this.tall(foe) * 0.8),
                cam.scale * 0.2,
                i % 2 ? '#ff9a2e' : '#ff5a3c',
                0.2,
              );
          if (foe.slowMs > 0) this.ring(x, z, (foe.half / U) * 1.05, COLD, true);
        },
      });
    }
  }

  private dizzy(x: number, z: number, tall: number): void {
    const { camera: cam, ctx } = this;
    const s = cam.scale;
    for (let i = 0; i < 3; i += 1) {
      const a = this.now / 190 + (i * Math.PI * 2) / 3;
      const cx = cam.px(x) + Math.cos(a) * s * 0.34;
      const cy = cam.py(z, tall + 0.08) + Math.sin(a) * s * 0.1;
      const r = s * 0.085;
      ctx.beginPath();
      for (let k = 0; k < 8; k += 1) {
        const q = k % 2 ? r * 0.36 : r;
        const t = (k / 8) * Math.PI * 2 + a * 0.6;
        ctx.lineTo(cx + Math.cos(t) * q, cy + Math.sin(t) * q);
      }
      ctx.closePath();
      ctx.lineWidth = s * 0.045;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = GOLD;
      ctx.fill();
    }
  }

  /** What shows of something that has gone under. */
  private ripple(x: number, z: number, foe: Foe): void {
    const { camera: cam, ctx } = this;
    const s = cam.scale;
    for (let k = 0; k < 2; k += 1) {
      const t = (this.now / 700 + k * 0.5) % 1;
      const r = (0.12 + t * (foe.half / U) * 1.1) * s;
      for (const [w, color] of [
        [0.09, INK],
        [0.045, '#d6ecf4'],
      ] as const) {
        ctx.beginPath();
        ctx.ellipse(cam.px(x), cam.py(z), r, r * SIN, 0, 0, 7);
        ctx.lineWidth = s * w * (1 - t);
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    }
  }

  // --- What is lying about --------------------------------------------------------------

  private icon(id: string, x: number, bottom: number, tall: number): void {
    const all = picture('icons');
    const cut = ART.icons.at[id];
    if (!all || !cut) return;
    const [ix, iy, w, h] = cut;
    const k = Math.min(tall / h, (tall * 1.3) / w);
    this.ctx.drawImage(all, ix, iy, w, h, x - (w * k) / 2, bottom - h * k, w * k, h * k);
  }

  private sacks(sim: Sim, standing: Standing[]): void {
    const { camera: cam } = this;
    for (const sack of sim.sacks) {
      if (sack.taken) continue;
      const x = cam.mx(sack.x);
      const z = cam.mz(sack.y);
      standing.push({
        z,
        draw: () => {
          this.patch(x, z, 0.3);
          const pic = markPicture('mark:sack');
          const s = cam.scale * 0.58;
          if (pic) this.ctx.drawImage(pic, cam.px(x) - s / 2, cam.py(z) - s * 0.88, s, s);
          this.glint(x, z, 0.95 + 0.05 * Math.sin(this.now / 260));
        },
      });
    }
  }
  /** The dark under something small. */
  private patch(x: number, z: number, r: number): void {
    const { camera: cam, ctx } = this;
    ctx.beginPath();
    ctx.ellipse(
      cam.px(x) + cam.scale * 0.05,
      cam.py(z) + cam.scale * 0.03,
      r * cam.scale,
      r * 0.45 * cam.scale,
      0,
      0,
      7,
    );
    ctx.fillStyle = 'rgb(11 13 28 / 0.8)';
    ctx.fill();
  }
  private glint(x: number, z: number, h: number): void {
    const { camera: cam, ctx } = this;
    const s = cam.scale * 0.11;
    const cx = cam.px(x);
    const cy = cam.py(z, h);
    trace(ctx, [
      [
        [cx, cy - s * 1.6],
        [cx + s * 0.4, cy - s * 0.4],
        [cx + s * 1.2, cy],
        [cx + s * 0.4, cy + s * 0.4],
        [cx, cy + s * 1.6],
        [cx - s * 0.4, cy + s * 0.4],
        [cx - s * 1.2, cy],
        [cx - s * 0.4, cy - s * 0.4],
      ],
    ]);
    ctx.lineJoin = 'round';
    ctx.lineWidth = cam.scale * 0.05;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.fill();
  }

  private finds(sim: Sim, standing: Standing[]): void {
    const { camera: cam, ctx } = this;
    const near = sim.underfoot;
    for (const spot of sim.finds) {
      const x = cam.mx(spot.x);
      const z = cam.mz(spot.y);
      const lit = spot === near;
      if (lit) this.ring(x, z, 0.62, GOLD);
      glow(ctx, cam, x, z, 0.2, lit ? 1.3 : 1, '255 206 100', lit ? 0.42 : 0.28);
      standing.push({
        z,
        draw: () => {
          this.patch(x, z, 0.36);
          // Light coming up off it, so it is never lost in long grass.
          for (let i = 0; i < 5; i += 1) {
            const t = (this.now / 1100 + i * 0.2) % 1;
            const gx = cam.px(x + Math.sin(i * 2.1 + 1) * 0.42);
            const gy = cam.py(z, 0.1 + t * 1.5);
            const w = cam.scale * 0.035 * (1 - t);
            trace(ctx, [
              [
                [gx, gy - w * 5],
                [gx + w, gy],
                [gx, gy + w * 5],
                [gx - w, gy],
              ],
            ]);
            ctx.fillStyle = GOLD;
            ctx.fill();
          }
          const bob = 0.12 + 0.05 * Math.sin(this.now / 300 + spot.x) + (lit ? 0.08 : 0);
          const key = findKey(spot.find);
          const small = key.startsWith('mark:') ? markPicture(key) : null;
          if (key.startsWith('skill:'))
            this.medal(key, cam.px(x), cam.py(z, bob) - cam.scale * 0.36);
          else if (small)
            ctx.drawImage(
              small,
              cam.px(x) - cam.scale * 0.36,
              cam.py(z, bob) - cam.scale * 0.66,
              cam.scale * 0.72,
              cam.scale * 0.72,
            );
          else
            this.icon(
              key,
              cam.px(x),
              cam.py(z, bob),
              cam.scale * (spot.find.kind === 'suit' ? 1 : 0.95),
            );
        },
      });
    }
  }
  /** A lesson lying there: its button, as a coin. */
  private medal(key: string, x: number, y: number): void {
    const { camera: cam, ctx } = this;
    const r = cam.scale * 0.36;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.lineWidth = cam.scale * 0.12;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = cam.scale * 0.06;
    ctx.strokeStyle = PAPER;
    ctx.stroke();
    ctx.fillStyle = '#7a2f55';
    ctx.fill();
    const pic = markPicture(key);
    if (pic) ctx.drawImage(pic, x - r * 0.75, y - r * 0.75, r * 1.5, r * 1.5);
  }

  /** Every weapon there is to carry, over the bar: the thing itself once somebody has, and its peg until then. */
  private hangs(scene: Scene, standing: Standing[]): void {
    if (scene.racks.length === 0 || this.place !== 'inn') return;
    const { camera: cam, ctx } = this;
    const s = cam.scale;
    const z = cam.mz(2 * 64);
    standing.push({
      z: z + 0.01,
      draw: () => {
        scene.racks.forEach((row, r) => {
          const y = cam.py(z, 3.12 - r * 0.7);
          row.forEach(({ thing, hung }, i) => {
            // Either side of the chimney.
            const x = cam.px(i < 8 ? -3.86 + i * 0.535 : 2.0 + (i - 8) * 0.6);
            ctx.beginPath();
            ctx.arc(x, y, s * 0.05, 0, 7);
            ctx.lineWidth = s * 0.04;
            ctx.strokeStyle = INK;
            ctx.stroke();
            ctx.fillStyle = '#d2a262';
            ctx.fill();
            if (hung) this.icon(thing.id, x, y + s * 0.5, s * 0.52);
          });
        });
      },
    });
  }

  /** The way out, on the ground: faint while there is a fight on, and plain once there isn't. */
  private arrow(at: Point, sim: Sim): void {
    const { camera: cam, ctx } = this;
    const layout = this.layout!;
    // Whichever edge it is on is the way it points.
    const dx = at.x < 96 ? -1 : at.x > layout.width - 96 ? 1 : 0;
    const dz = dx !== 0 ? 0 : at.y < layout.height / 2 ? -1 : 1;
    const slip =
      sim.slipping && sim.exits[sim.slipping.index]?.at === at ? sim.slipping.ms / 650 : 0;
    const x = cam.mx(at.x);
    const z = cam.mz(at.y);
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'butt';
    for (let k = 0; k < 3; k += 1) {
      const t = (this.now / 900 + k / 3) % 1;
      ctx.globalAlpha = (sim.quiet ? 1 : 0.35 + slip * 0.6) * Math.sin(t * Math.PI);
      const a = (t - 0.5) * 1.1;
      const spot = (along: number, side: number): [number, number] => [
        cam.px(x + dx * (a + along) + dz * side),
        cam.py(z + dz * (a + along) + dx * side),
      ];
      ctx.beginPath();
      ctx.moveTo(...spot(-0.2, -0.3));
      ctx.lineTo(...spot(0.1, 0));
      ctx.lineTo(...spot(-0.2, 0.3));
      ctx.lineWidth = cam.scale * 0.17;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineWidth = cam.scale * 0.095;
      ctx.strokeStyle = sim.quiet ? GOLD : PAPER;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** Cold fire across the door, and over it how many still stand between you and whoever is behind it. */
  private seal(
    sim: Sim,
    gate: { left: number; right: number; top: number; bottom: number },
    standing: Standing[],
  ): void {
    const { camera: cam } = this;
    const x0 = cam.mx(gate.left);
    const x1 = cam.mx(gate.right);
    const z = cam.mz(gate.bottom);
    const [near, far] = sim.met ? ['#ff5a3c', '#ff9a2e'] : ['#6fd6d6', COLD];
    for (const [back, tall, color] of [
      [0.35, 1.25, near],
      [0, 0.95, far],
    ] as const) {
      standing.push({
        z: z - back,
        draw: () => {
          const n = Math.ceil((x1 - x0) / 0.24);
          for (let i = 0; i <= n; i += 1) {
            const t = this.now / 260;
            const h = tall + Math.sin(i * 1.3 + t) * 0.2 + Math.sin(i * 2.9 - t * 1.7) * 0.16;
            this.flameAt(
              cam.px(x0 + ((x1 - x0) * (i + (back ? 0.5 : 0))) / n),
              cam.py(z - back),
              h * cam.scale * 0.72,
              color,
              Math.sin(t * 0.8 + i) * 0.4,
            );
          }
        },
      });
    }
  }

  private candle(sim: Sim | null, standing: Standing[]): void {
    const { camera: cam, ctx } = this;
    const on = sheet(
      sim && (sim.dangers.length > 0 || sim.tide?.state === 'coming' || sim.over)
        ? 'calling'
        : 'wick',
    );
    const { x, z } = this.wick;
    const h = 1.35 + 0.05 * Math.sin(this.now / 430);
    glow(ctx, cam, x, z, 0, 1.5, '255 150 60', 0.12 + this.night * 0.08);
    if (!on) return;
    standing.push({
      z: z + 0.02,
      draw: () => {
        glow(ctx, cam, x, z, h + 0.18, 0.75, '255 170 80', 0.4);
        put(ctx, cam, on, 0, 0, Math.floor(this.now / 90) % 8, false, x, z, h);
      },
    });
  }

  // --- Words and bars ---------------------------------------------------------------------

  private write(
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    font = FONT,
    weight = 800,
  ): number {
    const { ctx, camera: cam } = this;
    ctx.font = `${weight} ${Math.round(size * cam.ratio)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * cam.ratio * 0.24;
    ctx.strokeStyle = INK;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    return ctx.measureText(text).width;
  }

  private signs(scene: Scene, layout: Layout): void {
    const { sim } = scene;
    const { camera: cam, ctx } = this;
    const q = cam.ratio;
    const both = layout.exits.map((exit) => exit.at);
    // One place both ways lead to is named once, between them.
    const posts =
      scene.ways.length === 1 && both.length > 1
        ? [
            {
              at: { x: both.reduce((sum, at) => sum + at.x, 0) / both.length, y: both[0]!.y },
              index: 0,
            },
          ]
        : layout.exits;
    const taken: { x: number; y: number; wide: number; tall: number }[] = [];
    for (const { at, index } of posts) {
      const way = scene.ways[index] ?? scene.ways[0];
      if (!way || !sim || sim.over || (sim.boss && !sim.cleared)) continue;
      const cy = cam.py(cam.mz(at.y));
      if (cy < -cam.scale * 1.2 || cy > cam.height + 30 * q) continue;
      // With a fight on, only over a way out that is really there on the screen.
      const cx = cam.px(cam.mx(at.x));
      if (!sim.quiet && (cy < 0 || cx < 0 || cx > cam.width)) continue;
      const name = REGIONS[way.region].name;
      ctx.font = `800 ${Math.round(21 * q)}px ${TITLE}`;
      const marks = [...(way.find ? [way.find] : []), ...(way.hard ? ['skull'] : [])];
      const wide = Math.max(ctx.measureText(name).width, marks.length * 27 * q) + 22 * q;
      const tall = (marks.length ? 58 : 32) * q;
      // Never off the side: a way on that can't be read isn't a choice.
      const x = Math.max(
        wide / 2 + 8 * q,
        Math.min(cam.width - 8 * q - wide / 2, cam.px(cam.mx(at.x))),
      );
      let y = Math.max(76 * q, cy + 12 * q);
      // Two that would lie across each other go one under the other.
      const over = taken.find(
        (other) =>
          Math.abs(other.x - x) < (other.wide + wide) / 2 + 4 * q &&
          y < other.y + other.tall + 7 * q &&
          other.y < y + tall + 7 * q,
      );
      if (over) y = over.y + over.tall + 7 * q;
      taken.push({ x, y, wide, tall });
      ctx.globalAlpha = sim.quiet ? 1 : 0.5;
      // A board, sawn a little crooked.
      const l = x - wide / 2;
      const r = x + wide / 2;
      trace(ctx, [
        [
          [l - 2 * q, y + 2 * q],
          [r + 1 * q, y - 1 * q],
          [r + 4 * q, y + tall * 0.5],
          [r - 1 * q, y + tall],
          [l + 1 * q, y + tall - 2 * q],
          [l - 4 * q, y + tall * 0.45],
        ],
      ]);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7 * q;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = way.hard ? '#8f1230' : PAPER;
      ctx.fill();
      ctx.font = `800 ${Math.round(21 * q)}px ${TITLE}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = way.hard ? '#fff6e0' : INK;
      ctx.fillText(name, x, y + 22 * q);
      marks.forEach((mark, i) => {
        const pic = markPicture(`mark:${mark}`);
        if (pic)
          ctx.drawImage(
            pic,
            x + (i - marks.length / 2) * 28 * q + 1 * q,
            y + 28 * q,
            26 * q,
            26 * q,
          );
      });
      ctx.globalAlpha = 1;
    }
    if (sim && layout.gate && !sim.met && sim.sealed)
      this.write(
        String(sim.keepersLeft),
        cam.px(cam.mx((layout.gate.left + layout.gate.right) / 2)),
        cam.py(cam.mz(layout.gate.bottom), 1.5),
        44,
        COLD,
        TITLE,
      );
    if (!sim) {
      for (const one of scene.waiting) {
        const x = cam.px(cam.mx(one.x));
        const y = cam.py(cam.mz(one.y));
        const { name, how } = KIT[one.hero.classId];
        this.write(name, x, y + 26 * q, 24, GOLD, TITLE);
        const [first, ...rest] = how.split(' ');
        this.write(first!, x, y + 44 * q, 15, PAPER, FONT, 700);
        this.write(rest.join(' '), x, y + 60 * q, 15, PAPER, FONT, 700);
        // Six nights, and how many of them are theirs: a candle each.
        for (let night = 0; night < 6; night += 1) {
          const cx = x + (night - 2.5) * 12 * q;
          const cy = y + 82 * q;
          ctx.fillStyle = INK;
          ctx.fillRect(cx - 4.5 * q, cy - 9 * q, 9 * q, 13 * q);
          ctx.fillStyle = night < one.won ? PAPER : '#5b5f78';
          ctx.fillRect(cx - 2.5 * q, cy - 7 * q, 5 * q, 9 * q);
          if (night < one.won)
            this.flameAt(cx, cy - 8 * q, 9 * q, '#ffb03a', Math.sin(this.now / 200 + night) * 0.3);
        }
      }
    }
    if (scene.asking && !sim?.over) {
      const x = cam.px(cam.mx(scene.asking.x));
      const y = cam.py(cam.mz(scene.asking.y), 2.05) + Math.sin(this.now / 240) * 2 * q;
      trace(ctx, [
        [
          [x - 17 * q, y - 21 * q],
          [x + 17 * q, y - 22 * q],
          [x + 18 * q, y - 1 * q],
          [x + 5 * q, y],
          [x - 2 * q, y + 9 * q],
          [x - 3 * q, y],
          [x - 17 * q, y + 1 * q],
        ],
      ]);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 6 * q;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = PAPER;
      ctx.fill();
      ctx.fillStyle = INK;
      for (const i of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.arc(x + i * 8 * q, y - 10 * q, 2.6 * q, 0, 7);
        ctx.fill();
      }
    }
  }

  private bars(sim: Sim): void {
    const { camera: cam } = this;
    for (const foe of sim.foes) {
      if (!foe.awake || foe.row.big || foe.hp >= foe.maxHp || sim.hidden(foe)) continue;
      this.bar(
        cam.px(cam.mx(foe.x)),
        cam.py(cam.mz(foe.y), this.tall(foe) + 0.1),
        34,
        foe.hp / foe.maxHp,
        RED,
      );
    }
    const p = sim.player;
    if (sim.over || sim.peaceful) return;
    const x = cam.px(cam.mx(p.x));
    const z = cam.mz(p.y);
    this.bar(x, cam.py(z, 2.15), 46, sim.hero.hp / p.stats.maxHp, '#6cc476');
    if (p.casting)
      this.bar(x, cam.py(z, 2.15) - 9 * cam.ratio, 46, p.casting.ms / p.casting.of, COLD);
  }
  private bar(x: number, y: number, wide: number, share: number, color: string): void {
    const { ctx, camera: cam } = this;
    const q = cam.ratio;
    const w = wide * q;
    ctx.fillStyle = INK;
    ctx.fillRect(x - w / 2 - 2 * q, y - 2 * q, w + 4 * q, 8 * q);
    ctx.fillStyle = color;
    ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, share)), 4 * q);
  }
}
export type { Find, ClassId };
