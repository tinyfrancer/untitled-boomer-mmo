/**
 * What only a browser can check: the game boots, a thumb walks it, two thumbs
 * play it, it is put down by a reload and picked up again, and a whole run goes
 * from the inn to the king with nothing thrown. The rules are tested without
 * one, in `tests/run/`.
 *
 *   npm run dev      in one shell
 *   npm run smoke    in another
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const URL = process.env.SMOKE_URL ?? 'http://localhost:5173';
const OUT = '.smoke';
/** Where the warrior stands in the inn, on a screen this size. */
const WARRIOR = /** @type {const} */ ([100, 295]);
mkdirSync(OUT, { recursive: true });

/** @type {string[]} */
const wrong = [];
/** @param {boolean} ok @param {string} what */
function check(ok, what) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) wrong.push(what);
}

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: true,
});
const page = await context.newPage();
page.on('pageerror', (error) => check(false, `nothing is thrown: ${error.message}`));

const step = () => page.evaluate(() => window.boomer.run?.stop.step ?? -1);
const at = () =>
  page.evaluate(() => {
    const player = window.boomer.sim?.player;
    return { x: player?.x ?? 0, y: player?.y ?? 0 };
  });
/** Every place is fetched and unpacked behind a curtain: this is it going up. */
const settled = () =>
  page.waitForFunction(() => window.boomer !== undefined && !window.boomer.busy, null, {
    timeout: 60_000,
  });
/**
 * Whether something comes true within a while. The page draws at whatever speed the machine can,
 * which on one with no graphics card is a few pictures a second, so nothing here counts on a clock.
 * @param {(from: number) => boolean} what @param {number} [from]
 */
const soon = (what, from = 0) =>
  page.waitForFunction(what, from, { timeout: 15_000 }).then(
    () => true,
    () => false,
  );
/** @param {number} ms */
const pass = (ms) => page.evaluate((ms) => window.boomer.pass(ms), ms);

