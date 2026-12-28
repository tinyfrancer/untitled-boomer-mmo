import { beforeEach, describe, expect, it } from 'vitest';
import { SKILLS, TWIST_MARKS } from '../src/ink/icons';
import { Stick } from '../src/page/input';
import {
  KEY,
  before,
  bring,
  carry,
  fresh,
  load,
  reached,
  read,
  save,
  setOff,
  walked,
  wear,
  win,
} from '../src/page/kept';
import { LAST_NIGHT, setOut } from '../src/run/climb';
import { setOutOn } from '../src/run/daily';

describe('what is kept', () => {
  beforeEach(() => localStorage.clear());

  it('comes back as it was put away, half a run and all', () => {
    const kept = fresh();
    kept.runs = 3;
    kept.run = setOut('wizard', 9, 1, null);
    save(kept);
    expect(load()).toEqual(kept);
  });

  it('starts again from nothing it can read', () => {
    localStorage.setItem(KEY, '{nonsense');
    expect(load()).toEqual(fresh());
    localStorage.setItem(KEY, '{"v":7}');
    expect(load()).toEqual(fresh());
  });

  it('reads what it can of a save from before the book off its wall', () => {
    const line = {
      where: 'The Sunken Barrow',
      by: '',
      step: 8,
      ms: 5e5,
      felled: 60,
      day: 1,
    };
    localStorage.setItem(
      KEY,
      JSON.stringify({
        v: 1,
        runs: 4,
        wins: 1,
        open: 1,
        night: 1,
        wall: [
          { ...line, classId: 'warrior', won: true, night: 0, arms: 'Felling Axe' },
          { ...line, classId: 'ranger', won: false, night: 1, arms: 'Shortbow' },
        ],
        left: { warrior: { kind: 'suit', id: 'iron-plate', tier: 0 } },
      }),
    );
    const kept = load();
    expect(kept.runs).toBe(4);
    expect(kept.nights).toEqual({ warrior: 1, wizard: 0, ranger: 0 });
    expect(kept.pick.warrior).toBe(1);
    expect(kept.book).toEqual({
      'felling-axe': { used: 1, won: 1 },
      'iron-plate': { used: 1, won: 0 },
    });
    expect(kept).not.toHaveProperty('open');
    save(kept);
    expect(load()).toEqual(kept);
  });

  it('gives a save from before the twists an empty row of them, and leaves its run alone', () => {
    const older: Partial<ReturnType<typeof fresh>> = fresh();
    delete older.twist;
    delete older.twists;
    const run = setOut('ranger', 4, 1, null);
    localStorage.setItem(KEY, JSON.stringify({ ...older, runs: 12, run }));
    const kept = load();
    expect(kept.runs).toBe(12);
    expect(kept.run).toEqual(run);
    expect(kept.run).not.toHaveProperty('twist');
    expect(kept.twist).toEqual({ warrior: null, wizard: null, ranger: null });
    expect(kept.twists).toEqual({ warrior: [], wizard: [], ranger: [] });
  });

  it('writes a thing down once a run, and says it is new', () => {
    const kept = fresh();
    const run = setOut('warrior', 1, 0, null);
    wear(kept, run, 'felling-axe');
    wear(kept, run, 'felling-axe');
    expect(kept.book['felling-axe']).toEqual({ used: 1, won: 0 });
    expect(kept.unread).toEqual(['felling-axe']);
  });

  it('opens the next night for whoever won, and nobody else, up to the last', () => {
    const kept = fresh();
    expect(win(kept, 'wizard', 0)).toBe(true);
    expect(kept.nights).toEqual({ warrior: 0, wizard: 1, ranger: 0 });
    expect(win(kept, 'wizard', 0)).toBe(false);
    expect(win(kept, 'wizard', LAST_NIGHT)).toBe(true);
    expect(kept.nights.wizard).toBe(LAST_NIGHT + 1);
    expect(kept.pick.wizard).toBe(LAST_NIGHT);
  });

  it('gives one go at a day, had as soon as the door is behind you', () => {
    const kept = fresh();
    const run = setOutOn(20261228, 'wizard', 0);
    expect(walked(kept, 20261228)).toBeNull();
    setOff(kept, run);
    save(kept);
    expect(walked(load(), 20261228)).toEqual({
      day: 20261228,
      classId: 'wizard',
      step: 0,
      won: false,
    });
    expect(walked(load(), 20261229)).toBeNull();
    run.stop = { ...run.stop, step: 8 };
    reached(kept, run, false);
    reached(kept, run, true);
    // The page says so twice: as the king goes down, and when the card is up.
    reached(kept, run, true);
    expect(walked(kept, 20261228)).toMatchObject({ step: 8, won: true });
    expect(kept.daily).toMatchObject({ walked: 1, won: 1 });
  });

  it('counts every day walked, and keeps the last of them', () => {
    const kept = fresh();
    for (let day = 20270101; day <= 20270131; day += 1)
      for (const year of [0, 10_000, 20_000]) setOff(kept, setOutOn(day + year, 'ranger', 0));
    expect(kept.daily.walked).toBe(93);
    expect(kept.daily.days).toHaveLength(60);
    expect(walked(kept, 20290131)).not.toBeNull();
  });

  it('leaves a run of your own out of the days, and an older save with none', () => {
    const kept = fresh();
    const run = setOut('warrior', 3, 0, null);
    setOff(kept, run);
    reached(kept, run, true);
    expect(kept.daily).toEqual({ walked: 0, won: 0, days: [] });
    const older: Partial<ReturnType<typeof fresh>> = fresh();
    delete older.daily;
    localStorage.setItem(KEY, JSON.stringify({ ...older, runs: 5, run }));
    expect(load()).toEqual({ ...fresh(), runs: 5, run });
  });

  it("never touches the old game's saves", () => {
    localStorage.setItem('untitled-boomer-mmo:save', 'a year of somebody');
    save(fresh());
    load();
    expect(localStorage.getItem('untitled-boomer-mmo:save')).toBe('a year of somebody');
  });
});

