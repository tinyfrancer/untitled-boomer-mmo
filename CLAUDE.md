# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.
It holds the rules and a map; the reasoning is in `docs/architecture/`.

## Project

A short, active dungeon run for a phone: pick one of three, one life, nine places and two bosses, and
an inn with a wall for the names of whoever didn't come back. It was version 2 of a small MMO-flavoured
RPG until decision 150 made it this. Built as a learning side project by a professional software
engineer.

**It shares a world with Hearth and Harbour**, the user's other game, and splits the work with it:
**anything idle belongs there**. Nothing here pays for waiting, and nothing is gathered, crafted,
banked or left running. Saves are separate. The two repositories are never edited in one change, and a
fact both games state is settled in `docs/lore/` first.

**Art is next, and not yet**: both games are to be redrawn in one style once the gameplay is settled.
Until then new things are drawn in the style there is (`docs/architecture/art.md`), and drawing stays
apart from rules so it can be swapped whole.

**The world's lore is `docs/lore/`** (decision 114). A new name, person or line is taken from it and
written in its voice, and a fact it lacks is added to it in the same change. **The lore is Claude's**:
the user plays to find the story out, so story is never asked of them and never retold to them. A PR or
a summary names the parts it touched, not what they now say. Mechanics stay the user's to settle.

**Decisions that closed off a real alternative go in `docs/decisions.md`**, appended and never edited.
The `docs/feature_N_*.txt` briefs and `docs/initial_design.txt` are the original prompts, kept as a
record and not as a spec.

## Commands

```bash
npm run dev          # Vite dev server (http://localhost:5173); add -- --host for a phone
npm run build        # production build to dist/, no typecheck
npm run test         # Vitest, once
npm run typecheck    # both projects: src/tests, and scripts/
npm run lint
npm run format:check # what CI runs; npm run format to fix
npm run smoke        # browser check (needs npm run dev in another shell)
bun tests/run/player.ts 60   # plays runs and prints how they went; how every number is set
```

CI runs on pull requests: the gates always, the browser smoke only on one that is ready for review.

## Workflow

Work happens on a branch and merges through a pull request, never straight to `main`. **Merging to
`main` deploys the live game**; nothing else deploys (`vercel.json`). Don't commit on a red suite.

## The shape

TypeScript bundled with Vite, no runtime dependency, Canvas 2D for the world and a little HTML over it.
No image or sound files: art is data compiled at start, sound is synthesised.

```
src/
  main.ts       The page: the inn, the road, the clock, the sounds, the card at the end
  run/          The rules, headless: the road, the places, the fight, what fights, what is found
  render2d/     The view, which reads a Sim and never writes one
  page/         The stick, the buttons and cards, the save
  art/          Sprites as data, the palette and the compiler
  audio/        Every sound, synthesised from a recipe
  systems/      Collision, sight, movement and pathing
  world/        Chase: how something follows you round a corner
  data/         The tiles
```

`docs/architecture/run.md` has the rules every fight keeps. The three to know first:

- **What is red on the ground is exactly what hurts**, and every heavy blow is announced.
- **Rules live in `run/` and are tested without a browser.** `Sim.update(ms, stick)` returns what
  happened; the view and the sounds are both told by that list.
- **A number is changed by playing runs before and after**, not by reasoning about it.
