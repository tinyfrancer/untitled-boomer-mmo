import { ART, printUrl } from '../ink/art';

/**
 * Keeping the whole game on the phone, so it plays with no signal. The page and
 * its code are `public/sw.js`'s business. This is the prints, which are most of
 * it: from the Home Screen they are all brought over a couple at a time while
 * somebody plays, and in a browser's tab only when they are asked for.
 */
export const PRINTS = 'nightfall-prints-v1';
const GAME = 'nightfall-game-v1';
/** That it was asked for, so it carries on next time. */
const ASKED = 'boomer-run:kept-here';
/** What the prints come to, which is what anybody deciding wants to know. A test holds it to the truth. */
export const SIZE_MB = 60;
/** At once: enough to get there, few enough that a place being walked into isn't kept waiting. */
const HANDS = 2;

export type Keeping =
  /** `off`: this browser can't. `some`: nobody has asked. `stopped`: no signal. `full`: no room. */
  'off' | 'some' | 'going' | 'stopped' | 'full' | 'all';

export class Phone {
  state: Keeping = 'off';
  have = 0;
  readonly all: number;
  /** Told whenever any of it changes. */
  changed: () => void = () => undefined;
  private readonly urls: readonly string[];

  constructor(urls: readonly string[] = Object.keys(ART.files).map(printUrl)) {
    this.urls = urls;
    this.all = urls.length;
  }

  /** On the Home Screen, with a window of its own. */
  static get home(): boolean {
    return (
      (navigator as { standalone?: boolean }).standalone === true ||
      matchMedia('(display-mode: standalone)').matches
    );
  }

  /** Counts what is here, and carries on if it was ever meant to all be. */
  async start(home: boolean): Promise<void> {
    if (typeof caches === 'undefined') return;
    try {
      const missing = await this.missing();
      this.set(missing.length === 0 ? 'all' : 'some');
      if (missing.length > 0 && (home || localStorage.getItem(ASKED))) await this.keep();
    } catch {
      this.set('off');
    }
  }

  /** Brings over whatever isn't here yet. */
  async keep(): Promise<void> {
    if (this.state === 'going' || this.state === 'off') return;
    this.set('going');
    try {
      localStorage.setItem(ASKED, '1');
    } catch {
      // It is asked for again next time, then.
    }
    void navigator.storage?.persist?.().catch(() => false);
    try {
      const cache = await caches.open(PRINTS);
      const missing = await this.missing();
      const hand = async (): Promise<void> => {
        for (let url = missing.shift(); url; url = missing.shift()) {
          try {
            const came = await fetch(url);
            if (!came.ok) throw new Error(url);
            await cache.put(url, came);
          } catch (error) {
            // Neither hand goes on without the other.
            missing.length = 0;
            throw error;
          }
          this.have += 1;
          this.changed();
        }
      };
      await Promise.all(Array.from({ length: HANDS }, hand));
      this.set('all');
    } catch (error) {
      const full = error instanceof DOMException && error.name === 'QuotaExceededError';
      this.set(full ? 'full' : 'stopped');
    }
  }

  /** There is a signal again. */
  again(): void {
    if (this.state === 'stopped') void this.keep();
  }

  /** The prints that aren't here, having let go of any that have been drawn again since. */
  private async missing(): Promise<string[]> {
    const cache = await caches.open(PRINTS);
    const wanted = new Set(this.urls);
    const here = new Set<string>();
    for (const { url } of await cache.keys()) {
      const { pathname, search } = new URL(url);
      if (wanted.has(pathname + search)) here.add(pathname + search);
      else await cache.delete(url);
    }
    this.have = here.size;
    return this.urls.filter((url) => !here.has(url));
  }

  private set(state: Keeping): void {
    this.state = state;
    this.changed();
  }
}

/** Whether the page itself would open with no signal. */
export const opens = async (): Promise<boolean> =>
  typeof caches !== 'undefined' && (await caches.match('/', { cacheName: GAME })) !== undefined;
