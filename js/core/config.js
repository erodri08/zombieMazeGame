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
const SMALL_HIT_INVULN   = 45;    // after a quarter-heart hit (ice, zaps): only stops more of those
const CORNER_ASSIST_PX   = 8;     // how far the game nudges you around corners

// Invisibility: zombies lose track of you and stand still, confused.
const INVIS_FRAMES       = 180;   // 3 seconds
const INVIS_COOLDOWN     = 3600;  // 1 minute before it can be used again...
const INVIS_COOLDOWN_STEP = 90;   // ...and 1.5 seconds less for each level after the first
const FLEE_TILES         = 7;     // with the cure, zombies this close run from you

// Each level's song is written a little faster than the last, and
// speeds up the longer you spend in the level.
const TEMPO_RAMP_MAX    = 0.25;  // up to +25% within a level...
const TEMPO_RAMP_FRAMES = 7200;  // ...reached after 2 minutes

const PICKUP_RANGE  = 11;   // px between centres to grab an item
const CONTACT_RANGE = 10;   // px between centres for a zombie to touch you

// Hazards
const HAZARD_REACH   = 6;     // rocks, quicksand, lightning and black holes land up to this many steps from you
const HAZARD_DIRECT  = 0.25;  // how often one lands right where you're standing (otherwise 1 step away or more)
const HAZARD_PAIR    = 0.35;  // how often two come together...
const HAZARD_TRIPLE  = 0.08;  // ...or, rarely, three (otherwise it's just one)...
const HAZARD_GAP     = 25;    // ...at least this many frames apart (up to twice that)
// Hunters: the shark (water), bloodman (castle), snake (jungle) and alien saucer (space).
const HUNTER_FIRST       = 2400; // one first shows up after 40 seconds...
const HUNTER_FIRST_FINAL = 1200; // ...(20 seconds in a section of the final level)...
const HUNTER_EVERY       = 7200; // ...then comes back 2 minutes after it leaves
const HUNTER_CHASE       = 900;  // and chases you for 15 seconds, unless it has its own `chase`
const HUNTERS = {
  shark: { speed: 0.95, name: 'SHARK', toast: 'A ZOMBIE SHARK! SWIM FOR IT!' },
  snake: { speed: 1.0,  name: 'SNAKE', toast: 'A GIANT SNAKE! RUN!' },
  alien: { speed: 1.0,  name: 'ALIEN', toast: 'ALIEN ATTACK! RUN!' },
  bloodman: { speed: 0.97, chase: 540, name: 'BLOODMAN', toast: 'THE BLOODMAN HAS FOUND YOU! RUN!' },
};
const DOOR_SPARK_EVERY = 30;  // frames between sparks while you push on an electric door
const SHOT_DAMAGE    = 0.25;  // a quarter heart
const SHOT_MIN_TILES = 2;     // closer than this they stop throwing and just come for you
// What zombies throw when they can see you, by the theme's `shoot`: from how far
// (tiles), frames between throws, and how fast it flies (px per frame).
const SHOTS = {
  ice:      { range: 5, reload: 120, speed: 2 },
  zap:      { range: 5, reload: 120, speed: 2.6 },
  fireball: { range: 5, reload: 120, speed: 2.2 },
  stone:    { range: 6, reload: 240, speed: 2.4 }, // wind zombies: farther, but less often
  rubble:   { range: 5, reload: 120, speed: 2.2 }, // city zombies
};
const FIRE_EVERY     = 300;   // frames between new fires (Volcanic)
const FIRE_MAX       = 6;
const FIRE_WELCOME   = 3;     // fires that flare up as you enter the final level's fire section
const FIRE_FRAMES    = 480;   // a fire burns for 8 seconds
const JET_FLIGHT     = 40;    // frames spent flying over a hedge
const JET_ON         = 600;   // wind jets blow for 10 seconds...
const JET_OFF        = 600;   // ...then stop for 10 (each jet keeps its own timing)
const SURGE_EVERY    = 3600;  // ZAPPED: the floor is electrified once a minute...
const SURGE_WARN     = 180;   // ...after 3 seconds of warning...
const SURGE_FRAMES   = 60;    // ...for 1 second. Only the safe mats are safe.
const SAFE_SPACING   = 3;     // every floor tile is at most this many steps from a mat
const RAIN_EVERY     = 2700;  // jungle: a rainstorm starts every 45 seconds...
const RAIN_FRAMES    = 900;   // ...and lasts 15
const RAIN_SLOW      = 0.6;   // your speed in the rain
const PORTAL_ON      = 480;   // space: portals open for 8 seconds...
const PORTAL_OFF     = 240;   // ...then close for 4 (each pair keeps its own timing)
const METEOR_EVERY   = 2700;  // space: a meteor shower ends every 45 seconds...
const METEOR_FRAMES  = 720;   // ...after lasting 12
const METEOR_GAP     = 40;    // frames between asteroids during a shower
const GHOST_CHANCE   = 0.06;  // castle: how often a ghost goes through a wall rather than along the corridor
const HAUNT_FIRST       = 1200; // castle: the first haunting comes after 20 seconds...
const HAUNT_FIRST_FINAL = 420;  // ...(7 seconds in the final level's castle)...
const HAUNT_EVERY       = 2700; // ...then 45 seconds after the last one ended...
const HAUNT_FRAMES      = 360;  // ...and your flashlight is out for 6 seconds
const HAUNT_LIGHT       = 2.6;  // how far you can see without it (tiles)
const SUNSET_FRAMES  = 10800; // beach: the sun takes 3 minutes to set...
const SUNSET_LIGHT   = 3.5;   // ...leaving you only this much light (tiles)
const ASTEROID_WARN  = 50;    // frames of warning before an asteroid sweeps in
const ASTEROID_SPEED = 1.9;
const TRAIN_SPEED    = 1.6;   // city: px per frame
const TRAIN_CARS     = 3;
const TRAIN_WAIT     = 300;   // frames between trips across the map
const TRAIN_WARN     = 100;   // the signals flash this long before it arrives

