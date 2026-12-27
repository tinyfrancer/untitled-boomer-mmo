import { TILE_SIZE } from '../config/constants';
import {
  BLOCKING_TILES,
  BOARDS_TILE,
  GRASS_TILE,
  MARSH_TILE,
  MASONRY_TILE,
  PATH_TILE,
  SAND_TILE,
  STONE_TILE,
  WALL_TILE,
  WATER_TILE,
} from '../data/tiles';
import type { Bounds } from '../systems/CollisionSystem';
import type { Point } from '../systems/MovementSystem';
import type { ZoneSetting } from '../types/ids';
import type { SecretId } from './words';

/**
 * Every place, drawn as text: a character a tile, with what stands on it in
 * letters every place shares. A road place is a screen or so, walked bottom to
 * top, so it plays with a phone upright; the three dungeons are bigger.
 */
const GROUND: Readonly<Record<string, number>> = {
  '.': GRASS_TILE,
  '=': PATH_TILE,
  '~': WATER_TILE,
  ':': SAND_TILE,
  _: STONE_TILE,
  '#': WALL_TILE,
  ',': MARSH_TILE,
  '%': MASONRY_TILE,
  '-': BOARDS_TILE,
};

/** What a letter stands up: its sprite, and the body it stops you with, as half extents. */
const PROPS: Readonly<Record<string, { sprite: string; half?: [number, number]; flat?: boolean }>> =
  {
    T: { sprite: 'tree', half: [15, 12] },
    H: { sprite: 'hardwood', half: [18, 13] },
    W: { sprite: 'willow', half: [16, 12] },
    V: { sprite: 'vein@tin', half: [26, 16] },
    I: { sprite: 'vein@iron', half: [26, 16] },
    J: { sprite: 'seam@coal', half: [26, 16] },
    h: { sprite: 'herb' },
    C: { sprite: 'crates', half: [22, 14] },
    D: { sprite: 'chest', half: [16, 10] },
    R: { sprite: 'barrels', half: [24, 14] },
    N: { sprite: 'cannon', half: [34, 14] },
    c: { sprite: 'campfire', half: [18, 10] },
    i: { sprite: 'hearth', half: [26, 10] },
    l: { sprite: 'kept-lantern', half: [10, 8] },
    n: { sprite: 'bench', half: [26, 9] },
    q: { sprite: 'bench-side', half: [11, 22] },
    y: { sprite: 'counter', half: [48, 12] },
    z: { sprite: 'shelves', half: [46, 8] },
    t: { sprite: 'tannery', half: [24, 10] },
    j: { sprite: 'still', half: [28, 12] },
  };

/** What a hidden thing is drawn as, and whether it lies flat. */
const FLAT_SECRETS: ReadonlySet<string> = new Set([
  'pond-shrine',
  'drowned-village',
  'bridge-keystone',
  'cellar-hatch',
]);

/** Whoever stands still to be talked to. */
export type PersonId = 'innkeeper' | 'ferryman' | 'outfitter' | 'fettler' | 'keeper' | 'crow';

export interface Prop extends Point {
  sprite: string;
  flat: boolean;
}
export interface Stander extends Point {
  id: PersonId;
}
export interface FixedFoe extends Point {
  /** `k` and `K` hold the way in to whoever is at the back; `o` and `O` are only in the way of the sacks. */
  mark: 'k' | 'K' | 'o' | 'O' | 'b';
}

export interface Layout {
  map: number[][];
  width: number;
  height: number;
  start: Point;
  exits: { at: Point; index: 0 | 1 }[];
  spawns: Point[];
  find: Point;
  props: Prop[];
  blockers: Bounds[];
  gate: Bounds | null;
  foes: FixedFoe[];
  sacks: Point[];
  people: Stander[];
  secret: (Point & { id: SecretId }) | null;
  /** Whether the sea comes in here. Its sand is what goes under, and nothing else does. */
  tidal: boolean;
}

export interface PlaceArt {
  text: string;
  setting: ZoneSetting;
  /** What is under a letter with no ground beside it. */
  ground: string;
  secret?: SecretId;
  /** Who the digits are. */
  people?: readonly PersonId[];
  tidal?: boolean;
}

