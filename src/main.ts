import { SoundBoard } from './audio/SoundBoard';
import type { CueId } from './audio/cues';
import { Hud, el, findIcon, skillIcon, type Card } from './page/hud';
import { Stick } from './page/input';
import { ALL, bookCard, dayCard, found, nightCard, racks } from './page/book';
import {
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
  type Kept,
} from './page/kept';
import { Phone, SIZE_MB, opens } from './page/phone';
import { InkView, sheetsFor, sheetsOf, standsOf, type Scene, type Waiting } from './ink/view';
import {
  DUNGEONS,
  NIGHTS,
  arrive,
  epitaph,
  findsAt,
  goOn,
  leavings,
  setOut,
  type Plaque,
} from './run/climb';
import { dayOf, setOutOn } from './run/daily';
import {
  NIGHT_GEAR,
  everyFind,
  findLine,
  findName,
  newHero,
  wearing,
  type Find,
  type Hero,
} from './run/gear';
import { CLASS_IDS, KIT, SLOTS, type LessonId, type SkillSlot } from './run/kit';
import { PLACES, layOut, type Layout } from './run/layouts';
import {
  CELLAR_STEP,
  REGIONS,
  REST_STEP,
  STEPS,
  comers,
  type RegionId,
  type Run,
  type Stop,
} from './run/road';
import type { FoeKind } from './run/foes';
import { Sim, type Foe, type SimEvent } from './run/sim';
import { dist } from './run/shapes';
import { TWISTS, TWIST_IDS } from './run/twists';
import {
  KNEW,
  NAMES,
  NEXT,
  SECRETS,
  SECRET_IDS,
  TAUNTS,
  TODAY,
  WAKING,
  WICK,
  talk,
  type Standing,
} from './run/words';
import type { Point } from './systems/MovementSystem';
import type { ClassId } from './types/ids';

/** The page: the inn, the road, the clock, the sounds, and the card at the end. */
const stage = document.getElementById('stage')!;
const kept = load();
const view = new InkView(stage);
const sound = new SoundBoard({ muted: kept.muted, volume: 0.75 });
const play = (cue: CueId): void => sound.play(cue);
const phone = new Phone();

/** The inn with nobody picked, the inn with somebody on their feet, or out there. */
let mode: 'inn' | 'door' | 'road' = 'inn';
let sim: Sim | null = null;
let run: Run | null = null;
let layout: Layout = layOut(PLACES.inn);
let ways: Stop[] = [];
let waiting: Waiting[] = [];
let hung: Scene['racks'] = [];
let queued: { slot: SkillSlot; until: number } | null = null;
let paused = false;
/** Whoever is on their feet is going out on today's road, and not one of their own. */
let daily = false;
let goer: ClassId | null = null;
let busy = false;
/** Counts every going anywhere, so a place that comes late to a page that has moved on is let drop. */
let going = 0;
let holdMs = 0;
let slowMs = 0;
let endIn = 0;
let clock = 0;
let teaching = '';
/** What Wick means to say once there is a moment to say it in. */
type Voice = 'wick' | 'person' | 'foe';
let pending: { who: string; line: string; as: Voice; at: number }[] = [];

