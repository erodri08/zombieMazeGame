'use strict';
// =============================================================================
//  Global tuning constants, colour themes and level definitions. Everything
//  that controls feel or difficulty lives here so the rest of the code never
//  hard-codes gameplay numbers.
// =============================================================================

// Internal (native) resolution. The canvas is scaled up with crisp pixels.
const VIEW_W = 384;
const VIEW_H = 216;
const TILE   = 16;
const HUD_H  = 16;          // top status bar; the world is drawn below it

const STEP_MS = 1000 / 60;  // fixed simulation step

// Player
const PLAYER_SPEED       = 1.2;   // px per frame
const PLAYER_HALF        = 5;     // hitbox half-size (sprite is 16x16)
const MAX_HEARTS         = 5;     // normal cap; heart pickups can go past it
const HEART_LIMIT        = 9;     // absolute cap so the status bar never overflows
const START_HEARTS       = 5;
const CONTINUE_HEARTS    = 3;
const CONTINUE_PENALTY_MS = 30000;
const INVULN_FRAMES      = 120;   // after losing a whole heart
const SMALL_HIT_INVULN   = 45;    // after a quarter-heart hit (ice, zaps)
const CORNER_ASSIST_PX   = 8;     // how far the game nudges you around corners

// Invisibility: zombies lose track of you and stand still, confused.
const INVIS_FRAMES       = 180;   // 3 seconds
const INVIS_COOLDOWN     = 3600;  // 1 minute before it can be used again
const FLEE_TILES         = 7;     // with the cure, zombies this close run from you

// Music gets faster on later levels, and builds the longer you spend in one.
const TEMPO_PER_LEVEL   = 0.04;  // +4% per level
const TEMPO_RAMP_MAX    = 0.25;  // up to +25% more within a level...
const TEMPO_RAMP_FRAMES = 7200;  // ...reached after 2 minutes

const PICKUP_RANGE  = 11;   // px between centres to grab an item
const CONTACT_RANGE = 10;   // px between centres for a zombie to touch you

// Hazards
const SHARK_FIRST    = 2400;  // the shark first shows up after 40 seconds...
const SHARK_EVERY    = 7200;  // ...then comes back 2 minutes after it leaves
const SHARK_CHASE    = 900;   // and chases you for 15 seconds
const SHARK_SPEED    = 0.95;
const SHOT_DAMAGE    = 0.25;  // a quarter heart
// What zombies throw, by the theme's `shoot`: how close you must be (tiles),
// frames between throws, and how fast it flies (px per frame).
const SHOTS = {
  ice:      { range: 3, reload: 120, speed: 2 },
  zap:      { range: 3, reload: 120, speed: 2.6 },
  fireball: { range: 3, reload: 120, speed: 2.2 },
  stone:    { range: 5, reload: 240, speed: 2.4 }, // wind zombies: farther, but less often
};
const FIRE_EVERY     = 300;   // frames between new fires (Volcanic)
const FIRE_MAX       = 6;
const FIRE_FRAMES    = 480;   // a fire burns for 8 seconds
const JET_FLIGHT     = 40;    // frames spent flying over a hedge
const JET_ON         = 600;   // wind jets blow for 10 seconds...
const JET_OFF        = 600;   // ...then stop for 10 (each jet keeps its own timing)
const SURGE_EVERY    = 3600;  // ZAPPED: the floor is electrified once a minute...
const SURGE_WARN     = 180;   // ...after 3 seconds of warning...
const SURGE_FRAMES   = 60;    // ...for 1 second. Only the safe mats are safe.
const SAFE_SPACING   = 3;     // every floor tile is at most this many steps from a mat

// Palette shared by UI elements.
const UI = {
  black:  '#0b0b12',
  dark:   '#1d1d2b',
  grey:   '#6b6b80',
  light:  '#c2c2d1',
  white:  '#f4f4e8',
  red:    '#e04040',
  green:  '#6ad04c',
  yellow: '#ffd23f',
  blue:   '#5fa8ff',
  purple: '#c77dff',
};

