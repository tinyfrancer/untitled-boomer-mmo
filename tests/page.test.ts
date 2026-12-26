import { beforeEach, describe, expect, it } from 'vitest';
import { KEY, fresh, load, save } from '../src/page/kept';
import { setOut } from '../src/run/climb';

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

  it("never touches the old game's saves", () => {
    localStorage.setItem('untitled-boomer-mmo:save', 'a year of somebody');
    save(fresh());
    load();
    expect(localStorage.getItem('untitled-boomer-mmo:save')).toBe('a year of somebody');
  });
});
