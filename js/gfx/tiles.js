'use strict';
// Tiles drawn with code: floors and walls for every theme, gates, doors, switches, wind vents,
// the train and its track, and the lab furniture. All of them are made once, at start-up.

// The neon city's windows, lit and unlit.
const CITY_LIGHTS = ['#8a4ae0', '#ff5ac8', '#5ad8f0', '#ffd8f0'];
const CITY_DARK = '#171026';
// Its 16 buildings: a colour (0 violet, 1 navy, 2 plum, 3 slate), perhaps something on the wall (see
// drawBuilding), and its windows as [x, y, width, height].
const CITY_BUILDINGS = (() => {
  const flats = [2, 6].flatMap((y) => [2, 7, 12].map((x) => [x, y, 2, 2]));
  const offices = [2, 5, 8].flatMap((y) => [[2, y, 5, 1], [9, y, 5, 1]]);
  const lofts = [2, 5, 9, 12].map((x) => [x, 2, 2, 6]);
  const side = [[2, 2, 2, 2], [2, 6, 2, 2], [5, 2, 2, 2], [5, 6, 2, 2]];
  const building = (colour, windows, extra = null) => ({ colour, windows, extra });
  return [
    building(0, flats), building(1, offices), building(2, [], 'noodles'), building(3, lofts),
    building(1, flats), building(0, side, 'ladder'), building(3, [], 'upright'), building(2, flats, 'balcony'),
    building(3, side, 'vents'), building(0, offices), building(1, [], 'cocktail'), building(2, lofts),
    building(3, flats, 'balcony'), building(0, [], 'fish'), building(1, side, 'vents'), building(2, side, 'ladder'),
  ];
})();

