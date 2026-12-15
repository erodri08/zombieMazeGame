'use strict';
// =============================================================================
//  Level: the tile grid for one stage plus everything placed in it (gates,
//  keys, hearts, cure, zombie spawn points) and the player's progress there.
//  A Level object lives for the whole run, so collected items and explored
//  areas are remembered when you come back through on the return trip.
// =============================================================================
class Level {
  constructor(index) {
    const cfg = LEVELS[index];
    this.index = index;
    this.cfg = cfg;
    this.theme = THEMES[cfg.theme];
    this.tileset = cfg.theme;

    const rng = new Rng(cfg.seed);
    const maze = generateMaze(cfg.cols, cfg.rows, rng, cfg.braid);
    this.w = maze.w;
    this.h = maze.h;
    this.grid = maze.tiles;

    // Gates sit in the outer wall. You come in on the left and leave on the right.
    this.entry = { x: 0, y: Math.floor(cfg.rows / 2) * 2 + 1, open: false };
    this.exit = cfg.final ? null : { x: this.w - 1, y: rng.int(cfg.rows) * 2 + 1, open: false };
    this.grid[this.entry.y * this.w] = FLOOR;
    if (this.exit) this.grid[this.exit.y * this.w + this.exit.x] = FLOOR;

    this.explored = new Uint8Array(this.w * this.h);
    this.floorVariant = new Uint8Array(this.w * this.h).map(() => rng.int(4));

    this.placeThings(rng);
  }

  // ------------------------------------------------------------ placement ----
  placeThings(rng) {
    const cfg = this.cfg;
    const dist = this.distanceField(1, this.entry.y);
    const cells = [];
    for (let y = 1; y < this.h; y += 2) {
      for (let x = 1; x < this.w; x += 2) {
        const d = dist[y * this.w + x];
        if (d < 0) continue;
        const exits = DIRS.filter((dir) => this.grid[(y + dir.y) * this.w + x + dir.x] === FLOOR).length;
        cells.push({ x, y, d, deadEnd: exits === 1 });
      }
    }

    const reserved = [{ x: 1, y: this.entry.y }];
    if (this.exit) reserved.push({ x: this.exit.x - 1, y: this.exit.y });

    // Items like dead ends: you have to go and look for them.
    const deadEnds = cells.filter((c) => c.deadEnd && c.d >= 6);
    const anyFar = cells.filter((c) => c.d >= 6);

    if (cfg.final) {
      const farthest = cells.reduce((a, b) => (b.d > a.d ? b : a));
      this.cure = { x: farthest.x, y: farthest.y, taken: false };
      reserved.push(farthest);
    } else {
      this.cure = null;
    }

    this.keys = spreadPick(deadEnds.length >= cfg.keys ? deadEnds : anyFar, cfg.keys, reserved, rng)
      .map((c) => ({ x: c.x, y: c.y, taken: false }));
    this.hearts = spreadPick(deadEnds.concat(anyFar), cfg.hearts, reserved, rng)
      .map((c) => ({ x: c.x, y: c.y, taken: false }));

    // Zombies start well away from the entrance. On the final level the first
    // spawn is the farthest point (next to the cure) and belongs to the chaser.
    const total = cfg.zombies + (cfg.chasers || 0);
    const spawnPool = cells.filter((c) => c.d >= 8);
    this.zombieSpawns = spreadPick(spawnPool, total, [{ x: 1, y: this.entry.y }], rng)
      .map((c, i) => ({ x: c.x, y: c.y, chaser: i < (cfg.chasers || 0) }));
    this.healed = this.zombieSpawns.map(() => false);
  }

  // --------------------------------------------------------------- queries ----
  inBounds(tx, ty) { return tx >= 0 && ty >= 0 && tx < this.w && ty < this.h; }
  isWallTile(tx, ty) { return !this.inBounds(tx, ty) || this.grid[ty * this.w + tx] === WALL; }

  gateAt(tx, ty) {
    if (this.entry.x === tx && this.entry.y === ty) return this.entry;
    if (this.exit && this.exit.x === tx && this.exit.y === ty) return this.exit;
    return null;
  }

  blocksPlayer(tx, ty) {
    if (this.isWallTile(tx, ty)) return true;
    const gate = this.gateAt(tx, ty);
    return gate ? !gate.open : false;
  }

  /** Zombies never leave their level, so gates always block them. */
  blocksZombie(tx, ty) {
    return this.isWallTile(tx, ty) || this.gateAt(tx, ty) !== null;
  }

  /**
   * The player is standing on (tx, ty): remember that tile, plus the walls
   * and gates around it so the minimap shows the corridor's shape. Tiles you only saw
   * with the flashlight are not remembered.
   */
  visit(tx, ty) {
    if (!this.inBounds(tx, ty)) return;
    this.explored[ty * this.w + tx] = 1;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = tx + dx, ny = ty + dy;
        if (this.inBounds(nx, ny) && (this.isWallTile(nx, ny) || this.gateAt(nx, ny))) {
          this.explored[ny * this.w + nx] = 1;
        }
      }
    }
  }

  keysLeft() { return this.keys.filter((k) => !k.taken).length; }

  /** Breadth-first walking distance (in tiles) from (sx,sy) to every tile. */
  distanceField(sx, sy) {
    const dist = new Int16Array(this.w * this.h).fill(-1);
    if (this.blocksZombie(sx, sy)) return dist;
    const queue = new Int32Array(this.w * this.h);
    let head = 0, tail = 0;
    dist[sy * this.w + sx] = 0;
    queue[tail++] = sy * this.w + sx;
    while (head < tail) {
      const i = queue[head++];
      const x = i % this.w, y = (i / this.w) | 0;
      for (const d of DIRS) {
        const nx = x + d.x, ny = y + d.y;
        if (this.blocksZombie(nx, ny)) continue;
        const ni = ny * this.w + nx;
        if (dist[ni] !== -1) continue;
        dist[ni] = dist[i] + 1;
        queue[tail++] = ni;
      }
    }
    return dist;
  }

  /** True if no wall tile lies strictly between the two tiles (Bresenham). */
  lineOfSight(x0, y0, x1, y1) {
    let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0, y = y0;
    while (x !== x1 || y !== y1) {
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
      if ((x !== x1 || y !== y1) && this.isWallTile(x, y)) return false;
    }
    return true;
  }
}

/**
 * Pick `count` cells from `candidates`, farthest-first, keeping them spread
 * out. The required spacing relaxes until enough cells are found. Picked
 * cells are appended to `taken` so later picks avoid them too.
 */
function spreadPick(candidates, count, taken, rng) {
  const pool = rng.shuffle(candidates.slice()).sort((a, b) => b.d - a.d);
  const picked = [];
  for (let spacing = 14; spacing >= 0 && picked.length < count; spacing -= 2) {
    for (const c of pool) {
      if (picked.length >= count) break;
      if (picked.includes(c)) continue;
      const clear = taken.concat(picked).every((o) => Math.abs(o.x - c.x) + Math.abs(o.y - c.y) >= Math.max(spacing, 1));
      if (clear) picked.push(c);
    }
  }
  taken.push(...picked);
  return picked;
}
