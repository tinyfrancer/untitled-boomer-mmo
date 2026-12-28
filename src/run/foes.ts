import type { Sim, Foe } from './sim';

/**
 * Everything that fights, and how. Each kind asks one thing of you that no
 * other does, and always the same way: it shows red on the ground first, and it
 * leaves itself open after. A row is numbers; a `moves` is a page of its own.
 */
export type FoeKind =
  | 'rat'
  | 'crab'
  | 'rag'
  | 'goblin'
  | 'miner'
  | 'lurker'
  | 'raider'
  | 'crawler'
  | 'wisp'
  | 'wight'
  | 'deckhand'
  | 'monkey'
  | 'big-rat'
  | 'big-crab'
  | 'big-rag'
  | 'big-goblin'
  | 'big-lurker'
  | 'big-crawler'
  | 'hollis'
  | 'brinebeard'
  | 'king';

export interface FoeRow {
  name: string;
  sprite: string;
  half: number;
  hp: number;
  speed: number;
  notice: number;
  /** An ordinary swing: what it is worth, how often, and what it is called when it is what did for you. */
  swing: number;
  swingMs: number;
  jab: string;
  reach: number;
  /** The share of a blow its shell lets through while it is not off balance. */
  shell?: number;
  /** Named, with a bar across the top. */
  big?: boolean;
  /** One of the three at the end of a dungeon, with stages. */
  boss?: boolean;
  /** Floats, so walls and crowds are nothing to it. */
  floats?: boolean;
  /** At home in the sea: a wave neither knocks it down nor slows it. */
  salt?: boolean;
  /** Picks a move for where you are standing, or says none suits. */
  moves: (sim: Sim, foe: Foe, gap: number) => boolean;
}

const again = (sim: Sim, foe: Foe, least: number, spread: number): true => {
  foe.nextMoveAt = sim.now + least + sim.rng() * spread;
  return true;
};

/** The same move three times running is a rhythm, not a fight. */
const other = (sim: Sim, foe: Foe, options: readonly string[]): string => {
  const fresh = options.filter((move) => move !== foe.lastMove);
  const from = fresh.length > 0 ? fresh : options;
  foe.lastMove = from[Math.floor(sim.rng() * from.length)]!;
  return foe.lastMove;
};

// --- The road ----------------------------------------------------------------

function rat(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap > 190) return false;
  sim.rush(foe, 'Pounce', { length: 205, width: 44, ms: 560, power: 11, open: 750 });
  return again(sim, foe, 2300, 1500);
}

function crab(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap < 105) sim.ring(foe, 'Pinch', { r: 104, ms: 850, power: 17, open: 1500 });
  else if (gap < 330)
    sim.rush(foe, 'Scuttle', { length: 320, width: 62, ms: 800, power: 15, open: 1500 });
  else return false;
  return again(sim, foe, 2900, 1200);
}

function rag(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap < 125) sim.cone(foe, 'Slash', { r: 152, spread: 1.9, ms: 640, power: 16, open: 700 });
  else if (gap > 150 && gap < 430)
    sim.lanes(foe, 'Thrown Knife', {
      length: 460,
      width: 28,
      count: 1,
      fan: 0,
      ms: 720,
      power: 12,
      thrown: 'knife',
    });
  else return false;
  return again(sim, foe, 2500, 1300);
}

function goblin(sim: Sim, foe: Foe, gap: number): boolean {
  // Very brave in threes, and not at all in ones.
  if (
    !foe.lostNerve &&
    !sim.foes.some(
      (o) => o !== foe && o.alive && (o.kind === 'goblin' || o.kind === 'big-goblin'),
    ) &&
    !sim.moreComing
  ) {
    foe.lostNerve = true;
    sim.flee(foe, 4200);
    return true;
  }
  if (gap < 108) sim.ring(foe, 'Spin', { r: 108, ms: 700, power: 14, open: 800 });
  else if (gap < 400)
    sim.lob(foe, 'Hot Coals', {
      r: 78,
      ms: 1050,
      power: 12,
      count: 1,
      apart: 0,
      spread: 0,
      look: 'coals',
    });
  else return false;
  return again(sim, foe, 2900, 1700);
}

