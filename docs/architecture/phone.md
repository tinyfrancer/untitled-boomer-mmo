# On a phone, with no signal

What makes the game open from the Home Screen and play without a connection.

- **`public/manifest.webmanifest`** names it, gives it its icons and a window of its own.
- **`public/sw.js`** keeps the page and what it is made of (`/assets/`). It asks for the newest first,
  and opens the kept one if that doesn't come within three seconds. **A new version is handed out only
  when all of it is here**, so a signal that drops half way leaves the old one working. The set before
  is kept too, for a page still open on it.
- **`src/page/phone.ts`** keeps the prints, which are most of it: 260 of them, about 60 MB. From the
  Home Screen they come over by themselves, two at a time, while somebody plays. In a tab they are kept
  as they are shown, and all of them only if asked for. A print drawn again has a new address, so the
  old one is let go of and only that one is fetched.
- **Neither runs in development**, where a file is new each time it is asked for. To try it, build it
  and serve `dist/`.

Changing `sw.js` is safe: a browser fetches it afresh. Renaming either cache throws away what a phone
has kept, and it is all fetched again. `tests/phone.test.ts` runs the worker over a site that changes,
hangs and goes away.
