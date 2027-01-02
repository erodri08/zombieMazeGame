'use strict';
// The tuning numbers: speeds, timings, damage and so on, plus the shared UI colours.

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
const INVIS_COOLDOWN_STEP = 90;   // ...and 1.5 seconds less for each level after the first...
const INVIS_FAST_LEVEL   = 6;     // ...and from this level on (the water one)...
const INVIS_FAST_BONUS   = 750;   // ...another 12.5 seconds less: 40 seconds there, 26.5 by the last level
const DEAD_END_CHANCE    = 0.5;   // how often a wandering zombie that comes to a dead end goes in
const KEY_SIGHT          = 7;     // keys are hidden from view from this far away (tiles)
const KEY_SPREAD         = 24;    // keys this far apart (tiles) are as spread out as they need to be
const ITEM_APART         = 9;     // two keys, or two hearts, shouldn't be closer than this
const HEART_BY_KEY       = 6;     // a good place for a heart is this many steps from a key...
const HEART_FAR          = 20;    // ...and being further than this from one makes no difference
const HEART_PULL         = 0.2;   // how much that matters next to being in the middle of its patch
const CORNER_PAUSE       = 24;    // frames a zombie stops at a corner before turning it, so you can see it coming
const ZOMBIE_SPACE       = 14;    // wandering zombies steer away from others within this many tiles
const ZOMBIE_ROOM        = 30;    // they never start in a walled-off corner with fewer tiles than this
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
  laser:    { range: 5, reload: 120, speed: 2.8 },
  rubble:   { range: 5, reload: 120, speed: 2.2 }, // city zombies
};
const FIRE_EVERY     = 300;   // frames between new fires (volcano)
const FIRE_MAX       = 6;
const FIRE_EVERY_FINAL = 660; // the final level's fire section is small, so it has fewer...
const FIRE_MAX_FINAL = 2;
const FIRE_WELCOME   = 1;     // ...but this many flare up as you enter it
const FIRE_FRAMES    = 480;   // a fire burns for 8 seconds
const JET_FLIGHT     = 40;    // frames spent flying over a hedge
const JET_ON         = [300, 720]; // each wind jet blows for 5 to 12 seconds, at random...
const JET_OFF        = [120, 360]; // ...then rests for 2 to 6
// Surges cost you a heart unless you're on a safe tile, by the theme's `surge`: frames from one
// to the next, of warning before it hits, and that it lasts; and the most steps to a safe tile.
const SURGES = {
  shock: { every: 3600, warn: 180, frames: 60, spacing: 3 },  // electric floor; safe on the mats
  storm: { every: 2700, warn: 210, frames: 120, spacing: 5 }, // windstorm; safe under the shelters
};
const SURGE_FIRST_FINAL = 1200; // in the final level's sections, the first comes after 20 seconds
const RAIN_EVERY     = 2700;  // jungle: a rainstorm starts every 45 seconds...
const RAIN_FRAMES    = 900;   // ...and lasts 15
const RAIN_SLOW      = 0.6;   // your speed in the rain
const RAIN_PATTER    = 40;    // frames of droplets queued at a time
const RAIN_CALM      = 180;   // the snake stays away until 3 seconds after a storm
const PORTAL_ON      = 480;   // space: portals open for 8 seconds...
const PORTAL_OFF     = 240;   // ...then close for 4 (each pair keeps its own timing)
const PORTAL_APART   = 24;    // tiles between the two ends of a pair, at least
const METEOR_EVERY   = 4500;  // space: a meteor shower ends every 75 seconds...
const METEOR_FRAMES  = 360;   // ...after lasting 6
const METEOR_GAP     = [12, 50]; // frames between asteroids during a shower, at random
const METEOR_CALM    = 180;   // the alien stays away until 3 seconds after a shower
const GHOST_CHANCE   = 0.06;  // castle: how often a ghost goes through a wall rather than along the corridor
// Blackouts: the castle's hauntings and the space level's eclipses
const BLACKOUT_FIRST       = 1200; // the first comes after 20 seconds...
const BLACKOUT_FIRST_FINAL = 420;  // ...(7 seconds in the final level)...
const BLACKOUT_EVERY       = 2700; // ...then at least 45 seconds after the last one ended...
const BLACKOUT_FRAMES      = { haunting: 360, eclipse: 600 }; // ...and your flashlight is out for 6 or 10 seconds
const BLACKOUT_LIGHT       = 2.6;  // how far you can see without it (tiles)
const SUNSET_FRAMES  = 10800; // beach: the sun takes 3 minutes to set...
const SUNSET_LIGHT   = 3.5;   // ...leaving you only this much light (tiles)
const ASTEROID_WARN  = 50;    // frames of warning before an asteroid sweeps in
const ASTEROID_SPEED = 1.9;
const TRAIN_SPEED    = 1.6;   // city: px per frame
const TRAIN_CARS     = 3;
const TRAIN_WAIT     = 300;   // frames between trips across the map
const TRAIN_WARN     = 120;   // each lamp along the track starts flashing 2 seconds before it gets there
const TRAIN_BELL     = 2;     // you hear the warning beeps this close to a flashing lamp (tiles)...
const TRAIN_BEEPS    = 54;    // ...over and over, this many frames apart
const TRAIN_LOUD     = 3;     // its sounds are at full volume this close (tiles)...
const TRAIN_HEARD    = 20;    // ...and fade to nothing this far away
const TRAIN_CHUG     = 40;    // frames between the chugs of its wheels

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
  electric: '#f0ff40',
};