// --- Under it, and in the wet --------------------------------------------------

function miner(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap > 340) return false;
  if (gap < 150 && foe.lastMove !== 'keg' && sim.rng() < 0.6) {
    foe.lastMove = 'keg';
    // Lit and left. It is not particular about whose side it is on.
    sim.leave(foe, 'Powder Keg', { r: 142, ms: 1750, power: 26 });
  } else {
    foe.lastMove = 'charge';
    sim.rush(foe, 'Pick Charge', { length: 320, width: 58, ms: 820, power: 18, open: 1100 });
  }
  return again(sim, foe, 2900, 1300);
}

function lurker(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap > 460) return false;
  sim.sink(foe, { r: 96, ms: 800, power: 21, open: 1700, under: 2600 });
  return again(sim, foe, 5600, 1200);
}

function raider(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap < 235 && (foe.lastMove !== 'gaff' || sim.rng() < 0.4)) {
    foe.lastMove = 'gaff';
    sim.lanes(foe, 'Gaff', {
      length: 262,
      width: 40,
      count: 1,
      fan: 0,
      ms: 600,
      power: 16,
      open: 650,
    });
  } else if (gap < 430) {
    foe.lastMove = 'net';
    sim.lob(foe, 'Net', {
      r: 84,
      ms: 920,
      power: 5,
      count: 1,
      apart: 0,
      spread: 0,
      look: 'net',
      slows: 2200,
    });
  } else return false;
  return again(sim, foe, 2100, 1300);
}

function crawler(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap > 470) return false;
  if (other(sim, foe, ['roll', 'spit']) === 'roll')
    sim.rush(foe, 'Roll', { length: 500, width: 70, ms: 950, power: 21, open: 1000, wall: 2300 });
  else
    sim.lob(foe, 'Spit', {
      r: 62,
      ms: 1050,
      power: 13,
      count: 3,
      apart: 160,
      spread: 95,
      look: 'spit',
    });
  return again(sim, foe, 2900, 1200);
}

function wisp(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap > 84) return false;
  // Gone with it, whoever it catches.
  sim.ring(foe, 'Flare', { r: 116, ms: 850, power: 20, open: 0, gone: true });
  return true;
}

function wight(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap > 300) return false;
  const near = gap < 140;
  const rush = !near || (foe.lastMove === 'chill' ? sim.rng() < 0.65 : sim.rng() < 0.3);
  foe.lastMove = rush ? 'rush' : 'chill';
  if (rush) sim.rush(foe, 'Grave Rush', { length: 330, width: 76, ms: 850, power: 21, open: 1250 });
  else sim.ring(foe, 'Grave Chill', { r: 150, ms: 1000, power: 19, open: 0 });
  return again(sim, foe, 3300, 900);
}

// --- Off the ship ---------------------------------------------------------------

function deckhand(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap < 130) sim.cone(foe, 'Cutlass', { r: 158, spread: 1.5, ms: 700, power: 16, open: 800 });
  else if (gap < 380)
    // All the way across at you, and then a while getting up.
    sim.rush(foe, 'Boarding Rush', { length: 360, width: 56, ms: 820, power: 16, open: 1300 });
  else return false;
  return again(sim, foe, 2700, 1300);
}

function monkey(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap > 440) return false;
  // It lands by whoever is near, and is not particular.
  sim.lob(foe, 'Powder Keg', {
    r: 124,
    ms: 1650,
    power: 21,
    count: 1,
    apart: 0,
    spread: 0,
    look: 'keg',
  });
  return again(sim, foe, 3900, 1500);
}

// --- The ones with a skull on the signpost --------------------------------------