// -----------------------------------------------------------------------------
//  Themes. Each one sets the colours of the floor, walls and zombies, how the
//  tiles are drawn, and which hazards belong to it:
//    fall   what drops near the player: 'rock', 'quicksand' or 'strike'
//    shoot  zombies throw things at you when close (see SHOTS)
//    shark  a zombie shark hunts you now and then
//    fires  fires flare up around the maze
//    jets   wind jets in the walls blow you over the hedges
// -----------------------------------------------------------------------------
const THEMES = {
  grass: {
    label: 'GRASS', floor: '#24361c', speck: '#2e4424', wall: '#3e6a28', hi: '#5f9440', lo: '#1f3a14',
    mortar: '#142010', accent: '#7dd050', wallStyle: 'hedge', floorStyle: 'grass',
    zombie: { skin: '#6ab04c', dark: '#477a30', shirt: '#6a5a8a', pants: '#3a3a5a', hair: '#2e4a22' },
  },
  sand: {
    label: 'SAND', floor: '#6a5630', speck: '#7c663a', wall: '#c8a860', hi: '#ecd890', lo: '#8a6e38',
    mortar: '#4a3a1c', accent: '#f0d880', wallStyle: 'brick', floorStyle: 'ripple', fall: 'quicksand',
    zombie: { skin: '#b8b060', dark: '#8a8240', shirt: '#d8c8a0', pants: '#8a6a40', hair: '#ece2c4' },
  },
  mud: {
    label: 'MUD', floor: '#3a2614', speck: '#4a3220', wall: '#6e4a2a', hi: '#8e6640', lo: '#3a2414',
    mortar: '#1e1208', accent: '#c08a58', wallStyle: 'brick', floorStyle: 'puddle', fall: 'rock',
    rock: ['#7a5232', '#4a301a', '#a07448'],
    zombie: { skin: '#8a9a4a', dark: '#5e6a30', shirt: '#5a4030', pants: '#3a2818', hair: '#4a3020' },
  },
  stone: {
    label: 'STONE', floor: '#34343c', speck: '#40404a', wall: '#8a8a94', hi: '#b4b4bc', lo: '#50505a',
    mortar: '#22222a', accent: '#c8c8d0', wallStyle: 'block', floorStyle: 'flag', fall: 'rock',
    rock: ['#8a8a8a', '#4a4a4e', '#c0c0c4'],
    zombie: { skin: '#9ab08a', dark: '#6a7a5e', shirt: '#7a5a4a', pants: '#44444e', hair: '#5a5a5a' },
  },
  water: {
    label: 'WATER', floor: '#0e1e3a', speck: '#18304e', wall: '#1e4a7a', hi: '#3a74b0', lo: '#122a4e',
    mortar: '#081428', accent: '#5aa8f0', wallStyle: 'block', floorStyle: 'ripple', fall: 'rock', shark: true,
    rock: ['#4a5a6a', '#22303e', '#7a8a9a'],
    zombie: { skin: '#4cb09a', dark: '#2f7a69', shirt: '#2a3a6a', pants: '#1a2a4a', hair: '#2a8a4a' },
  },
  ice: {
    label: 'ICE', floor: '#34495e', speck: '#425a72', wall: '#9ad0f0', hi: '#e0f6ff', lo: '#5a8ab0',
    mortar: '#2a4058', accent: '#a8e4ff', wallStyle: 'block', floorStyle: 'shine', fall: 'rock', shoot: 'ice',
    rock: ['#9ad8f8', '#5a9ac0', '#e8f8ff'],
    zombie: { skin: '#a0d8e8', dark: '#6aa0b8', shirt: '#3a5a8a', pants: '#2a3a5a', hair: '#ffffff' },
  },
  fire: {
    label: 'FIRE', floor: '#2a1410', speck: '#3a1a12', wall: '#7a2a14', hi: '#c44a1a', lo: '#3a1208',
    mortar: '#140604', accent: '#ff8a30', wallStyle: 'brick', floorStyle: 'lava', fall: 'rock', fires: true,
    rock: ['#5a3a2a', '#2a1a10', '#ff9a40'], burning: true, shoot: 'fireball',
    zombie: { skin: '#d07a3a', dark: '#8a4a20', shirt: '#3a2a2a', pants: '#2a1a1a', hair: '#ffb030' },
  },
  wind: {
    label: 'WIND', floor: '#44545a', speck: '#526468', wall: '#d8e4e4', hi: '#ffffff', lo: '#8aa0a4',
    mortar: '#5a6a6e', accent: '#f0f8ff', wallStyle: 'hedge', floorStyle: 'grass', fall: 'rock', jets: true, shoot: 'stone',
    rock: ['#b0b8bc', '#6a7478', '#e0e8ea'],
    zombie: { skin: '#b0c8b8', dark: '#7a9484', shirt: '#7a8aa0', pants: '#4a5a6a', hair: '#e8f0f0' },
  },
  electric: {
    label: 'ELECTRIC', floor: '#1a1a12', speck: '#2a2a1a', wall: '#4a4a24', hi: '#e8f040', lo: '#2a2a10',
    mortar: '#0e0e06', accent: '#f0ff40', wallStyle: 'panel', floorStyle: 'plain', fall: 'strike', shoot: 'zap',
    zombie: { skin: '#e8f060', dark: '#a0a830', shirt: '#2a2a4a', pants: '#1a1a2a', hair: '#fff8a0', spiky: true },
  },
  lab: {
    label: 'LAB', floor: '#7a848e', speck: '#8a949e', wall: '#e8eef0', hi: '#ffffff', lo: '#9aa6ae',
    mortar: '#6a7680', accent: '#ffffff', wallStyle: 'panel', floorStyle: 'tile',
    zombie: { skin: '#90b090', dark: '#607a60', shirt: '#f0f0f0', pants: '#4a5a7a', hair: '#5a4a3a' },
  },
};

