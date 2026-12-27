// Opens the game with no signal, or with a bad one.
//
// The page and everything it is made of (`/assets/`, named by what is in them)
// are kept as a set. A new set is only handed out once all of it is here, so a
// signal that drops half way through a new version leaves the old one working.
// The prints are kept as they are shown, and all of them once the game is kept
// on the phone (`src/page/phone.ts`, which uses the same names).
const GAME = 'nightfall-game-v1';
const PRINTS = 'nightfall-prints-v1';
/** How long a signal has to show there is one, before the kept game opens instead. */
const PATIENCE = 3000;
const ASSET = /\/assets\/[\w.-]+/g;

/** Everything a page asks for: what it names, and what its styles name. */
async function needs(html, get) {
  const named = html.match(ASSET) ?? [];
  const styles = await Promise.all(
    named
      .filter((url) => url.endsWith('.css'))
      .map(async (url) => (await (await get(url))?.text())?.match(ASSET) ?? []),
  );
  return new Set([...named, ...styles.flat()]);
}

const pageOf = (html) =>
  new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

/** Gets the newest game, all of it, and answers with its page. Throws if any of it won't come. */
async function renew() {
  const cache = await caches.open(GAME);
  const answer = await fetch('/', { cache: 'no-store' });
  const html = answer.ok ? await answer.text() : '';
  // A hotel's sign-in page also answers, and is not the game.
  if (!html.includes('id="stage"')) throw new Error('That was not the game');
  const get = async (url) => {
    const had = await cache.match(url);
    if (had) return had;
    const came = await fetch(url);
    if (!came.ok) throw new Error(url);
    await cache.put(url, came.clone());
    return came;
  };
  const now = await needs(html, get);
  await Promise.all([...now].map(get));
  // The set before this one stays until the next: a page may be open on it.
  const last = await (await cache.match('/'))?.text();
  const before = last ? await needs(last, (url) => cache.match(url)) : new Set();
  await cache.put('/', pageOf(html));
  for (const { url } of await cache.keys()) {
    const { pathname } = new URL(url);
    if (pathname !== '/' && !now.has(pathname) && !before.has(pathname)) await cache.delete(url);
  }
  return pageOf(html);
}

/** The newest game if it comes soon, and the kept one if not. */
async function open(event) {
  const had = await caches.match('/', { cacheName: GAME });
  const newest = renew();
  event.waitUntil(newest.catch(() => undefined));
  if (!had) return newest.catch(() => fetch(event.request));
  const late = new Promise((done) => setTimeout(done, PATIENCE, had));
  return Promise.race([newest.catch(() => had), late]);
}

/** A print under its own name, however many times it was asked for. */
async function print(event, url) {
  url.searchParams.delete('go');
  const cache = await caches.open(PRINTS);
  const had = await cache.match(url.href, { ignoreVary: true });
  if (had) return had;
  const came = await fetch(event.request);
  // A phone with no room keeps no more, and the game goes on from the network.
  if (came.ok) event.waitUntil(cache.put(url.href, came.clone()).catch(() => undefined));
  return came;
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(renew().catch(() => undefined));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name !== GAME && name !== PRINTS)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    if (url.pathname === '/') event.respondWith(open(event));
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(url.pathname, { cacheName: GAME }).then((had) => had ?? fetch(request)),
    );
  } else if (url.pathname.startsWith('/prints/') && request.destination === 'image') {
    event.respondWith(print(event, url));
  }
});