function bigRat(sim: Sim, foe: Foe, gap: number): boolean {
  if (foe.hp < foe.maxHp * 0.55 && foe.called < 1) {
    foe.called += 1;
    sim.call(foe, 'Squeal', ['rat', 'rat', 'rat']);
    return again(sim, foe, 1500, 400);
  }
  if (gap < 150 && foe.lastMove !== 'thrash') {
    foe.lastMove = 'thrash';
    sim.ring(foe, 'Thrash', { r: 172, ms: 950, power: 21, open: 1100 });
  } else {
    foe.lastMove = 'pounce';
    // Twice, and the second is quicker.
    sim.chain(foe, 'Pounce', { length: 380, width: 84, ms: 760, power: 20, open: 1500 }, 2, 0.75);
  }
  return again(sim, foe, 2900, 900);
}

function bigCrab(sim: Sim, foe: Foe, gap: number): boolean {
  const move =
    gap < 190 ? other(sim, foe, ['pinch', 'spray']) : other(sim, foe, ['scuttle', 'spray']);
  if (move === 'pinch') sim.ring(foe, 'Pinch', { r: 196, ms: 1050, power: 26, open: 2100 });
  else if (move === 'scuttle')
    sim.rush(foe, 'Scuttle', {
      length: 500,
      width: 118,
      ms: 950,
      power: 24,
      open: 2100,
      wall: 2700,
    });
  else
    sim.lanes(foe, 'Spray', {
      length: 430,
      width: 58,
      count: 3,
      fan: 0.62,
      ms: 950,
      power: 17,
      open: 900,
    });
  return again(sim, foe, 2500, 700);
}

function bigRag(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap < 170 && foe.lastMove !== 'swing') {
    foe.lastMove = 'swing';
    sim.cone(foe, 'Wide Swing', { r: 215, spread: 2.5, ms: 850, power: 23, open: 1100 });
  } else if (other(sim, foe, ['knives', 'rush']) === 'knives') {
    sim.lanes(foe, 'Handful of Knives', {
      length: 500,
      width: 30,
      count: 3,
      fan: 0.5,
      ms: 850,
      power: 15,
      thrown: 'knife',
    });
  } else
    sim.rush(foe, 'Shoulder', {
      length: 400,
      width: 88,
      ms: 850,
      power: 21,
      open: 1400,
      wall: 2200,
    });
  return again(sim, foe, 2300, 800);
}

function bigGoblin(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap < 160 && foe.lastMove !== 'spin') {
    foe.lastMove = 'spin';
    sim.ring(foe, 'Big Spin', { r: 185, ms: 900, power: 24, open: 1500 });
  } else {
    foe.lastMove = 'coals';
    sim.lob(foe, 'Hot Coals', {
      r: 82,
      ms: 1050,
      power: 17,
      count: 4,
      apart: 300,
      spread: 0,
      look: 'coals',
      open: 1100,
    });
  }
  return again(sim, foe, 2700, 800);
}

function bigLurker(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap < 200 && foe.lastMove === 'sink') {
    foe.lastMove = 'tongue';
    sim.lanes(foe, 'Tongue', {
      length: 400,
      width: 62,
      count: 1,
      fan: 0,
      ms: 760,
      power: 23,
      open: 900,
    });
    return again(sim, foe, 2200, 600);
  }
  foe.lastMove = 'sink';
  sim.sink(foe, { r: 168, ms: 1000, power: 26, open: 2100, under: 3000 });
  return again(sim, foe, 5000, 800);
}

function bigCrawler(sim: Sim, foe: Foe, gap: number): boolean {
  if (gap > 560) return false;
  if (other(sim, foe, ['roll', 'spit']) === 'roll')
    sim.chain(
      foe,
      'Roll',
      { length: 560, width: 118, ms: 950, power: 24, open: 1500, wall: 2500 },
      2,
      0.8,
    );
  else
    sim.lob(foe, 'Spit', {
      r: 74,
      ms: 1100,
      power: 16,
      count: 6,
      apart: 130,
      spread: 150,
      look: 'spit',
    });
  return again(sim, foe, 2900, 700);
}

// --- The three at the end ------------------------------------------------------

/** The gaps between a boss's moves, by stage. */
const REST = [0, 1450, 1200, 900];

