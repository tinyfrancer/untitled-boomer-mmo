import type { FoeKind } from './foes';
import type { PersonId } from './layouts';
import type { RegionId } from './road';

/**
 * Everything anybody says, kept short enough to be read on the move. Wick goes
 * with whoever goes next and remembers all of them, so its lines are told once
 * each and in order, across as many runs as that takes. What any of it means is
 * `docs/lore/`, and nothing here explains it.
 */
export const SECRETS = {
  'cellar-hatch': {
    name: 'The Cellar Hatch',
    line: 'The rats come up through here. It goes down a lot further than a cellar ought to.',
  },
  'warden-niche': {
    name: "The Warden's Niche",
    line: "It's cold where the light was. Can we go back now? It's pulling.",
  },
  'broken-cell': { name: 'The Broken Cell', line: "I was in there. I don't want to be in there." },
  'lamp-niche': {
    name: 'The Lamp Niche',
    line: "There was a light in here once, for people on the road. It's somebody's purse now.",
  },
  strongbox: {
    name: 'The Company Strongbox',
    line: "That isn't the Company's face on the gold. Put it away. Please.",
  },
  figurehead: {
    name: 'The Figurehead',
    line: "She was on the front of something, once. She's still looking where it was going.",
  },
  'bridge-keystone': {
    name: 'The Bridge Keystone',
    line: "There's a lamp cut into it. Whoever built this liked lamps as much as I do.",
  },
  'pond-shrine': {
    name: 'The Shrine Under the Pond',
    line: "There's carving under the water. All leaves. Somebody made that to be sad at.",
  },
  'charter-ledger': {
    name: "The First Charter's Ledger",
    line: 'Eleven years of entries, and every one of them says it was cold. Then they stop.',
  },
  'drowned-village': {
    name: 'The Drowned Village',
    line: 'Those are roofs. A whole street of them. Did they know it was coming?',
  },
  'kept-lantern': {
    name: 'The Lantern Still Burning',
    line: "There's somebody in that lantern. They're holding very still, as if something underneath might hear.",
  },
  'sealed-door': {
    name: 'The Sealed Door',
    line: 'They said no. I remember them saying no. What did I ask them for?',
  },
  'makers-mark': {
    name: "The Maker's Mark",
    line: "It's a name, with a sum cut under it. Whoever signed this wall expects to be paid.",
  },
  'sea-light-frieze': {
    name: 'The Sea-Light Frieze',
    line: 'Lights all along the sea, and the water kept back behind them. It looked smaller, with the lights on.',
  },
} as const;

export type SecretId = keyof typeof SECRETS;
export const SECRET_IDS = Object.keys(SECRETS) as SecretId[];

/** What Wick says on walking into a place: one line a visit, the first ones first. */
export const WICK: Record<RegionId, readonly string[]> = {
  strand: [
    "I don't like it out there. It's too big, and it's pulling.",
    'Keep to the sand, would you? Not the water. Just the sand.',
    "The crabs don't like me. I don't think they like anybody.",
  ],
  cut: [
    "I came down this hill once, in a hurry. I'd rather not talk about the top of it.",
    "Mind the edges. I can't catch you. I've thought about it.",
    "They're cutting the hill up for stone. I'd rather they didn't.",
  ],
  road: [
    'Good walls. Somebody built them to last, and somebody else hung rags on them.',
    "Red rags. Is that a uniform? It's not a very good uniform.",
    'This road went somewhere, once. I keep wanting to turn the other way.',
  ],
  cellar: [
    'This was a tomb before it was a cellar, and somebody kept a lamp lit in it.',
    "Quietly. Whoever's at the back is listening for us.",
    "It's cold down here, and I don't mean the air.",
  ],
  grotto: [
    'Stand on the rock. The sand is only sand some of the time.',
    "That's the sea, breathing. In, and then out. We want the out.",
    "It's only water. I keep telling myself it's only water.",
  ],
  greyford: [
    "The river talks all night. I don't mind. It's company.",
    "Somebody in this yard buys what comes up out of the old graves. I'd like a look. I don't know why.",
    'A ford, a fort, and a great many people counting things.',
  ],
  mill: [
    "Somebody in the willows said a word at me. 'Kindled.' What's kindled?",
    'Goblins: small, loud and pleased with themselves. I rather like them, from here.',
    "The willows are listening. I'm almost sure of it.",
  ],
  fen: [
    'Those lights are kept by people like the ones who put me in the hill. I know it the way you know a burn.',
    "Don't walk where it's black. I know you can't help it. Try.",
    "Those lights are watching the water. I don't think they want us to.",
  ],
  deep: [
    "Dwarf work, all of it. I know dwarf work. I don't like that I know it.",
    "I can light you this far. Past that, it's your feet and your luck.",
    "A dwarf's tunnel with a goblin's mess in it.",
  ],
  barrow: [
    'We should be quiet here. Not for us. For them.',
    'The water followed them down. Nobody asked it to.',
    "Whatever he says to me, don't listen. I'll listen.",
  ],
};

