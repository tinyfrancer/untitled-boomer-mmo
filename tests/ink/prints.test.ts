// @vitest-environment node
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ART, Heading, printUrl } from '../../src/ink/art';
import { ARMS, SUITS } from '../../src/run/gear';
import { FOES, type FoeKind } from '../../src/run/foes';
import { PLACES, type PlaceId } from '../../src/run/layouts';

const names = Object.keys(ART.files);

describe('the prints', () => {
  it('are all there, and are what the numbers were written for', () => {
    const there = readdirSync('public/prints').map((name) => name.replace(/\.webp$/, ''));
    expect(there.sort()).toEqual([...names].sort());
    for (const name of names) {
      const hash = createHash('sha256').update(readFileSync(`public/prints/${name}.webp`));
      expect(hash.digest('hex').slice(0, 10), name).toBe(ART.files[name]);
    }
  });

  it('change address when they change', () => {
    expect(printUrl('inn')).toBe(`/prints/inn.webp?v=${ART.files['inn']}`);
  });

  it('have both lights of every place, and what stands in it', () => {
    for (const id of Object.keys(PLACES) as PlaceId[]) {
      const plates = [id, `${id}-lamp`];
      if (ART.places[id].up.length > 0) plates.push(`${id}-up`, `${id}-up-lamp`);
      for (const plate of plates) expect(names, plate).toContain(plate);
    }
  });

  it('have everything that fights', () => {
    for (const kind of Object.keys(FOES) as FoeKind[])
      for (const name of kind === 'wight' ? ['wight0', 'wight1'] : [kind]) {
        expect(names, name).toContain(name);
        expect(ART.sheets[name]?.rows.length, name).toBeGreaterThan(0);
      }
  });

  it('have everything worn, on a hero and by itself', () => {
    for (const id of [...Object.keys(ARMS), ...Object.keys(SUITS)]) {
      for (const name of [id, `${id}-s`]) expect(names, name).toContain(name);
      expect(ART.icons.at[id], id).toBeDefined();
    }
  });

  it('cut nine numbers to a frame', () => {
    for (const [name, sheet] of Object.entries(ART.sheets))
      expect(sheet.rows.length % 9, name).toBe(0);
  });
});

describe('which way somebody is drawn', () => {
  it('is one of five, turned over for the other three', () => {
    const heading = new Heading();
    heading.face(0, 1);
    expect([heading.dir, heading.flip]).toEqual([0, false]);
    heading.face(1, 0);
    expect([heading.dir, heading.flip]).toEqual([2, false]);
    heading.face(-1, 0);
    expect([heading.dir, heading.flip]).toEqual([2, true]);
  });

  it('holds when a thumb is on the line between two', () => {
    const heading = new Heading();
    heading.face(0, 1);
    heading.face(Math.sin(0.45), Math.cos(0.45));
    expect(heading.dir).toBe(0);
  });
});