// -----------------------------------------------------------------------------
//  Levels. Mazes come from a fixed seed, so every player gets the same layout
//  and every level is guaranteed to be solvable.
//    cols/rows    maze size in cells (tiles = cells * 2 + 1)
//    braid        0..1, chance to knock out a dead end (more loops = easier)
//    light        flashlight radius in tiles
//    aggro        how many tiles away a zombie notices you (0 = never)
//    hazardEvery  frames between falling hazards (0 = none)
//    jets         wind jets to place      doors   locked sections (switches)
//    secret       a walled-off area with a key and a heart, reached only by wind jets
//    surge        the electric floor shocks once a minute; stand on a safe mat
//                 (the final level: in its electric section only)
// -----------------------------------------------------------------------------
const LEVELS = [
  { name: 'THE GARDEN', theme: 'grass', seed: 1101, cols: 11, rows: 6, braid: 0.55,
    keys: 3, hearts: 2, zombies: 3, zombieSpeed: 0.42, aggro: 0, light: 6, hazardEvery: 0 },
  { name: 'DESERTED', theme: 'sand', seed: 2207, cols: 15, rows: 8, braid: 0.5,
    keys: 4, hearts: 2, zombies: 4, zombieSpeed: 0.44, aggro: 2, light: 5.5, hazardEvery: 420 },
  { name: 'THE SLUDGE', theme: 'mud', seed: 3301, cols: 19, rows: 10, braid: 0.5,
    keys: 5, hearts: 3, zombies: 6, zombieSpeed: 0.44, aggro: 3, light: 5, hazardEvery: 380 },
  { name: 'ROCKY TERRAIN', theme: 'stone', seed: 4423, cols: 21, rows: 11, braid: 0.5,
    keys: 5, hearts: 3, zombies: 7, zombieSpeed: 0.46, aggro: 3, light: 5, hazardEvery: 340 },
  { name: 'JUST KEEP SWIMMING', theme: 'water', seed: 5519, cols: 23, rows: 11, braid: 0.55,
    keys: 5, hearts: 5, zombies: 7, zombieSpeed: 0.46, aggro: 4, light: 4.5, hazardEvery: 420 },
  { name: 'THE GLACIER', theme: 'ice', seed: 6607, cols: 25, rows: 12, braid: 0.55,
    keys: 5, hearts: 6, zombies: 8, zombieSpeed: 0.48, aggro: 4, light: 5, hazardEvery: 380 },
  { name: 'VOLCANIC', theme: 'fire', seed: 7703, cols: 27, rows: 12, braid: 0.55,
    keys: 6, hearts: 6, zombies: 9, zombieSpeed: 0.48, aggro: 4, light: 5, hazardEvery: 400 },
  { name: 'WINDSWEPT', theme: 'wind', seed: 8821, cols: 28, rows: 13, braid: 0.45,
    keys: 6, hearts: 6, zombies: 9, zombieSpeed: 0.5, aggro: 4, light: 5, hazardEvery: 400, jets: 16, secret: true },
  { name: 'ZAPPED', theme: 'electric', seed: 9907, cols: 30, rows: 13, braid: 0.5,
    keys: 6, hearts: 6, zombies: 10, zombieSpeed: 0.5, aggro: 5, light: 4.5, hazardEvery: 320, doors: 2, surge: true },
  { name: 'THE CURE', theme: 'lab', seed: 10501, final: true, braid: 0.5,
    keys: 9, hearts: 12, zombieSpeed: 0.46, aggro: 4, light: 5, hazardEvery: 380, jets: 4, surge: true },
];

// The final level is a chain of themed zones joined by tunnels, ending in the
// lab, which is locked until you have every key (one in each other zone). Inside the wind zone only the
// wind jets cross from one half to the other, and the electric zone's second
// half is behind a door with a switch. Zones sit on a grid of blocks (bx, by); each block is BLOCK_COLS x
// BLOCK_ROWS maze cells with a BLOCK_GAP-cell gap the tunnels run through.
const FINAL_LAYOUT = {
  blockCols: 8, blockRows: 5, gap: 2,
  zones: [
    { theme: 'grass',    bx: 0, by: 0, zombies: 1 },
    { theme: 'sand',     bx: 1, by: 0, zombies: 1 },
    { theme: 'mud',      bx: 2, by: 0, zombies: 2 },
    { theme: 'stone',    bx: 2, by: 1, zombies: 1 },
    { theme: 'water',    bx: 1, by: 1, zombies: 2 },
    { theme: 'ice',      bx: 0, by: 1, zombies: 2 },
    { theme: 'fire',     bx: 0, by: 2, zombies: 1 },
    { theme: 'wind',     bx: 1, by: 2, zombies: 2 },
    { theme: 'electric', bx: 2, by: 2, zombies: 2 },
    { theme: 'lab',      bx: 3, by: 2, zombies: 2, cols: 6, rows: 4 },
  ],
};

const STORY = 'A DISEASE HAS SPREAD RAPIDLY ACROSS THE WORLD, TURNING PEOPLE INTO ZOMBIES. ' +
  'INEXPLICABLY, YOU ARE THE ONLY ONE WHO IS IMMUNE.\n\n' +
  'BEFORE THE DISEASE FULLY SPREAD, THERE WERE RUMOURS OF A CURE BEING DEVELOPED IN A SECRET ' +
  'UNDERGROUND LAB.\n\n' +
  'YOU ARE SEARCHING FOR THE CURE AS THE LAST HOPE FOR HUMANITY.';