const hud = new Hud(stage, { press: (slot) => press(slot), pause: () => pause() });
const stick = new Stick(stage, (at) => tap(at));
for (const name of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'])
  window.addEventListener(name, () => sound.unlock(), { capture: true, passive: true });

const say = (who: string, line: string, as: Voice, inMs = 0): void => {
  pending.push({ who, line, as, at: view.now + inMs });
};
const wick = (line: string, inMs = 0): void => say(NAMES.wick, line, 'wick', inMs);

/** Who is up a way on, for fetching what they are drawn from before anybody goes. */
const kindsAt = (stop: Stop, on: Run): FoeKind[] => {
  const marks = DUNGEONS[stop.region];
  if (marks) return [...new Set(Object.values(marks))];
  return stop.step === REST_STEP ? [] : comers(stop, on.night, on.twist).flat();
};

/** How dark it is by the time you get there. */
function darkness(stop: Stop): number {
  if (PLACES[stop.place].setting === 'underground') return 1;
  return [0, 0.14, 0.42, 1, 0.55, 0.6, 0.74, 0.86, 1][stop.step] ?? 0;
}

// --- The inn ------------------------------------------------------------------

function standing(): Standing {
  const heirloom = Object.values(kept.left)[0];
  return {
    runs: kept.runs,
    wins: kept.wins,
    best: kept.best,
    last: kept.last,
    heirloom: heirloom ? findName(heirloom) : null,
  };
}

/** Shuts the page's eyes, gets whatever a place is drawn from, and opens them on it. */
function travel(
  name: string,
  line: string,
  least: number,
  load: (told: (share: number) => void) => Promise<unknown>,
  there: () => void,
  then: () => void,
  kind = '',
): void {
  const mine = (going += 1);
  busy = true;
  stick.release();
  pending = [];
  hud.hush();
  hud.teach('');
  hud.footer();
  hud.shut();
  hud.drop(name, line, kind);
  const from = performance.now();
  const go = (): void => {
    load((share) => {
      if (mine === going) hud.loaded(share);
    }).then(
      () => {
        if (mine !== going) return;
        there();
        setTimeout(
          () => {
            if (mine !== going) return;
            hud.lift();
            busy = false;
            then();
          },
          Math.max(60, least - (performance.now() - from)),
        );
      },
      () => {
        if (mine === going)
          hud.trouble(() => {
            hud.drop(name, line, kind);
            go();
          });
      },
    );
  };
  // Two frames, so the dark is on the screen before the work that holds it up.
  requestAnimationFrame(() => requestAnimationFrame(go));
}

function inn(first = false): void {
  mode = 'inn';
  sim = null;
  run = null;
  ways = [];
  paused = daily = false;
  layout = layOut(PLACES.inn);
  const { x, y } = layout.start;
  waiting = CLASS_IDS.map((id, i) => ({
    x: x + (i - 1) * 132,
    y: y - 20,
    hero: newHero(id, kept.left[id] ?? null),
    won: kept.nights[id],
  }));
  hung = racks(kept);
  hud.playing(null);
  travel(
    first ? 'Nightfall' : 'The Wet Boot',
    first ? 'Candle Coast' : '',
    first ? 1300 : 420,
    (told) =>
      view.load(
        'inn',
        [
          'icons',
          ...layout.people.map((one) => one.id),
          ...waiting.flatMap((one) => standsOf(one.hero)),
        ],
        told,
      ),
    () => {
      view.enter(layout, 'inn', 0.62, layout.start);
      sound.enter('open');
      view.render(0, scene());
    },
    () => {
      innFoot();
      // Whoever goes, and wherever they come out: fetched while somebody is choosing.
      view.fetch(
        null,
        waiting.flatMap((one) => sheetsOf(one.hero)),
      );
    },
    first ? 'title' : '',
  );
}

function innFoot(): void {
  const nodes: HTMLElement[] = [el('p', '', 'Tap whoever goes. They get one life.')];
  const row = el('div', 'row');
  if (kept.runs === 0) {
    // Somewhere new, it may be: the Home Screen can't see what the browser kept.
    row.append(small('Played before?', () => void here()));
    nodes.push(row);
    return hud.footer(...nodes);
  }
  const book = small(`Book ${found(kept)}/${ALL}`, () => openBook());
  book.classList.toggle('new', kept.unread.length > 0);
  const today = small("Today's road", () => openDay());
  today.classList.add('today');
  today.classList.toggle('new', !walked(kept, dayOf(new Date())));
  row.append(
    today,
    book,
    small('The wall', wall),
    small('This phone', () => void here()),
  );
  nodes.push(row);
  hud.footer(...nodes);
}

/** The book, at the page of whoever has something new in it. */
function openBook(classId?: ClassId): void {
  const newest = CLASS_IDS.find((id) => everyFind(id).some((one) => kept.unread.includes(one.id)));
  const page = classId ?? newest ?? kept.wall.at(-1)?.classId ?? 'warrior';
  hud.show(
    bookCard(kept, page, {
      turn: (to) => {
        play('step');
        openBook(to);
      },
      tick: () => play('step'),
      back: () => {
        hud.shut();
        innFoot();
      },
    }),
  );
  // Read once it has been turned to.
  const here = new Set<string>(everyFind(page).map(({ id }) => id));
  kept.unread = kept.unread.filter((id) => !here.has(id));
  save(kept);
}

/** Today's road, with whoever was picked for it, or went last, ready to go. */
function openDay(classId: ClassId = goer ?? kept.wall.at(-1)?.classId ?? 'warrior'): void {
  goer = classId;
  hud.show(
    dayCard(kept, dayOf(new Date()), classId, {
      turn: (to) => {
        play('step');
        openDay(to);
      },
      go: () => {
        hud.shut();
        getUp(classId, true);
      },
      back: () => {
        hud.shut();
        innFoot();
      },
    }),
  );
}

/** Which night they go out on, once there is more to it than going. */
function choose(id: ClassId): void {
  hud.show(
    nightCard(kept, id, {
      tick: () => play('step'),
      go: () => {
        save(kept);
        hud.shut();
        getUp(id);
      },
      back: () => {
        save(kept);
        hud.shut();
      },
    }),
  );
}

function small(label: string, does: () => void): HTMLElement {
  const button = el('button', 'small', label);
  button.setAttribute('type', 'button');
  button.addEventListener('click', () => {
    play('step');
    does();
  });
  return button;
}

/** The names over the bar, the best of them first and then the last few. */
function wall(): void {
  const rank = (a: Plaque, b: Plaque): number =>
    Number(b.won) - Number(a.won) || b.night - a.night || b.step - a.step || a.ms - b.ms;
  const best = [...kept.wall].sort(rank).slice(0, 2);
  const rest = kept.wall
    .slice(-7)
    .reverse()
    .filter((one) => !best.includes(one))
    .slice(0, 5);
  const row = (one: Plaque): HTMLElement => {
    const node = el('div', `plaque${one.won ? ' won' : ''}`);
    node.append(
      el('b', '', KIT[one.classId].name),
      el('span', '', one.won ? `Came back, ${time(one.ms)}` : one.where),
      el(
        'em',
        '',
        one.won
          ? one.twist
            ? TWISTS[one.twist].name
            : one.daily
              ? "The day's road"
              : one.night
                ? `Night ${one.night + 1}`
                : one.arms
          : one.by,
      ),
    );
    return node;
  };
  const body = [...best.map(row), ...(rest.length ? [el('hr')] : []), ...rest.map(row)];
  hud.show({
    title: 'The wall',
    body,
    note: `${kept.runs} went. ${kept.wins} came back. ${kept.secrets.length} of ${SECRET_IDS.length} hidden things found.`,
    choices: [{ label: 'Back', do: () => hud.shut() }],
  });
}

/** What is kept on this phone: the game itself, and how far anybody has got. */
async function here(note = ''): Promise<void> {
  const shell = await opens();
  const { state } = phone;
  const how = (): string => {
    const count = `${phone.have} of ${phone.all}`;
    return {
      off: 'This browser can’t keep the game, so it needs a signal.',
      some: `To play with no signal, keep the whole game here. It takes about ${SIZE_MB} MB.`,
      going: `Keeping the pictures here: ${count}. You can play while it does.`,
      stopped: `It has ${count} pictures, and goes on when there is a signal.`,
      full: `It has ${count} pictures, and there is no room here for the rest.`,
      all: shell
        ? 'The whole game is here. It plays with no signal.'
        : 'All the pictures are here. Open it once more with a signal, and it will play without one.',
    }[state];
  };
  const line = el('p', 'plain', how());
  const old = before();
  // Only the words change while it counts, so a thumb on its way to a button still finds it there.
  phone.changed = () => {
    if (phone.state === state) line.textContent = how();
    else void here(note);
  };
  hud.show({
    title: 'This phone',
    body: [line],
    lines: tally(kept),
    ...(note ? { note } : {}),
    choices: [
      ...(state === 'some' || state === 'stopped' || state === 'full'
        ? [{ label: 'Keep the game here', do: () => void phone.keep() }]
        : []),
      { label: 'Copy my progress', quiet: true, do: () => void copied() },
      { label: 'Bring progress here', quiet: true, do: () => bringing() },
      ...(old ? [{ label: 'Put back what was here', quiet: true, do: () => swapping(old) }] : []),
      ...(kept.runs > 0
        ? [{ label: 'Start over', quiet: true, half: true, do: () => startingOver() }]
        : []),
      {
        label: 'Back',
        quiet: true,
        half: kept.runs > 0,
        do: () => {
          phone.changed = () => undefined;
          hud.shut();
        },
      },
    ],
  });
}

/** How far somebody has got, in three lines. */
const tally = (of: Kept): [string, string][] => [
  ['Runs', String(of.runs)],
  ['Came back', String(of.wins)],
  ['In the book', `${found(of)} of ${ALL}`],
];

async function copied(): Promise<void> {
  const text = carry(kept);
  phone.changed = () => undefined;
  try {
    await navigator.clipboard.writeText(text);
    await here('Copied. In the other place, tap “Bring progress here” and paste it.');
  } catch {
    // Not allowed to: it is there to be copied by hand.
    const box = pasting(text);
    hud.show({
      title: 'Copy my progress',
      body: [el('p', 'plain', 'Copy all of this, and paste it in the other place.'), box],
      choices: [{ label: 'Back', quiet: true, do: () => void here() }],
    });
    box.select();
  }
}

function pasting(text = ''): HTMLTextAreaElement {
  const box = el('textarea') as HTMLTextAreaElement;
  box.value = text;
  box.rows = 4;
  box.spellcheck = false;
  box.autocapitalize = 'off';
  box.setAttribute('aria-label', 'Progress');
  return box;
}

function bringing(note = '', text = ''): void {
  phone.changed = () => undefined;
  const box = pasting(text);
  hud.show({
    title: 'Bring progress here',
    body: [
      el('p', 'plain', 'Where you played before, tap “This phone”, then “Copy my progress”.'),
      box,
    ],
    ...(note ? { note } : {}),
    choices: [
      {
        label: 'Paste it',
        do: () =>
          void (async () => {
            const given = box.value || (await navigator.clipboard.readText().catch(() => ''));
            const got = read(given);
            if (got) return swapping(got);
            bringing(
              given
                ? 'That isn’t all of it. Copy it again.'
                : 'Paste it in the box, then tap again.',
              given,
            );
          })(),
      },
      { label: 'Back', quiet: true, do: () => void here() },
    ],
  });
}

/** One for the other, having seen both. What was here is put by, so it can be undone. */
function swapping(got: Kept): void {
  phone.changed = () => undefined;
  hud.show({
    title: 'Use this instead?',
    lines: tally(got),
    note: `What is here now has ${runs(kept)}, and ${found(kept)} in the book. It is put by, in case you want it back.`,
    choices: [
      { label: 'Use it', do: () => swap(got) },
      { label: 'Leave it as it is', quiet: true, do: () => void here() },
    ],
  });
}

const runs = (of: Kept): string => `${of.runs} ${of.runs === 1 ? 'run' : 'runs'}`;

function swap(got: Kept): void {
  try {
    bring(got);
    location.reload();
  } catch {
    void here('This phone wouldn’t keep it. Nothing has changed.');
  }
}

/** The first night again, as if nobody had ever gone. What was here is put by, as above. */
function startingOver(): void {
  phone.changed = () => undefined;
  const old = before();
  hud.show({
    title: 'Start over?',
    lines: tally(kept),
    note: `The book, the wall and the nights start again from nothing. What is here now is put by, and this page can put it back.${
      old && old.runs > 0 ? ` It takes the place of the ${runs(old)} put by before.` : ''
    }`,
    choices: [
      { label: 'Start over', do: () => swap({ ...fresh(), muted: kept.muted }) },
      { label: 'Leave it as it is', quiet: true, do: () => void here() },
    ],
  });
}

/** Somebody gets up from the fire. They can talk to whoever is in, and walk out of the door. */
function getUp(id: ClassId, today = false): void {
  const one = waiting.find((w) => w.hero.classId === id);
  if (!one || busy) return;
  mode = 'door';
  daily = today;
  // The day's road is walked in what a class owns, and what is on the peg stays there.
  if (daily) one.hero = newHero(id);
  waiting = waiting.filter((w) => w !== one);
  sim = new Sim({
    layout,
    hero: one.hero,
    depth: 0,
    night: 0,
    rng: Math.random,
    lots: [],
    finds: [],
    peaceful: true,
  });
  sim.player.x = one.x;
  sim.player.y = one.y;
  hud.playing(sim);
  hud.footer();
  void view.want(sheetsOf(one.hero));
  play('chime');
  wick(
    daily
      ? TODAY[kept.daily.walked % TODAY.length]!
      : kept.runs === 0
        ? WAKING
        : NEXT[(kept.runs - 1) % NEXT.length]!,
    500,
  );
}

function out(id: ClassId): void {
  const won = kept.nights[id];
  if (daily) {
    const day = dayOf(new Date());
    if (walked(kept, day)) return inn();
    run = setOutOn(day, id, won);
    setOff(kept, run);
  } else {
    const left = kept.left[id] ?? null;
    delete kept.left[id];
    run = setOut(
      id,
      (Math.random() * 2 ** 32) >>> 0,
      Math.min(kept.pick[id], won),
      left,
      won,
      kept.twist[id],
    );
  }
  kept.runs += 1;
  for (const thing of wearing(run.hero)) wear(kept, run, thing.id);
  go();
}

// --- The road -----------------------------------------------------------------

/** Builds the place the run has got to, behind a curtain with its name on. */
function go(resumed = false): void {
  const going = run!;
  mode = 'road';
  waiting = [];
  kept.run = JSON.parse(JSON.stringify(going)) as Run;
  reached(kept, going, false);
  save(kept);
  const { region, step, place } = going.stop;
  const finds = findsAt(going).flatMap((find) =>
    find.kind === 'arms' || find.kind === 'suit' ? [find.id] : [],
  );
  const next = arrive(going);
  sim = null;
  travel(
    REGIONS[region].name,
    step === REST_STEP
      ? 'Half way. Nobody here wants to kill you.'
      : step === STEPS - 1
        ? 'The last of it'
        : step === CELLAR_STEP
          ? region === 'grotto'
            ? 'Keep to the rock when the tide comes in'
            : 'Whoever runs the road is down here'
          : step === 0 && going.day
            ? "Today's road, and one try at it"
            : '',
    step === CELLAR_STEP || step === REST_STEP || step === STEPS - 1 ? 1100 : 620,
    (told) =>
      view.load(
        place,
        [
          'icons',
          ...next.layout.people.map((one) => one.id),
          ...sheetsOf(going.hero),
          ...sheetsFor(next.sim.kinds),
        ],
        told,
      ),
    () => {
      sim = next.sim;
      layout = next.layout;
      ways = next.ways;
      queued = null;
      holdMs = slowMs = endIn = 0;
      const { setting } = PLACES[place];
      view.enter(layout, place, darkness(going.stop), layout.start);
      sound.enter(setting);
      hud.playing(sim, step);
      hud.draw(sim, 0);
      view.render(0, scene());
      kept.best = Math.max(kept.best, step);
    },
    () => {
      if (resumed) pause();
      else greet(region);
      // What may be put on here, and what is up each of the ways on.
      view.fetch(null, finds);
      for (const way of ways) view.fetch(way.place, sheetsFor(kindsAt(way, going)));
    },
  );
}

function greet(region: RegionId): void {
  const been = kept.visits[region] ?? 0;
  kept.visits[region] = been + 1;
  const line = WICK[region][been];
  if (line) wick(line, 700);
}

function tap(at: Point): void {
  if (busy || paused || hud.showing) return;
  const box = stage.getBoundingClientRect();
  const spot = view.camera.toWorld(at.x - box.left, at.y - box.top);
  if (mode === 'inn') {
    // The whole figure is the target, words and all, not the pixel under its feet.
    const near = waiting
      .map((one) => ({ one, off: Math.hypot(one.x - spot.x, (one.y - 26 - spot.y) * 0.52) }))
      .sort((a, b) => a.off - b.off)[0];
    if (near && near.off < 76) {
      const id = near.one.hero.classId;
      return kept.runs === 0 ? getUp(id) : choose(id);
    }
    const person = layout.people
      .map((one) => ({ one, off: Math.hypot(one.x - spot.x, (one.y - 60 - spot.y) * 0.8) }))
      .sort((a, b) => a.off - b.off)[0];
    if (person && person.off < 80) chat(person.one.id);
    return;
  }
  if (!sim) return;
  const foe = sim.foes
    .filter((f) => f.reachable)
    .map((f) => ({ f, off: Math.hypot(f.x - spot.x, (f.y - 50 - spot.y) * 0.75) }))
    .sort((a, b) => a.off - b.off)[0];
  if (foe && foe.off < 56 + foe.f.half) sim.target = foe.f;
}

function chat(id: Layout['people'][number]['id']): void {
  const asked = kept.asked[id] ?? 0;
  kept.asked[id] = asked + 1;
  save(kept);
  play('step');
  hud.say(NAMES[id], talk(id, standing(), asked));
}

/** Whoever is near enough to be spoken to, when there is nothing worse going on. */
function company(): Layout['people'][number] | null {
  if (!sim || !sim.quiet) return null;
  return layout.people.find((one) => dist(one, sim!.player) < 116) ?? null;
}

function press(slot: SkillSlot): void {
  if (!sim || sim.over || paused || busy) return;
  if (slot === 'main') {
    if (sim.underfoot && sim.quiet) {
      const find = sim.takeFind();
      if (find && find.kind !== 'mend' && run) wear(kept, run, find.id);
      hud.dress(sim);
      learn('take');
      return;
    }
    const near = company();
    if (near) return chat(near.id);
  }
  if (sim.peaceful && slot !== 'heal') return;
  learn('press');
  if (sim.press(slot)) {
    if (slot === 'heal') learn('heal');
    queued = null;
    return;
  }
  // A press a moment early is kept a moment, rather than thrown away. One that was
  // ready and had nobody to land on has been answered already.
  const { cooling, skill } = sim.skillState(slot);
  if (sim.player.casting || (cooling > 0 && cooling * skill.cooldownMs < 380))
    queued = { slot, until: sim.now + 420 };
}

const KEYS: Readonly<Record<string, SkillSlot>> = {
  Space: 'main',
  KeyJ: 'main',
  KeyE: 'main',
  Digit1: 'main',
  KeyK: 'power',
  Digit2: 'power',
  KeyL: 'buff',
  Digit3: 'buff',
  KeyH: 'heal',
  Digit4: 'heal',
};
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const slot = KEYS[event.code];
  if (slot && !hud.showing) {
    event.preventDefault();
    press(slot);
  }
  if (event.code === 'Escape') {
    if (paused) resume();
    else pause();
  }
});

