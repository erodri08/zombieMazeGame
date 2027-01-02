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

// Zombies' heads seen from the front, behind and the side (facing right). They walk on
// the player's legs, lurching from side to side with their arms out.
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
// Their arms in each pose, laid over the outfit's body: standing, then a step with each foot. One
// reaches as the other drops. `A` is sleeve, and one sleeve has been torn off.
const ZOMBIE_ARMS = {
  front: [
    ['..GA........AA..', '..G..........G..'],
    ['..GA........A...', '..G.........AGG.', '..G.............'],
    ['...A........AA..', '.GGG.........A..', '.............G..'],
  ],
  back: [ // hands held out ahead, so they show above the shoulders
    ['..GA........GA..', '..AA........GG..'],
    ['..GA........GA..', '............GG..', '.............G..'],
    ['..GA........GA..', '..AA............', '..A.............'],
  ],
  side: [
    ['................', '..........aaGGG.', '..........aGG...'],
    ['................', '.........aaGGGG.', '................', '..........aGG...'],
    ['................', '..........aGG...', '.........aaGGGG.'],
  ],
};

// What each theme's zombies wear: whatever the first of its RESIDENTS (below) does, in the same
// palette keys, but dirty, torn (# is skin showing through) and short of a shoe.
//    head     rows that replace ZOMBIE_HEAD's from the top: one list for every view, or one for each
//    front / back / side    the body, 5 rows of the middle 8 columns
//    sleeve   the sleeves' colour, if not T          tails    a coat that hangs down over the legs
//    legs     'boots', 'bare' or 'fins'              pal      extra colours
//    stain    what their clothes have faded towards, if not dirt
const ZOMBIE_OUTFITS = (() => {
  const NONE = '................', HAIR = '.....hhhhhh.....';
  return {
    grass: {
      front: ['TNTTTT#T', 'TNT#TTTT', 'NNNyyNNN', 'N#NNNNNN', 'NNNNNN#N'],
      back: ['TNTTTTNT', 'TTNTTNTT', 'TTTNNT#T', 'NNNNNNNN', 'NNN#NNNN'],
      side: ['.TTNTTT.', 'TTTNT#T.', 'TTNNNNN.', 'NNNNNNN.', '.N#NNN..'],
    },
    sand: {
      head: ['......CCCC......', '.....CCCCCC.....', '.....cccccc..C..', '..CCCCCCCCCCCC..'],
      front: ['VVrrrrVV', 'VVTrrTV#', 'V#TTTTVV', 'VVTT#TVV', 'kkkyykkk'],
      back: ['VVrrrrVV', 'VVVVVVVV', 'VVV#VVVV', 'VVVVVV#V', 'kkkkkkkk'],
      side: ['.VVVrrr.', 'VVVVTTr.', 'VV#VTTT.', 'VVVVTTT.', '.kkkky..'],
      legs: 'boots',
    },
    mud: {
      head: [NONE, HAIR, '....oooooooo....'],
      front: ['TNTTTTNT', 'TNTmTT#T', 'NNNNmNNN', 'NmNNNmmN', 'NNmNNNNN'],
      back: ['TNTTTTNT', 'TTNTTNTT', 'TmNNNNTT', 'NmmNN#NN', 'NNNNmmNN'],
      side: ['.TTNTTT.', 'TTmNTTT.', 'TNNNNNm.', 'NNmmN#N.', '.NNNmN..'],
      legs: 'boots',
    },
    sunset: { // one lens has fallen out of the sunglasses
      head: {
        front: [NONE, '.....hhhhhhff...', '....hhhhghfyf...', '....GgGGGGff....', '....kkMkGGRG....'],
        back: [NONE, '...ffhhhhhh.....', '...fyfhhghhh....', '....ffghhhhh....'],
        side: [NONE, '.....hffhhh.....', '....hfyfhhhh....', '....hhffGGGG....', '....hhkkGGRG....'],
      },
      front: ['tTGGGTtT', 'TTGGTTtT', 'TtTGTTTT', 'TTT#TtTT', 'NNNNNNNN'],
      back: ['TtTTTTtT', 'TTTTtTTT', 'TtT#TTTT', 'TTTTTtTT', 'NNNNNNNN'],
      side: ['.TtTTTG.', 'TTTTtTG.', 'TtT#TTT.', 'TTTtTTT.', '.NNNNN..'],
      legs: 'bare',
    },
    stone: {
      head: {
        front: ['.......LL.......', '.....OOLkOO.....', '....OOkOOOOO....', '....oooooooo....'],
        back: [NONE, '.....OOOOOO.....', '....OOOOOkOO....', '....oooooooo....'],
        side: [NONE, '.....OOOOOO.....', '....OOkOOOOLL...', '....oooooooLk...'],
      },
      front: ['TkTTTTkT', 'TkT#TTkT', 'TTkTTkTT', 'kkkOOkkk', 'NNNNNNNN'],
      back: ['TkTTTTkT', 'TTkTTkTT', 'TTTkkT#T', 'kkkkkkkk', 'NNNNNNNN'],
      side: ['.TTkTTT.', 'TTTkTTT.', 'TT#TkTT.', 'kkkkkkO.', '.NN#NN..'],
    },
    water: {
      head: {
        front: [NONE, HAIR, '....kMMkkMkk....', '....kMMkkkMk....'],
        back: [NONE, HAIR, '....kkkkkkkk....'],
        side: [NONE, HAIR, '....hhhhkMMk....', '....kkkkkMMk....'],
      },
      front: ['TtTTTTtT', 'TtTT#TtT', 'TTttttTT', 'T#TTTTTT', 'TtTTTTtT'],
      back: ['TtTTTTtT', 'TtTTTTtT', 'TTttttTT', 'TTTT#TTT', 'TtTTTTtT'],
      side: ['.TTtTTT.', 'TTTtTTT.', 'TTttttT.', 'T#TTTTT.', '.TtTTT..'],
      legs: 'fins',
    },
    jungle: {
      head: {
        front: [NONE, '.....rrrrrr.....', '....rrrrrrrrrr..'],
        back: [NONE, '.....rrrrrr.....', '..rrrrrrrrrr....'],
        side: [NONE, '.....rrrrrr.....', '..rrrrrrrrrr....'],
      },
      front: ['TtTTTtTT', 'TTtTT#Tt', 'tTTTtTTT', 'T#TtTTTT', 'uuuuuuuu'],
      back: ['TTtTTTtT', 'tTTTtTTT', 'TT#TTTtT', 'TtTTtTTT', 'uuuuuuuu'],
      side: ['.TtTTtT.', 'TTTtTTT.', 'TtTT#Tt.', 'TTTtTTT.', '.uuuuu..'],
      legs: 'boots',
    },
    ice: { // the padding is coming out of the coat
      head: ['......WW........', '.....rrrrrr.....', '....rWrr#rrW....', '....WWWWWWWW....'],
      front: ['rrrrrrrr', 'TTTTrrTT', 'tWttrrtt', 'TTTTT#rT', 'WWWWWWWW'],
      back: ['rrrrrrrr', 'TTTTTTTT', 'tttWWttt', 'TTTTTT#T', 'WWWWWWWW'],
      side: ['.rrrrrr.', 'TTTTTrr.', 'ttWttrt.', 'TT#TTTT.', '.WWWWW..'],
      legs: 'boots',
    },
    fire: {
      front: ['TTTnnTTT', 'TTTnn#TT', 'tttttttt', 'NTTnnTTT', 'tttt#ttt'],
      back: ['TTTTTTTT', 'TTTTNTTT', 'tttttttt', 'TTNNTT#T', 'tttttttt'],
      side: ['.TTTTTn.', 'TTTTTTn.', 'ttttttt.', 'TT#TNTn.', '.ttttt..'],
      stain: '#100010', // soot
    },
    castle: { // ghosts, so pale rather than dirty
      front: ['tUUjjUUt', 'tUU#UUUt', 'ttUUUUtt', 'tNNNNNNt', 'tN#NNNNt'],
      back: ['TTTTTTTT', 'TTTTTTTT', 'TTtTTTTT', 'TTTTTT#T', 'TTTTTTTT'],
      side: ['.TTTTtU.', 'TTTTTtU.', 'TTTTTtt.', 'TT#TTTN.', 'TTTTNN..'],
      tails: true, stain: '#dce6ff',
    },
    city: { // a lens gone from the shades, and the tie pulled loose
      head: {
        front: [NONE, '.....hhsshh.....', '....hhsshghh....', '....GgGGGGGG....', '....kvvkGGRG....'],
        back: [NONE, '.....hhsshh.....', '....hhhsshhh....'],
        side: [NONE, '.....hhsshh.....', '....hhhhsshh....', '....hhhGGGGG....', '....hhkkGGRG....'],
      },
      front: ['TtUjjUtT', 'TTtUjtTT', 'TTTtjTmT', 'T#TtTTTT', 'NNNNNNNN'],
      back: ['TTTTTTTT', 'TTTTTTTT', 'TTTTTT#T', 'TTTtTTTT', 'TTTtTTTT'],
      side: ['.TTTTtj.', 'TTTTTtj.', 'TTTTTTt.', 'T#TTTTT.', '.NNNNN..'],
      stain: '#1e1e26',
    },
    wind: {
      head: {
        front: ['.....HHHHHH.....', '....HHHHHHHH....', '....kMMkkMkk....'],
        back: ['.....HHHHHH.....', '....HHHHHHHH....', '....kkkkkkkk....', '....HHHHH#HH....', '....HHHHHHHH....'],
        side: ['.....HHHHHH.....', '....HHHHHHHH....', '....kkkkkkMk....', '....HHHGGGGG....', '....HHgGGGRG....'],
      },
      front: ['ssssssss', 'TTTTssTT', 'T#TTssTT', 'TtTTTsTT', 'WWWWWWWW'],
      back: ['ssssssss', 'TTTTTTTT', 'TTTT#TTT', 'TtTTTTtT', 'WWWWWWWW'],
      side: ['.ssssss.', 'TssTTTT.', 'sTTTTTT.', 'TtT#TTT.', '.WWWWW..'],
    },
    electric: { // a crack down the helmet
      head: {
        front: ['.....YYkkYY.....', '....YWYkkYkY....', '....YYYkkkYY....', '....kkkkkkkk....', '....YRGGGGRY....', '....YGGGGGGY....', '.....yDDDDy.....'],
        back: ['.....YYkkYY.....', '....YYYkkYYY....', '....YkYkkYYY....', '....YYkkkYYY....', '....YYYkkYYY....', '....YYYkkYYY....', '.....yyyyyy.....'],
        side: ['.....YYYYYY.....', '....YYWYYkYY....', '....YYYYkYYY....', '....YYYkkkkk....', '....YYYGGGRG....', '....YYYGGGGG....', '.....yyGGDD.....'],
      },
      front: ['ttttYttt', 'tttYYttt', 'ttYYYYtt', 't#tYYttt', 'TTTYTTTT'],
      back: ['tttttttt', 'tttttttt', 'tt#ttttt', 'tttttttt', 'TTTTTTTT'],
      side: ['.tttttY.', 'ttttttt.', 'ttttYtt.', 't#ttttt.', '.TTTTT..'],
    },
    space: {
      head: {
        front: ['.....WWWWWW.....', '....WWWWWgWW....', '...WWhhhhhhWW...', '...WhGGGGGGhW...', '...WGRGGGGRGW...', '...gGGGGGGGGW...', '....WGDDDDGW....'],
        back: ['.....WWWWWW.....', '....WWWWWWWW....', '...WWgWWWWWWW...', '...WWWgWWWWWW...', '...WWWgWWWWWW...', '...WWWWWWWWWW...', '....WWWWWWWW....'],
        side: ['.....WWWWWW.....', '....WWWgWWWW....', '...WWWWhhhhWW...', '...WWWhGGGGGW...', '...WWWhGGGRGW...', '...WWWGGGGGGW...', '....WWGGGDDW....'],
      },
      front: ['TggggggT', 'WgrbggWW', 'W#ggggWW', 'WWWWWW#W', 'gTWWWWTg'],
      back: ['TBBBBBBT', 'WBBBBBBW', 'WBBBBBBW', 'WBBBBBBW', 'gTWW#WTg'],
      side: ['.WTgggg.', 'BBWWgrg.', 'BBWWWWW.', 'BB#WWWW.', '.gTWWg..'],
      sleeve: 'W',
    },
    lab: { // goggles, and a long lab coat hanging open over a shirt and tie
      head: {
        front: [...ZOMBIE_HEAD.front.slice(0, 4), '....kRkkkkRk....'],
        back: [...ZOMBIE_HEAD.back.slice(0, 3), '....kkkkkkkk....'],
        side: [...ZOMBIE_HEAD.side.slice(0, 4), '....kkkkkkRk....'],
      },
      front: ['TTUKKUTT', 'TTUKKUTT', 'TTtKUtTT', 'T#TNNTTT', 'TTTNNTTT'],
      back: ['TTTTTTTT', 'TTTTTTTT', 'TTTtTT#T', 'TTTTTTTT', 'TTTTTTTT'],
      side: ['.TTTTTU.', 'TTTTTTK.', 'TTTTTTT.', 'T#TTTTT.', 'TTTTTT..'],
      tails: true, pal: { k: '#2c3438' },
    },
  };
})();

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
    // A cowboy: hat, red bandana, leather waistcoat, jeans, and a belt with a big buckle.
    sand: [person({
      long: true, pal: { G: SKIN.light, h: HAIR.brown, T: '#f0e4c4', V: '#7e4a22', r: '#d83a2c', k: '#3a2214', y: '#ffd23f', N: '#4468a8', B: '#6a3c18', C: '#c89858', c: '#6a3c18' },
      hat: ['......CCCC......', '.....CCCCCC.....', '..C..cccccc..C..', '..CCCCCCCCCCCC..'],
      body: ['..TTVVrrrrVVTT..', '..T.VVTrrTVV.T..', '..G.VVTTTTVV.G..', '....VVTTTTVV....', '....kkkyykkk....'],
      legs: BOOTS,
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
    // A volcano firefighter's orange coat with bright stripes.
    fire: [person({
      pal: { G: SKIN.tan, h: HAIR.black, T: '#e8702a', t: '#ffe870', N: '#3a2a2a', B: '#1a1418', n: '#8a1410' },
      body: ['..TTTTTnnTTTTT..', '..t.TTTnnTTT.t..', '..G.tttttttt.G..', '....TTTnnTTT....', '....tttttttt....'],
    })],
    // A black cape lined with red, over a white ruffled shirt.
    castle: [person({
      long: true, pal: { G: '#f0d8c4', h: '#2a1a24', T: '#2e2632', t: '#b01c2c', U: '#f0eef4', N: '#3a3040', B: '#5a4a54', j: '#ff4a5c' },
      body: ['..TTtUUjjUUtTT..', '..GTtUUUUUUtTG..', '..GTttUUUUttTG..', '...TtNNNNNNtT...', '...TtNNNNNNtT...'],
      legs: ['...TtNN..NNtT...', '...T.NN..NN.T...', '.....BB..BB.....', '................'],
    })],
    // A black suit with neon-edged lapels, a pink tie, shades and a dyed streak.
    city: [person({
      pal: { G: SKIN.light, h: HAIR.black, s: '#ff5ac8', T: '#1e1e28', t: '#40f0f0', U: '#f0f0f8', j: '#ff5ac8', m: '#ff5ac8', N: '#1e1e28', B: '#8a4ae0', k: '#14121c', v: '#40f0f0' },
      hat: ['.......hhh......', '.....hhsshhh....', '....hhsshhhh....', '....hGGGGGGh....', '....kvvkkvvk....'],
      body: ['..TTTtUjjUtTTT..', '..T.TTtjjtTT.T..', '..G.TTTjjTmT.G..', '....TTTttTTT....', '....NNNNNNNN....'],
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
