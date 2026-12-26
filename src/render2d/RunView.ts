import { ART_PIXEL } from '../art/budget';
import { compileSprite, variantId } from '../art/compile';
import { textWidth } from '../art/font';
import type { SpriteDef } from '../art/format';
import { MARKS, MEAL, skillPicture, stillKey, suitIcon, weaponIcon } from '../art/icons';
import { PLAYER_SPRITE, playerSprite, type Outfit } from '../art/outfit';
import { SHARED_RAMPS, type SharedRampId } from '../art/palette';
import { CRIT, FIREBALL, HIT, KNIFE, LEVEL_UP, LOOT_SACK } from '../art/sprites/effects';
import { SIGNPOST } from '../art/sprites/props';
import { WICK, WICK_CALLING } from '../art/sprites/wick';
import { TONES, type Tone } from '../art/tones';
import {
  ARMS,
  SUITS,
  findName,
  type Arms,
  type Find,
  type Hero,
  type Suit,
  type Thing,
} from '../run/gear';
import { KIT, LESSONS } from '../run/kit';
import type { Layout } from '../run/layouts';
import { REGIONS, type Stop } from '../run/road';
import type { Shape } from '../run/shapes';
import type { Danger, Foe, Sim, SimEvent } from '../run/sim';
import type { Point } from '../systems/MovementSystem';
import type { ZoneSetting } from '../types/ids';
import { Motion, deathPose, frameIndex, hasAnimation, playMs, type Pose } from './animation';
import { Camera2D } from './camera';
import { CanvasPool } from './canvases';
import { Effects2D, Telegraphs } from './effects';
import { Lantern } from './lantern';
import { SpriteSheet } from './sheet';
import { BakedGround, HAZE } from './terrain';
import { TextCache } from './text';

/**
 * Draws a place and whoever is in it. It reads a `Sim` and never writes one, so
 * the drawing can be replaced whole without the game knowing: everything it
 * needs is a layout, a sim, the ways on, and the events of the last step.
 */
const ramp = (id: SharedRampId): string[] =>
  SHARED_RAMPS[id].map((n) => `#${n.toString(16).padStart(6, '0')}`);
const RED = ramp('red');
const COLD = ramp('arcane');
const BONE = ramp('bone');
const FIRE = ramp('fire');
const GOLD = ramp('gold');
const GRAVE = ramp('grave');
const MARSH = ramp('nature');
const INK = ramp('ink')[0]!;
const WOOD = ramp('wood');
const CHEST = 0.55;

/** Somebody standing by to be picked, and what they would go in. */
export interface Waiting extends Point {
  hero: Hero;
  /** How many of the six nights they have won. */
  won: number;
}

export interface Scene {
  sim: Sim | null;
  /** The ways on, by the exit each is down. */
  ways: readonly Stop[];
  waiting: readonly Waiting[];
  /** What hangs over the bar at the inn, a row to a class. */
  racks: readonly (readonly { thing: Thing; hung: boolean }[])[];
  /** Whoever has something to say and is near enough to be asked. */
  asking: Point | null;
}

interface Flash {
  shape: Shape;
  at: number;
  struck: boolean;
}
interface Puff {
  at: Point;
  r: number;
  born: number;
  cold: boolean;
}
interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
  colour: string;
}
interface Standing {
  y: number;
  draw: () => void;
}

const outfitOf = (hero: Hero): Outfit =>
  ({ ...SUITS[hero.suit.id].worn, weapon: (ARMS[hero.arms.id] as Arms).wield }) as Outfit;

/** The picture of a thing found, and the frame of it to draw. */
export function findPicture(find: Find): { def: SpriteDef; sprite: string } {
  if (find.kind === 'arms') return weaponIcon(find.id, (ARMS[find.id] as Arms).wield);
  if (find.kind === 'suit') return suitIcon(find.id, (SUITS[find.id] as Suit).worn.chest);
  if (find.kind === 'mend') return { def: MEAL, sprite: MEAL.id };
  const def = skillPicture(LESSONS[find.id].skill.icon);
  return { def, sprite: def.id };
}

export class RunView {
  readonly canvas: HTMLCanvasElement;
  readonly camera = new Camera2D();
  private readonly ctx: CanvasRenderingContext2D;
  private readonly pool = new CanvasPool();
  private readonly sheets = new Map<ZoneSetting, SpriteSheet>();
  private readonly figures = new Map<string, SpriteSheet>();
  private readonly pictures = new Map<string, HTMLCanvasElement>();
  private readonly shadows = new Map<number, HTMLCanvasElement>();
  private readonly lantern: Lantern;
  private readonly rings: Telegraphs;
  private readonly text: TextCache;
  private readonly effects = new Effects2D();
  private sheet!: SpriteSheet;
  private ground: BakedGround | null = null;
  private layout: Layout | null = null;
  private setting: ZoneSetting = 'open';
  /** How much night there is, from none to all of it. */
  private night = 0;
  private motions = new Map<object, Motion>();
  private me = new Motion();
  private flashes: Flash[] = [];
  private puffs: Puff[] = [];
  private motes: Mote[] = [];
  private shakeMs = 0;
  private shakeOf = 0;
  private shakeBy = 0;
  private wick: Point = { x: 0, y: 0 };
  private hurtAt = -1e9;
  private thrift = 1;
  private slow = 0;
  private vignette: HTMLCanvasElement | null = null;
  private readonly parent: HTMLElement;
  now = 0;

  constructor(parent: HTMLElement) {
    this.parent = parent;
    this.canvas = document.createElement('canvas');
    const ctx = this.canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('this browser has no 2D canvas');
    this.ctx = ctx;
    parent.prepend(this.canvas);
    this.lantern = new Lantern(this.pool);
    this.rings = new Telegraphs(this.pool);
    this.text = new TextCache(this.pool);
    this.resize();
  }

  resize(): void {
    const width = this.parent.clientWidth || 1;
    const height = this.parent.clientHeight || 1;
    this.camera.resize(width, height, window.devicePixelRatio || 1, this.thrift);
    const { scale, artWidth, artHeight, cssPerArt } = this.camera;
    this.canvas.width = (artWidth - 1) * scale;
    this.canvas.height = (artHeight - 1) * scale;
    this.canvas.style.width = `${(artWidth - 1) * cssPerArt}px`;
    this.canvas.style.height = `${(artHeight - 1) * cssPerArt}px`;
    this.ctx.imageSmoothingEnabled = false;
    this.pool.release(this.vignette);
    this.vignette = this.edge(artWidth, artHeight);
  }

