import { describe, expect, it } from 'vitest';
import { newHero, wear, type Find, type Hero } from '../../src/run/gear';
import { PLACES, layOut, type PlaceId } from '../../src/run/layouts';
import type { FoeKind } from '../../src/run/foes';
import { seeded } from '../../src/run/road';
import { Sim, type SimEvent, type SimOptions } from '../../src/run/sim';

const STILL = { x: 0, y: 0 };
function place(id: PlaceId, options: Partial<SimOptions> & { hero?: Hero } = {}): Sim {
  return new Sim({
    layout: layOut(PLACES[id]),
    hero: options.hero ?? newHero('warrior'),
    depth: 0,
    night: 0,
    rng: seeded(4),
    lots: [['rag']],
    finds: [],
    ...options,
  });
}
/** Runs it on, and hands back all that happened. */
function pass(sim: Sim, ms: number, move = STILL): SimEvent[] {
  const events: SimEvent[] = [];
  for (let t = 0; t < ms; t += 16) events.push(...sim.update(16, move));
  return events;
}
/** Somebody right in front of the player and awake, with nothing else on their mind. */
function face(sim: Sim, gap = 90): Sim['foes'][number] {
  const foe = sim.foes[0]!;
  foe.x = sim.player.x;
  foe.y = sim.player.y - gap;
  foe.state = 'chase';
  foe.nextMoveAt = 1e9;
  foe.nextSwingAt = 1e9;
  return foe;
}

describe('the red on the ground', () => {
  it('hurts whoever is still on it, and names what did', () => {
    const sim = place('road-1');
    const foe = face(sim);
    sim.hero.hp = 1;
    sim.ring(foe, 'Spin', { r: 200, ms: 400, power: 20, open: 500 });
    pass(sim, 500);
    expect(sim.over).toBe('fell');
    expect(sim.killer).toBe(`${foe.row.name}: Spin`);
  });

  it('leaves somebody big standing open once the last of what they threw is down', () => {
    const sim = place('mill-1', { lots: [['big-goblin']] });
    const foe = face(sim, 300);
    sim.lob(foe, 'Hot Coals', {
      r: 80,
      ms: 400,
      power: 1,
      count: 2,
      apart: 300,
      spread: 0,
      look: 'coals',
      open: 1100,
    });
    pass(sim, 500);
    expect(foe.state).not.toBe('open');
    pass(sim, 300);
    expect(foe.state).toBe('open');
  });

  it('misses whoever stepped off it, and leaves them open', () => {
    const sim = place('road-1');
    const foe = face(sim);
    const before = sim.hero.hp;
    sim.ring(foe, 'Spin', { r: 110, ms: 500, power: 20, open: 900 });
    const events = pass(sim, 600, { x: 0, y: 1 });
    expect(sim.hero.hp).toBe(before);
    expect(events.some((event) => event.kind === 'missed')).toBe(true);
    expect(foe.state).toBe('open');
  });

  it('does not cross a wall unless it was thrown over one', () => {
    const sim = place('road-2');
    const foe = face(sim);
    // Either side of the wall across the top of the yard.
    foe.x = sim.player.x = 1.5 * 64;
    foe.y = 2.5 * 64;
    sim.player.y = 4.5 * 64;
    const before = sim.hero.hp;
    sim.ring(foe, 'Spin', { r: 300, ms: 200, power: 20, open: 0 });
    pass(sim, 300);
    expect(sim.hero.hp).toBe(before);
  });

  it('lets a keg catch the ones who threw it', () => {
    const sim = place('deep-1', { lots: [['miner']] });
    const foe = face(sim, 200);
    const before = foe.hp;
    sim.leave(foe, 'Powder Keg', { r: 400, ms: 200, power: 1 });
    pass(sim, 300);
    expect(foe.hp).toBeLessThan(before);
    expect(foe.state).toBe('open');
  });
});

describe('a blow', () => {
  it('lands harder on somebody off balance, and hardly at all on a shell', () => {
    const dealt = (kind: FoeKind, open: boolean): number => {
      const sim = place('strand-1', { lots: [[kind]], rng: () => 0.5 });
      const foe = face(sim, 60);
      foe.state = open ? 'open' : 'chase';
      foe.leftMs = 1e6;
      const before = foe.hp;
      pass(sim, 40);
      return before - foe.hp;
    };
    expect(dealt('rag', true)).toBeGreaterThan(dealt('rag', false) * 1.3);
    expect(dealt('crab', false)).toBeLessThan(dealt('crab', true) * 0.5);
  });

  it('goes over a crate: only a wall is in the way of one', () => {
    const sim = place('strand-3');
    const [crate] = sim.layout.blockers;
    const foe = face(sim);
    sim.player.x = foe.x = (crate!.left + crate!.right) / 2;
    sim.player.y = crate!.bottom + 24;
    foe.y = crate!.top - 24;
    expect(sim.sees(sim.player, foe)).toBe(true);
  });

  it('finds its own target, and says when there is nobody', () => {
    const sim = place('road-1');
    expect(sim.press('main')).toBe(false);
    face(sim, 120);
    expect(sim.press('main')).toBe(true);
    expect(sim.skillState('main').ready).toBe(false);
  });
});

