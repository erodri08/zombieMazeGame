'use strict';
// Level: the tile grid for one attempt at a level, plus everything placed in
// it (gates, keys, hearts, zombie spawns, doors and switches, wind jets,
// portals, the train line, the lab room, safe tiles, floor decorations) and
// which tiles the player has walked on.
//
// Every tile belongs to a zone. Normal levels have one zone; the final level
// has one per theme, and each zone's tiles, zombies and hazards follow its
// theme.
class Level {
  constructor(index) {
    const cfg = LEVELS[index];
    this.index = index;
    this.cfg = cfg;
    const rng = new Rng(cfg.seed);
    // Ways past walls. The layouts add the ones that walled-off areas need.
    this.jets = [];
    this.portals = [];
    this.track = null;   // the city's train line
    this.labRoom = null; // the final level's open room, with the cure machine
    if (cfg.final) this.buildFinal(rng);
    else this.buildStandard(rng);

    this.explored = new Uint8Array(this.w * this.h);
    if (cfg.portals) this.placePortals(rng);
    this.placeThings(rng);
    this.placeJets(rng);
    this.placeSafeTiles(rng);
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
    this.secret = null;
    if (cfg.doors) this.addDoors(rng);
    if (cfg.secret === 'train') this.addTrain(rng);
    else if (cfg.secret) this.addSecret(rng);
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
      // `before`: the cells the door's switch may go in (the section before it).
      this.doors.push({ x: c * 2, y: row * 2 + 1, open: false, switch: null, before: (cx) => sectionOf(cx) === s - 1 });
    }
    for (let s = 0; s <= n; s++) connectCells(this.grid, w, cols, rows, (cx) => sectionOf(cx) === s, rng);
  }

  /**
   * A block of maze walled off on every side, holding a key and a heart. In
   * the wind level a jet outside blows you in and another blows you back out;
   * in space a pair of portals does both.
   */
  addSecret(rng) {
    const { cols, rows } = this;
    const bw = 4, bh = 3;
    const cx0 = Math.floor(cols * 0.35) + rng.int(Math.max(1, Math.floor(cols * 0.3) - bw));
    const cy0 = 1 + rng.int(rows - bh - 1);
    const inside = (cx, cy) => cx >= cx0 && cx < cx0 + bw && cy >= cy0 && cy < cy0 + bh;
    const outside = (cx, cy) => !inside(cx, cy);
    this.divide(inside, outside, rng);
    this.secret = inside;
    if (this.cfg.secret === 'portals') return; // see placePortals
    const into = this.crossingJet(rng, outside, inside);
    this.jets.push(into);
    // Leave from the other side of the area, as far as possible from the way in.
    this.jets.push(this.crossingJet(rng, inside, outside, into));
  }

  /**
   * The city: a train line straight across the map. Part of it runs through
   * tunnels into a walled-off station (with a key and a heart) that you can
   * only reach, and leave, by riding the train.
   */
  addTrain(rng) {
    const { cols, rows, w } = this;
    const bw = 6;
    const rowsFree = [...Array(rows).keys()].filter((r) => r >= 2 && r <= rows - 3 && r * 2 + 1 !== this.entry.y && r * 2 + 1 !== this.exit.y);
    const row = rng.pick(rowsFree);
    const cx0 = Math.floor(cols / 2) + rng.int(4);
    const inside = (cx, cy) => cx >= cx0 && cx < cx0 + bw && Math.abs(cy - row) <= 1;
    const tunnel = (cx, cy) => cy === row && (cx === cx0 - 1 || cx === cx0 + bw);
    const outside = (cx, cy) => !inside(cx, cy) && !tunnel(cx, cy);
    for (const cx of [cx0 - 1, cx0 + bw]) { // fill in the two tunnels
      const x = cx * 2 + 1, y = row * 2 + 1;
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) this.grid[(y + dy) * w + x + dx] = WALL;
    }
    this.divide(inside, outside, rng);
    this.secret = inside;
    this.layTrack(row, 0, cols, (cx) => !tunnel(cx, row));
  }

  /** Lay a train line along cell row `row`, over cells cx0..cx1-1. `isOpen(cx)`: not inside a tunnel. */
  layTrack(row, cx0, cx1, isOpen) {
    const { w } = this, y = row * 2 + 1;
    const spans = []; // stretches of open track, as [first tile, last tile]
    for (let cx = cx0; cx < cx1; cx++) {
      if (!isOpen(cx)) continue;
      if (cx > cx0 && isOpen(cx - 1)) {
        this.grid[y * w + cx * 2] = FLOOR;
        spans[spans.length - 1][1] = cx * 2 + 1;
      } else spans.push([cx * 2 + 1, cx * 2 + 1]);
    }
    this.track = { y, x0: cx0 * 2 + 1, x1: cx1 * 2 - 1, spans };
    // Never more than two cells of track in a row without somewhere to step off.
    const sideOpen = (cx) => this.grid[(y - 1) * w + cx * 2 + 1] === FLOOR || this.grid[(y + 1) * w + cx * 2 + 1] === FLOOR;
    for (const [a, b] of spans) {
      let gap = 0;
      for (let cx = (a - 1) / 2; cx <= (b - 1) / 2; cx++) {
        gap = sideOpen(cx) ? 0 : gap + 1;
        if (gap < 3) continue;
        const dy = this.grid[(y - 2) * w + cx * 2 + 1] === FLOOR ? -1 : 1;
        this.grid[(y + dy) * w + cx * 2 + 1] = FLOOR;
        gap = 0;
      }
    }
  }

  addPortal(a, b, rng) {
    const colours = ['#ff7ae0', '#7af0ff', '#ffd23f', '#6aff6a', '#ff8a4a', '#a070ff', '#ff4050', '#4a7aff', '#f4f4ff', '#20b090', '#b07840'];
    this.portals.push({ a, b, phase: rng.int(PORTAL_ON + PORTAL_OFF), colour: colours[this.portals.length % colours.length] });
  }

  /**
   * Wall off every cell in `a` from every neighbouring cell in `b`, then make
   * sure each side is still one connected piece of maze.
   */
  divide(a, b, rng) {
    const { cols, rows, w } = this;
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        if (!a(cx, cy)) continue;
        for (const d of DIRS) {
          const nx = cx + d.x, ny = cy + d.y;
          if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && b(nx, ny)) this.grid[(cy * 2 + 1 + d.y) * w + cx * 2 + 1 + d.x] = WALL;
        }
      }
    }
    connectCells(this.grid, w, cols, rows, a, rng);
    connectCells(this.grid, w, cols, rows, b, rng);
  }

  /**
   * A wind jet that blows you from a cell in `from` over the wall into a
   * neighbouring cell in `to`. The vent sits in the wall behind you, so the
   * cell needs a wall there. With `awayFrom` (another jet), pick the spot
   * farthest from it; otherwise pick at random.
   */
  crossingJet(rng, from, to, awayFrom = null) {
    const options = [];
    for (let cy = 0; cy < this.rows; cy++) {
      for (let cx = 0; cx < this.cols; cx++) {
        if (!from(cx, cy)) continue;
        for (const d of DIRS) {
          const nx = cx + d.x, ny = cy + d.y;
          if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows || !to(nx, ny)) continue;
          const fx = cx * 2 + 1, fy = cy * 2 + 1;
          const vent = { x: fx - d.x, y: fy - d.y };
          if (!this.inBounds(vent.x, vent.y)) continue;
          options.push({ x: vent.x, y: vent.y, dir: d, fx, fy, tx: nx * 2 + 1, ty: ny * 2 + 1, left: 0 });
        }
      }
    }
    const walled = options.filter((o) => this.isWallTile(o.x, o.y));
    if (!walled.length) {
      // Nowhere has a wall behind it: build one, and keep the maze joined up around it.
      const o = rng.pick(options);
      this.grid[o.y * this.w + o.x] = WALL;
      connectCells(this.grid, this.w, this.cols, this.rows, from, rng, [o.y * this.w + o.x]);
      walled.push(o);
    }
    const jet = awayFrom
      ? walled.reduce((best, o) => (Math.abs(o.fx - awayFrom.tx) + Math.abs(o.fy - awayFrom.ty) >
          Math.abs(best.fx - awayFrom.tx) + Math.abs(best.fy - awayFrom.ty) ? o : best))
      : rng.pick(walled);
    jet.on = rng.chance(0.5);
    return jet;
  }

  /** The final level: themed zones of maze joined in a chain by tunnels. */
  buildFinal(rng) {
    const L = FINAL_LAYOUT;
    const zones = L.zones.map((z, i) => {
      const cols = z.cols || L.blockCols, rows = z.rows || L.blockRows;
      return {
        ...z, index: i, cols, rows,
        x0: z.bx * (L.blockCols + L.gap) + (z.shift || 0),
        y0: z.by * (L.blockRows + L.gap) + Math.floor((L.blockRows - rows) / 2),
      };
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
          if (z.theme !== 'lab' && z.theme !== 'city' && dx + dy < trim[corner]) continue;
          setCell(cx, cy, z.index);
        }
      }
    }
    // Tunnels: one per pair of neighbouring zones, half owned by each.
    const tunnels = [];
    for (let i = 0; i + 1 < zones.length; i++) {
      const a = zones[i], b = zones[i + 1];
      if (a.by === b.by) {
        const [left, right] = a.bx < b.bx ? [a, b] : [b, a];
        const lo = Math.max(left.y0, right.y0) + 1;
        const hi = Math.min(left.y0 + left.rows, right.y0 + right.rows) - 2;
        const r = lo + rng.int(hi - lo + 1);
        tunnels.push({ a, b, row: r });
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

    // Wind zone: a wall down the middle that only the wind jets cross, one
    // each way. Electric zone: a wall down the middle with one locked door,
    // opened by a switch in the first half.
    const half = (theme, right) => {
      const z = zones.find((q) => q.theme === theme);
      const mid = z.x0 + Math.floor(z.cols / 2);
      return (cx, cy) => zoneCell[cy * cols + cx] === z.index && (cx >= mid) === right;
    };
    const [windA, windB] = [half('wind', false), half('wind', true)];
    this.divide(windA, windB, rng);
    this.jets.push(this.crossingJet(rng, windA, windB), this.crossingJet(rng, windB, windA));

    const [elecA, elecB] = [half('electric', false), half('electric', true)];
    this.divide(elecA, elecB, rng);
    const doorRows = [];
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx + 1 < cols; cx++) if (elecA(cx, cy) && elecB(cx + 1, cy)) doorRows.push({ cx, cy });
    }
    const spot = doorRows[Math.floor(doorRows.length / 2)]; // the middle of the dividing wall
    const door = { x: spot.cx * 2 + 2, y: spot.cy * 2 + 1, open: false, switch: null, before: elecA };
    this.grid[door.y * this.w + door.x] = FLOOR;
    this.doors.push(door);

    // Space zone: a wall down the middle that only a portal crosses.
    const [spaceA, spaceB] = [half('space', false), half('space', true)];
    this.divide(spaceA, spaceB, rng);
    this.secret = spaceB; // gets the zone's key, a heart and one zombie
    const space = zones.find((z) => z.theme === 'space');
    // The way over is hidden: the longest walk from where you come in, in a dead end if there is one.
    const wayIn = tunnels.find((t) => t.b === space);
    const walk = this.distanceField(space.x0 * 2 + 1, wayIn.row * 2 + 1);
    const nearSpots = [], farSpots = [];
    for (let cy = space.y0; cy < space.y0 + space.rows; cy++) {
      for (let cx = space.x0; cx < space.x0 + space.cols; cx++) {
        const x = cx * 2 + 1, y = cy * 2 + 1;
        const deadEnd = this.isDeadEnd(x, y);
        if (spaceA(cx, cy)) nearSpots.push({ x, y, score: walk[y * this.w + x] + (deadEnd ? 20 : 0) });
        else if (spaceB(cx, cy) && deadEnd) farSpots.push({ x, y });
      }
    }
    const hidden = nearSpots.reduce((a, b) => (b.score > a.score ? b : a));
    this.addPortal({ x: hidden.x, y: hidden.y }, rng.pick(farSpots), rng);

    // The door to the machine's room is locked until you bring every key to it.
    // After that it's an electric door, worked from either side by a switch beside it.
    const lab = zones[zones.length - 1];
    const labTunnel = tunnels.find((t) => t.b === lab);
    const doorX = lab.x0 * 2, doorY = labTunnel.row * 2 + 1;
    this.labDoor = {
      x: doorX, y: doorY, open: false, keyLock: true, toggles: true,
      switch: { x: doorX, y: doorY - 1, fx: doorX + 1, fy: doorY - 1, outside: { x: doorX - 1, y: doorY }, on: false },
    };
    this.doors.push(this.labDoor);
    this.hallway = { x: (space.x0 + space.cols) * 2 + 1, y: tunnels.find((t) => t.a === space).row * 2 + 1 }; // where the way to the lab starts
    this.buildLabRoom(lab);

    // City zone: the train runs across it, on a row the tunnels don't use.
    const city = zones.find((z) => z.theme === 'city');
    const used = tunnels.filter((t) => t.a === city || t.b === city).map((t) => t.row);
    const trackRow = [2, 3, 1].map((r) => city.y0 + r).find((r) => !used.includes(r));
    this.layTrack(trackRow, city.x0, city.x0 + city.cols, () => true);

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

  /** Clear the lab's block into one open room with a table and the cure machine. */
  buildLabRoom(lab) {
    const room = { x0: lab.x0 * 2 + 1, y0: lab.y0 * 2 + 1, x1: (lab.x0 + lab.cols) * 2 - 1, y1: (lab.y0 + lab.rows) * 2 - 1 };
    for (let y = room.y0; y <= room.y1; y++) for (let x = room.x0; x <= room.x1; x++) this.grid[y * this.w + x] = FLOOR;
    room.table = { x: room.x0 + 2, y: room.y0, w: 2 };
    room.machine = { x: room.x0 + 6, y: room.y0, w: 3 };
    this.labRoom = room;
    this.solid = new Set(); // furniture you can't walk through
    for (const f of [room.table, room.machine]) for (let i = 0; i < f.w; i++) this.solid.add(f.y * this.w + f.x + i);
  }

  // ------------------------------------------------------------ placement ----
  placeThings(rng) {
    const cfg = this.cfg;
    this.placing = true; // doors count as open while we lay things out
    const dist = this.distanceField(1, this.entry.y, -1, true); // jets, portals and the train count as paths
    const cells = [];
    for (let y = 1; y < this.h; y += 2) {
      for (let x = 1; x < this.w; x += 2) {
        const d = dist[y * this.w + x];
        if (d < 0) continue;
        const exits = DIRS.filter((dir) => this.grid[(y + dir.y) * this.w + x + dir.x] === FLOOR).length;
        const secret = !!this.secret && this.secret((x - 1) / 2, (y - 1) / 2);
        if (this.trackAt(x, y)) continue; // nothing waits on the rails
        cells.push({ x, y, d, deadEnd: exits === 1, zone: this.zone[y * this.w + x], secret });
      }
    }
    const secretCells = cells.filter((c) => c.secret);
    const open = cells.filter((c) => !c.secret); // everywhere you can walk to

    const reserved = [{ x: 1, y: this.entry.y }];
    if (this.exit) reserved.push({ x: this.exit.x - 1, y: this.exit.y });
    if (this.hallway) reserved.push(this.hallway);
    for (const pt of this.portals) reserved.push(pt.a, pt.b);
    this.placeSwitches(cells, reserved);
    this.placing = false;

    const lab = cfg.final ? this.zones.length - 1 : -1;
    const deadEnds = open.filter((c) => c.deadEnd && c.d >= 6 && c.zone !== lab);
    const anyFar = open.filter((c) => c.d >= 6 && c.zone !== lab);
    // The walled-off area gets one of the keys and one of the hearts.
    const hidden = secretCells.length ? 1 : 0;

    this.cure = null; // the final level's machine makes it (see lab.js)
    const asItem = (c) => ({ x: c.x, y: c.y, taken: false });
    const keyCount = cfg.keys - hidden;
    const secretKey = this.hideKeys(secretCells, hidden, reserved, rng, []);
    let keyCells;
    if (cfg.final) {
      // One key in each zone before the machine's room (the space zone's is across the portal).
      keyCells = this.zones.slice(0, -1).flatMap((z, zi) => {
        if (z.theme === 'space') return [];
        const ends = deadEnds.filter((c) => c.zone === zi);
        return this.hideKeys(ends.length ? ends : anyFar.filter((c) => c.zone === zi), 1, reserved, rng, secretKey);
      });
    } else {
      keyCells = this.hideKeys(deadEnds.length >= keyCount ? deadEnds : anyFar, keyCount, reserved, rng, secretKey);
    }
    this.keys = keyCells.concat(secretKey).map(asItem);
    const secretHeart = this.placeHearts(secretCells, hidden, reserved, rng, []);
    this.hearts = this.placeHearts(deadEnds.concat(anyFar), cfg.hearts - hidden, reserved, rng, secretHeart)
      .concat(secretHeart).map(asItem);

    // Zombies start well away from the entrance, each in its own zone.
    const start = [{ x: 1, y: this.entry.y }];
    const roomy = (c) => this.roamSize(c) >= ZOMBIE_ROOM;
    if (cfg.final) {
      this.zombieSpawns = [];
      this.zones.forEach((z, zi) => {
        const pool = open.filter((c) => c.zone === zi && c.d >= 8);
        const across = z.theme === 'space' ? 1 : 0;
        for (const c of spaceOut(pool, z.zombies - across, start, rng, roomy)) this.zombieSpawns.push({ x: c.x, y: c.y, zone: zi, chaser: z.theme === 'lab' });
        if (across) { // well away from the key, the hallway and where the portal puts you
          const [c] = spreadPick(secretCells, 1, [this.portals[0].b, this.keys.at(-1), this.hallway], rng);
          this.zombieSpawns.push({ x: c.x, y: c.y, zone: zi });
        }
      });
    } else {
      this.zombieSpawns = spaceOut(open.filter((c) => c.d >= 8), cfg.zombies, start, rng, roomy)
        .map((c) => ({ x: c.x, y: c.y, zone: 0 }));
    }
  }

  /** How many tiles a zombie that starts here could ever get to. */
  roamSize({ x, y }) {
    const zone = this.zoneAt(x, y), seen = new Set([y * this.w + x]), queue = [[x, y]];
    for (const [qx, qy] of queue) {
      for (const d of DIRS) {
        const nx = qx + d.x, ny = qy + d.y, i = ny * this.w + nx;
        if (seen.has(i) || this.blocksZombie(nx, ny, zone) || this.trackAt(nx, ny)) continue;
        seen.add(i);
        queue.push([nx, ny]);
      }
    }
    return seen.size;
  }

  /** Does the minimap cover this tile when you're standing by it, in the map's top right corner? */
  underMinimap(tx, ty) { return (this.w - tx - 1) * TILE < this.w + 7 && ty * TILE < this.h + 6; }

  /** The dead-end corridor this tile is in, back to its first junction: its `tiles`, and how many `turns` it takes. */
  nook(tx, ty) {
    const tiles = new Set();
    let x = tx, y = ty, dir = null, turns = 0;
    while (this.isDeadEnd(x, y) || tiles.size) {
      const exits = DIRS.filter((d) => !this.isWallTile(x + d.x, y + d.y));
      if (exits.length > 2) break;
      tiles.add(y * this.w + x);
      const on = exits.find((d) => !dir || d.x !== -dir.x || d.y !== -dir.y);
      if (!on) break;
      if (dir && on !== dir) turns++;
      dir = on;
      x += on.x;
      y += on.y;
    }
    return { tiles, turns };
  }

  /** How well a key is hidden here: best at the end of a long, winding dead end, where you can't see it from outside. */
  hiddenness({ x, y }) {
    const { tiles, turns } = this.nook(x, y);
    let exposed = 0; // tiles you could spot it from without going in
    for (let ty = y - KEY_SIGHT; ty <= y + KEY_SIGHT; ty++) {
      for (let tx = x - KEY_SIGHT; tx <= x + KEY_SIGHT; tx++) {
        if (!this.isWallTile(tx, ty) && !tiles.has(ty * this.w + tx) && this.lineOfSight(tx, ty, x, y)) exposed++;
      }
    }
    return Math.min(turns, 3) * 4 + Math.min(tiles.size, 12) / 2 - exposed;
  }

  /** Cells an item can go in: not on or beside anything in `reserved`, in front of a jet, or where the minimap would cover it. */
  freeCells(candidates, reserved) {
    return [...new Set(candidates)].filter((c) => !this.underMinimap(c.x, c.y) && !this.jetFrom(c.x, c.y) &&
      reserved.every((o) => Math.hypot(o.x - c.x, o.y - c.y) > 2));
  }

  /** Choose `count` cells for keys: the best hidden ones, but not all in one place, nor by the keys in `placed`. They're added to `reserved`. */
  hideKeys(candidates, count, reserved, rng, placed) {
    const pool = this.freeCells(rng.shuffle(candidates.slice()), reserved).map((c) => ({ c, hidden: this.hiddenness(c) }));
    const start = { x: 1, y: this.entry.y };
    const best = (others) => {
      const score = (o) => {
        const room = Math.min(KEY_SPREAD, ...[start, ...placed, ...others].map((k) => Math.hypot(k.x - o.c.x, k.y - o.c.y)));
        return o.hidden + room - 2 * Math.max(0, ITEM_APART - room);
      };
      return pool.filter((o) => !others.includes(o.c)).reduce((a, b) => (score(b) > score(a) ? b : a)).c;
    };
    const picked = [];
    while (picked.length < count) picked.push(best(picked));
    for (let i = 0; i < count * 4; i++) { // the first were picked without knowing where the rest would go
      picked.shift();
      picked.push(best(picked));
    }
    reserved.push(...picked);
    return picked;
  }

  /**
   * Choose `count` cells for hearts: each in the middle of its own patch of the maze, so you're
   * never far from one, and close to the way out of a key's hiding place if it can be. The patch
   * around the entrance goes without, as you start with full health. They keep clear of the hearts
   * in `placed`, and are added to `reserved`.
   */
  placeHearts(candidates, count, reserved, rng, placed) {
    const pool = this.freeCells(candidates, reserved);
    const walks = this.keys.map((k) => this.distanceField(k.x, k.y));
    const fromKey = new Map(pool.map((c) => [c, Math.min(HEART_FAR, ...walks.map((w) => w[c.y * this.w + c.x]).filter((d) => d >= 0))]));
    const away = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const least = (list, score) => list.reduce((a, b) => (score(b) < score(a) ? b : a));
    const start = { x: 1, y: this.entry.y };
    const picked = spaceOut(candidates, count, [start], rng, (c) => pool.includes(c));
    for (let i = 0; i < 8; i++) {
      const centres = [start, ...picked], patches = new Map(centres.map((c) => [c, []]));
      for (const c of pool) patches.get(least(centres, (o) => away(o, c))).push(c);
      picked.forEach((p, n) => {
        const patch = patches.get(p), others = [start, ...placed, ...picked.filter((o) => o !== p)];
        picked[n] = least(patch, (c) => Math.sqrt(patch.reduce((sum, o) => sum + away(o, c) ** 2, 0) / patch.length) +
          Math.abs(fromKey.get(c) - HEART_BY_KEY) * HEART_PULL + Math.max(0, ITEM_APART - Math.min(...others.map((o) => away(o, c)))));
      });
    }
    reserved.push(...picked);
    return picked;
  }

  /**
   * Each door's switch goes in the section before it, far from the door. It's always on the
   * maze's outer edge, so there's no corridor behind it to reach it from.
   */
  placeSwitches(cells, reserved) {
    const outer = (x, y) => (x === 0 || y === 0 || x === this.w - 1 || y === this.h - 1) && this.isWallTile(x, y);
    const edgeDir = (c) => [DIRS[0], DIRS[3], DIRS[1], DIRS[2]].find((d) => outer(c.x + d.x, c.y + d.y));
    for (const door of this.doors) {
      if (!door.before) continue; // the lab door's switch has a fixed place
      const fromDoor = this.distanceField(door.x - 1, door.y);
      const pool = cells.filter((c) => edgeDir(c) && door.before((c.x - 1) / 2, (c.y - 1) / 2) && fromDoor[c.y * this.w + c.x] >= 0);
      const score = (c) => fromDoor[c.y * this.w + c.x] + (c.deadEnd ? 20 : 0);
      const cell = pool.reduce((a, b) => (score(b) > score(a) ? b : a));
      const dir = edgeDir(cell);
      door.switch = { x: cell.x + dir.x, y: cell.y + dir.y, fx: cell.x, fy: cell.y, on: false };
      reserved.push(cell);
    }
  }

  /**
   * Wind jets: a vent in a wall that blows anyone standing in front of it
   * over the wall opposite, into a part of the maze that is a long walk away.
   */
  placeJets(rng) {
    const count = this.jets.length + (this.cfg.jets || 0);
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
          candidates.push({ x: x - d.x, y: y - d.y, dir: d, fx: x, fy: y, tx: land.x, ty: land.y, left: 0 });
        }
      }
    }
    this.placing = true;
    const items = [...this.keys, ...this.hearts]; // you'd be blown away as you picked them up
    for (const c of rng.shuffle(candidates)) {
      if (this.jets.length >= count) break;
      const clash = this.jets.some((j) =>
        Math.abs(j.fx - c.fx) + Math.abs(j.fy - c.fy) < 6 || (j.tx === c.fx && j.ty === c.fy) || (j.fx === c.tx && j.fy === c.ty));
      if (clash || items.some((it) => it.x === c.fx && it.y === c.fy)) continue;
      if (this.distanceField(c.fx, c.fy)[c.ty * this.w + c.tx] < 14) continue;
      c.on = rng.chance(0.5);
      this.jets.push(c);
    }
    this.placing = false;
  }

  /**
   * Space: portal pairs that link far-apart places. They open and close, and work both ways.
   * They're only ever in dead ends, so they're never in your way. The first pair is the only
   * way into the walled-off area.
   */
  placePortals(rng) {
    const ends = [];
    for (let y = 1; y < this.h; y += 2) for (let x = 1; x < this.w; x += 2) if (this.isDeadEnd(x, y)) ends.push({ x, y });
    const pairs = Math.round((ends.length * this.cfg.portals) / 2);
    const inside = (c) => this.secret((c.x - 1) / 2, (c.y - 1) / 2);
    const apart = (p, q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
    // The best hiding places are left for the keys.
    const outside = ends.filter((c) => !inside(c)).sort((a, b) => this.hiddenness(a) - this.hiddenness(b));
    const pool = rng.shuffle(outside.slice(0, -this.cfg.keys));
    for (let n = 0; n < pairs; n++) {
      const a = n === 0 ? rng.pick(ends.filter(inside)) : pool.shift();
      const far = pool.filter((c) => apart(a, c) >= PORTAL_APART);
      const b = far.length ? far[0] : pool.reduce((best, c) => (apart(c, a) > apart(best, a) ? c : best));
      pool.splice(pool.indexOf(b), 1);
      this.addPortal(a, b, rng);
    }
  }

  /**
   * Insulated mats (electric) and shelters (wind), scattered so that every floor tile is
   * only a few steps from one. Standing on one protects you from the surge.
   */
  placeSafeTiles(rng) {
    const { w, h } = this;
    const safe = new Uint8Array(w * h);
    const near = new Int16Array(w * h).fill(999); // steps to the closest one so far
    const items = new Set([...this.keys, ...this.hearts].map((k) => k.y * w + k.x));
    const floor = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!this.isWallTile(x, y) && !this.gateAt(x, y) && !this.doorAt(x, y) && this.surgeAt(x, y)) floor.push(y * w + x);
      }
    }
    for (const start of rng.shuffle(floor)) {
      const kind = this.surgeAt(start % w, (start / w) | 0), { spacing } = SURGES[kind];
      if (near[start] <= spacing) continue;
      // A roof would hide an item, and a jet would blow you out from under it.
      if (kind === 'storm' && (items.has(start) || this.jetFrom(start % w, (start / w) | 0))) continue;
      safe[start] = 1;
      near[start] = 0;
      let frontier = [start];
      for (let step = 1; step <= spacing && frontier.length; step++) {
        const next = [];
        for (const i of frontier) {
          for (const d of DIRS) {
            const nx = (i % w) + d.x, ny = ((i / w) | 0) + d.y;
            if (this.isWallTile(nx, ny) || near[ny * w + nx] <= step) continue;
            near[ny * w + nx] = step;
            next.push(ny * w + nx);
          }
        }
        frontier = next;
      }
    }
    this.safe = floor.length ? safe : null;
  }

  /** Flowers, cacti, seaweed... purely for looks. */
  placeDecor(rng) {
    this.decor = new Uint8Array(this.w * this.h);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.isWallTile(x, y) || this.gateAt(x, y) || this.doorAt(x, y) || this.jetFrom(x, y) || this.safeAt(x, y)) continue;
        if (this.trackAt(x, y) || this.portalAt(x, y) || this.isSolid(x, y)) continue;
        if (this.themeAt(x, y).floorStyle === 'plates') continue; // nothing on the electric floor but safe mats
        if (rng.chance(0.11)) this.decor[y * this.w + x] = 1 + rng.int(3);
      }
    }
  }

  // --------------------------------------------------------------- queries ----
  inBounds(tx, ty) { return tx >= 0 && ty >= 0 && tx < this.w && ty < this.h; }
  isWallTile(tx, ty) { return !this.inBounds(tx, ty) || this.grid[ty * this.w + tx] === WALL; }

  isDeadEnd(tx, ty) { return !this.isWallTile(tx, ty) && DIRS.filter((d) => !this.isWallTile(tx + d.x, ty + d.y)).length === 1; }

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
  doorAt(tx, ty) { return this.doors.find((d) => d.x === tx && d.y === ty); }
  switchAt(tx, ty) { return this.doors.find((d) => d.switch && d.switch.x === tx && d.switch.y === ty); }
  jetAt(tx, ty) { return this.jets.find((j) => j.x === tx && j.y === ty); }
  /** The jet that blows you if you stand on this tile. */
  jetFrom(tx, ty) { return this.jets.find((j) => j.fx === tx && j.fy === ty); }
  /** The portal pair with an end on this tile, and where it leads: {portal, to}, or null. */
  portalAt(tx, ty) {
    for (const portal of this.portals) {
      if (portal.a.x === tx && portal.a.y === ty) return { portal, to: portal.b };
      if (portal.b.x === tx && portal.b.y === ty) return { portal, to: portal.a };
    }
    return null;
  }
  /** Open track you can stand on (tunnels are walls). */
  /** Which sides of a tile are open: 1 up, 2 right, 4 down, 8 left, added together. */
  openSides(tx, ty) {
    const open = (dx, dy, n) => (this.isWallTile(tx + dx, ty + dy) ? 0 : n);
    return open(0, -1, 1) + open(1, 0, 2) + open(0, 1, 4) + open(-1, 0, 8);
  }
  trackAt(tx, ty) { return !!this.track && ty === this.track.y && this.track.spans.some(([a, b]) => tx >= a && tx <= b); }
  isSolid(tx, ty) { return !!this.solid && this.solid.has(ty * this.w + tx); }
  inLab(tx, ty) { const r = this.labRoom; return !!r && tx >= r.x0 && tx <= r.x1 && ty >= r.y0 && ty <= r.y1; }

  /** Tiles you can get to from here without walking: by jet, portal or train. */
  linksFrom(tx, ty) {
    const out = [];
    const jet = this.jetFrom(tx, ty);
    if (jet) out.push({ x: jet.tx, y: jet.ty });
    const pt = this.portalAt(tx, ty);
    if (pt) out.push(pt.to);
    if (this.trackAt(tx, ty)) for (const [a, b] of this.track.spans) out.push({ x: (a + b) >> 1, y: ty });
    return out;
  }

  /** The kind of surge that hits this tile (a key of SURGES), or null. */
  surgeAt(tx, ty) { return this.themeAt(tx, ty).surge || null; }
  safeAt(tx, ty) { return !!this.safe && this.inBounds(tx, ty) && this.safe[ty * this.w + tx] === 1; }

  /** The entry gate is always shut behind you; the exit opens with the keys. */
  blocksPlayer(tx, ty) {
    if (this.isWallTile(tx, ty) || this.isSolid(tx, ty)) return true;
    const gate = this.gateAt(tx, ty);
    if (gate) return !gate.open;
    const door = this.doorAt(tx, ty);
    return door ? !door.open : false;
  }

  /** Zombies never leave the level. Pass a zone to keep them inside it too. */
  blocksZombie(tx, ty, zone = -1) {
    if (this.isWallTile(tx, ty) || this.gateAt(tx, ty) || this.isSolid(tx, ty)) return true;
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

  /** With every key in hand: open the door to the cure machine. From now on its switch works it. */
  unlockLab() {
    this.labDoor.open = true;
    this.labDoor.keyLock = false;
    this.labDoor.switch.on = true;
  }

  /** Debug: collect every key and open every door. */
  openEverything() {
    for (const k of this.keys) k.taken = true;
    for (const door of this.doors) {
      door.open = true;
      if (door.switch) door.switch.on = true;
    }
    if (this.exit) this.exit.open = true;
    if (this.labDoor) this.unlockLab();
  }

  keysLeft() { return this.keys.filter((k) => !k.taken).length; }

  /**
   * Breadth-first walking distance (in tiles) from (sx,sy) to every tile.
   * With `viaLinks`, jets, portals and the train count as paths too.
   */
  distanceField(sx, sy, zone = -1, viaLinks = false) {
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
      for (const to of viaLinks ? this.linksFrom(x, y) : []) {
        const ti = to.y * this.w + to.x;
        if (dist[ti] !== -1) continue;
        dist[ti] = dist[i] + 2;
        queue[tail++] = ti;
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

/**
 * Choose `count` cells spread evenly over the candidates, and away from the ones already
 * `taken`. Only cells that pass `suits` are used. Picked cells are appended to `taken`.
 */
function spaceOut(candidates, count, taken, rng, suits) {
  const pool = rng.shuffle(candidates.slice()).filter(suits);
  const room = (c, others) => Math.min(...others.map((o) => Math.hypot(o.x - c.x, o.y - c.y)));
  const roomiest = (others) => pool.reduce((best, c) => (room(c, others) > room(best, others) ? c : best));
  const picked = [];
  while (picked.length < count) picked.push(roomiest(taken.concat(picked)));
  // The first ones were picked without knowing where the rest would go, so let each move to a better spot.
  for (let i = 0; i < count * 4; i++) {
    const [c] = picked.splice(0, 1), others = taken.concat(picked), better = roomiest(others);
    picked.push(room(better, others) > room(c, others) ? better : c);
  }
  taken.push(...picked);
  return picked;
}
