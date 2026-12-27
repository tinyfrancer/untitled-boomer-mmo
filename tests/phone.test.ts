import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Phone, PRINTS, SIZE_MB } from '../src/page/phone';

const AT = 'https://night.fall';
const SW = new TextDecoder().decode(readFileSync('public/sw.js'));

/** A browser's caches, as far as the game uses them. */
class Kept {
  readonly in = new Map<string, Response>();
  private url(of: string | { url: string }): string {
    return new URL(typeof of === 'string' ? of : of.url, AT).href;
  }
  match = async (of: string | { url: string }): Promise<Response | undefined> =>
    this.in.get(this.url(of))?.clone();
  put = async (of: string, what: Response): Promise<void> =>
    void this.in.set(this.url(of), what.clone());
  delete = async (of: string): Promise<boolean> => this.in.delete(this.url(of));
  keys = async (): Promise<{ url: string }[]> => [...this.in.keys()].map((url) => ({ url }));
}
class Shelves {
  readonly all = new Map<string, Kept>();
  open = async (name: string): Promise<Kept> => {
    if (!this.all.has(name)) this.all.set(name, new Kept());
    return this.all.get(name)!;
  };
  keys = async (): Promise<string[]> => [...this.all.keys()];
  delete = async (name: string): Promise<boolean> => this.all.delete(name);
  match = async (of: string | { url: string }, on: { cacheName: string }) =>
    this.all.get(on.cacheName)?.match(of);
}

type Site = Record<string, string>;
const served = (site: () => Site | null) =>
  vi.fn(async (of: string | { url: string }): Promise<Response> => {
    const { pathname } = new URL(typeof of === 'string' ? of : of.url, AT);
    const now = site();
    if (!now) throw new TypeError('no signal');
    const found = now[pathname];
    return new Response(found ?? '', { status: found === undefined ? 404 : 200 });
  });

const version = (n: number): Site => ({
  '/': `<main id="stage"></main><script src="/assets/index-${n}.js"></script><link href="/assets/index-${n}.css">`,
  [`/assets/index-${n}.js`]: `code ${n}`,
  [`/assets/index-${n}.css`]: `@font-face{src:url(/assets/face.woff2)}`,
  '/assets/face.woff2': 'letters',
  '/prints/inn.webp': 'the inn',
});

/** Runs `public/sw.js` as a browser would, over a site that can change or go away. */
function worker(site: () => Site | null) {
  const caches = new Shelves();
  const hears = new Map<string, (event: unknown) => void>();
  const self = {
    addEventListener: (name: string, does: (event: unknown) => void) => hears.set(name, does),
    skipWaiting: () => undefined,
    clients: { claim: () => undefined },
    location: { origin: AT },
  };
  const fetch = served(site);
  new Function('self', 'caches', 'fetch', SW)(self, caches, fetch);
  const send = (name: string, more = {}) => {
    const after: Promise<unknown>[] = [];
    let answer: Promise<Response> | undefined;
    hears.get(name)!({
      ...more,
      waitUntil: (what: Promise<unknown>) => after.push(what),
      respondWith: (what: Promise<Response>) => (answer = what),
    });
    return { answer, after };
  };
  const request = (path: string, mode: string, destination = '') => ({
    request: { url: AT + path, method: 'GET', mode, destination },
  });
  /** An answer as soon as there is one, and one with everything after it done too. */
  const answer = (path: string, mode: string) => send('fetch', request(path, mode)).answer!;
  const ask = async (path: string, mode = 'no-cors', destination = '') => {
    const sent = send('fetch', request(path, mode, destination));
    const got = await sent.answer!;
    await Promise.all(sent.after);
    return got;
  };
  const tell = (name: string) => Promise.all(send(name).after);
  return { caches, fetch, tell, answer, ask, page: () => ask('/', 'navigate') };
}

