'use strict';
// =============================================================================
//  Level: the tile grid for one attempt at a level, plus everything placed in
//  it (gates, keys, hearts, cure, zombie spawns, doors and switches, wind jets,
//  floor decorations) and which tiles the player has walked on.
//
//  Every tile belongs to a zone. Normal levels have one zone; the final level
//  has one per theme, and each zone's tiles, zombies and hazards follow its
//  theme.
// =============================================================================
class Level {
  constructor(index) {
    const cfg = LEVELS[index];
    this.index = index;
    this.cfg = cfg;
    const rng = new Rng(cfg.seed);
    if (cfg.final) this.buildFinal(rng);
    else this.buildStandard(rng);

    this.explored = new Uint8Array(this.w * this.h);
    this.placeThings(rng);
    this.placeJets(rng);
    this.placeDecor(rng);
  }

  // ------------------------------------------------------------- layouts ----
  buildStandard(rng) {
    const cfg = this.cfg;
    const maze = generateMaze(cfg.cols, cfg.rows, rng, cfg.braid);
    this.w = maze.w;
    this.h = maze.h;
    this.grid = maze.tiles;
    this.cols = cfg.cols;
    this.rows = cfg.rows;

    // Gates sit in the outer wall. You come in on the left and leave on the right.
    this.entry = { x: 0, y: Math.floor(cfg.rows / 2) * 2 + 1 };
    this.exit = { x: this.w - 1, y: rng.int(cfg.rows) * 2 + 1, open: false };
    this.grid[this.entry.y * this.w] = FLOOR;
    this.grid[this.exit.y * this.w + this.exit.x] = FLOOR;
    this.floorVariant = new Uint8Array(this.w * this.h).map(() => rng.int(4));

    this.zones = [{ theme: cfg.theme }];
    this.zone = new Uint8Array(this.w * this.h);
    this.doors = [];
    if (cfg.doors) this.addDoors(rng);
  }

  /**
   * Split the maze into vertical sections with a solid wall between them and
   * a single locked door through each wall. A switch somewhere in the section
   * before each door opens it.
   */
  addDoors(rng) {
    const { cols, rows, w } = this;
    const n = this.cfg.doors;
    const sectionOf = (cx) => Math.min(n, Math.floor((cx * (n + 1)) / cols));
    for (let s = 1; s <= n; s++) {
      const c = [...Array(cols).keys()].find((cx) => sectionOf(cx) === s);
      for (let cy = 0; cy < rows; cy++) this.grid[(cy * 2 + 1) * w + c * 2] = WALL;
      const row = 1 + rng.int(rows - 2);
      this.grid[(row * 2 + 1) * w + c * 2] = FLOOR;
      this.doors.push({ x: c * 2, y: row * 2 + 1, open: false, section: s, switch: null });
    }
    for (let s = 0; s <= n; s++) connectCells(this.grid, w, cols, rows, (cx) => sectionOf(cx) === s, rng);
    this.sectionOf = sectionOf;
  }

