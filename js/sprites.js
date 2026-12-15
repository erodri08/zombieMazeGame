'use strict';
// =============================================================================
//  Pixel-art sprites, defined as text. Each character is a palette key and
//  '.' is transparent. Sprites are rasterised to canvases at start-up, get an
//  automatic dark outline, and zombies are palette-swapped per level.
// =============================================================================
const Sprites = (() => {

  // ---------------------------------------------------------------- art ----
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
  };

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

  // ------------------------------------------------------------ palettes ----
  const PLAYER_PAL = {
    H: '#3a2412', S: '#c68a56', E: '#1a1a2e', J: '#3a6ad0', j: '#24448c',
    P: '#3a3a50', B: '#7a4a20', F: '#ffe060',
  };
  const ITEM_PAL = {
    Y: '#ffd23f', y: '#b8860b', W: '#fffbe0', w: '#ffffff',
    R: '#e83a3a', r: '#a01c1c',
    C: '#a0683a', c: '#6a4020', L: '#7dff6a', l: '#d8ffcc',
    K: '#8a8078', k: '#4a4440',
    G: '#6ab04c', D: '#401010', T: '#6a5a8a', N: '#3a3a5a',
  };
  const CURE_PAL = Object.assign({}, ITEM_PAL, { W: '#bfe6ff' });
  const ROCK_PAL = Object.assign({}, ITEM_PAL, { w: '#c8c0b8' });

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

  function zombiePalette(theme) {
    return { G: theme.zombie, g: theme.zombieDark, h: theme.zombie, R: '#ff3030', D: '#401010',
             T: '#6a5a8a', t: '#4a3e66', N: '#3a3a5a' };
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
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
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

  function flipH(src) {
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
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

  // -------------------------------------------------------------- tiles ----
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function floorTile(theme, seed) {
    const c = makeCanvas(TILE, TILE);
    const g = c.getContext('2d');
    g.fillStyle = theme.floor;
    g.fillRect(0, 0, TILE, TILE);
    const rng = new Rng(seed);
    g.fillStyle = theme.speck;
    for (let i = 0; i < 7; i++) g.fillRect(rng.int(TILE), rng.int(TILE), 1, 1);
    if (rng.chance(0.5)) g.fillRect(rng.int(TILE - 2), rng.int(TILE - 1), 2, 1);
    return c;
  }

  function wallTile(theme, withFace) {
    const c = makeCanvas(TILE, TILE);
    const g = c.getContext('2d');
    g.fillStyle = theme.mortar;
    g.fillRect(0, 0, TILE, TILE);
    // Running-bond bricks: 4px tall courses, 8px wide bricks.
    for (let row = 0; row < 4; row++) {
      const y = row * 4;
      const offset = row % 2 === 0 ? 0 : 4;
      for (let bx = -8; bx < TILE; bx += 8) {
        const x = bx + offset;
        const x0 = Math.max(0, x), x1 = Math.min(TILE, x + 7);
        if (x1 <= x0) continue;
        g.fillStyle = theme.wall;
        g.fillRect(x0, y, x1 - x0, 3);
        g.fillStyle = theme.hi;
        g.fillRect(x0, y, x1 - x0, 1);
      }
    }
    if (withFace) {
      // Darker front face where a wall meets the floor below: fake depth.
      g.fillStyle = theme.lo;
      g.fillRect(0, TILE - 5, TILE, 5);
      g.fillStyle = theme.mortar;
      g.fillRect(0, TILE - 5, TILE, 1);
      g.fillRect(5, TILE - 4, 1, 4);
      g.fillRect(12, TILE - 4, 1, 4);
    }
    return c;
  }

  function gateTile(theme, floor) {
    const c = makeCanvas(TILE, TILE);
    const g = c.getContext('2d');
    g.drawImage(floor, 0, 0);
    // Iron bars
    for (let x = 1; x < TILE; x += 4) {
      g.fillStyle = '#9aa0b4';
      g.fillRect(x, 0, 2, TILE);
      g.fillStyle = '#4a4e5e';
      g.fillRect(x + 1, 0, 1, TILE);
    }
    g.fillStyle = '#6a7080';
    g.fillRect(0, 2, TILE, 2);
    g.fillRect(0, 12, TILE, 2);
    // Padlock
    g.fillStyle = UI.black;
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

  function tilesFor(theme) {
    const floors = [floorTile(theme, 11), floorTile(theme, 23), floorTile(theme, 37), floorTile(theme, 41)];
    return {
      floors,
      wall: wallTile(theme, false),
      wallFace: wallTile(theme, true),
      gate: gateTile(theme, floors[0]),
    };
  }

  // ------------------------------------------------------------- public ----
  const sheet = {};

  function init() {
    const side = walker(SIDE_TOP, LEGS_SIDE, PLAYER_PAL);
    sheet.player = {
      down:  LEGS_FRONT.map((legs) => build(HEAD_FRONT.concat(BODY_FRONT, legs), PLAYER_PAL)),
      up:    LEGS_FRONT.map((legs) => build(HEAD_BACK.concat(BODY_FRONT, legs), PLAYER_PAL)),
      right: side.right,
      left:  side.left,
    };
    sheet.zombies = {};
    sheet.tiles = {};
    for (const [name, theme] of Object.entries(THEMES)) {
      sheet.zombies[name] = walker(ZOMBIE_TOP, ZOMBIE_LEGS, zombiePalette(theme));
      sheet.tiles[name] = tilesFor(theme);
    }
    sheet.humans = PEOPLE.map((person) => person.body === 'long'
      ? walker(HUMAN_LONG_HAIR_TOP, HUMAN_DRESS_LEGS, humanPalette(person))
      : walker(ZOMBIE_TOP, ZOMBIE_LEGS, humanPalette(person)));

    sheet.key   = build(ITEMS.key, ITEM_PAL);
    sheet.heart = build(ITEMS.heart, ITEM_PAL);
    sheet.cure  = build(ITEMS.cure, CURE_PAL);
    sheet.rock  = build(ITEMS.rock, ROCK_PAL);

    sheet.icon = {
      heart:  build(ICONS.heart, ITEM_PAL, null),
      heartEmpty: build(ICONS.heart, { R: '#3a3a4a', r: '#2a2a36', W: '#4a4a5a' }, null),
      key:    build(ICONS.key, ITEM_PAL, null),
      keyEmpty: build(ICONS.key, { Y: '#3a3a4a' }, null),
      cure:   build(ICONS.cure, CURE_PAL, null),
      zombie: build(ICONS.zombie, ITEM_PAL, null),
    };
  }

  return { init, sheet, build };
})();
