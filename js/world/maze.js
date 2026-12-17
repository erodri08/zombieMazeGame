'use strict';
// =============================================================================
//  Seeded random numbers + maze generation.
// =============================================================================

/** Small, fast, seedable PRNG (mulberry32). */
class Rng {
  constructor(seed) {
    this.state = seed >>> 0;
  }
  float() {
    let t = (this.state = (this.state + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n) { return Math.floor(this.float() * n); }
  range(a, b) { return a + this.float() * (b - a); }
  chance(p) { return this.float() < p; }
  pick(list) { return list[this.int(list.length)]; }
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
}

const FLOOR = 0;
const WALL = 1;
const DIRS = [
  { x: 0, y: -1 }, // up
  { x: 1, y: 0 },  // right
  { x: 0, y: 1 },  // down
  { x: -1, y: 0 }, // left
];

/**
 * Carve a maze with an iterative recursive-backtracker, then "braid" it by
 * removing some dead ends so there are loops to escape zombies through.
 * Returns a tile grid of (cols*2+1) x (rows*2+1); cell (cx,cy) sits at tile
 * (cx*2+1, cy*2+1). An optional `mask(cx, cy)` limits which cells exist, so
 * the maze can take any shape; cells outside it stay solid wall.
 */
function generateMaze(cols, rows, rng, braid, mask = null) {
  const w = cols * 2 + 1;
  const h = rows * 2 + 1;
  const tiles = new Uint8Array(w * h).fill(WALL);
  const open = (x, y) => { tiles[y * w + x] = FLOOR; };
  const isOpen = (x, y) => tiles[y * w + x] === FLOOR;
  const inCells = (cx, cy) => cx >= 0 && cy >= 0 && cx < cols && cy < rows && (!mask || mask(cx, cy));

  const visited = new Uint8Array(cols * rows);
  let start;
  if (mask) {
    const cells = [];
    for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) if (mask(cx, cy)) cells.push({ x: cx, y: cy });
    start = rng.pick(cells);
  } else {
    start = { x: rng.int(cols), y: rng.int(rows) };
  }
  const stack = [start];
  visited[start.y * cols + start.x] = 1;
  open(start.x * 2 + 1, start.y * 2 + 1);

  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = cur.x + d.x, ny = cur.y + d.y;
      return inCells(nx, ny) && !visited[ny * cols + nx];
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const d = rng.pick(options);
    const nx = cur.x + d.x, ny = cur.y + d.y;
    open(cur.x * 2 + 1 + d.x, cur.y * 2 + 1 + d.y);
    open(nx * 2 + 1, ny * 2 + 1);
    visited[ny * cols + nx] = 1;
    stack.push({ x: nx, y: ny });
  }

  // Braid: knock through some dead ends.
  const exits = (cx, cy) => DIRS.filter((d) => isOpen(cx * 2 + 1 + d.x, cy * 2 + 1 + d.y)).length;
  const order = [];
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) if (inCells(cx, cy)) order.push({ x: cx, y: cy });
  rng.shuffle(order);
  for (const c of order) {
    if (exits(c.x, c.y) !== 1 || !rng.chance(braid)) continue;
    const walls = DIRS.filter((d) => inCells(c.x + d.x, c.y + d.y) && !isOpen(c.x * 2 + 1 + d.x, c.y * 2 + 1 + d.y));
    if (!walls.length) continue;
    // Prefer joining two dead ends together: removes both in one go.
    const deadNeighbours = walls.filter((d) => exits(c.x + d.x, c.y + d.y) === 1);
    const d = rng.pick(deadNeighbours.length ? deadNeighbours : walls);
    open(c.x * 2 + 1 + d.x, c.y * 2 + 1 + d.y);
  }

  return { w, h, tiles };
}

/**
 * Make sure every cell for which `inGroup(cx, cy)` is true can reach every
 * other one without leaving the group, knocking through walls where needed.
 * Used after walling off a section so the section is still one piece.
 * `keepShut`: wall tiles (as indexes) that must not be knocked through.
 */
function connectCells(tiles, w, cols, rows, inGroup, rng, keepShut = []) {
  const cellOpen = (cx, cy, d) => tiles[(cy * 2 + 1 + d.y) * w + cx * 2 + 1 + d.x] === FLOOR;
  const members = [];
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) if (inGroup(cx, cy)) members.push({ x: cx, y: cy });
  if (!members.length) return;
  const reached = new Uint8Array(cols * rows);
  const flood = (start) => {
    const stack = [start];
    reached[start.y * cols + start.x] = 1;
    while (stack.length) {
      const c = stack.pop();
      for (const d of DIRS) {
        const nx = c.x + d.x, ny = c.y + d.y;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || !inGroup(nx, ny)) continue;
        if (reached[ny * cols + nx] || !cellOpen(c.x, c.y, d)) continue;
        reached[ny * cols + nx] = 1;
        stack.push({ x: nx, y: ny });
      }
    }
  };
  flood(members[0]);
  for (;;) {
    // Find walls between a reached cell and an unreached group neighbour.
    const joins = [];
    for (const c of members) {
      if (!reached[c.y * cols + c.x]) continue;
      for (const d of DIRS) {
        const nx = c.x + d.x, ny = c.y + d.y;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || !inGroup(nx, ny) || reached[ny * cols + nx]) continue;
        if (keepShut.includes((c.y * 2 + 1 + d.y) * w + c.x * 2 + 1 + d.x)) continue;
        joins.push({ c, d, n: { x: nx, y: ny } });
      }
    }
    if (!joins.length) return;
    const j = rng.pick(joins);
    tiles[(j.c.y * 2 + 1 + j.d.y) * w + j.c.x * 2 + 1 + j.d.x] = FLOOR;
    flood(j.n);
  }
}