  /** The final level: themed zones of maze joined in a chain by tunnels. */
  buildFinal(rng) {
    const L = FINAL_LAYOUT;
    const zones = L.zones.map((z, i) => {
      const cols = z.cols || L.blockCols, rows = z.rows || L.blockRows;
      return Object.assign({}, z, {
        index: i, cols, rows,
        x0: z.bx * (L.blockCols + L.gap),
        y0: z.by * (L.blockRows + L.gap) + Math.floor((L.blockRows - rows) / 2),
      });
    });
    const cols = Math.max(...zones.map((z) => z.x0 + z.cols));
    const rows = Math.max(...zones.map((z) => z.y0 + z.rows));
    const zoneCell = new Int8Array(cols * rows).fill(-1);
    const setCell = (cx, cy, zi) => { zoneCell[cy * cols + cx] = zi; };

    // Blocks, with their corners worn away so they read as caverns, not boxes.
    for (const z of zones) {
      const trim = [rng.int(3), rng.int(3), rng.int(3), rng.int(3)];
      for (let cy = z.y0; cy < z.y0 + z.rows; cy++) {
        for (let cx = z.x0; cx < z.x0 + z.cols; cx++) {
          const dx = Math.min(cx - z.x0, z.x0 + z.cols - 1 - cx);
          const dy = Math.min(cy - z.y0, z.y0 + z.rows - 1 - cy);
          const corner = (cx < z.x0 + z.cols / 2 ? 0 : 1) + (cy < z.y0 + z.rows / 2 ? 0 : 2);
          if (z.theme !== 'lab' && dx + dy < trim[corner]) continue;
          setCell(cx, cy, z.index);
        }
      }
    }
    // Tunnels: one per pair of neighbouring zones, half owned by each.
    for (let i = 0; i + 1 < zones.length; i++) {
      const a = zones[i], b = zones[i + 1];
      if (a.by === b.by) {
        const [left, right] = a.bx < b.bx ? [a, b] : [b, a];
        const lo = Math.max(left.y0, right.y0) + 1;
        const hi = Math.min(left.y0 + left.rows, right.y0 + right.rows) - 2;
        const r = lo + rng.int(hi - lo + 1);
        for (let cx = left.x0 + left.cols - 1; cx <= right.x0; cx++) {
          setCell(cx, r, cx < left.x0 + left.cols + L.gap / 2 ? left.index : right.index);
        }
      } else {
        const [top, bottom] = a.by < b.by ? [a, b] : [b, a];
        const lo = Math.max(top.x0, bottom.x0) + 1;
        const hi = Math.min(top.x0 + top.cols, bottom.x0 + bottom.cols) - 2;
        const c = lo + rng.int(hi - lo + 1);
        for (let cy = top.y0 + top.rows - 1; cy <= bottom.y0; cy++) {
          setCell(c, cy, cy < top.y0 + top.rows + L.gap / 2 ? top.index : bottom.index);
        }
      }
    }
    const first = zones[0];
    const entryRow = first.y0 + Math.floor(first.rows / 2);
    setCell(first.x0, entryRow, first.index);

    const maze = generateMaze(cols, rows, rng, this.cfg.braid, (cx, cy) => zoneCell[cy * cols + cx] >= 0);
    this.w = maze.w;
    this.h = maze.h;
    this.grid = maze.tiles;
    this.cols = cols;
    this.rows = rows;
    this.entry = { x: 0, y: entryRow * 2 + 1 };
    this.exit = null;
    this.grid[this.entry.y * this.w] = FLOOR;
    this.floorVariant = new Uint8Array(this.w * this.h).map(() => rng.int(4));
    this.doors = [];
    this.zones = zones;

    // Each cell's tile and the walls around it take the cell's zone; any
    // solid rock left over takes the zone of the nearest tile that has one.
    const NONE = 255;
    const zone = (this.zone = new Uint8Array(this.w * this.h).fill(NONE));
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        const zi = zoneCell[cy * cols + cx];
        if (zi < 0) continue;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const i = (cy * 2 + 1 + dy) * this.w + cx * 2 + 1 + dx;
            if (zone[i] === NONE || (dx === 0 && dy === 0)) zone[i] = zi;
          }
        }
      }
    }
    let frontier = [];
    for (let i = 0; i < zone.length; i++) if (zone[i] !== NONE) frontier.push(i);
    while (frontier.length) {
      const next = [];
      for (const i of frontier) {
        const x = i % this.w, y = (i / this.w) | 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy;
            if (!this.inBounds(nx, ny) || zone[ny * this.w + nx] !== NONE) continue;
            zone[ny * this.w + nx] = zone[i];
            next.push(ny * this.w + nx);
          }
        }
      }
      frontier = next;
    }
  }

  // ------------------------------------------------------------ placement ----
  placeThings(rng) {
    const cfg = this.cfg;
    this.placing = true; // doors count as open while we lay things out
    const dist = this.distanceField(1, this.entry.y);
    const cells = [];
    for (let y = 1; y < this.h; y += 2) {
      for (let x = 1; x < this.w; x += 2) {
        const d = dist[y * this.w + x];
        if (d < 0) continue;
        const exits = DIRS.filter((dir) => this.grid[(y + dir.y) * this.w + x + dir.x] === FLOOR).length;
        cells.push({ x, y, d, deadEnd: exits === 1, zone: this.zone[y * this.w + x] });
      }
    }

    const reserved = [{ x: 1, y: this.entry.y }];
    if (this.exit) reserved.push({ x: this.exit.x - 1, y: this.exit.y });
    this.placeSwitches(cells, reserved);
    this.placing = false;

    const deadEnds = cells.filter((c) => c.deadEnd && c.d >= 6);
    const anyFar = cells.filter((c) => c.d >= 6);

    this.cure = null;
    this.keys = [];
    if (cfg.final) {
      // The cure waits at the far end of the lab: the last place you reach.
      const lab = this.zones.length - 1;
      const farthest = cells.filter((c) => c.zone === lab).reduce((a, b) => (b.d > a.d ? b : a));
      this.cure = { x: farthest.x, y: farthest.y, taken: false };
      reserved.push(farthest);
    } else {
      this.keys = spreadPick(deadEnds.length >= cfg.keys ? deadEnds : anyFar, cfg.keys, reserved, rng)
        .map((c) => ({ x: c.x, y: c.y, taken: false }));
    }
    this.hearts = spreadPick(deadEnds.concat(anyFar), cfg.hearts, reserved, rng)
      .map((c) => ({ x: c.x, y: c.y, taken: false }));

    // Zombies start well away from the entrance, each in its own zone.
    const start = [{ x: 1, y: this.entry.y }];
    if (cfg.final) {
      this.zombieSpawns = [];
      this.zones.forEach((z, zi) => {
        const pool = cells.filter((c) => c.zone === zi && c.d >= 8);
        for (const c of spreadPick(pool, z.zombies, start, rng)) this.zombieSpawns.push({ x: c.x, y: c.y, zone: zi });
      });
    } else {
      this.zombieSpawns = spreadPick(cells.filter((c) => c.d >= 8), cfg.zombies, start, rng)
        .map((c) => ({ x: c.x, y: c.y, zone: 0 }));
    }
  }

  /** Each door's switch goes in the section before it, far from the door. */
  placeSwitches(cells, reserved) {
    for (const door of this.doors) {
      const fromDoor = this.distanceField(door.x - 1, door.y);
      const pool = cells.filter((c) => this.sectionOf((c.x - 1) / 2) === door.section - 1 && fromDoor[c.y * this.w + c.x] >= 0);
      const score = (c) => fromDoor[c.y * this.w + c.x] + (c.deadEnd ? 20 : 0);
      const cell = pool.reduce((a, b) => (score(b) > score(a) ? b : a));
      const dir = [DIRS[0], DIRS[3], DIRS[1], DIRS[2]].find((d) => this.isWallTile(cell.x + d.x, cell.y + d.y));
      door.switch = { x: cell.x + dir.x, y: cell.y + dir.y, fx: cell.x, fy: cell.y, on: false };
      reserved.push(cell);
    }
  }

  /**
   * Wind jets: a vent in a wall that blows anyone standing in front of it
   * over the wall opposite, into a part of the maze that is a long walk away.
   */
  placeJets(rng) {
    this.jets = [];
    const count = this.cfg.jets || 0;
    if (!count) return;
    const isJetZone = (tx, ty) => THEMES[this.themeNameAt(tx, ty)].jets;
    const candidates = [];
    for (let y = 1; y < this.h - 1; y++) {
      for (let x = 1; x < this.w - 1; x++) {
        if (this.isWallTile(x, y) || this.doorAt(x, y) || !isJetZone(x, y)) continue;
        for (const d of DIRS) {
          const land = { x: x + 2 * d.x, y: y + 2 * d.y };
          if (!this.isWallTile(x - d.x, y - d.y) || !this.isWallTile(x + d.x, y + d.y)) continue;
          if (!this.inBounds(land.x, land.y) || this.isWallTile(land.x, land.y) || this.doorAt(land.x, land.y)) continue;
          if (!isJetZone(land.x, land.y) || this.switchAt(x - d.x, y - d.y)) continue;
          candidates.push({ x: x - d.x, y: y - d.y, dir: d, fx: x, fy: y, tx: land.x, ty: land.y });
        }
      }
    }
    this.placing = true;
    for (const c of rng.shuffle(candidates)) {
      if (this.jets.length >= count) break;
      const clash = this.jets.some((j) =>
        Math.abs(j.fx - c.fx) + Math.abs(j.fy - c.fy) < 6 || (j.tx === c.fx && j.ty === c.fy) || (j.fx === c.tx && j.fy === c.ty));
      if (clash) continue;
      if (this.distanceField(c.fx, c.fy)[c.ty * this.w + c.tx] < 14) continue;
      this.jets.push(c);
    }
    this.placing = false;
  }

  /** Flowers, cacti, seaweed... purely for looks. */
  placeDecor(rng) {
    this.decor = new Uint8Array(this.w * this.h);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.isWallTile(x, y) || this.gateAt(x, y) || this.doorAt(x, y) || this.jetFrom(x, y)) continue;
        if (rng.chance(0.11)) this.decor[y * this.w + x] = 1 + rng.int(3);
      }
    }
  }

  // --------------------------------------------------------------- queries ----
  inBounds(tx, ty) { return tx >= 0 && ty >= 0 && tx < this.w && ty < this.h; }
  isWallTile(tx, ty) { return !this.inBounds(tx, ty) || this.grid[ty * this.w + tx] === WALL; }

  zoneAt(tx, ty) {
    const x = Math.max(0, Math.min(this.w - 1, tx)), y = Math.max(0, Math.min(this.h - 1, ty));
    return this.zone[y * this.w + x];
  }
  themeNameAt(tx, ty) { return this.zones[this.zoneAt(tx, ty)].theme; }
  themeAt(tx, ty) { return THEMES[this.themeNameAt(tx, ty)]; }

  gateAt(tx, ty) {
    if (this.entry.x === tx && this.entry.y === ty) return this.entry;
    if (this.exit && this.exit.x === tx && this.exit.y === ty) return this.exit;
    return null;
  }
  doorAt(tx, ty) { return this.doors.find((d) => d.x === tx && d.y === ty) || null; }
  switchAt(tx, ty) { return this.doors.find((d) => d.switch && d.switch.x === tx && d.switch.y === ty) || null; }
  jetAt(tx, ty) { return this.jets ? this.jets.find((j) => j.x === tx && j.y === ty) || null : null; }
  jetFrom(tx, ty) { return this.jets ? this.jets.find((j) => j.fx === tx && j.fy === ty) || null : null; }

  /** The entry gate is always shut behind you; the exit opens with the keys. */
  blocksPlayer(tx, ty) {
    if (this.isWallTile(tx, ty)) return true;
    const gate = this.gateAt(tx, ty);
    if (gate) return !gate.open;
    const door = this.doorAt(tx, ty);
    return door ? !door.open : false;
  }

  /** Zombies never leave the level. Pass a zone to keep them inside it too. */
  blocksZombie(tx, ty, zone = -1) {
    if (this.isWallTile(tx, ty) || this.gateAt(tx, ty)) return true;
    const door = this.doorAt(tx, ty);
    if (door && !door.open && !this.placing) return true;
    return zone >= 0 && this.zone[ty * this.w + tx] !== zone;
  }

  /**
   * The player is standing on (tx, ty): remember that tile, plus the walls,
   * gates and doors around it so the minimap shows the corridor's shape.
   * Tiles you only saw with the flashlight are not remembered.
   */
  visit(tx, ty) {
    if (!this.inBounds(tx, ty)) return;
    this.explored[ty * this.w + tx] = 1;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = tx + dx, ny = ty + dy;
        if (this.inBounds(nx, ny) && (this.isWallTile(nx, ny) || this.gateAt(nx, ny) || this.doorAt(nx, ny))) {
          this.explored[ny * this.w + nx] = 1;
        }
      }
    }
  }

  keysLeft() { return this.keys.filter((k) => !k.taken).length; }

  /** Breadth-first walking distance (in tiles) from (sx,sy) to every tile. */
  distanceField(sx, sy, zone = -1) {
    const dist = new Int16Array(this.w * this.h).fill(-1);
    if (this.blocksZombie(sx, sy, zone)) return dist;
    const queue = new Int32Array(this.w * this.h);
    let head = 0, tail = 0;
    dist[sy * this.w + sx] = 0;
    queue[tail++] = sy * this.w + sx;
    while (head < tail) {
      const i = queue[head++];
      const x = i % this.w, y = (i / this.w) | 0;
      for (const d of DIRS) {
        const nx = x + d.x, ny = y + d.y;
        if (this.blocksZombie(nx, ny, zone)) continue;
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