describe('the pace of a fight', () => {
  const wizard = (lots: FoeKind[][] = [['rag']]): Sim =>
    place('road-1', { hero: newHero('wizard'), lots });
  /** One of them close enough to swing, and about to. */
  const close = (sim: Sim): Sim['foes'][number] => {
    const foe = face(sim, 60);
    foe.nextSwingAt = 0;
    return foe;
  };

  it('never hurts anybody without the red coming first', () => {
    const sim = wizard([
      ['rag', 'rat', 'crab', 'goblin'],
      ['wight', 'raider', 'rat'],
    ]);
    const warnedSince = new Map<string, number>();
    let hits = 0;
    for (let t = 0; t < 40_000; t += 16) {
      sim.hero.hp = sim.player.stats.maxHp;
      for (const { name, bornAt } of sim.dangers) warnedSince.set(name, bornAt);
      const before = sim.hero.hp;
      const now = sim.now;
      sim.update(16, STILL);
      if (sim.hero.hp >= before) continue;
      hits += 1;
      // Somebody's red had been down for half a second or more.
      expect([...warnedSince.values()].some((born) => now - born > 450)).toBe(true);
    }
    expect(hits).toBeGreaterThan(5);
  });

  it('has one start a blow at a time, two press, and the rest stand off', () => {
    const sim = wizard([['rag', 'rag', 'rag', 'rag']]);
    let [winding, pressing] = [0, 0];
    for (let t = 0; t < 12_000; t += 16) {
      sim.hero.hp = sim.player.stats.maxHp;
      sim.update(16, STILL);
      winding = Math.max(winding, sim.foes.filter((foe) => foe.state === 'windup').length);
      pressing = Math.max(pressing, sim.foes.filter((foe) => foe.alive && foe.pressing).length);
    }
    expect(winding).toBe(1);
    expect(pressing).toBe(2);
  });

  it('leaves them open for longer when they miss', () => {
    const open = (move: typeof STILL): number => {
      const sim = wizard();
      const foe = close(sim);
      for (let t = 0; t < 2000 && foe.state !== 'open'; t += 16) sim.update(16, move);
      expect(foe.state).toBe('open');
      return foe.leftMs;
    };
    expect(open({ x: 0, y: 1 })).toBeGreaterThan(open(STILL) * 1.8);
  });

  it('does not let an ordinary swing break off a spell, though a heavy blow does', () => {
    const casts = (heavy: boolean): boolean => {
      const sim = wizard();
      const foe = close(sim);
      if (heavy) {
        foe.nextSwingAt = 1e9;
        sim.ring(foe, 'Spin', { r: 110, ms: 650, power: 5, open: 900 });
      }
      while (sim.dangers.length === 0) sim.update(16, STILL);
      while (sim.dangers[0]!.landsAt - sim.now > 200) sim.update(16, STILL);
      const before = sim.hero.hp;
      expect(sim.press('main')).toBe(true);
      while (sim.dangers.length > 0) sim.update(16, STILL);
      expect(sim.hero.hp).toBeLessThan(before);
      return sim.player.casting !== null;
    };
    expect(casts(false)).toBe(true);
    expect(casts(true)).toBe(false);
  });
});

