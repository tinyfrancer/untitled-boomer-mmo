# The run

The game is one life down one road (decision 150). This is how it is put together and what the
numbers are answerable to.

## The shape

Nine steps: three places on the road, a dungeon (the Cutthroat's Cellar or Brinebeard's Grotto,
whichever way is taken), a rest at Greyford, three more places,
the Sunken Barrow. Greyford is the half-way house and the natural place to put the phone down.
Between two steps the player is shown two ways on, each with its land, what is at the end of it and
whether somebody big is there, and walks down the one they want.

A road place is a screen or so of ground, two or three lots of enemies, and then a choice of finds.
It can be walked out of with the fight still on, by standing in a way out a moment, and then the
find is forfeit: pushing on hurt is always the player's decision and never the only one.

| File               | What it holds                                                                    |
| ------------------ | -------------------------------------------------------------------------------- |
| `run/road.ts`      | The steps, the lands, who is in each, the ways on, the seeded dice               |
| `run/climb.ts`     | A run as plain data: setting out, arriving, going on, the wall, what is left     |
| `run/layouts.ts`   | Every place, drawn as text                                                       |
| `run/sim.ts`       | One place and everything that happens in it, headless                            |
| `run/foes.ts`      | Everything that fights: a row of numbers and a function that picks its next move |
| `run/kit.ts`       | The three classes, their buttons, and the lessons that replace one               |
| `run/gear.ts`      | What can be found: a tier, a trick, and what it does to the numbers              |
| `run/tide.ts`      | The sea in the Grotto: out, coming, in, and over which tiles                     |
| `run/twists.ts`    | The five things that can make a run harder, and what one pays                    |
| `run/daily.ts`     | The day's road: a date, its seed, and setting out on it                          |
| `run/shapes.ts`    | The shapes a warning is drawn as and lands in, one definition for both           |
| `run/words.ts`     | Everything anybody says                                                          |
| `ink/view.ts`      | Draws all of it and decides none of it                                           |
| `page/`, `main.ts` | The stick, the buttons, the cards, the save and the clock                        |

## Rules that hold everywhere

- **Nothing pays for waiting.** No health comes back by standing still, nothing is gathered, made,
  sold or left running. That is Hearth and Harbour's side of the world.
- **What is red on the ground is exactly what hurts**, less a little kindness at the edge
  (`TUNE.grace`). **Every blow is announced**, an ordinary swing (`jab`) included. What sets a heavy
  one apart is that it breaks off a spell.
- **One thing to read at a time.** Two at most press the player and the rest stand off
  (`TUNE.press`, `waitAt`); one starts a blow, and there is a breath before the next may
  (`turnFor`, `breathMs`). The next lot comes when the last is down and not before.
- **Every blow leaves whoever threw it open** somewhere, for longer when it missed (`TUNE.opens`),
  which is when to hit back. A shelled one is hardly worth hitting until then.
- **Standing is as good as running.** Somebody who stays put, reads the red, steps off it and hits
  back should win about as often as somebody who never stops moving.
- **Each kind of enemy asks one thing no other does.** A new one earns its place with a move, not a
  number.
- **A find is a trick first.** No two weapons, and no two suits, of a class share one (a test holds
  it), so the choice is never which number is bigger.
- **What is left for the next hero is a trick with none of its numbers**, so a new run starts with an
  idea and not a head start.
- **`sim.ts` knows nothing of drawing**, and `ink/view.ts` writes nothing to the sim. That is what let the art
  be swapped whole (decision 152).

## The tide

A place marked `tidal` has a sea that goes out and comes in over its sand on a clock of its own
(`TIDE`). Stone and planks never flood. It is announced like a blow: everything it will cover is red
for `comingMs` first. Whoever is still on the sand when it lands is knocked about once, then wades,
slower, and is chilled now and then until they are out of it. It knocks ordinary enemies about too,
and leaves them open. Those with `salt` in their row do not notice. Everything there is to fight can
be got to at either water, and the bots in `player.ts` wait it out on a rock.

## Twists

One thing harder, asked for on the night card with the night itself (`Kept.twist`), and carried on
the run (`Run.twist`). Each changes one number, or who comes, and never how a blow is read: the red
is on the ground for as long as ever. Under Unlit Lamps the red shows through the dark. Every find is
`TWIST_PAYS.tiers` better with one more to choose from. `Kept.twists` holds which each class has won
with, and a run without one has no such field, so older saves read as they are.

## What there is to come back to

- **Six nights to a class, won in order** (`NIGHTS`, `Kept.nights`). Each adds one thing to the ones
  before it, and next to nothing else (`NIGHTLY`): six sets of small multipliers stacked is a night
  nobody can win, which is what the last three were until they were played.
- **Each night won puts one new thing on the road for that class** (`NIGHT_GEAR`), with a trick nothing
  else of theirs has. It is offered for the peg on the same card, so it can be tried at once. It is
  never a bigger number.
- **The book** (`page/book.ts`) holds everything there is to find, dark until it has been worn, with
  how many runs it has been in and how many of those were won. The weapons in it hang over the bar.
- A run carries what was open when it set out (`Run.open`), so winning or loading changes no dice.

## The day's road

One seed a date (`seedFor`), so the places, crowds and signposts are the same all day for whichever
of the three goes. It is always the first night, with no twist and nothing off the peg, and it is out
there whatever anybody has won. A day is the date where the player is.

**Going out of the door is the go at it** (`setOff`), and how far it has got is written down on the way
into each place (`reached`), so closing the page neither loses it nor gives another. A run put down
half way is picked up as any is, on another day if need be, and counts for its own. It writes in the
book and wins the first night like any run. What was on the peg stays unless something is put over it.
`Kept.daily` holds the count and the last sixty; the card shows a week. A day missed costs nothing
and is never mentioned.

## Dice

`dieFor(run, step, what)` gives a die for one purpose at one step off the run's seed, so a run put
away on the way into a place deals the same place, crowd, finds and ways on when it is taken out
again. Take a new `what` for a new purpose rather than drawing twice from one.

## Saves

`page/kept.ts`, under `boomer-run:v1`. A save from before the book is read off its own wall. It is written on the way into each place and at the end. The
end is saved the moment it happens and not when its card shows, so closing the page is not a way out
of dying. **The version 2 game's saves are under keys of its own, and nothing here reads, changes or
removes them.**

**The Home Screen can't see what the browser kept**, nor the browser what it did: on an iPhone each
has a storage of its own. "This phone" at the inn copies what is kept as a line of text and reads one
back (`carry`, `read`). What it replaces is put by under a key of its own, and can be put back.
"Start over" on the same card is that with an empty one: it has to be there, since the Home Screen
and the browser each go on for good otherwise. An empty one is never put by over something better.

## Numbers

They are set by playing, not by arithmetic. `tests/run/player.ts` plays whole runs with a reaction
time, a share of warnings missed and a rate of pressing buttons:

```bash
bun tests/run/player.ts 60            # sixty runs a class at each of three hands
bun tests/run/player.ts 60 2          # on the third night
bun tests/run/player.ts 60 0 first/wizard
```

On the first night a sharp hand should win about four in five, a decent one about two in three, and
somebody's first few goes about one in four, mostly ending in the Cellar. On the last a sharp one
should win a little under half. A fourth hand, `stands: true`, never backs off to shoot: it should do
about as well as the same hand without. A machine takes five to six minutes over
a win and never looks about, so a person takes something like twice that. `player.test.ts` holds the
part that must never stop being true: no run gets stuck, and quick hands do better than slow ones.