  /** Somewhere new, with nothing of the last place still in the air. */
  enter(layout: Layout, setting: ZoneSetting, night: number, at: Point): void {
    this.layout = layout;
    this.night = night;
    this.setting = setting;
    let sheet = this.sheets.get(setting);
    if (!sheet) {
      sheet = new SpriteSheet(this.pool, setting);
      this.sheets.set(setting, sheet);
    }
    this.sheet = sheet;
    this.ground?.release();
    // A tuft under a crate is a tuft through it.
    this.ground = new BakedGround(this.pool, sheet, layout.map, setting, (x, y, w, h) =>
      [
        ...layout.blockers.map((b) => ({ x: (b.left + b.right) / 2, y: b.bottom })),
        ...layout.props,
      ].some(
        (p) =>
          Math.abs(p.x / ART_PIXEL - (x + w / 2)) < 30 &&
          Math.abs(p.y / ART_PIXEL - (y + h / 2)) < 26,
      ),
    );
    this.motions = new Map();
    this.me = new Motion();
    this.effects.clear();
    this.flashes = [];
    this.puffs = [];
    this.motes = [];
    this.shakeMs = 0;
    this.hurtAt = -1e9;
    this.camera.jump();
    this.wick = { x: at.x - 40, y: at.y - 10 };
    for (const canvas of this.pictures.values()) this.pool.release(canvas);
    this.pictures.clear();
    // Only between places: three stand at the inn at once, and all are drawn in a frame.
    if (this.figures.size > 6) {
      for (const old of this.figures.values()) this.pool.release(old.canvas);
      this.figures.clear();
    }
  }

  /** Told how long each frame took, and draws fewer pixels if a phone can't keep up. */
  measure(ms: number): void {
    this.slow = this.slow * 0.97 + (ms > 26 && ms < 90 ? 1 : 0) * 0.03;
    if (this.slow > 0.6 && this.thrift < 2) {
      this.thrift = 2;
      this.slow = 0;
      this.resize();
    }
  }

  private shake(by: number, ms: number): void {
    if (by < this.shakeBy * (this.shakeMs / Math.max(1, this.shakeOf))) return;
    this.shakeBy = by;
    this.shakeMs = this.shakeOf = ms;
  }

  private motionOf(of: { x: number; y: number }): Motion {
    let motion = this.motions.get(of);
    if (!motion) {
      motion = new Motion((of.x * 7 + of.y * 13) % 1000);
      this.motions.set(of, motion);
    }
    return motion;
  }

  // --- The moments ------------------------------------------------------------

  hear(events: readonly SimEvent[], sim: Sim): void {
    const p = sim.player;
    for (const event of events) {
      switch (event.kind) {
        case 'swing':
          if (event.by)
            this.motionOf(event.by).strike(
              this.now,
              event.toward.x - event.by.x,
              event.toward.y - event.by.y,
            );
          else this.me.strike(this.now, event.toward.x - p.x, event.toward.y - p.y);
          break;
        case 'cast':
          this.me.strike(
            this.now,
            event.toward.x - p.x,
            event.toward.y - p.y,
            sim.hero.classId === 'ranger' ? 'shoot' : 'cast',
          );
          break;
        case 'shot':
          this.me.strike(this.now, event.to.x - p.x, event.to.y - p.y, 'shoot');
          this.effects.flight(event.from, event.to, 110, null, 24, 24);
          break;
        case 'bolt':
          this.me.strike(this.now, event.to.x - p.x, event.to.y - p.y, 'cast');
          this.effects.flight(event.from, event.to, 150, FIREBALL.id, 24, 24);
          break;
        case 'thrown':
          this.effects.flight(event.from, event.to, 130, KNIFE.id, 18, 10);
          break;
        case 'hit':
          this.struck(event);
          break;
        case 'missed':
          this.float(event.at, 'Missed you', 'dim', 46);
          break;
        case 'land':
          this.flashes.push({ shape: event.shape, at: this.now, struck: event.struck });
          if (event.keg) {
            this.puffs.push({
              at: event.shape,
              r: event.shape.kind === 'ring' ? event.shape.r : 100,
              born: this.now,
              cold: false,
            });
            this.spray(event.shape, 26, FIRE, 12);
            this.shake(6, 300);
          } else if (event.shape.kind !== 'lane') this.shake(event.struck ? 5 : 1.8, 220);
          break;
        case 'open':
          // The stars say it for a small one.
          if (event.by.row.big) this.float(event.by, 'Off balance', 'reward', this.tall(event.by));
          break;
        case 'wind-up':
          if (event.by.row.big || sim.foes.filter((foe) => foe.awake).length < 3)
            this.float(event.by, event.name, 'hurt', this.tall(event.by));
          break;
        case 'say':
          this.float(event.at, event.text, event.tone, 48);
          break;
        case 'heal':
          this.float(event.at, `+${event.amount}`, 'heal', 46);
          if (event.amount > 8)
            this.effects.burst(this.sheet, event.at, LEVEL_UP.id, {
              drop: 3,
              holdMs: 200,
              alpha: 0.55,
            });
          break;
        case 'burst':
          this.puffs.push({ at: event.at, r: event.r, born: this.now, cold: event.cold });
          if (event.r > 80) this.shake(3, 180);
          break;
        case 'arrive':
        case 'splash':
          this.spray(
            event.at,
            14,
            event.kind === 'splash' ? MARSH : this.setting === 'open' ? WOOD : GRAVE,
            4,
          );
          break;
        case 'stage':
          this.shake(7, 500);
          this.ash(event.by, 46, event.by.kind === 'king' ? COLD : RED);
          this.puffs.push({
            at: { x: event.by.x, y: event.by.y },
            r: 240,
            born: this.now,
            cold: event.by.kind === 'king',
          });
          break;
        case 'seal':
          this.shake(event.shut ? 5 : 3, 350);
          break;
        case 'took':
          this.effects.burst(this.sheet, p, LEVEL_UP.id, { drop: 3, holdMs: 300, alpha: 0.8 });
          this.float(p, findName(event.find), 'reward', 50);
          break;
        case 'death':
          if (event.foe)
            this.ash(
              event.foe,
              event.foe.row.boss ? 90 : event.foe.row.big ? 50 : 14,
              event.foe.kind === 'wight' || event.foe.kind === 'king' ? GRAVE : RED,
            );
          else this.shake(8, 600);
          break;
        default:
          break;
      }
    }
  }

  private struck(event: Extract<SimEvent, { kind: 'hit' }>): void {
    const foe = event.foe;
    const through = event.amount - event.absorbed;
    if (foe) {
      this.motionOf(foe).flinch(this.now);
      if (event.heavy) this.shake(event.crit ? 4 : 2.6, 150);
    } else if (through > 0) {
      this.me.flinch(this.now);
      if (event.heavy) {
        this.hurtAt = this.now;
        this.shake(6, 280);
      }
    }
    const tone: Tone = event.crit
      ? 'crit'
      : event.shell
        ? 'dim'
        : event.heavy && foe
          ? 'reward'
          : foe
            ? 'damage'
            : 'hurt';
    const lift = foe ? this.tall(foe) : 46;
    if (through > 0)
      this.effects.float(
        { ...event.at },
        event.crit ? `${through}!` : `${through}`,
        TONES[tone],
        lift,
        this.now,
        event.crit || event.heavy,
      );
    if (event.absorbed > 0) this.float(event.at, `(${event.absorbed})`, 'skill', lift);
    const sprite = event.crit || event.heavy ? CRIT.id : HIT.id;
    this.effects.burst(this.sheet, { ...event.at }, foe ? sprite : variantId(sprite, 'blood'), {
      drop:
        Math.floor(this.sheet.def(sprite).height / 2) -
        Math.round((foe ? this.tall(foe) : 44) * CHEST),
    });
  }