function hollis(sim: Sim, foe: Foe, gap: number): boolean {
  const rest = REST[foe.stage]!;
  const options = ['knives'];
  if (gap < 190) options.push('cleave', 'cleave');
  if (foe.stage >= 2) options.push('kegs');
  if (foe.stage === 3) options.push('through');
  if (gap > 260 && foe.stage < 3) options.push('lunge');
  switch (other(sim, foe, options)) {
    case 'cleave':
      sim.cone(foe, 'Cleave', {
        r: 218,
        spread: 2.2,
        ms: foe.stage === 3 ? 760 : 900,
        power: 25,
        open: 900,
      });
      return again(sim, foe, 1700 + rest, 200);
    case 'knives':
      sim.lanes(foe, 'Handful of Knives', {
        length: 560,
        width: 32,
        count: foe.stage === 3 ? 5 : 3,
        fan: foe.stage === 3 ? 0.95 : 0.55,
        ms: 900,
        power: 17,
        thrown: 'knife',
      });
      return again(sim, foe, 900 + rest, 200);
    case 'kegs':
      // They will stagger him as gladly as you.
      sim.lob(foe, 'Powder Kegs', {
        r: 128,
        ms: 1700,
        power: 26,
        count: 3,
        apart: 260,
        spread: 120,
        look: 'keg',
      });
      return again(sim, foe, 1500 + rest, 200);
    case 'through':
      sim.chain(
        foe,
        'Run Through',
        { length: 480, width: 84, ms: 680, power: 23, open: 2200, wall: 2600 },
        3,
        0.86,
      );
      return again(sim, foe, 4300 + rest, 200);
    default:
      sim.rush(foe, 'Lunge', { length: 430, width: 84, ms: 850, power: 23, open: 1300 });
      return again(sim, foe, 1900 + rest, 200);
  }
}

function brinebeard(sim: Sim, foe: Foe, gap: number): boolean {
  const rest = REST[foe.stage]!;
  const options = ['throw'];
  if (gap < 240) options.push('sweep', 'sweep');
  if (foe.stage >= 2) options.push('broadside');
  if (gap > 280) options.push('board');
  switch (other(sim, foe, options)) {
    case 'sweep':
      // From the second stage he lets the chain out, and goes round again.
      sim.swell(foe, 'Anchor Sweep', {
        r: foe.stage === 1 ? [200] : [185, 290],
        ms: 1100,
        power: 22,
        open: foe.stage === 1 ? 1300 : 1700,
      });
      return again(sim, foe, (foe.stage === 1 ? 2300 : 3500) + rest, 200);
    case 'throw':
      sim.lanes(foe, 'Anchor Throw', {
        length: 540,
        width: 82,
        count: 1,
        fan: 0,
        ms: 950,
        power: 24,
        open: 1300,
      });
      return again(sim, foe, 2200 + rest, 200);
    case 'broadside':
      sim.lob(foe, 'Broadside', {
        r: 80,
        ms: 1250,
        power: 20,
        count: foe.stage === 3 ? 7 : 5,
        apart: 130,
        spread: 0,
        look: 'ball',
        row: 146,
      });
      return again(sim, foe, 1700 + rest, 200);
    default:
      sim.rush(foe, 'Haul', {
        length: 460,
        width: 92,
        ms: 900,
        power: 23,
        open: 1500,
        wall: 2300,
      });
      return again(sim, foe, 2100 + rest, 200);
  }
}

