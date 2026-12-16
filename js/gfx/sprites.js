'use strict';
// =============================================================================
//  Pixel-art sprites, defined as text. Each character is a palette key and
//  '.' is transparent. Sprites are rasterised to canvases at start-up, get an
//  automatic dark outline, and are palette-swapped for each theme. Tiles are
//  drawn with code, in one of a few styles per theme.
// =============================================================================
const Sprites = (() => {

  // ------------------------------------------------------------ player ----
  const HEAD_FRONT = [
    '................',
    '.....HHHHHH.....',
    '....HHHHHHHH....',
    '....HSSSSSSH....',
    '....SSESSESS....',
    '....SSSSSSSS....',
    '.....SSSSSS.....',
  ];
  const HEAD_BACK = [
    '................',
    '.....HHHHHH.....',
    '....HHHHHHHH....',
    '....HHHHHHHH....',
    '....HHHHHHHH....',
    '....SHHHHHHS....',
    '.....SSSSSS.....',
  ];
  const BODY_FRONT = [
    '....JJJJJJJJ....',
    '...JJJJJJJJJJ...',
    '...JJjJJJJjJJ...',
    '...SJJJJJJJJS...',
    '....PPPPPPPP....',
  ];
  const LEGS_FRONT = [
    ['....PPP..PPP....', '....PPP..PPP....', '....BBB..BBB....', '................'],
    ['....PPP..PPP....', '....BBB..PPP....', '.........BBB....', '................'],
    ['....PPP..PPP....', '....PPP..BBB....', '....BBB.........', '................'],
  ];
  const SIDE_TOP = [
    '................',
    '.....HHHHHH.....',
    '....HHHHHHHH....',
    '....HHHSSSSS....',
    '....HHSSSSES....',
    '....HHSSSSSS....',
    '.....SSSSSS.....',
    '.....JJJJJJ.....',
    '....JJJJJJJ.....',
    '....JJJJSSFF....',
    '....JjJJJJ......',
    '.....PPPPP......',
  ];
  const LEGS_SIDE = [
    ['.....PP.PP......', '.....PP.PP......', '.....BB.BBB.....', '................'],
    ['.....PPPPP......', '....PP...PP.....', '...BB.....BB....', '................'],
    ['.....PPPPP......', '.....PPPP.......', '....BBBBBB......', '................'],
  ];
  // Underwater the player wears goggles and a snorkel.
  const HEAD_FRONT_SNORKEL = [
    '...........k....',
    '.....HHHHHHk....',
    '....HHHHHHHk....',
    '....HkkkkkkH....',
    '....kMMkkMMk....',
    '....SSSSSSSS....',
    '.....SSSSSS.....',
  ];
  const HEAD_BACK_SNORKEL = [
    '...........k....',
    '.....HHHHHHk....',
    '....HHHHHHHk....',
    '....kkkkkkkk....',
    '....HHHHHHHH....',
    '....SHHHHHHS....',
    '.....SSSSSS.....',
  ];
  const SIDE_TOP_SNORKEL = [
    '.............k..',
    '.....HHHHHH..k..',
    '....HHHHHHHH.k..',
    '....HHkkkkkk.k..',
    '....HHkSSMMk.k..',
    '....HHSSSSSSkk..',
    '.....SSSSSS.....',
  ].concat(SIDE_TOP.slice(7));

  // ------------------------------------------------------------ zombies ----
  const ZOMBIE_TOP = [
    '................',
    '.....hhhhhh.....',
    '....hhhhghhh....',
    '....GgGGGGGG....',
    '....GRGGGGRG....',
    '....GGGGGGGG....',
    '.....GDDDDG.....',
    '..GGTTTTTTTTGG..',
    '..G.TTtTTTTT.G..',
    '....TTTTTtTT....',
    '....TtTTTTTT....',
    '....NNNNNNNN....',
  ];
  const ZOMBIE_SPIKY_TOP = [
    '.....h..h..h....',
    '....hhh.hh.hh...',
    '....hhhhghhh....',
  ].concat(ZOMBIE_TOP.slice(3));
  const ZOMBIE_LEGS = [
    ['....NNN..NNN....', '....NNN..NNN....', '....GGG..GGG....', '................'],
    ['....NNN..NNN....', '...NNN....NNN...', '...GGG....GGG...', '................'],
  ];

  // Healed people reuse the zombie pose (arms out, now for a hug!). This
  // second body has long hair and a dress.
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
  const HUMAN_DRESS_LEGS = [
    ['.....GG..GG.....', '.....GG..GG.....', '....NNN..NNN....', '................'],
  ];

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

  // ------------------------------------------------------------- items ----
  const ITEMS = {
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
    mud:      ['...a....', '...a....', '..aaa...', '.aaaaa..', '.aabaa..', '..aaa...', '........', '........'],
    stone:    ['........', '..aaa...', '.abaaa..', 'aaaaaaa.', 'aaaacaa.', '.aaaaa..', '........', '........'],
    water:    ['........', '.aaa..a.', 'aaaaaaa.', 'abaaaa..', 'aaaaaaa.', '.aaa..a.', '........', '........'],
    ice:      ['...a....', '.a.a.a..', '..aaa...', 'aaabaaa.', '..aaa...', '.a.a.a..', '...a....', '........'],
    fire:     ['...a....', '..aa....', '..aba...', '.abba.a.', '.abcbaa.', '.abcba..', '..aaa...', '........'],
    wind:     ['........', 'aaaaa...', '.....a..', '.aaa.a..', 'a..a....', '.aa.....', '...aaaa.', '........'],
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
    stone: [
      ['........', '........', '........', '..aa....', '.aaab...', '......aa', '.....aab', '........'],
      ['........', '...b....', '...b....', '....b...', '...b.b..', '..b...b.', '........', '........'],
      ['........', '........', '..ccc...', '.cbcbc..', '.ccccc..', '..c.c...', '........', '........'],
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
    fire: [
      ['........', '........', '..aa....', '.abba...', '.aaaa.aa', '......ab', '......aa', '........'],
      ['........', '........', '..cccc..', '.ccbbcc.', '.cbddbc.', '.ccbbcc.', '..cccc..', '........'],
      ['........', '........', '........', '.a....a.', '..a..a..', '...aa...', '..a..a..', '.a....a.'],
    ],
    wind: [
      ['........', '........', '......a.', '.a...a..', '..a.a...', '..aa..a.', '..a.aa..', '..aaa...'],
      ['........', '........', '..bbb...', '.bbbbb..', '..bbbb..', '...bb.c.', '......c.', '........'],
      ['..ddd...', '.d.d.d..', '..ddd...', '...c....', '...c....', '...c....', '...c....', '........'],
    ],
    electric: [
      ['....a...', '...a....', '..aaa...', '....a...', '...a....', '........', '........', '........'],
      ['........', '.bbbbbb.', '.b....b.', '.b.bb.b.', '.b.bb.b.', '.b....b.', '.bbbbbb.', '........'],
      ['........', '........', '.c....c.', '........', '........', '.c....c.', '........', '........'],
    ],
    lab: [
      ['........', '..aaaa..', '...ab...', '...ab...', '..abba..', '.abbbba.', '.aaaaaa.', '........'],
      ['........', '.cccccc.', '.c....c.', '.c.cc.c.', '.c....c.', '.c.cc.c.', '.cccccc.', '........'],
      ['........', '........', '..d..d..', '...dd...', '...dd...', '..d..d..', '........', '........'],
    ],
  };
  const DECOR_PAL = {
    grass:    { a: '#e85050', b: '#ffd23f', c: '#5f9440', d: '#f4f4e8' },
    sand:     { a: '#4a8a3a', b: '#8a6a3a', c: '#e8e0c8', d: '#a08050' },
    mud:      { a: '#24180c', b: '#8e6640', c: '#5a7a30' },
    stone:    { a: '#6a6a74', b: '#1e1e24', c: '#d8d4c8' },
    water:    { a: '#2a9a5a', b: '#e8a0a0', c: '#e86a3a', d: '#ffffff' },
    ice:      { a: '#c8f0ff', b: '#ffffff', c: '#7ab8e0' },
    fire:     { a: '#5a2a1a', b: '#ff7a20', c: '#c43a10', d: '#ffd040' },
    wind:     { a: '#8aa48a', b: '#d8b050', c: '#6a7a5a', d: '#ffffff' },
    electric: { a: '#6a6a34', b: '#8a8a40', c: '#a0a0a8' }, // dull, so they don't look like a lightning warning
    lab:      { a: '#c8d4dc', b: '#6aa8e0', c: '#5a6a78', d: '#e04040' }, // blue, so it never looks like the cure
  };
  const ICON_PAL = {
    grass:    { a: '#e85050', b: '#ffd23f', c: '#6ad04c' },
    sand:     { a: '#ffd23f', b: '#ff9a30' },
    mud:      { a: '#a07448', b: '#d8b080' },
    stone:    { a: '#a0a0a8', b: '#e0e0e8', c: '#5a5a64' },
    water:    { a: '#5aa8f0', b: '#0b0b12' },
    ice:      { a: '#a8e4ff', b: '#ffffff' },
    fire:     { a: '#ff4a10', b: '#ff9a30', c: '#ffe070' },
    wind:     { a: '#f0f8ff' },
    electric: { a: '#f0ff40' },
    lab:      { a: '#e04040', b: '#ffffff' },
  };

  // ------------------------------------------------------------ palettes ----
  const PLAYER_PAL = {
    H: '#3a2412', S: '#c68a56', E: '#1a1a2e', J: '#3a6ad0', j: '#24448c',
    P: '#3a3a50', B: '#7a4a20', F: '#ffe060', M: '#9ae0ff', k: '#20242e',
  };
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

  /** Build {right, left} frame lists for a walking character. */
  function walker(topRows, legSets, palette) {
    const right = legSets.map((legs) => build(topRows.concat(legs), palette));
    return { right, left: right.map(flipH) };
  }

  function playerSet(headFront, headBack, sideTop) {
    const side = walker(sideTop, LEGS_SIDE, PLAYER_PAL);
    return {
      down:  LEGS_FRONT.map((legs) => build(headFront.concat(BODY_FRONT, legs), PLAYER_PAL)),
      up:    LEGS_FRONT.map((legs) => build(headBack.concat(BODY_FRONT, legs), PLAYER_PAL)),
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
      case 'shine': // polished ice streaks
        g.fillStyle = t.speck;
        for (let i = 0; i < 2; i++) {
          const x = rng.int(12), y = 2 + rng.int(12);
          for (let k = 0; k < 4; k++) px(x + k, y - k);
        }
        break;
      case 'lava': { // glowing cracks
        let x = rng.int(TILE), y = rng.int(TILE);
        for (let k = 0; k < 9; k++) {
          g.fillStyle = k % 3 === 1 ? '#ff7020' : '#a03010';
          px(x, y);
          x = (x + (rng.chance(0.5) ? 1 : 0) + TILE) % TILE;
          y = (y + (rng.chance(0.6) ? 1 : -1) + TILE) % TILE;
        }
        break;
      }
      case 'plate': // riveted metal
        g.fillStyle = t.mortar;
        px(0, 0, TILE, 1); px(0, 0, 1, TILE);
        g.fillStyle = t.speck;
        px(2, 2); px(13, 2); px(2, 13); px(13, 13);
        break;
      case 'tile': // clean lab tiles
        g.fillStyle = t.speck;
        px(0, 0, TILE, 1); px(0, 8, TILE, 1); px(0, 0, 1, TILE); px(8, 0, 1, TILE);
        break;
    }
    return c;
  }

  function wallTile(t, withFace, seed = 5) {
    const c = makeCanvas(TILE, TILE);
    const g = c.getContext('2d');
    const rng = new Rng(seed);
    const px = (x, y, w = 1, h = 1) => g.fillRect(x, y, w, h);

    switch (t.wallStyle) {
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
      g.fillStyle = t.lo;
      px(0, TILE - 5, TILE, 5);
      g.fillStyle = t.mortar;
      px(0, TILE - 5, TILE, 1);
      px(5, TILE - 4, 1, 4);
      px(12, TILE - 4, 1, 4);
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
    g.fillStyle = '#20282c';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#a8c0c8';
    if (horiz) for (let k = 1; k < h; k += 3) g.fillRect(x, y + k, w, 1);
    else for (let k = 1; k < w; k += 3) g.fillRect(x + k, y, 1, h);
    return c;
  }

  function tilesFor(t) {
    const floors = [floorTile(t, 11), floorTile(t, 23), floorTile(t, 37), floorTile(t, 41)];
    return {
      floors,
      wall: wallTile(t, false),
      wallFace: wallTile(t, true),
      gate: gateTile(floors[0]),
      door: [doorTile(floors[0], 0), doorTile(floors[0], 1)],
    };
  }

  // ------------------------------------------------------------- public ----
  const sheet = {};

  function init() {
    sheet.player = playerSet(HEAD_FRONT, HEAD_BACK, SIDE_TOP);
    sheet.playerSnorkel = playerSet(HEAD_FRONT_SNORKEL, HEAD_BACK_SNORKEL, SIDE_TOP_SNORKEL);

    sheet.zombies = {};
    sheet.tiles = {};
    sheet.rocks = {};
    sheet.decor = {};
    sheet.themeIcon = {};
    for (const [name, t] of Object.entries(THEMES)) {
      sheet.zombies[name] = walker(t.zombie.spiky ? ZOMBIE_SPIKY_TOP : ZOMBIE_TOP, ZOMBIE_LEGS, zombiePalette(t.zombie));
      sheet.tiles[name] = tilesFor(t);
      const [K, k, w] = t.rock || ['#8a8078', '#4a4440', '#c8c0b8'];
      sheet.rocks[name] = build(ITEMS.rock, { K, k, w });
      sheet.decor[name] = DECOR[name].map((rows) => build(rows, DECOR_PAL[name], null));
      sheet.themeIcon[name] = build(THEME_ICONS[name], ICON_PAL[name], null);
    }
    sheet.humans = PEOPLE.map((person) => person.body === 'long'
      ? walker(HUMAN_LONG_HAIR_TOP, HUMAN_DRESS_LEGS, humanPalette(person))
      : walker(ZOMBIE_TOP, ZOMBIE_LEGS, humanPalette(person)));

    const shark = build(SHARK, SHARK_PAL);
    // `icon`: the front half (head and fin), to fit a 16-pixel icon slot.
    const sharkIcon = makeCanvas(TILE, SHARK.length);
    sharkIcon.getContext('2d').drawImage(shark, -(shark.width - TILE), 0);
    sheet.shark = { right: shark, left: flipH(shark), icon: sharkIcon };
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