const Tiles = (() => {
  /** A new picture: its canvas, its context, and a quick way to fill a rectangle on it. */
  function blank(width = TILE, height = TILE) {
    const c = makeCanvas(width, height), g = c.getContext('2d');
    return { c, g, px: (x, y, w = 1, h = 1) => g.fillRect(x, y, w, h) };
  }

  const FLOOR_SEEDS = [11, 23, 37, 41]; // one for each floor variant

  /**
   * The electric level's floor: bolted steel plates: tread, cables or a fan. All of it is dim and bluish, with
   * no yellow or green, so that sparks and the safe mats stand out.
   */
  function powerPlate(px, g, t, kind) {
    const seam = '#101218', steel = t.speck, pale = '#3d4656', blue = '#2c4a68', blueLight = '#4274a0';
    if (kind < 2) { // tread plate: half of them, to keep the floor calm
      for (let y = 2; y < 14; y += 3) {
        for (let x = 2 + (y % 2) * 2; x < 14; x += 4) {
          const up = ((x >> 2) + y) % 2;
          g.fillStyle = steel; px(x, y + (up ? 1 : 0)); px(x + 1, y + (up ? 0 : 1));
          g.fillStyle = pale; px(x + (up ? 1 : 0), y);
        }
      }
    } else if (kind === 2) { // a channel with power cables in it
      g.fillStyle = seam; px(0, 4, TILE, 8);
      g.fillStyle = steel; px(0, 3, TILE, 1); px(0, 12, TILE, 1);
      for (const [y, colour, light] of [[5, blue, blueLight], [7, '#4a3440', '#6e4a56'], [9, '#333a48', pale]]) {
        g.fillStyle = colour; px(0, y, TILE, 2);
        g.fillStyle = light; for (let x = 1; x < TILE; x += 5) px(x, y, 2, 1);
      }
      g.fillStyle = pale; px(7, 4, 2, 8); // a clamp
      g.fillStyle = seam; px(9, 4, 1, 8);
    } else { // a cooling fan: round, so it's never mistaken for a safe mat
      for (let y = 2; y < 14; y++) {
        for (let x = 2; x < 14; x++) {
          const dx = x - 7.5, dy = y - 7.5, d = Math.hypot(dx, dy);
          if (d > 6) continue;
          const blade = Math.sin(Math.atan2(dy, dx) * 4 + d * 0.5) > 0.1;
          g.fillStyle = d > 5 ? pale : d < 1.5 ? blueLight : blade ? steel : seam;
          px(x, y);
        }
      }
    }
    g.fillStyle = seam; px(0, 15, TILE, 1); px(15, 0, 1, TILE);
    g.fillStyle = steel; px(0, 0, 15, 1); px(0, 0, 1, 15);
    g.fillStyle = pale; px(1, 1); px(13, 1); px(1, 13); px(13, 13); // bolts
  }

  /**
   * The cloud level's floor: clear air, with dim clouds drifting far below. They stay inside their
   * tile, so no joins show, and well darker than the walls.
   */
  function skyBelow(px, g, t, kind) {
    const far = t.speck, near = '#6b6e74';
    const rows = (colour, list) => { g.fillStyle = colour; for (const [x, y, w] of list) px(x, y, w, 1); };
    if (kind === 1) { // a puffy cloud
      rows(far, [[6, 3, 4], [5, 4, 6], [3, 5, 9], [2, 6, 12], [1, 7, 14], [1, 8, 14], [2, 9, 12]]);
      rows(near, [[6, 3, 3], [5, 4, 4], [3, 5, 2], [6, 5, 2], [11, 6, 2], [2, 6, 3], [1, 7, 2]]);
    } else if (kind === 2) { // two little ones
      rows(far, [[3, 2, 3], [2, 3, 5], [1, 4, 7], [10, 10, 3], [8, 11, 6], [7, 12, 8]]);
      rows(near, [[3, 2, 2], [2, 3, 2], [10, 10, 2], [8, 11, 3]]);
    } else if (kind === 3) { // a longer one, lower down
      rows(far, [[9, 7, 3], [4, 8, 9], [3, 9, 11], [1, 10, 14], [1, 11, 14], [3, 12, 10]]);
      rows(near, [[9, 7, 2], [4, 8, 2], [8, 8, 3], [3, 9, 3], [1, 10, 2]]);
    } // and one of clear air
  }

  function floorTile(t, seed) {
    const { c, g, px } = blank();
    const rng = new Rng(seed);
    g.fillStyle = t.floor;
    px(0, 0, TILE, TILE);
    if (t.floorStyle === 'plates') { powerPlate(px, g, t, FLOOR_SEEDS.indexOf(seed)); return c; }
    if (t.floorStyle === 'sky') { skyBelow(px, g, t, FLOOR_SEEDS.indexOf(seed)); return c; }
    g.fillStyle = t.speck;
    for (let i = 0; i < 6; i++) px(rng.int(TILE), rng.int(TILE));

    switch (t.floorStyle) {
      case 'grass': // short blades
        for (let i = 0; i < 4; i++) px(rng.int(TILE), rng.int(TILE - 2), 1, 2);
        break;
      case 'ripple': { // wind-blown sand / gentle waves
        for (const y0 of [3 + rng.int(3), 10 + rng.int(3)]) {
          const off = rng.int(6);
          for (let x = 0; x < TILE; x++) if ((x + off) % 6 < 3) px(x, y0 + ((x + off) % 6 === 1 ? -1 : 0));
        }
        break;
      }
      case 'puddle': // soft, uneven mud: a few low smudges rather than dark holes
        g.fillStyle = t.lo;
        for (let i = 0; i < 3; i++) px(rng.int(TILE - 4), rng.int(TILE - 1), 2 + rng.int(3), 1);
        g.fillStyle = t.speck;
        for (let i = 0; i < 2; i++) px(rng.int(TILE - 3), rng.int(TILE), 3, 1);
        break;
      case 'crystal': { // smooth cave stone: some of it cracked, or with a faint vein of crystal
        const kind = FLOOR_SEEDS.indexOf(seed);
        for (const [x, y, w] of [[2, 3, 4], [9, 11, 5]]) { // low ledges
          g.fillStyle = t.speck; px(x + kind, y, w, 1);
          g.fillStyle = t.mortar; px(x + kind, y + 1, w, 1);
        }
        if (kind === 1) {
          g.fillStyle = t.mortar;
          for (const [x, y, w] of [[3, 6, 2], [5, 7, 3], [8, 8, 2], [8, 6, 1], [9, 5, 2], [10, 9, 2]]) px(x, y, w, 1);
        } else if (kind === 3) {
          g.fillStyle = '#3e2f5a';
          for (const [x, y, w] of [[2, 9, 3], [5, 8, 3], [8, 7, 2], [10, 6, 3]]) px(x, y, w, 1);
          g.fillStyle = '#62498a'; px(6, 8); px(11, 6);
        }
        break;
      }
      case 'stars': // glass floor over deep space
        g.fillStyle = '#101638';
        px(0, 0, TILE, 1); px(0, 0, 1, TILE);
        for (const colour of ['#8aa4ff', '#ffffff', '#5a6ab0']) {
          g.fillStyle = colour;
          if (rng.chance(0.7)) px(1 + rng.int(14), 1 + rng.int(14));
        }
        break;
      case 'tile': { // old lab tiles: grimy, cracked, with bits missing
        g.fillStyle = t.speck;
        px(0, 0, TILE, 1); px(0, 8, TILE, 1); px(0, 0, 1, TILE); px(8, 0, 1, TILE);
        g.fillStyle = '#5a6458'; // grime
        for (let i = 0; i < 3; i++) px(rng.int(11), rng.int(TILE), 2 + rng.int(4), 1);
        g.fillStyle = t.mortar;
        if (seed === 23) { px(9, 9, 7, 6); px(8, 11, 1, 3); g.fillStyle = '#38443a'; px(10, 11, 4, 3); } // a missing tile
        else if (seed !== 11) {
          let x = 1 + rng.int(5), y = 3 + rng.int(4);
          for (let k = 0; k < 9; k++) { px(x, y); if (rng.chance(0.7)) x++; if (rng.chance(0.7)) y++; }
        }
        break;
      }
    }
    return c;
  }

  /**
   * Some walls are one 64x64 picture cut into 4x4 tiles, which wraps at the
   * edges, so stones and cracks run on from tile to tile.
   */
  const BIG = 4 * TILE;
  const WALL_PICTURES = { stones: stoneWall, obsidian: obsidianWall, derelict: labWall, coral: coralWall, clouds: cloudWall, crystal: crystalWall };

  /** Shortest distance from a to b on something that wraps every BIG pixels. */
  const wrapped = (a, b) => ((a - b + BIG * 1.5) % BIG) - BIG / 2;

  /** Paint a 64x64 picture pixel by pixel: `colourAt(x, y)`. */
  function paintBig(colourAt) {
    const { c, g, px } = blank(BIG, BIG);
    for (let y = 0; y < BIG; y++) for (let x = 0; x < BIG; x++) { g.fillStyle = colourAt(x, y); px(x, y, 1, 1); }
    return c;
  }

  /** Uneven, rounded stones, wider than tall, some with moss on top. */
  function stoneWall(t) {
    const rng = new Rng(7);
    const squash = 1.3;
    const stones = [];
    for (const r of [6.5, 6, 5.5, 5, 4.5, 4, 3.5, 3, 2.5, 2]) {
      for (let tries = 0; tries < 500; tries++) {
        const x = rng.int(BIG * 2) / 2, y = rng.int(BIG * 2) / 2;
        if (stones.some((s) => Math.hypot(wrapped(x, s.x), wrapped(y, s.y) * squash) < r + s.r + 0.2)) continue;
        stones.push({ x, y, r, bump: rng.float() * 6, mossy: rng.chance(0.4), shade: rng.int(3) });
      }
    }
    const browns = [t.wall, '#7c5634', '#5e4026'];
    return paintBig((x, y) => {
      for (const s of stones) {
        const dx = wrapped(x + 0.5, s.x), dy = wrapped(y + 0.5, s.y) * squash;
        if (Math.hypot(dx, dy) > s.r * (1 + 0.12 * Math.sin(Math.atan2(dy, dx) * 3 + s.bump))) continue;
        const light = -(dx * 0.6 + dy) / s.r;
        if (s.mossy && light > 0.45 + 0.25 * Math.sin(x * 1.7 + s.bump)) return light > 0.8 ? '#6c8a3a' : '#4c6a2a';
        if (light > 0.6) return t.hi;
        if (light < -0.6) return t.lo;
        return browns[s.shade];
      }
      return rng.chance(0.18) ? '#34481e' : t.mortar;
    });
  }

  /** Black volcanic glass in sharp facets, with lava glowing in some of the cracks. */
  /** Banks of billowing cloud, lit from the top left: mostly white, with a few grey storm clouds. */
  function cloudWall(t) {
    const rng = new Rng(21), clouds = [];
    for (let row = 0; row < 6; row++) {
      for (let k = 0; k < 3; k++) {
        const wide = rng.int(3);
        clouds.push({
          x: Math.round((k + (row % 2) / 2) * BIG / 3) + rng.int(3) - 1, base: Math.round(row * BIG / 6) + rng.int(2), storm: (row * 3 + k) % 7 === 3,
          puffs: [[-8 - wide, -3, 3.6], [8 + wide, -3, 3.6], [-3, -6, 5.2], [4, -5 - rng.int(2), 4.6], [0, -3, 5]],
        });
      }
    }
    /** The puff of cloud `c` at a pixel, or null. Clouds have flat bases. */
    const puffAt = (c, x, y) => {
      const dx = wrapped(x, c.x), dy = wrapped(y, c.base);
      if (dy > 0) return null;
      return c.puffs.find(([px, py, r]) => Math.hypot(dx - px, dy - py) <= r) || null;
    };
    return paintBig((x, y) => {
      // The cloud in front is the one whose base is lowest.
      const c = clouds.filter((n) => puffAt(n, x, y)).sort((a, b) => wrapped(y, a.base) - wrapped(y, b.base))[0];
      if (!c) return '#cacacc';
      const [light, mid, soft, rim] = c.storm ? ['#d8d8da', '#c4c4c6', '#b0b0b3', '#9c9ca0'] : [t.hi, '#f4f4f5', '#dededf', '#b8b8bb'];
      if (!puffAt(c, x, y - 1) || !puffAt(c, x - 1, y) || !puffAt(c, x + 1, y)) return rim;
      const [px, py, r] = puffAt(c, x, y), up = -wrapped(y, c.base);
      if (up < 2) return soft;
      const lit = Math.hypot(wrapped(x, c.x) - px + r * 0.3, -up - py + r * 0.4) / r;
      return lit < 0.85 ? light : lit < 1.15 ? mid : soft;
    });
  }

  function obsidianWall(t) {
    const rng = new Rng(21);
    const facets = [];
    for (let tries = 0; tries < 900; tries++) {
      const f = { x: rng.int(BIG), y: rng.int(BIG), id: facets.length, shade: rng.int(3) };
      if (facets.every((o) => Math.hypot(wrapped(f.x, o.x), wrapped(f.y, o.y)) > 8)) facets.push(f);
    }
    const glass = [t.wall, '#2a2236', '#15101c'];
    return paintBig((x, y) => {
      let a = null, b = null; // the nearest two facets
      for (const f of facets) {
        const dx = wrapped(x, f.x), dy = wrapped(y, f.y), n = { f, dx, dy, d: Math.hypot(dx, dy) };
        if (!a || n.d < a.d) { b = a; a = n; } else if (!b || n.d < b.d) b = n;
      }
      // How far this pixel is from the crack between them.
      const edge = (b.d * b.d - a.d * a.d) / (2 * Math.hypot(a.dx - b.dx, a.dy - b.dy));
      if ((a.f.id + b.f.id) % 5 < 2) { // some cracks have lava in them
        if (edge < 0.5) return '#ffb040';
        if (edge < 1.1) return '#e8481a';
        if (edge < 2) return '#5a1a18';
      } else if (edge < 0.6) return t.lo;
      if (edge < 1.6 && a.dx + a.dy < 0) return t.hi; // light catching the rim
      return a.f.shade === 1 && (a.dx - a.dy + 72) % 9 < 1 ? t.hi : glass[a.f.shade];
    });
  }

  /** The abandoned lab: old wall tiles, some cracked or fallen off, with grime running down. */
  function labWall(t) {
    const { c, g, px } = blank(BIG, BIG);
    const rng = new Rng(9);
    for (let y = 0; y < BIG; y += 8) {
      for (let x = 0; x < BIG; x += 8) {
        const state = rng.float();
        g.fillStyle = t.lo;
        px(x, y, 8, 8);
        if (state < 0.1) { // fallen off: bare plaster behind
          g.fillStyle = t.mortar; px(x, y, 7, 7);
          g.fillStyle = '#5c6c5c'; px(x + 1, y + 2, 6, 5);
          g.fillStyle = t.wall; px(x, y + 5, 2, 2); // a corner still hanging on
          continue;
        }
        g.fillStyle = state < 0.35 ? '#bccfb8' : t.wall;
        px(x, y, 7, 7);
        g.fillStyle = t.hi;
        px(x, y, 7, 1); px(x, y, 1, 7);
        if (state > 0.8) { // cracked
          g.fillStyle = '#6c806c';
          let cx = x + 1 + rng.int(3);
          for (let k = 0; k < 7; k++) { px(cx, y + k); cx = Math.min(x + 6, cx + rng.int(2)); }
        }
      }
    }
    for (let i = 0; i < 16; i++) { // drips of grime
      const x = rng.int(BIG), y = rng.int(BIG), len = 5 + rng.int(9);
      g.fillStyle = rng.chance(0.5) ? 'rgba(92,100,60,0.55)' : 'rgba(110,84,52,0.5)';
      for (let k = 0; k < len; k++) px(x, (y + k) % BIG);
      px((x + 1) % BIG, y, 1, 3);
    }
    return c;
  }

  /** The volcano's floor: lava that cooled in ropy folds, still glowing in a few of the creases. */
  function ropyFloor(t) {
    const rng = new Rng(82), flows = [];
    for (let tries = 0; tries < 400; tries++) {
      const n = { x: rng.int(BIG), y: rng.int(BIG), turn: rng.float() * 6, hot: rng.chance(0.3) };
      if (flows.every((o) => Math.hypot(wrapped(n.x, o.x), wrapped(n.y, o.y)) > 15)) flows.push(n);
    }
    return paintBig((x, y) => {
      const [a, b] = flows.map((n) => {
        const dx = wrapped(x, n.x), dy = wrapped(y, n.y), angle = Math.atan2(dy, dx) + n.turn;
        return { n, dx, dy, angle, d: Math.hypot(dx, dy) + Math.sin(angle * 3) * 1.6 };
      }).sort((p, q) => p.d - q.d);
      if (b.d - a.d < 1.5) { // the crease between two flows
        if (!a.n.hot || !b.n.hot && Math.sin(a.angle * 4) < 0.2) return '#46302e';
        return Math.sin(a.angle * 9) > 0.3 ? '#e8742a' : '#b8441c';
      }
      const fold = Math.sin(a.d * 1.25), lit = a.dx + a.dy < 0; // folds round the middle of each flow
      if (fold > 0.72) return lit ? t.speck : '#654842';
      return fold < -0.8 ? '#5c403c' : t.floor;
    });
  }

  /** Cave rock in angular slabs. The crystals are added tile by tile (drawCrystals). */
  function crystalWall(t) {
    const rng = new Rng(58), slabs = [];
    for (let tries = 0; tries < 600; tries++) {
      const n = { x: rng.int(BIG), y: rng.int(BIG), tone: rng.int(3) };
      if (slabs.every((o) => Math.hypot(wrapped(n.x, o.x), wrapped(n.y, o.y)) > 8)) slabs.push(n);
    }
    return paintBig((x, y) => {
      const near = slabs.map((n) => {
        const dx = wrapped(x, n.x), dy = wrapped(y, n.y);
        return { n, dx, dy, d: Math.abs(dx) + Math.abs(dy) * 1.2 + Math.hypot(dx, dy) };
      }).sort((a, b) => a.d - b.d);
      const [a, b] = near, gap = b.d - a.d;
      if (gap < 1.6) return t.lo; // the crack between two slabs
      const lit = -(a.dx + a.dy * 1.4); // each slab is lit from the top left
      if (gap < 4.5 && lit > 2) return t.hi;
      return lit < -5 ? '#3a3546' : ['#4c465a', '#544d63', '#453f52'][a.n.tone];
    });
  }

  // Crystal clusters: their middle, light and shadow colours, where they grow from, and each shard as
  // [lean, length, half-width], front ones first. No yellow or red, so they never look like keys or hearts.
  const PURPLE = ['#8a50c8', '#d0a4ff', '#4c2a7c'], TEAL = ['#3a98b4', '#9ce8f4', '#1e566e'], PINK = ['#b85aa4', '#f0a8d8', '#682c5e'];
  const CRYSTALS = [
    { colours: PURPLE, x: 8, y: 13, shards: [[0.1, 11, 2.1], [-0.65, 7.5, 1.7], [0.8, 7.5, 1.7]] },
    { colours: TEAL, x: 6, y: 12, shards: [[0.05, 9.5, 2], [0.75, 7.5, 1.6]] },
    { colours: PURPLE, x: 10, y: 13, shards: [[-0.45, 10, 2], [0.35, 6.5, 1.6], [-1.15, 6, 1.5]] },
    { colours: PINK, x: 7, y: 12, shards: [[-0.1, 7.5, 1.8], [0.9, 6, 1.5]] },
    { colours: PURPLE, x: 5, y: 12, shards: [[0.2, 6.5, 1.7], [1.05, 6, 1.5]] },
    { colours: TEAL, x: 9, y: 13, shards: [[-0.15, 10, 2], [0.7, 7.5, 1.7], [-0.9, 6, 1.5]] },
    { colours: PURPLE, x: 8, y: 11, shards: [[0.15, 9, 2.1], [1, 7, 1.6], [-0.5, 6, 1.6]] },
    { colours: PURPLE, x: 11, y: 12, shards: [[-0.3, 7, 1.8]] },
  ];

  /** Which cluster grows on a cave wall: 0 for none, as on three in four, or 1 and up. */
  const crystalsAt = (tx, ty) => (scatterAt(tx, ty) < 4 ? 1 + scatterAt(tx + 50, ty + 50) % CRYSTALS.length : 0);

  function drawCrystals(g, { colours: [mid, light, dark], x, y, shards }) {
    const at = (px, py) => {
      for (const [lean, length, width] of shards) {
        const dx = px + 0.5 - x, dy = py + 0.5 - y;
        const along = dx * Math.sin(lean) - dy * Math.cos(lean), across = dx * Math.cos(lean) + dy * Math.sin(lean);
        if (along < -0.5 || along > length) continue;
        const half = width * Math.min(1, (length - along) / (length * 0.4)); // it narrows to a point
        if (Math.abs(across) > half + 0.2) continue;
        return across < -half * 0.25 ? light : across > half * 0.5 ? dark : mid;
      }
      return null;
    };
    for (let py = 0; py < TILE; py++) {
      for (let px = 0; px < TILE; px++) {
        const edge = at(px - 1, py) || at(px + 1, py) || at(px, py - 1) || at(px, py + 1);
        g.fillStyle = at(px, py) || (edge ? '#1a1426' : 'transparent');
        g.fillRect(px, py, 1, 1);
      }
    }
    const [lean, length] = shards[0]; // a glint on the front one
    g.fillStyle = '#ffffff';
    g.fillRect(Math.floor(x + Math.sin(lean) * length * 0.55 - 0.8), Math.floor(y - Math.cos(lean) * length * 0.55), 1, 2);
  }

  /** A coral reef: corals of five kinds, mostly blue, crowded together on dark rock. */
  function coralWall(t) {
    const rng = new Rng(34);
    // Each is its middle, light and shadow. Most corals are blue, the big ones above all.
    const BLUES = [['#3478cc', '#78b6f8', '#20488a'], ['#2c9cc4', '#7adcf0', '#1a5e84'], ['#4a58c4', '#8c9cf4', '#2a3280'], ['#2a8f9c', '#68d0cc', '#1a566c']];
    const BRIGHTS = [['#d8587e', '#ff9ab4', '#8a3060'], ['#e07a42', '#ffb070', '#944034'], ['#8a5ac0', '#bc92ec', '#523684']];
    const KINDS = ['brain', 'branches', 'fan', 'star']; // and the smallest are tubes
    const corals = [];
    for (const r of [7.5, 6.5, 5.5, 4.5, 3.5, 2.8, 2.2]) {
      for (let tries = 0; tries < 400; tries++) {
        const x = rng.int(BIG * 2) / 2, y = rng.int(BIG * 2) / 2;
        const near = corals.filter((o) => Math.hypot(wrapped(x, o.x), wrapped(y, o.y)) < r + o.r + 5);
        if (near.some((o) => Math.hypot(wrapped(x, o.x), wrapped(y, o.y)) < (r + o.r) * 0.93)) continue;
        // Unlike its neighbours, as far as possible.
        const fresh = (list, key) => { const free = list.filter((v) => !near.some((o) => o[key] === v)); return rng.pick(free.length ? free : list); };
        corals.push({ x, y, r, colour: fresh(rng.chance(r > 5 ? 0.12 : 0.28) ? BRIGHTS : BLUES, 'colour'), kind: r < 4 ? 'tube' : fresh(KINDS, 'kind'), turn: rng.float() * 6 });
      }
    }
    /** A coral's colour at (dx, dy) from its middle, or null where it has a gap. */
    const coralAt = ({ r, colour: [mid, light, dark], kind, turn }, dx, dy) => {
      const d = Math.hypot(dx, dy) / r, angle = Math.atan2(dy, dx) + turn, lit = -(dx * 0.5 + dy) / r;
      if (kind === 'branches') { // staghorn: forked arms with pale tips
        const arm = Math.cos(angle * (d > 0.55 ? 10 : 5));
        if (d > 1.05 || (d > 0.3 && arm < (d > 0.55 ? -0.1 : 0.1))) return null;
        return d > 0.8 ? light : lit < -0.35 ? dark : mid;
      }
      if (kind === 'fan') { // a sea fan: ribs spreading from its foot, with a ruffled edge
        const fx = dx, fy = dy - r * 0.85, far = Math.hypot(fx, fy) / (r * 1.75), spread = Math.atan2(fx, -fy);
        if (d > 1.08 || far > 0.96 + 0.05 * Math.cos(spread * 18)) return null;
        if (far > 0.84) return light;
        return Math.cos(spread * 13) > 0.25 || Math.abs(far - 0.5) < 0.05 ? mid : dark;
      }
      if (d > 1 + 0.06 * Math.sin(angle * 5)) return null;
      if (kind === 'tube') return d < 0.42 ? '#1a1230' : d < 0.72 ? light : lit < -0.4 ? dark : mid; // a hollow sponge
      if (d > 0.84 && lit < 0) return dark;
      if (kind === 'brain') return Math.sin(dx * 1.5 + 1.8 * Math.sin(dy * 0.9 + turn)) > 0.35 ? dark : lit > 0.3 ? light : mid;
      const dot = (Math.round(dx + 20) % 3 === 0) && (Math.round(dy + 20) % 3 === 0); // star coral: covered in polyps
      return dot ? light : lit > 0.75 ? light : mid;
    };
    return paintBig((x, y) => {
      for (const c of corals) {
        const colour = coralAt(c, wrapped(x + 0.5, c.x), wrapped(y + 0.5, c.y));
        if (colour) return colour;
      }
      return rng.chance(0.12) ? t.hi : rng.chance(0.3) ? t.lo : '#15203e';
    });
  }

  // The jungle's trees: one to a tile, as clumps of leaves [x, y, radius], nearest first. Their
  // colours are middle, light and shadow.
  const TREES = [
    { leaves: ['#1f5c2a', '#3f8a3c', '#0c3418'], clumps: [[8, 8.7, 4.6], [3.4, 7.8, 3.7], [12.6, 7.8, 3.7], [8, 4, 4.3]] },
    { palm: true, leaves: ['#35742a', '#6aa43e', '#123e1a'] },
    { leaves: ['#164e34', '#2f7a4e', '#082a1c'], clumps: [[4.5, 9, 4.4], [11.5, 9, 4.4], [3.8, 5, 3.8], [12.2, 5, 3.8], [8, 3.6, 4]], vines: [3, 12] },
    { leaves: ['#2e581f', '#587f30', '#122f10'], clumps: [[8, 8.5, 5], [3.4, 8, 3.8], [12.6, 8, 3.8], [5.3, 4, 3.7], [10.7, 4, 3.7]], flowers: [[4, 4], [12, 7], [7, 8]] },
  ];
  const BARK = ['#56391f', '#7e5932', '#2e1e10'];

  /** A tree in thick, dark undergrowth. Its trunk shows where the wall faces you (`withFace`); otherwise the next tree's leaves hide it. */
  function drawTree({ g, px }, t, { palm, leaves: [mid, light, dark], clumps, vines = [], flowers = [] }, withFace, rng) {
    g.fillStyle = t.mortar;
    px(0, 0, TILE, TILE);
    for (let i = 0; i < 64; i++) { // thick with leaves, right to the edges
      const x = rng.int(TILE), y = rng.int(TILE);
      g.fillStyle = '#0a2a14'; px(x, y + 1, 2, 1);
      g.fillStyle = ['#164a22', '#123c1c', '#1d5628'][rng.int(3)]; px(x, y, 2, 1);
    }
    const [bark, barkLight, barkDark] = BARK, wide = palm ? 2 : 4, left = 8 - wide / 2;
    g.fillStyle = bark; px(left, 6, wide, 10);
    g.fillStyle = barkLight; px(left, 6, 1, 10);
    g.fillStyle = barkDark; px(left + wide - 1, 6, 1, 10);
    if (palm) for (let y = 8; y < TILE; y += 2) px(left, y, wide, 1); // rings
    else { px(left - 1, 15, 1, 1); px(left + wide, 15, 1, 1); g.fillStyle = bark; px(left - 1, 14); px(left - 2, 15, 2, 1); px(left + wide, 14); px(left + wide, 15, 2, 1); } // roots
    const stretch = withFace ? 0.9 : 1.2; // the leaves reach lower where there's no trunk to show

    if (palm) {
      for (const [angle, reach] of [[-2.4, 8], [-0.75, 8], [-1.57, 6], [3.05, 8], [0.1, 8], [2.3, 7.5], [0.85, 7.5], [-2.0, 7], [-1.15, 7], [1.57, 5]]) {
        for (let s = 1; s <= reach; s += 0.5) { // fronds that arch over and droop
          const x = Math.round(7.5 + Math.cos(angle) * s), y = Math.round((6 + Math.sin(angle) * s * 0.75 + s * s * 0.045) * stretch - (withFace ? 0 : 1));
          g.fillStyle = dark; px(x, y + 1, 1, 2);
          g.fillStyle = s > reach - 2 ? light : mid; px(x, y, 1, 1 + (s > 2 && s < reach - 1 ? 1 : 0));
          if (s % 2 === 0) { g.fillStyle = light; px(x, y); }
        }
      }
      g.fillStyle = BARK[0]; px(6, Math.round(6 * stretch), 2, 2); px(8, Math.round(7 * stretch), 2, 2); // coconuts
      g.fillStyle = BARK[1]; px(6, Math.round(6 * stretch)); px(8, Math.round(7 * stretch));
      return;
    }
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        for (const [cx, cy, r] of clumps) {
          const dx = x + 0.5 - cx, dy = ((y + 0.5) / stretch - cy) * 1.1, d = Math.hypot(dx, dy) / r;
          if (d > 1 + 0.08 * Math.sin(Math.atan2(dy, dx) * 7)) continue;
          const lit = -(dx * 0.55 + dy) / r + ((x * 3 + y * 5) % 7 < 2 ? 0.3 : 0) - ((x * 5 + y * 3) % 8 < 2 ? 0.3 : 0); // dappled
          g.fillStyle = lit > 0.55 ? light : lit < -0.45 || d > 0.94 ? dark : mid;
          px(x, y);
          break;
        }
      }
    }
    g.fillStyle = light;
    for (const x of vines) for (let y = 9; y < (withFace ? 14 : 16); y += 2) px(x + (y % 4 === 1 ? 0 : 1), y, 1, 2);
    for (const [x, y] of flowers) {
      g.fillStyle = '#a84e6a'; px(x, Math.round(y * stretch), 2, 1);
      g.fillStyle = '#b89a50'; px(x, Math.round(y * stretch));
    }
  }

  // What grows in each of the garden's 16 hedges. About a third are only leaves.
  const HEDGES = ['', 'roses', 'daisies', '', 'hydrangea', 'ivy', 'lavender', '', 'roses', 'berries', '', 'daisies', 'trellis', 'hydrangea', '', 'mixed'];

  /** Which of 16 wall variants a tile gets: in no order, but always the same one. */
  function scatterAt(tx, ty) {
    let h = Math.imul(tx + 1, 374761393) + Math.imul(ty + 1, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) & 15;
  }

  /** A leafy garden hedge. Where it faces you (`withFace`) there's a flower bed along its foot. */
  function drawHedge({ g, px }, t, v, withFace) {
    const rng = new Rng(v * 31 + 7), grows = HEDGES[v];
    const dot = (colour, x, y, w = 1, h = 1) => { g.fillStyle = colour; px(x, y, w, h); };
    dot(t.wall, 0, 0, TILE, TILE);
    for (let i = 0; i < 9; i++) { // clumps of leaves, lit from above
      const x = rng.int(14) - 1, y = rng.int(15), w = 3 + rng.int(3);
      dot(t.lo, x, y + 2, w, 1);
      dot('#4c7c30', x, y, w, 2);
      dot(t.hi, x + 1, y, w - 2, 1);
    }
    for (let i = 0; i < 12; i++) dot(rng.chance(0.5) ? t.hi : t.lo, rng.int(TILE), rng.int(TILE));

    // Flowers. Each is drawn round its middle, clear of the tile's edges.
    const rose = (x, y, [mid, light, dark]) => { dot(dark, x - 1, y - 1, 3, 3); dot(mid, x - 1, y - 1, 2, 2); dot(light, x, y - 1); dot(mid, x + 1, y); };
    const daisy = (x, y) => { dot('#f4f4ec', x - 1, y, 3, 1); dot('#f4f4ec', x, y - 1, 1, 3); dot('#f0c040', x, y); };
    const bell = (x, y, colour) => { dot(colour, x, y, 2, 2); dot('#ffffff', x, y); };
    const RED = ['#d8404c', '#ff8a8a', '#8a2034'], PINK = ['#f088b0', '#ffc8dc', '#a84a78'], PEACH = ['#f4a868', '#ffd8a8', '#b06a3c'];
    if (grows === 'roses') {
      const [a, b] = v < 8 ? [PINK, RED] : [RED, PEACH];
      rose(4, 3, a); rose(11, 5, a); rose(6, 9, b); rose(13, withFace ? 2 : 12, a);
    } else if (grows === 'daisies') {
      for (const [x, y] of [[3, 4], [8, 2], [12, 6], [6, 8], [2, 12], [10, 12]]) if (!withFace || y < 10) daisy(x, y);
    } else if (grows === 'hydrangea') {
      const tones = v === 4 ? ['#6a8ae0', '#a8bcf8', '#4a5cac'] : ['#a878d8', '#d4b0f4', '#70489c'];
      for (const [cx, cy] of withFace ? [[4, 4], [11, 6]] : [[4, 4], [12, 7], [5, 12]]) {
        for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(y) < 4) dot(tones[y === 2 || (x + y) % 2 && y > 0 ? 2 : (x * 2 + y + 9) % 3 === 0 ? 1 : 0], cx + x, cy + y);
      }
    } else if (grows === 'lavender') {
      for (const [x, y] of [[2, 3], [5, 1], [8, 4], [11, 2], [14, 4], [4, 9], [10, 9]]) { if (withFace && y > 7) continue; dot('#9a78d8', x, y, 1, 5); dot('#c8a8f4', x, y, 1, 2); dot('#9a78d8', x - 1, y + 2); dot('#6a4aa8', x + 1, y + 3); }
    } else if (grows === 'ivy') { // trailing ivy with little white flowers
      for (const x0 of [3, 9, 13]) for (let y = 0, x = x0; y < TILE; y++) { dot('#234a1c', x, y); if (y % 3 === 0) { dot('#8ab858', x - 1, y); dot('#8ab858', x + 1, y + 1); } x = x0 + ((y >> 2) % 2); }
      for (const [x, y] of [[4, 5], [12, 3], [10, 9]]) bell(x, y, '#dfe8f4');
    } else if (grows === 'berries') {
      for (const [x, y] of [[3, 2], [4, 4], [10, 3], [12, 4], [7, 7], [5, 9], [12, 9], [2, 13], [9, 13]]) if (!withFace || y < 10) { dot('#c83444', x, y, 2, 2); dot('#ff9a9a', x, y); }
    } else if (grows === 'trellis') { // white lattice with morning glories climbing it
      for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) if ((x + y) % 8 === 0 || (x - y + 16) % 8 === 0) dot(y % 4 ? '#b8ae94' : '#d8d0b8', x, y);
      for (const [x, y] of [[3, 3], [11, 2], [8, 7], [13, 9], [3, 12]]) if (!withFace || y < 9) { dot('#5a78e0', x - 1, y - 1, 3, 3); dot('#9ab4ff', x - 1, y - 1, 2, 1); dot('#fff4c8', x, y); }
    } else if (grows === 'mixed') {
      rose(4, 4, PEACH); daisy(11, 3); rose(12, 8, PINK); daisy(6, 9); if (!withFace) bell(3, 13, '#a878d8');
    }
    dot(t.hi, 1, 0, 3, 1); dot(t.hi, 7, 0, 2, 1); dot(t.hi, 12, 0, 3, 1); // light along the top
    if (!withFace) return;

    dot(t.lo, 0, 11, TILE, 5); // the shady foot of the hedge
    for (let x = 0; x < TILE; x += 3) dot(t.wall, x + rng.int(2), 11, 2, 1 + rng.int(2));
    dot('#3a2616', 0, 15, TILE, 1); // soil
    const BED = [['#f4d050', '#ff9aba', '#f4f4ec'], ['#e85a5a', '#f4d050', '#c8a0f0'], ['#9ab0f8', '#f4f4ec', '#ff9aba'], ['#ffa860', '#c8a0f0', '#f4d050']][v & 3];
    for (let i = 0, x = 1 + rng.int(2); x < 15; x += 3 + rng.int(2), i++) { // tulips and the like
      const y = 12 + rng.int(2);
      dot('#5f9440', x, y + 1, 1, 15 - y); dot('#4c7c30', x + 1, 14);
      if (i % 3 === 2) continue; // only leaves
      dot(BED[i % 3 + (v & 1)], x, y - 1, 1, 2); dot(BED[i % 3 + (v & 1)], x - 1, y); dot(BED[i % 3 + (v & 1)], x + 1, y);
    }
  }

  // What time has done to each of the desert's 16 walls. About a third are still sound.
  const RUINS = ['', 'cracked', 'worn', 'split', '', 'hole', 'cracked', 'carved', 'worn', '', 'split', 'sand', 'cracked', '', 'worn', ''];

  /** Old sandstone bricks: 4px courses, 8px bricks. Damage stays above the shaded foot (`withFace`). */
  function drawBricks({ g, px }, t, v, withFace, rng) {
    const ruin = RUINS[v], dot = (colour, x, y, w = 1, h = 1) => { g.fillStyle = colour; px(x, y, w, h); };
    dot(t.mortar, 0, 0, TILE, TILE);
    for (let row = 0; row < 4; row++) {
      for (let x = row % 2 ? -4 : 0; x < TILE; x += 8) {
        const edge = x < 0 || x + 7 > TILE; // half a brick: the other half is on the next tile, so leave it plain
        const [face, top] = edge || rng.chance(0.6) ? [t.wall, t.hi] : rng.pick([['#b8924e', '#dcc07c'], ['#d4b670', '#f4e4a4'], ['#bc8a54', '#dcb47c']]);
        const x0 = Math.max(0, x), w = Math.min(TILE, x + 7) - x0;
        dot(face, x0, row * 4, w, 3);
        dot(top, x0, row * 4, w, 1);
      }
    }
    const low = withFace ? 10 : 15; // the last row to draw on
    const crack = (x, y, end) => { // zigzags down, with a lit edge
      for (; y <= end; y++) {
        dot('#2e2210', x, y); dot(t.hi, x + 1, y);
        if (rng.chance(0.55)) { const to = x + (rng.chance(0.5) ? 1 : -1); if (to > 1 && to < 13) { x = to; dot('#2e2210', x, y); } }
      }
      return x;
    };
    if (ruin === 'cracked') {
      crack(5 + rng.int(6), 0, low);
    } else if (ruin === 'split') { // one long crack that forks
      const x = crack(4 + rng.int(3), 0, 5);
      crack(x, 6, low);
      for (let k = 1; k < 6; k++) { dot('#2e2210', x + k, 5 + (k >> 1)); dot(t.hi, x + k, 6 + (k >> 1)); }
    } else if (ruin === 'hole') { // a brick has fallen out
      dot('#2e2210', 4, 4, 7, 3); dot('#1e160a', 4, 4, 7, 1);
      dot(t.lo, 4, 6, 7, 1); dot(t.wall, 8, 6, 2, 1); // the ledge, with a bit of rubble
    } else if (ruin === 'worn') { // chipped corners and pits
      for (let i = 0; i < 4; i++) { const x = 1 + rng.int(12), y = rng.int(3) * 4; dot(t.mortar, x, y, 2, 1); dot(t.lo, x, y + 1, 1 + rng.int(2), 1); }
      for (let i = 0; i < 5; i++) dot(t.lo, 1 + rng.int(14), rng.int(low));
    } else if (ruin === 'carved') { // a smooth block with an old carving of the sun
      dot(t.mortar, 2, 0, 12, 11); dot(t.wall, 3, 0, 10, 10); dot(t.hi, 3, 0, 10, 1);
      const cut = '#7a5c2c';
      dot(cut, 6, 3, 4, 4); dot(t.hi, 7, 4, 2, 2);
      for (const [x, y] of [[7, 1], [8, 1], [7, 8], [8, 8], [4, 4], [4, 5], [11, 4], [11, 5], [5, 2], [10, 2], [5, 7], [10, 7]]) dot(cut, x, y);
    } else if (ruin === 'sand') { // blown sand has settled on the ledges
      for (const [x, y, w] of [[2, 3, 6], [9, 7, 5], [1, 11, 7]]) if (y <= low) { dot('#e0c888', x, y, w, 1); dot('#f4e4a4', x + 1, y - 1, w - 2, 1); }
    }
  }

  // What's fitted to each of the electric level's 16 walls. Half are bare panels, to keep it calm.
  const FITTINGS = ['', 'coil', 'sign', '', 'pipes', 'dial', '', '', 'fins', '', '', 'lamps', 'screen', '', '', 'hazard'];

  /** A power-station wall: a steel panel with a lit top edge. Nothing here looks like a switch or a safe mat. */
  function drawPanel({ g, px }, t, v, withFace) {
    const dot = (colour, x, y, w = 1, h = 1) => { g.fillStyle = colour; px(x, y, w, h); };
    const dark = t.mortar, trim = '#8e9434', amber = '#d8a830', copper = '#c87838', copperLight = '#f0b070', grey = '#8a8c80';
    const fitting = FITTINGS[v], y0 = withFace ? 0 : 2; // fittings sit a little lower where there's no foot
    dot(t.wall, 0, 0, TILE, TILE);
    dot('#5c5c30', 1, 2, 14, 1);
    dot(t.lo, 15, 0, 1, TILE); dot(t.lo, 0, 15, TILE, 1);
    dot(trim, 0, 1, 1, 14);
    dot(t.hi, 0, 0, TILE, 1);
    if (fitting === '') {
      dot(t.lo, 1, 7 + y0, 14, 1); dot(trim, 1, 8 + y0, 14, 1);
    }
    if (['', 'dial', 'sign', 'lamps'].includes(fitting)) for (const [x, y] of [[2, 3], [13, 3], [2, withFace ? 9 : 13], [13, withFace ? 9 : 13]]) dot(trim, x, y); // rivets

    if (fitting === 'coil') { // a copper coil between two insulators
      dot(dark, 2, 3 + y0, 12, 6);
      dot(grey, 2, 4 + y0, 2, 4); dot(grey, 12, 4 + y0, 2, 4); dot('#d8d8cc', 2, 4 + y0, 2, 1); dot('#d8d8cc', 12, 4 + y0, 2, 1);
      for (let x = 4; x < 12; x += 2) { dot(copper, x, 3 + y0, 1, 6); dot(copperLight, x, 4 + y0, 1, 2); dot('#6e3c1a', x + 1, 4 + y0, 1, 4); }
    } else if (fitting === 'sign') { // a high-voltage warning
      [2, 2, 4, 6, 6, 8, 10, 10].forEach((w, k) => dot(k === 7 ? amber : '#f0c840', 8 - w / 2, 2 + k + (y0 >> 1), w, 1));
      const y = 4 + (y0 >> 1);
      dot(dark, 8, y); dot(dark, 7, y + 1, 1, 1); dot(dark, 7, y + 2, 2, 1); dot(dark, 8, y + 3); dot(dark, 7, y + 4);
    } else if (fitting === 'pipes') { // pipes in clamps
      for (const [y, mid, light] of [[3, '#6c6e62', '#a4a698'], [6, copper, copperLight]]) {
        dot(dark, 2, y + y0, 12, 3); dot(mid, 2, y + y0, 12, 2); dot(light, 2, y + y0, 12, 1);
      }
      for (const x of [2, 11]) { dot(dark, x, 2 + y0, 3, 7); dot(trim, x, 2 + y0, 2, 7); }
    } else if (fitting === 'dial') { // a meter, its needle well up
      dot(dark, 4, 2 + y0, 8, 8); dot('#e4dcc0', 5, 3 + y0, 6, 6);
      dot(dark, 5, 3 + y0); dot(dark, 10, 3 + y0); dot(dark, 5, 8 + y0); dot(dark, 10, 8 + y0);
      dot('#a89c78', 5, 5 + y0); dot('#a89c78', 7, 3 + y0); dot('#c83c28', 10, 5 + y0);
      dot('#c83c28', 9, 4 + y0); dot('#c83c28', 8, 5 + y0); dot(dark, 7, 6 + y0, 2, 1);
    } else if (fitting === 'hazard') { // worn warning stripes
      for (let y = 3; y < 8; y++) for (let x = 0; x < TILE; x++) dot((x + y) % 8 < 4 ? '#c8a428' : '#1c1a10', x, y + y0);
      dot(t.lo, 0, 8 + y0, TILE, 1);
      for (const [x, y] of [[1, 6], [7, 3], [8, 3], [12, 5]]) dot('#6e5c20', x, y + y0);
    } else if (fitting === 'fins') { // a transformer's cooling fins
      dot(dark, 2, 3 + y0, 12, 7);
      for (let x = 2; x < 14; x += 3) { dot('#6c6e3c', x, 3 + y0, 2, 7); dot('#a0a450', x, 3 + y0, 1, 7); }
    } else if (fitting === 'lamps') { // a row of fuses, one of them blown
      dot(dark, 3, 4 + y0, 10, 5);
      for (const [x, colour, light] of [[4, '#e89030', '#ffd890'], [7, '#4a3418', '#6a4c24'], [10, '#e89030', '#ffd890']]) { dot(colour, x, 5 + y0, 2, 3); dot(light, x, 5 + y0); }
    } else if (fitting === 'screen') { // a wave on a small blue screen
      dot(dark, 2, 2 + y0, 12, 8); dot('#12283c', 3, 3 + y0, 10, 6);
      [6, 5, 4, 5, 6, 7, 7, 6, 5, 4].forEach((y, x) => dot('#6ac8f8', 3 + x, y + y0));
    }
    if (!withFace) return;
    dot(t.lo, 0, 11, TILE, 5); // the shaded foot: a grille
    dot(dark, 0, 11, TILE, 1); dot(dark, 0, 15, TILE, 1);
    for (let x = 1; x < TILE; x += 3) dot('#3e3e1c', x, 12, 2, 3);
  }

  /** A city building at night. Where it faces you (`withFace`) there's a shop or a shutter at street level. */
  function drawBuilding({ g, px }, t, v, withFace, rng) {
    const { colour, windows, extra } = CITY_BUILDINGS[v];
    const dot = (fill, x, y, w = 1, h = 1) => { g.fillStyle = fill; px(x, y, w, h); };
    const [wall, edge, dark] = [['#30224c', '#54427a', '#1f1634'], ['#212a4c', '#3e5084', '#151b34'], ['#3e2146', '#6c3e74', '#28142e'], ['#2b283a', '#504c66', '#1b1926']][colour];
    const [PINK, CYAN, VIOLET] = ['#ff5ac8', '#5ad8f0', '#a06af0'];
    dot(wall, 0, 0, TILE, TILE);
    dot(edge, 0, 0, TILE, 1); dot(dark, 15, 1, 1, 15); dot(dark, 0, 15, TILE, 1); // the roof's edge, and a gap between buildings
    const light = () => (rng.chance(0.36) ? rng.pick(CITY_LIGHTS) : CITY_DARK);
    for (const [x, y, w, h] of windows) { dot(light(), x, y, w, h); dot(edge, x, y + h, w, 1); }
    if (!withFace && windows.length) for (const [x, , w] of windows.slice(0, windows.length === 6 && windows[0][2] > 2 ? 2 : windows.length === 6 ? 3 : 4)) dot(light(), x, 11, w, 2); // one more floor

    const neon = (fill, list) => { for (const [x, y, w, h] of list) dot(fill, x, y + (withFace ? 0 : 2), w, h); };
    if (extra === 'ladder') { // a fire escape
      for (let y = 2; y < (withFace ? 11 : 15); y++) { dot('#7a7490', 9, y); dot('#7a7490', 13, y); if (y % 2 === 0) dot('#7a7490', 9, y, 5, 1); }
    } else if (extra === 'balcony') {
      for (const x of [1, 6, 11]) { dot('#8a84a4', x, 8, 4, 1); dot(dark, x, 9, 4, 1); }
    } else if (extra === 'vents') { // two air-conditioning units
      for (const y of withFace ? [2, 7] : [3, 9]) { dot('#77738e', 9, y, 5, 3); dot('#9a96b0', 9, y, 5, 1); dot('#2a2638', 10, y + 1, 2, 1); dot(dark, 9, y + 3, 5, 1); }
    } else if (extra) { // a neon sign on a dark board
      neon('#0e0a18', extra === 'upright' ? [[4, 1, 8, 10]] : [[1, 1, 13, 9]]);
      if (extra === 'noodles') { // a bowl, with chopsticks
        neon(CYAN, [[3, 5, 9, 1], [4, 6, 1, 1], [10, 6, 1, 1], [5, 7, 5, 1], [6, 8, 3, 1]]);
        neon(PINK, [[8, 4, 1, 1], [9, 3, 1, 1], [10, 2, 1, 1], [10, 4, 1, 1], [11, 3, 1, 1]]);
      } else if (extra === 'cocktail') {
        neon(PINK, [[4, 2, 7, 1], [5, 3, 1, 1], [9, 3, 1, 1], [6, 4, 1, 1], [8, 4, 1, 1], [7, 5, 1, 3], [5, 8, 5, 1]]);
        neon(CYAN, [[6, 3, 3, 1], [7, 4, 1, 1]]);
      } else if (extra === 'fish') {
        neon(CYAN, [[5, 3, 5, 1], [4, 4, 1, 1], [3, 5, 1, 1], [4, 6, 1, 1], [5, 7, 5, 1], [10, 4, 1, 1], [10, 6, 1, 1], [11, 5, 1, 1], [12, 3, 1, 2], [12, 6, 1, 2]]);
        neon(PINK, [[5, 5, 1, 1], [7, 4, 1, 3]]);
      } else { // upright: a strip of made-up letters
        neon(VIOLET, [[4, 1, 8, 1], [4, 10, 8, 1], [4, 1, 1, 10], [11, 1, 1, 10]]);
        neon(PINK, [[6, 3, 4, 1], [7, 4, 1, 1], [6, 5, 1, 1], [9, 5, 1, 1], [6, 7, 1, 2], [9, 7, 1, 2], [7, 8, 2, 1]]);
      }
    }
    if (!withFace) return;

    dot('#120e1c', 0, 11, TILE, 5); // street level, under a neon strip
    dot([PINK, CYAN, PINK, VIOLET][v & 3], 0, 11, TILE, 1);
    if (v % 3 === 0) { // a shop: a lit window and a door
      const glow = ['#6a3a7c', '#2c5a78'][v & 1];
      dot(glow, 1, 13, 7, 2); dot('#d8b8e8', 2, 13, 2, 1); dot('#2c2640', 10, 12, 4, 4); dot('#8a84a4', 12, 14);
    } else if (v % 3 === 1) { // a rolled-down shutter
      for (const y of [12, 14]) dot('#35304a', 1, y, 14, 1);
    } else { // an awning
      for (let x = 0; x < TILE; x += 4) { dot('#84406f', x, 12, 2, 2); dot('#8f84a6', x + 2, 12, 2, 2); }
      dot('#2c2640', 6, 14, 4, 2);
    }
  }

  /** Points at least `apart` from each other on something that wraps, each with what `more()` gives. */
  function spread(rng, apart, more) {
    const points = [];
    for (let tries = 0; tries < 600; tries++) {
      const n = { x: rng.int(BIG), y: rng.int(BIG), ...more() };
      if (points.every((o) => Math.hypot(wrapped(n.x, o.x), wrapped(n.y, o.y)) >= apart)) points.push(n);
    }
    return points;
  }

  /** The points sorted by distance from (x, y), as { n, dx, dy, d }. */
  const nearest = (points, x, y) => points.map((n) => {
    const dx = wrapped(x, n.x), dy = wrapped(y, n.y);
    return { n, dx, dy, d: Math.hypot(dx, dy) };
  }).sort((a, b) => a.d - b.d);

  /** Sunset Beach: warm sand, blown into long soft ripples. */
  function duneFloor(t) {
    const rng = new Rng(19), wave = (n, by = 0) => Math.sin((n / BIG) * Math.PI * 2 + by);
    return paintBig((x, y) => {
      const ripple = (y + wave(x) * 2.6 + wave(x * 3, 1) * 1.1 + BIG) % 8, patch = wave(x + y * 2, 2) + wave(x * 2 - y, 4);
      if (patch > -0.5 && ripple < 1) return t.speck;
      if (patch > -0.5 && ripple < 2) return '#cc9484';
      return rng.chance(0.025) ? '#f2ccb4' : rng.chance(0.02) ? '#c08878' : t.floor;
    });
  }

  /** A frozen lake: dark ice, with long pale cracks and bubbles trapped beneath. */
  function lakeFloor(t) {
    const rng = new Rng(23), sheets = spread(rng, 21, () => ({ tone: rng.int(2) }));
    const bubbles = [...Array(9)].map(() => ({ x: rng.int(BIG), y: rng.int(BIG), r: 1 + rng.int(2) }));
    return paintBig((x, y) => {
      const [a, b] = nearest(sheets, x, y), gap = b.d - a.d;
      if (gap < 0.9) return Math.sin(a.dx * 0.9 + a.dy * 0.7) > -0.5 ? '#5b7f9f' : '#46647f';
      for (const n of bubbles) { const d = Math.hypot(wrapped(x, n.x), wrapped(y, n.y)); if (d <= n.r && d > n.r - 1) return '#466483'; }
      if ((x + y * 2) % 32 < 2 && Math.sin((x - y) / BIG * Math.PI * 4) > 0.55) return t.speck; // a shine
      return a.n.tone ? t.floor : '#31465a';
    });
  }

  /** The castle's halls: big worn slabs, dark and darker by turns. */
  function hallFloor(t) {
    const { c, g, px } = blank(BIG, BIG);
    const rng = new Rng(13), dot = (fill, x, y, w = 1, h = 1) => { g.fillStyle = fill; px(x, y, w, h); };
    for (let y = 0; y < BIG; y += TILE) {
      for (let x = 0; x < BIG; x += TILE) {
        const pale = ((x + y) / TILE) % 2, [face, edge] = pale ? ['#21131b', '#2c1b25'] : ['#170c12', '#211219'];
        dot(t.mortar, x, y, TILE, TILE); dot(face, x, y, 15, 15); dot(edge, x, y, 15, 1); dot(edge, x, y, 1, 15);
        for (let i = 0; i < 4; i++) dot(edge, x + 2 + rng.int(10), y + 2 + rng.int(12), 1 + rng.int(3), 1); // scuffs
        if (rng.chance(0.3)) for (let k = 0, cx = x + 3 + rng.int(6), cy = y; k < 8 + rng.int(6); k++) { dot(t.mortar, cx, cy++); cx = Math.min(x + 13, cx + rng.int(2)); }
        if (rng.chance(0.25)) { dot(t.mortar, x + 12, y + 12, 3, 3); dot(t.mortar, x + 11, y + 14); } // a broken corner
      }
    }
    return c;
  }

  // Floors painted as one 64x64 picture.
  const FLOOR_PICTURES = { ropes: ropyFloor, dunes: duneFloor, lake: lakeFloor, hall: hallFloor };

  // What's on each of the 16 beach huts. Half are only painted boards.
  const BEACH_HUTS = ['', 'surfboard', 'window', '', 'ring', '', 'flowers', 'stripes', '', 'bunting', '', 'window', 'towel', '', 'surfboard', ''];

  /** A beach hut of painted boards, each hut in one pastel colour. */
  function drawBeachHut(dot, t, v, withFace, rng) {
    const [light, mid, shade] = [['#fbc8d8', '#f4b2c8', '#d890ac'], ['#bce0f6', '#a4d0ee', '#7eb0d6'], ['#fdeecb', '#f6dfae', '#d8ba84'], ['#d8c8f2', '#c6b2ea', '#a08cca'], ['#c8eedb', '#b0e0c8', '#86bea4']][v % 5];
    for (let x = 0; x < TILE; x += 4) { dot((x >> 2) % 2 ? light : mid, x, 0, 4, TILE); dot(shade, x + 3, 0, 1, TILE); dot(shade, x + 1, 2 + rng.int(9), 1, 2); }
    dot('#ffffff', 0, 0, TILE, 1); dot('#ffffff', 0, 0, 1, TILE); // white trim
    const y0 = withFace ? 0 : 2, thing = BEACH_HUTS[v];
    if (thing === 'surfboard') {
      const [board, stripe] = v === 1 ? ['#ff8a78', '#fff4d8'] : ['#4ab4c8', '#fff4d8'];
      dot('#6a5a90', 7, 1 + y0, 4, 10); dot(board, 6, 2 + y0, 4, 8); dot(board, 7, 1 + y0, 2, 10); dot(stripe, 7, 2 + y0, 1, 8); dot('#ffffff', 6, 3 + y0, 1, 2);
    } else if (thing === 'window') { // a round-topped window with the sunset in it
      dot('#ffffff', 4, 2 + y0, 8, 8); dot('#ff9a7a', 5, 3 + y0, 6, 6); dot('#ffc88a', 5, 5 + y0, 6, 2); dot('#8a78c0', 5, 7 + y0, 6, 2); dot('#ffffff', 8, 3 + y0, 1, 6);
    } else if (thing === 'ring') { // a lifebelt
      dot('#6a5a90', 5, 3 + y0, 8, 7); dot('#ffffff', 5, 2 + y0, 6, 8); dot('#ffffff', 4, 3 + y0, 8, 6); dot(mid, 6, 4 + y0, 4, 4);
      for (const [x, y, w, h] of [[7, 2, 2, 2], [7, 8, 2, 2], [4, 5, 2, 2], [10, 5, 2, 2]]) dot('#f0806a', x, y + y0, w, h);
    } else if (thing === 'flowers') { // hibiscus in a window box
      dot('#8a6a5a', 2, 8 + y0, 12, 2); dot('#5aa47a', 2, 6 + y0, 12, 2);
      for (const [x, c] of [[3, '#ff7a9a'], [7, '#ffb45a'], [11, '#ff7a9a']]) { dot(c, x - 1, 5 + y0, 3, 1); dot(c, x, 4 + y0, 1, 3); dot('#fff4d8', x, 5 + y0); }
    } else if (thing === 'stripes') { // an awning
      for (let x = 1; x < 15; x += 4) { dot('#f0806a', x, 2 + y0, 2, 4); dot('#fff4e8', x + 2, 2 + y0, 2, 4); }
      dot(shade, 1, 6 + y0, 14, 1);
    } else if (thing === 'bunting') {
      dot('#8a78c0', 0, 2, TILE, 1);
      ['#f0806a', '#4ab4c8', '#ffb45a', '#8a78c0'].forEach((c, i) => { dot(c, i * 4, 3, 3, 2); dot(c, i * 4 + 1, 5, 1, 1); });
    } else if (thing === 'towel') {
      dot('#6a5a90', 4, 3 + y0, 9, 8); dot('#fff4e8', 4, 2 + y0, 8, 8);
      for (let y = 3; y < 10; y += 3) dot('#4ab4c8', 4, y + y0, 8, 1);
    }
    if (!withFace) return;
    dot(t.lo, 0, 11, TILE, 5); dot('#a898cc', 0, 12, TILE, 1); dot(t.mortar, 0, 11, TILE, 1); // stands on a wooden deck
    for (const x of [3, 11]) dot(t.mortar, x, 13, 1, 3);
  }

  // What's frozen into each of the 16 ice walls. Over half are plain.
  const FROZEN = ['', 'crack', '', 'fish', '', 'icicles', '', '', 'drift', '', 'crack', '', 'leaf', '', 'icicles', ''];

  /** Blocks of blue ice under a cap of snow. */
  function drawIceWall(dot, t, v, withFace, rng) {
    dot('#5688b0', 0, 0, TILE, TILE);
    for (const [x, y, w, h] of [[0, 0, 9, 7], [10, 0, 6, 7], [0, 8, 4, 7], [5, 8, 11, 7]]) {
      const [face, edge] = rng.pick([['#8cc2e2', '#c4e8fa'], ['#9accea', '#d4f0fc'], ['#80b8dc', '#b8e0f6']]);
      dot(face, x, y, w, h); dot(edge, x, y, w, 1); dot(edge, x, y, 1, h); dot('#6ea6ce', x + 1, y + h - 1, w - 1, 1);
      if (w > 6) { dot(edge, x + 2, y + 3, 1, 2); dot(edge, x + 3, y + 2); }
    }
    const thing = FROZEN[v], y0 = withFace ? 0 : 3;
    if (thing === 'crack') {
      for (let y = 3, x = 7 + rng.int(3); y < (withFace ? 11 : 15); y++) { dot('#f4fcff', x, y); dot('#5688b0', x + 1, y); x += rng.int(3) - 1; }
    } else if (thing === 'fish') {
      dot('#4a78a0', 4, 5 + y0, 7, 4); dot('#e89a6a', 5, 5 + y0, 5, 3); dot('#e89a6a', 11, 5 + y0, 1, 1); dot('#e89a6a', 11, 7 + y0, 1, 1); dot('#e89a6a', 10, 6 + y0); dot('#f8c8a0', 5, 5 + y0, 4, 1); dot('#1c2c3c', 6, 6 + y0);
    } else if (thing === 'leaf') {
      dot('#4a78a0', 6, 4 + y0, 5, 5); dot('#4c8a6a', 6, 5 + y0, 4, 3); dot('#4c8a6a', 8, 4 + y0, 3, 2); dot('#8ac4a0', 7, 6 + y0); dot('#8ac4a0', 8, 5 + y0); dot('#8ac4a0', 9, 4 + y0); dot('#4c8a6a', 5, 8 + y0);
    }
    const deep = thing === 'drift' ? 3 : 0; // snow on top, its edge the same where tiles meet
    for (let x = 0; x < TILE; x++) {
      const h = 2 + [0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0][x] + Math.round(deep * Math.sin((x / 15) * Math.PI));
      dot('#ffffff', x, 0, 1, h); dot('#c8deee', x, h);
    }
    if (thing === 'icicles') for (const [x, h] of [[2, 4], [5, 7], [9, 5], [12, 8]]) { dot('#e4f6ff', x, 3, 2, h - 2); dot('#e4f6ff', x, 3, 1, h); }
    if (!withFace) return;
    dot('#3f6c94', 0, 11, TILE, 5); dot('#7ab0d4', 0, 11, TILE, 1); // a shaded foot, with snow piled against it
    for (let x = 0; x < TILE; x++) { dot('#cfe2f0', x, x > 3 && x < 11 ? 14 : 15, 1, 2); }
  }

  // What's on each of the castle's 16 walls. Half are bare stone.
  const CASTLE_WALLS = ['', 'window', '', 'ivy', 'web', '', 'skull', 'window', '', '', 'portrait', 'candles', '', 'bars', '', ''];

  const CANDLES = [[4, 3], [7, 4], [11, 2]]; // where they stand on the shelf, and how tall

  /** Old castle stone, blood-dark, in blocks of every size. */
  function drawCastleWall(dot, t, v, withFace, rng) {
    dot(t.mortar, 0, 0, TILE, TILE);
    const rows = v % 2 ? [[0, 7, [0, 10]], [8, 7, [0, 5]]] : [[0, 7, [0, 6]], [8, 7, [0, 11]]];
    for (const [y, h, starts] of rows) {
      starts.forEach((x, i) => {
        const w = (starts[i + 1] || 17) - x - 1, [face, top, low] = rng.pick([['#501622', '#7a2434', '#320c15'], ['#45141f', '#6c2030', '#2b0b13'], ['#5c1c28', '#882a3a', '#3a111a']]);
        dot(face, x, y, w, h); dot(top, x, y, w, 1); dot(low, x, y + h - 1, w, 1);
        if (rng.chance(0.5)) dot(low, x + 1 + rng.int(Math.max(1, w - 3)), y + 2, 2, 1);
      });
    }
    const y0 = withFace ? 0 : 2, thing = CASTLE_WALLS[v], BLACK = '#0a0406';
    if (thing === 'window' || thing === 'bars') { // a pointed arch, lit or dark
      const lit = thing === 'window';
      dot('#8a7078', 4, 3 + y0, 8, 8); dot('#8a7078', 5, 1 + y0, 6, 2); dot('#8a7078', 7, y0, 2, 1);
      dot(lit ? '#d8601c' : BLACK, 5, 3 + y0, 6, 7); dot(lit ? '#d8601c' : BLACK, 6, 2 + y0, 4, 1); dot(lit ? '#d8601c' : BLACK, 7, 1 + y0, 2, 1);
      if (lit) { dot('#ffb840', 6, 5 + y0, 4, 4); dot(BLACK, 7, 2 + y0, 1, 8); dot(BLACK, 5, 5 + y0, 6, 1); if (v === 7) { dot(BLACK, 8, 7 + y0, 2, 2); dot(BLACK, 7, 6 + y0, 1, 2); dot(BLACK, 10, 6 + y0, 1, 2); } } // a bat at this one
      else for (const x of [6, 9]) dot('#6a5a62', x, 2 + y0, 1, 8);
    } else if (thing === 'ivy') {
      for (const x0 of [2, 7, 12]) for (let y = 0, x = x0; y < 6 + rng.int(5); y++) { dot('#1c060a', x, y); if (y % 2) { dot('#8a1624', x - 1, y); dot('#b8283a', x + 1, y); } if (rng.chance(0.4)) x += rng.chance(0.5) ? 1 : -1; }
    } else if (thing === 'web') {
      for (let k = 0; k < 9; k++) { dot('#8a7a84', k, 0); dot('#8a7a84', 0, k); if (k < 7) dot('#8a7a84', k, k); }
      for (const r of [3, 6]) for (let k = 0; k <= r; k++) dot('#6a5a64', k, r - (k > 0 && k < r ? 1 : 0));
    } else if (thing === 'skull') { // in a niche
      dot('#8a7078', 3, 1 + y0, 10, 10); dot(BLACK, 4, 2 + y0, 8, 9);
      dot('#cfc4b4', 5, 4 + y0, 6, 4); dot('#cfc4b4', 6, 8 + y0, 4, 2); dot(BLACK, 6, 5 + y0, 1, 2); dot(BLACK, 9, 5 + y0, 1, 2); dot(BLACK, 7, 9 + y0); dot('#ece4d4', 5, 3 + y0, 5, 1);
    } else if (thing === 'portrait') { // an ancestor, who seems to be watching
      dot('#8a6a30', 3, 1 + y0, 10, 10); dot('#1c1420', 4, 2 + y0, 8, 8); dot('#b8a898', 6, 3 + y0, 4, 4); dot('#3a2a3a', 5, 7 + y0, 6, 3); dot('#3a2a3a', 6, 2 + y0, 4, 1); dot('#e8283a', 6, 5 + y0); dot('#e8283a', 9, 5 + y0);
    } else if (thing === 'candles') {
      dot('#6a5a62', 3, 9 + y0, 10, 1); dot('#6a5a62', 7, 10 + y0, 2, 1);
      for (const [x, h] of CANDLES) { dot('#e0d4bc', x, 9 - h + y0, 1, h); dot('#ffb840', x, 8 - h + y0); dot('#fff0b0', x, 7 - h + y0); }
    }
    if (!withFace) return;
    dot('#22080e', 0, 11, TILE, 5); dot(BLACK, 0, 11, TILE, 1);
    for (const x of [v % 2 ? 4 : 7, 13]) dot(BLACK, x, 12, 1, 4);
    dot('#340e18', 0, 12, 3, 1); dot('#340e18', 8, 12, 4, 1);
  }

  /** The castle's candles: each flame jumps, leans and sinks in its own time. */
  function candleLight(dot, v, y0, seed, frame) {
    if (CASTLE_WALLS[v] !== 'candles') return;
    CANDLES.forEach(([x, h], i) => {
      const n = seed + i * 37, beat = (frame + n) >> 3; // a new shape every 8 frames
      const shape = (Math.imul(beat * 31 + n, 374761393) >>> 15) & 7, y = 7 - h + y0;
      const glow = shape === 7 ? 'rgba(255,170,60,0.08)' : shape > 2 ? 'rgba(255,170,60,0.22)' : 'rgba(255,170,60,0.15)';
      dot(glow, x - 2, y, 5, 2); dot(glow, x - 1, y - 1, 3, 4);
      if (shape === 7) { dot('#8a3c14', x, y); dot('#d8701c', x, y + 1); } // nearly out
      else if (shape > 4) dot('#ffb840', x + (shape === 5 ? -1 : 1), y); // leaning
      else if (shape > 2) dot('#ffb840', x, y - 1); // tall
    });
  }

  // What's fitted to each of the space station's 16 walls. Most are plates with only bolts or lines.
  const STATION = ['', 'porthole', '', '', 'lamps', 'screen', '', '', 'moon', '', 'hatch', '', '', 'vent', '', ''];

  const LAMPS = [3, 7, 11];

  /** The space station's hull: pale-edged plates of blue steel. */
  function drawStation(dot, t, v, withFace) {
    const edge = '#4a64ac', dark = '#0e1636', steel = '#9ab0d8', CYAN = '#6ae0ff', y0 = withFace ? 0 : 2;
    dot(dark, 0, 0, TILE, TILE);
    dot('#22326c', 0, 0, 15, 15);
    dot(edge, 0, 0, 15, 1); dot(edge, 0, 0, 1, 15);
    const thing = STATION[v];
    if (thing === '') {
      const low = withFace ? 9 : 12, kind = v % 4, seam = '#172249', bolt = '#6078b4';
      if (kind === 0 || kind === 3) for (const x of [2, 12]) for (const y of [2, low]) { dot(bolt, x, y); dot(seam, x, y + 1); } // a bolt in each corner
      if (kind === 1) dot(seam, 1, withFace ? 5 : 7, 14, 1); // a line across
      if (kind === 2) dot(seam, 7, 1, 1, withFace ? 10 : 14); // a line down
      if (kind === 3) { dot(seam, 5, withFace ? 4 : 6, 5, 1); dot(seam, 5, withFace ? 7 : 9, 5, 1); } // two short grooves
    } else if (thing === 'porthole' || thing === 'moon') {
      dot(steel, 4, 1 + y0, 7, 9); dot(steel, 3, 2 + y0, 9, 7); dot('#04060f', 5, 2 + y0, 5, 7); dot('#04060f', 4, 3 + y0, 7, 5);
      if (thing === 'moon') { dot('#b8a0e8', 6, 3 + y0, 3, 5); dot('#b8a0e8', 5, 4 + y0, 5, 3); dot('#8a74c0', 8, 5 + y0, 2, 2); dot('#8a74c0', 7, 7 + y0, 2, 1); dot('#8a74c0', 6, 4 + y0); } else { dot(CYAN, 5, 3 + y0, 2, 1); dot('#ffffff', 8, 6 + y0); dot('#8aa4ff', 6, 7 + y0); }
    } else if (thing === 'vent') {
      dot(dark, 3, 2 + y0, 9, 8); for (let y = 3; y < 10; y += 2) dot('#34498c', 3, y + y0, 9, 1);
    } else if (thing === 'lamps') {
      dot(dark, 2, 4 + y0, 11, 4);
      for (const x of LAMPS) { dot(CYAN, x, 5 + y0, 1, 2); dot('#ffffff', x, 5 + y0); }
    } else if (thing === 'screen') {
      dot(steel, 2, 2 + y0, 11, 8); dot('#06102a', 3, 3 + y0, 9, 6); dot(CYAN, 4, 4 + y0, 3, 1); dot(CYAN, 4, 6 + y0, 5, 1); dot('#ff7ae0', 9, 4 + y0, 2, 1); dot('#8aa4ff', 4, 8 + y0, 2, 1);
    } else if (thing === 'hatch') {
      dot(dark, 3, 1 + y0, 9, 10); dot('#4460b0', 4, 2 + y0, 7, 8); dot(edge, 4, 2 + y0, 7, 1); dot(dark, 7, 3 + y0, 1, 7); dot('#ffb070', 5, 6 + y0, 1, 2); dot('#ffb070', 9, 6 + y0, 1, 2);
    }
    if (!withFace) return;
    dot(dark, 0, 11, TILE, 5); dot('#3a5096', 0, 11, TILE, 1);
  }

  /** The station's lights: a failing lamp in each row, screens that jitter, and hatch lights that take turns. */
  function stationLight(dot, v, y0, seed, frame) {
    const thing = STATION[v], t = (frame + seed * 7) % (170 + (seed & 127));
    const out = t < 46 ? (t >> 2) % 3 !== 1 : t < 80 && (seed & 1); // it stutters, and may go dark for a moment
    if (thing === 'lamps') {
      if (out) dot('#1e3350', LAMPS[seed % 3], 5 + y0, 1, 2);
    } else if (thing === 'screen') {
      dot('#06102a', 3, 3 + y0, 9, 6);
      const jitter = (k) => (Math.imul(((frame + seed) >> 4) * 7 + k + seed, 374761393) >>> 15) & 3, [line, mark] = out ? ['#2a6a86', '#7a3c78'] : ['#6ae0ff', '#ff7ae0'];
      dot(line, 4, 4 + y0, 2 + (jitter(1) >> 1), 1); dot(line, 4, 6 + y0, 3 + jitter(2), 1); dot(mark, 9, 4 + y0, 2, 1); dot('#8aa4ff', 4, 8 + y0, 1 + jitter(3), 1);
    } else if (thing === 'hatch') {
      dot('#5a4050', ((frame + seed) >> 5) % 2 ? 5 : 9, 6 + y0, 1, 2);
    }
  }

  // Walls drawn a tile at a time, each in 16 versions: (dot, theme, version, withFace, rng).
  const WALL_PAINTERS = { huts: drawBeachHut, ice: drawIceWall, castle: drawCastleWall, station: drawStation };
  // The ones with lights that flicker: (dot, version, top row, seed, frame).
  const WALL_LIGHTS = { castle: candleLight, station: stationLight };

  /** Draws the moving lights, if it has any, over a wall tile already drawn at (x, y). */
  function drawWallLights(ctx, theme, v, withFace, tx, ty, x, y, frame) {
    const light = WALL_LIGHTS[THEMES[theme].wallStyle];
    if (!light) return;
    const seed = ((Math.imul(tx, 73856093) ^ Math.imul(ty, 19349663)) >>> 4) & 1023;
    light((colour, px, py, w = 1, h = 1) => { ctx.fillStyle = colour; ctx.fillRect(x + px, y + py, w, h); }, v, withFace ? 0 : 2, seed, frame);
  }

  const WALL_SEEDS = [5, 17, 29, 43];

  /**
   * Wall variant `v`: 0-3, or 0-15 in the garden, desert, city and electric level or when
   * the theme has a 64x64 `picture`. In the caves, 16 and up add a crystal cluster to the picture. */
  function wallTile(t, withFace, v, picture) {
    const seed = WALL_SEEDS[v & 3];
    const { c, g, px } = blank();
    const rng = new Rng(seed + (v >> 2) * 101);

    const painter = WALL_PAINTERS[t.wallStyle];
    if (painter) {
      painter((colour, x, y, w, h) => { g.fillStyle = colour; px(x, y, w, h); }, t, v, withFace, rng);
      return c; // with its own face
    }

    if (picture) g.drawImage(picture, -(v & 3) * TILE, -((v >> 2) & 3) * TILE);
    else switch (t.wallStyle) {
      case 'garden':
        drawHedge({ g, px }, t, v, withFace);
        return c; // with its own flower bed for a face
      case 'trees':
        drawTree({ g, px }, t, TREES[v & 3], withFace, rng);
        return c; // with its own trunks for a face
      case 'neon':
        drawBuilding({ g, px }, t, v, withFace, rng);
        return c; // with its own shopfront for a face
      case 'panel':
        drawPanel({ g, px }, t, v, withFace);
        return c; // with its own foot for a face
      default: // 'brick'
        drawBricks({ g, px }, t, v, withFace, rng);
    }
    if (v > 15 && !withFace) drawCrystals(g, CRYSTALS[(v >> 4) - 1]);
    if (withFace) {
      // Darker front face where a wall meets the floor below: fake depth.
      if (t.wallStyle === 'clouds') { // billowing undersides, with the floor showing beneath
        for (let y = 10; y < TILE; y++) {
          for (let x = 0; x < TILE; x++) {
            const d = Math.min(...[[-3, 10, 3.5], [5, 10, 5.5], [13, 10, 3.5], [21, 10, 5.5]].map(([cx, cy, r]) => Math.hypot(x + 0.5 - cx, y - cy) - r));
            if (d <= 0 && y < 11) continue;
            g.fillStyle = d > 0 ? t.floor : d > -1.2 ? '#8e8e90' : y < 13 ? '#bcbcbe' : t.lo;
            px(x, y);
          }
        }
        return c;
      }
      if (picture) { // keep the stones and cracks, in shadow
        g.globalAlpha = 0.5;
        g.fillStyle = t.lo;
        px(0, TILE - 5, TILE, 5);
        g.globalAlpha = 1;
        if (v > 15) drawCrystals(g, CRYSTALS[(v >> 4) - 1]);
        return c;
      }
      g.fillStyle = t.lo;
      px(0, TILE - 5, TILE, 5);
      g.fillStyle = t.mortar;
      px(0, TILE - 5, TILE, 1);
      px(5, TILE - 4, 1, 4);
      px(12, TILE - 4, 1, 4);
    }
    return c;
  }

  function gateTile(floor) {
    const { c, g, px } = blank();
    g.drawImage(floor, 0, 0);
    for (let x = 1; x < TILE; x += 4) { // iron bars
      g.fillStyle = '#9aa0b4';
      px(x, 0, 2, TILE);
      g.fillStyle = '#4a4e5e';
      px(x + 1, 0, 1, TILE);
    }
    g.fillStyle = '#6a7080';
    px(0, 2, TILE, 2);
    px(0, 12, TILE, 2);
    g.fillStyle = UI.black; // padlock
    px(5, 5, 6, 7);
    g.fillStyle = UI.yellow;
    px(6, 8, 4, 3);
    g.fillStyle = '#b8860b';
    px(6, 6, 1, 2);
    px(9, 6, 1, 2);
    px(7, 5, 2, 1);
    g.fillStyle = UI.black;
    px(7, 9, 2, 1);
    return c;
  }

  /** Crackling electric barrier (two frames so it flickers). */
  function doorTile(floor, frame) {
    const { c, g, px } = blank();
    g.drawImage(floor, 0, 0);
    g.fillStyle = '#3a3a3a';
    px(0, 0, TILE, 2);
    px(0, 14, TILE, 2);
    g.fillStyle = '#f0ff40';
    for (let x = 1 + frame * 2; x < TILE; x += 4) {
      for (let y = 2; y < 14; y++) px(x + ((y + frame) % 4 < 2 ? 0 : 1), y, 1, 1);
    }
    g.fillStyle = '#ffffff';
    px(7, 4 + frame * 4, 2, 2);
    return c;
  }

  /** A switch box mounted on a wall (overlay). */
  function switchOverlay(on) {
    const { c, g, px } = blank();
    g.fillStyle = '#20202a';
    px(3, 2, 10, 11);
    g.fillStyle = '#8a8a96';
    px(4, 3, 8, 9);
    g.fillStyle = '#3a3a44';
    px(7, 4, 2, 7);
    g.fillStyle = '#d0d0d8'; // lever handle
    px(6, on ? 9 : 4, 4, 2);
    g.fillStyle = on ? '#6ad04c' : '#e04040'; // status light
    px(10, 4, 1, 1);
    return c;
  }

  /** A wind vent on the side of a wall facing direction d (overlay). */
  function jetOverlay(d) {
    const { c, g, px } = blank();
    const horiz = d.x !== 0;
    const x = horiz ? (d.x > 0 ? 11 : 1) : 2, y = horiz ? 2 : (d.y > 0 ? 9 : 1);
    const w = horiz ? 4 : 12, h = horiz ? 12 : 6;
    g.fillStyle = '#262626';
    px(x, y, w, h);
    g.fillStyle = '#c4c4c4';
    if (horiz) for (let k = 1; k < h; k += 3) px(x, y + k, w, 1);
    else for (let k = 1; k < w; k += 3) px(x + k, y, 1, h);
    return c;
  }

  /** The mouth of a train tunnel, set into a wall (`dir`: which side it opens on). */
  function tunnelTile(wall, dir) {
    const { c, g, px } = blank();
    g.drawImage(wall, 0, 0);
    g.fillStyle = '#ff5ac8';
    px(dir > 0 ? 4 : 0, 0, 12, TILE);
    g.fillStyle = '#05040a';
    px(dir > 0 ? 6 : 0, 2, 10, TILE - 4);
    return c;
  }

  /** Rails, drawn over the floor of the train's corridor. */
  function railTile() {
    const { c, g, px } = blank();
    g.fillStyle = '#1a1722';
    for (let x = 1; x < TILE; x += 5) px(x, 2, 2, 12);
    g.fillStyle = '#8a86a0';
    px(0, 4, TILE, 1);
    px(0, 11, TILE, 1);
    return c;
  }

  /** The whole train, facing right: a pointed nose, `cars` cars and a neon stripe. */
  function trainSprite(cars) {
    const carW = 32, w = cars * carW, h = 16;
    const { c, g, px } = blank(w, h);
    for (let i = 0; i < cars; i++) {
      const x = i * carW, nose = i === cars - 1;
      g.fillStyle = UI.black;
      px(x, 1, carW - (nose ? 4 : 1), 14);
      if (nose) { px(x + carW - 4, 3, 2, 11); px(x + carW - 2, 6, 2, 7); }
      g.fillStyle = '#c8c4dc';
      px(x + 1, 2, carW - (nose ? 6 : 3), 12);
      if (nose) { px(x + carW - 5, 4, 2, 9); px(x + carW - 3, 7, 2, 5); }
      g.fillStyle = '#8a86a4';
      px(x + 1, 12, carW - (nose ? 5 : 3), 2);
      g.fillStyle = '#ff3ab0';
      px(x + 1, 10, carW - (nose ? 4 : 3), 1);
      g.fillStyle = '#14202e'; // windows
      for (let k = 0; k < (nose ? 2 : 3); k++) px(x + 3 + k * 9, 4, 7, 5);
      g.fillStyle = '#7af0ff';
      for (let k = 0; k < (nose ? 2 : 3); k++) px(x + 3 + k * 9, 4, 7, 1);
      if (nose) { g.fillStyle = '#7af0ff'; px(x + 22, 4, 5, 4); g.fillStyle = '#fff4b0'; px(x + carW - 3, 9, 2, 2); }
      if (i > 0) { g.fillStyle = '#2a2836'; px(x - 1, 5, 2, 7); }
    }
    return c;
  }

  /** The cure machine in the final lab (48x36): racks for the pieces, a glass tank and a tray. */
  function machineSprite() {
    const { c, g, px } = blank(48, 36);
    const box = (x, y, w, h, fill) => { g.fillStyle = UI.black; px(x - 1, y - 1, w + 2, h + 2); g.fillStyle = fill; px(x, y, w, h); };
    box(1, 13, 46, 21, '#8a96a8');
    g.fillStyle = '#c8d2de'; px(1, 13, 46, 2);
    g.fillStyle = '#5a6678'; px(1, 30, 46, 4);
    box(15, 2, 18, 20, '#1c2c38'); // the tank
    g.fillStyle = '#c8d2de'; px(13, 1, 22, 2); px(13, 21, 22, 2);
    box(37, 17, 7, 6, '#101820'); // screen
    box(19, 26, 10, 5, '#2a3440'); // tray
    g.fillStyle = '#e04040'; px(39, 26, 3, 3); // button
    return c;
  }

  /**
   * Shelves of old glass bottles, set into the lab's walls (overlays). There's no green or purple in
   * them, so they never look like the cure.
   */
  function shelfSprites() {
    const BLUE = ['#4a90d0', '#a8d8f8'], AMBER = ['#b86a20', '#f0b050'], RED = ['#a83a34', '#e88a78'], CLEAR = ['#8fa6a8', '#dcecec'];
    // Bottles as [shape, x, colours], on a tall shelf or on two short ones.
    const SHELVES = [
      { tall: [['flask', 2, BLUE], ['bottle', 8, AMBER], ['jar', 11, CLEAR]] },
      { top: [['small', 2, AMBER], ['small', 5, BLUE], ['small', 11, CLEAR]], low: [['small', 3, CLEAR], ['small', 8, RED], ['small', 11, BLUE]] },
      { tall: [['bottle', 2, CLEAR], ['fallen', 5, BLUE], ['bottle', 12, RED]] },
      { top: [['small', 3, BLUE], ['small', 9, RED]], low: [['small', 2, AMBER], ['small', 5, AMBER], ['small', 10, CLEAR]] },
    ];
    return SHELVES.map(({ tall, top, low }) => {
      const { c, g, px } = blank();
      const dot = (colour, x, y, w = 1, h = 1) => { g.fillStyle = colour; px(x, y, w, h); };
      const board = (y) => { dot('#a8b4ac', 1, y, 14, 1); dot('#5c6a62', 1, y + 1, 14, 1); };
      const stand = (base) => ([shape, x, [glass, shine]]) => { // `base`: the row it stands on
        if (shape === 'flask') {
          dot(CLEAR[1], x + 1, base - 7, 3, 1); dot(CLEAR[0], x + 2, base - 6, 1, 2);
          dot(glass, x + 1, base - 4, 3, 1); dot(glass, x, base - 3, 5, 3); dot(shine, x + 1, base - 3, 1, 2);
        } else if (shape === 'bottle') {
          dot('#c8b890', x, base - 8, 1, 1); dot(glass, x, base - 7, 1, 2); dot(glass, x, base - 5, 2, 5); dot(shine, x, base - 5, 1, 3);
        } else if (shape === 'jar') {
          dot('#c8b890', x, base - 5, 3, 1); dot(glass, x, base - 4, 3, 4); dot(shine, x, base - 4, 1, 3);
        } else if (shape === 'fallen') {
          dot(glass, x, base - 2, 4, 2); dot(glass, x + 4, base - 1, 2, 1); dot(shine, x, base - 2, 3, 1);
        } else { // small
          dot(glass, x, base - 3, 2, 3); dot(shine, x, base - 3, 1, 2); dot('#c8b890', x, base - 4, 1, 1);
        }
      };
      dot('#5c6a62', 0, 0, TILE, 13); dot('#2c3832', 1, 1, 14, 11);
      if (tall) {
        board(11); tall.forEach(stand(11));
        dot('#7c8c84', 12, 1, 3, 1); dot('#7c8c84', 14, 2, 1, 2); dot('#7c8c84', 13, 2); // a cobweb
      } else {
        board(5); top.forEach(stand(5)); board(11); low.forEach(stand(11));
      }
      return c;
    });
  }

  /** Which shelf hangs on the lab wall at a tile that faces you, or null: about two in five have one. */
  function shelfAt(tx, ty) {
    const n = scatterAt(tx, ty);
    return n < 6 ? n & 3 : null;
  }

  /** The table in the final lab, with the note on it (32x20). */
  function tableSprite() {
    const { c, g, px } = blank(32, 20);
    g.fillStyle = UI.black; px(0, 2, 32, 17);
    g.fillStyle = '#a07448'; px(1, 3, 30, 9);
    g.fillStyle = '#7a5430'; px(1, 12, 30, 2); px(2, 14, 3, 4); px(27, 14, 3, 4);
    g.fillStyle = '#f4ecd0'; px(11, 3, 9, 8); // the note
    g.fillStyle = '#6a6a8a'; for (let k = 0; k < 3; k++) px(12, 5 + k * 2, k === 2 ? 4 : 7, 1);
    g.fillStyle = '#e04040'; px(24, 5, 4, 4); // a mug
    return c;
  }

  /** Tile `v` (0-15) of a 64x64 picture. */
  function cutTile(picture, v) {
    const { c, g } = blank();
    g.drawImage(picture, -(v & 3) * TILE, -(v >> 2) * TILE);
    return c;
  }

  /**
   * A stretch of city road. `sides` says where the road goes on: 1 up, 2 right, 4 down, 8 left, added
   * together, or 0 for bare tarmac under the train track.
   */
  function roadTile(t, sides, variant) {
    const { c, g, px } = blank();
    const rng = new Rng(FLOOR_SEEDS[variant]), dot = (fill, x, y, w = 1, h = 1) => { g.fillStyle = fill; px(x, y, w, h); };
    const PAINT = '#a8935a', WHITE = '#8581a0', KERB = '#5c586e', GUTTER = '#1c1a24';
    dot(t.floor, 0, 0, TILE, TILE);
    for (let i = 0; i < 9; i++) dot(i % 3 ? t.speck : '#232029', rng.int(TILE), rng.int(TILE));
    if (!sides) return c;
    const [up, right, down, left] = [1, 2, 4, 8].map((n) => (sides & n) > 0);

    if (!up) { dot(KERB, 0, 0, TILE, 1); dot(GUTTER, 0, 1, TILE, 1); }
    if (!down) { dot(GUTTER, 0, 14, TILE, 1); dot(KERB, 0, 15, TILE, 1); }
    if (!left) { dot(GUTTER, 1, up ? 0 : 1, 1, down && up ? 16 : 15); dot(KERB, 0, 0, 1, TILE); }
    if (!right) { dot(GUTTER, 14, up ? 0 : 1, 1, down && up ? 16 : 15); dot(KERB, 15, 0, 1, TILE); }
    for (const [open, x, y] of [[up && left, 0, 0], [up && right, 15, 0], [down && left, 0, 15], [down && right, 15, 15]]) if (open) dot(KERB, x, y); // street corners

    const exits = [up, right, down, left].filter(Boolean).length;
    if (exits > 2) { // a junction, with a zebra crossing on each way in
      for (let k = 4; k < 12; k += 3) {
        if (up) dot(WHITE, k, 0, 2, 4);
        if (down) dot(WHITE, k, 12, 2, 4);
        if (left) dot(WHITE, 0, k, 4, 2);
        if (right) dot(WHITE, 12, k, 4, 2);
      }
    } else if (exits === 2 && up !== down) { // a bend: the line curves round
      const cx = right ? 16 : 0, cy = down ? 16 : 0;
      for (let y = 0; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          const turn = Math.atan2(Math.abs(y + 0.5 - cy), Math.abs(x + 0.5 - cx)) / (Math.PI / 2);
          if (Math.abs(Math.hypot(x + 0.5 - cx, y + 0.5 - cy) - 8) < 0.6 && turn % 0.5 > 0.1 && turn % 0.5 < 0.4) dot(PAINT, x, y);
        }
      }
    } else { // straight on, or a dead end
      if (left || right) { if (left) dot(PAINT, 2, 7, 4, 1); if (right) dot(PAINT, 10, 7, 4, 1); }
      if (up) dot(PAINT, 7, 2, 1, 4);
      if (down) dot(PAINT, 7, 10, 1, 4);
    }
    return c;
  }

  const STRAIGHT = 2 + 8; // left to right

  function tilesFor(t) {
    const ground = FLOOR_PICTURES[t.floorStyle] && FLOOR_PICTURES[t.floorStyle](t); // a 64x64 picture, or else four plain tiles
    const roads = t.floorStyle === 'road'; // four variants for each way the sides can go, straight ones first
    const floors = roads ? [...Array(64).keys()].map((n) => roadTile(t, (n >> 2) ^ STRAIGHT, n & 3))
      : ground ? [...Array(16).keys()].map((v) => cutTile(ground, v)) : FLOOR_SEEDS.map((seed) => floorTile(t, seed));
    const paint = WALL_PICTURES[t.wallStyle], picture = paint && paint(t);
    const scattered = ['garden', 'brick', 'panel', 'neon', ...Object.keys(WALL_PAINTERS)].includes(t.wallStyle);
    const crystals = t.wallStyle === 'crystal';
    const variants = [...Array(crystals ? 16 * (CRYSTALS.length + 1) : picture || scattered ? 16 : 4).keys()];
    const walls = variants.map((v) => wallTile(t, false, v, picture));
    const faces = variants.map((v) => wallTile(t, true, v, picture));
    return {
      floors, walls, faces,
      roads,
      /** Which floor tile goes at (tx, ty). `variant` is a random 0-3; for `sides`, see roadTile. */
      floorAt: (tx, ty, variant, sides = STRAIGHT) => floors[roads ? 4 * (sides ^ STRAIGHT) + variant : ground ? (tx & 3) + 4 * (ty & 3) : variant],
      /** Which wall variant goes at (tx, ty). */
      wallAt: scattered ? scatterAt
        : crystals ? (tx, ty) => (tx & 3) + 4 * (ty & 3) + 16 * crystalsAt(tx, ty)
        : picture ? (tx, ty) => (tx & 3) + 4 * (ty & 3) : (tx, ty) => (tx * 7 + ty * 13) & 3,
      gate: gateTile(floors[0]),
      door: [doorTile(floors[0], 0), doorTile(floors[0], 1)],
    };
  }

  return { tilesFor, drawWallLights, tunnelTile, switchOverlay, jetOverlay, railTile, trainSprite, machineSprite, tableSprite, shelfSprites, shelfAt };
})();
