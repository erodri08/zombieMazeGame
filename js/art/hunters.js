'use strict';
// Pixel art for the shark, snake, bloodman and alien saucer. All but the saucer face right, up or down.

// A zombie shark, side on, facing right: blue-grey back, white belly, a
// pointed tail, a fin facing forward, gills, a dark eye and a toothy mouth. Wider than a tile;
// the builder adds the black outline.
const SHARK = [
  '..........................',
  '.f........................',
  '.f..........f.............',
  '.ff.........ff............',
  '..ff........fff...........',
  '..fff..ffffffffff.........',
  '..FFFFFFFFFFFFFFFFFFF.....',
  '...FFFFFFFFFgFgFFFFEFF....',
  '....FFFFFFFFFgFgFFFFFFFFF.',
  '...FFFFFFBBBBBBBBBmmmmmm..',
  '..FF...BBBBBBBBBBBWWWM....',
  '..F.......BBFFFBBBB.......',
  '...........FFF............',
  '...........F..............',
  '..........................',
];
// From above, swimming up the screen (its back) and down it (its face).
const SHARK_UP = [
  '................',
  '.......FF.......',
  '......FFFF......',
  '.....FFFFFF.....',
  '.....FFFFFF.....',
  '....EFFFFFFE....',
  '....FFFFFFFF....',
  '....FgFFFFgF....',
  '....FgFFFFgF....',
  '...FFFFffFFFF...',
  '..FFFFFffFFFFF..',
  '.FFFFFFffFFFFFF.',
  '.FF.FFFffFFF.FF.',
  '....FFFffFFF....',
  '....FFFffFFF....',
  '.....FFffFF.....',
  '.....FFFFFF.....',
  '......FFFF......',
  '......FFFF......',
  '.......FF.......',
  '......ffff......',
  '.....fff.ff.....',
  '....ff....ff....',
  '................',
];
const SHARK_DOWN = [
  '................',
  '....ff....ff....',
  '.....ff.fff.....',
  '......ffff......',
  '.......FF.......',
  '......FFFF......',
  '......FFFF......',
  '.....FFFFFF.....',
  '.....FFffFF.....',
  '....FFFffFFF....',
  '.FF.FFFffFFF.FF.',
  '.FFFFFFffFFFFFF.',
  '..FFFFFffFFFFF..',
  '...FFFFFFFFFF...',
  '....FgFFFFgF....',
  '....FgFFFFgF....',
  '....FFFFFFFF....',
  '....EFFFFFFE....',
  '....FFFFFFFF....',
  '....FWmWWmWF....',
  '.....mmmmmm.....',
  '.....BWmmWB.....',
  '......BBBB......',
  '................',
];

// The jungle snake's head, facing right, then up and down. Its body is drawn as a trail of segments.
const SNAKE_HEAD = [
  '................',
  '...GGGGGG.......',
  '..GGgGGGGGG.....',
  '.GGGGGGYkGGG....',
  '.GgGGGGYYGGGG...',
  '.GGGGGGGGGGGGR.R',
  '.GGgGGGGGGGG.R..',
  '..LLLLLLLLL.....',
  '...LLLLLL.......',
  '................',
];
const SNAKE_UP = [
  '......R..R......',
  '.......RR.......',
  '.....GGGGGG.....',
  '....GGGGGGGG....',
  '...YGGGGGGGGY...',
  '...kGGgGGgGGk...',
  '...GGGGggGGGG...',
  '...GGgGGGGgGG...',
  '....GGGGGGGG....',
  '.....GGGGGG.....',
  '................',
];
const SNAKE_DOWN = [
  '................',
  '.....GGGGGG.....',
  '....GGgGGgGG....',
  '...GGGGggGGGG...',
  '...GYkGGGGkYG...',
  '...GYYGGGGYYG...',
  '...GGGGGGGGGG...',
  '....LLLLLLLL....',
  '.....LLLLLL.....',
  '.......RR.......',
  '......R..R......',
];
// The alien saucer.
const SAUCER = [
  '........................',
  '........DDDDDDDD........',
  '.......DDwDDDDDDD.......',
  '......DDwDAAAADDDD......',
  '......DDDAkAAkADDD......',
  '......DDDAAAAAADDD......',
  '...SSSSSSSSSSSSSSSSSS...',
  '.SSSSWSSSSWSSSSWSSSSSSS.',
  '.sssYsssssYssssYsssssss.',
  '...ssssssssssssssssss...',
  '......nnnnnnnnnnnn......',
  '........................',
];

