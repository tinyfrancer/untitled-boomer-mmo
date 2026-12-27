# Prints

What draws the game. None of it ships: it writes `public/prints/*.webp` and `src/ink/prints.json`, and
those are what the page loads. `docs/architecture/art.md` says what the look is.

```bash
prints/print.sh                        # everything, slowly
python3 prints/inkfig.py rag goblin    # these figures again, into prints/out/
```

| File                       | What it holds                                                      |
| -------------------------- | ------------------------------------------------------------------ |
| `lib.h`, `eng.h`           | Distance shapes, and a camera that writes what it sees to a buffer |
| `fig.h`, `poses.h`         | A figure: its parts, and how it stands, walks and strikes          |
| `people.h`, `beasts.h`     | Who they are                                                       |
| `cast.cpp`                 | Every frame of anybody, five ways round                            |
| `ship.cpp`, `fig2.h`       | The same for the Grotto's captain and crew                         |
| `place.cpp`                | A place, built from the same text the rules read (`dump.ts`)       |
| `ramps.py`                 | Every color: three tones by evening and three by firelight         |
| `suits.py`                 | What each suit and weapon is made of                               |
| `inkfig.py`, `inkplace.py` | The ink: outlines, strokes and flat tones, from the buffer         |
| `export.py`                | Packs it all, and writes the numbers                               |
| `add.py`                   | Adds new prints and leaves every other picture as it is            |

`rooms.json` holds the numbers of five sheets printed for the first two rooms the look was approved in.
Their pictures in `public/prints` are the originals: `print.sh` leaves them alone.
