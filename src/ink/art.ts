/** The prints: fetched when they are wanted, unpacked while they are on the screen, and let go after. */
import type { PlaceId } from '../run/layouts';
import prints from './prints.json';

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
  ax: number;
  ay: number;
}
export type Pic = ImageBitmap | HTMLImageElement | HTMLCanvasElement;
export interface Sheet {
  pic: Pic;
  scale: number;
  frames: Map<number, Frame>;
}
/** One place: the ground twice over, by its own light and by a lamp's, and the things that stand on it likewise. */
export interface PlaceArt {
  w: number;
  h: number;
  top: number;
  px: number;
  /** x, y, w, h on the plate; x, y in the cut-outs; how near it stands; which thing it is. */
  up: [number, number, number, number, number, number, number, number][];
  flames: [number, number, number, number][];
}
interface Data {
  /** Every file there is, and a hash of what is in it. */
  files: Record<string, string>;
  sheets: Record<string, { px: number; rows: number[] }>;
  places: Record<PlaceId, PlaceArt>;
  icons: { w: number; h: number; at: Record<string, [number, number, number, number]> };
}
export const ART = prints as unknown as Data;
/** Named by what is in it, so a phone keeps every print for good and never pairs an old one with new numbers. */
export const printUrl = (name: string): string => `/prints/${name}.webp?v=${ART.files[name] ?? ''}`;

const files = new Map<string, Promise<HTMLImageElement>>();
const asked = new Map<string, number>();
let travels = 0;
const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

async function fetched(name: string): Promise<HTMLImageElement> {
  for (let go = 0; ; go += 1) {
    const image = new Image();
    image.decoding = 'async';
    image.src = `${printUrl(name)}${go ? `&go=${go}` : ''}`;
    try {
      await new Promise<void>((yes, no) => {
        image.onload = () => yes();
        image.onerror = () => no(new Error(name));
      });
      return image;
    } catch (error) {
      if (go >= 3) throw error;
      await wait(400 * 2 ** go);
    }
  }
}
/** The file itself, packed as it came. Asking again costs nothing. */
export function file(name: string): Promise<HTMLImageElement> {
  asked.set(name, travels);
  let job = files.get(name);
  if (!job) {
    job = fetched(name);
    files.set(name, job);
    // One that never came can be asked for again.
    job.catch(() => files.delete(name));
  }
  return job;
}

const open = new Map<string, Pic>();
const opening = new Map<string, Promise<Pic>>();
/** Unpacked and ready to be drawn from. */
export const picture = (name: string): Pic | undefined => open.get(name);
export function unpack(name: string): Promise<Pic> {
  const got = open.get(name);
  if (got) return Promise.resolve(got);
  let job = opening.get(name);
  if (!job) {
    job = (async () => {
      const image = await file(name);
      let pic: Pic = image;
      try {
        pic = await createImageBitmap(image);
      } catch {
        await image.decode().catch(() => undefined);
      }
      open.set(name, pic);
      return pic;
    })();
    opening.set(name, job);
    void job.catch(() => undefined).then(() => opening.delete(name));
  }
  return job;
}
/** Lets go of everything unpacked but these. */
export function keepOnly(names: ReadonlySet<string>): void {
  travels += 1;
  // Packed files too, once two places have gone by without them. The browser still has them if they are wanted.
  for (const [name, when] of asked)
    if (when < travels - 2 && !names.has(name)) {
      files.delete(name);
      asked.delete(name);
    }
  for (const [name, pic] of open) {
    if (names.has(name)) continue;
    if ('close' in pic) pic.close();
    open.delete(name);
    sheets.delete(name);
  }
}

const key = (tag: number, dir: number, frame: number): number => tag * 1000 + dir * 100 + frame;
const sheets = new Map<string, Sheet>();
export function sheet(name: string): Sheet | undefined {
  const made = sheets.get(name);
  if (made) return made;
  const pic = open.get(name);
  const of = ART.sheets[name];
  if (!pic || !of) return undefined;
  const frames = new Map<number, Frame>();
  const r = of.rows;
  for (let i = 0; i < r.length; i += 9)
    frames.set(key(r[i]!, r[i + 1]!, r[i + 2]!), {
      x: r[i + 3]!,
      y: r[i + 4]!,
      w: r[i + 5]!,
      h: r[i + 6]!,
      ax: r[i + 7]! / 10,
      ay: r[i + 8]! / 10,
    });
  const s = { pic, scale: 1 / of.px, frames };
  sheets.set(name, s);
  return s;
}
export function frameOf(on: Sheet, tag: number, dir: number, frame: number): Frame | undefined {
  return (
    on.frames.get(key(tag, dir, frame)) ??
    on.frames.get(key(tag, 0, frame)) ??
    on.frames.get(key(tag, 0, 0))
  );
}

/** Which of the five drawn ways, and whether mirrored, for a heading on the ground. */
export class Heading {
  dir = 0;
  flip = false;
  private angle = 0;
  constructor(angle = 0) {
    this.set(angle, true);
  }
  face(x: number, z: number): void {
    if (x || z) this.set(Math.atan2(x, z), false);
  }
  private set(to: number, sure: boolean): void {
    let off = to - this.angle;
    while (off > Math.PI) off -= Math.PI * 2;
    while (off < -Math.PI) off += Math.PI * 2;
    // Past the middle by a little before it turns, or a thumb on the line flickers.
    if (!sure && Math.abs(off) < 0.52) return;
    const eighth = Math.round(to / (Math.PI / 4));
    this.angle = eighth * (Math.PI / 4);
    const turn = ((((eighth + 4) % 8) + 8) % 8) - 4;
    this.dir = Math.abs(turn);
    this.flip = turn < 0;
  }
}
