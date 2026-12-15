'use strict';
// =============================================================================
//  Global tuning constants. Everything that controls feel or difficulty lives
//  here so the rest of the code never hard-codes gameplay numbers.
// =============================================================================

// Internal (native) resolution. The canvas is scaled up with crisp pixels.
const VIEW_W = 384;
const VIEW_H = 216;
const TILE   = 16;
const HUD_H  = 16;          // top status bar; the world is drawn below it

const STEP_MS = 1000 / 60;  // fixed simulation step

// Player
const PLAYER_SPEED       = 1.35;  // px per frame
const PLAYER_HALF        = 5;     // hitbox half-size (sprite is 16x16)
const MAX_HEARTS         = 5;     // normal cap; heart pickups can go past it
const HEART_LIMIT        = 9;     // absolute cap so the status bar never overflows
const START_HEARTS       = 5;
const CONTINUE_HEARTS    = 3;
const CONTINUE_PENALTY_MS = 30000;
const INVULN_FRAMES      = 120;
const CORNER_ASSIST_PX   = 8;     // how far the game nudges you around corners

// Invisibility: zombies lose track of you and nearby ones walk away.
const INVIS_FRAMES       = 180;   // 3 seconds
const INVIS_COOLDOWN     = 3600;  // 1 minute before it can be used again
const INVIS_SCARE_TILES  = 7;     // zombies this close turn and walk away

// Music speeds up as the run goes on: a bit faster for each stage you reach
// (the way back counts too), plus a slow build the longer you spend in one.
const TEMPO_PER_STAGE   = 0.08;  // +8% per stage
const TEMPO_RAMP_MAX    = 0.25;  // up to +25% more within a stage...
const TEMPO_RAMP_FRAMES = 7200;  // ...reached after 2 minutes

const PICKUP_RANGE  = 11;   // px between centres to grab an item
const CONTACT_RANGE = 10;   // px between centres for a zombie to touch you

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

// Per-level colour themes. Tiles and zombies are palette-swapped from these.
const THEMES = {
  garden: { floor: '#24361c', speck: '#2e4424', wall: '#3e6a28', hi: '#5f9440', lo: '#1f3a14', mortar: '#142010', zombie: '#6ab04c', zombieDark: '#477a30', minimap: '#5f9440' },
  cellar: { floor: '#361c1a', speck: '#442624', wall: '#8a3a2a', hi: '#b45c3c', lo: '#481a14', mortar: '#1c0a08', zombie: '#a8b04c', zombieDark: '#76792e', minimap: '#b45c3c' },
  caves:  { floor: '#182238', speck: '#222e48', wall: '#3a5a9a', hi: '#5a7cc4', lo: '#1c2c58', mortar: '#0a1020', zombie: '#4cb09a', zombieDark: '#2f7a69', minimap: '#5a7cc4' },
  lab:    { floor: '#302816', speck: '#3e3420', wall: '#9a7a2a', hi: '#d0a842', lo: '#584212', mortar: '#181206', zombie: '#b04c9a', zombieDark: '#7a2f69', minimap: '#d0a842' },
};

// Level definitions. Mazes are generated from a fixed seed, so every player
// gets the same layout and the levels are guaranteed to be solvable.
//   cols/rows   maze size in cells (tiles = cells * 2 + 1)
//   braid       0..1, chance to knock out a dead end (more loops = easier)
//   light       flashlight radius in tiles
//   aggro       how many tiles away a zombie notices you (0 = never)
//   rockEvery   frames between falling rocks (0 = none)
const LEVELS = [
  { name: 'THE GARDEN', theme: 'garden', seed: 1101, cols: 11, rows: 6,  braid: 0.55,
    keys: 3, hearts: 1, zombies: 3, zombieSpeed: 0.42, aggro: 0, light: 6,   rockEvery: 0 },
  { name: 'THE CELLAR', theme: 'cellar', seed: 2207, cols: 15, rows: 8,  braid: 0.5,
    keys: 4, hearts: 2, zombies: 4, zombieSpeed: 0.46, aggro: 3, light: 5.5, rockEvery: 480 },
  { name: 'THE CAVES',  theme: 'caves',  seed: 3301, cols: 19, rows: 10, braid: 0.5,
    keys: 5, hearts: 2, zombies: 6, zombieSpeed: 0.5,  aggro: 4, light: 5,   rockEvery: 360 },
  { name: 'THE LAB',    theme: 'lab',    seed: 4409, cols: 19, rows: 10, braid: 0.6,  final: true,
    keys: 0, hearts: 3, zombies: 3, chasers: 1, zombieSpeed: 0.46, chaserSpeed: 0.66, aggro: 4,
    light: 5, rockEvery: 420 },
];
