'use strict';
// =============================================================================
//  Pixel-art sprites, defined as text. Each character is a palette key and
//  '.' is transparent. Sprites are rasterised to canvases at start-up, get an
//  automatic dark outline, and are palette-swapped for each theme. Tiles are
//  drawn with code, in one of a few styles per theme.
// =============================================================================
const Sprites = (() => {

  // ------------------------------------------------------------ player ----
  // Heads and torsos are in costumes.js: a different outfit for every level.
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

  // ------------------------------------------------------------ zombies ----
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

  // ------------------------------------------------------------- items ----
  const ITEMS = {
    vial: [ // a piece of the cure
      '................',
      '................',
      '......CCCC......',
      '......CccC......',
      '......WWWW......',
      '......W..W......',
      '......W..W......',
      '......WLLW......',
      '......WLlW......',
      '......WLLW......',
      '......WlLW......',
      '......WLLW......',
      '......WLLW......',
      '.......WW.......',
      '................',
      '................',
    ],
    key: [
      '................',
      '................',
      '................',
      '................',
      '................',
      '..YYYY..........',
      '.YWyyyY.........',
      '.Yy..yYYYYYYYYY.',
      '.Yy..yYyyyyYyYY.',
      '.YyyyyY....Y..Y.',
      '..YYYY..........',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    heart: [
      '................',
      '................',
      '................',
      '................',
      '....RRR.RRR.....',
      '...RWWRRRRRR....',
      '...RWRRRRRRR....',
      '...RRRRRRRrR....',
      '....RRRRRrR.....',
      '.....RRRrR......',
      '......RRR.......',
      '.......R........',
      '................',
      '................',
      '................',
      '................',
    ],
    cure: [
      '................',
      '......CCCC......',
      '......CccC......',
      '.......WW.......',
      '.......WW.......',
      '......W..W......',
      '.....W....W.....',
      '....W.....wW....',
      '....WLLLLLLW....',
      '....WLlLLLLW....',
      '....WLLLLlLW....',
      '....WLLlLLLW....',
      '.....WLLLLW.....',
      '......WWWW......',
      '................',
      '................',
    ],
    rock: [
      '................',
      '................',
      '................',
      '.....kkkkk......',
      '...kkKKKKKkk....',
      '..kKKwwKKKKKk...',
      '.kKKwKKKKKKKKk..',
      '.kKKKKKKKKKkKk..',
      '.kKKKKKKKkKKKk..',
      '.kKKKKKKKKKKKk..',
      '..kKKKKkKKKKk...',
      '...kkKKKKKkk....',
      '.....kkkkk......',
      '................',
      '................',
      '................',
    ],
    block: [ // falls from the castle ceiling
      '................',
      '................',
      '................',
      '..wwwwwwwwwwww..',
      '..wKKKKKKKKKKk..',
      '..wKKKKKKKKKKk..',
      '..wKKkKKKKKKKk..',
      '..wKKKkKKKKKKk..',
      '..wKKKKKKKKKKk..',
      '..wKKKKKKKKkKk..',
      '..wKKKKKKKKKKk..',
      '..kkkkkkkkkkkk..',
      '................',
      '................',
      '................',
      '................',
    ],
    fire: [
      '................',
      '................',
      '.......Y........',
      '......YY........',
      '......YOY.......',
      '.....YOOY..Y....',
      '....YOOROY.YY...',
      '....YORRROYOY...',
      '...YORRRRROOY...',
      '...YORRWRRROY...',
      '..YORRWWWRRROY..',
      '..YORRWWWWRRY...',
      '...YORRWWRROY...',
      '....YYORROYY....',
      '......YYYY......',
      '................',
    ],
  };

  // 8x8 icons for the status bar and briefings.
  const ICONS = {
    heart: [
      '.RR.RR..',
      'RWRRRRR.',
      'RRRRRRR.',
      'RRRRRrR.',
      '.RRRrR..',
      '..RrR...',
      '...R....',
      '........',
    ],
    key: [
      '........',
      '.YY.....',
      'Y..Y....',
      'Y..YYYYY',
      '.YY..Y.Y',
      '........',
      '........',
      '........',
    ],
    cure: [
      '..CC....',
      '...W....',
      '..W.W...',
      '.WLLLW..',
      '.WLlLW..',
      '.WLLLW..',
      '..WWW...',
      '........',
    ],
    zombie: [
      '.GGGG...',
      'GRGGRG..',
      'GGDDGG..',
      '.TTTT...',
      'GTTTTG..',
      '.N..N...',
      '.G..G...',
      '........',
    ],
  };

  // One 8x8 icon per theme (status bar, level select) and three 8x8 floor
  // decorations. Keys: a/b/c/d are the colours listed in DECOR_PAL.
  const THEME_ICONS = {
    grass:    ['..a.a...', '...b....', '..a.a...', '...c....', '..cc....', '...c....', '...c....', '........'],
    sand:     ['...a....', '.a.a.a..', '..aaa...', 'aaabaaa.', '..aaa...', '.a.a.a..', '...a....', '........'],
    mud:      ['........', '........', '..aaa...', '.aaaaa..', '.aabaa..', '..aaa...', '........', '........'],
    sunset:   ['...a....', '.a...a..', '...a....', '..aaa...', '.aaaaa..', 'bbbbbbb.', '.bbbbb..', '..bbb...'],
    stone:    ['........', '..aaa...', '.abaaa..', 'aaaaaaa.', 'aaaacaa.', '.aaaaa..', '........', '........'],
    water:    ['........', '.aaa..a.', 'aaaaaaa.', 'abaaaa..', 'aaaaaaa.', '.aaa..a.', '........', '........'],
    ice:      ['...a....', '.a.a.a..', '..aaa...', 'aaabaaa.', '..aaa...', '.a.a.a..', '...a....', '........'],
    castle:   ['a.a.a.a.', 'aaaaaaa.', 'aaaaaaa.', 'aabaaba.', 'aaaaaaa.', 'aaabaaa.', 'aabbbaa.', '........'],
    fire:     ['...a....', '..aa....', '..aba...', '.abba.a.', '.abcbaa.', '.abcba..', '..aaa...', '........'],
    wind:     ['........', 'aaaaa...', '.....a..', '.aaa.a..', 'a..a....', '.aa.....', '...aaaa.', '........'],
    jungle:   ['..aa.aa.', '.aabaa..', 'aa.b.aa.', 'a..b..a.', '...b....', '...bb...', '...b....', '........'],
    city:     ['..a.....', '..a.bb..', '.aaabcb.', '.acabbb.', '.aaabcb.', '.acabbb.', '.aaabcb.', '........'],
    space:    ['.....a..', '..bbb...', '.bbbbb.a', 'cbbbbbcc', '.ccccb..', 'a.bbb...', '........', '........'],
    electric: ['....aa..', '...aa...', '..aa....', '.aaaaa..', '...aa...', '..aa....', '.aa.....', '........'],
    lab:      ['..aaa...', '..aaa...', 'aaabaaa.', 'abbbbba.', 'aaabaaa.', '..aaa...', '..aaa...', '........'],
  };
  const DECOR = {
    grass: [
      ['........', '..a.a...', '...b....', '..a.a...', '...c....', '..cc....', '...c....', '........'],
      ['........', '.d.d....', '..b.....', '.d.d....', '..c..d.d', '..c...b.', '..c..d.d', '.......c'],
      ['........', '........', '........', '.c..c...', '.c.cc.c.', '..ccc.c.', '..cccc..', '........'],
    ],
    sand: [
      ['...a....', '...a.a..', '.a.a.a..', '.aaaaa..', '...a....', '...a....', '..bbb...', '........'],
      ['........', '........', '.c...c..', '..ccc...', '..ccc...', '.c...c..', '........', '........'],
      ['........', '........', '........', '..b.....', '.bdb..b.', '..b..bd.', '........', '........'],
    ],
    mud: [
      ['........', '........', '..aaaa..', '.aaaaaa.', 'aaabaaaa', '.aaaaaa.', '..aaaa..', '........'],
      ['........', '..b.....', '.b.b....', '..b..b..', '.....bb.', '........', '........', '........'],
      ['..c.....', '..c..c..', '.cc..c..', '.c..cc..', '.c..c...', '.c..c...', 'aaaaaa..', '........'],
    ],
    sunset: [
      ['...a....', '...a....', 'aaaaaaa.', '.aadaa..', '..aaa...', '.aa.aa..', '.a...a..', '........'], // starfish
      ['........', '..bbb...', '.bdbdb..', '.bdbdb..', '.bdbdb..', '..bbb...', '...b....', '........'], // shell
      ['........', '..ccdd..', '.cccddd.', '.cccddd.', '.dddccc.', '.dddccc.', '..ddcc..', '........'], // beach ball
    ],
    stone: [
      ['...a....', '...a....', '..aab...', '..aab...', '.aaabb..', '.aaabb..', 'aaaabbb.', '........'],
      ['........', '...c....', '..cdc...', '..cdc.c.', '.c.c.cdc', 'cdcc.cc.', 'cccccc..', '........'],
      ['........', '........', '..aa....', '.aaab...', '......aa', '.a...aab', '........', '........'],
    ],
    water: [
      ['...a....', '..a.....', '..a.....', '...a.a..', '...aa...', '..a.a...', '..aa....', '..a.....'],
      ['........', '........', '...b....', '..bbb...', '.bdbdb..', '.bbbbb..', '........', '........'],
      ['........', '...c....', '...c....', 'ccccccc.', '..ccc...', '.cc.cc..', '.c...c..', '........'],
    ],
    ice: [
      ['...a....', '..aba...', '..aba...', '.aabaa..', '.abbba..', '..aaa...', '........', '........'],
      ['........', '........', '........', '...bb...', '..bbbb..', '.bbbbbb.', 'bbbbbbbb', '........'],
      ['........', '.c......', '..c.....', '...c.c..', '....c...', '...c.c..', '......c.', '........'],
    ],
    castle: [
      ['........', '...c....', '..aaa...', '.ababa..', '.aaaaa..', '.abbba..', '..aaa...', '........'], // pumpkin
      ['........', '.a...d..', '.aa..dd.', '........', '...e....', '..ee..a.', '......aa', '........'], // autumn leaves
      ['........', '..fff...', '.fgfgf..', '.fffff..', '..fgf...', 'f.....f.', '.fffff..', 'f.....f.'], // skull and bones
    ],
    fire: [
      ['........', '........', '..aa....', '.abba...', '.aaaa.aa', '......ab', '......aa', '........'],
      ['........', '........', '..cccc..', '.ccbbcc.', '.cbddbc.', '.ccbbcc.', '..cccc..', '........'],
      ['........', '........', '........', '.a....a.', '..a..a..', '...aa...', '..a..a..', '.a....a.'],
    ],
    jungle: [
      ['a..a..a.', '.a.a.a..', '..aaa...', 'aaaaaaa.', '..aaa...', '.a.b.a..', 'a..b..a.', '........'],
      ['........', '..ccc...', '.cdccc..', '.ccdcc..', '...b....', '...b.c..', '...b.b..', '........'],
      ['........', '.a....a.', '..a..a..', 'aaa.aaa.', '..a.a...', '...b....', '..b.....', '........'],
    ],
    city: [
      ['........', '.aaaaaa.', '.a.a.aa.', '.aa.a.a.', '.a.a.aa.', '.aaaaaa.', '........', '........'],
      ['........', '...bbb..', '..bccb..', '..bccb..', '..bbbb..', '...dd...', '........', '........'],
      ['........', '........', '..bb....', '.bccbb..', '..bbccb.', '....bb..', '........', '........'],
    ],
    space: [
      ['........', '...a....', '...a....', '.aabaa..', '...a....', '...a....', '........', '........'],
      ['........', '........', '..cc....', '.cddc...', '.cdcc...', '..cc....', '........', '........'],
      ['.a......', '........', '.....b..', '........', '..b.....', '......a.', '........', '........'],
    ],
    wind: [
      ['........', '........', '......a.', '.a...a..', '..a.a...', '..aa..a.', '..a.aa..', '..aaa...'],
      ['........', '........', '..bbb...', '.bbbbb..', '..bbbb..', '...bb.c.', '......c.', '........'],
      ['..ddd...', '.d.d.d..', '..ddd...', '...c....', '...c....', '...c....', '...c....', '........'],
    ],
    lab: [
      ['........', '..aaaa..', '...ab...', '...ab...', '..abba..', '.abbbba.', '.aaaaaa.', '........'],
      ['........', '.cccccc.', '.c....c.', '.c.cc.c.', '.c....c.', '.c.cc.c.', '.cccccc.', '........'],
      ['........', '.d......', '.dd..d..', '......d.', '..d.....', '...dd..d', '.....d..', '........'], // broken glass
    ],
  };
  const DECOR_PAL = {
    grass:    { a: '#e85050', b: '#ffd23f', c: '#5f9440', d: '#f4f4e8' },
    sand:     { a: '#4a8a3a', b: '#8a6a3a', c: '#e8e0c8', d: '#a08050' },
    mud:      { a: '#24180c', b: '#8e6640', c: '#5a7a30' },
    sunset:   { a: '#ff9a7a', b: '#fff0f4', c: '#8ec8f0', d: '#fff8e0' },
    stone:    { a: '#6a5e5a', b: '#443a3a', c: '#7a4ab0', d: '#d8a8ff' },
    water:    { a: '#2a9a5a', b: '#e8a0a0', c: '#e86a3a', d: '#ffffff' },
    ice:      { a: '#c8f0ff', b: '#ffffff', c: '#7ab8e0' },
    castle:   { a: '#a01824', b: '#1a0408', c: '#4a1018', d: '#6a101a', e: '#c42432', f: '#7a2a34', g: '#14060a' },
    fire:     { a: '#5a2a1a', b: '#ff7a20', c: '#c43a10', d: '#ffd040' },
    jungle:   { a: '#2e8a3a', b: '#5a3c1c', c: '#c03a5a', d: '#ffd0d8' },
    city:     { a: '#1a1822', b: '#4a4660', c: '#ff5ac8', d: '#2a2836' },
    space:    { a: '#8aa4ff', b: '#ffffff', c: '#2a3260', d: '#141a3a' },
    wind:     { a: '#8aa48a', b: '#d8b050', c: '#6a7a5a', d: '#ffffff' },
    lab:      { a: '#c8d4dc', b: '#6aa8e0', c: '#46544a', d: '#c4d8dc' }, // blue, so it never looks like the cure
  };
  const ICON_PAL = {
    grass:    { a: '#e85050', b: '#ffd23f', c: '#6ad04c' },
    sand:     { a: '#ffd23f', b: '#ff9a30' },
    mud:      { a: '#a07448', b: '#d8b080' },
    sunset:   { a: '#ffc070', b: '#a8d8f4' },
    stone:    { a: '#a0a0a8', b: '#e0e0e8', c: '#5a5a64' },
    water:    { a: '#5aa8f0', b: '#0b0b12' },
    ice:      { a: '#a8e4ff', b: '#ffffff' },
    castle:   { a: '#a81c2a', b: '#2a040a' },
    fire:     { a: '#ff4a10', b: '#ff9a30', c: '#ffe070' },
    wind:     { a: '#ffffff' },
    jungle:   { a: '#3aa04a', b: '#8a5a2a' },
    city:     { a: '#ff6ad0', b: '#8a6ae0', c: '#fff0c0' },
    space:    { a: '#ffffff', b: '#8a6ae0', c: '#ffb070' },
    electric: { a: '#f0ff40' },
    lab:      { a: '#e04040', b: '#ffffff' },
  };

  // ------------------------------------------------------------ palettes ----
  const ITEM_PAL = {
    Y: '#ffd23f', y: '#b8860b', W: '#fffbe0', w: '#ffffff',
    R: '#e83a3a', r: '#a01c1c',
    C: '#a0683a', c: '#6a4020', L: '#7dff6a', l: '#d8ffcc',
    K: '#8a8078', k: '#4a4440',
    G: '#6ab04c', D: '#401010', T: '#6a5a8a', N: '#3a3a5a',
  };
  const CURE_PAL = Object.assign({}, ITEM_PAL, { W: '#bfe6ff' });
  const FIRE_PAL = { Y: '#ffd040', O: '#ff8a20', R: '#ff4a10', W: '#fff4b0' };
  const SHARK_PAL = {
    f: '#4e6a88', F: '#7590b0',   // darker back and fins, blue-grey sides
    B: '#e2eaf2',                 // white belly
    g: '#33485f',                 // gills
    E: '#10141c', W: '#ffffff', M: '#d02828', m: '#2a1820', // eye, teeth, tongue, mouth
  };
  const SNAKE_PAL = { G: '#6ab02c', g: '#3a6a14', L: '#d8d88a', Y: '#ffd23f', k: '#140a04', R: '#ff3a4a' };
  const BLOODMAN_PAL = { R: '#d01826', r: '#84101a', W: '#fff4d0', k: '#180408', K: '#dce4ec', h: '#5a3a24' };
  const SAUCER_PAL = { D: '#7ae0d0', w: '#ffffff', A: '#7ad04a', k: '#101018', S: '#c0c4d8', W: '#ffffff', s: '#7a7e9a', Y: '#ff5ac8', n: '#4a4c66' };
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

  function zombiePalette(z) {
    return { G: z.skin, g: z.dark, h: z.hair, R: '#ff3030', D: '#401010',
             T: z.shirt, t: shadeHex(z.shirt, 0.75), N: z.pants };
  }
  function humanPalette(person) {
    return { G: person.skin, g: shadeHex(person.skin, 0.85), h: person.hair, R: '#202030', D: '#b04848',
             T: person.shirt, t: shadeHex(person.shirt, 0.75),
             N: person.body === 'long' ? '#3a2a2a' : '#4060a0' }; // shoes vs. jeans
  }

  // ------------------------------------------------------------- builder ----
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shadeHex(hex, f) {
    const [r, g, b] = hexToRgb(hex);
    const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  }

  /** Rasterise rows of palette keys into a canvas, adding a 1px outline. */
  function build(rows, palette, outline = UI.black) {
    const h = rows.length;
    const w = rows[0].length;
    const canvas = makeCanvas(w, h);
    const g = canvas.getContext('2d');
    const img = g.createImageData(w, h);
    const solid = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = rows[y][x];
        if (ch === '.' || !palette[ch]) continue;
        const [r, gr, b] = hexToRgb(palette[ch]);
        const i = (y * w + x) * 4;
        img.data[i] = r; img.data[i + 1] = gr; img.data[i + 2] = b; img.data[i + 3] = 255;
        solid[y * w + x] = 1;
      }
    }
    if (outline) {
      const [r, gr, b] = hexToRgb(outline);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (solid[y * w + x]) continue;
          const near = (x > 0 && solid[y * w + x - 1]) || (x < w - 1 && solid[y * w + x + 1]) ||
                       (y > 0 && solid[(y - 1) * w + x]) || (y < h - 1 && solid[(y + 1) * w + x]);
          if (!near) continue;
          const i = (y * w + x) * 4;
          img.data[i] = r; img.data[i + 1] = gr; img.data[i + 2] = b; img.data[i + 3] = 255;
        }
      }
    }
    g.putImageData(img, 0, 0);
    return canvas;
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function flipH(src) {
    const c = makeCanvas(src.width, src.height);
    const g = c.getContext('2d');
    g.translate(src.width, 0);
    g.scale(-1, 1);
    g.drawImage(src, 0, 0);
    return c;
  }

  /** A see-through copy. */
  function faded(src, alpha) {
    const c = makeCanvas(src.width, src.height);
    const g = c.getContext('2d');
    g.globalAlpha = alpha;
    g.drawImage(src, 0, 0);
    return c;
  }

  /** Build {right, left} frame lists for a walking character. */
  function walker(topRows, legSets, palette) {
    const right = legSets.map((legs) => build(topRows.concat(legs), palette));
    return { right, left: right.map(flipH) };
  }

  /** Move a picture `dx` pixels sideways. */
  const nudge = (rows, dx) => rows.map((row) => (dx > 0 ? '.'.repeat(dx) + row.slice(0, -dx) : dx < 0 ? row.slice(-dx) + '.'.repeat(-dx) : row));

  /** A zombie's walk in all four directions, like the player's: standing, then a step with each foot. */
  function zombieSet(z) {
    const pal = zombiePalette(z);
    const barefoot = (rows) => rows.map((row) => row.replace(/P/g, 'N').replace(/B/g, 'G'));
    // The head lolls: `loll` is how far it moves in each frame.
    const frames = (view, legs, loll) => legs.map((l, i) => {
      const head = z.spiky ? SPIKY_HAIR.concat(ZOMBIE_HEAD[view].slice(3)) : ZOMBIE_HEAD[view];
      return build(nudge(head, loll[i]).concat(ZOMBIE_BODY[view][i], barefoot(l)), pal);
    });
    const right = frames('side', LEGS_SIDE, [0, 1, 0]);
    return { down: frames('front', LEGS_FRONT, [0, -1, 1]), up: frames('back', LEGS_FRONT, [0, -1, 1]), right, left: right.map(flipH) };
  }

  /** Every pose for one costume (see costumes.js). */
  function playerSet(c) {
    const legs = (sets) => sets.map((rows) => rows.map((row, i) =>
      i !== 1 ? row : c.bareLegs ? row.replace(/P/g, 'S') : c.tallBoots ? row.replace(/P/g, 'B') : row));
    const behind = (rows) => rows.map((row) => row.replace(/./g, (ch) => c.backPal[ch] || ch));
    const front = legs(LEGS_FRONT);
    const side = walker(c.side.concat(c.sideBody), legs(LEGS_SIDE), c.pal);
    return {
      down:  front.map((l) => build(c.front.concat(c.body, l), c.pal)),
      up:    front.map((l) => build(c.back.concat(c.backBody || behind(c.body), l), c.pal)),
      right: side.right,
      left:  side.left,
    };
  }

  // -------------------------------------------------------------- tiles ----
  function floorTile(t, seed) {
    const c = makeCanvas(TILE, TILE);
    const g = c.getContext('2d');
    const rng = new Rng(seed);
    const px = (x, y, w = 1, h = 1) => g.fillRect(x, y, w, h);
    g.fillStyle = t.floor;
    px(0, 0, TILE, TILE);
    if (t.floorStyle === 'plain') return c; // electric: bare floor, so only the safe mats stand out
    g.fillStyle = t.speck;
    for (let i = 0; i < 6; i++) px(rng.int(TILE), rng.int(TILE));

    switch (t.floorStyle) {
      case 'grass': // short blades
        for (let i = 0; i < 4; i++) px(rng.int(TILE), rng.int(TILE - 2), 1, 2);
        break;
      case 'ripple': { // wind-blown sand / gentle waves
        for (const y0 of [3 + rng.int(3), 10 + rng.int(3)]) {
          const off = rng.int(6);
          for (let x = 0; x < TILE; x++) if ((x + off) % 6 < 3) px(x, y0 + ((x + off) % 6 === 1 ? -1 : 0));
        }
        break;
      }
      case 'puddle': // soft, uneven mud: a few low smudges rather than dark holes
        g.fillStyle = t.lo;
        for (let i = 0; i < 3; i++) px(rng.int(TILE - 4), rng.int(TILE - 1), 2 + rng.int(3), 1);
        g.fillStyle = t.speck;
        for (let i = 0; i < 2; i++) px(rng.int(TILE - 3), rng.int(TILE), 3, 1);
        break;
      case 'flag': // flagstones
        g.fillStyle = t.mortar;
        px(0, 7, TILE, 1);
        px(3 + rng.int(10), 0, 1, 7);
        px(3 + rng.int(10), 8, 1, 8);
        break;
      case 'cave': // bare rock: pebbles and hairline cracks
        for (let i = 0; i < 3; i++) {
          const x = rng.int(13), y = rng.int(13);
          g.fillStyle = t.speck;
          px(x, y, 3, 2);
          g.fillStyle = t.mortar;
          px(x, y + 2, 3, 1);
        }
        if (rng.chance(0.6)) {
          let x = rng.int(8), y = 4 + rng.int(8);
          for (let k = 0; k < 7; k++) { px(x, y); x++; y += rng.int(3) - 1; }
        }
        break;
      case 'asphalt': { // wet tarmac with neon reflections
        g.fillStyle = t.mortar;
        px(rng.int(10), rng.int(TILE), 5, 1);
        const glow = ['#5a2a5a', '#2a4a62', '#4a3070'][rng.int(3)];
        g.fillStyle = glow;
        const x = 2 + rng.int(9), y = 2 + rng.int(10);
        px(x, y, 4, 1); px(x + 1, y + 2, 3, 1);
        break;
      }
      case 'stars': // glass floor over deep space
        g.fillStyle = '#101638';
        px(0, 0, TILE, 1); px(0, 0, 1, TILE);
        for (const colour of ['#8aa4ff', '#ffffff', '#5a6ab0']) {
          g.fillStyle = colour;
          if (rng.chance(0.7)) px(1 + rng.int(14), 1 + rng.int(14));
        }
        break;
      case 'shine': // polished ice streaks
        g.fillStyle = t.speck;
        for (let i = 0; i < 2; i++) {
          const x = rng.int(12), y = 2 + rng.int(12);
          for (let k = 0; k < 4; k++) px(x + k, y - k);
        }
        break;
      case 'molten': { // red-hot ground: cooler crust, with lava showing through
        g.fillStyle = t.mortar;
        for (let i = 0; i < 4; i++) px(rng.int(TILE - 4), rng.int(TILE - 1), 2 + rng.int(3), 1 + rng.int(2));
        let x = rng.int(TILE), y = rng.int(TILE);
        for (let k = 0; k < 11; k++) { // a glowing vein
          g.fillStyle = k % 4 === 1 ? '#ffb03a' : '#f07a1c';
          px(x, y);
          x = (x + 1) % TILE;
          y = (y + rng.int(3) - 1 + TILE) % TILE;
        }
        break;
      }
      case 'tile': { // old lab tiles: grimy, cracked, with bits missing
        g.fillStyle = t.speck;
        px(0, 0, TILE, 1); px(0, 8, TILE, 1); px(0, 0, 1, TILE); px(8, 0, 1, TILE);
        g.fillStyle = '#5a6458'; // grime
        for (let i = 0; i < 3; i++) px(rng.int(11), rng.int(TILE), 2 + rng.int(4), 1);
        g.fillStyle = t.mortar;
        if (seed === 23) { px(9, 9, 7, 6); px(8, 11, 1, 3); g.fillStyle = '#38443a'; px(10, 11, 4, 3); } // a missing tile
        else if (seed !== 11) {
          let x = 1 + rng.int(5), y = 3 + rng.int(4);
          for (let k = 0; k < 9; k++) { px(x, y); if (rng.chance(0.7)) x++; if (rng.chance(0.7)) y++; }
        }
        break;
      }
    }
    return c;
  }

  /**
   * Some walls are one 64x64 picture cut into 4x4 tiles, which wraps at the
   * edges, so stones and cracks run on from tile to tile.
   */
  const BIG = 4 * TILE;
  const WALL_PICTURES = { stones: stoneWall, snowballs: snowWall, obsidian: obsidianWall, derelict: labWall };

  /** Shortest distance from a to b on something that wraps every BIG pixels. */
  const wrapped = (a, b) => ((a - b + BIG * 1.5) % BIG) - BIG / 2;

  /** Paint a 64x64 picture pixel by pixel: `colourAt(x, y)`. */
  function paintBig(colourAt) {
    const c = makeCanvas(BIG, BIG);
    const g = c.getContext('2d');
    for (let y = 0; y < BIG; y++) for (let x = 0; x < BIG; x++) { g.fillStyle = colourAt(x, y); g.fillRect(x, y, 1, 1); }
    return c;
  }

  /** Uneven, rounded stones, wider than tall, some with moss on top. */
  function stoneWall(t) {
    const rng = new Rng(7);
    const squash = 1.3;
    const stones = [];
    for (const r of [6.5, 6, 5.5, 5, 4.5, 4, 3.5, 3, 2.5, 2]) {
      for (let tries = 0; tries < 500; tries++) {
        const x = rng.int(BIG * 2) / 2, y = rng.int(BIG * 2) / 2;
        if (stones.some((s) => Math.hypot(wrapped(x, s.x), wrapped(y, s.y) * squash) < r + s.r + 0.2)) continue;
        stones.push({ x, y, r, bump: rng.float() * 6, mossy: rng.chance(0.4), shade: rng.int(3) });
      }
    }
    const browns = [t.wall, '#7c5634', '#5e4026'];
    return paintBig((x, y) => {
      for (const s of stones) {
        const dx = wrapped(x + 0.5, s.x), dy = wrapped(y + 0.5, s.y) * squash;
        if (Math.hypot(dx, dy) > s.r * (1 + 0.12 * Math.sin(Math.atan2(dy, dx) * 3 + s.bump))) continue;
        const light = -(dx * 0.6 + dy) / s.r;
        if (s.mossy && light > 0.45 + 0.25 * Math.sin(x * 1.7 + s.bump)) return light > 0.8 ? '#6c8a3a' : '#4c6a2a';
        if (light > 0.6) return t.hi;
        if (light < -0.6) return t.lo;
        return browns[s.shade];
      }
      return rng.chance(0.18) ? '#34481e' : t.mortar;
    });
  }

  /** A bank of snowballs of many sizes, piled over each other with no gaps. */
  function snowWall(t) {
    const rng = new Rng(12);
    const balls = []; // the first ones are on top
    for (let tries = 0; tries < 4000; tries++) {
      const b = { x: rng.int(BIG * 2) / 2, y: rng.int(BIG * 2) / 2, r: [6.5, 5.5, 5, 4][Math.floor(tries / 1000)] };
      if (balls.every((o) => Math.hypot(wrapped(b.x, o.x), wrapped(b.y, o.y)) > (b.r + o.r) * 0.74)) balls.push(b);
    }
    return paintBig((x, y) => {
      const at = balls.map((b) => {
        const dx = wrapped(x + 0.5, b.x), dy = wrapped(y + 0.5, b.y);
        return { b, dx, dy, d: Math.hypot(dx, dy) / b.r };
      });
      // The top ball here, or the nearest one where none quite reaches.
      const { b, dx, dy, d } = at.find((n) => n.d <= 1) || at.reduce((m, n) => (n.d < m.d ? n : m));
      if (d > 1 - 0.8 / b.r) return dx + dy > 0 ? '#9dbdd8' : '#c4d8e8'; // a soft rim all the way round
      const lit = Math.hypot(dx + b.r * 0.3, dy + b.r * 0.35) / b.r; // lit from the top left
      return lit < 0.6 ? t.hi : lit < 0.98 ? t.wall : '#cfe0ee';
    });
  }

  /** Black volcanic glass in sharp facets, with lava glowing in some of the cracks. */
  function obsidianWall(t) {
    const rng = new Rng(21);
    const facets = [];
    for (let tries = 0; tries < 900; tries++) {
      const f = { x: rng.int(BIG), y: rng.int(BIG), id: facets.length, shade: rng.int(3) };
      if (facets.every((o) => Math.hypot(wrapped(f.x, o.x), wrapped(f.y, o.y)) > 8)) facets.push(f);
    }
    const glass = [t.wall, '#2a2236', '#15101c'];
    return paintBig((x, y) => {
      let a = null, b = null; // the nearest two facets
      for (const f of facets) {
        const dx = wrapped(x, f.x), dy = wrapped(y, f.y), n = { f, dx, dy, d: Math.hypot(dx, dy) };
        if (!a || n.d < a.d) { b = a; a = n; } else if (!b || n.d < b.d) b = n;
      }
      // How far this pixel is from the crack between them.
      const edge = (b.d * b.d - a.d * a.d) / (2 * Math.hypot(a.dx - b.dx, a.dy - b.dy));
      if ((a.f.id + b.f.id) % 5 < 2) { // some cracks have lava in them
        if (edge < 0.5) return '#ffb040';
        if (edge < 1.1) return '#e8481a';
        if (edge < 2) return '#5a1a18';
      } else if (edge < 0.6) return t.lo;
      if (edge < 1.6 && a.dx + a.dy < 0) return t.hi; // light catching the rim
      return a.f.shade === 1 && (a.dx - a.dy + 72) % 9 < 1 ? t.hi : glass[a.f.shade];
    });
  }

  /** The abandoned lab: old wall tiles, some cracked or fallen off, with grime running down. */
  function labWall(t) {
    const c = makeCanvas(BIG, BIG);
    const g = c.getContext('2d');
    const rng = new Rng(9);
    const px = (x, y, w = 1, h = 1) => g.fillRect(x, y, w, h);
    for (let y = 0; y < BIG; y += 8) {
      for (let x = 0; x < BIG; x += 8) {
        const state = rng.float();
        g.fillStyle = t.lo;
        px(x, y, 8, 8);
        if (state < 0.1) { // fallen off: bare plaster behind
          g.fillStyle = t.mortar; px(x, y, 7, 7);
          g.fillStyle = '#5c6c5c'; px(x + 1, y + 2, 6, 5);
          g.fillStyle = t.wall; px(x, y + 5, 2, 2); // a corner still hanging on
          continue;
        }
        g.fillStyle = state < 0.35 ? '#bccfb8' : t.wall;
        px(x, y, 7, 7);
        g.fillStyle = t.hi;
        px(x, y, 7, 1); px(x, y, 1, 7);
        if (state > 0.8) { // cracked
          g.fillStyle = '#6c806c';
          let cx = x + 1 + rng.int(3);
          for (let k = 0; k < 7; k++) { px(cx, y + k); cx = Math.min(x + 6, cx + rng.int(2)); }
        }
      }
    }
    for (let i = 0; i < 16; i++) { // drips of grime
      const x = rng.int(BIG), y = rng.int(BIG), len = 5 + rng.int(9);
      g.fillStyle = rng.chance(0.5) ? 'rgba(92,100,60,0.55)' : 'rgba(110,84,52,0.5)';
      for (let k = 0; k < len; k++) px(x, (y + k) % BIG);
      px((x + 1) % BIG, y, 1, 3);
    }
    return c;
  }

  const WALL_SEEDS = [5, 17, 29, 43];

  /** Wall variant `v`: 0-3, or 0-15 when the theme has a 64x64 `picture`. */
  function wallTile(t, withFace, v, picture) {
    const seed = WALL_SEEDS[v & 3];
    const c = makeCanvas(TILE, TILE);
    const g = c.getContext('2d');
    const rng = new Rng(seed);
    const px = (x, y, w = 1, h = 1) => g.fillRect(x, y, w, h);

    if (picture) g.drawImage(picture, -(v & 3) * TILE, -(v >> 2) * TILE);
    else switch (t.wallStyle) {
      case 'hedge': // leafy bush
        g.fillStyle = t.wall;
        px(0, 0, TILE, TILE);
        for (let i = 0; i < 26; i++) {
          g.fillStyle = rng.chance(0.5) ? t.hi : t.lo;
          px(rng.int(TILE), rng.int(TILE), rng.chance(0.5) ? 2 : 1, 1);
        }
        g.fillStyle = t.hi;
        for (let x = 0; x < TILE; x += 4) px(x + 1, 0, 2, 1);
        break;
      case 'planks': { // a beach-hut fence: upright boards in pastel paint
        const boards = [['#f7b6cc', '#a9d6f4', '#f7b6cc', '#cdb9ee'], ['#a9d6f4', '#f7b6cc', '#fbe6b8', '#a9d6f4'],
          ['#cdb9ee', '#a9d6f4', '#f7b6cc', '#b8e8d0'], ['#f7b6cc', '#fbe6b8', '#a9d6f4', '#f7b6cc']][v & 3];
        boards.forEach((colour, i) => {
          g.fillStyle = colour;
          px(i * 4, 0, 4, TILE);
          g.fillStyle = 'rgba(255,255,255,0.55)';
          px(i * 4, 0, 1, TILE); px(i * 4, 0, 3, 1);
          g.fillStyle = 'rgba(90,70,130,0.45)';
          px(i * 4 + 3, 0, 1, TILE);
          px(i * 4 + 1, 4); px(i * 4 + 1, 9); // nails
          g.fillStyle = 'rgba(90,70,130,0.18)';
          px(i * 4 + 2, rng.int(8), 1, 3 + rng.int(4)); // grain
        });
        break;
      }
      case 'castle': // big dark blocks with blood-red edges
        g.fillStyle = t.mortar;
        px(0, 0, TILE, TILE);
        for (const [bx, by, bw] of [[0, 0, 9], [10, 0, 6], [0, 6, 4], [5, 6, 11], [0, 12, 9], [10, 12, 6]]) {
          const bh = by === 12 ? 4 : 5;
          g.fillStyle = rng.chance(0.3) ? '#300a12' : t.wall;
          px(bx, by, bw, bh);
          g.fillStyle = t.hi;
          px(bx, by, bw, 1);
          g.fillStyle = t.lo;
          px(bx, by + bh - 1, bw, 1);
        }
        if (v === 2) { // a lit arched window
          g.fillStyle = t.mortar; px(5, 1, 6, 9); px(4, 3, 8, 7);
          g.fillStyle = '#e8701c'; px(6, 2, 4, 7); px(5, 4, 6, 5);
          g.fillStyle = '#ffc840'; px(6, 5, 4, 3);
          g.fillStyle = t.mortar; px(7, 2, 1, 7); px(5, 6, 6, 1);
        } else if (v === 3) { // dead ivy
          for (let i = 0; i < 11; i++) {
            g.fillStyle = ['#7a121e', '#b81e2c', '#1c060a'][rng.int(3)];
            px(rng.int(14), rng.int(10), 2, 1 + rng.int(2));
          }
        }
        break;
      case 'cave': // rough, lumpy rock
        g.fillStyle = t.wall;
        px(0, 0, TILE, TILE);
        for (let i = 0; i < 7; i++) {
          const x = rng.int(13), y = rng.int(13), w = 3 + rng.int(4), h = 2 + rng.int(3);
          g.fillStyle = t.lo;
          px(x, y + 1, w, h);
          g.fillStyle = rng.chance(0.5) ? t.hi : t.wall;
          px(x, y, w - 1, 1);
          px(x, y, 1, h);
        }
        g.fillStyle = t.mortar;
        for (let i = 0; i < 4; i++) px(rng.int(TILE), rng.int(TILE), 1, 2 + rng.int(2));
        break;
      case 'neon': { // a tower block at night: lit windows and glowing signs
        g.fillStyle = t.lo;
        px(0, 0, TILE, TILE);
        g.fillStyle = t.wall;
        px(0, 0, TILE, 1); px(0, 0, 1, TILE);
        const lights = ['#171026', '#171026', '#171026', '#8a4ae0', '#ff5ac8', '#5ad8f0', '#ffd8f0'];
        for (let y = 2; y < 14; y += 4) {
          for (let x = 2; x < 14; x += 4) {
            g.fillStyle = lights[rng.int(lights.length)];
            px(x, y, 2, 2);
          }
        }
        if (seed === 29) { // one tile in four carries an upright sign
          g.fillStyle = '#120c1e';
          px(4, 1, 8, 13);
          g.fillStyle = '#ff5ac8';
          px(4, 1, 8, 1); px(4, 13, 8, 1); px(4, 1, 1, 13); px(11, 1, 1, 13);
          g.fillStyle = '#7af0ff';
          px(6, 3, 4, 1); px(7, 3, 1, 3); px(6, 7, 4, 1); px(8, 6, 1, 3); px(6, 10, 1, 2); px(9, 10, 1, 2); px(6, 11, 4, 1);
        }
        break;
      }
      case 'block': // big cut blocks
        g.fillStyle = t.mortar;
        px(0, 0, TILE, TILE);
        for (const [bx, by] of [[0, 0], [8, 0], [4, 8], [-4, 8], [12, 8]]) {
          g.fillStyle = t.wall;
          px(bx, by, 7, 7);
          g.fillStyle = t.hi;
          px(bx, by, 7, 1); px(bx, by, 1, 7);
          g.fillStyle = t.lo;
          px(bx + 1, by + 6, 6, 1); px(bx + 6, by + 1, 1, 6);
        }
        break;
      case 'panel': // metal / lab panels
        g.fillStyle = t.wall;
        px(0, 0, TILE, TILE);
        g.fillStyle = t.lo;
        px(0, 15, TILE, 1); px(15, 0, 1, TILE); px(0, 7, TILE, 1);
        g.fillStyle = t.hi;
        px(0, 0, TILE, 1); px(0, 0, 1, TILE); px(0, 8, TILE, 1);
        px(3, 3); px(12, 3); px(3, 11); px(12, 11);
        break;
      case 'hull': // space station: rounded plates with portholes, vents and lamps
        g.fillStyle = t.mortar;
        px(0, 0, TILE, TILE);
        g.fillStyle = t.wall;
        px(1, 0, 14, TILE); px(0, 1, TILE, 14);
        g.fillStyle = t.hi;
        px(2, 1, 12, 1); px(1, 2, 1, 9);
        if (v === 0) { // porthole
          g.fillStyle = '#9ab0d8'; px(5, 3, 6, 8); px(4, 4, 8, 6);
          g.fillStyle = '#04060f'; px(6, 4, 4, 6); px(5, 5, 6, 4);
          g.fillStyle = '#6ae0ff'; px(6, 5, 2, 1); px(6, 6);
          g.fillStyle = '#ffffff'; px(9, 8);
        } else if (v === 1) { // vent
          g.fillStyle = t.lo;
          for (let y = 3; y < 11; y += 2) px(4, y, 8, 1);
        } else if (v === 2) { // lamps
          g.fillStyle = t.lo; px(3, 5, 10, 3);
          g.fillStyle = '#6ae0ff'; px(4, 6, 3, 1);
          g.fillStyle = '#ff7ae0'; px(9, 6, 3, 1);
        } else { // riveted plate
          g.fillStyle = t.lo; px(8, 2, 1, 13);
          g.fillStyle = '#9ab0d8'; px(4, 4); px(12, 4); px(4, 9); px(12, 9);
        }
        break;
      default: // running-bond bricks: 4px courses, 8px bricks
        g.fillStyle = t.mortar;
        px(0, 0, TILE, TILE);
        for (let row = 0; row < 4; row++) {
          const y = row * 4;
          const offset = row % 2 === 0 ? 0 : 4;
          for (let bx = -8; bx < TILE; bx += 8) {
            const x = bx + offset;
            const x0 = Math.max(0, x), x1 = Math.min(TILE, x + 7);
            if (x1 <= x0) continue;
            g.fillStyle = t.wall;
            px(x0, y, x1 - x0, 3);
            g.fillStyle = t.hi;
            px(x0, y, x1 - x0, 1);
          }
        }
    }
    if (withFace) {
      // Darker front face where a wall meets the floor below: fake depth.
      if (picture) { // keep the stones and cracks, in shadow
        g.globalAlpha = 0.5;
        g.fillStyle = t.lo;
        px(0, TILE - 5, TILE, 5);
        g.globalAlpha = 1;
        return c;
      }
      g.fillStyle = t.lo;
      px(0, TILE - 5, TILE, 5);
      g.fillStyle = t.wallStyle === 'neon' ? t.hi : t.mortar; // neon strip along the shopfronts
      px(0, TILE - 5, TILE, 1);
      g.fillStyle = t.mortar;
      if (t.wallStyle === 'cave') {
        for (let x = 0; x < TILE; x += 3) px(x + rng.int(2), TILE - 4 + rng.int(3), 1, 2);
      } else {
        px(5, TILE - 4, 1, 4);
        px(12, TILE - 4, 1, 4);
      }
    }
    return c;
  }

  function gateTile(floor) {
    const c = makeCanvas(TILE, TILE);
    const g = c.getContext('2d');
    g.drawImage(floor, 0, 0);
    for (let x = 1; x < TILE; x += 4) { // iron bars
      g.fillStyle = '#9aa0b4';
      g.fillRect(x, 0, 2, TILE);
      g.fillStyle = '#4a4e5e';
      g.fillRect(x + 1, 0, 1, TILE);
    }
    g.fillStyle = '#6a7080';
    g.fillRect(0, 2, TILE, 2);
    g.fillRect(0, 12, TILE, 2);
    g.fillStyle = UI.black; // padlock
    g.fillRect(5, 5, 6, 7);
    g.fillStyle = UI.yellow;
    g.fillRect(6, 8, 4, 3);
    g.fillStyle = '#b8860b';
    g.fillRect(6, 6, 1, 2);
    g.fillRect(9, 6, 1, 2);
    g.fillRect(7, 5, 2, 1);
    g.fillStyle = UI.black;
    g.fillRect(7, 9, 2, 1);
    return c;
  }

  /** Crackling electric barrier (two frames so it flickers). */
  function doorTile(floor, frame) {
    const c = makeCanvas(TILE, TILE);
    const g = c.getContext('2d');
    g.drawImage(floor, 0, 0);
    g.fillStyle = '#3a3a3a';
    g.fillRect(0, 0, TILE, 2);
    g.fillRect(0, 14, TILE, 2);
    g.fillStyle = '#f0ff40';
    for (let x = 1 + frame * 2; x < TILE; x += 4) {
      for (let y = 2; y < 14; y++) g.fillRect(x + ((y + frame) % 4 < 2 ? 0 : 1), y, 1, 1);
    }
    g.fillStyle = '#ffffff';
    g.fillRect(7, 4 + frame * 4, 2, 2);
    return c;
  }

  /** A switch box mounted on a wall (overlay). */
  function switchOverlay(on) {
    const c = makeCanvas(TILE, TILE);
    const g = c.getContext('2d');
    g.fillStyle = '#20202a';
    g.fillRect(3, 2, 10, 11);
    g.fillStyle = '#8a8a96';
    g.fillRect(4, 3, 8, 9);
    g.fillStyle = '#3a3a44';
    g.fillRect(7, 4, 2, 7);
    g.fillStyle = '#d0d0d8'; // lever handle
    g.fillRect(6, on ? 9 : 4, 4, 2);
    g.fillStyle = on ? '#6ad04c' : '#e04040'; // status light
    g.fillRect(10, 4, 1, 1);
    return c;
  }

  /** A wind vent on the side of a wall facing direction d (overlay). */
  function jetOverlay(d) {
    const c = makeCanvas(TILE, TILE);
    const g = c.getContext('2d');
    const horiz = d.x !== 0;
    const x = horiz ? (d.x > 0 ? 11 : 1) : 2, y = horiz ? 2 : (d.y > 0 ? 9 : 1);
    const w = horiz ? 4 : 12, h = horiz ? 12 : 6;
    g.fillStyle = '#262626';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#c4c4c4';
    if (horiz) for (let k = 1; k < h; k += 3) g.fillRect(x, y + k, w, 1);
    else for (let k = 1; k < w; k += 3) g.fillRect(x + k, y, 1, h);
    return c;
  }

  /** The mouth of a train tunnel, set into a wall (`dir`: which side it opens on). */
  function tunnelTile(wall, dir) {
    const c = makeCanvas(TILE, TILE);
    const g = c.getContext('2d');
    g.drawImage(wall, 0, 0);
    g.fillStyle = '#ff5ac8';
    g.fillRect(dir > 0 ? 4 : 0, 0, 12, TILE);
    g.fillStyle = '#05040a';
    g.fillRect(dir > 0 ? 6 : 0, 2, 10, TILE - 4);
    return c;
  }

  /** Rails, drawn over the floor of the train's corridor. */
  function railTile() {
    const c = makeCanvas(TILE, TILE);
    const g = c.getContext('2d');
    g.fillStyle = '#1a1722';
    for (let x = 1; x < TILE; x += 5) g.fillRect(x, 2, 2, 12);
    g.fillStyle = '#8a86a0';
    g.fillRect(0, 4, TILE, 1);
    g.fillRect(0, 11, TILE, 1);
    return c;
  }

  /** The whole train, facing right: a pointed nose, `cars` cars and a neon stripe. */
  function trainSprite(cars) {
    const carW = 32, w = cars * carW, h = 16;
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');
    for (let i = 0; i < cars; i++) {
      const x = i * carW, nose = i === cars - 1;
      g.fillStyle = UI.black;
      g.fillRect(x, 1, carW - (nose ? 4 : 1), 14);
      if (nose) { g.fillRect(x + carW - 4, 3, 2, 11); g.fillRect(x + carW - 2, 6, 2, 7); }
      g.fillStyle = '#c8c4dc';
      g.fillRect(x + 1, 2, carW - (nose ? 6 : 3), 12);
      if (nose) { g.fillRect(x + carW - 5, 4, 2, 9); g.fillRect(x + carW - 3, 7, 2, 5); }
      g.fillStyle = '#8a86a4';
      g.fillRect(x + 1, 12, carW - (nose ? 5 : 3), 2);
      g.fillStyle = '#ff3ab0';
      g.fillRect(x + 1, 10, carW - (nose ? 4 : 3), 1);
      g.fillStyle = '#14202e'; // windows
      for (let k = 0; k < (nose ? 2 : 3); k++) g.fillRect(x + 3 + k * 9, 4, 7, 5);
      g.fillStyle = '#7af0ff';
      for (let k = 0; k < (nose ? 2 : 3); k++) g.fillRect(x + 3 + k * 9, 4, 7, 1);
      if (nose) { g.fillStyle = '#7af0ff'; g.fillRect(x + 22, 4, 5, 4); g.fillStyle = '#fff4b0'; g.fillRect(x + carW - 3, 9, 2, 2); }
      if (i > 0) { g.fillStyle = '#2a2836'; g.fillRect(x - 1, 5, 2, 7); }
    }
    return c;
  }

  /** The cure machine in the final lab (48x36): racks for the pieces, a glass tank and a tray. */
  function machineSprite() {
    const c = makeCanvas(48, 36);
    const g = c.getContext('2d');
    const box = (x, y, w, h, fill) => { g.fillStyle = UI.black; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = fill; g.fillRect(x, y, w, h); };
    box(1, 13, 46, 21, '#8a96a8');
    g.fillStyle = '#c8d2de'; g.fillRect(1, 13, 46, 2);
    g.fillStyle = '#5a6678'; g.fillRect(1, 30, 46, 4);
    box(15, 2, 18, 20, '#1c2c38'); // the tank
    g.fillStyle = '#c8d2de'; g.fillRect(13, 1, 22, 2); g.fillRect(13, 21, 22, 2);
    box(37, 17, 7, 6, '#101820'); // screen
    box(19, 26, 10, 5, '#2a3440'); // tray
    g.fillStyle = '#e04040'; g.fillRect(39, 26, 3, 3); // button
    return c;
  }

  /** The table in the final lab, with the note on it (32x20). */
  function tableSprite() {
    const c = makeCanvas(32, 20);
    const g = c.getContext('2d');
    g.fillStyle = UI.black; g.fillRect(0, 2, 32, 17);
    g.fillStyle = '#a07448'; g.fillRect(1, 3, 30, 9);
    g.fillStyle = '#7a5430'; g.fillRect(1, 12, 30, 2); g.fillRect(2, 14, 3, 4); g.fillRect(27, 14, 3, 4);
    g.fillStyle = '#f4ecd0'; g.fillRect(11, 3, 9, 8); // the note
    g.fillStyle = '#6a6a8a'; for (let k = 0; k < 3; k++) g.fillRect(12, 5 + k * 2, k === 2 ? 4 : 7, 1);
    g.fillStyle = '#e04040'; g.fillRect(24, 5, 4, 4); // a mug
    return c;
  }

  function tilesFor(t) {
    const floors = [floorTile(t, 11), floorTile(t, 23), floorTile(t, 37), floorTile(t, 41)];
    const picture = WALL_PICTURES[t.wallStyle] ? WALL_PICTURES[t.wallStyle](t) : null;
    const variants = [...Array(picture ? 16 : 4).keys()];
    const walls = variants.map((v) => wallTile(t, false, v, picture));
    const faces = variants.map((v) => wallTile(t, true, v, picture));
    return {
      floors,
      walls, faces,
      /** Which wall variant goes at (tx, ty). */
      wallAt: picture ? (tx, ty) => (tx & 3) + 4 * (ty & 3) : (tx, ty) => (tx * 7 + ty * 13) & 3,
      wall: walls[0],
      wallFace: faces[0],
      tunnel: { right: tunnelTile(walls[0], 1), left: tunnelTile(walls[0], -1) },
      gate: gateTile(floors[0]),
      door: [doorTile(floors[0], 0), doorTile(floors[0], 1)],
    };
  }

  // ------------------------------------------------------------- public ----
  const sheet = {};

  function init() {
    sheet.players = {}; // one costume per theme
    for (const [theme, costume] of Object.entries(COSTUMES)) sheet.players[theme] = playerSet(costume);

    sheet.zombies = {};
    sheet.tiles = {};
    sheet.rocks = {};
    sheet.decor = {};
    sheet.themeIcon = {};
    for (const [name, t] of Object.entries(THEMES)) {
      sheet.zombies[name] = zombieSet(t.zombie);
      if (t.ghost) for (const [dir, frames] of Object.entries(sheet.zombies[name])) sheet.zombies[name][dir] = frames.map((img) => faded(img, 0.78));
      sheet.tiles[name] = tilesFor(t);
      const [K, k, w] = t.rock || ['#8a8078', '#4a4440', '#c8c0b8'];
      sheet.rocks[name] = build(t.block ? ITEMS.block : ITEMS.rock, { K, k, w });
      sheet.decor[name] = (DECOR[name] || []).map((rows) => build(rows, DECOR_PAL[name], null)); // none on electric floors
      sheet.themeIcon[name] = build(THEME_ICONS[name], ICON_PAL[name], null);
    }
    sheet.humans = PEOPLE.map((person) => person.body === 'long'
      ? walker(HUMAN_LONG_HAIR_TOP, [HUMAN_DRESS_LEGS], humanPalette(person))
      : walker(HUMAN_TOP, [HUMAN_LEGS], humanPalette(person)));

    // Hunters: a list of frames for each direction. `icon` is a 16-pixel crop of the front, to fit an icon slot.
    const hunter = (pal, right, up = right, down = right) => {
      const side = right.map((rows) => build(rows, pal)), first = side[0];
      const icon = makeCanvas(TILE, first.height);
      icon.getContext('2d').drawImage(first, -(first.width - TILE), 0);
      return { right: side, left: side.map(flipH), up: up.map((rows) => build(rows, pal)), down: down.map((rows) => build(rows, pal)), icon };
    };
    const flick = (rows) => [rows, rows.map((row) => row.replace(/R/g, '.'))]; // the snake's tongue, out and in
    const stride = (top, legs) => legs.map((l) => top.concat(l));
    sheet.hunters = {
      shark: hunter(SHARK_PAL, [SHARK], [SHARK_UP], [SHARK_DOWN]),
      snake: hunter(SNAKE_PAL, flick(SNAKE_HEAD), flick(SNAKE_UP), flick(SNAKE_DOWN)),
      alien: hunter(SAUCER_PAL, [SAUCER]),
      bloodman: hunter(BLOODMAN_PAL, stride(BLOODMAN.side, BLOODMAN.legsSide), stride(BLOODMAN.back, BLOODMAN.legsFront), stride(BLOODMAN.front, BLOODMAN.legsFront)),
    };
    // The saucer is centred in its icon rather than cropped to one side.
    const saucer = sheet.hunters.alien;
    saucer.icon.getContext('2d').clearRect(0, 0, TILE, SAUCER.length);
    saucer.icon.getContext('2d').drawImage(saucer.right[0], 0, 0, saucer.right[0].width, SAUCER.length, 0, 2, TILE, 8);

    // The scientists, before and after.
    sheet.doctors = {};
    for (const [theme, { pal, head, body }] of Object.entries(DOCTORS.LOOKS)) {
      const rows = head.concat(body), human = Object.assign({ R: '#202030', D: '#b04848' }, pal);
      sheet.doctors[theme] = { before: build(rows, human), after: build(rows, Object.assign({}, human, DOCTORS.ZOMBIE_LOOK)) };
    }
    sheet.cash = build(DOCTORS.CASH.rows, DOCTORS.CASH.pal);
    sheet.helmet = build(DOCTORS.HELMET.rows, DOCTORS.HELMET.pal);

    // A vial for each piece of the cure, by theme.
    sheet.pieces = {};
    for (const [theme, note] of Object.entries(NOTES)) {
      sheet.pieces[theme] = build(ITEMS.vial, Object.assign({}, CURE_PAL, { L: note.colour, l: '#ffffff' }));
    }
    sheet.rail = railTile();
    const train = trainSprite(TRAIN_CARS);
    sheet.train = { right: train, left: flipH(train) };
    sheet.machine = machineSprite();
    sheet.table = tableSprite();

    const fire = build(ITEMS.fire, FIRE_PAL, null);
    sheet.fire = [fire, flipH(fire)];
    sheet.switchOff = switchOverlay(false);
    sheet.switchOn = switchOverlay(true);
    sheet.jet = DIRS.map(jetOverlay);

    sheet.key   = build(ITEMS.key, ITEM_PAL);
    sheet.heart = build(ITEMS.heart, ITEM_PAL);
    sheet.cure  = build(ITEMS.cure, CURE_PAL);

    sheet.icon = {
      heart:  build(ICONS.heart, ITEM_PAL, null),
      heartEmpty: build(ICONS.heart, { R: '#3a3a4a', r: '#2a2a36', W: '#4a4a5a' }, null),
      key:    build(ICONS.key, ITEM_PAL, null),
      cure:   build(ICONS.cure, CURE_PAL, null),
      zombie: build(ICONS.zombie, ITEM_PAL, null),
    };
  }

  return { init, sheet, build };
})();