describe('a fight', () => {
  const finds: Find[] = [
    { kind: 'arms', id: 'felling-axe', tier: 1 },
    { kind: 'arms', id: 'cut-pick', tier: 1 },
  ];
  const fell = (sim: Sim): void => {
    for (const foe of sim.foes) {
      if (!foe.alive) continue;
      foe.state = 'chase';
      foe.hp = 1;
      foe.burnMs = 3000;
      foe.burnOf = 50;
      foe.nextMoveAt = foe.nextSwingAt = 1e9;
    }
  };

  it('sends the next lot as the last runs out, and then lays out the finds', () => {
    const sim = place('road-1', {
      lots: [
        ['rag', 'rag'],
        ['rat', 'rat'],
      ],
      finds,
    });
    fell(sim);
    const events = pass(sim, 700);
    expect(events.some((event) => event.kind === 'arrive')).toBe(true);
    expect(sim.cleared).toBe(false);
    pass(sim, 1200);
    fell(sim);
    pass(sim, 700);
    expect(sim.cleared).toBe(true);
    expect(sim.finds).toHaveLength(2);
  });

  it('gives one of the finds, puts it on, and leaves the other', () => {
    const sim = place('road-1', { lots: [], finds, peaceful: true });
    sim.player.x = sim.finds[0]!.x;
    sim.player.y = sim.finds[0]!.y;
    expect(sim.takeFind()?.kind).toBe('arms');
    expect(sim.hero.arms.id).toBe('felling-axe');
    expect(sim.player.arms).toBe('keen');
    expect(sim.finds).toHaveLength(0);
  });

  it('can be walked out of, if you mean it', () => {
    const sim = place('road-1');
    const foe = face(sim);
    const way = sim.exits[0]!;
    sim.player.x = way.at.x;
    sim.player.y = way.at.y + 20;
    foe.y = sim.player.y + 300;
    foe.x = sim.player.x;
    expect(pass(sim, 300).some((event) => event.kind === 'leave')).toBe(false);
    expect(pass(sim, 500).some((event) => event.kind === 'leave')).toBe(true);
  });
});

describe('his door', () => {
  const fixed = { k: 'rag', K: 'rat', o: 'rag', O: 'rat', b: 'hollis' } as const;

  it('opens for the last of his guards, shuts behind you, and opens again when he falls', () => {
    const sim = place('cellar', { lots: [], fixed });
    const { boss } = sim;
    expect(sim.sealed).toBe(true);
    expect(boss!.reachable).toBe(false);
    for (const foe of sim.foes) if (foe.keeper) foe.state = 'dead';
    pass(sim, 32);
    expect(sim.sealed).toBe(false);
    sim.player.x = boss!.x;
    sim.player.y = boss!.y + 130;
    pass(sim, 32);
    expect(sim.met).toBe(true);
    expect(sim.sealed).toBe(true);
    expect(boss!.reachable).toBe(true);
  });
});

describe('the tide', () => {
  const cave = (): Sim =>
    place('grotto', {
      lots: [],
      fixed: { k: 'deckhand', K: 'monkey', o: 'crab', O: 'monkey', b: 'brinebeard' },
    });
  /** Runs it on until the sea does this, with nobody about to mind. */
  const until = (sim: Sim, state: string): number => {
    for (const foe of sim.foes) foe.hp = foe.kind === 'brinebeard' ? foe.hp : 0;
    let ms = 0;
    while (sim.tide!.state !== state && ms < 90_000) {
      sim.update(16, STILL);
      ms += 16;
    }
    expect(sim.tide!.state).toBe(state);
    return ms;
  };

  it('is only in the grotto', () => {
    expect(place('road-1').tide).toBeNull();
    expect(cave().tide).not.toBeNull();
  });

  it('is red for a good three seconds before it is anywhere', () => {
    const sim = cave();
    until(sim, 'coming');
    const { hp } = sim.hero;
    expect(until(sim, 'in')).toBeGreaterThan(3000);
    // Where the run starts is stone, and stays out of it.
    expect(sim.hero.hp).toBe(hp);
  });

  it('knocks whoever is still on the sand about, and slows them', () => {
    const sim = cave();
    until(sim, 'coming');
    const wet = [...Array(400).keys()]
      .map((i) => ({ x: ((i % 20) + 8.5) * 64, y: (Math.floor(i / 20) + 8.5) * 64 }))
      .find((at) => sim.tide!.low(at))!;
    sim.player.x = wet.x;
    sim.player.y = wet.y;
    const { hp } = sim.hero;
    until(sim, 'in');
    pass(sim, 64);
    expect(sim.hero.hp).toBeLessThan(hp);
    expect(sim.tide!.over(sim.player)).toBe(true);
  });
});

describe('what is worn', () => {
  it('stands up once from the blow that should have ended it', () => {
    const hero = newHero('warrior');
    wear(hero, { kind: 'suit', id: 'grave-plate', tier: 0 });
    const sim = place('road-1', { hero });
    const foe = face(sim);
    hero.hp = 1;
    sim.ring(foe, 'Spin', { r: 200, ms: 100, power: 60, open: 0 });
    pass(sim, 200);
    expect(sim.over).toBeNull();
    expect(hero.hp).toBeGreaterThan(1);
    hero.hp = 1;
    sim.player.safeMs = 0;
    sim.ring(foe, 'Spin', { r: 200, ms: 100, power: 60, open: 0 });
    pass(sim, 200);
    expect(sim.over).toBe('fell');
  });
});
