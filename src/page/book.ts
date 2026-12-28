import {
  ARMS,
  NIGHT_GEAR,
  everyFind,
  findLine,
  findName,
  type Arms,
  type Thing,
} from '../run/gear';
import { NIGHTS } from '../run/climb';
import { dateOf, daysTo, startOf } from '../run/daily';
import { CLASS_IDS, KIT } from '../run/kit';
import { REGIONS, STEPS } from '../run/road';
import type { ClassId } from '../types/ids';
import { TWIST_MARKS, svg } from '../ink/icons';
import { TWISTS, TWIST_IDS, TWIST_LINE, type TwistId } from '../run/twists';
import { el, findIcon, type Card } from './hud';
import { walked, type Kept } from './kept';

/**
 * The pages somebody comes back for: everything there is to find and what they
 * have done with each of it, the six nights a class has to win, and today's road.
 */
export const found = (kept: Kept, classId?: ClassId): number =>
  (classId ? everyFind(classId) : CLASS_IDS.flatMap(everyFind)).filter(({ id }) => kept.book[id])
    .length;
export const ALL = CLASS_IDS.flatMap(everyFind).length;

/** Where a weapon that only comes off one of them is to be had. */
const HELD_BY: Record<NonNullable<Arms['from']>, string> = {
  hollis: 'Whoever runs the Cellar is holding on to it.',
  brinebeard: 'The captain in the Grotto is holding on to it.',
};

const KINDS = { arms: 'weapon', suit: 'suit', lesson: 'lesson' } as const;
const button = (className: string, does: () => void): HTMLElement => {
  const node = el('button', className);
  node.setAttribute('type', 'button');
  node.addEventListener('click', does);
  return node;
};

/** What the book says of a thing, whether or not anybody has had it on. */
function entry(kept: Kept, classId: ClassId, thing: Thing): HTMLElement[] {
  const wrote = kept.book[thing.id];
  if (wrote)
    return [
      el('b', '', findName(thing)),
      el('span', '', findLine(thing)),
      el(
        'em',
        '',
        `Used in ${wrote.used} ${wrote.used === 1 ? 'run' : 'runs'}. ${
          wrote.won ? `${wrote.won} won.` : 'Not won with yet.'
        }`,
      ),
    ];
  const night = NIGHT_GEAR[classId].findIndex(({ id }) => id === thing.id);
  const from: Arms['from'] = thing.kind === 'arms' ? (ARMS[thing.id] as Arms).from : undefined;
  return [
    el('b', '', `A ${KINDS[thing.kind]} you haven't used`),
    el(
      'span',
      '',
      night >= kept.nights[classId]
        ? `Win night ${night + 1} as the ${KIT[classId].name.toLowerCase()} to put it on the road.`
        : from
          ? HELD_BY[from]
          : "It's out there. Look for the signposts that promise one.",
    ),
  ];
}

export function bookCard(
  kept: Kept,
  classId: ClassId,
  on: { turn: (to: ClassId) => void; tick: () => void; back: () => void },
): Card {
  const tabs = el('div', 'tabs');
  for (const id of CLASS_IDS) {
    const tab = button(`tab${id === classId ? ' on' : ''}`, () => on.turn(id));
    tab.append(
      el('b', '', KIT[id].name),
      el('span', '', `${found(kept, id)} of ${everyFind(id).length}`),
    );
    tabs.append(tab);
  }
  const things = everyFind(classId);
  const grid = el('div', 'shelf');
  const words = el('div', 'entry');
  const cells = things.map((thing) => {
    const wrote = kept.book[thing.id];
    const shut = NIGHT_GEAR[classId].findIndex(({ id }) => id === thing.id) >= kept.nights[classId];
    const cell = button(
      `cell${wrote ? '' : ' dark'}${shut && !wrote ? ' shut' : ''}${wrote?.won ? ' won' : ''}${kept.unread.includes(thing.id) ? ' new' : ''}`,
      () => {
        on.tick();
        pick(thing);
      },
    );
    cell.setAttribute(
      'aria-label',
      wrote ? findName(thing) : `A ${KINDS[thing.kind]} you haven't used`,
    );
    cell.append(findIcon(thing));
    grid.append(cell);
    return cell;
  });
  const pick = (thing: Thing): void => {
    cells.forEach((cell, i) => cell.classList.toggle('on', things[i] === thing));
    words.replaceChildren(...entry(kept, classId, thing));
  };
  // Opens on what is newest, or on something there is to read about.
  pick(
    things.find(({ id }) => kept.unread.includes(id)) ??
      things.find(({ id }) => kept.book[id]) ??
      things[0]!,
  );
  return {
    title: 'The book',
    kind: 'book',
    body: [tabs, grid, words],
    choices: [{ label: 'Back', do: on.back }],
  };
}