export function layOut(art: PlaceArt): Layout {
  const lines = art.text.split('\n').filter((line) => line.trim() !== '');
  const indent = Math.min(...lines.map((line) => line.length - line.trimStart().length));
  const rows = lines.map((line) => line.slice(indent).trimEnd());
  const cols = Math.max(...rows.map((row) => row.length));
  const layout: Layout = {
    map: [],
    width: cols * TILE_SIZE,
    height: rows.length * TILE_SIZE,
    start: { x: 0, y: 0 },
    exits: [],
    spawns: [],
    find: { x: (cols * TILE_SIZE) / 2, y: (rows.length * TILE_SIZE) / 2 },
    props: [],
    blockers: [],
    gate: null,
    foes: [],
    sacks: [],
    people: [],
    secret: null,
    tidal: art.tidal ?? false,
  };
  rows.forEach((row, r) => {
    if (row.length !== cols) throw new Error(`row ${r} is ${row.length} wide, not ${cols}: ${row}`);
    const line: number[] = [];
    for (let c = 0; c < cols; c += 1) {
      const key = row[c]!;
      const own = GROUND[key];
      // A letter stands on whatever ground is beside it that can be stood on.
      const beside = [line[c - 1], ...[...row.slice(c + 1)].map((k) => GROUND[k])].find(
        (tile) => tile !== undefined && !BLOCKING_TILES.includes(tile),
      );
      line.push(own ?? (key === 'u' ? WATER_TILE : (beside ?? GROUND[art.ground]!)));
      if (own !== undefined) continue;
      const at = { x: (c + 0.5) * TILE_SIZE, y: (r + 0.5) * TILE_SIZE };
      const prop = PROPS[key];
      if (prop) {
        layout.props.push({ ...at, y: at.y + 12, sprite: prop.sprite, flat: prop.flat ?? false });
        if (prop.half)
          layout.blockers.push({
            left: at.x - prop.half[0],
            right: at.x + prop.half[0],
            top: at.y + 8 - prop.half[1],
            bottom: at.y + 8 + prop.half[1],
          });
        // Nothing blocks a wall it stands against twice over: an animal grown wide would snag on it.
        continue;
      }
      if (key === '@') layout.start = at;
      else if (key === 'A' || key === 'B') layout.exits.push({ at, index: key === 'A' ? 0 : 1 });
      else if (key === 's') layout.spawns.push(at);
      else if (key === 'F') layout.find = at;
      else if (key === 'x') layout.sacks.push(at);
      else if ('kKoOb'.includes(key)) layout.foes.push({ ...at, mark: key as FixedFoe['mark'] });
      else if (key === '?' || key === 'u') {
        if (!art.secret) throw new Error('a place with a hidden thing and no name for it');
        layout.secret = { ...at, id: art.secret };
        layout.props.push({
          ...at,
          y: at.y + 30,
          sprite: art.secret,
          flat: FLAT_SECRETS.has(art.secret),
        });
      } else if (key === 'G') {
        const box = {
          left: c * TILE_SIZE,
          right: (c + 1) * TILE_SIZE,
          top: r * TILE_SIZE,
          bottom: (r + 1) * TILE_SIZE,
        };
        layout.gate = layout.gate
          ? {
              left: Math.min(layout.gate.left, box.left),
              right: Math.max(layout.gate.right, box.right),
              top: Math.min(layout.gate.top, box.top),
              bottom: Math.max(layout.gate.bottom, box.bottom),
            }
          : box;
      } else if (/[1-9]/.test(key)) {
        const id = art.people?.[Number(key) - 1];
        if (!id) throw new Error(`nobody is ${key}`);
        layout.people.push({ ...at, id });
        layout.blockers.push({
          left: at.x - 16,
          right: at.x + 16,
          top: at.y - 10,
          bottom: at.y + 12,
        });
      } else throw new Error(`nothing is written ${key}`);
    }
    layout.map.push(line);
  });
  return layout;
}

