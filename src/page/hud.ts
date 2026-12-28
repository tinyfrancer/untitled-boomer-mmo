import { SKILLS, findIcon, skillIcon, svg } from '../ink/icons';
import { findChange, findLine, findName, type Find } from '../run/gear';
import { SLOTS, type SkillSlot } from '../run/kit';
import { BARROW_STEP, CELLAR_STEP, REST_STEP, STEPS } from '../run/road';
import type { Sim } from '../run/sim';

/**
 * The little the page puts over the world: four buttons, your health, a named
 * one's, what somebody just said, and a card when there is something to decide.
 */
export function el(tag: string, className = '', text = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export { findIcon, skillIcon };

export interface Choice {
  label: string;
  quiet?: boolean;
  /** Shares its line with the next one, or the one before. */
  half?: boolean;
  do: () => void;
}
export interface Card {
  title: string;
  /** What it is laid out as, where that isn't a column of words. */
  kind?: string;
  /** Pairs, a name and a value. */
  lines?: readonly (readonly [string, string])[];
  body?: readonly HTMLElement[];
  note?: string;
  choices: readonly Choice[];
}

interface Pad {
  root: HTMLElement;
  icon: HTMLElement;
  sweep: HTMLElement;
  count: HTMLElement;
  tag: HTMLElement;
  was: string;
}

export class Hud {
  private readonly buttons = new Map<SkillSlot, Pad>();
  private readonly pads = el('div', 'pads');
  private readonly hp = el('div', 'hp');
  private readonly hpFill = el('i');
  private readonly hpText = el('b');
  private readonly named = el('div', 'boss');
  private readonly namedFill = el('i');
  private readonly namedName = el('b');
  private readonly road = el('div', 'road');
  private readonly low = el('div', 'low');
  private readonly spoken = el('p', 'spoken');
  private readonly hint = el('p', 'hint');
  private readonly found = el('div', 'found');
  private readonly card = el('div', 'card');
  private readonly curtain = el('div', 'curtain');
  private readonly stop = el('button', 'stop');
  private readonly foot = el('div', 'foot');
  private loadBar: HTMLElement | null = null;
  private near: Find | null = null;
  private prompt = '';
  private spokenFor = 0;

  constructor(stage: HTMLElement, on: { press: (slot: SkillSlot) => void; pause: () => void }) {
    for (const slot of SLOTS) {
      const root = el('button', `pad ${slot}`);
      root.setAttribute('type', 'button');
      const parts: Pad = {
        root,
        icon: el('span', 'icon'),
        sweep: el('span', 'sweep'),
        count: el('span', 'count'),
        tag: el('span', 'tag'),
        was: '',
      };
      root.append(parts.icon, parts.sweep, parts.count, parts.tag);
      // On the way down, not the way up: a button that waits for the thumb to
      // leave is a tenth of a second late every time.
      root.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        root.classList.add('held');
        on.press(slot);
      });
      for (const name of ['pointerup', 'pointercancel', 'pointerleave'])
        root.addEventListener(name, () => root.classList.remove('held'));
      this.buttons.set(slot, parts);
      this.pads.append(root);
    }
    this.hp.append(this.hpFill, this.hpText);
    this.named.append(this.namedName, this.namedFill, el('s', 'one'), el('s', 'two'));
    this.stop.setAttribute('type', 'button');
    this.stop.setAttribute('aria-label', 'Pause');
    this.stop.innerHTML =
      '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M6 4h5v18H6zM15 4h5v18h-5z" fill="#f3ead2" stroke="#0b0d1c" stroke-width="2"/></svg>';
    this.stop.addEventListener('click', on.pause);
    for (let step = 0; step < STEPS; step += 1)
      this.road.append(
        el(
          'i',
          step === CELLAR_STEP || step === BARROW_STEP ? 'big' : step === REST_STEP ? 'rest' : '',
        ),
      );
    this.low.append(this.hint, this.spoken);
    stage.append(
      this.pads,
      this.hp,
      this.named,
      this.road,
      this.found,
      this.low,
      this.stop,
      this.foot,
      this.card,
      this.curtain,
    );
  }

  /** Dresses the buttons for whoever has gone, or puts it all away. */
  playing(sim: Sim | null, step = -1): void {
    document.body.classList.toggle('playing', sim !== null);
    document.body.classList.toggle('peace', sim?.peaceful ?? true);
    this.road.classList.toggle('up', step >= 0);
    [...this.road.children].forEach((pip, i) => {
      pip.classList.toggle('done', i < step);
      pip.classList.toggle('here', i === step);
    });
    this.shut();
    this.prompt = '';
    this.near = null;
    this.found.classList.remove('up');
    if (sim) this.dress(sim);
  }

  dress(sim: Sim): void {
    for (const slot of SLOTS) {
      const { skill } = sim.skillState(slot);
      const parts = this.buttons.get(slot)!;
      parts.icon.innerHTML = svg(SKILLS[skill.icon]);
      parts.tag.textContent = skill.tag;
      parts.root.setAttribute('aria-label', skill.name);
      parts.was = '';
    }
  }

  draw(sim: Sim, ms: number): void {
    const p = sim.player;
    this.hpFill.style.transform = `scaleX(${sim.hero.hp / p.stats.maxHp})`;
    const words = `${Math.ceil(sim.hero.hp)} / ${p.stats.maxHp}`;
    if (this.hpText.textContent !== words) this.hpText.textContent = words;
    const { named } = sim;
    this.named.classList.toggle('up', named !== null);
    if (named) {
      this.namedFill.style.transform = `scaleX(${named.hp / named.maxHp})`;
      if (this.namedName.textContent !== named.row.name)
        this.namedName.textContent = named.row.name;
      this.named.classList.toggle('staged', named.row.boss ?? false);
    }
    for (const slot of SLOTS) {
      const parts = this.buttons.get(slot)!;
      const { cooling, left, ready } = sim.skillState(slot);
      const step = Math.ceil(cooling * 40) / 40;
      const now = `${step}|${left}|${ready}`;
      if (now === parts.was) continue;
      if (parts.was && ready && !parts.was.endsWith('true')) {
        parts.root.classList.remove('back');
        void parts.root.offsetWidth;
        parts.root.classList.add('back');
      }
      parts.was = now;
      parts.sweep.style.setProperty('--left', `${step * 360}deg`);
      parts.root.classList.toggle('off', !ready);
      parts.count.textContent = left === null ? '' : String(left);
    }
    if (this.spokenFor > 0) {
      this.spokenFor -= ms;
      if (this.spokenFor <= 0) this.spoken.classList.remove('up');
    }
  }

  /** What the big button does just now, when it isn't a blow. */
  context(word: string, sim: Sim): void {
    if (word === this.prompt) return;
    this.prompt = word;
    const { root, tag } = this.buttons.get('main')!;
    root.classList.toggle('prompt', word !== '');
    tag.textContent = word || sim.skillState('main').skill.tag;
  }

  /** What is underfoot, and what it would change. */
  look(find: Find | null, sim: Sim): void {
    if (find === this.near) return;
    this.near = find;
    this.found.classList.toggle('up', find !== null);
    if (!find) return;
    const words = el('div');
    words.append(el('b', '', findName(find)), el('span', '', findLine(find)));
    const change = findChange(sim.hero, find);
    if (change) words.append(el('em', '', change));
    this.found.replaceChildren(findIcon(find, 64), words);
  }

  say(who: string, line: string, as: 'wick' | 'person' | 'foe' = 'person'): void {
    this.spoken.className = `spoken ${as}`;
    this.spoken.replaceChildren(el('b', '', who), document.createTextNode(` ${line}`));
    this.spoken.classList.add('up');
    this.spokenFor = 2200 + line.length * 52;
  }
  hush(): void {
    this.spokenFor = 0;
    this.spoken.classList.remove('up');
  }

  teach(text: string): void {
    this.hint.textContent = text;
    this.hint.classList.toggle('up', text !== '');
  }

  /** The page goes dark with a name on it while the next place is built. */
  drop(name: string, line: string, kind = ''): void {
    const bar = el('div', 'load');
    this.loadBar = el('i');
    bar.append(this.loadBar);
    this.curtain.replaceChildren(el('b', '', name), el('span', '', line), bar);
    this.curtain.className = `curtain up ${kind}`;
  }
  /** How much of the next place has come. It only shows once it has taken a moment. */
  loaded(share: number): void {
    if (this.loadBar) this.loadBar.style.transform = `scaleX(${share})`;
  }
  /** It didn't come: say so, and a way to ask again. */
  trouble(again: () => void): void {
    const button = el('button', 'go', 'Try again');
    button.setAttribute('type', 'button');
    button.addEventListener('click', again, { once: true });
    this.curtain.replaceChildren(
      el('b', '', 'The light went out'),
      el('span', '', "The next place didn't load. Check your connection."),
      button,
    );
  }
  lift(): void {
    this.curtain.classList.remove('up');
  }

  /** Whatever stands along the bottom of the inn. */
  footer(...nodes: HTMLElement[]): void {
    this.foot.replaceChildren(...nodes);
  }

  get showing(): boolean {
    return this.card.classList.contains('up');
  }
  show(card: Card): void {
    const rows: HTMLElement[] = [el('h2', '', card.title)];
    if (card.lines?.length) {
      const list = el('dl');
      for (const [name, value] of card.lines) list.append(el('dt', '', name), el('dd', '', value));
      rows.push(list);
    }
    rows.push(...(card.body ?? []));
    if (card.note) rows.push(el('p', '', card.note));
    for (const choice of card.choices) {
      const kind = `go${choice.quiet ? ' quiet' : ''}${choice.half ? ' half' : ''}`;
      const button = el('button', kind, choice.label);
      button.setAttribute('type', 'button');
      button.addEventListener('click', choice.do);
      rows.push(button);
    }
    this.card.replaceChildren(...rows);
    this.card.className = `card up ${card.kind ?? ''}`;
    document.body.classList.add('carded');
  }
  shut(): void {
    this.card.classList.remove('up');
    document.body.classList.remove('carded');
  }
}