// --- Putting it down ------------------------------------------------------------

function carried(art: HTMLElement, name: string, line: string): HTMLElement {
  const node = el('div', 'carried');
  const words = el('div');
  words.append(el('b', '', name));
  if (line) words.append(el('span', '', line));
  node.append(art, words);
  return node;
}

function carrying(hero: Hero): HTMLElement[] {
  const things: Find[] = [
    { kind: 'arms', ...hero.arms },
    { kind: 'suit', ...hero.suit },
    ...Object.values(hero.lessons)
      .filter((id): id is LessonId => id !== undefined)
      .map((id): Find => ({ kind: 'lesson', id, tier: 0 })),
  ];
  return things.map((find) => carried(findIcon(find), findName(find), findLine(find)));
}

/** What is under the right thumb, and what each of them does. */
const buttons = (of: Sim): HTMLElement[] =>
  SLOTS.map((slot) => {
    const { skill } = of.skillState(slot);
    return carried(skillIcon(skill), skill.name, skill.line);
  });

function pause(): void {
  if (!sim || sim.over || busy || mode === 'inn' || hud.showing) return;
  paused = true;
  stick.release();
  const where = mode === 'road' && run ? REGIONS[run.stop.region].name : 'The Wet Boot';
  const card = (sure: boolean): Card => ({
    title: where,
    body: carrying(sim!.hero),
    ...(sure && run?.day ? { note: "This is the only try at that day's road." } : {}),
    choices: [
      { label: 'Go on', do: resume },
      {
        label: 'The buttons',
        quiet: true,
        half: true,
        do: () =>
          hud.show({
            title: KIT[sim!.hero.classId].name,
            body: buttons(sim!),
            choices: [{ label: 'Back', do: () => hud.show(card(false)) }],
          }),
      },
      {
        label: kept.muted ? 'Sound is off' : 'Sound is on',
        quiet: true,
        half: true,
        do: () => {
          kept.muted = !kept.muted;
          save(kept);
          sound.configure({ muted: kept.muted, volume: 0.75 });
          hud.show(card(false));
        },
      },
      {
        label:
          mode === 'door'
            ? 'Sit back down'
            : sure
              ? 'Tap again to end this run'
              : 'Give up this run',
        quiet: true,
        do: () => {
          if (mode === 'door') {
            hud.shut();
            inn();
          } else if (sure) giveUp();
          else hud.show(card(true));
        },
      },
    ],
  });
  hud.show(card(false));
}
function resume(): void {
  paused = false;
  hud.shut();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});