  private tall(foe: Foe): number {
    return this.sheet.drawnHeight(foe.row.sprite) + (foe.row.floats ? 16 : 0);
  }

  private float(at: Point, text: string, tone: Tone, lift: number): void {
    this.effects.float({ x: at.x, y: at.y }, text, TONES[tone], lift + 6, this.now);
  }

  private mote(x: number, y: number, speed: number, up: number, colours: readonly string[]): void {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.25 + Math.random());
    this.motes.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v * 0.5 - up,
      born: this.now,
      life: 400 + Math.random() * 600,
      colour: colours[1 + Math.floor(Math.random() * 4)] ?? '#fff',
    });
  }

  private ash(foe: Foe, count: number, colours: readonly string[]): void {
    for (let i = 0; i < count; i += 1)
      this.mote(
        foe.x / ART_PIXEL + (Math.random() - 0.5) * 16,
        foe.y / ART_PIXEL - Math.random() * this.tall(foe) * 0.8,
        55,
        26,
        colours,
      );
  }

  private spray(at: Point, count: number, colours: readonly string[], wide: number): void {
    for (let i = 0; i < count; i += 1)
      this.mote(
        at.x / ART_PIXEL + (Math.random() - 0.5) * wide * 2,
        at.y / ART_PIXEL - 2,
        45,
        34,
        colours,
      );
  }

  // --- A frame ------------------------------------------------------------------

  render(ms: number, scene: Scene): void {
    const { layout, ground } = this;
    if (!layout || !ground) return;
    this.now += ms;
    const { ctx, camera, sheet } = this;
    const { sim } = scene;
    this.shakeMs = Math.max(0, this.shakeMs - ms);
    const force = this.shakeOf > 0 ? this.shakeBy * (this.shakeMs / this.shakeOf) ** 2 : 0;
    const shake = { x: Math.sin(this.now * 0.09) * force, y: Math.cos(this.now * 0.117) * force };
    camera.follow(this.focus(sim, layout), ms, shake);
    const { scale } = camera;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = HAZE[this.setting];
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(
      scale,
      0,
      0,
      scale,
      -Math.round(camera.fx * scale),
      -Math.round(camera.fy * scale),
    );
    ground.draw(ctx, camera, this.now);

    if (sim) {
      for (const burning of sim.grounds) this.burning(burning.at, burning.r);
      for (const danger of sim.dangers) this.danger(danger, sim);
    }
    this.flashes = this.flashes.filter((flash) => this.now - flash.at < 220);
    for (const flash of this.flashes) this.flash(flash);

    this.racks(scene, layout);

    const standing: Standing[] = [];
    for (const prop of layout.props) this.prop(prop, sim, standing);
    for (const { at, index } of layout.exits) {
      if (scene.ways[index] ?? scene.ways[0]) this.signpost(at, sim, standing);
    }
    for (const person of layout.people) this.person(person, standing);
    for (const one of scene.waiting) this.waits(one, standing);
    if (sim) {
      this.sacks(sim, standing);
      this.finds(sim, standing);
      this.foes(sim, standing);
      this.player(sim, standing);
      if (sim.sealed && layout.gate) this.seal(sim, layout.gate, standing);
    }
    this.light(ms, sim, layout, standing);
    standing.sort((a, b) => a.y - b.y);
    for (const thing of standing) thing.draw();

    if (sim) for (const danger of sim.dangers) this.inTheAir(danger, sim);
    this.drawPuffs();
    this.drawMotes(ms);
    this.effects.draw(ctx, camera, sheet, this.text, this.now);
    const glow = camera.toCanvas(this.wick.x, this.wick.y - 50);
    this.lantern.draw(ctx, glow.x, glow.y, camera.artWidth, camera.artHeight, this.night);
    // A warning is never lost in the dark: its edge is drawn again over it.
    if (sim && this.night > 0.2) for (const danger of sim.dangers) this.rim(danger.shape, 0.55);
    if (this.vignette) ctx.drawImage(this.vignette, 0, 0);
    this.wounds(sim);
    this.signs(scene, layout);
    if (sim) this.bars(sim);
    this.text.endFrame();
  }

  /** Where the camera looks: at whoever is out there, kept off the edges of a small place. */
  private focus(sim: Sim | null, layout: Layout): Point {
    const at = sim ? sim.player : { x: layout.width / 2, y: layout.height * 0.47 };
    const hold = (v: number, size: number, window: number): number => {
      const half = (window * ART_PIXEL) / 2 - 48;
      return size <= half * 2 ? size / 2 : Math.max(half, Math.min(size - half, v));
    };
    // Up and down it may run on a way past the edge, since that is where the
    // thumbs are and where the signs hang, but never into nothing but dark.
    const above = this.camera.focusTop * ART_PIXEL;
    const below = this.camera.artHeight * ART_PIXEL - above;
    const lowest = Math.max(above - 170, layout.height + 430 - below);
    return {
      x: hold(at.x, layout.width, this.camera.artWidth),
      y: Math.max(above - 170, Math.min(lowest, at.y)),
    };
  }

  private still(sprite: string): Pose {
    const def = this.sheet.def(sprite);
    if (!hasAnimation(def, 'loop')) return { animation: 'still', facing: null, index: 0 };
    return { animation: 'loop', facing: null, index: frameIndex(def, 'loop', this.now) };
  }

  private prop(prop: Layout['props'][number], sim: Sim | null, standing: Standing[]): void {
    const { camera } = this;
    const c = camera.toCanvas(prop.x, prop.y);
    if (c.x < -60 || c.x > camera.artWidth + 60 || c.y < -20 || c.y > camera.artHeight + 100)
      return;
    // Nobody fights behind a tree without being seen: it thins while they do.
    const behind = (one: Point): boolean =>
      Math.abs(one.x - prop.x) < 84 && one.y < prop.y && one.y > prop.y - 130;
    const thin =
      sim !== null &&
      this.sheet.drawnHeight(prop.sprite) > 50 &&
      (behind(sim.player) || sim.foes.some((foe) => foe.awake && behind(foe)));
    const draw = (): void => {
      if (thin) this.ctx.globalAlpha = 0.45;
      this.sheet.draw(this.ctx, prop.sprite, this.still(prop.sprite), c.x, c.y);
      this.ctx.globalAlpha = 1;
    };
    if (prop.flat) draw();
    else standing.push({ y: prop.y, draw });
  }

  private person(person: Layout['people'][number], standing: Standing[]): void {
    this.shadow(person.x, person.y, 16);
    const def = this.sheet.def(person.id);
    const animation = hasAnimation(def, 'idle') ? 'idle' : 'loop';
    const drawn = def.animations[animation];
    const pose: Pose = {
      animation,
      facing: drawn && !Array.isArray(drawn) ? 'down' : null,
      index: frameIndex(def, animation, this.now + person.x * 3),
    };
    standing.push({
      y: person.y,
      draw: () => {
        const c = this.camera.toCanvas(person.x, person.y);
        this.sheet.draw(this.ctx, person.id, pose, c.x, c.y);
      },
    });
  }

  /** A hero in what they have on, drawn once and kept until they change. */
  private figure(hero: Hero): SpriteSheet {
    const key = `${hero.classId}|${hero.arms.id}|${hero.suit.id}`;
    let figure = this.figures.get(key);
    if (!figure) {
      figure = new SpriteSheet(this.pool, 'open', [
        playerSprite(hero.classId, KIT[hero.classId].face, outfitOf(hero)),
      ]);
      this.figures.set(key, figure);
    }
    return figure;
  }

  private waits(one: Waiting, standing: Standing[]): void {
    const figure = this.figure(one.hero);
    const def = figure.def(PLAYER_SPRITE);
    const pose: Pose = {
      animation: 'idle',
      facing: 'down',
      index: frameIndex(def, 'idle', this.now + one.x * 3),
    };
    this.shadow(one.x, one.y, 16);
    standing.push({
      y: one.y,
      draw: () => {
        const c = this.camera.toCanvas(one.x, one.y);
        figure.draw(this.ctx, PLAYER_SPRITE, pose, c.x, c.y);
      },
    });
  }

  private player(sim: Sim, standing: Standing[]): void {
    const p = sim.player;
    const figure = this.figure(sim.hero);
    const def = figure.def(PLAYER_SPRITE);
    const down = sim.over === 'fell';
    if (!down) this.shadow(p.x, p.y, 16);
    const pose: Pose = down ? deathPose(def, 1e6) : this.me.pose(def, this.now, p.vx, p.vy);
    standing.push({
      y: p.y,
      draw: () => {
        const c = this.camera.toCanvas(p.x, p.y);
        // Blinking is what says the next blow can't land yet.
        if (p.safeMs > 0 && !down && Math.floor(this.now / 60) % 2 === 0)
          this.ctx.globalAlpha = 0.45;
        figure.draw(this.ctx, PLAYER_SPRITE, pose, c.x, c.y);
        this.ctx.globalAlpha = 1;
        if (down) return;
        if (p.shield > 0) this.halo(c, 21, COLD[3]!, 0.75);
        if (p.hasteMs > 0) this.halo(c, 17, FIRE[3]!, 0.5);
        if (p.primed) this.halo(c, 14, GOLD[3]!, 0.7);
        if (p.slowMs > 0) this.halo({ x: c.x, y: c.y + 16 }, 11, BONE[2]!, 0.8);
      },
    });
  }

  /** A thin oval round a figure: the shield up, or the blood up. */
  private halo(c: Point, r: number, colour: string, alpha: number): void {
    const { ctx } = this;
    ctx.fillStyle = colour;
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 44; i += 1) {
      if ((i + Math.floor(this.now / 70)) % 4 === 0) continue;
      const a = (i / 44) * Math.PI * 2;
      ctx.fillRect(
        Math.round(c.x + Math.cos(a) * r),
        Math.round(c.y - 22 + Math.sin(a) * r * 1.25),
        1,
        1,
      );
    }
    ctx.globalAlpha = 1;
  }

  private shadow(x: number, y: number, width: number): void {
    let shadow = this.shadows.get(width);
    if (!shadow) {
      const height = Math.max(3, Math.round(width / 3));
      const made = this.pool.make(width, height);
      made.context.fillStyle = INK;
      for (let row = 0; row < height; row += 1) {
        const v = (row + 0.5 - height / 2) / (height / 2);
        const reach = Math.round((width / 2) * Math.sqrt(1 - v * v));
        made.context.fillRect(Math.round(width / 2) - reach, row, reach * 2, 1);
      }
      shadow = made.canvas;
      this.shadows.set(width, shadow);
    }
    const c = this.camera.toCanvas(x, y);
    this.ctx.globalAlpha = 0.4;
    this.ctx.drawImage(
      shadow,
      c.x - Math.floor(shadow.width / 2),
      c.y - Math.floor(shadow.height / 2) - 1,
    );
    this.ctx.globalAlpha = 1;
  }

  private foes(sim: Sim, standing: Standing[]): void {
    const { ctx, camera, sheet } = this;
    for (const foe of sim.foes) {
      if (foe.gone) continue;
      const id = foe.row.sprite;
      const def = sheet.def(id);
      const c = camera.toCanvas(foe.x, foe.y);
      if (c.x < -80 || c.x > camera.artWidth + 80 || c.y < -20 || c.y > camera.artHeight + 110)
        continue;
      if (sim.hidden(foe)) {
        this.ripple(c, foe);
        continue;
      }
      if (foe.row.floats) {
        if (!foe.alive) continue;
        this.shadow(foe.x, foe.y, 10);
        const bob = Math.round(Math.sin(this.now / 280 + foe.home.x) * 2);
        standing.push({
          y: foe.y,
          draw: () =>
            sheet.draw(
              ctx,
              id,
              {
                animation: 'loop',
                facing: null,
                index: frameIndex(def, 'loop', this.now + foe.home.x),
              },
              c.x,
              c.y - 14 + bob,
            ),
        });
        if (foe === sim.target) this.mark(c, 9);
        continue;
      }
      if (!foe.alive) {
        const gone = 1 - Math.max(0, Math.min(1, (foe.deadForMs - playMs(def, 'death')) / 700));
        if (gone <= 0) continue;
        standing.push({
          y: foe.y - 20,
          draw: () => {
            ctx.globalAlpha = gone;
            sheet.draw(ctx, id, deathPose(def, foe.deadForMs), c.x, c.y);
            ctx.globalAlpha = 1;
          },
        });
        continue;
      }
      const wide = Math.round(foe.half * 0.7);
      this.shadow(foe.x, foe.y, wide);
      if (foe === sim.target) this.mark(c, Math.round(wide * 0.72));
      const pose = this.motionOf(foe).pose(def, this.now, foe.vx, foe.vy);
      // Winding up, it trembles, so the eye goes to it before the ground does.
      const tremble =
        foe.state === 'windup' || foe.state === 'change'
          ? Math.round(Math.sin(this.now / 18)) * 0.75
          : 0;
      const rising = foe.state === 'arrive' ? Math.max(0, Math.min(1, 1 - foe.leftMs / 650)) : 1;
      standing.push({
        y: foe.y,
        draw: () => {
          ctx.globalAlpha = rising;
          sheet.draw(ctx, id, pose, camera.snap(c.x + tremble), c.y);
          ctx.globalAlpha = 1;
          if (foe.state === 'open') this.dizzy(c, this.tall(foe), wide / 2);
          if (foe.burnMs > 0) this.alight(c, wide, this.tall(foe));
          if (foe.slowMs > 0) this.cold(c, wide);
        },
      });
    }
  }

  /** What shows of something that has gone under. */
  private ripple(c: Point, foe: Foe): void {
    const { ctx } = this;
    ctx.fillStyle = this.setting === 'marsh' ? MARSH[1]! : GRAVE[2]!;
    for (let k = 0; k < 2; k += 1) {
      const t = (this.now / 700 + k * 0.5) % 1;
      const r = 4 + t * foe.half * 0.55;
      ctx.globalAlpha = (1 - t) * 0.9;
      for (let i = 0; i < 26; i += 1) {
        const a = (i / 26) * Math.PI * 2;
        ctx.fillRect(
          Math.round(c.x + Math.cos(a) * r),
          Math.round(c.y - 2 + Math.sin(a) * r * 0.5),
          2,
          1,
        );
      }
    }
    ctx.globalAlpha = 1;
  }

  private dizzy(c: Point, tall: number, wide: number): void {
    this.ctx.fillStyle = BONE[4]!;
    for (let i = 0; i < 3; i += 1) {
      const a = this.now / 160 + (i * Math.PI * 2) / 3;
      this.ctx.fillRect(
        Math.round(c.x + Math.cos(a) * (wide + 3)),
        Math.round(c.y - tall - 1 + Math.sin(a) * 3),
        2,
        2,
      );
    }
  }

  private alight(c: Point, wide: number, tall: number): void {
    for (let i = 0; i < 5; i += 1) {
      const t = (this.now / 420 + i * 0.37) % 1;
      this.ctx.fillStyle = FIRE[4 - Math.floor(t * 3)]!;
      this.ctx.fillRect(
        Math.round(c.x + Math.sin(i * 2.4) * wide * 0.45),
        Math.round(c.y - 4 - t * tall * 0.8),
        2,
        2,
      );
    }
  }

  private cold(c: Point, wide: number): void {
    this.ctx.fillStyle = COLD[4]!;
    this.ctx.globalAlpha = 0.8;
    for (let i = 0; i < 6; i += 1)
      this.ctx.fillRect(
        Math.round(c.x + ((i - 2.5) / 3) * wide * 0.6),
        Math.round(c.y - 1 + (i % 2)),
        2,
        1,
      );
    this.ctx.globalAlpha = 1;
  }

  private burning(at: Point, r: number): void {
    const { ctx, camera } = this;
    const c = camera.toCanvas(at.x, at.y);
    const wide = r / ART_PIXEL;
    for (let i = 0; i < 46; i += 1) {
      const a = i * 2.39996;
      const off = Math.sqrt((i + 0.5) / 46) * wide;
      const t = (this.now / 380 + i * 0.29) % 1;
      const tall = Math.round(5 * (1 - t));
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = FIRE[1 + Math.floor((1 - t) * 3)]!;
      ctx.fillRect(
        Math.round(c.x + Math.cos(a) * off),
        Math.round(c.y + Math.sin(a) * off - tall),
        2,
        tall + 1,
      );
    }
    ctx.globalAlpha = 1;
  }

  /** The gold ring under whoever the next blow is for. */
  private mark(c: Point, r: number): void {
    const { ctx } = this;
    ctx.fillStyle = TONES.reward;
    const h = Math.max(3, Math.round(r / 2.7));
    for (let row = -h; row <= h; row += 1) {
      const reach = Math.round(r * Math.sqrt(1 - (row / (h + 0.4)) ** 2));
      const next =
        Math.abs(row) === h
          ? 0
          : Math.round(r * Math.sqrt(Math.max(0, 1 - ((Math.abs(row) + 1) / (h + 0.4)) ** 2)));
      const run = Math.max(1, reach - next);
      ctx.fillRect(c.x - reach, c.y - 1 + row, run, 1);
      ctx.fillRect(c.x + reach - run + 1, c.y - 1 + row, run, 1);
    }
  }

  private sacks(sim: Sim, standing: Standing[]): void {
    for (const sack of sim.sacks) {
      if (sack.taken) continue;
      this.shadow(sack.x, sack.y, 16);
      standing.push({
        y: sack.y,
        draw: () => {
          const c = this.camera.toCanvas(sack.x, sack.y);
          this.sheet.draw(
            this.ctx,
            LOOT_SACK.id,
            { animation: 'still', facing: null, index: 0 },
            c.x,
            c.y,
          );
          const bob = Math.round(Math.sin(this.now / 260) * 1.5);
          this.ctx.fillStyle = TONES.reward;
          this.ctx.fillRect(c.x - 1, c.y - 26 + bob, 2, 4);
          this.ctx.fillRect(c.x - 2, c.y - 25 + bob, 4, 2);
        },
      });
    }
  }

  /** A picture of a thing, on a canvas of its own: a find's, or a mark's. */
  private picture(def: SpriteDef, sprite: string): HTMLCanvasElement | null {
    const kept = this.pictures.get(sprite);
    if (kept) return kept;
    const frame = compileSprite(def, 'open').find((one) => one.key === stillKey(sprite));
    if (!frame) return null;
    const canvas = this.pool.fromPixels(frame.width, frame.height, frame.pixels);
    this.pictures.set(sprite, canvas);
    return canvas;
  }

  private finds(sim: Sim, standing: Standing[]): void {
    const near = sim.underfoot;
    for (const spot of sim.finds) {
      const { def, sprite } = findPicture(spot.find);
      const art = this.picture(def, sprite);
      if (!art) continue;
      this.shadow(spot.x, spot.y, 20);
      standing.push({
        y: spot.y,
        draw: () => {
          const { ctx } = this;
          const c = this.camera.toCanvas(spot.x, spot.y);
          const bob = Math.round(Math.sin(this.now / 300 + spot.x) * 1.5);
          const lit = spot === near;
          ctx.fillStyle = lit ? GOLD[4]! : GOLD[2]!;
          // Light coming up off it, so it is never lost in long grass.
          for (let i = 0; i < 7; i += 1) {
            const t = (this.now / 900 + i * 0.143) % 1;
            ctx.globalAlpha = (1 - t) * (lit ? 0.95 : 0.6);
            ctx.fillRect(
              Math.round(c.x + Math.sin(i * 2.1 + 1) * 13),
              Math.round(c.y - t * 34),
              1,
              3,
            );
          }
          ctx.globalAlpha = 1;
          if (lit) this.mark(c, 19);
          ctx.drawImage(
            art,
            Math.round(c.x - art.width / 2),
            Math.round(c.y - art.height - 1 + bob - (lit ? 3 : 0)),
          );
        },
      });
    }
  }

  /** Every weapon there is to carry, over the bar: the thing itself once somebody has, and its peg until then. */
  private racks(scene: Scene, layout: Layout): void {
    const { ctx, camera } = this;
    const across = 23;
    scene.racks.forEach((row, r) => {
      const y = 58 - (scene.racks.length - r) * 27;
      const from = layout.width / 2 / ART_PIXEL - ((row.length - 1) * across) / 2;
      row.forEach(({ thing, hung }, i) => {
        const c = camera.toCanvas((from + i * across) * ART_PIXEL, y * ART_PIXEL);
        if (!hung) {
          ctx.fillStyle = INK;
          ctx.fillRect(Math.round(c.x) - 2, Math.round(c.y) - 13, 4, 4);
          ctx.fillStyle = WOOD[4]!;
          ctx.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 12, 2, 2);
          return;
        }
        const { def, sprite } = findPicture(thing);
        const art = this.picture(def, sprite);
        if (art)
          ctx.drawImage(art, Math.round(c.x - art.width / 2), Math.round(c.y - art.height + 2));
      });
    });
  }

  /** A post by a way out. What it says is written over everything else (`signs`). */
  private signpost(at: Point, sim: Sim | null, standing: Standing[]): void {
    const c = this.camera.toCanvas(at.x, at.y);
    if (sim && (sim.cleared || !sim.boss)) this.arrow(at, sim);
    standing.push({
      y: at.y - 8,
      draw: () =>
        this.sheet.draw(this.ctx, SIGNPOST.id, this.still(SIGNPOST.id), c.x + 30, c.y - 4),
    });
  }

  /** The way out, on the ground: faint while there is a fight on, and plain once there isn't. */
  private arrow(at: Point, sim: Sim): void {
    const { ctx } = this;
    const layout = this.layout!;
    const c = this.camera.toCanvas(at.x, at.y);
    // Whichever edge it is on is the way it points.
    const dx = at.x < 96 ? -1 : at.x > layout.width - 96 ? 1 : 0;
    const dy = dx !== 0 ? 0 : at.y < layout.height / 2 ? -1 : 1;
    const slip =
      sim.slipping && sim.exits[sim.slipping.index]?.at === at ? sim.slipping.ms / 650 : 0;
    ctx.fillStyle = sim.quiet ? GOLD[3]! : BONE[3]!;
    for (let k = 0; k < 3; k += 1) {
      const t = (this.now / 900 + k / 3) % 1;
      ctx.globalAlpha = (sim.quiet ? 0.9 : 0.28 + slip * 0.6) * Math.sin(t * Math.PI);
      const along = (t - 0.5) * 26;
      for (let i = 0; i < 6; i += 1) {
        const x = c.x + dx * (along + 5 - i) + (dx ? 0 : i);
        const y = c.y + dy * (along + 5 - i) + (dx ? i : 0);
        ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
        ctx.fillRect(Math.round(dx ? x : c.x - i), Math.round(dx ? c.y - i : y), 2, 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Cold fire across his door, and over it how many still stand between you and him. */
  private seal(
    sim: Sim,
    gate: { left: number; right: number; top: number; bottom: number },
    standing: Standing[],
  ): void {
    const { ctx, camera } = this;
    const a = camera.toCanvas(gate.left, gate.bottom);
    const width = (gate.right - gate.left) / ART_PIXEL;
    if (a.x > camera.artWidth || a.x + width < 0 || a.y < -40 || a.y > camera.artHeight + 40)
      return;
    const colours = sim.met ? RED : COLD;
    standing.push({
      y: gate.bottom,
      draw: () => {
        for (let x = 0; x < width; x += 2) {
          const t = this.now / 260;
          const tall =
            14 +
            Math.sin(x * 0.31 + t) * 5 +
            Math.sin(x * 0.83 - t * 1.7) * 4 +
            Math.sin(x * 2.1 + t * 3.1) * 3;
          ctx.globalAlpha = 0.85;
          for (const [step, share] of [
            [2, 1],
            [3, 0.6],
            [4, 0.25],
          ] as const) {
            ctx.fillStyle = colours[step]!;
            ctx.fillRect(a.x + x, Math.round(a.y - tall * share), 2, Math.round(tall * share));
          }
        }
        ctx.globalAlpha = 1;
      },
    });
  }

  /** Wick, at the shoulder of whoever has gone, or by the fire waiting for one. */
  private light(ms: number, sim: Sim | null, layout: Layout, standing: Standing[]): void {
    const home = sim
      ? { x: sim.player.x - 38, y: sim.player.y - 10 }
      : { x: layout.start.x + Math.sin(this.now / 1900) * 60, y: layout.start.y - 60 };
    const share = 1 - Math.exp(-ms / 220);
    this.wick.x += (home.x - this.wick.x) * share;
    this.wick.y += (home.y - this.wick.y) * share;
    const id = sim && (sim.dangers.length > 0 || sim.over) ? WICK_CALLING.id : WICK.id;
    const def = this.sheet.def(id);
    standing.push({
      y: this.wick.y,
      draw: () => {
        const c = this.camera.toCanvas(this.wick.x, this.wick.y - 58);
        this.sheet.draw(
          this.ctx,
          id,
          { animation: 'loop', facing: null, index: frameIndex(def, 'loop', this.now) },
          c.x,
          c.y + 8,
        );
      },
    });
  }

  // --- What is about to land ------------------------------------------------------

  private danger(danger: Danger, sim: Sim): void {
    const { ctx, camera } = this;
    const { shape } = danger;
    const progress = Math.min(1, (sim.now - danger.bornAt) / (danger.landsAt - danger.bornAt));
    const c = camera.toCanvas(shape.x, shape.y);
    const late = progress > 0.8 ? 0.14 : 0;
    if (shape.kind === 'ring') {
      this.rings.draw(ctx, c.x, c.y, Math.round(shape.r / ART_PIXEL), progress);
      if (late) this.fill(shape, late, 1);
      return;
    }
    this.fill(shape, 0.16, 1);
    this.fill(shape, 0.24 + late, progress);
    this.rim(shape, 0.85);
  }

  /** Whatever was thrown, on its way down to where the ground is red. */
  private inTheAir(danger: Danger, sim: Sim): void {
    const { thrown, shape } = danger;
    if (!thrown || thrown.look === 'grave') return;
    const { ctx, camera } = this;
    const progress = Math.min(1, (sim.now - danger.bornAt) / (danger.landsAt - danger.bornAt));
    const to = camera.toCanvas(shape.x, shape.y);
    const from = camera.toCanvas(thrown.from.x, thrown.from.y);
    // A keg is thrown early and sits there; the rest come down as they land.
    const t = thrown.look === 'keg' ? Math.min(1, progress * 3) : progress;
    const x = Math.round(from.x + (to.x - from.x) * t);
    const y = Math.round(from.y - 20 * (1 - t) + (to.y - from.y) * t - Math.sin(t * Math.PI) * 38);
    if (thrown.look === 'keg') {
      ctx.fillStyle = INK;
      ctx.fillRect(x - 6, y - 14, 12, 15);
      ctx.fillStyle = WOOD[2]!;
      ctx.fillRect(x - 5, y - 13, 10, 13);
      ctx.fillStyle = WOOD[3]!;
      ctx.fillRect(x - 4, y - 13, 3, 13);
      ctx.fillStyle = GRAVE[2]!;
      ctx.fillRect(x - 5, y - 11, 10, 2);
      ctx.fillRect(x - 5, y - 4, 10, 2);
      ctx.fillStyle = Math.floor(this.now / (progress > 0.7 ? 50 : 110)) % 2 ? FIRE[4]! : FIRE[2]!;
      ctx.fillRect(x - 1, y - 17, 3, 3);
      return;
    }
    const colours = thrown.look === 'coals' ? FIRE : thrown.look === 'spit' ? MARSH : BONE;
    const wide = thrown.look === 'net' ? 9 : 4;
    ctx.fillStyle = INK;
    ctx.fillRect(x - Math.ceil(wide / 2) - 1, y - 3, wide + 2, 6);
    ctx.fillStyle = colours[3]!;
    ctx.fillRect(x - Math.ceil(wide / 2), y - 2, wide, 4);
    ctx.fillStyle = colours[4]!;
    ctx.fillRect(x - 1, y - 2, 2, 2);
  }

  /** Lays a shape down flat, a row of pixels at a time; `progress` is how much of it has filled. */
  private fill(shape: Shape, alpha: number, progress: number, colour = RED[2]!): void {
    const { ctx, camera } = this;
    const c = camera.toCanvas(shape.x, shape.y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    if (shape.kind === 'lane' || shape.kind === 'cone') {
      const corners =
        shape.kind === 'lane'
          ? laneCorners(shape.angle, (shape.length / ART_PIXEL) * progress, shape.width / ART_PIXEL)
          : coneCorners(shape.angle, shape.spread, (shape.r / ART_PIXEL) * progress);
      for (const [y, x0, x1] of rowsOf(corners)) ctx.fillRect(c.x + x0, c.y + y, x1 - x0, 1);
    } else {
      const r = Math.round(shape.r / ART_PIXEL);
      const inner =
        shape.kind === 'hollow'
          ? Math.round((shape.inner + (shape.r - shape.inner) * (1 - progress)) / ART_PIXEL)
          : 0;
      const top = Math.max(-r, -Math.ceil(c.y) - 1);
      const bottom = Math.min(r, camera.artHeight - Math.floor(c.y) + 1);
      for (let row = top; row <= bottom; row += 1) {
        const out = Math.floor(Math.sqrt(Math.max(0, r * r - row * row)));
        const hole = Math.abs(row) < inner ? Math.floor(Math.sqrt(inner * inner - row * row)) : 0;
        if (hole === 0) ctx.fillRect(c.x - out, c.y + row, out * 2, 1);
        else {
          ctx.fillRect(c.x - out, c.y + row, out - hole, 1);
          ctx.fillRect(c.x + hole, c.y + row, out - hole, 1);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  private rim(shape: Shape, alpha: number): void {
    const { ctx, camera } = this;
    const c = camera.toCanvas(shape.x, shape.y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = RED[3]!;
    if (shape.kind === 'lane' || shape.kind === 'cone') {
      const corners =
        shape.kind === 'lane'
          ? laneCorners(shape.angle, shape.length / ART_PIXEL, shape.width / ART_PIXEL)
          : coneCorners(shape.angle, shape.spread, shape.r / ART_PIXEL);
      corners.forEach((from, i) => {
        const to = corners[(i + 1) % corners.length]!;
        // The end a lane starts from is under whoever it starts from.
        if (shape.kind === 'lane' && i === 3) return;
        const steps = Math.max(
          1,
          Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y))),
        );
        for (let k = 0; k < steps; k += 1)
          ctx.fillRect(
            Math.round(c.x + from.x + ((to.x - from.x) * k) / steps),
            Math.round(c.y + from.y + ((to.y - from.y) * k) / steps),
            2,
            2,
          );
      });
    } else {
      const r = (shape.kind === 'hollow' ? shape.inner : shape.r) / ART_PIXEL;
      const steps = Math.ceil(r * Math.PI * 2);
      for (let i = 0; i < steps; i += 1) {
        const a = (i / steps) * Math.PI * 2;
        ctx.fillRect(Math.round(c.x + Math.cos(a) * r), Math.round(c.y + Math.sin(a) * r), 1, 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  private flash(flash: Flash): void {
    const t = (this.now - flash.at) / 220;
    this.fill(flash.shape, (1 - t) * (flash.struck ? 0.7 : 0.45), 1, t < 0.3 ? BONE[4]! : RED[3]!);
  }

  private drawPuffs(): void {
    const { ctx, camera } = this;
    this.puffs = this.puffs.filter((puff) => this.now - puff.born < 320);
    for (const puff of this.puffs) {
      const t = (this.now - puff.born) / 320;
      const c = camera.toCanvas(puff.at.x, puff.at.y);
      const r = (puff.r / ART_PIXEL) * (0.35 + 0.65 * Math.sqrt(t));
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.fillStyle = puff.cold ? COLD[3]! : FIRE[3]!;
      const steps = Math.ceil(r * 4);
      for (let i = 0; i < steps; i += 1) {
        const a = (i / steps) * Math.PI * 2;
        ctx.fillRect(Math.round(c.x + Math.cos(a) * r), Math.round(c.y + Math.sin(a) * r), 2, 2);
      }
      ctx.globalAlpha = 1;
    }
  }

  private drawMotes(ms: number): void {
    const { ctx, camera } = this;
    this.motes = this.motes.filter((mote) => this.now - mote.born < mote.life);
    for (const mote of this.motes) {
      mote.x += (mote.vx * ms) / 1000;
      mote.y += (mote.vy * ms) / 1000;
      mote.vx *= 0.97;
      ctx.globalAlpha = 1 - (this.now - mote.born) / mote.life;
      ctx.fillStyle = mote.colour;
      ctx.fillRect(Math.round(mote.x - camera.left), Math.round(mote.y - camera.top), 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // --- Words and bars ---------------------------------------------------------------

  private signs(scene: Scene, layout: Layout): void {
    const { sim } = scene;
    const { camera, ctx } = this;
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
    const taken: { x: number; y: number; wide: number }[] = [];
    for (const { at, index } of posts) {
      const way = scene.ways[index] ?? scene.ways[0];
      if (!way || !sim || (sim.boss && !sim.cleared)) continue;
      const c = camera.toCanvas(at.x, at.y);
      if (c.y < -40 || c.y > camera.artHeight + 30) continue;
      // Never off the side: a way on that can't be read isn't a choice.
      const name = REGIONS[way.region].name;
      const wide = Math.max(textWidth(name), 40) / 2 + 3;
      const x = Math.max(wide, Math.min(camera.artWidth - 1 - wide, c.x));
      let y = Math.max(74, c.y + 14);
      // Two that would lie across each other go one under the other.
      if (
        taken.some(
          (other) => Math.abs(other.x - x) < other.wide + wide && Math.abs(other.y - y) < 28,
        )
      )
        y += 30;
      taken.push({ x, y, wide });
      ctx.globalAlpha = sim.quiet ? 1 : 0.55;
      this.words(name, way.hard ? TONES.crit : TONES.plain, x, y + 11);
      const marks = [...(way.find ? [MARKS[way.find]] : []), ...(way.hard ? [MARKS.skull] : [])];
      marks.forEach((mark, i) => {
        const art = this.picture(mark, mark.id);
        if (art)
          ctx.drawImage(art, Math.round(x + (i - marks.length / 2) * (art.width + 3) + 1), y + 13);
      });
      ctx.globalAlpha = 1;
    }
    if (sim && layout.gate && !sim.met && sim.sealed) {
      const c = camera.toCanvas((layout.gate.left + layout.gate.right) / 2, layout.gate.bottom);
      this.words(`${sim.keepersLeft}`, COLD[4]!, c.x, c.y - 24, 2);
    }
    if (scene.waiting.length > 0 && !sim) {
      for (const one of scene.waiting) {
        const c = camera.toCanvas(one.x, one.y);
        this.words(KIT[one.hero.classId].name, TONES.reward, c.x, c.y - 50);
        const [first, ...rest] = KIT[one.hero.classId].how.split(' ');
        this.words(first!, TONES.soft, c.x, c.y + 14);
        this.words(rest.join(' '), TONES.soft, c.x, c.y + 24);
        // Six nights, and how many of them are theirs.
        for (let night = 0; night < 6; night += 1) {
          const x = Math.round(c.x) - 20 + night * 7;
          ctx.fillStyle = INK;
          ctx.fillRect(x - 1, c.y + 29, 6, 6);
          ctx.fillStyle = night < one.won ? GOLD[3]! : WOOD[2]!;
          ctx.fillRect(x, c.y + 30, 4, 4);
        }
      }
    }
    if (scene.asking && !sim?.over) {
      const c = camera.toCanvas(scene.asking.x, scene.asking.y);
      const bob = Math.round(Math.sin(this.now / 240) * 1.5);
      ctx.fillStyle = INK;
      ctx.fillRect(c.x - 7, c.y - 62 + bob, 14, 9);
      ctx.fillStyle = BONE[4]!;
      ctx.fillRect(c.x - 6, c.y - 61 + bob, 12, 7);
      ctx.fillRect(c.x - 1, c.y - 54 + bob, 2, 2);
      ctx.fillStyle = INK;
      for (const x of [-4, -1, 2]) ctx.fillRect(c.x + x, c.y - 58 + bob, 2, 2);
    }
  }

  private bars(sim: Sim): void {
    const { camera } = this;
    for (const foe of sim.foes) {
      if (!foe.awake || foe.row.big || foe.hp >= foe.maxHp || sim.hidden(foe)) continue;
      const c = camera.toCanvas(foe.x, foe.y);
      this.bar(c.x, c.y - this.tall(foe) - 3, 20, foe.hp / foe.maxHp, RED[3]!);
    }
    const p = sim.player;
    if (sim.over || sim.peaceful) return;
    const c = camera.toCanvas(p.x, p.y);
    this.bar(c.x, c.y - 47, 28, sim.hero.hp / p.stats.maxHp, TONES.heal);
    if (p.casting) this.bar(c.x, c.y - 53, 28, p.casting.ms / p.casting.of, COLD[4]!);
  }

  private bar(x: number, y: number, width: number, share: number, colour: string): void {
    const { ctx } = this;
    const left = x - Math.floor(width / 2);
    ctx.fillStyle = INK;
    ctx.fillRect(left - 1, y - 1, width + 2, 4);
    ctx.fillStyle = colour;
    ctx.fillRect(left, y, Math.max(share > 0 ? 1 : 0, Math.round(width * share)), 2);
  }

  /** Words in the game's own letters, centred on a spot and standing on it. */
  private words(text: string, colour: string, x: number, bottom: number, times = 1): void {
    const baked = this.text.get(text, colour);
    const w = baked.width * times;
    const h = baked.height * times;
    this.ctx.drawImage(baked, this.camera.snap(x - w / 2), this.camera.snap(bottom - h), w, h);
  }

  /** Red at the edges for a moment when something heavy lands, and slowly when you are nearly out. */
  private wounds(sim: Sim | null): void {
    const { ctx, camera } = this;
    const since = this.now - this.hurtAt;
    let alpha = since < 420 ? 0.5 * (1 - since / 420) : 0;
    if (sim && !sim.over && sim.hero.hp < sim.player.stats.maxHp * 0.3)
      alpha = Math.max(alpha, 0.22 + 0.12 * Math.sin(this.now / 210));
    if (alpha <= 0) return;
    ctx.fillStyle = RED[2]!;
    const { artWidth: w, artHeight: h } = camera;
    for (let i = 0; i < 6; i += 1) {
      ctx.globalAlpha = alpha * (1 - i / 6);
      const t = i * 4;
      ctx.fillRect(t, t, w - t * 2, 4);
      ctx.fillRect(t, h - t - 4, w - t * 2, 4);
      ctx.fillRect(t, t + 4, 4, h - t * 2 - 8);
      ctx.fillRect(w - t - 4, t + 4, 4, h - t * 2 - 8);
    }
    ctx.globalAlpha = 1;
  }

  private edge(width: number, height: number): HTMLCanvasElement {
    const { canvas, context } = this.pool.make(width, height);
    const radius = Math.hypot(width, height) / 2;
    const gradient = context.createRadialGradient(
      width / 2,
      height / 2,
      radius * 0.5,
      width / 2,
      height / 2,
      radius,
    );
    gradient.addColorStop(0, 'rgba(8,10,12,0)');
    gradient.addColorStop(1, 'rgba(8,10,12,0.5)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
    return canvas;
  }
}

function laneCorners(angle: number, length: number, width: number): Point[] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const half = width / 2;
  return (
    [
      [0, -half],
      [length, -half],
      [length, half],
      [0, half],
    ] as const
  ).map(([a, b]) => ({ x: cos * a - sin * b, y: sin * a + cos * b }));
}

function coneCorners(angle: number, spread: number, r: number): Point[] {
  const steps = 14;
  const rim = Array.from({ length: steps + 1 }, (_, i) => {
    const a = angle - spread / 2 + (i / steps) * spread;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  });
  return [{ x: 0, y: 0 }, ...rim];
}

/** The rows of a shape with no dents in it: `[y, from, to]`. */
export function rowsOf(corners: readonly Point[]): [number, number, number][] {
  const top = Math.floor(Math.min(...corners.map((c) => c.y)));
  const bottom = Math.ceil(Math.max(...corners.map((c) => c.y)));
  const rows: [number, number, number][] = [];
  for (let y = top; y <= bottom; y += 1) {
    let from = Infinity;
    let to = -Infinity;
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % corners.length]!;
      if (!((a.y <= y && b.y > y) || (b.y <= y && a.y > y))) return;
      const x = a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x);
      from = Math.min(from, x);
      to = Math.max(to, x);
    });
    if (to > from) rows.push([y, Math.round(from), Math.round(to)]);
  }
  return rows;
}
