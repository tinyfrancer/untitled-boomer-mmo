# Candle Coast: Nightfall

A short dungeon run for a phone. Pick a warrior, a wizard or a ranger. You get one life. Fight through
nine places, step off the red, put on what you find there and then, choose which way to go on, and see
whether you walk back into the inn. Your name goes on the wall either way, and one thing you had on goes
to whoever is next.

A run is one sitting, with a place to stop half way. It is kept as you go into each place, so it can
be put down anywhere.

It shares a world with [Hearth and Harbour](https://github.com/tinyfrancer/hearth-and-harbour), which is
the unhurried half of it. This is the other half.

## Playing

Made for a phone held upright, and fine on its side or at a desk.

- **Left thumb**, anywhere on the left: walk.
- **Right thumb**: four buttons. Each finds the nearest enemy by itself.
- **The sword swings as you walk.** The staff and the bow want you standing still.
- **Red on the ground is about to hurt.** Get off it before it fills, and whoever put it there is left
  off balance.
- **Today's road**, at the inn: one set road a day, the same whoever goes, and one try at it.
- **With no signal**: add it to the Home Screen and open it once. It keeps itself on the phone from
  then on. "This phone" at the inn brings progress over from the browser.
- **At a desk**: WASD, and space, `K`, `L`, `H` for the buttons.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173, or add -- --host to reach it from a phone
npm run test
npm run build
```

TypeScript, [Vite](https://vite.dev/) and nothing at run time. The world is an ink print, made by the
programs in [`prints/`](prints/README.md) and drawn on a canvas a place at a time, and the sound is
synthesised. How it is shaped and why is in [`CLAUDE.md`](CLAUDE.md) and [`docs/architecture/`](docs/architecture/README.md).