function giveUp(): void {
  paused = false;
  if (!sim || !run) return inn();
  sim.killer = 'Turned back';
  ended(sim, run);
}

// --- Teaching, a line at a time and once each -------------------------------------

const known = (what: string): boolean => kept.learned.includes(what);
function learn(what: string): void {
  if (known(what)) return;
  kept.learned.push(what);
  save(kept);
}

function lesson(now: Sim): string {
  const moving = stick.vector.x !== 0 || stick.vector.y !== 0;
  if (!known('walk')) {
    if (moving && now.now > 900) learn('walk');
    return 'Drag on the left to walk.';
  }
  if (mode === 'door') return known('door') ? '' : 'The door is at the bottom.';
  learn('door');
  if (now.tide && !known('tide')) {
    if (now.tide.state === 'out' && now.now > 30_000) learn('tide');
    if (now.tide.state === 'coming') return 'The tide is coming. Get up on the rock.';
  }
  if (now.dangers.length > 0 && !known('step')) return 'Get off the red before it fills.';
  if (now.player.dodged > 0) learn('step');
  if (!known('heal') && now.hero.heals > 0 && now.hero.hp < now.player.stats.maxHp * 0.55)
    return `Tap ${now.skillState('heal').skill.tag} to heal. You have ${now.hero.heals}.`;
  if (now.foes.some((foe) => foe.awake)) {
    const { classId } = now.hero;
    if (KIT[classId].standToStrike && !known(`stand-${classId}`)) {
      if (now.player.dealt > 220) learn(`stand-${classId}`);
      return classId === 'wizard'
        ? 'Stand still and the staff casts by itself.'
        : 'Stand still and the bow shoots by itself.';
    }
    if (!known('press')) return 'Any button finds the nearest enemy.';
    return '';
  }
  if (now.cleared && !now.peaceful) {
    if (now.finds.length > 0 && !known('take'))
      return now.finds.length > 1
        ? 'Stand by one and press Take. The rest stays here.'
        : 'Stand by it and press Take.';
    if (now.finds.length === 0 && ways.length > 1 && !known('ways'))
      return 'Two ways on. The signs say what is up each.';
  }
  return '';
}