await page.goto(URL);
await settled();
await page.waitForSelector('.foot p');
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/inn.png` });

// --- Buttons, by touch: a mouse never notices when a touch isn't let through ---
await page.locator('.foot button').first().tap();
check(await soon(() => document.querySelector('.card.up') !== null), 'a tap opens a card');
await page.locator('.card.up button', { hasText: 'Back' }).tap();
check(await soon(() => document.querySelector('.card.up') === null), 'and shuts it again');

// --- Thumbs ------------------------------------------------------------------
await page.touchscreen.tap(...WARRIOR);
await page.waitForFunction(() => window.boomer.sim !== null);
check(true, 'a tap gets somebody up');
const touch = await context.newCDPSession(page);
/** @param {'touchStart' | 'touchMove' | 'touchEnd'} type @param {{ x: number, y: number, id: number }[]} touchPoints */
const thumbs = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
const before = await at();
await thumbs('touchStart', [{ x: 90, y: 700, id: 1 }]);
await thumbs('touchMove', [{ x: 140, y: 700, id: 1 }]);
check(
  await soon((x) => (window.boomer.sim?.player.x ?? 0) > x + 20, before.x),
  'a thumb on the left walks',
);
await thumbs('touchEnd', []);

await page.evaluate(() =>
  window.boomer.at('warrior', { step: 0, region: 'road', place: 'road-1' }),
);
await settled();
await page.evaluate(() => {
  const { sim } = window.boomer;
  const foe = sim?.foes[0];
  if (sim && foe) {
    sim.player.x = foe.x;
    sim.player.y = foe.y + 130;
  }
});
await thumbs('touchStart', [{ x: 90, y: 700, id: 1 }]);
await thumbs('touchMove', [{ x: 90, y: 680, id: 1 }]);
await thumbs('touchStart', [
  { x: 90, y: 680, id: 1 },
  { x: 330, y: 780, id: 2 },
]);
const used = await soon(() => window.boomer.sim?.skillState('main').ready === false);
check(used, 'the other thumb strikes while the first one walks');
await thumbs('touchEnd', []);
await page.screenshot({ path: `${OUT}/fight.png` });

// --- Put down and picked up ----------------------------------------------------
await page.reload();
await settled();
await page.waitForSelector('.card.up', { timeout: 30_000 });
check((await step()) === 0, 'a reload comes back to where the run was');
await page.getByText('Go on').click();

// --- All of it -----------------------------------------------------------------
for (let k = 0; k < 9; k += 1) {
  check((await step()) === k, `step ${k} is stood in`);
  for (let i = 0; i < 16; i += 1) {
    await page.evaluate(() => {
      const { sim } = window.boomer;
      if (!sim) return;
      sim.hero.hp = sim.player.stats.maxHp;
      for (const foe of sim.foes) {
        if (!foe.alive || foe.guarded || foe.state === 'arrive' || foe.state === 'change') continue;
        foe.state = 'chase';
        foe.hp = 1;
        foe.burnMs = 3000;
        foe.burnOf = 1e6;
      }
      if (sim.boss && !sim.met && !sim.keepersLeft) {
        sim.player.x = sim.boss.x;
        sim.player.y = sim.boss.y + (sim.boss.kind === 'king' ? 200 : 120);
      }
    });
    await pass(700);
  }
  if (await page.evaluate(() => window.boomer.sim?.over === 'won')) break;
  await page.evaluate(() => {
    const { sim } = window.boomer;
    const [find] = sim?.finds ?? [];
    if (sim && find) {
      sim.player.x = find.x;
      sim.player.y = find.y;
    }
  });
  await pass(50);
  await page.evaluate(() => {
    window.boomer.press('main');
    const { sim } = window.boomer;
    const way = sim?.exits.at(-1);
    if (sim && way) {
      sim.player.x = way.at.x;
      sim.player.y = way.at.y;
    }
  });
  await pass(900);
  await settled();
}
await pass(9000);
await page.screenshot({ path: `${OUT}/end.png` });
check(await page.getByText('Go again').isVisible(), 'the run ends on a card');
check(
  await page.evaluate(() => window.boomer.kept.wall.at(-1)?.won === true),
  'and a line on the wall',
);
check(
  await page.evaluate(() => {
    const { nights, book } = window.boomer.kept;
    return nights.warrior === 1 && Object.values(book).some((entry) => entry.won > 0);
  }),
  'a night won and a page of the book',
);
await page.getByText('Go again').click();
await settled();
check((await step()) === 0, 'and starts again from it');

// --- What there is to come back to ---------------------------------------------
await page.evaluate(() => window.boomer.inn());
await settled();
await page.locator('.foot .small', { hasText: 'Book' }).click();
await page.locator('.tab').nth(2).click();
await page.locator('.cell').nth(3).click();
await page.screenshot({ path: `${OUT}/book.png` });
check(await page.locator('.entry b').isVisible(), 'the book opens and says what a thing is');
await page.getByText('Back').click();
await page.touchscreen.tap(...WARRIOR);
check(await page.getByText('Night 2').isVisible(), 'a class shows the night it is on');
await page.locator('.cell').nth(0).click();
await page.getByText('Go out').click();
await settled();
await pass(100);
check(
  await page.evaluate(() => window.boomer.sim !== null && window.boomer.kept.pick.warrior === 0),
  'and goes out on the one picked',
);

// --- Today's road, which can be walked once ----------------------------------------
await page.evaluate(() => window.boomer.inn());
await settled();
await page.locator('.small.today').tap();
await page.screenshot({ path: `${OUT}/today.png` });
await page.locator('.go', { hasText: 'Go out' }).tap();
await page.evaluate(() => {
  const { sim } = window.boomer;
  const way = sim?.exits[0];
  if (sim && way) {
    sim.player.x = way.at.x;
    sim.player.y = way.at.y;
  }
});
await pass(900);
await settled();
check(await page.evaluate(() => Boolean(window.boomer.run?.day)), "today's road is set out on");
await page.evaluate(() => window.boomer.inn());
await settled();
await page.locator('.small.today').tap();
check(
  (await page.locator('.card.up .go').count()) === 1,
  'and there is no second go at it, only Back',
);

// --- Put down on a phone that opens and turns -------------------------------------
/** A folding phone in the hand: shut, open, open on its side, shut on its side. */
const SIZES = /** @type {const} */ ([
  [382, 580],
  [669, 867],
  [951, 585],
  [594, 368],
]);
/** How much of a card has to be scrolled to. */
const over = () =>
  page.evaluate(() => {
    const card = document.querySelector('.card.up');
    return card ? card.scrollHeight - card.clientHeight : -1;
  });
/** Whether there is any picture there at all behind the card. */
const drawn = () =>
  soon(() => {
    const canvas = document.querySelector('canvas');
    const seen = canvas
      ?.getContext('2d')
      ?.getImageData(canvas.width >> 1, 0, 1, canvas.height).data;
    return seen !== undefined && seen.some((value, i) => i % 4 !== 3 && value > 0);
  });
await page.locator('.card.up button', { hasText: 'Back' }).tap();
await page.evaluate(() =>
  window.boomer.at('wizard', { step: 5, region: 'mill', place: 'mill-1' }, (hero) => {
    hero.lessons = { main: 'three-fires', power: 'burning-ground', buff: 'quicken' };
  }),
);
await settled();
await pass(300);
await page.locator('.stop').tap();
for (const [width, height] of SIZES) {
  await page.setViewportSize({ width, height });
  const name = `${width} by ${height}`;
  check(await drawn(), `${name}: put down, there is still a picture behind the card`);
  check((await over()) === 0, `${name}: all of the card is there`);
  await page.screenshot({ path: `${OUT}/paused-${width}.png` });
  await page.locator('.go', { hasText: 'The buttons' }).tap();
  check((await over()) === 0, `${name}: and all four buttons`);
  await page.screenshot({ path: `${OUT}/buttons-${width}.png` });
  await page.locator('.go', { hasText: 'Back' }).tap();
}

// --- Starting over, and thinking better of it ---------------------------------------
await page.setViewportSize({ width: 382, height: 580 });
await page.evaluate(() => window.boomer.inn());
await settled();
const phoneCard = async () => {
  await page.locator('.foot button').last().tap();
  await page.waitForSelector('.card.up');
};
const runs = () => page.evaluate(() => window.boomer.kept.runs);
const had = await runs();
await phoneCard();
await page.locator('.go', { hasText: 'Start over' }).tap();
await page.screenshot({ path: `${OUT}/over.png` });
await page.locator('.go', { hasText: 'Start over' }).tap();
await page.waitForLoadState();
await settled();
check(
  await soon(() => window.boomer.kept.runs === 0 && window.boomer.kept.wall.length === 0),
  'starting over starts from nothing',
);
await page.waitForSelector('.foot p');
await phoneCard();
await page.locator('.go', { hasText: 'Put back what was here' }).tap();
await page.locator('.go', { hasText: 'Use it' }).tap();
await page.waitForLoadState();
await settled();
check(had > 0 && (await soon((had) => window.boomer.kept.runs === had, had)), 'and can be undone');

await browser.close();
if (wrong.length > 0) {
  console.error(`\n${wrong.length} wrong`);
  process.exit(1);
}
