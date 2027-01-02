'use strict';
// Levels. Mazes come from a fixed seed, so every player gets the same layout
// and every level is guaranteed to be solvable.
//    cols/rows    maze size in cells (tiles = cells * 2 + 1)
//    braid        0..1, chance to knock out a dead end (more loops = easier)
//    light        flashlight radius in tiles
//    aggro        how many tiles away a zombie notices you (0 = never)
//    hazardEvery  frames between bursts of falling hazards (0 = none)
//    jets         wind jets to place      doors   locked sections (switches)
//    secret       a walled-off area with a key and a heart, reached only by
//                 'jets', 'portals' or 'train' (which also lays the track)
//    portals      share of the dead ends that get a portal
//    sunset       `light` fades to SUNSET_LIGHT as the sun goes down

const LEVELS = [
  { name: 'THE GARDEN', theme: 'grass', seed: 1101, cols: 11, rows: 6, braid: 0.55,
    keys: 3, hearts: 2, zombies: 3, zombieSpeed: 0.42, aggro: 0, light: 6, hazardEvery: 0 },
  { name: 'DESERTED', theme: 'sand', seed: 2207, cols: 15, rows: 8, braid: 0.5,
    keys: 4, hearts: 2, zombies: 4, zombieSpeed: 0.44, aggro: 2, light: 5.5, hazardEvery: 420 },
  { name: 'THE MUDFLATS', theme: 'mud', seed: 3301, cols: 19, rows: 10, braid: 0.5,
    keys: 5, hearts: 3, zombies: 6, zombieSpeed: 0.44, aggro: 3, light: 5, hazardEvery: 380 },
  { name: 'SUNSET BEACH', theme: 'sunset', seed: 3907, cols: 19, rows: 10, braid: 0.5,
    keys: 5, hearts: 3, zombies: 6, zombieSpeed: 0.44, aggro: 3, light: 9, hazardEvery: 380, sunset: true },
  { name: 'CAVING IN', theme: 'stone', seed: 4423, cols: 21, rows: 11, braid: 0.5,
    keys: 5, hearts: 3, zombies: 7, zombieSpeed: 0.46, aggro: 3, light: 5, hazardEvery: 340 },
  { name: 'DROWNED', theme: 'water', seed: 5519, cols: 23, rows: 11, braid: 0.55,
    keys: 5, hearts: 5, zombies: 7, zombieSpeed: 0.46, aggro: 4, light: 4.5, hazardEvery: 420 },
  { name: 'JUNGLE', theme: 'jungle', seed: 8101, cols: 30, rows: 13, braid: 0.5,
    keys: 6, hearts: 6, zombies: 9, zombieSpeed: 0.48, aggro: 4, light: 5, hazardEvery: 380 },
  { name: 'FROSTY', theme: 'ice', seed: 6607, cols: 25, rows: 12, braid: 0.55,
    keys: 5, hearts: 6, zombies: 8, zombieSpeed: 0.48, aggro: 4, light: 5, hazardEvery: 380 },
  { name: 'VOLCANIC', theme: 'fire', seed: 7703, cols: 27, rows: 12, braid: 0.55,
    keys: 6, hearts: 6, zombies: 9, zombieSpeed: 0.48, aggro: 4, light: 5, hazardEvery: 400 },
  { name: 'HAUNTED CASTLE', theme: 'castle', seed: 7109, cols: 24, rows: 12, braid: 0.55,
    keys: 5, hearts: 7, zombies: 8, zombieSpeed: 0.47, aggro: 4, light: 5, hazardEvery: 390 },
  { name: 'NEON CITY', theme: 'city', seed: 8407, cols: 30, rows: 13, braid: 0.5,
    keys: 6, hearts: 8, zombies: 9, zombieSpeed: 0.5, aggro: 4, light: 5, hazardEvery: 400, secret: 'train' },
  { name: 'IN THE CLOUDS', theme: 'wind', seed: 8821, cols: 28, rows: 13, braid: 0.45,
    keys: 6, hearts: 8, zombies: 9, zombieSpeed: 0.5, aggro: 4, light: 5, hazardEvery: 400, jets: 24, secret: 'jets' },
  { name: 'ELECTRIC', theme: 'electric', seed: 9907, cols: 30, rows: 13, braid: 0.5,
    keys: 6, hearts: 8, zombies: 9, zombieSpeed: 0.5, aggro: 4, light: 5, hazardEvery: 380, doors: 2 },
  { name: 'EXTRA-TERRESTRIAL', theme: 'space', seed: 10103, cols: 30, rows: 13, braid: 0.5,
    keys: 6, hearts: 11, zombies: 7, zombieSpeed: 0.5, aggro: 4, light: 5, hazardEvery: 260, secret: 'portals', portals: 0.6 },
  { name: 'ABANDONED LABORATORY', theme: 'lab', seed: 10501, final: true, braid: 0.5,
    keys: 15, hearts: 29, zombieSpeed: 0.46, aggro: 4, light: 5, hazardEvery: 380, jets: 4 },
];

// The final level is a chain of themed zones joined by tunnels, ending in the
// lab: a maze of its own, then the room with the cure machine. That's one open
// room, locked until you have every key (one in each other zone). Inside the wind zone only the wind jets cross from one half to the
// other, the electric zone's second half is behind a door with a switch, a train
// runs through the city zone, and only a portal crosses the space zone. Its far
// side has that zone's key, one zombie, and the way to the lab. Zones sit on a grid of blocks (bx, by);
// each is blockCols x blockRows maze cells with a gap the tunnels run through (`shift`: extra gap before it).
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
    { theme: 'space',    bx: 3, by: 2, zombies: 3 }, // one is across the portal
    { theme: 'lab',      bx: 4, by: 2, zombies: 2 }, // they come for you once you're in the machine's room
    { theme: 'lab',      bx: 5, by: 2, zombies: 0, cols: 6, rows: 4, shift: 2 }, // the machine's room
  ],
};