// --- The moments ------------------------------------------------------------------

function hear(events: readonly SimEvent[], now: Sim): void {
  for (const event of events) {
    switch (event.kind) {
      case 'swing':
        play('swing');
        break;
      case 'shot':
        play('twang');
        break;
      case 'bolt':
        play('bolt');
        break;
      case 'thrown':
        play('twang');
        break;
      case 'hit':
        if (event.foe) {
          play(event.shell ? 'block' : event.crit || event.heavy ? 'crit' : 'hit');
          if (event.heavy) holdMs = Math.max(holdMs, event.crit ? 80 : 50);
        } else if (event.amount > event.absorbed) {
          play('hurt');
          if (event.heavy) holdMs = Math.max(holdMs, 90);
        } else play('block');
        break;
      case 'wind-up':
        play('wind-up');
        break;
      case 'land':
        play('slam');
        break;
      case 'burst':
        if (event.r > 80) play('slam');
        break;
      case 'heal':
        if (event.amount > 8) play('heal');
        break;
      case 'sack':
        play('coin');
        break;
      case 'arrive':
        if (event.first) play('horn');
        break;
      case 'splash':
        play('step');
        break;
      case 'met':
        taunt(event.foe);
        break;
      case 'stage':
        play('temper');
        holdMs = 140;
        taunt(event.by);
        break;
      case 'tide':
        if (event.state === 'coming') play('swell');
        if (event.state === 'in') play('wave');
        break;
      case 'seal':
        play('seal');
        if (event.shut) play('temper');
        break;
      case 'clear':
        play('chime');
        break;
      case 'took':
        play('level-up');
        break;
      case 'death':
        play(event.foe ? 'mob-death' : 'player-death');
        if (!event.foe || event.foe.row.boss) slowMs = 900;
        else if (event.foe.row.big) slowMs = 350;
        if (event.foe?.row.big) {
          pending = pending.filter((line) => line.as !== 'foe');
          hud.hush();
        }
        break;
      case 'leave':
        left(event.index);
        return;
      case 'end':
        endIn = event.won ? 2300 : 1500;
        hud.teach('');
        // Not a moment that closing the page gets anybody out of.
        kept.run = null;
        if (run) reached(kept, run, event.won);
        save(kept);
        if (event.won) play('level-up');
        break;
      default:
        break;
    }
  }
  if (now.over) hud.context('', now);
}

