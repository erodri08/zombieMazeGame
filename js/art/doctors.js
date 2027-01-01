'use strict';
// The fourteen scientists in the cutscenes, as pixel art (see gfx/sprites.js for how
// the text becomes pictures), keyed by their level's theme. Each is drawn twice
// in the same clothes: as they were, and as a zombie (ZOMBIE_LOOK).
//    pal    their colours. In every picture: G skin, h hair, R eyes, D mouth,
//           T jacket, t its lapels, U shirt, N trousers, B shoes
//    head   7 rows      body   9 rows, down to the shoes
//    zombie (optional) any more colours of theirs that the infection changes
const DOCTORS = (() => {
  const SHORT_HAIR = [
    '................',
    '.....hhhhhh.....',
    '....hhhhhhhh....',
    '....hGGGGGGh....',
    '....GRGGGGRG....',
    '....GGGGGGGG....',
    '.....GDDDDG.....',
  ];
  const LONG_HAIR = [
    '................',
    '.....hhhhhh.....',
    '....hhhhhhhh....',
    '...hhGGGGGGhh...',
    '...hGRGGGGRGh...',
    '...hGGGGGGGGh...',
    '...hhGDDDDGhh...',
  ];
  // A long doctor's jacket, open at the collar.
  const JACKET = [
    '..TTTtUUUUtTTT..',
    '..T.TTtUUtTT.T..',
    '..G.TTTttTTT.G..',
    '....TTTttTTT....',
    '....TTTttTTT....',
    '....TTNNNNTT....',
    '....NNN..NNN....',
    '....BBB..BBB....',
    '................',
  ];

  const LOOKS = {
    // A flower pinned to her green jacket, and green hair.
    grass: {
      pal: { G: '#c68a56', h: '#86d458', T: '#3f8a45', t: '#2a6432', U: '#f4f0d8', N: '#5a4630', B: '#3a2a1a', f: '#ffc0e0', y: '#ffd23f' },
      head: LONG_HAIR,
      body: [
        '..TTTtUUUUtTTT..',
        '..T.TTtUUtfT.T..',
        '..G.TTTttfyf.G..',
        '....TTTttTfT....',
        ...JACKET.slice(4),
      ],
    },

    // A sand-coloured jacket and a cowboy hat.
    sand: {
      pal: { G: '#a87046', h: '#1e1410', T: '#e2c684', t: '#b8965a', U: '#b8482c', N: '#5a78a8', B: '#6a3c18', C: '#a8642e', c: '#4a2410' },
      head: [
        '......CCCC......',
        '.....CCCCCC.....',
        '..C..cccccc..C..',
        '..CCCCCCCCCCCC..',
        ...SHORT_HAIR.slice(4),
      ],
      body: JACKET,
    },

    // A brown jacket, wellington boots, and a side ponytail in a green band.
    mud: {
      pal: { G: '#e0ac7c', h: '#3a2010', T: '#8a5a30', t: '#5e3a1c', U: '#e8d8b0', N: '#4a4a3a', B: '#2e4a2a', o: '#7ab04a' },
      head: [
        '................',
        '.....hhhhhh.hh..',
        '....hhhhhhhohhh.',
        '....hhGGGGGh.hh.',
        '....GRGGGGRG.hh.',
        '....GGGGGGGG.h..',
        '.....GDDDDG.....',
      ],
      body: [...JACKET.slice(0, 6), '....BBB..BBB....', ...JACKET.slice(7)],
    },

    // A pastel pink jacket, sunglasses, and a straw sun hat with a ribbon and a flower.
    sunset: {
      pal: { G: '#f3d0a8', h: '#d8a840', T: '#ffb4d2', t: '#e88ab4', U: '#a8d8f4', N: '#fff4ea', B: '#e07aa0', k: '#2a2040', M: '#ff9a6a', S: '#f8e8b4', p: '#f0709c', f: '#ffffff' },
      head: [
        '.....SSSSSS.....',
        '....SSSSSSfS....',
        '....pppppfpf....',
        '.SSSSSSSSSfSSSS.',
        '...hkkMkkkMkh...',
        ...LONG_HAIR.slice(5),
      ],
      body: JACKET,
    },

    // A grey jacket, grey hair and a grey beard.
    stone: {
      pal: { G: '#8d5a32', h: '#c4c4cc', T: '#8a8a94', t: '#5e5e68', U: '#a05ce8', N: '#3a3a44', B: '#2a2224' },
      head: [
        ...SHORT_HAIR.slice(0, 5),
        '....hGGGGGGh....',
        '.....hDDDDh.....',
      ],
      body: ['..TTTthhhhtTTT..', ...JACKET.slice(1)],
    },

    // A blue jacket over scuba gear: a snorkel, air tanks and fins.
    water: {
      pal: { G: '#c68a56', h: '#8a3418', T: '#3a80dc', t: '#2458a4', U: '#26304a', N: '#26304a', B: '#f08a28', o: '#f08a28', q: '#f8c830' },
      head: [
        '.............o..',
        '.....hhhhhh..o..',
        '....hhhhhhhh.o..',
        '...hhGGGGGGhho..',
        '...hGRGGGGRGho..',
        '...hGGGGGGGGho..',
        '...hhGGoooooo...',
      ],
      body: [
        '..TTTtUUUUtTTT..',
        '..TqTTtUUtTTqT..',
        '..GqTTTttTTTqG..',
        '...qTTTttTTTq...',
        '....TTTttTTT....',
        '....TTNNNNTT....',
        '....NNN..NNN....',
        '...BBBB..BBBB...',
        '..BBBBB..BBBBB..',
      ],
    },

    // A dark green jacket, short hair and a wide-brimmed jungle hat.
    jungle: {
      pal: { G: '#c68a56', h: '#1e1410', T: '#1f6a38', t: '#124424', U: '#d8bc78', N: '#8a764a', B: '#4a2c14', H: '#d8bc78', n: '#6a3a1a' },
      head: [
        '.....HHHHHH.....',
        '.....HHHHHH.....',
        '.....nnnnnn.....',
        '..HHHHHHHHHHHH..',
        '....hRGGGGRh....',
        ...SHORT_HAIR.slice(5),
      ],
      body: JACKET,
    },

    // A light blue jacket like a winter coat: zipped up, trimmed with fur, tall snow boots, and a bobble hat.
    ice: {
      pal: { G: '#f3d0a8', h: '#5a3a1e', T: '#92d0f2', t: '#5c9cc8', W: '#ffffff', N: '#3a4a6a', B: '#7a4a28', k: '#3a6a94' },
      head: [
        '......WWWW......',
        '.....kkkkkk.....',
        '....kkTkkTkk....',
        '...WWWWWWWWWW...',
        ...LONG_HAIR.slice(4, 6),
        '...WWGDDDDGWW...',
      ],
      body: [
        '..TTWWWWWWWWTT..',
        '..TtTTTkkTTTtT..',
        '..WtttTkkTtttW..',
        '..GtTTTkkTTTtG..',
        '...ttttkktttt...',
        '...WWWWWWWWWW...',
        '....WWW..WWW....',
        '....BBB..BBB....',
        '....BBB..BBB....',
      ],
    },

    // An orange jacket and blazing red hair.
    fire: {
      pal: { G: '#f3d0a8', h: '#d8281a', T: '#f58a2c', t: '#b8541a', U: '#3a2a2a', N: '#2e2430', B: '#1a1418' },
      head: [
        '.....h..h..h....',
        '....hhh.hh.hh...',
        '....hhhhhhhh....',
        ...SHORT_HAIR.slice(3),
      ],
      body: JACKET,
    },

    // Just a hint of vampire: pale, a high collar, and a few spots of blood on his
    // black jacket.
    castle: {
      pal: { G: '#f0d8c4', h: '#241a20', D: '#a04a4a', T: '#34303e', t: '#6a6478', U: '#f0eef4', N: '#1e1a24', B: '#4a4454', b: '#c81a2a' },
      head: [
        '................',
        '.....hhhhhh.....',
        '....hhhhhhhh....',
        '....hGGGGGGh....',
        '....hRGGGGRh....',
        '....GGGGGGGG....',
        '...T.GDDDDG.T...',
      ],
      body: [
        '..TTTtUUUUtTTT..',
        '..T.TTtUUtTT.T..',
        '..G.TTTttTbT.G..',
        '....TTTttbbT....',
        '....TbTttTTT....',
        ...JACKET.slice(5),
      ],
    },

    // A slanted high-top fade with a dyed streak, a dusky purple and pink jacket, and all the money it made (see CASH).
    city: {
      pal: { G: '#8d5a32', h: '#1e1410', T: '#54477c', t: '#a3628c', U: '#dcdce4', N: '#2a2840', B: '#7c4a6c', k: '#14121c', s: '#4e3220', m: '#d070b0' },
      head: [
        '.......hhhhhh...',
        '....hhhhhmmhh...',
        '....hhhhmmhhh...',
        '....hhhmmhhh....',
        '....sRGGGGRs....',
        ...SHORT_HAIR.slice(5),
      ],
      body: [
        '..TTTtUkkUtTTT..',
        '..t.TTtkktTT.t..',
        ...JACKET.slice(2),
      ],
    },

    // A white jacket, and a pilot's leather helmet with the goggles pushed up.
    wind: {
      pal: { G: '#e0ac7c', H: '#8a5228', T: '#f6f8fc', t: '#b4bcca', U: '#4a8ac0', N: '#6a6a50', B: '#4a2e1a', M: '#9ae0ff', k: '#2a1c10' },
      head: [
        '.....HHHHHH.....',
        '....HHHHHHHH....',
        '....kMMkkMMk....',
        '....HGGGGGGH....',
        '....HRGGGGRH....',
        '....HGGGGGGH....',
        '.....HDDDDH.....',
      ],
      body: JACKET,
    },

    // A silver robot helmet whose black visor lights up (the infection turns it green), and an electric yellow and black jacket.
    electric: {
      pal: { G: '#5c3a1e', R: '#f0ff40', T: '#dce43c', t: '#34342a', U: '#1a1a12', N: '#26261e', B: '#14141a', H: '#d4d8e4', n: '#8a90a4', W: '#ffffff', k: '#14141a' },
      zombie: { k: '#1c4a2c' },
      head: [
        '.....HHHHHH.....',
        '....HWWHHHHH....',
        '....HHHHHHHH....',
        '....kkkkkkkk....',
        '....kRRkkRRk....',
        '....nHHHHHHn....',
        '.....nnnnnn.....',
      ],
      body: JACKET,
    },

    // A space suit, with the helmet off (see HELMET).
    space: {
      pal: { G: '#5c3a1e', h: '#1e1410', W: '#eef0f8', g: '#a8aec4', n: '#7a82a0', r: '#e04040', b: '#4a8ae0' },
      head: [
        '....hhhhhhhh....',
        '...hhhhhhhhhh...',
        '..hhhhhhhhhhhh..',
        '..hhhGGGGGGhhh..',
        '..hhGRGGGGRGhh..',
        '..hhGGGGGGGGhh..',
        '...hhGDDDDGhh...',
      ],
      body: [
        '...WWggggggWW...',
        '..WWWgrbggWWWW..',
        '..WWWggggggWWW..',
        '..GWWWWWWWWWWG..',
        '....WWWWWWWW....',
        '....WWWnnWWW....',
        '....WWW..WWW....',
        '....nnn..nnn....',
        '................',
      ],
    },
  };

  /** What the infection changes: everything but the clothes and hair. */
  const ZOMBIE_LOOK = { G: '#90b090', R: '#ff3030', D: '#401010' };

  // Dr. Mercer's pile of cash.
  const CASH = {
    pal: { l: '#a8e08a', g: '#5cae54', d: '#37783a', w: '#f4f0d0' },
    rows: [
      '........lllwwlll........',
      '........gggwwggg........',
      '........gggwwggg........',
      '........dddwwddd........',
      '....lllwwllllllwwlll....',
      '....gggwwgddgggwwggg....',
      '....gggwwgddgggwwggg....',
      '....dddwwddddddwwddd....',
      'lllwwllllllwwllllllwwlll',
      'gggwwgddgggwwgddgggwwggg',
      'gggwwgddgggwwgddgggwwggg',
      'dddwwddddddwwddddddwwddd',
    ],
  };

  // Dr. Orion's helmet, left on the workbench.
  const HELMET = {
    pal: { W: '#eef0f8', g: '#a8aec4', M: '#e8a838', w: '#fff4c8' },
    rows: [
      '............',
      '...WWWWWW...',
      '..WWWWWWWW..',
      '.WWMMMMwMWW.',
      '.WWMMMMMwWW.',
      '.WWMMMMMMWW.',
      '..WWWWWWWW..',
      '...gggggg...',
    ],
  };

  return { LOOKS, ZOMBIE_LOOK, CASH, HELMET };
})();