export const PLACES = {
  // --- Candle Strand ---------------------------------------------------------
  'strand-1': {
    setting: 'open',
    ground: ':',
    text: `
    TT..A..T..B..T.
    ...............
    :::::::::::::::
    ::s:::::::::s::
    :::::::::::::::
    ~~:::::F:::::::
    ~~~::::::::::::
    ~~~:::::::::::~
    ~~:::::::::::~~
    ~:::s:::::s::~~
    :::::##:::::::~
    :::::##::::::::
    :s:::::::::::s:
    ::::::::::#::::
    :::::::::::::::
    ~:::::::::::::~
    ~~:::::::::::~~
    ~~~:::@:::::~~~
    ~~~~::::::~~~~~
  `,
  },
  'strand-2': {
    setting: 'open',
    ground: ':',
    secret: 'warden-niche',
    text: `
    ~~~~~:A::::B:T.
    ~~~~~::::::::..
    ~~?_::::::::::.
    ~~~_:s:::::s:::
    ~~~::::::::::::
    ~~:::::::::::::
    ~::::##:::::s::
    ~::::::::::::::
    ~~:s::::F::::::
    ~~~::::::::::~~
    ~~~~:::::::~~~~
    ~~~:::::::::~~~
    ~~::s:::::s:::~
    ~:::::::#::::::
    :::::::::::::::
    :::::::::::::::
    ::::::@::::::::
    ::::::::::::~~~
  `,
  },
  'strand-3': {
    setting: 'open',
    ground: ':',
    text: `
    ~~~:A:::~::B:~~
    ~~:::::~~~:::~~
    ~:::::~~~~~:::~
    ::s:::~~~~~::s:
    ::::::~~~~~::::
    :::::::~~~:::::
    :::::::::::::::
    :s:::::F:::::s:
    :::::::::::::::
    ::C:::::::::C::
    :::::::::::::::
    ::::s:::::s::::
    ~:::::::::::::~
    ~~::::::::::~~~
    ~~~::::@:::~~~~
    ~~~~:::::::~~~~
  `,
  },
  // --- The New Cut -----------------------------------------------------------
  'cut-1': {
    setting: 'open',
    ground: '_',
    text: `
    ####A_____B####
    ###_________###
    ##V__s___s___##
    ##___________##
    ##_____F_____##
    #____________##
    #__##_____s__##
    #__##_________#
    #_____________#
    #s______V____s#
    ##____________#
    ##________##__#
    ##_s______##__#
    #_____________#
    #___________I##
    ##_____@_____##
    ###_________###
  `,
  },
  'cut-2': {
    setting: 'open',
    ground: '_',
    secret: 'broken-cell',
    text: `
    ##A____#____B##
    ##_____#_____##
    #______#__s___#
    #_s___________#
    #_____________#
    ###___F____####
    ###________####
    #______________
    #____s________#
    #_________s___#
    ##V_______#####
    ##________?_###
    #_____________#
    #__s_______s__#
    #_____##______#
    ##____##_____##
    ##__I___@___###
    ###_________###
  `,
  },
  'cut-3': {
    setting: 'open',
    ground: '_',
    text: `
    #####_A__B#####
    ####______#####
    ###________####
    ##__s_____s_###
    #____________##
    #__I_________##
    #______F______#
    ##____________#
    ##_s_______s__#
    #____####_____#
    #____####_____#
    #_____________#
    ##___s____s__##
    ##___________##
    ###_________###
    ####__@___#####
    ####______#####
  `,
  },
  // --- The East Road ---------------------------------------------------------
  'road-1': {
    setting: 'open',
    ground: '.',
    text: `
    T..=A=.T.=B=..T
    ...===...===...
    .s..===.===..s.
    .....=====.....
    T.....===.....T
    ......===......
    ..C...=F=...h..
    ......===......
    .s....===....s.
    ......===......
    T.....===..C..T
    .....====......
    .....===.......
    ..s..===..s..T.
    .....===.......
    T....===.......
    .....=@=....h..
    T....===.....T.
  `,
  },
  'road-2': {
    setting: 'open',
    ground: '.',
    secret: 'lamp-niche',
    text: `
    T.=A=....=B=.T.
    ..===....===...
    ..=========....
    %%%__=====__%%%
    %?___________s%
    %_____________%
    %____s________%
    %______F______%
    ______________%
    __s___________%
    %_________s___%
    %__%%_____%%__%
    %_____________%
    %%%___===___%%%
    .s....===....s.
    ......===......
    T.....=@=.....T
    ......===...h..
  `,
  },
  'road-3': {
    setting: 'open',
    ground: '.',
    text: `
    .T.=A=.T..=B=.T
    ....==....==...
    s...===..===..s
    .....======....
    T.....===......
    ..~~~.===..C...
    .~~~~~===......
    .~~~~~=F=....s.
    ..~~~.===......
    .s....===......
    ......===...T..
    T..C..===......
    ......===...s..
    ...s..===......
    ......===......
    .T....===.....T
    ......=@=......
    ......===...T..
  `,
  },
  // --- Old Mill Road ---------------------------------------------------------
  'mill-1': {
    setting: 'open',
    ground: '.',
    secret: 'pond-shrine',
    text: `
    H.=A=.....=B=.H
    ..===.....===..
    ...===...===...
    .s..=======..s.
    H.....===.....H
    ..~~W.===......
    .~~~~.===......
    .~~~~u=F=...s..
    W~~~~~===......
    ..~~~W===......
    ......===....H.
    .s....===......
    H.....===...s..
    ....s.===......
    ......===......
    H.....===....H.
    ......=@=......
    ..H...===......
  `,
  },
  'mill-2': {
    setting: 'open',
    ground: '.',
    secret: 'charter-ledger',
    text: `
    H..=A=.H.=B=..H
    ....==...===...
    .H..==..===..s.
    .s..=====......
    %%%%%.==.......
    %?__%.==....H..
    %____.==.......
    %___%.F=...s...
    %%_%%.==.......
    ......===......
    .s....===....H.
    ......===......
    H.....===......
    ...s..===..s...
    ......===......
    H.....===.....H
    ......=@=......
    ...H..===..H...
  `,
  },
  'mill-3': {
    setting: 'open',
    ground: '.',
    text: `
    W~~~~~A.H.B.~~W
    .~~~~......~~~.
    ..~~........~~.
    W...s.....s...W
    ...............
    ...............
    .H.....F.....H.
    ...............
    .s...........s.
    ......c........
    ...............
    H.............H
    ....s.....s....
    ...............
    .W~~.......~~W.
    .~~~~.....~~~~.
    .~~~~..@..~~~~.
    W~~~~.....~~~~W
  `,
  },
  // --- Blackwater Fen --------------------------------------------------------
  'fen-1': {
    setting: 'marsh',
    ground: ',',
    secret: 'kept-lantern',
    text: `
    ~~,,A,,~~,,B,,~
    ~,,,,,,~~,,,,,~
    ~,,s,,,,,,,s,,~
    ~~,,,,,,,,,,,~~
    ~~~,,,,,,,,,~~~
    ~~,,,,,F,,,,,~~
    ~,,,~~,,,,,,,,~
    ,,s,~~,,,,,,s,,
    ,,,,,,,,,,,,,,,
    ~,,,,,,,,,,?,,~
    ~~,,,,,,,,,,,~~
    ~,,s,,,,,~~,,,~
    ,,,,,,,,,~~,s,,
    ,,,,,,,,,,,,,,,
    ~,,,,,,,,,,,,,~
    ~~,,,,@,,,,,~~~
    ~~~,,,,,,,,~~~~
  `,
  },
  'fen-2': {
    setting: 'marsh',
    ground: ',',
    secret: 'drowned-village',
    text: `
    ~~~,A,~~~~,B,~~
    ~~,,,,,~~,,,,,~
    ~~,,s,,,,,,s,,~
    ~~~,,,,,,,,,,~~
    ~~~~,,,,,,,,,,~
    ~~~~u,,F,,,,,,,
    ~~~~,,,,,,,,s,,
    ~~~,,,,,~~~,,,,
    ~,,,,,,,~~~,,,~
    ,,s,,,,,,~,,,,~
    ,,,,,,,,,,,,,~~
    ~,,,,h,,,,,s,~~
    ~~,,,,,,,,,,,,~
    ~~~,s,,,,,,,,,~
    ~~~,,,,,,h,,~~~
    ~~~~,,,@,,,~~~~
    ~~~~,,,,,,,~~~~
  `,
  },
  'fen-3': {
    setting: 'marsh',
    ground: ',',
    text: `
    ~~~,,A,,,,B,,~~
    ~~,,,,,,,,,,,~~
    ~,,,,,~~~,,,,,~
    ~,s,,~~~~~,,s,~
    ,,,,,~~~~~,,,,,
    ,,,,,,~~~,,,,,,
    ~,,,,,,,,,,,,,~
    ~,s,,,,F,,,,s,~
    ~,,,,,,,,,,,,,~
    ,,,,,,l,,,,,,,,
    ,,,,,,,,,,,,,,,
    ~,,,s,,,,,s,,,~
    ~~,,,,,,,,,,,~~
    ~~~,,,,,,,,,~~~
    ~~,,,,,@,,,,~~~
    ~~~,,,,,,,,~~~~
  `,
  },
  // --- The Deep Cut ----------------------------------------------------------
  'deep-1': {
    setting: 'underground',
    ground: '_',
    text: `
    ##A___###___B##
    ##____###____##
    #_____________#
    #__s_______s__#
    #_____________#
    ##____F_____J##
    ##__________###
    #___##________#
    #___##_____s__#
    #_s___________#
    #_____________#
    ##J______##___#
    ##_______##___#
    #__s_______s__#
    #_____________#
    ##_____@_____##
    ###_________###
  `,
  },
  'deep-2': {
    setting: 'underground',
    ground: '_',
    secret: 'makers-mark',
    text: `
    %%%%_A___B_%%%%
    %%%_________%%%
    %%__s_____s__%%
    %?___________%%
    %%___________%%
    %%__%%_F_%%__%%
    %%__%%___%%__%%
    %____________%%
    %_s________s__%
    %_____________%
    ##___________##
    #______________
    #__s_______s__#
    #_____________#
    ##J_________J##
    ###____@____###
    ####_______####
  `,
  },
  'deep-3': {
    setting: 'underground',
    ground: '_',
    secret: 'sealed-door',
    text: `
    ###############
    %%%%%%%?%%%%%%%
    A_____________B
    _______________
    %__s________s_%
    %_____________%
    %______F______%
    %_____________%
    ##___________##
    #_s_________s_#
    #____~~~______#
    #____~~~______#
    #_____________#
    ##__s_____s__##
    ##___________##
    ###____@____###
    ####_______####
  `,
  },
  // --- Greyford, where nobody is trying to kill you --------------------------
  greyford: {
    setting: 'open',
    ground: '.',
    secret: 'bridge-keystone',
    people: ['outfitter', 'fettler', 'crow'],
    text: `
    H..=A=...=B=..H
    ...===...===...
    ....===.===....
    ..T..=====..T..
    t.....===......
    ......===...jC.
    .1....===....2.
    ......===......
    .......F.......
    ....c.===...3..
    ......===......
    ......===......
    ~~~~~~___~~~~~~
    ~~~~~u___~~~~~~
    ~~~~~~___~~~~~~
    ......===......
    .T....=@=....T.
    ......===......
  `,
  },
  // --- The Wet Boot ----------------------------------------------------------
  inn: {
    setting: 'open',
    ground: '-',
    secret: 'cellar-hatch',
    people: ['innkeeper', 'ferryman'],
    text: `
    %%%%%%%%%%%
    %%%%%%%%%%%
    %-z---i---%
    %---------%
    %1y-----2q%
    %---------%
    %---------%
    %----@----%
    %---------%
    %?-------n%
    %%%%-A-%%%%
    ....===....
    ....===....
  `,
  },
  // --- The Cutthroat's Cellar ------------------------------------------------
  cellar: {
    setting: 'underground',
    ground: '_',
    secret: 'strongbox',
    text: `
    ##################################
    ##%%%%%%%%%%%%%%##%%%%%%%%%%%%%%##
    ##%_____x______%##%___________%A%#
    ##%_o________o_%##%___________%_%#
    ##%____________%##%______b______%#
    ##%___%%__%%___%##%___________%%%#
    ##%___%%__%%___%##%___________%###
    ##%____o_______%##%___________%###
    ##%____________%##%%%%%GGG%%%%%###
    ##%%%%%____%%%%%##%%%%%___%%%%%###
    ######%____%######%_____k_____%###
    #%%%%%%____%%%%%%%%___________%###
    #%____________________________%###
    #%_________k__________k_______%###
    #%_________________________%%_%###
    #%___k_____________________%%_%###
    #%____________%%%%%___________%###
    #%____________%###%_____k_____%###
    #%____________%###%___________%###
    #%%%%______%%%%###%%%%%___%%%%%###
    ####%__@___%#######%__%___%__%####
    ####%______%#######%__%___%__%####
    ####%%%%%%%%#######%__________%###
    ###################%__o____o__%###
    ###################%__________%###
    ###################%_____________?
    ###################%____x_____%%%#
    ###################%%%%%%%%%%%%###
  `,
  },
  // --- Brinebeard's Grotto ---------------------------------------------------
  // Two heights: the sand goes under when the tide comes in, and the rock and
  // the planks never do. Every room has some of each, with sand between.
  grotto: {
    setting: 'underground',
    ground: '_',
    secret: 'figurehead',
    tidal: true,
    text: `
    ####################################
    ###########___N___N__N___###########
    ##########___::::::::::A__##########
    ##########__::::::::::::__##########
    ##########:::::::__:::::::##########
    ##########::::::_b__::::::##########
    ##########::::::____::::::##########
    ##########:::::::__:::::::##########
    ##########___:::::::::::__##########
    ##########__:::::::::::___##########
    ###########:::::____:::::###########
    ################GGGG################
    ################____################
    #####_C__:::::::____::::::____######
    #####___:::::::::::::::::::___######
    #####::::___::R:::::~~~~~~::::######
    ######::::__::--------k---:::#######
    ######:k::::::------------::::######
    #####:::::::::::::K:~~~~~~::::::?:##
    #####___::::::::::::::::::__R_::::##
    #####____:::::::___::::::::___#:::##
    ################___############:O:##
    ################___############___##
    ########___::::_____:::::::####_o_##
    ##xD_C##__:::::::::::::::::####___##
    ##__o_##::::K::::~~::__:::::###:::##
    ##____##:::___:::~~::___::::###:::##
    ##__:::::::____:::::::__:::::::___##
    ##__::::::::___:::::::k::::::::__x##
    ##_O__##::::::::____::::::::########
    ##R___##~~:::::______::::~~~########
    ########~~:::::__@___::::~~~########
    ####################################
    ####################################
  `,
  },
  // --- The Sunken Barrow -----------------------------------------------------
  barrow: {
    setting: 'underground',
    ground: '_',
    secret: 'sea-light-frieze',
    text: `
    ################%_____%################
    ################%__@__%################
    ################%_____%################
    #########%%%%%%%%_____%%%%%%%%#########
    #########%_________________~~%#########
    #########%_________________~~%#########
    #########%__k________________%#########
    #########%___________________%#########
    #########%________k_______k__%#########
    #########%~~_________________%#########
    #########%~~_________________%#########
    #########%%%%%%%%%___%%%%%%%%%#########
    #################%___%#################
    #################%___%#################
    %%%%%%%%%%%%%%%%%%___%%%%%%%%%%%%%%%%%%
    %_________?___________________________%
    %__k_______k_______________k_______k__%
    %__________________k__________________%
    %%%____%%%%%%%%%%GGGGG%%%%%%%%%%____%%%
    %_________~~%#%_________%#%~~_________%
    %_________~~%#%_________%#%~~_________%
    %___________%#%_________%#%___________%
    %_o_________%#%_________%#%_________o_%
    %___________%#%_________%#%___________%
    %_________o_%#%____b____%#%_o_________%
    %~~___x_____%#%_________%#%_____x___~~%
    %~~_________%#%~~_____~~%#%_________~~%
    %%%%%%%%%%%%%#%~~_____~~%#%%%%%%%%%%%%%
    ##############%%%%%%%%%%%##############
  `,
  },
} as const satisfies Record<string, PlaceArt>;

export type PlaceId = keyof typeof PLACES;