function taunt(foe: Foe): void {
  const line = TAUNTS[foe.kind]?.[foe.stage - 1];
  if (line) say(foe.row.name, line, 'foe');
}

function left(index: 0 | 1): void {
  if (!sim || busy) return;
  if (mode === 'door') return out(sim.hero.classId);
  const way = ways[index] ?? ways[0];
  if (!way || !run) return;
  if (ways.length > 1) learn('ways');
  goOn(run, sim, way);
  play('step');
  go();
}

/** Small things nobody pointed out. */
function lookAbout(now: Sim): void {
  const { secret } = layout;
  if (!secret || kept.secrets.includes(secret.id) || dist(secret, now.player) > 92 || !now.quiet)
    return;
  kept.secrets.push(secret.id);
  if (mode === 'road') now.hero.heals += 1;
  save(kept);
  play('chime');
  view.hear(
    [
      {
        kind: 'say',
        at: { x: now.player.x, y: now.player.y },
        text: mode === 'road' ? `Found: +1 ${KIT[now.hero.classId].skills.heal.name}` : 'Found',
        tone: 'reward',
      },
    ],
    now,
  );
  hud.hush();
  pending = [];
  wick(SECRETS[secret.id].line);
}

const lower = (line: string): string => line[0]!.toLowerCase() + line.slice(1);