describe('opening it with no signal', () => {
  it('opens as it was last seen, with everything that page asks for', async () => {
    let site: Site | null = version(1);
    const sw = worker(() => site);
    await sw.tell('install');
    site = null;
    expect(await (await sw.page()).text()).toContain('index-1.js');
    for (const [path, is] of Object.entries(version(1)))
      if (path.startsWith('/assets/')) expect(await (await sw.ask(path)).text()).toBe(is);
  });

  it('takes a new version as soon as there is one', async () => {
    let site = version(1);
    const sw = worker(() => site);
    await sw.tell('install');
    site = version(2);
    expect(await (await sw.page()).text()).toContain('index-2.js');
  });

  it('never hands out a new version it has only half of', async () => {
    let site: Site | null = version(1);
    const sw = worker(() => site);
    await sw.tell('install');
    site = version(2);
    delete site['/assets/index-2.js'];
    expect(await (await sw.page()).text()).toContain('index-1.js');
    site = null;
    expect(await (await sw.page()).text()).toContain('index-1.js');
    expect(await (await sw.ask('/assets/index-1.js')).text()).toBe('code 1');
  });

  it('does not take a sign-in page for the game', async () => {
    let site: Site = version(1);
    const sw = worker(() => site);
    await sw.tell('install');
    site = { '/': '<h1>Welcome to the hotel</h1>' };
    expect(await (await sw.page()).text()).toContain('index-1.js');
  });

  it('opens the kept one when the signal only hangs', async () => {
    const sw = worker(() => version(1));
    await sw.tell('install');
    sw.fetch.mockImplementation(() => new Promise(() => undefined));
    vi.useFakeTimers();
    try {
      let got: Response | undefined;
      void sw.answer('/', 'navigate').then((page) => (got = page));
      await vi.advanceTimersByTimeAsync(2000);
      expect(got).toBeUndefined();
      await vi.advanceTimersByTimeAsync(2000);
      expect(await got!.text()).toContain('index-1.js');
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps the last version by it, for a page still open on it, and no more than that', async () => {
    let site = version(1);
    const sw = worker(() => site);
    await sw.tell('install');
    for (const n of [2, 3]) {
      site = version(n);
      await sw.page();
    }
    const paths = (await sw.caches.all.get('nightfall-game-v1')!.keys()).map(
      ({ url }) => new URL(url).pathname,
    );
    expect(paths.filter((path) => path.endsWith('.js')).sort()).toEqual([
      '/assets/index-2.js',
      '/assets/index-3.js',
    ]);
  });

  it('keeps a print the first time it is shown, however often it was asked for', async () => {
    let site: Site | null = version(1);
    const sw = worker(() => site);
    await sw.ask('/prints/inn.webp?v=1&go=2', 'no-cors', 'image');
    site = null;
    expect(await (await sw.ask('/prints/inn.webp?v=1', 'no-cors', 'image')).text()).toBe('the inn');
  });

  it('uses the name for the prints that the page does', () => {
    expect(SW).toContain(`'${PRINTS}'`);
  });
});

describe('keeping the prints on the phone', () => {
  const urls = Array.from({ length: 9 }, (_, i) => `/prints/p${i}.webp?v=${i}`);
  const site: Site = Object.fromEntries(urls.map((_, i) => [`/prints/p${i}.webp`, `p${i}`]));
  let shelves: Shelves;
  let there: Site | null;

  beforeEach(() => {
    localStorage.clear();
    shelves = new Shelves();
    there = site;
    vi.stubGlobal('caches', shelves);
    vi.stubGlobal(
      'fetch',
      served(() => there),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('brings nothing over in a tab until it is asked to', async () => {
    const phone = new Phone(urls);
    await phone.start(false);
    expect([phone.state, phone.have]).toEqual(['some', 0]);
    await phone.keep();
    expect([phone.state, phone.have]).toEqual(['all', 9]);
  });

  it('brings all of them over from the Home Screen without being asked', async () => {
    const phone = new Phone(urls);
    await phone.start(true);
    expect([phone.state, phone.have]).toEqual(['all', 9]);
  });

  it('stops when the signal does, and goes on from there', async () => {
    const phone = new Phone(urls);
    await phone.start(false);
    phone.changed = () => {
      if (phone.have === 4) there = null;
    };
    await phone.keep();
    expect(phone.state).toBe('stopped');
    phone.changed = () => undefined;
    there = site;
    vi.mocked(fetch).mockClear();
    const again = new Phone(urls);
    await again.start(false);
    expect([again.state, again.have]).toEqual(['all', 9]);
    expect(vi.mocked(fetch).mock.calls.length).toBeLessThan(9);
  });

  it('says when there is no room', async () => {
    const phone = new Phone(urls);
    await phone.start(false);
    const cache = await shelves.open(PRINTS);
    cache.put = async () => {
      throw new DOMException('no room', 'QuotaExceededError');
    };
    await phone.keep();
    expect(phone.state).toBe('full');
  });

  it('lets go of a print that has been drawn again', async () => {
    await new Phone(['/prints/p1.webp?v=old']).start(true);
    const phone = new Phone(urls);
    await phone.start(false);
    expect([phone.state, phone.have]).toEqual(['all', 9]);
    expect(await (await shelves.open(PRINTS)).keys()).toHaveLength(9);
  });

  it('says how much room it all takes, near enough', () => {
    const bytes = readdirSync('public/prints').reduce(
      (sum, name) => sum + readFileSync(`public/prints/${name}`).length,
      0,
    );
    expect(Math.abs(bytes / 1e6 - SIZE_MB)).toBeLessThan(5);
  });
});
