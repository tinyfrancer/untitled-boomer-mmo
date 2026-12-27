import { describe, expect, it } from 'vitest';
import { NIGHTS, arrive, epitaph, findsAt, goOn, leavings, setOut } from '../../src/run/climb';
import {
  ARMS,
  FIRST,
  NIGHT_GEAR,
  SUITS,
  everyFind,
  findChange,
  findLine,
  findName,
  newHero,
  opened,
  pickFinds,
  stats,
  wear,
  type ArmsId,
  type Find,
  type FindKind,
  type SuitId,
} from '../../src/run/gear';
import { CLASS_IDS, LESSONS, LESSON_IDS } from '../../src/run/kit';
import {
  CELLAR_STEP,
  REST_STEP,
  STEPS,
  comers,
  seeded,
  waysOn,
  type Run,
} from '../../src/run/road';
import { TWIST_IDS, TWIST_PAYS, type TwistId } from '../../src/run/twists';

const again = (run: Run): Run => JSON.parse(JSON.stringify(run)) as Run;

describe('the road', () => {
  it('goes the same nine steps however it is walked', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const run = setOut('ranger', seed, 0, null);
      const regions = [run.stop.region];
      for (;;) {
        const { sim, ways } = arrive(run);
        if (ways.length === 0) break;
        goOn(run, sim, ways[seed % ways.length]!);
        regions.push(run.stop.region);
      }
      expect(regions).toHaveLength(STEPS);
      expect(['cellar', 'grotto']).toContain(regions[CELLAR_STEP]);
      expect(regions[REST_STEP]).toBe('greyford');
      expect(regions[STEPS - 1]).toBe('barrow');
    }
  });

  it('offers two different places with two different things, and no place twice', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const run = setOut('wizard', seed, 0, null);
      while (waysOn(run).length > 0) {
        const ways = waysOn(run);
        if (ways.length === 2) {
          expect(ways[0]!.region).not.toBe(ways[1]!.region);
          // Half way it is a choice of dungeon, and what is in one is no secret.
          if (ways[0]!.step === CELLAR_STEP) expect(ways[0]!.find).toBeNull();
          else expect(ways[0]!.find).not.toBe(ways[1]!.find);
          for (const way of ways) expect(run.been).not.toContain(way.place);
        }
        goOn(run, arrive(run).sim, ways[0]!);
      }
    }
  });

  it('puts a skull on every signpost on the last night', () => {
    const run = setOut('warrior', 5, 5, null);
    goOn(run, arrive(run).sim, waysOn(run)[0]!);
    for (const way of waysOn(run)) expect(way.hard || way.find === 'mend').toBe(true);
  });

  it('offers both dungeons half way, whichever way round', () => {
    const first = new Set<string>();
    for (let seed = 1; seed <= 30; seed += 1) {
      const run = setOut('ranger', seed, 0, null);
      while (run.stop.step < CELLAR_STEP - 1) goOn(run, arrive(run).sim, waysOn(run)[0]!);
      const ways = waysOn(run).map(({ region }) => region);
      expect([...ways].sort()).toEqual(['cellar', 'grotto']);
      first.add(ways[0]!);
    }
    expect(first.size).toBe(2);
  });

  it('sends one more of them from the second night on', () => {
    const { stop } = setOut('warrior', 3, 0, null);
    const count = (night: number): number => comers(stop, night).flat().length;
    expect(count(1)).toBeGreaterThan(count(0));
  });
});

describe('a twist', () => {
  const at = (step: number, twist: TwistId | null): Run => {
    const run = setOut('warrior', 7, 0, null, 0, twist);
    while (run.stop.step < step) goOn(run, arrive(run).sim, waysOn(run)[0]!);
    return run;
  };

  it('is left out of a run that was not asked for one', () => {
    expect('twist' in setOut('warrior', 7, 0, null)).toBe(false);
  });

  it.each(TWIST_IDS)('pays for %s wherever there is something to find', (twist) => {
    for (const step of [0, CELLAR_STEP, REST_STEP]) {
      const [plain, twisted] = [findsAt(at(step, null)), findsAt(at(step, twist))];
      expect(twisted.length).toBe(plain.length + TWIST_PAYS.more);
      const best = (finds: Find[]): number =>
        Math.max(...finds.map((find) => ('tier' in find ? find.tier : 0)));
      expect(best(twisted)).toBeGreaterThan(best(plain));
    }
  });

  it('is worse than none: harder blows, more to put down, less from a heal', () => {
    const plain = arrive(at(0, null)).sim;
    const hp = (twist: TwistId): number => arrive(at(0, twist)).sim.foes[0]!.hp;
    expect(hp('skulls')).toBeGreaterThan(plain.foes[0]!.hp);
    expect(hp('angry')).toBe(plain.foes[0]!.hp);
    const mended = (twist: TwistId | null): number => {
      const { sim } = arrive(at(0, twist));
      sim.foes.length = 0;
      sim.hero.hp = 1;
      sim.press('heal');
      sim.update(16, { x: 0, y: 0 });
      return sim.hero.hp;
    };
    expect(mended('rations')).toBeLessThan(mended(null));
    const run = at(1, 'company');
    for (const way of waysOn(run)) expect(way.hard || way.find === 'mend').toBe(true);
    const crowd = (twist: TwistId | null): number => arrive(at(CELLAR_STEP, twist)).sim.foes.length;
    expect(crowd('company')).toBeGreaterThan(crowd(null));
  });

  it('is on the line on the wall', () => {
    const run = at(0, 'lamps');
    expect(epitaph(run, arrive(run).sim, 5).twist).toBe('lamps');
  });
});