function king(sim: Sim, foe: Foe, gap: number): boolean {
  const rest = REST[foe.stage]!;
  const options = ['charge'];
  if (gap < 265) options.push(foe.stage === 3 ? 'hollow' : 'wail');
  if (foe.stage >= 2) options.push('graves');
  switch (other(sim, foe, options)) {
    case 'wail':
      sim.ring(foe, 'Barrow Wail', { r: 235, ms: 1450, power: 30, open: 0 });
      return again(sim, foe, 1450 + rest, 100);
    case 'hollow':
      // Out, and then straight back in: the one place left is beside him.
      sim.hollow(
        foe,
        'Barrow Wail',
        'Hollow Wail',
        { r: 200, ms: 1250, power: 30 },
        { inner: 128, r: 520, ms: 1150, power: 27 },
      );
      return again(sim, foe, 2400 + rest, 100);
    case 'graves':
      sim.lob(foe, 'Open Graves', {
        r: 84,
        ms: 950,
        power: 22,
        count: foe.stage === 3 ? 5 : 4,
        apart: 380,
        spread: 0,
        look: 'grave',
      });
      return again(sim, foe, 1700 + rest, 100);
    default:
      sim.rush(foe, "King's Charge", { length: 560, width: 112, ms: 1050, power: 31, open: 1560 });
      return again(sim, foe, 2500 + rest, 100);
  }
}