function time(ms: number): string {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** The run is over: its line goes on the wall, and one thing it had on goes on a peg. */
function ended(over: Sim, was: Run): void {
  const { classId } = was.hero;
  const stone = epitaph(was, over, Date.now());
  const before = kept.wall.filter((one) => one.classId === classId);
  const furthest = Math.max(-1, ...before.map((one) => one.step));
  kept.wall.push(stone);
  kept.last = stone.won ? 'won' : 'fell';
  kept.run = null;
  let told = '';
  const things: Find[] = leavings(was);
  // A day's road took nothing off the peg, so what is there stays unless something is put over it.
  const held = kept.left[classId];
  if (was.day && held) {
    const same = things.findIndex((one) => findName(one) === findName(held));
    if (same >= 0) things.splice(same, 1);
    things.unshift(held);
  }
  if (stone.won) {
    kept.wins += 1;
    for (const { id } of wearing(was.hero)) kept.book[id]!.won += 1;
    if (was.twist && !kept.twists[classId].includes(was.twist)) {
      kept.twists[classId].push(was.twist);
      told = `${TWISTS[was.twist].name} is won. ${kept.twists[classId].length} of ${TWIST_IDS.length} twists for a ${KIT[classId].name.toLowerCase()}.`;
    }
    const twisted = told;
    if (win(kept, classId, was.night)) {
      // What the night was for goes on the peg first, so it can be tried at once.
      const prize = NIGHT_GEAR[classId][was.night]!;
      things.unshift(prize);
      const next = was.night + 1;
      told = `Night ${next} is won, and there's a new ${prize.kind === 'arms' ? 'weapon' : prize.kind} on the road. ${
        next < NIGHTS.length
          ? `Night ${next + 1}: ${lower(NIGHTS[next]!)}.`
          : `That's every night a ${KIT[classId].name.toLowerCase()} has.`
      }${twisted ? ` ${twisted}` : ''}`;
    }
  }
  let chosen = 0;
  const leave = (): void => {
    const thing = things[chosen];
    if (thing) kept.left[classId] = thing;
    save(kept);
  };
  leave();
  const pegs = el('div', 'pegs');
  const said = el('span', 'peg-line');
  const show = (): void => {
    [...pegs.children].forEach((peg, i) => peg.classList.toggle('on', i === chosen));
    said.replaceChildren(
      el('b', '', findName(things[chosen]!)),
      document.createTextNode(` ${findLine(things[chosen]!)}`),
    );
  };
  things.forEach((thing, i) => {
    const peg = el('button', 'peg');
    peg.setAttribute('type', 'button');
    peg.setAttribute('aria-label', findName(thing));
    peg.append(findIcon(thing));
    peg.addEventListener('click', () => {
      chosen = i;
      play('step');
      leave();
      show();
    });
    pegs.append(peg);
  });
  const body: HTMLElement[] = [];
  if (things.length > 0) {
    show();
    body.push(
      el('p', 'plain', `Leave one thing for the next ${KIT[classId].name.toLowerCase()}:`),
      pegs,
      said,
    );
  }
  const met =
    was.stop.step === STEPS - 1 && over.boss && over.met && !stone.won
      ? `${Math.ceil((over.boss.hp / over.boss.maxHp) * 100)}% left`
      : '';
  hud.show({
    title: stone.won
      ? 'The king is down.'
      : stone.by === 'Turned back'
        ? 'You turned back.'
        : `You fell at ${stone.where.replace(/^The /, 'the ')}.`,
    lines: [
      ['Time', time(stone.ms)],
      ...(stone.won || stone.by === 'Turned back' ? [] : [['To', stone.by] as const]),
      ...(met ? [['The king', met] as const] : []),
      ['Put down', String(stone.felled)],
      ['Stepped clear', `${was.dodged} of ${was.dodged + was.caught}`],
      [
        'The book',
        `${found(kept)} of ${ALL}${kept.unread.length ? `, ${kept.unread.length} new` : ''}`,
      ],
    ],
    note:
      (was.day ? `${told ? `${told} ` : ''}There's a new road tomorrow.` : told) ||
      (stone.step > furthest && before.length > 0
        ? `Further than any ${KIT[classId].name.toLowerCase()} yet.`
        : ''),
    body,
    choices: [
      ...(was.day ? [] : [{ label: 'Go again', do: () => out(classId) }]),
      { label: 'Back to the inn', quiet: !was.day, do: () => inn() },
    ],
  });
  if (stone.won) wick(KNEW[Math.min(kept.wins - 1, KNEW.length - 1)]!);
}