describe('taking it to another place', () => {
  beforeEach(() => localStorage.clear());

  const played = () => {
    const kept = fresh();
    kept.runs = 31;
    kept.wins = 6;
    kept.run = setOut('wizard', 9, 1, null);
    wear(kept, kept.run, 'felling-axe');
    kept.learned = ['Don’t stop — ever'];
    return kept;
  };

  it('is all there at the other end, however the text was broken up on the way', () => {
    const text = carry(played());
    expect(read(text)).toEqual(played());
    expect(read(` ${text.replace(/(.{40})/g, '$1\n')}\n`)).toEqual(played());
  });

  it('is refused if it is anything else, or some of it is missing', () => {
    const text = carry(played());
    const of = (what: unknown): string => btoa(JSON.stringify(what));
    for (const wrong of [
      '',
      'hello',
      text.slice(0, -40),
      of({ game: 'hearth-and-harbour', save: {} }),
      of({ game: 'candle-coast-nightfall', kept: { v: 2 } }),
      of({ game: 'candle-coast-nightfall', kept: { ...fresh(), wall: 'mine' } }),
      of(null),
    ])
      expect(read(wrong)).toBeNull();
  });

  it('puts by what was here, and can have it back', () => {
    const mine = fresh();
    mine.runs = 2;
    save(mine);
    expect(before()).toBeNull();
    bring(played());
    expect(load()).toEqual(played());
    expect(before()).toEqual(mine);
    bring(before()!);
    expect(load()).toEqual(mine);
    expect(before()).toEqual(played());
  });

  it('starts over with what was here put by, and never puts an empty one over that', () => {
    save(played());
    bring(fresh());
    expect(load()).toEqual(fresh());
    expect(before()).toEqual(played());
    // Nobody has gone since, so there is nothing here worth having back.
    const other = { ...fresh(), runs: 7 };
    bring(other);
    expect(load()).toEqual(other);
    expect(before()).toEqual(played());
    bring(fresh());
    bring(before()!);
    expect(load()).toEqual(other);
    expect(before()).toBeNull();
  });
});

describe('a touch', () => {
  it('is let be where it is going to be a click, and nowhere else', () => {
    const stage = document.createElement('main');
    stage.innerHTML =
      '<button class="small"></button><button class="stop"></button><div class="card"><p></p></div>' +
      '<button class="pad"></button><canvas></canvas>';
    new Stick(stage, () => undefined);
    const stopped = (on: string): boolean =>
      ['touchstart', 'touchend'].some((name) => {
        const touch = new Event(name, { bubbles: true, cancelable: true });
        stage.querySelector(on)!.dispatchEvent(touch);
        return touch.defaultPrevented;
      });
    expect(['.small', '.stop', '.card p'].filter(stopped)).toEqual([]);
    expect(['.pad', 'canvas'].filter(stopped)).toEqual(['.pad', 'canvas']);
  });
});

describe('the small prints a button and a lesson are drawn with', () => {
  // On a page a tag may say a thing twice and be forgiven. As a picture for the
  // canvas it may not, and the lesson lies on the ground as a plain disc.
  it('say each thing once', () => {
    for (const [name, inner] of Object.entries({ ...SKILLS, ...TWIST_MARKS }))
      for (const tag of inner.match(/<[a-z][^>]*>/g) ?? []) {
        const said = [...tag.matchAll(/([a-z-]+)="/g)].map((one) => one[1]);
        expect(new Set(said).size, `${name}: ${tag}`).toBe(said.length);
      }
  });
});
