import { describe, expect, it } from 'vitest';
import { BLOCKING_TILES } from '../../src/data/tiles';
import { ART } from '../../src/ink/art';
import { PLACES, layOut, type PlaceId } from '../../src/run/layouts';
import { newHero, pickFinds } from '../../src/run/gear';
import { REGIONS, seeded } from '../../src/run/road';
import { Sim } from '../../src/run/sim';
import { SECRET_IDS } from '../../src/run/words';
import { isBlocked, type CollisionWorld } from '../../src/systems/CollisionSystem';

const T = 64;
const ids = Object.keys(PLACES) as PlaceId[];
const ROAD = new Set<PlaceId>(
  (['strand', 'cut', 'road', 'mill', 'fen', 'deep'] as const).flatMap((id) => REGIONS[id].places),
);

function stand(id: PlaceId) {
  const layout = layOut(PLACES[id]);
  const world: CollisionWorld = {
    grid: layout.map,
    blockingTiles: new Set(BLOCKING_TILES),
    worldWidth: layout.width,
    worldHeight: layout.height,
    blockers: layout.blockers,
  };
  const cols = layout.width / T;
  const cell = (at: { x: number; y: number }): number =>
    Math.floor(at.y / T) * cols + Math.floor(at.x / T);
  // Everywhere a body can get to from where it starts, his door open.
  const seen = new Set([cell(layout.start)]);
  const queue = [...seen];
  for (let i = 0; i < queue.length; i += 1) {
    const here = queue[i]!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const c = (here % cols) + dx;
      const r = Math.floor(here / cols) + dy;
      const next = r * cols + c;
      if (c < 0 || r < 0 || c >= cols || r >= layout.height / T || seen.has(next)) continue;
      const body = { x: (c + 0.5) * T, y: (r + 0.5) * T, halfWidth: 20, halfHeight: 18 };
      if (isBlocked(world, body)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return { layout, reaches: (at: { x: number; y: number }): boolean => seen.has(cell(at)) };
}

describe.each(ids)('%s', (id) => {
  const { layout, reaches } = stand(id);

  it('has nothing in it that cannot be walked to', () => {
    for (const { at } of layout.exits) expect(reaches(at), `way out at ${at.x},${at.y}`).toBe(true);
    for (const at of layout.spawns) expect(reaches(at), `spawn at ${at.x},${at.y}`).toBe(true);
    for (const foe of layout.foes)
      expect(reaches(foe), `${foe.mark} at ${foe.x},${foe.y}`).toBe(true);
    for (const at of layout.sacks) expect(reaches(at)).toBe(true);
    expect(reaches(layout.find)).toBe(true);
  });

  // Three behind a skull, and one more again when a twist was asked for.
  it.each([3, 4])('has room to lay %i things out where each can be walked up to', (many) => {
    if (!ROAD.has(id)) return;
    const hero = newHero('warrior');
    const finds = pickFinds(hero, 'arms', many, 3, seeded(1));
    const sim = new Sim({
      layout: layOut(PLACES[id]),
      hero,
      depth: 0,
      night: 0,
      rng: seeded(1),
      lots: [],
      finds,
      peaceful: true,
    });
    expect(sim.finds).toHaveLength(many);
    for (const spot of sim.finds) {
      expect(reaches(spot), `${spot.x},${spot.y}`).toBe(true);
      expect(isBlocked(sim.world, { ...spot, halfWidth: 20, halfHeight: 18 })).toBe(false);
    }
  });

  it('is printed, with everybody in it', () => {
    const art = ART.places[id];
    // The plate covers the floor and more: whatever is past its edge is black.
    expect(art.w / art.px).toBeGreaterThan(layout.width / 70);
    for (const person of layout.people) expect(ART.sheets[person.id], person.id).toBeDefined();
  });

  it('has a hidden thing near enough to somewhere you can stand', () => {
    const { secret } = layout;
    if (!secret) return;
    const near = [0, 1, 2, 3, 4, 5, 6, 7].some((i) => {
      const a = (i / 8) * Math.PI * 2;
      return reaches({ x: secret.x + Math.cos(a) * 80, y: secret.y + Math.sin(a) * 80 });
    });
    expect(near || reaches(secret)).toBe(true);
  });
});

describe('the places together', () => {
  it('gives every fight two ways on and somewhere for a crowd to come from', () => {
    for (const id of ROAD) {
      const { layout } = stand(id);
      expect(layout.exits.map(({ index }) => index).sort(), id).toEqual([0, 1]);
      expect(layout.spawns.length, id).toBeGreaterThanOrEqual(5);
    }
  });

  it('hides each hidden thing once', () => {
    const hidden = ids.flatMap((id) => {
      const { secret } = layOut(PLACES[id]);
      return secret ? [secret.id] : [];
    });
    expect([...hidden].sort()).toEqual([...SECRET_IDS].sort());
  });
});
