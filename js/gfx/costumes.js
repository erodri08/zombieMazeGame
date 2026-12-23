'use strict';
// =============================================================================
//  What the player wears on each level, as pixel art (see sprites.js for how
//  the text becomes pictures). COSTUMES is keyed by theme. Each entry lists only
//  what differs from the normal outfit (BASE):
//    pal                    colours that change
//    front / back / side    the head, 7 rows
//    body / sideBody        the torso, 5 rows (`backPal` swaps keys seen from behind,
//                           or `backBody` draws the back separately)
//    bareLegs, tallBoots    leg tweaks
// =============================================================================
const COSTUMES = (() => {
  const BASE = {
    pal: {
      H: '#3a2412', S: '#c68a56', E: '#1a1a2e', J: '#3a6ad0', j: '#24448c',
      P: '#3a3a50', B: '#7a4a20', F: '#ffe060', M: '#9ae0ff', k: '#20242e',
    },
    front: [
      '................',
      '.....HHHHHH.....',
      '....HHHHHHHH....',
      '....HSSSSSSH....',
      '....SSESSESS....',
      '....SSSSSSSS....',
      '.....SSSSSS.....',
    ],
    back: [
      '................',
      '.....HHHHHH.....',
      '....HHHHHHHH....',
      '....HHHHHHHH....',
      '....HHHHHHHH....',
      '....SHHHHHHS....',
      '.....SSSSSS.....',
    ],
    side: [
      '................',
      '.....HHHHHH.....',
      '....HHHHHHHH....',
      '....HHHSSSSS....',
      '....HHSSSSES....',
      '....HHSSSSSS....',
      '.....SSSSSS.....',
    ],
    body: [
      '....JJJJJJJJ....',
      '...JJJJJJJJJJ...',
      '...JJjJJJJjJJ...',
      '...SJJJJJJJJS...',
      '....PPPPPPPP....',
    ],
    sideBody: [ // FF is the flashlight
      '.....JJJJJJ.....',
      '....JJJJJJJ.....',
      '....JJJJSSFF....',
      '....JjJJJJ......',
      '.....PPPPP......',
    ],
    backPal: {},
  };

  const OUTFITS = {
    grass: {},

    // Beach clothes: a patterned T-shirt and shorts, and a cowboy hat.
    sand: {
      pal: { J: '#ff7a5a', N: '#ffe8a0', P: '#3ab0c0', B: '#e0c080', C: '#a8642e', c: '#4a2410' },
      bareLegs: true,
      front: [
        '......CCCC......',
        '.....CCCCCC.....',
        '..C..cccccc..C..',
        '..CCCCCCCCCCCC..',
        '....SSESSESS....',
        '....SSSSSSSS....',
        '.....SSSSSS.....',
      ],
      back: [
        '......CCCC......',
        '.....CCCCCC.....',
        '..C..cccccc..C..',
        '..CCCCCCCCCCCC..',
        '....HHHHHHHH....',
        '....SHHHHHHS....',
        '.....SSSSSS.....',
      ],
      side: [
        '.....CCCC.......',
        '.....CCCCCC.....',
        '..C..cccccc..C..',
        '..CCCCCCCCCCCC..',
        '....HHSSSSES....',
        '....HHSSSSSS....',
        '.....SSSSSS.....',
      ],
      body: [
        '....JJJJJJJJ....',
        '...JJNJJJJNJJ...',
        '...SJJJJNJJJS...',
        '...SJNJJJJNJS...',
        '....PPPPPPPP....',
      ],
      sideBody: [
        '.....JJJJJJ.....',
        '....JNJJJNJ.....',
        '....JJJJSSFF....',
        '....JJNJJJ......',
        '.....PPPPP......',
      ],
    },

    // The normal outfit, caked in mud.
    mud: {
      pal: { m: '#5e3c1e', B: '#5e3c1e' },
      front: [
        '................',
        '.....HHHHHH.....',
        '....HHHmHHHH....',
        '....HSSSSSSH....',
        '....SSESSESS....',
        '....SmSSSSSS....',
        '.....SSSSmS.....',
      ],
      side: [
        '................',
        '.....HHHHHH.....',
        '....HHmmHHHH....',
        '....HHHSSSSS....',
        '....HHSSSSES....',
        '....HHSmSSSS....',
        '.....SSSSSS.....',
      ],
      body: [
        '....JJJJmmJJ....',
        '...JmmJJJmJJJ...',
        '...JJmJJJJjmm...',
        '...SJJJmmJJJS...',
        '....mPPPmmPP....',
      ],
      sideBody: [
        '.....JJJmmJ.....',
        '....JmmJJJJ.....',
        '....JJmJSSFF....',
        '....JjJJmm......',
        '.....mPPmP......',
      ],
    },

    // Sunset on the beach: sunglasses, an open pastel shirt and white shorts.
    sunset: {
      pal: { J: '#a8d8f4', j: '#7ab4dc', N: '#ffc0d8', P: '#fff4ea', B: '#ff9ab8', k: '#2a2040', M: '#ff9a6a' },
      bareLegs: true,
      front: [
        '................',
        '.....HHHHHH.....',
        '....HHHHHHHH....',
        '....HSSSSSSH....',
        '....kkMkkkMk....',
        '....SSSSSSSS....',
        '.....SSSSSS.....',
      ],
      side: [
        '................',
        '.....HHHHHH.....',
        '....HHHHHHHH....',
        '....HHHSSSSS....',
        '....HHkkkkMk....',
        '....HHSSSSSS....',
        '.....SSSSSS.....',
      ],
      body: [
        '....JNJSSJNJ....',
        '...JJJJSSJJJJ...',
        '...SJNJSSJJNS...',
        '...SJJJSSJNJS...',
        '....PPPPPPPP....',
      ],
      backBody: [ // only open at the front
        '....JNJJJJNJ....',
        '...JJJJNJJJJJ...',
        '...SJNJJJJJNS...',
        '...SJJJJNJJJS...',
        '....PPPPPPPP....',
      ],
      sideBody: [
        '.....JJNJJS.....',
        '....JNJJJJS.....',
        '....JJJJSSFF....',
        '....JjNJJJ......',
        '.....PPPPP......',
      ],
    },

    // Caving: a helmet with a lamp on it (so no flashlight in hand) and hiking boots.
    stone: {
      pal: { N: '#e0962a', n: '#9a5e14', L: '#fff4b0', B: '#6a3c18', J: '#3a6ad0' },
      tallBoots: true,
      front: [
        '.......LL.......',
        '.....NNLLNN.....',
        '....NNNNNNNN....',
        '....nnnnnnnn....',
        '....SSESSESS....',
        '....SSSSSSSS....',
        '.....SSSSSS.....',
      ],
      back: [
        '................',
        '.....NNNNNN.....',
        '....NNNNNNNN....',
        '....nnnnnnnn....',
        '....HHHHHHHH....',
        '....SHHHHHHS....',
        '.....SSSSSS.....',
      ],
      side: [
        '................',
        '.....NNNNNN.....',
        '....NNNNNNNLL...',
        '....nnnnnnnLL...',
        '....HHSSSSES....',
        '....HHSSSSSS....',
        '.....SSSSSS.....',
      ],
      sideBody: [
        '.....JJJJJJ.....',
        '....JJJJJJJ.....',
        '....JJJJJSS.....',
        '....JjJJJJ......',
        '.....PPPPP......',
      ],
    },

    // A wetsuit with a hood and bright trim, a mask and snorkel, gloves, fins and a yellow air tank.
    water: {
      pal: { J: '#46506e', j: '#2ad0c8', P: '#46506e', B: '#f08a28', T: '#f8c830', t: '#b07818', G: '#f08a28' },
      front: [
        '...........G....',
        '.....JJJJJJG....',
        '....JJJJJJJG....',
        '....JkkkkkkG....',
        '....kMMkkMMG....',
        '....JSSSSSkG....',
        '.....JSSSJ......',
      ],
      back: [
        '....G...........',
        '....GJJJJJJ.....',
        '....GJJJJJJJ....',
        '....Gkkkkkkk....',
        '....GJJJJJJJ....',
        '....JJJJJJJJ....',
        '.....JJJJJJ.....',
      ],
      side: [
        '............G...',
        '.....JJJJJJ.G...',
        '....JJJJJJJJG...',
        '....JkkkkkkkG...',
        '....JJJJkMMkG...',
        '....JJJJSSGGG...',
        '.....JJJSSS.....',
      ],
      body: [
        '....JjJJJJjJ....',
        '...JJjJJJJjJJ...',
        '...JJjjjjjjJJ...',
        '...kJJJJJJJJk...',
        '....kkkTTkkk....',
      ],
      backBody: [
        '....JJTTTTJJ....',
        '...JJjTTTTjJJ...',
        '...JJjTTTTjJJ...',
        '...kJjtTTtjJk...',
        '....kkttttkk....',
      ],
      sideBody: [
        '..TTTJJJJJJ.....',
        '..TTTJjJJJJ.....',
        '..TTTJjjkkFF....',
        '..tTTJJJJJ......',
        '..ttTkkkkk......',
      ],
    },

    // A puffy winter coat with a fur-lined hood and mittens.
    ice: {
      pal: { J: '#d0483a', j: '#96281e', N: '#f0e6d2', W: '#3a4a6a', P: '#2e3650', B: '#4a3424' },
      front: [
        '................',
        '.....JJJJJJ.....',
        '....JNNNNNNJ....',
        '...JNSSSSSSNJ...',
        '...JNSESSESNJ...',
        '...JNSSSSSSNJ...',
        '....JNNNNNNJ....',
      ],
      back: [
        '................',
        '.....JJJJJJ.....',
        '....JJJJJJJJ....',
        '...JJJJJJJJJJ...',
        '...JJJJjjJJJJ...',
        '...JJJJJJJJJJ...',
        '....JNNNNNNJ....',
      ],
      side: [
        '................',
        '.....JJJJJJ.....',
        '....JJJJJJNN....',
        '...JJJJJNSSS....',
        '...JJJJJNSES....',
        '...JJJJJNSSS....',
        '....JJJNNNN.....',
      ],
      body: [
        '...JJJJkJJJJJ...',
        '..JJJJJkJJJJJJ..',
        '..JjjjjkjjjjjJ..',
        '..WJJJJkJJJJJW..',
        '...jjjjkjjjjj...',
      ],
      sideBody: [
        '....JJJJJJJ.....',
        '....JJJJJJJJ....',
        '....jjjjWWFF....',
        '....JJJJJJJ.....',
        '....jjjjjj......',
      ],
      backPal: { k: 'J' },
    },

    // A ghost hunter: a long black coat and a red scarf.
    castle: {
      pal: { J: '#2a1a20', j: '#4a2a32', P: '#2a1a20', B: '#4a1018', R: '#d82436', r: '#8c1420' },
      front: [...BASE.front.slice(0, 6), '....RRrRRrRR....'],
      back: [...BASE.back.slice(0, 6), '....RRrRRrRR....'],
      side: [...BASE.side.slice(0, 6), '....RRrRRrRR....'],
      body: [
        '....JJJRrJJJ....',
        '...JJJJRrJJJJ...',
        '...JJjJrRJjJJ...',
        '...SJJJjjJJJS...',
        '...JJJJjjJJJJ...',
      ],
      sideBody: [
        '...rRJJJJJJ.....',
        '..rR.JJJJJJ.....',
        '....JJJJSSFF....',
        '....JjJJJJ......',
        '....JJJJJJ......',
      ],
      backPal: { R: 'J', r: 'j' },
    },

    // The normal outfit with a gas mask.
    fire: {
      pal: { k: '#2c3230', M: '#ffb84a', N: '#8a9490' },
      front: [
        '................',
        '.....HHHHHH.....',
        '....HHHHHHHH....',
        '....kkkkkkkk....',
        '....kMMkkMMk....',
        '....kkkNNkkk....',
        '.....kNNNNk.....',
      ],
      back: [
        '................',
        '.....HHHHHH.....',
        '....HHHHHHHH....',
        '....HHHHHHHH....',
        '....kkkkkkkk....',
        '....SHHHHHHS....',
        '.....SSSSSS.....',
      ],
      side: [
        '................',
        '.....HHHHHH.....',
        '....HHHHHHHH....',
        '....HHHkkkkk....',
        '....kkkkkMMk....',
        '....HHkkkkNNN...',
        '.....SSkkkNNN...',
      ],
    },

    // A jungle explorer: khaki, a red neckerchief and a wide-brimmed hat.
    jungle: {
      pal: { J: '#c0a868', j: '#8e7a44', P: '#8a764a', B: '#5a3818', N: '#d8bc78', n: '#6a3a1a', R: '#d03a2a' },
      front: [
        '.....NNNNNN.....',
        '.....NNNNNN.....',
        '.....nnnnnn.....',
        '..NNNNNNNNNNNN..',
        '....SSESSESS....',
        '....SSSSSSSS....',
        '.....SSSSSS.....',
      ],
      back: [
        '.....NNNNNN.....',
        '.....NNNNNN.....',
        '.....nnnnnn.....',
        '..NNNNNNNNNNNN..',
        '....HHHHHHHH....',
        '....SHHHHHHS....',
        '.....SSSSSS.....',
      ],
      side: [
        '.....NNNNNN.....',
        '.....NNNNNN.....',
        '.....nnnnnn.....',
        '..NNNNNNNNNNNN..',
        '....HHSSSSES....',
        '....HHSSSSSS....',
        '.....SSSSSS.....',
      ],
      body: [
        '....JJRRRRJJ....',
        '...JJJJRRJJJJ...',
        '...JJjjJJjjJJ...',
        '...SJJJJJJJJS...',
        '....nnnnnnnn....',
      ],
      sideBody: [
        '.....JJJRRR.....',
        '....JJJJJJJ.....',
        '....JJJJSSFF....',
        '....JjJJJJ......',
        '.....nnnnn......',
      ],
      backPal: { },
    },

    // A business suit and tie.
    city: {
      pal: { J: '#565c7c', j: '#3c4260', P: '#474c6a', B: '#14141c', W: '#f4f4f8', R: '#ff3a8a', H: '#1e1a22' },
      body: [
        '....JJWRRWJJ....',
        '...JJJJRRJJJJ...',
        '...JJjJRRJjJJ...',
        '...SJJJjjJJJS...',
        '....PPPPPPPP....',
      ],
      sideBody: [
        '.....JJJJWR.....',
        '....JJJJJJR.....',
        '....JJJJSSFF....',
        '....JjJJJJ......',
        '.....PPPPP......',
      ],
      backPal: { R: 'J', W: 'J' },
    },

    // A pilot: leather cap, goggles, and a fleece-collared jacket.
    wind: {
      pal: { N: '#7a4a24', J: '#8a5228', j: '#5e3416', W: '#f0e4c8', P: '#6a6a50', B: '#2e1e12', M: '#9ae0ff', k: '#2a1c10' },
      front: [
        '................',
        '.....NNNNNN.....',
        '....NNNNNNNN....',
        '....kkkkkkkk....',
        '....kMMkkMMk....',
        '....NSSSSSSN....',
        '.....SSSSSS.....',
      ],
      back: [
        '................',
        '.....NNNNNN.....',
        '....NNNNNNNN....',
        '....kkkkkkkk....',
        '....NNNNNNNN....',
        '....NNNNNNNN....',
        '.....NNNNNN.....',
      ],
      side: [
        '................',
        '.....NNNNNN.....',
        '....NNNNNNNN....',
        '....kkkkkkkk....',
        '....NNNSSMMk....',
        '....NNNSSSSS....',
        '.....NSSSSS.....',
      ],
      body: [
        '....WWWWWWWW....',
        '...JJJWkWJJJJ...',
        '...JJjJkJJjJJ...',
        '...SJJJkJJJJS...',
        '....jjjjjjjj....',
      ],
      sideBody: [
        '.....WWWWWW.....',
        '....JJJJJJJ.....',
        '....JJJJSSFF....',
        '....JjJJJJ......',
        '.....jjjjj......',
      ],
      backPal: { k: 'J' },
    },

    // All black with a mirror-gold helmet.
    electric: {
      pal: { J: '#30303a', j: '#464654', P: '#26262e', B: '#101014', S: '#30303a', N: '#e8b020', n: '#a87410', W: '#fff4b8', k: '#14141a' },
      front: [
        '.....NNNNNN.....',
        '....NWWNNNNN....',
        '....NNNNNNNN....',
        '....kkkkkkkk....',
        '....kkkkkWkk....',
        '....nNNNNNNn....',
        '.....nnnnnn.....',
      ],
      back: [
        '.....NNNNNN.....',
        '....NWWNNNNN....',
        '....NNNNNNNN....',
        '....NNNnnNNN....',
        '....NNNnnNNN....',
        '....nNNNNNNn....',
        '.....nnnnnn.....',
      ],
      side: [
        '.....NNNNNN.....',
        '....NNWWNNNN....',
        '....NNNNNNNN....',
        '....NNNkkkkk....',
        '....NNNkkkWk....',
        '....nNNNNNNN....',
        '.....nnnnnn.....',
      ],
    },

    // An astronaut's suit, with a gold visor and a backpack.
    space: {
      pal: { W: '#eef0f8', g: '#a8aec4', n: '#7a82a0', M: '#e8a838', w: '#fff4c8', P: '#d4d8e6', B: '#7a82a0', R: '#e04040', b: '#4a8ae0' },
      front: [
        '.....WWWWWW.....',
        '....WWWWWWWW....',
        '....WMMMMwMW....',
        '....WMMMMMwW....',
        '....WMMMMMMW....',
        '....WWWWWWWW....',
        '.....gggggg.....',
      ],
      back: [
        '.....WWWWWW.....',
        '....WWWWWWWW....',
        '....WWWWWWWW....',
        '....WWWWWWWW....',
        '....WWWWWWWW....',
        '....WWWWWWWW....',
        '.....gggggg.....',
      ],
      side: [
        '.....WWWWWW.....',
        '....WWWWWWWW....',
        '....WWWMMMwM....',
        '....WWWMMMMw....',
        '....WWWMMMMM....',
        '....WWWWWWWW....',
        '.....gggggg.....',
      ],
      body: [
        '...WWWWWWWWWW...',
        '..WWWgRbggWWWW..',
        '..WWWggggggWWW..',
        '..gWWWWWWWWWWg..',
        '....gWWWWWWg....',
      ],
      sideBody: [
        '..nnnWWWWWW.....',
        '..nnnWWWWWWW....',
        '..nnnWWWggFF....',
        '..nnnWWWWW......',
        '.....gWWWg......',
      ],
      backPal: { R: 'n', b: 'n', g: 'n' },
    },

    // A scientist's lab coat, for finishing what they started.
    lab: {
      pal: { W: '#f4f6fa', w: '#b8c0cc', J: '#4a8ac0', P: '#3a3a50', B: '#2a2a34' },
      body: [
        '....WWJJJJWW....',
        '...WWWWJJWWWW...',
        '...WWwWJJWwWW...',
        '...SWWWJJWWWS...',
        '....WWWPPWWW....',
      ],
      sideBody: [
        '.....WWWWJJ.....',
        '....WWWWWWJ.....',
        '....WWWWSSFF....',
        '....WwWWWJ......',
        '.....WWWWP......',
      ],
      backPal: { J: 'W', P: 'W' },
    },
  };

  for (const o of Object.values(OUTFITS)) {
    const pal = Object.assign({}, BASE.pal, o.pal);
    for (const [k, v] of Object.entries(BASE)) if (!(k in o)) o[k] = v;
    o.pal = pal;
  }
  return OUTFITS;
})();
