'use strict';
// Themes. Each one sets the colours of the floor, walls and zombies, how the tiles are
// drawn, and which hazards belong to it:
//    fall      what appears near the player: 'rock', 'quicksand', 'strike',
//              'blackhole' or 'asteroid' (a list picks one at random)
//    shoot     zombies throw things when they see you from a distance (see SHOTS)
//    hunter    something hunts you now and then (see HUNTERS)
//    rain      rainstorms slow you down
//    portals   pairs of portals that open and close
//    meteors   now and then, a shower of asteroids
//    ghost     its zombies are ghosts, which sometimes pass through walls
//    blackout  now and then your flashlight goes out: a 'haunting', or an 'eclipse' (which hides the map too)
//    block     rectangular blocks fall instead of rocks
//    fires     fires flare up around the maze
//    map       its walls' colour on the minimap, if not `hi`
//    jets      wind jets in the walls blow you over the hedges
//    drift     the wind shifts falling rocks by up to a tile before they land
//    surge     now and then, 'shock' (the floor) or 'storm' (the wind): see SURGES

const THEMES = {
  grass: {
    floor: '#24361c', speck: '#2e4424', wall: '#3e6a28', hi: '#5f9440', lo: '#1f3a14',
    mortar: '#142010', accent: '#7dd050', wallStyle: 'garden', floorStyle: 'grass',
    zombie: { skin: '#6ab04c', dark: '#477a30', hair: '#2e4a22' },
  },
  sand: {
    floor: '#6a5630', speck: '#7c663a', wall: '#c8a860', hi: '#ecd890', lo: '#8a6e38',
    mortar: '#4a3a1c', accent: '#f0d880', wallStyle: 'brick', floorStyle: 'ripple', fall: 'quicksand',
    quicksand: ['#2e220e', '#8a7040', '#c8b080'], // dark, swirl, bubbles
    zombie: { skin: '#b8b060', dark: '#8a8240', hair: '#ece2c4' },
  },
  mud: {
    floor: '#3a2614', speck: '#4a3220', wall: '#6e4a2a', hi: '#8e6640', lo: '#3a2414',
    mortar: '#1e1208', accent: '#c08a58', wallStyle: 'stones', floorStyle: 'puddle', fall: 'rock',
    rock: ['#7a5232', '#4a301a', '#a07448'],
    zombie: { skin: '#8a9a4a', dark: '#5e6a30', hair: '#4a3020' },
  },
  sunset: {
    floor: '#dfa3a8', speck: '#f0c2b8', wall: '#f7b6cc', hi: '#ffe3ea', lo: '#8f7fb8',
    mortar: '#64598c', accent: '#ffa8c8', wallStyle: 'planks', floorStyle: 'ripple', fall: 'rock',
    rock: ['#8a5a3a', '#4a2c1a', '#c49468'], // coconuts
    zombie: { skin: '#9ccf9a', dark: '#6a9e78', hair: '#fff0b8' },
  },
  stone: {
    floor: '#1e1b26', speck: '#2b2735', wall: '#4c465a', hi: '#6e6680', lo: '#2a2634',
    mortar: '#110f17', accent: '#d8b890', wallStyle: 'crystal', floorStyle: 'crystal', fall: 'rock',
    rock: ['#7a6c68', '#3a3234', '#a89a92'],
    zombie: { skin: '#9ab08a', dark: '#6a7a5e', hair: '#5a5a5a' },
  },
  water: {
    floor: '#0e1e3a', speck: '#18304e', wall: '#1e4a7a', hi: '#3a74b0', lo: '#122a4e',
    mortar: '#081428', accent: '#5aa8f0', wallStyle: 'coral', floorStyle: 'ripple', fall: 'rock', hunter: 'shark',
    rock: ['#4a5a6a', '#22303e', '#7a8a9a'],
    zombie: { skin: '#4cb09a', dark: '#2f7a69', hair: '#2a8a4a' },
  },
  ice: {
    floor: '#34495e', speck: '#425a72', wall: '#eaf2fa', hi: '#ffffff', lo: '#5a8ab0',
    mortar: '#2a4058', accent: '#a8e4ff', wallStyle: 'snowballs', floorStyle: 'shine', fall: 'rock', shoot: 'ice',
    rock: ['#9ad8f8', '#5a9ac0', '#e8f8ff'],
    zombie: { skin: '#a0d8e8', dark: '#6aa0b8', hair: '#ffffff' },
  },
  castle: {
    floor: '#1a0c10', speck: '#2a1218', wall: '#48101a', hi: '#981a28', lo: '#28070e',
    mortar: '#0a0406', accent: '#e8283a', wallStyle: 'castle', floorStyle: 'flag', fall: 'rock', block: true, hunter: 'bloodman',
    ghost: true, blackout: 'haunting',
    rock: ['#5a4a52', '#2c2026', '#ff5a68'], // grey, to show up on the dark floor
    zombie: { skin: '#ffffff', dark: '#ccd6e0', hair: '#dce2f0' },
  },
  fire: {
    floor: '#a8441a', speck: '#c65c22', wall: '#1e1826', hi: '#5a4e6e', lo: '#3a140e',
    mortar: '#86321a', accent: '#ff8a30', wallStyle: 'obsidian', floorStyle: 'molten', fall: 'rock', fires: true, map: '#ff7a20',
    rock: ['#5a3a2a', '#2a1a10', '#ff9a40'], burning: true, shoot: 'fireball',
    zombie: { skin: '#d07a3a', dark: '#8a4a20', hair: '#ffb030' },
  },
  jungle: {
    floor: '#12300f', speck: '#1b4016', wall: '#0f4a1e', hi: '#2c7a34', lo: '#082a10',
    mortar: '#041608', accent: '#58c060', wallStyle: 'trees', floorStyle: 'grass', fall: 'quicksand', hunter: 'snake', rain: true,
    quicksand: ['#1c1006', '#5a3c1c', '#7a5428'], // dark mud
    zombie: { skin: '#7a9a3a', dark: '#4e6a22', hair: '#1e3a14' },
  },
  city: {
    floor: '#2b2933', speck: '#383542', wall: '#4a3a6a', hi: '#ff5ac8', lo: '#2a2040',
    mortar: '#15101f', accent: '#ff6ad0', wallStyle: 'neon', floorStyle: 'asphalt', fall: 'rock', shoot: 'rubble',
    rock: ['#7a7688', '#3e3a4a', '#b0a8c0'],
    zombie: { skin: '#b0a0c0', dark: '#7a6a90', hair: '#2a2036' },
  },
  wind: {
    floor: '#44464a', speck: '#56585d', wall: '#ececec', hi: '#ffffff', lo: '#a8a8a8',
    mortar: '#6c6c6c', accent: '#ffffff', wallStyle: 'clouds', floorStyle: 'sky', fall: 'rock', drift: true, jets: true, surge: 'storm', shoot: 'stone',
    rock: ['#b8b8b8', '#727272', '#ececec'],
    zombie: { skin: '#b0c8b8', dark: '#7a9484', hair: '#f4f4f4' },
  },
  electric: {
    floor: '#1b1e26', speck: '#2b303c', wall: '#4a4a24', hi: '#e8f040', lo: '#2a2a10',
    mortar: '#0e0e06', accent: '#f0ff40', wallStyle: 'panel', floorStyle: 'plates', fall: 'strike', shoot: 'zap', surge: 'shock',
    zombie: { skin: '#9ccc78', dark: '#688c4c', hair: '#fff8a0' },
  },
  space: {
    floor: '#070a1e', speck: '#1c2450', wall: '#1c2a5c', hi: '#4460b0', lo: '#0e1636',
    mortar: '#04060f', accent: '#8aa4ff', wallStyle: 'hull', floorStyle: 'stars', fall: ['asteroid', 'blackhole'],
    shoot: 'laser', hunter: 'alien', portals: true, meteors: true, blackout: 'eclipse',
    rock: ['#6a6078', '#383246', '#a89cb8'],
    zombie: { skin: '#8ac0a0', dark: '#5a8a70', hair: '#5a6a9a' },
  },
  lab: {
    floor: '#66746a', speck: '#76867a', wall: '#ccdcca', hi: '#e6f2e2', lo: '#8ea48e',
    mortar: '#465448', accent: '#d4ecd0', wallStyle: 'derelict', floorStyle: 'tile',
    zombie: { skin: '#90b090', dark: '#607a60', hair: '#5a4a3a' },
  },
};