/** The six nights, as a row that can be pressed as far as it has been won. */
export function nightCard(
  kept: Kept,
  classId: ClassId,
  on: { tick: () => void; go: () => void; back: () => void },
): Card {
  const won = kept.nights[classId];
  const row = el('div', 'nights');
  const words = el('div', 'entry');
  const cells = NIGHTS.map((_, night) => {
    const cell = button(`cell${night < won ? ' won' : ''}${night > won ? ' shut' : ''}`, () => {
      on.tick();
      // One not open yet can be read about and not gone out on.
      if (night <= won) kept.pick[classId] = night;
      pick(night);
    });
    cell.append(el('b', '', String(night + 1)));
    row.append(cell);
    return cell;
  });
  const twists = el('div', 'nights twists');
  const turns: (TwistId | null)[] = [null, ...TWIST_IDS];
  const turned = turns.map((id) => {
    const cell = button(`cell${id && kept.twists[classId].includes(id) ? ' won' : ''}`, () => {
      on.tick();
      kept.twist[classId] = id;
      twist();
    });
    cell.setAttribute('aria-label', id ? TWISTS[id].name : 'No twist');
    if (id) cell.innerHTML = svg(TWIST_MARKS[id]);
    else cell.append(el('b', '', 'None'));
    twists.append(cell);
    return cell;
  });
  /** What has been asked for on top of the night, and what it pays. */
  const twist = (): void => {
    const id = kept.twist[classId];
    turned.forEach((cell, i) => cell.classList.toggle('on', turns[i] === id));
    cells.forEach((cell) => cell.classList.remove('read'));
    if (!id) return pick(kept.pick[classId]);
    words.replaceChildren(
      el('b', '', TWISTS[id].name),
      el('span', '', `${TWISTS[id].line} ${TWIST_LINE}`),
    );
  };
  const prize = el('div', 'carried');
  const pick = (night: number): void => {
    cells.forEach((cell, i) => {
      cell.classList.toggle('on', i === kept.pick[classId]);
      cell.classList.toggle('read', i === night);
    });
    words.replaceChildren(
      el('b', '', `Night ${night + 1}`),
      el(
        'span',
        '',
        night === 0 ? `${NIGHTS[0]}.` : `${NIGHTS[night]}. The nights before still count.`,
      ),
    );
    const thing = NIGHT_GEAR[classId][night]!;
    const icon = findIcon(thing);
    if (night >= won) icon.classList.add('unknown');
    const told = el('div');
    told.append(
      el('b', '', night < won ? findName(thing) : `A new ${KINDS[thing.kind]}`),
      el(
        'span',
        '',
        night < won
          ? 'Won, and out on the road.'
          : night === won
            ? 'Win tonight to get it.'
            : 'Win the nights before it first.',
      ),
    );
    prize.replaceChildren(icon, told);
  };
  pick(kept.pick[classId]);
  twist();
  const left = kept.left[classId];
  const waiting = left ? [el('p', 'plain', `On the peg for them: ${findName(left)}.`)] : [];
  return {
    title: KIT[classId].name,
    kind: 'night',
    body: [
      row,
      el('p', 'plain', 'And a twist, if you want one:'),
      twists,
      words,
      prize,
      ...waiting,
    ],
    choices: [
      { label: 'Go out', do: on.go },
      { label: 'Back', quiet: true, do: on.back },
    ],
  };
}

const WANTED = { arms: 'a weapon', suit: 'a suit', lesson: 'a lesson', mend: 'a rest' } as const;

/** Today's road: what is known of it, who goes, and how the last week of them went. */
export function dayCard(
  kept: Kept,
  day: number,
  classId: ClassId,
  on: { turn: (to: ClassId) => void; go: () => void; back: () => void },
): Card {
  const had = walked(kept, day);
  const { region, find } = startOf(day);
  const say = (options: Intl.DateTimeFormatOptions, of = day): string =>
    dateOf(of).toLocaleDateString('en-US', options);
  const week = el('div', 'week');
  for (const one of daysTo(day, 7)) {
    const went = walked(kept, one);
    const cell = el(
      'div',
      `cell${went?.won ? ' won' : went ? '' : ' dark'}${one === day ? ' on' : ''}`,
    );
    cell.append(
      el('b', '', say({ weekday: 'narrow' }, one)),
      el('span', '', went ? (went.won ? 'Won' : `${went.step}/${STEPS}`) : ''),
    );
    cell.setAttribute(
      'aria-label',
      `${say({ weekday: 'long' }, one)}: ${
        went ? (went.won ? 'came back' : `got through ${went.step} of ${STEPS}`) : 'not walked'
      }`,
    );
    week.append(cell);
  }
  const tabs = el('div', 'tabs');
  for (const id of CLASS_IDS) {
    const tab = button(`tab${id === classId ? ' on' : ''}`, () => on.turn(id));
    tab.append(el('b', '', KIT[id].name));
    tabs.append(tab);
  }
  const told = had
    ? had.won
      ? `The ${KIT[had.classId].name.toLowerCase()} came back. There's a new road tomorrow.`
      : `The ${KIT[had.classId].name.toLowerCase()} got through ${had.step} of ${STEPS}. There's a new road tomorrow.`
    : `One road, all day, and one try at it. It starts at ${REGIONS[region].name.replace(/^The /, 'the ')}, with ${WANTED[find ?? 'mend']} to be had.`;
  return {
    title: "Today's road",
    kind: 'day',
    body: [
      el('p', '', say({ weekday: 'long', month: 'long', day: 'numeric' })),
      el('p', 'plain', told),
      ...(had ? [] : [tabs]),
      week,
      ...(kept.daily.walked > 0
        ? [el('p', 'plain', `${kept.daily.walked} walked, and back from ${kept.daily.won}.`)]
        : []),
    ],
    choices: [
      ...(had ? [] : [{ label: 'Go out', do: on.go }]),
      { label: 'Back', quiet: !had, do: on.back },
    ],
  };
}

/** The weapons over the bar: a row to a class, each hung once it has been carried. */
export const racks = (kept: Kept): { thing: Thing; hung: boolean }[][] =>
  CLASS_IDS.map((classId) =>
    everyFind(classId)
      .filter(({ kind }) => kind === 'arms')
      .map((thing) => ({ thing, hung: kept.book[thing.id] !== undefined })),
  );