// The final lab
const PIECES         = 14;    // pieces of the cure, one from each level before the last
const LOAD_FRAMES    = 14;    // frames to load each piece into the machine
const MIX_FRAMES     = 900;   // the machine needs 15 seconds with the door shut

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
//    fall   what appears near the player: 'rock', 'quicksand', 'strike',
//           'blackhole' or 'asteroid' (a list picks one at random)
//    shoot  zombies throw things when they see you from a distance (see SHOTS)
//    hunter something hunts you now and then (see HUNTERS)
//    rain   rainstorms slow you down
//    portals   pairs of portals that open and close
//    meteors   now and then, a shower of asteroids
//    ghost     its zombies are ghosts, which sometimes pass through walls
//    haunted   now and then your flashlight goes out
//    block     rectangular blocks fall instead of rocks
//    noMemory  you can't see or map places you've already walked through
//    fires  fires flare up around the maze
//    map    its walls' colour on the minimap, if not `hi`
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
    mortar: '#1e1208', accent: '#c08a58', wallStyle: 'stones', floorStyle: 'puddle', fall: 'rock',
    rock: ['#7a5232', '#4a301a', '#a07448'],
    zombie: { skin: '#8a9a4a', dark: '#5e6a30', shirt: '#5a4030', pants: '#3a2818', hair: '#4a3020' },
  },
  sunset: {
    label: 'SUNSET', floor: '#dfa3a8', speck: '#f0c2b8', wall: '#f7b6cc', hi: '#ffe3ea', lo: '#8f7fb8',
    mortar: '#64598c', accent: '#ffa8c8', wallStyle: 'planks', floorStyle: 'ripple', fall: 'rock',
    rock: ['#8a5a3a', '#4a2c1a', '#c49468'], // coconuts
    zombie: { skin: '#9ccf9a', dark: '#6a9e78', shirt: '#8ec8f0', pants: '#a890d8', hair: '#fff0b8' },
  },
  stone: {
    label: 'CAVE', floor: '#221e22', speck: '#302a2e', wall: '#4e4648', hi: '#776a68', lo: '#2c2628',
    mortar: '#120f12', accent: '#d8b890', wallStyle: 'cave', floorStyle: 'cave', fall: 'rock',
    rock: ['#7a6c68', '#3a3234', '#a89a92'],
    zombie: { skin: '#9ab08a', dark: '#6a7a5e', shirt: '#7a5a4a', pants: '#44444e', hair: '#5a5a5a' },
  },
  water: {
    label: 'WATER', floor: '#0e1e3a', speck: '#18304e', wall: '#1e4a7a', hi: '#3a74b0', lo: '#122a4e',
    mortar: '#081428', accent: '#5aa8f0', wallStyle: 'block', floorStyle: 'ripple', fall: 'rock', hunter: 'shark',
    rock: ['#4a5a6a', '#22303e', '#7a8a9a'],
    zombie: { skin: '#4cb09a', dark: '#2f7a69', shirt: '#2a3a6a', pants: '#1a2a4a', hair: '#2a8a4a' },
  },
  ice: {
    label: 'ICE', floor: '#34495e', speck: '#425a72', wall: '#eaf2fa', hi: '#ffffff', lo: '#5a8ab0',
    mortar: '#2a4058', accent: '#a8e4ff', wallStyle: 'snowballs', floorStyle: 'shine', fall: 'rock', shoot: 'ice',
    rock: ['#9ad8f8', '#5a9ac0', '#e8f8ff'],
    zombie: { skin: '#a0d8e8', dark: '#6aa0b8', shirt: '#3a5a8a', pants: '#2a3a5a', hair: '#ffffff' },
  },
  castle: {
    label: 'CASTLE', floor: '#1a0c10', speck: '#2a1218', wall: '#48101a', hi: '#981a28', lo: '#28070e',
    mortar: '#0a0406', accent: '#e8283a', wallStyle: 'castle', floorStyle: 'flag', fall: 'rock', block: true, hunter: 'bloodman',
    ghost: true, haunted: true,
    rock: ['#5a4a52', '#2c2026', '#ff5a68'], // grey, to show up on the dark floor
    zombie: { skin: '#ffffff', dark: '#ccd6e0', shirt: '#eef2ff', pants: '#c8d0e4', hair: '#dce2f0' },
  },
  fire: {
    label: 'FIRE', floor: '#a8441a', speck: '#c65c22', wall: '#1e1826', hi: '#5a4e6e', lo: '#3a140e',
    mortar: '#86321a', accent: '#ff8a30', wallStyle: 'obsidian', floorStyle: 'molten', fall: 'rock', fires: true, map: '#ff7a20',
    rock: ['#5a3a2a', '#2a1a10', '#ff9a40'], burning: true, shoot: 'fireball',
    zombie: { skin: '#d07a3a', dark: '#8a4a20', shirt: '#3a2a2a', pants: '#2a1a1a', hair: '#ffb030' },
  },
  jungle: {
    label: 'JUNGLE', floor: '#12300f', speck: '#1b4016', wall: '#0f4a1e', hi: '#2c7a34', lo: '#082a10',
    mortar: '#041608', accent: '#58c060', wallStyle: 'hedge', floorStyle: 'grass', fall: 'quicksand', hunter: 'snake', rain: true,
    quicksand: ['#1c1006', '#5a3c1c', '#7a5428'], // dark mud
    zombie: { skin: '#7a9a3a', dark: '#4e6a22', shirt: '#6a5a30', pants: '#3a3a1e', hair: '#1e3a14' },
  },
  city: {
    label: 'CITY', floor: '#2b2933', speck: '#383542', wall: '#4a3a6a', hi: '#ff5ac8', lo: '#2a2040',
    mortar: '#15101f', accent: '#ff6ad0', wallStyle: 'neon', floorStyle: 'asphalt', fall: 'rock', shoot: 'rubble',
    rock: ['#7a7688', '#3e3a4a', '#b0a8c0'],
    zombie: { skin: '#b0a0c0', dark: '#7a6a90', shirt: '#d04a9a', pants: '#3a3a4a', hair: '#8a4ae0' },
  },
  wind: {
    label: 'WIND', floor: '#525252', speck: '#626262', wall: '#ececec', hi: '#ffffff', lo: '#a8a8a8',
    mortar: '#6c6c6c', accent: '#ffffff', wallStyle: 'hedge', floorStyle: 'grass', fall: 'rock', jets: true, shoot: 'stone',
    rock: ['#b8b8b8', '#727272', '#ececec'],
    zombie: { skin: '#b0c8b8', dark: '#7a9484', shirt: '#7a8aa0', pants: '#4a5a6a', hair: '#f4f4f4' },
  },
  electric: {
    label: 'ELECTRIC', floor: '#1a1a12', speck: '#2a2a1a', wall: '#4a4a24', hi: '#e8f040', lo: '#2a2a10',
    mortar: '#0e0e06', accent: '#f0ff40', wallStyle: 'panel', floorStyle: 'plain', fall: 'strike', shoot: 'zap',
    zombie: { skin: '#e8f060', dark: '#a0a830', shirt: '#2a2a4a', pants: '#1a1a2a', hair: '#fff8a0', spiky: true },
  },
  space: {
    label: 'SPACE', floor: '#070a1e', speck: '#1c2450', wall: '#1c2a5c', hi: '#4460b0', lo: '#0e1636',
    mortar: '#04060f', accent: '#8aa4ff', wallStyle: 'hull', floorStyle: 'stars', fall: ['asteroid', 'blackhole'],
    hunter: 'alien', portals: true, noMemory: true, meteors: true,
    rock: ['#6a6078', '#383246', '#a89cb8'],
    zombie: { skin: '#8ac0a0', dark: '#5a8a70', shirt: '#c8ccd8', pants: '#8a90a4', hair: '#5a6a9a' },
  },
  lab: {
    label: 'LAB', floor: '#66746a', speck: '#76867a', wall: '#ccdcca', hi: '#e6f2e2', lo: '#8ea48e',
    mortar: '#465448', accent: '#d4ecd0', wallStyle: 'derelict', floorStyle: 'tile',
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
//    hazardEvery  frames between bursts of falling hazards (0 = none)
//    jets         wind jets to place      doors   locked sections (switches)
//    secret       a walled-off area with a key and a heart, reached only by
//                 'jets', 'portals' or 'train' (which also lays the track)
//    portals      portal pairs to place, besides the secret area's
//    sunset       `light` fades to SUNSET_LIGHT as the sun goes down
//    surge        the electric floor shocks once a minute; stand on a safe mat
//                 (the final level: in its electric section only)
// -----------------------------------------------------------------------------
const LEVELS = [
  { name: 'GREENHOLD', theme: 'grass', seed: 1101, cols: 11, rows: 6, braid: 0.55,
    keys: 3, hearts: 2, zombies: 3, zombieSpeed: 0.42, aggro: 0, light: 6, hazardEvery: 0 },
  { name: 'SOLANA', theme: 'sand', seed: 2207, cols: 15, rows: 8, braid: 0.5,
    keys: 4, hearts: 2, zombies: 4, zombieSpeed: 0.44, aggro: 2, light: 5.5, hazardEvery: 420 },
  { name: 'BOGDEN', theme: 'mud', seed: 3301, cols: 19, rows: 10, braid: 0.5,
    keys: 5, hearts: 3, zombies: 6, zombieSpeed: 0.44, aggro: 3, light: 5, hazardEvery: 380 },
  { name: 'SAN SEACOVA', theme: 'sunset', seed: 3907, cols: 19, rows: 10, braid: 0.5,
    keys: 5, hearts: 3, zombies: 6, zombieSpeed: 0.44, aggro: 3, light: 9, hazardEvery: 380, sunset: true },
  { name: 'GRANHEIM', theme: 'stone', seed: 4423, cols: 21, rows: 11, braid: 0.5,
    keys: 5, hearts: 3, zombies: 7, zombieSpeed: 0.46, aggro: 3, light: 5, hazardEvery: 340 },
  { name: 'MAREDIA', theme: 'water', seed: 5519, cols: 23, rows: 11, braid: 0.55,
    keys: 5, hearts: 5, zombies: 7, zombieSpeed: 0.46, aggro: 4, light: 4.5, hazardEvery: 420 },
  { name: 'MORASSBURG', theme: 'jungle', seed: 8101, cols: 30, rows: 13, braid: 0.5,
    keys: 6, hearts: 6, zombies: 9, zombieSpeed: 0.48, aggro: 4, light: 5, hazardEvery: 380 },
  { name: 'NORDVALE', theme: 'ice', seed: 6607, cols: 25, rows: 12, braid: 0.55,
    keys: 5, hearts: 6, zombies: 8, zombieSpeed: 0.48, aggro: 4, light: 5, hazardEvery: 380 },
  { name: 'PYRRHOS', theme: 'fire', seed: 7703, cols: 27, rows: 12, braid: 0.55,
    keys: 6, hearts: 6, zombies: 9, zombieSpeed: 0.48, aggro: 4, light: 5, hazardEvery: 400 },
  { name: 'DARKOVIA', theme: 'castle', seed: 7109, cols: 24, rows: 12, braid: 0.55,
    keys: 5, hearts: 5, zombies: 8, zombieSpeed: 0.47, aggro: 4, light: 5, hazardEvery: 390 },
  { name: 'LUMINA', theme: 'city', seed: 8407, cols: 30, rows: 13, braid: 0.5,
    keys: 6, hearts: 6, zombies: 9, zombieSpeed: 0.5, aggro: 4, light: 5, hazardEvery: 400, secret: 'train' },
  { name: 'AERIA', theme: 'wind', seed: 8821, cols: 28, rows: 13, braid: 0.45,
    keys: 6, hearts: 6, zombies: 9, zombieSpeed: 0.5, aggro: 4, light: 5, hazardEvery: 400, jets: 16, secret: 'jets' },
  { name: 'VOLTHEIM', theme: 'electric', seed: 9907, cols: 30, rows: 13, braid: 0.5,
    keys: 6, hearts: 6, zombies: 10, zombieSpeed: 0.5, aggro: 5, light: 4.5, hazardEvery: 320, doors: 2, surge: true },
  { name: 'LUNARIS SPACE STATION', theme: 'space', seed: 10103, cols: 30, rows: 13, braid: 0.5,
    keys: 6, hearts: 6, zombies: 9, zombieSpeed: 0.5, aggro: 4, light: 5, hazardEvery: 260, secret: 'portals', portals: 4 },
  { name: 'WORLD UNITED COUNCIL', theme: 'lab', seed: 10501, final: true, braid: 0.5,
    keys: 14, hearts: 17, zombieSpeed: 0.46, aggro: 4, light: 5, hazardEvery: 380, jets: 4, portals: 1, surge: true },
];

// The final level is a chain of themed zones joined by tunnels, ending in the
// lab: one open room, locked until you have every key (one in each other
// zone). Inside the wind zone only the wind jets cross from one half to the
// other, the electric zone's second half is behind a door with a switch, and a
// train runs through the city zone. Zones sit on a grid of blocks (bx, by);
// each is blockCols x blockRows maze cells with a gap the tunnels run through.
const FINAL_LAYOUT = {
  blockCols: 8, blockRows: 5, gap: 2,
  zones: [
    { theme: 'grass',    bx: 0, by: 0, zombies: 1 },
    { theme: 'sand',     bx: 1, by: 0, zombies: 1 },
    { theme: 'mud',      bx: 2, by: 0, zombies: 2 },
    { theme: 'sunset',   bx: 3, by: 0, zombies: 1 },
    { theme: 'stone',    bx: 4, by: 0, zombies: 1 },
    { theme: 'water',    bx: 4, by: 1, zombies: 2 },
    { theme: 'jungle',   bx: 3, by: 1, zombies: 2 },
    { theme: 'ice',      bx: 2, by: 1, zombies: 2 },
    { theme: 'fire',     bx: 1, by: 1, zombies: 2 },
    { theme: 'castle',   bx: 0, by: 1, zombies: 2 },
    { theme: 'city',     bx: 0, by: 2, zombies: 2 },
    { theme: 'wind',     bx: 1, by: 2, zombies: 2 },
    { theme: 'electric', bx: 2, by: 2, zombies: 2 },
    { theme: 'space',    bx: 3, by: 2, zombies: 4 }, // these come for you once you're in the lab
    { theme: 'lab',      bx: 4, by: 2, zombies: 0, cols: 6, rows: 4 },
  ],
};
