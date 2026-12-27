# Art

How the game looks and how it gets that way: the print, the light, the figures, the files, and what
the page draws for itself. Decision 152 is why. What it looked like before is
`docs/archive/v2/pixel_art.md`.

## The look

**A colored ink print, cut by hand and lit by a lamp.** Hearth is to be redrawn the same way, so this
is the style of both games.

- **The line does the drawing.** Every shape has a dark outline that swells and thins, and shade is
  strokes of the same ink rather than a darker color.
- **Three flat tones to a material**, a shade, a base and a light, and never a gradient.
- **Two sets of them**: one by the evening, one by firelight. The lamp doesn't brighten a color, it
  swaps it for the other one.
- **Warm light means people. Cold light means something old.** Red on the ground means it is about to
  hurt, and nothing else on the ground is ever red.
- **`INK` is `#0b0d1c`** and stands in for black everywhere, the page included.

**The user has approved these figures and asked for them to stay as they are.** A new one is made to
stand beside them; an old one is not restyled in passing.

## How a print is made

`prints/` builds every figure and place as a solid shape, looks at it from one fixed slant, and cuts it
into line, stroke and flat color. Nothing in it ships. `prints/README.md` says how to run it.

It writes `public/prints/*.webp` and `src/ink/prints.json`, the numbers that say where each frame is in
its picture. **They are written together and never by hand**, and `tests/ink/prints.test.ts` fails if a
picture and its numbers part company.

| Print                    | What it is                                                               |
| ------------------------ | ------------------------------------------------------------------------ |
| `<place>`                | The ground and everything on it, by the light of the evening             |
| `<place>-lamp`           | The same to the pixel, by firelight                                      |
| `<place>-up`, `-up-lamp` | What stands up from it, cut out, so somebody can walk behind             |
| `<foe>`, `<person>`      | Every frame, five ways round; the other three are those turned over      |
| `<suit>`, `<weapon>`     | One hero's body and what is in their hand, laid over each other to dress |
| `<suit>-s`, `<weapon>-s` | The same standing in the inn, so the first screen is a small download    |
| `icons`                  | Each find by itself, for the cards and the book                          |

136 pixels to a meter for all of it, and 70 of the rules' units to a meter.

## How it reaches the screen

- **A place is fetched behind a curtain with its name on it**, and what is up either way on is fetched
  while somebody is choosing. Unpacked pictures are let go of as soon as the next place is up: a phone
  has room for one place and not for ten.
- **A picture's address ends in a hash of what is in it**, and it is kept for a year (`vercel.json`). A
  changed print is a new address, so an old picture is never cut up by new numbers.
- **The lamp is a hole with a stroked edge**, through which the firelit plate shows over the evening
  one. The outdoor places on the near shore are printed at sundown and darkened step by step.
- **A slow phone is given fewer pixels, not fewer frames** (`Camera.thrift`).
- **The page draws the rest itself** (`ink/ink.ts`, `ink/icons.ts`): the red, with the stones' own
  lines put back over it; blows, sparks, dust and words; and every button and mark, as SVG.

`ink/view.ts` is the only thing that knows any of this. It reads a `Sim` and never writes one.

## Lettering

Grenze Gotisch for names and headings, Alegreya Sans for everything read. Both are under the Open Font
License, with their licenses, in `src/page/fonts/`.
