import type { Find } from '../run/gear';
import { LESSONS, type Skill } from '../run/kit';
import type { TwistId } from '../run/twists';
import { ART, printUrl } from './art';

/** The small prints the page itself uses: what is on a button, what a sign promises, and a find on a card. */
const O = 'stroke="#0b0d1c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
/** The same line, half as heavy, for what is small. Its own, since a tag may not say its width twice. */
const THIN = O.replace('"3"', '"2"');
const P = '#fff3cf';
export const SKILLS: Record<Skill['icon'], string> = {
  'power-slash': `<path d="M44 4L41 15 21 33l-6-6L33 7z" fill="#fff6e0" ${O}/><path d="M40 8L20 28" stroke="#a9b7bd" stroke-width="3"/><path d="M10 22l16 16-4 3L7 26z" fill="#f0b13a" ${O}/><path d="M13 32l3 3-8 9-4-4z" fill="#84492f" ${O}/>`,
  'crushing-blow': `<path d="M27 2l7 3-5 20 6 3-11 18-4-20-6-2z" fill="${P}" ${O}/><path d="M4 37l9 2M9 27l6 5M44 37l-9 2M41 26l-6 5" stroke="#0b0d1c" stroke-width="4" stroke-linecap="round"/><path d="M28 8l-6 16" stroke="#b9732a" stroke-width="3"/>`,
  'battle-fury': `<path d="M25 3c3 8-4 11-1 17 3-2 4-5 4-8 8 6 12 13 10 21-2 8-8 12-15 12S9 40 9 31c0-7 5-11 8-16 1 4 2 6 4 7-2-8 0-14 4-19z" fill="#ffb03a" ${O}/><path d="M24 26c4 5 6 8 5 12-1 3-3 5-6 5s-6-2-6-6c0-3 2-5 3-7 1 2 2 2 2 3 1-3 1-5 2-7z" fill="${P}"/>`,
  'second-wind': `<path d="M24 43C10 33 5 25 6 17 7 9 18 6 24 15 30 6 41 9 42 17c1 8-4 16-18 26z" fill="${P}" ${O}/><path d="M12 20c1-4 4-6 7-4M20 35l8 0M17 30l14 0" stroke="#5a8f5f" stroke-width="3" stroke-linecap="round"/>`,
  fireball: `<path d="M44 4C36 6 27 9 21 14 10 16 4 24 5 32c1 7 7 12 14 12 9 0 15-6 15-15 5-7 8-16 10-25z" fill="#ffb03a" ${O}/><path d="M36 11c-6 2-11 5-15 9 4-1 7-1 9 1 2-3 4-6 6-10z" fill="#ff6a3c"/><circle cx="19" cy="30" r="8.5" fill="${P}"/><path d="M14 28c1-3 3-4 5-4" stroke="#b9732a" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  firestorm: `<path d="M12 4c5 7 8 11 7 16-1 4-4 6-8 6s-7-3-7-7c0-5 5-8 8-15z" fill="#ffb03a" ${O}/><path d="M36 3c5 8 8 12 7 17-1 4-4 6-8 6s-7-3-7-7c0-5 5-9 8-16z" fill="#ff8a2e" ${O}/><path d="M24 15c7 10 11 15 9 22-1 5-5 8-10 8s-9-4-9-9c0-7 6-11 10-21z" fill="${P}" ${O}/><path d="M23 41c-3 0-5-2-5-5" stroke="#b9732a" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  'mana-shield': `<path d="M24 3c6 4 12 6 18 6 1 17-5 29-18 36C11 38 5 26 6 9c6 0 12-2 18-6z" fill="#a8e8f5" ${O}/><path d="M24 9c-4 3-8 4-12 5 0 11 4 19 12 25z" fill="${P}"/><path d="M24 14l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#2f6f9f" ${THIN}/>`,
  mend: `<path d="M23 45C23 32 24 22 30 12" stroke="#0b0d1c" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M23 45C23 32 24 22 30 12" stroke="#b9e08a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M30 14c-2-7 2-11 9-12 1 7-2 12-9 12zM26 24c5-5 10-5 15-1-4 5-10 6-15 1zM24 28C18 27 11 23 8 15c8-1 14 4 16 13zM23 40c-6 1-11-2-14-8 7-1 12 2 14 8z" fill="${P}" ${O}/>`,
  'aimed-shot': `<path d="M10 4c17 2 32 16 34 34" fill="none" stroke="#0b0d1c" stroke-width="9" stroke-linecap="round"/><path d="M10 4c17 2 32 16 34 34" fill="none" stroke="#d99a4e" stroke-width="4" stroke-linecap="round"/><path d="M10 4L14 34 44 38" fill="none" stroke="#0b0d1c" stroke-width="2.5"/><path d="M5 43L34 14" stroke="#0b0d1c" stroke-width="7"/><path d="M5 43L34 14" stroke="${P}" stroke-width="3"/><path d="M41 7l-3 13-10-10z" fill="#fff6e0" ${O}/>`,
  'piercing-shot': `<ellipse cx="25" cy="24" rx="9" ry="18" fill="#c94a3a" ${O}/><ellipse cx="25" cy="24" rx="4" ry="9" fill="${P}" ${THIN}/><path d="M3 34L36 17" stroke="#0b0d1c" stroke-width="8"/><path d="M3 34L36 17" stroke="${P}" stroke-width="3.5"/><path d="M46 12l-8 11-6-11z" fill="#fff6e0" ${O}/>`,
  'rapid-fire': `<g ${O}><path d="M4 14h26" stroke-width="8"/><path d="M4 24h30M4 34h26" stroke-width="8"/></g><path d="M4 14h26M4 24h30M4 34h26" stroke="${P}" stroke-width="3.5"/><path d="M28 7l15 7-15 7zM32 17l14 7-14 7zM28 27l15 7-15 7z" fill="#fff6e0" ${O}/>`,
  'field-dressing': `<path d="M8 17c0-5 6-8 14-8s14 3 14 8v15c0 5-6 8-14 8S8 37 8 32z" fill="${P}" ${O}/><ellipse cx="22" cy="17" rx="14" ry="8" fill="#fffdf0" ${O}/><ellipse cx="22" cy="17" rx="5" ry="3" fill="#8f6a4a" ${THIN}/><path d="M36 28c5 1 8 5 9 12l-9-1z" fill="${P}" ${O}/><path d="M17 30h10M22 25v10" stroke="#c0282f" stroke-width="4"/>`,
};
export const MARK: Record<string, string> = {
  arms: `<path d="M6 5l5 1 26 27-5 5L6 11zM42 5l-5 1L11 33l5 5L42 11z" fill="#dfe6ea" ${O}/><path d="M30 37l8-8 3 3-3 3 5 6-3 3-6-5-3 3zM18 37l-8-8-3 3 3 3-5 6 3 3 6-5 3 3z" fill="#d99a4e" ${O}/>`,
  suit: `<path d="M13 5l6 4h10l6-4 9 7-4 10-4-1 1 20c-8 4-18 4-26 0l1-20-4 1-4-10z" fill="#9fb4c4" ${O}/><path d="M24 11v30M16 28c5 3 11 3 16 0" stroke="#0b0d1c" stroke-width="2.5" fill="none"/>`,
  lesson: `<path d="M24 11C18 6 10 5 4 7v30c6-2 14-1 20 4 6-5 14-6 20-4V7c-6-2-14-1-20 4z" fill="#fffdf0" ${O}/><path d="M24 11v30M9 15c4-1 7 0 10 2M9 23c4-1 7 0 10 2M39 15c-4-1-7 0-10 2M39 23c-4-1-7 0-10 2" stroke="#0b0d1c" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  mend: `<path d="M15 21h18v23H15z" fill="#fffdf0" ${O}/><path d="M15 27c4 3 5-1 7 3s6 2 11-2v-7H15z" fill="#e6d8b0" stroke="#0b0d1c" stroke-width="2"/><path d="M24 2c5 7 7 10 6 13-1 3-3 5-6 5s-6-2-6-5c0-4 4-7 6-13z" fill="#ff9a2e" ${O}/>`,
  skull: `<path d="M24 4C12 4 5 12 6 23c0 5 2 8 6 10l1 9h22l1-9c4-2 6-5 6-10C43 12 36 4 24 4z" fill="#fffdf0" ${O}/><path d="M12 22c2-4 8-4 9 0 1 5-7 8-9 4zM36 22c-2-4-8-4-9 0-1 5 7 8 9 4zM24 28l3 5h-6z" fill="#0b0d1c"/><path d="M20 37v5M28 37v5" stroke="#0b0d1c" stroke-width="2.5"/>`,
};
MARK.sack = `<path d="M17 14c-8 6-13 15-11 23 2 7 34 7 36 0 2-8-3-17-11-23z" fill="#d9a55c" ${O}/><path d="M15 5c6 3 12 3 18 0l-3 9H18z" fill="#f0cf8f" ${O}/><path d="M15 14h18" stroke="#8f1230" stroke-width="4" stroke-linecap="round"/><path d="M12 32c1-5 3-8 6-11" stroke="${P}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M27 41c6 0 11-2 13-5M31 24c2 3 4 6 4 10" stroke="#0b0d1c" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
MARK.meal = `<path d="M4 24h40c0 11-7 18-20 18S4 35 4 24z" fill="#b9732a" ${O}/><ellipse cx="24" cy="24" rx="20" ry="7" fill="#f0b13a" ${O}/><path d="M14 23l6-2M24 26l7-3M30 21l4 1" stroke="#8f1230" stroke-width="3" stroke-linecap="round"/><path d="M16 14c-3-4 3-5 0-10M25 14c-3-4 3-5 0-10M34 14c-3-4 3-5 0-10" stroke="${P}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
/** What each twist is pressed as. */
export const TWIST_MARKS: Record<TwistId, string> = {
  angry: `<path d="M24 3l5 9 9-6-1 11 9 2-7 7 7 7-10 2 0 10-9-5-6 6-4-8-10 3 3-10-8-5 8-5-5-9 10 0z" fill="#ff6a3c" ${O}/><path d="M14 20l8 5M34 20l-8 5" stroke="#0b0d1c" stroke-width="4.5" stroke-linecap="round"/><path d="M17 35c3-5 11-5 14 0" stroke="#0b0d1c" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  // Thick with it: a skull with a plate over the crown.
  skulls: `<path d="M24 7C13 7 6 14 7 24c0 5 2 8 5 10l1 8h22l1-8c3-2 5-5 5-10C42 14 35 7 24 7z" fill="#fffdf0" ${O}/><path d="M7 20C5 8 14 2 24 2s19 6 17 18c-10-4-24-4-34 0z" fill="#9fb4c4" ${O}/><path d="M24 3v14" stroke="#0b0d1c" stroke-width="3"/><path d="M14 27c2-4 7-3 8 0 0 4-7 6-8 0zM34 27c-2-4-7-3-8 0 0 4 7 6 8 0z" fill="#0b0d1c"/><path d="M20 36v5M28 36v5" stroke="#0b0d1c" stroke-width="2.5"/>`,
  company: MARK.skull!,
  rations: `<path d="M8 6c-3 10 0 16 6 18l-2 20h7l-1-20c6-2 8-8 4-18" fill="none" stroke="#0b0d1c" stroke-width="7" stroke-linejoin="round"/><path d="M8 6c-3 10 0 16 6 18l-2 20h7l-1-20c6-2 8-8 4-18M15 6v14" fill="none" stroke="${P}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M27 30c0-8 7-13 16-11 2 9-1 18-9 19-5 0-7-3-7-8z" fill="#e0833a" ${O}/><path d="M28 38l-4 5" stroke="#0b0d1c" stroke-width="7" stroke-linecap="round"/><path d="M28 38l-4 5" stroke="${P}" stroke-width="3" stroke-linecap="round"/>`,
  lamps: `<path d="M16 9c0-8 16-8 16 0" fill="none" stroke="#0b0d1c" stroke-width="4"/><path d="M12 10h24v6H12zM11 38h26v6H11z" fill="#9fb4c4" ${O}/><path d="M14 16h20v22H14z" fill="#2b3350" ${O}/><path d="M20 32c2-3 1-5 4-9 0 3 4 5 3 9" fill="none" stroke="#8fa3b8" stroke-width="3" stroke-linecap="round"/><path d="M5 5l38 38" stroke="#0b0d1c" stroke-width="7" stroke-linecap="round"/><path d="M5 5l38 38" stroke="#e3202b" stroke-width="3" stroke-linecap="round"/>`,
};
export const svg = (inner: string): string =>
  `<svg viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;

const pics = new Map<string, HTMLImageElement>();
/** One of the page's own, for the canvas. */
export function markPicture(key: string): HTMLImageElement | null {
  let pic = pics.get(key);
  if (!pic) {
    const [kind, id] = key.split(':') as [string, string];
    const inner = kind === 'mark' ? MARK[id] : SKILLS[id as Skill['icon']];
    if (!inner) return null;
    pic = new Image();
    pic.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 48 48">${inner}</svg>`)}`;
    pics.set(key, pic);
  }
  return pic.complete && pic.naturalWidth > 0 ? pic : null;
}
for (const id of Object.keys(MARK)) markPicture(`mark:${id}`);
for (const id of Object.keys(SKILLS)) markPicture(`skill:${id}`);

export function findKey(find: Find): string {
  if (find.kind === 'arms' || find.kind === 'suit') return find.id;
  if (find.kind === 'mend') return 'mark:meal';
  return `skill:${LESSONS[find.id].skill.icon}`;
}

/** A button's picture, as a page can hang it. */
export function skillIcon(skill: Skill, size = 44): HTMLElement {
  const node = document.createElement('span');
  node.className = 'art lesson';
  node.style.width = node.style.height = `${size}px`;
  node.innerHTML = svg(SKILLS[skill.icon]);
  return node;
}

/** A find's picture as a page can hang it, in a square of `size`. */
export function findIcon(find: Find, size = 44): HTMLElement {
  const node = document.createElement('span');
  node.className = `art ${find.kind}`;
  node.style.width = node.style.height = `${size}px`;
  const key = findKey(find);
  if (key.startsWith('skill:')) {
    node.innerHTML = svg(SKILLS[key.slice(6) as Skill['icon']]);
    return node;
  }
  if (key.startsWith('mark:')) {
    node.innerHTML = svg(MARK[key.slice(5)]!);
    return node;
  }
  const cut = ART.icons.at[key];
  if (!cut) return node;
  const [x, y, w, h] = cut;
  const k = size / Math.max(w, h);
  const inner = document.createElement('i');
  inner.style.cssText = `background-image:url(${printUrl('icons')});width:${w * k}px;height:${h * k}px;background-size:${ART.icons.w * k}px ${ART.icons.h * k}px;background-position:${-x * k}px ${-y * k}px`;
  node.append(inner);
  return node;
}
