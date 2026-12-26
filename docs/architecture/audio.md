# Sound

`src/audio/` is the game's sound: told about the world rather than reaching into it. There are no sound files. Every cue is
a recipe in `cues.ts` — a few voices, each an oscillator or a burst of filtered noise swept from one
pitch to another under a short envelope — and `SoundBoard` builds it out of Web Audio nodes when it
plays, which is the same bargain the renderer makes with primitives (`docs/decisions.md` 54).

## What it hears

**The events a step of the fight hands back, and nothing else.** `Sim.update` returns what happened;
`main.ts` gives the same list to the view and plays a cue for each. A sound cannot poll, so a moment
that is state on the ground, a wind-up or a ring about to land, is also an event the moment it begins.

**A shot is heard as the string, not as a swing**, and a blow on a shell as a knock, which is how a
player learns to wait without reading anything.

**A trickle of healing is silent.** Only a heal somebody pressed for is worth a sound.

## How it plays

**Nothing is made until a gesture.** Browsers refuse to start audio before the page has been
touched, so the `AudioContext` is built on the first `pointerdown` or `keydown` anywhere — the page
listens on the window, in the capture phase, for as long as it is open. Every call before that is quietly nothing, and where there
is no Web Audio at all (jsdom, an old browser) that is true for good.

**Repeats are spaced.** Each cue names `spacingMs`, the least time between two of it: six rats
taking a swing in one frame is one swing's worth of sound rather than six stacked into a roar.

**Each kind of place has a bed** (`ZoneSetting`, the same field that decides its light): wind and
birdsong in the open, a close hum and frogs in the marsh, a drone and dripping water underground.
Quiet on purpose, since it is the room a fight is heard in. Entering the same kind of place again
does not restart it; entering a different one fades the last out.

**A reset closes the context**, and the next gesture builds a new one. Everything kept on the old
context's clock goes with it — the spacing memory especially, since a new clock starts at zero and
an old timestamp would hold every cue silent until the new clock caught up.

## The setting

**Sound is on or off, from the pause card**, kept with everything else the page keeps
(`page/kept.ts`).