export const FOES: Record<FoeKind, FoeRow> = {
  rat: {
    name: 'Rat',
    sprite: 'rat',
    half: 22,
    hp: 58,
    speed: 205,
    notice: 330,
    swing: 4,
    swingMs: 1300,
    jab: 'Bite',
    reach: 58,
    moves: rat,
  },
  crab: {
    name: 'Crab',
    sprite: 'crab',
    half: 26,
    hp: 120,
    speed: 110,
    notice: 330,
    swing: 5,
    swingMs: 1900,
    jab: 'Nip',
    reach: 62,
    salt: true,
    shell: 0.45,
    moves: crab,
  },
  rag: {
    name: 'Red Rag',
    sprite: 'rag',
    half: 26,
    hp: 138,
    speed: 180,
    notice: 360,
    swing: 5,
    swingMs: 1800,
    jab: 'Cut',
    reach: 76,
    moves: rag,
  },
  goblin: {
    name: 'Goblin',
    sprite: 'goblin',
    half: 24,
    hp: 112,
    speed: 195,
    notice: 360,
    swing: 4,
    swingMs: 1500,
    jab: 'Jab',
    reach: 70,
    moves: goblin,
  },
  miner: {
    name: 'Goblin Miner',
    sprite: 'miner',
    half: 24,
    hp: 168,
    speed: 170,
    notice: 340,
    swing: 6,
    swingMs: 1700,
    jab: 'Pick',
    reach: 72,
    moves: miner,
  },
  lurker: {
    name: 'Bog Lurker',
    sprite: 'bog-lurker',
    half: 32,
    hp: 190,
    speed: 150,
    notice: 400,
    swing: 7,
    swingMs: 1900,
    jab: 'Slap',
    reach: 84,
    moves: lurker,
  },
  raider: {
    name: 'Fen Raider',
    sprite: 'raider',
    half: 26,
    hp: 160,
    speed: 180,
    notice: 380,
    swing: 6,
    swingMs: 1700,
    jab: 'Poke',
    reach: 84,
    moves: raider,
  },
  crawler: {
    name: 'Cave Crawler',
    sprite: 'crab@cave',
    half: 28,
    hp: 190,
    speed: 140,
    notice: 400,
    swing: 7,
    swingMs: 1900,
    jab: 'Nip',
    reach: 66,
    shell: 0.65,
    moves: crawler,
  },
  wisp: {
    name: 'Wisp',
    sprite: 'wisp',
    half: 18,
    hp: 44,
    speed: 125,
    notice: 420,
    swing: 0,
    swingMs: 9e9,
    jab: 'Touch',
    reach: 0,
    floats: true,
    moves: wisp,
  },
  wight: {
    name: 'Barrow Wight',
    sprite: 'wight',
    half: 30,
    hp: 200,
    speed: 190,
    notice: 250,
    swing: 6,
    swingMs: 1700,
    jab: 'Claw',
    reach: 84,
    moves: wight,
  },
  deckhand: {
    name: 'Deckhand',
    sprite: 'deckhand',
    half: 26,
    hp: 148,
    speed: 180,
    notice: 370,
    swing: 5,
    swingMs: 1800,
    jab: 'Cut',
    reach: 78,
    moves: deckhand,
  },
  monkey: {
    name: 'Powder Monkey',
    sprite: 'monkey',
    half: 22,
    hp: 92,
    speed: 200,
    notice: 400,
    swing: 3,
    swingMs: 1700,
    jab: 'Shove',
    reach: 60,
    moves: monkey,
  },
  'big-rat': {
    name: 'His Majesty',
    sprite: 'big-rat',
    half: 40,
    hp: 760,
    speed: 175,
    notice: 900,
    swing: 9,
    swingMs: 1700,
    jab: 'Bite',
    reach: 92,
    big: true,
    moves: bigRat,
  },
  'big-crab': {
    name: 'The Old Shell',
    sprite: 'big-crab',
    half: 44,
    hp: 620,
    speed: 105,
    notice: 900,
    swing: 10,
    swingMs: 2200,
    jab: 'Nip',
    reach: 104,
    shell: 0.5,
    big: true,
    moves: bigCrab,
  },
  'big-rag': {
    name: 'Mother Crake',
    sprite: 'big-rag',
    half: 36,
    hp: 760,
    speed: 165,
    notice: 900,
    swing: 11,
    swingMs: 1900,
    jab: 'Cut',
    reach: 100,
    big: true,
    moves: bigRag,
  },
  'big-goblin': {
    name: 'The Big One',
    sprite: 'big-goblin',
    half: 36,
    hp: 860,
    speed: 160,
    notice: 900,
    swing: 11,
    swingMs: 1900,
    jab: 'Cuff',
    reach: 100,
    big: true,
    moves: bigGoblin,
  },
  'big-lurker': {
    name: 'The Old Newt',
    sprite: 'big-lurker',
    half: 46,
    hp: 860,
    speed: 150,
    notice: 900,
    swing: 12,
    swingMs: 2100,
    jab: 'Slap',
    reach: 120,
    big: true,
    moves: bigLurker,
  },
  'big-crawler': {
    name: 'The Pale Shell',
    sprite: 'big-crab@cave',
    half: 44,
    hp: 760,
    speed: 130,
    notice: 900,
    swing: 11,
    swingMs: 2100,
    jab: 'Nip',
    reach: 104,
    shell: 0.65,
    big: true,
    moves: bigCrawler,
  },
  hollis: {
    name: 'Hollis the Cutthroat',
    sprite: 'hollis',
    half: 38,
    hp: 2500,
    speed: 180,
    notice: 400,
    swing: 9,
    swingMs: 1800,
    jab: 'Cut',
    reach: 104,
    big: true,
    boss: true,
    moves: hollis,
  },
  brinebeard: {
    name: 'Captain Brinebeard',
    sprite: 'brinebeard',
    half: 40,
    hp: 2500,
    speed: 165,
    notice: 400,
    swing: 7,
    swingMs: 1900,
    jab: 'Backhand',
    reach: 106,
    big: true,
    boss: true,
    salt: true,
    moves: brinebeard,
  },
  king: {
    name: 'Orlath the Barrow King',
    sprite: 'king',
    half: 44,
    hp: 4600,
    speed: 175,
    notice: 400,
    swing: 10,
    swingMs: 2100,
    jab: 'Backhand',
    reach: 112,
    big: true,
    boss: true,
    moves: king,
  },
};

/**
 * What a night adds besides the one thing it says it does. Next to nothing: six of
 * them stack, and a last night nobody can win is not a last night.
 */
export const NIGHTLY = { hp: 0.02, power: 0.1, haste: 0.94, lastBoss: 1.25 } as const;

/** How much more there is to things, and how much harder they hit, by depth and by night. */
export function scale(depth: number, night: number): { hp: number; power: number; haste: number } {
  return {
    hp: (1 + depth * 0.11) * (1 + night * NIGHTLY.hp),
    power: (0.84 + depth * 0.07) * (1 + night * NIGHTLY.power),
    // From the third night the red fills quicker.
    haste: night >= 2 ? NIGHTLY.haste : 1,
  };
}
