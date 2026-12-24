'use strict';
// Pixel art for walking legs, zombies and the people you heal. (See gfx/sprites.js for how the
// text becomes pictures; the player's outfits are in costumes.js.)

const LEGS_FRONT = [
  ['....PPP..PPP....', '....PPP..PPP....', '....BBB..BBB....', '................'],
  ['....PPP..PPP....', '....BBB..PPP....', '.........BBB....', '................'],
  ['....PPP..PPP....', '....PPP..BBB....', '....BBB.........', '................'],
];
const LEGS_SIDE = [
  ['.....PP.PP......', '.....PP.PP......', '.....BB.BBB.....', '................'],
  ['.....PPPPP......', '....PP...PP.....', '...BB.....BB....', '................'],
  ['.....PPPPP......', '.....PPPP.......', '....BBBBBB......', '................'],
];

// Heads seen from the front, behind and the side (facing right). Zombies walk on
// the player's legs, barefoot, lurching from side to side with their arms out.
const ZOMBIE_HEAD = {
  front: [
    '................',
    '.....hhhhhh.....',
    '....hhhhghhh....',
    '....GgGGGGGG....',
    '....GRGGGGRG....',
    '....GGGGGGGG....',
    '.....GDDDDG.....',
  ],
  back: [
    '................',
    '.....hhhhhh.....',
    '....hhhhhhhh....',
    '....hhghhhhh....',
    '....hhgghhhh....',
    '....GhhhhhhG....',
    '.....GggggG.....',
  ],
  side: [
    '................',
    '.....hhhhhh.....',
    '....hhhghhhh....',
    '....hhhGGGGG....',
    '....hhgGGGRG....',
    '....hhGGGGGG....',
    '.....GGGGDD.....',
  ],
};
const SPIKY_HAIR = [
  '.....h..h..h....',
  '....hhh.hh.hh...',
  '....hhhhghhh....',
];
// Bodies: standing, then a step with each foot. One arm reaches as the other drops.
const ZOMBIE_BODY = {
  front: [
    [
      '..GGTTTTTTTTGG..',
      '..G.TTtTTTTT.G..',
      '....TTTTTtTT....',
      '....TtTTTTTT....',
      '....NNNNNNNN....',
    ],
    [
      '..GGTTTTTTTTG...',
      '..G.TTtTTTTTGGG.',
      '..G.TTTTTtTT....',
      '....TtTTTTTT....',
      '....NNNNNNNN....',
    ],
    [
      '...GTTTTTTTTGG..',
      '.GGGTTtTTTTT.G..',
      '....TTTTTtTT.G..',
      '....TtTTTTTT....',
      '....NNNNNNNN....',
    ],
  ],
  back: [ // hands held out ahead, so they show above the shoulders
    [
      '..GGTTTTTTTTGG..',
      '..GGTTTTTTTTGG..',
      '....TTTtTTTT....',
      '....TTTTTTtT....',
      '....NNNNNNNN....',
    ],
    [
      '..GGTTTTTTTTGG..',
      '....TTTTTTTTGG..',
      '....TTTtTTTT.G..',
      '....TTTTTTtT....',
      '....NNNNNNNN....',
    ],
    [
      '..GGTTTTTTTTGG..',
      '..GGTTTTTTTT....',
      '..G.TTTtTTTT....',
      '....TTTTTTtT....',
      '....NNNNNNNN....',
    ],
  ],
  side: [
    [
      '.....TTTTTT.....',
      '....TTtTTTttGGG.',
      '....TTTTTtTGG...',
      '....TtTTTTT.....',
      '.....NNNNN......',
    ],
    [
      '.....TTTTTT.....',
      '....TTtTTttGGGG.',
      '....TTTTTTt.....',
      '....TtTTTTTGG...',
      '.....NNNNN......',
    ],
    [
      '.....TTTTTT.....',
      '....TTtTTTTGG...',
      '....TTTTTttGGGG.',
      '....TtTTTTT.....',
      '.....NNNNN......',
    ],
  ],
};
// Healed people, arms out for a hug.
const HUMAN_TOP = ZOMBIE_HEAD.front.concat(ZOMBIE_BODY.front[0]);
const HUMAN_LEGS = ['....NNN..NNN....', '....NNN..NNN....', '....GGG..GGG....', '................'];

// The same, with long hair and a dress.
const HUMAN_LONG_HAIR_TOP = [
  '................',
  '.....hhhhhh.....',
  '....hhhhhhhh....',
  '...hhGGGGGGhh...',
  '...hGRGGGGRGh...',
  '...hGGGGGGGGh...',
  '...hhGDDDDGhh...',
  '..GGTTTTTTTTGG..',
  '..G.TTtTTTTT.G..',
  '....TTTTTtTT....',
  '...TTtTTTTTTT...',
  '...TTTTTTTTtT...',
];
const HUMAN_DRESS_LEGS = ['.....GG..GG.....', '.....GG..GG.....', '....NNN..NNN....', '................'];

// A varied crowd of survivors: a mix of skin tones, hair colours and
// body shapes. Zombie i turns into PEOPLE[i % PEOPLE.length] when healed.
const SKIN = { light: '#f3d0a8', fair: '#e0ac7c', tan: '#c68a56', brown: '#8d5a32', dark: '#5c3a1e' };
const HAIR = { black: '#1e1410', brown: '#5a3a1e', blonde: '#d8a840', auburn: '#8a3418', grey: '#a8a8b0' };
const PEOPLE = [
  { body: 'short', skin: SKIN.fair,  hair: HAIR.brown,  shirt: '#e0e0e0' },
  { body: 'long',  skin: SKIN.dark,  hair: HAIR.black,  shirt: '#e0a040' },
  { body: 'short', skin: SKIN.brown, hair: HAIR.black,  shirt: '#50a0e0' },
  { body: 'long',  skin: SKIN.light, hair: HAIR.blonde, shirt: '#e070a0' },
  { body: 'short', skin: SKIN.dark,  hair: HAIR.grey,   shirt: '#80d070' },
  { body: 'long',  skin: SKIN.tan,   hair: HAIR.auburn, shirt: '#a070e0' },
  { body: 'short', skin: SKIN.light, hair: HAIR.auburn, shirt: '#e06050' },
  { body: 'long',  skin: SKIN.brown, hair: HAIR.brown,  shirt: '#40c0b0' },
];