describe('a run put down and picked up', () => {
  it('deals the same place, the same crowd and the same finds', () => {
    const run = setOut('warrior', 11, 0, null);
    goOn(run, arrive(run).sim, waysOn(run)[1]!);
    const kept = again(run);
    const a = arrive(run);
    const b = arrive(kept);
    expect(b.sim.foes.map(({ kind, x, y, hp }) => ({ kind, x, y, hp }))).toEqual(
      a.sim.foes.map(({ kind, x, y, hp }) => ({ kind, x, y, hp })),
    );
    expect(findsAt(kept)).toEqual(findsAt(run));
    expect(b.ways).toEqual(a.ways);
  });
});

describe('what is found', () => {
  it.each(CLASS_IDS)('is worth a choice for a %s, and never what they have on', (classId) => {
    const hero = newHero(classId);
    for (const kind of ['arms', 'suit', 'lesson'] as FindKind[]) {
      for (let seed = 1; seed < 30; seed += 1) {
        const finds = pickFinds(hero, kind, 3, 6, seeded(seed));
        expect(finds).toHaveLength(3);
        expect(new Set(finds.map(findName)).size).toBe(3);
        for (const find of finds) expect(findLine(find)).not.toBe('');
      }
    }
  });

  it('gives no two weapons or suits of a class the same trick', () => {
    for (const classId of CLASS_IDS) {
      const arms = (Object.keys(ARMS) as ArmsId[]).filter((id) => ARMS[id].classId === classId);
      const suits = (Object.keys(SUITS) as SuitId[]).filter((id) => SUITS[id].classId === classId);
      expect(new Set(arms.map((id) => ARMS[id].trick)).size).toBe(arms.length);
      expect(new Set(suits.map((id) => SUITS[id].trick)).size).toBe(suits.length);
      expect(ARMS[FIRST[classId].arms].classId).toBe(classId);
    }
  });

  it('teaches each class seven things, two to a button and one more for a night won', () => {
    for (const classId of CLASS_IDS) {
      for (const slot of ['main', 'power', 'buff'] as const) {
        const taught = LESSON_IDS.filter(
          (id) =>
            LESSONS[id].classId === classId &&
            LESSONS[id].slot === slot &&
            !NIGHT_GEAR[classId].some((thing) => thing.id === id),
        );
        expect(taught).toHaveLength(2);
      }
    }
  });

  it('never leaves anybody with more health than they can hold, or takes any away', () => {
    const hero = newHero('warrior');
    hero.hp = 50;
    wear(hero, { kind: 'suit', id: 'iron-plate', tier: 3 });
    expect(hero.hp).toBeGreaterThanOrEqual(50);
    expect(hero.hp).toBeLessThanOrEqual(stats(hero).maxHp);
    wear(hero, { kind: 'suit', id: 'studded-set', tier: 0 });
    expect(hero.hp).toBeLessThanOrEqual(stats(hero).maxHp);
  });

  it('holds back what a night is for until that night is won', () => {
    for (const classId of CLASS_IDS) {
      const gear = NIGHT_GEAR[classId];
      expect(gear).toHaveLength(NIGHTS.length);
      const hero = newHero(classId);
      const turnsUp = (won: number): Set<string> => {
        const ids = new Set<string>();
        for (const kind of ['arms', 'suit', 'lesson'] as FindKind[])
          for (let seed = 1; seed < 80; seed += 1)
            for (const find of pickFinds(hero, kind, 3, 6, seeded(seed), opened(classId, won)))
              if (find.kind !== 'mend') ids.add(find.id);
        return ids;
      };
      for (const won of [0, 2, NIGHTS.length]) {
        const ids = turnsUp(won);
        gear.forEach(({ id }, night) => expect(ids.has(id)).toBe(night < won));
      }
    }
  });

  it('has one name in the book for each thing, and no two things under it', () => {
    const all = CLASS_IDS.flatMap(everyFind);
    expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
    for (const classId of CLASS_IDS)
      expect(new Set(everyFind(classId).map(findName)).size).toBe(everyFind(classId).length);
  });

  it('says what a thing would change', () => {
    const hero = newHero('warrior');
    expect(findChange(hero, { kind: 'arms', id: 'felling-axe', tier: 2 })).toBe(
      'Hits 20% harder than yours.',
    );
    expect(findChange(hero, { kind: 'lesson', id: 'whirl', tier: 1 })).toBe(
      'Replaces Power Slash.',
    );
  });
});

describe('what is left', () => {
  it('is a trick with none of its numbers, for the same class', () => {
    const run = setOut('ranger', 2, 0, null);
    expect(leavings(run)).toEqual([]);
    wear(run.hero, { kind: 'arms', id: 'ash-bow', tier: 6 });
    wear(run.hero, { kind: 'lesson', id: 'roll', tier: 6 });
    const things = leavings(run);
    expect(things).toEqual([
      { kind: 'arms', id: 'ash-bow', tier: 0 },
      { kind: 'lesson', id: 'roll', tier: 0 },
    ]);
    const next = setOut('ranger', 3, 0, things[0]!);
    expect(next.hero.arms).toEqual({ id: 'ash-bow', tier: 0 });
    expect(stats(next.hero).power).toBe(stats(newHero('ranger')).power);
  });

  it('is a line on the wall', () => {
    const run = setOut('wizard', 2, 1, null);
    const { sim } = arrive(run);
    sim.over = 'fell';
    sim.killer = 'Pinch';
    expect(epitaph(run, sim, 5)).toMatchObject({
      classId: 'wizard',
      won: false,
      step: 0,
      by: 'Pinch',
      night: 1,
      day: 5,
    });
  });
});
