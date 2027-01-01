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
/** Dress a zombie as a scientist: goggles, and a long lab coat hanging open over a shirt and tie. */
function labCoat(view, head, body, legs) {
  const paint = (row, x, keys) => row.slice(0, x) + keys + row.slice(x + keys.length);
  const coatTails = legs.map((row, i) => (i === 0 ? row.replace(/P/g, 'T') : row));
  const long = [...body.slice(0, 4), body[4].replace(/N/g, 'T')];
  const goggles = { front: [4, 4, 'kRkkkkRk'], side: [4, 4, 'kkkkkkRk'], back: [3, 4, 'kkkkkkkk'] }[view];
  const face = head.map((row, i) => (i === goggles[0] ? paint(row, goggles[1], goggles[2]) : row));
  if (view !== 'front') return [...face, ...long, ...coatTails];
  const open = ['SKKS', 'SKKS', '.KS.', '.NN.', '.NN.']; // what shows between the two sides of the coat
  const front = long.map((row, i) => [...row].map((ch, x) => (x > 5 && x < 10 && open[i][x - 6] !== '.' ? open[i][x - 6] : ch)).join(''));
  return [...face, ...front, ...coatTails];
}

// The people you heal, arms out for a hug, dressed for where they live. Keyed by theme: each
// section's zombies turn into its scientist (see doctors.js) and then these, in order.
//    pal    their colours: G skin, h hair, T top, t its darker parts, N trousers, B shoes
//    hat    its rows replace the head's from the top (`long` is for long hair)
//    body   5 rows, `legs` 4 rows
const RESIDENTS = (() => {
  const SKIN = { light: '#f3d0a8', fair: '#e0ac7c', tan: '#c68a56', brown: '#8d5a32', dark: '#5c3a1e' };
  const HAIR = { black: '#1e1410', brown: '#5a3a1e', blonde: '#d8a840', auburn: '#8a3418', grey: '#a8a8b0' };
  const SHORT = [
    '................',
    '.....hhhhhh.....',
    '....hhhhhhhh....',
    '....hGGGGGGh....',
    '....GRGGGGRG....',
    '....GGGGGGGG....',
    '.....GDDDDG.....',
  ];
  const LONG = [
    '................',
    '.....hhhhhh.....',
    '....hhhhhhhh....',
    '...hhGGGGGGhh...',
    '...hGRGGGGRGh...',
    '...hGGGGGGGGh...',
    '...hhGDDDDGhh...',
  ];
  const LEGS = ['....NNN..NNN....', '....NNN..NNN....', '....BBB..BBB....', '................'];
  const BARE_LEGS = ['....GGG..GGG....', '....GGG..GGG....', '....BBB..BBB....', '................'];
  const BOOTS = ['....NNN..NNN....', '....BBB..BBB....', '....BBB..BBB....', '................'];
  const person = ({ pal, long = false, hat = [], body, legs = LEGS }) => ({
    pal: { R: '#202030', D: '#b04848', ...pal },
    rows: [...hat, ...(long ? LONG : SHORT).slice(hat.length), ...body, ...legs],
  });

  // An astronaut in an open helmet; `T` is the colour of their stripes.
  const astronaut = (skin, hair, stripe) => person({
    pal: { G: skin, h: hair, W: '#eef0f8', g: '#a8aec4', T: stripe, N: '#d4d8e6', B: '#7a82a0', r: '#e04040', b: '#4a8ae0' },
    hat: [
      '.....WWWWWW.....',
      '....WWWWWWWW....',
      '...WWhhhhhhWW...',
      '...WhGGGGGGhW...',
      '...WGRGGGGRGW...',
      '...WGGGGGGGGW...',
      '....WGDDDDGW....',
    ],
    body: [
      '..WWTggggggTWW..',
      '..gTWgrbggWWTg..',
      '..g.WggggggW.g..',
      '....WWWWWWWW....',
      '....gTWWWWTg....',
    ],
  });
  // A scientist in a clean lab coat.
  const labWorker = (skin, hair, shirt, long) => person({
    long, pal: { G: skin, h: hair, T: '#f4f6fa', t: '#c4ccd8', U: shirt, K: '#2a3a5a', N: '#3a4a6a', B: '#2a2a34' },
    body: [
      '..TTTtUKKUtTTT..',
      '..T.TTUKKUTT.T..',
      '..G.TTUKKUTT.G..',
      '....TtUUUUtT....',
      '....TTNNNNTT....',
    ],
    legs: ['....TTN..NTT....', ...LEGS.slice(1)],
  });

  return {
    // A gardener: a straw hat, and dungarees over a green shirt.
    grass: [person({
      pal: { G: SKIN.brown, h: HAIR.black, T: '#6ac050', N: '#3a6a9a', B: '#6a4420', S: '#e8cc78', s: '#4a8a38', y: '#ffd23f' },
      hat: ['.....SSSSSS.....', '.....SSSSSS.....', '.....ssssss.....', '..SSSSSSSSSSSS..'],
      body: ['..TTTNTTTTNTTT..', '..G.TNTTTTNT.G..', '..G.NNNyyNNN.G..', '....NNNNNNNN....', '....NNNNNNNN....'],
    })],
    // A cowboy hat and a striped poncho.
    sand: [person({
      long: true, pal: { G: SKIN.light, h: HAIR.brown, T: '#d8603a', t: '#f0d890', u: '#3a9a98', N: '#8a6a40', B: '#6a3c18', C: '#c89858', c: '#6a3c18' },
      hat: ['......CCCC......', '.....CCCCCC.....', '..C..cccccc..C..', '..CCCCCCCCCCCC..'],
      body: ['..GTTTTTTTTTTG..', '..GttttttttttG..', '...uuuuuuuuuu...', '...TTTTTTTTTT...', '....t.tttt.t....'],
    })],
    // A headband, mud-splashed overalls and wellington boots.
    mud: [person({
      pal: { G: SKIN.fair, h: HAIR.auburn, T: '#d8b878', N: '#7a5230', m: '#4a2e16', B: '#3a6a3a', o: '#7ab04a' },
      hat: [...SHORT.slice(0, 2), '....oooooooo....'],
      body: ['..TTTNTTTTNTTT..', '..G.TNTTTTNT.G..', '..G.NNNNmNNN.G..', '....NmNNNmmN....', '....NNmNNNNN....'],
      legs: BOOTS,
    })],
    // Sunglasses on, a flower behind the ear, and a pastel shirt with lilac shorts.
    sunset: [person({
      long: true, pal: { G: SKIN.brown, h: HAIR.brown, T: '#a8ecd0', t: '#ffb8d8', N: '#c8b0f0', B: '#ffd8a0', k: '#4a3a6a', M: '#ff9a6a', f: '#ffb0d0', y: '#fff0a0' },
      hat: ['................', '.....hhhhhhff...', '....hhhhhhfyf...', '...hhGGGGGGff...', '...hkkMGGkMkh...'],
      body: ['..TTtTTGGTTtTT..', '..G.TTTTTtTT.G..', '..G.TtTTTTTT.G..', '....TTTTtTTT....', '....NNNNNNNN....'],
      legs: BARE_LEGS,
    })],
    // A caver: a helmet with a lamp, a harness and purple crystal-hunting overalls.
    stone: [person({
      pal: { G: SKIN.light, h: HAIR.brown, T: '#7a6a94', t: '#4e4264', N: '#4e4264', B: '#6a3c18', O: '#e0962a', o: '#9a5e14', L: '#fff4b0', k: '#2c2628' },
      hat: ['.......LL.......', '.....OOLLOO.....', '....OOOOOOOO....', '....oooooooo....'],
      body: ['..TTkTTTTTTkTT..', '..G.TkTTTTkT.G..', '..G.TTkTTkTT.G..', '....kkkOOkkk....', '....NNNNNNNN....'],
    })],
    // A diver: the mask pushed up, a wetsuit with bright trim, and fins.
    water: [person({
      pal: { G: SKIN.fair, h: HAIR.black, T: '#2a5a9a', t: '#2ad0c8', N: '#2a5a9a', B: '#f8c830', k: '#20242e', M: '#9ae0ff' },
      hat: ['................', '.....hhhhhh.....', '....kMMkkMMk....', '....kMMkkMMk....'],
      body: ['..TTtTTTTTTtTT..', '..T.TtTTTTtT.T..', '..G.TTttttTT.G..', '....TTTTTTTT....', '....TtTTTTtT....'],
      legs: ['....NNN..NNN....', '....NNN..NNN....', '...BBBB..BBBB...', '..BBBBB..BBBBB..'],
    })],
    // A red headscarf, a leafy green shirt and khaki trousers.
    jungle: [person({
      long: true, pal: { G: SKIN.dark, h: HAIR.black, T: '#3a8a3e', t: '#8acc50', N: '#b09a5c', B: '#5a3818', r: '#e0622a', u: '#6a3a1a' },
      hat: ['................', '.....rrrrrr.....', '....rrrrrrrrrr..'],
      body: ['..TTtTTTTtTTTT..', '..G.TTtTTTTt.G..', '..G.tTTTtTTT.G..', '....TTTtTTTT....', '....uuuuuuuu....'],
      legs: BOOTS,
    })],
    // A bobble hat, a scarf and a puffy blue coat.
    ice: [person({
      pal: { G: SKIN.light, h: HAIR.blonde, T: '#5a9ad8', t: '#3a70ac', N: '#34466a', B: '#7a4a28', W: '#ffffff', r: '#e04858' },
      hat: ['......WWWW......', '.....rrrrrr.....', '....rWrrWrrW....', '....WWWWWWWW....'],
      body: ['..TTrrrrrrrrTT..', '..TTTTTTrrTTTT..', '..W.tttttrrt.W..', '....TTTTTrrT....', '....WWWWWWWW....'],
      legs: BOOTS,
    })],
    // A volcano firefighter: a red helmet, and an orange coat with bright stripes.
    fire: [person({
      pal: { G: SKIN.tan, h: HAIR.black, T: '#e8702a', t: '#ffe870', N: '#3a2a2a', B: '#1a1418', H: '#d82a20', n: '#8a1410', y: '#ffd23f' },
      hat: ['......HHHH......', '.....HHyyHH.....', '....HHHyyHHH....', '...nnnnnnnnnn...'],
      body: ['..TTTTTnnTTTTT..', '..t.TTTnnTTT.t..', '..G.tttttttt.G..', '....TTTnnTTT....', '....tttttttt....'],
    })],
    // A black cape lined with red, over a white ruffled shirt.
    castle: [person({
      long: true, pal: { G: '#f0d8c4', h: '#2a1a24', T: '#2e2632', t: '#b01c2c', U: '#f0eef4', N: '#3a3040', B: '#5a4a54', j: '#ff4a5c' },
      body: ['..TTtUUjjUUtTT..', '..GTtUUUUUUtTG..', '..GTttUUUUttTG..', '...TtNNNNNNtT...', '...TtNNNNNNtT...'],
      legs: ['...TtNN..NNtT...', '...T.NN..NN.T...', '.....BB..BB.....', '................'],
    })],
    // Dyed hair, a glowing visor and a neon-trimmed jacket.
    city: [person({
      pal: { G: SKIN.light, h: '#ff5ac8', T: '#3a2a6a', t: '#40f0f0', U: '#ff6ad0', N: '#1e1a30', B: '#40f0f0', v: '#40f0f0' },
      hat: ['.......hhh......', '.....hhhhhhh....', '....hhhhhhhh....', '....hGGGGGGh....', '....vvvvvvvv....'],
      body: ['..TTtTUUUUTtTT..', '..t.TtTUUTtT.t..', '..G.TTtTTtTT.G..', '....TTTttTTT....', '....NNNNNNNN....'],
    })],
    // A flyer: a leather cap with goggles, a white scarf and a fleecy jacket.
    wind: [person({
      long: true, pal: { G: SKIN.dark, h: HAIR.black, T: '#dfe6ee', t: '#a8b4c4', N: '#6a7686', B: '#4a2e1a', H: '#9a6234', k: '#2a1c10', M: '#9ae0ff', W: '#ffffff', s: '#8ac0e8' },
      hat: ['.....HHHHHH.....', '....HHHHHHHH....', '....kMMkkMMk....'],
      body: ['..TTssssssssTT..', '..T.TTTTssTT.T..', '..G.TTTTssTT.G..', '....TtTTTsTT....', '....WWWWWWWW....'],
    })],
    // A yellow helmet with a black stripe, and a yellow and black suit with a lightning bolt.
    electric: [person({
      pal: { G: SKIN.tan, h: HAIR.brown, T: '#f0e030', t: '#1c1c20', N: '#1c1c20', B: '#f0e030', Y: '#f8e838', y: '#b8a418', k: '#1c1c20', W: '#fffce0' },
      hat: ['.....YYkkYY.....', '....YWYkkYYY....', '....YYYkkYYY....', '....kkkkkkkk....', '....YRGGGGRY....', '....YGGGGGGY....', '.....yDDDDy.....'],
      body: ['..TTttttYtttTT..', '..t.tttYYttt.t..', '..k.ttYYYYtt.k..', '....tttYYttt....', '....TTTYTTTT....'],
    })],
    space: [astronaut(SKIN.light, HAIR.auburn, '#4a8ae0'), astronaut(SKIN.brown, HAIR.grey, '#e8a838')],
    lab: [labWorker(SKIN.fair, HAIR.grey, '#8ac8a0', false), labWorker(SKIN.dark, HAIR.black, '#a8c8f0', true)],
  };
})();