/** The very first one, and what it says to whoever comes after somebody. */
export const WAKING =
  "You were the nearest warm thing, so here I am. Don't take it personally. I'm Wick.";
export const NEXT = [
  "The last one was warm too. I'll be more careful with you.",
  "I came back. I always come back. I'm sorry about your friend.",
  "I know the way now. I'll go in front.",
  "You walk quicker than the last one. That's good. Or it isn't.",
  'Same road. I counted the steps last time, in case it helped.',
] as const;

/** The same, on a day's road. */
export const TODAY = [
  'One go at this one. Take your time. Not too much of it.',
  "I've never been this way. That makes two of us.",
  "Nobody gets a second look at today. I'd keep your eyes open.",
] as const;

/** On the king going down. */
export const KNEW = [
  "He knew me. He called me Lorn, and asked if I'd come to tend him.",
  "I did tend them, didn't I? The kings' lights.",
  'He goes out easier each time. I wish that felt better.',
] as const;

/** What a named one says when it sees you, and when it starts again. */
export const TAUNTS: Partial<Record<FoeKind, readonly string[]>> = {
  'big-rag': ['Boots off, purse out. In that order.'],
  'big-goblin': ['Big one! Me! I am the big one!'],
  hollis: [
    "You're not here for the ale, then.",
    'To me, lads! Earn it!',
    'I guarded one cart for them. Never again.',
  ],
  brinebeard: [
    "You're dripping on my floor.",
    'Bring the tide in, lads!',
    'Everything that fires! Now!',
  ],
  king: ['WHO CARRIES THE LIGHT', 'TEND ME', 'THEN PUT IT OUT'],
};

/** How things stand, for whoever has something to say about it. */
export interface Standing {
  runs: number;
  wins: number;
  /** The furthest anybody has got. */
  best: number;
  /** Whether the last one came back, and what they were. */
  last: 'none' | 'won' | 'fell';
  heirloom: string | null;
}

export type Speaker = PersonId | 'wick';
export const NAMES: Record<Speaker, string> = {
  innkeeper: 'Bess',
  ferryman: 'Pascoe',
  outfitter: 'Oona',
  fettler: 'Silas',
  keeper: 'The keeper',
  crow: 'Pocket',
  wick: 'Wick',
};

/** What somebody has to say, the most to the point first; the count of how often you have asked turns the rest over. */
export function talk(who: PersonId, now: Standing, asked: number): string {
  const lines = ((): readonly string[] => {
    switch (who) {
      case 'innkeeper':
        return [
          ...(now.last === 'won'
            ? ['You walked back in. Nobody walks back in. Sit down before you fall down.']
            : []),
          ...(now.heirloom && now.last === 'fell'
            ? [`They left you their ${now.heirloom}. It's on the peg. Don't leave it down there.`]
            : []),
          ...(now.runs === 0
            ? ["Three of you, and one road. Whoever goes, I'll keep the soup on."]
            : [
                "I put their name on the wall. There's room under it. I'd rather there wasn't.",
                "Eat something. You can't fight on an empty stomach, and I can't serve a dead man.",
              ]),
          ...(now.best >= 4
            ? [
                "Greyford, was it? Then you've seen the lights in the fen. We don't talk about those in here.",
              ]
            : []),
          "The rats aren't mine. They came with the cellar.",
        ];
      case 'ferryman':
        return [
          ...(now.runs === 0
            ? [
                "Rowed you up from Gullwick myself. It's quiet, down there. You could still go back.",
              ]
            : [
                'Brought another up from Gullwick. They keep saying yes, bless them.',
                'Hesta asks after every one I row. I tell her you were in good spirits.',
              ]),
          ...(now.wins > 0
            ? [
                "There's a rock off Gullwick had a light on it, once. Last night I'd have sworn. Well. Probably the moon.",
              ]
            : []),
          'I row anywhere the water goes. It goes more places than it used to.',
          "Gullwick's bread is better than here. Don't tell Bess.",
        ];
      case 'outfitter':
        return [
          "You look like you've come through the Cellar. So did he, once. Nobody came back up with a smile.",
          "Whatever's on the wall out there, take the lighter one. Heavy things sink.",
        ];
      case 'fettler':
        return [
          'If it came out of a grave, I never saw it. If it needs a new grip, I did.',
          "Three ways on from here, and they're all down.",
        ];
      case 'crow':
        return [
          'You smell like a cellar.',
          'The last one stood just there. I had his buttons.',
          "I wasn't talking to you. I was talking to the light.",
          'Caw. That one was free.',
        ];
      case 'keeper':
        return ["Don't touch the lantern. Don't ask who's in it."];
    }
  })();
  return lines[asked % lines.length]!;
}