// The bloodman with his knife out: from the side (facing right), the front and
// behind, and his legs, standing and then with each foot forward.
const BLOODMAN = {
  side: [
    '................',
    '.....rRRRR......',
    '....rRRRRRR.....',
    '....rRRWkRW.....',
    '....rRRRRRR.....',
    '....rRRkkkk.....',
    '.....rRRRR....K.',
    '....rRRRRRR..KK.',
    '...rRRrRRRRR.KK.',
    '...rR.RRRRRRRK..',
    '...rR.rRRRR.hh..',
    '...R..RRrRR.....',
  ],
  front: [
    '................',
    '.....rRRRRR.....',
    '....rRRRRRRR....',
    '....RWkRRkWR....',
    '....RRRRRRRR....',
    '....RkkkkkkR..K.',
    '.....RRRRRR..KK.',
    '...RRRRrRRRR.KK.',
    '..RRrRRRRRRRRK..',
    '..Rr.RRrRRR.hh..',
    '..R..RRRRRr.....',
    '..R..RrRRRR.....',
  ],
  back: [
    '................',
    '.....RRRRRr.....',
    '....RRRRRRRr....',
    '....RRRRrRRr....',
    '....RRrRRRRr....',
    '.K..RRrRRRRr....',
    '.KK..RRRRRr.....',
    '.KK.RRRRrRRRR...',
    '..KRRRRRRRRrRR..',
    '..hh.RRRrRR.rR..',
    '.....rRRRRR..R..',
    '.....RRRRrR..R..',
  ],
  legsSide: [
    ['......RRRRR.....', '.....rR..RR.....', '.....rR..RR.....', '.....r....r.....'],
    ['......RRRRR.....', '....rRR..RRR....', '...rR......RR...', '...r.........r..'],
    ['......RRRRR.....', '......RRrR......', '.....RRrR.......', '....RR..rr......'],
  ],
  legsFront: [
    ['.....RR..RR.....', '.....RR..RR.....', '.....rR..Rr.....', '....RRR..RRR....'],
    ['.....RR..RR.....', '.....rR..RR.....', '....RRR..Rr.....', '.........RRR....'],
    ['.....RR..RR.....', '.....RR..Rr.....', '.....rR..RRR....', '....RRR.........'],
  ],
};

const SHARK_PAL = {
  f: '#4e6a88', F: '#7590b0',   // darker back and fins, blue-grey sides
  B: '#e2eaf2',                 // white belly
  g: '#33485f',                 // gills
  E: '#10141c', W: '#ffffff', M: '#d02828', m: '#2a1820', // eye, teeth, tongue, mouth
};
const SNAKE_PAL = { G: '#6ab02c', g: '#3a6a14', L: '#d8d88a', Y: '#ffd23f', k: '#140a04', R: '#ff3a4a' };
const BLOODMAN_PAL = { R: '#d01826', r: '#84101a', W: '#fff4d0', k: '#180408', K: '#dce4ec', h: '#5a3a24' };
const SAUCER_PAL = { D: '#7ae0d0', w: '#ffffff', A: '#7ad04a', k: '#101018', S: '#c0c4d8', W: '#ffffff', s: '#7a7e9a', Y: '#ff5ac8', n: '#4a4c66' };