// --- The clock ----------------------------------------------------------------------

function frame(at: number): void {
  requestAnimationFrame(frame);
  const real = at - clock;
  clock = at;
  view.measure(real);
  advance(Math.min(50, Math.max(0, real)));
}

/** One frame of `ms`. The page's own clock calls it, and so can a test, which need not have each one drawn. */
function advance(ms: number, drawn = true): void {
  if (!paused && !busy) step(ms);
  const now = pending.findIndex((line) => line.at <= view.now);
  if (now >= 0 && !busy) {
    const [line] = pending.splice(now, 1);
    hud.say(line!.who, line!.line, line!.as);
  }
  if (paused) return;
  if (drawn) view.render(ms, scene());
  else view.now += ms;
}

function scene(): Scene {
  return {
    sim,
    ways,
    waiting,
    racks: mode === 'road' ? [] : hung,
    asking: mode === 'inn' ? null : company(),
  };
}

function step(ms: number): void {
  let left = ms;
  if (holdMs > 0) {
    holdMs -= ms;
    left = 0;
  } else if (slowMs > 0) {
    slowMs -= ms;
    left = ms * 0.3;
  }
  const at = sim;
  if (!at) return;
  if (queued && left > 0) {
    const { slot, until } = queued;
    if (until < at.now) queued = null;
    // Tried the once it can be, or it would say why not sixty times a second.
    else if (!at.player.casting && at.skillState(slot).cooling === 0) {
      queued = null;
      if (at.press(slot) && slot === 'heal') learn('heal');
    }
  }
  // Never more than a sixtieth at once, so a slow phone plays the same fight.
  for (; left > 0 && !busy; left -= 17) {
    const events = at.update(Math.min(17, left), stick.vector);
    view.hear(events, at);
    hear(events, at);
  }
  if (busy) return;
  hud.draw(at, ms);
  const { underfoot } = at;
  hud.look(at.quiet ? (underfoot?.find ?? null) : null, at);
  hud.context(at.over ? '' : underfoot && at.quiet ? 'Take' : company() ? 'Talk' : '', at);
  lookAbout(at);
  const line = at.over ? '' : lesson(at);
  if (line !== teaching) {
    teaching = line;
    hud.teach(line);
  }
  if (at.over && endIn > 0) {
    endIn -= ms;
    if (endIn <= 0 && run) ended(at, run);
  }
}

new ResizeObserver(() => {
  view.resize();
  // Unfolded or turned round with it put down, there is no next frame to draw it again.
  if (paused) view.render(0, scene());
}).observe(stage);
document.getElementById('wait')?.remove();
if (kept.run) {
  run = kept.run;
  go(true);
} else inn(true);

// Only the built game: a dev server's files are new each time they are asked for.
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js').catch(() => undefined);
void phone.start(import.meta.env.PROD && Phone.home);
window.addEventListener('online', () => phone.again());
requestAnimationFrame((at) => {
  clock = at;
  requestAnimationFrame(frame);
});

/**
 * For a check at a desk (`scripts/smoke.mjs`): any step of the road as anyone,
 * and the clock by hand. Not in what is built.
 */
const desk = {
  kept,
  /** Whether somewhere is still being got ready. */
  get busy(): boolean {
    return busy;
  },
  inn,
  press,
  /** A while of it at once, with a picture four times a second. */
  pass(ms: number): void {
    for (let k = 0; k * 16 < ms; k += 1) advance(16, k % 15 === 0);
  },
  get sim(): Sim | null {
    return sim;
  },
  get ways(): Stop[] {
    return ways;
  },
  get run(): Run | null {
    return run;
  },
  /** Stands `id` at a step, dressed as if they had got there. */
  at(
    id: ClassId,
    to: Partial<Stop> & Pick<Stop, 'step' | 'region' | 'place'>,
    dress?: (hero: Hero) => void,
  ): void {
    run = setOut(id, 7, 0, null, kept.nights[id]);
    run.stop = { hard: false, find: 'arms', ...to };
    run.been = [to.place];
    dress?.(run.hero);
    go();
  },
};
export type Desk = typeof desk;
if (import.meta.env.DEV) Object.assign(window, { boomer: desk });
