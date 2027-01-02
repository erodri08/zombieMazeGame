'use strict';
// Turns the pixel art in js/art/ into pictures at start-up. Each character of the text is a palette
// key and '.' is transparent; sprites get a dark outline and are recoloured for each theme.

const Sprites = (() => {
  // ------------------------------------------------------------- builder ----
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shadeHex(hex, f) {
    const [r, g, b] = hexToRgb(hex);
    const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  }

  /** Part of the way (0-1) from one colour to another. */
  function mixHex(from, to, part) {
    const b = hexToRgb(to);
    return '#' + hexToRgb(from).map((v, i) => Math.round(v + (b[i] - v) * part).toString(16).padStart(2, '0')).join('');
  }

  /** Rasterise rows of palette keys into a canvas, adding a 1px outline. */
  function build(rows, palette, outline = UI.black) {
    const h = rows.length;
    const w = rows[0].length;
    const canvas = makeCanvas(w, h);
    const g = canvas.getContext('2d');
    const img = g.createImageData(w, h);
    const solid = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = rows[y][x];
        if (ch === '.' || !palette[ch]) continue;
        const [r, gr, b] = hexToRgb(palette[ch]);
        const i = (y * w + x) * 4;
        img.data[i] = r; img.data[i + 1] = gr; img.data[i + 2] = b; img.data[i + 3] = 255;
        solid[y * w + x] = 1;
      }
    }
    if (outline) {
      const [r, gr, b] = hexToRgb(outline);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (solid[y * w + x]) continue;
          const near = (x > 0 && solid[y * w + x - 1]) || (x < w - 1 && solid[y * w + x + 1]) ||
                       (y > 0 && solid[(y - 1) * w + x]) || (y < h - 1 && solid[(y + 1) * w + x]);
          if (!near) continue;
          const i = (y * w + x) * 4;
          img.data[i] = r; img.data[i + 1] = gr; img.data[i + 2] = b; img.data[i + 3] = 255;
        }
      }
    }
    g.putImageData(img, 0, 0);
    return canvas;
  }

  function flipH(src) {
    const c = makeCanvas(src.width, src.height);
    const g = c.getContext('2d');
    g.translate(src.width, 0);
    g.scale(-1, 1);
    g.drawImage(src, 0, 0);
    return c;
  }

  /** A see-through copy. */
  function faded(src, alpha) {
    const c = makeCanvas(src.width, src.height);
    const g = c.getContext('2d');
    g.globalAlpha = alpha;
    g.drawImage(src, 0, 0);
    return c;
  }

  /** Build {right, left} frame lists for a walking character. */
  function walker(topRows, legSets, palette) {
    const right = legSets.map((legs) => build(topRows.concat(legs), palette));
    return { right, left: right.map(flipH) };
  }

  /** Move a picture `dx` pixels sideways. */
  const nudge = (rows, dx) => rows.map((row) => (dx > 0 ? '.'.repeat(dx) + row.slice(0, -dx) : dx < 0 ? row.slice(-dx) + '.'.repeat(-dx) : row));

  /** Lay rows over others, wherever they aren't see-through. */
  const overlay = (rows, top) => rows.map((row, y) => [...row].map((ch, x) => (top[y] && top[y][x] !== '.' ? top[y][x] : ch)).join(''));

  /** A zombie's walk in all four directions, like the player's: standing, then a step with each foot. */
  function zombieSet(theme, { skin, dark, hair }) {
    const outfit = ZOMBIE_OUTFITS[theme];
    const worn = Object.entries(RESIDENTS[theme][0].pal).map(([key, colour]) => [key, mixHex(colour, outfit.stain || '#4a4236', 0.3)]);
    const pal = { g: dark, ...Object.fromEntries(worn), ...outfit.pal, G: skin, '#': dark, h: hair, R: '#ff3030', D: '#401010' };
    pal.A = pal[outfit.sleeve || 'T'];
    pal.a = shadeHex(pal.A, 0.75);
    // One shoe is gone and one trouser leg torn: on the right as you face them.
    const dress = (view, rows) => rows.map((row, y) => [...row].map((ch, x) => {
      const ragged = view === 'back' ? x < 8 : x > 7;
      if (ch === 'P') return y === 0 && outfit.tails ? 'T' : y === 1 && (outfit.legs === 'bare' || ragged) ? 'G' : 'N';
      if (ch === 'B') return ragged ? 'G' : 'B';
      return ch;
    }).join('')).map((row, y, all) => {
      const shoe = all[y + 1] && all[y + 1].indexOf('B');
      if (outfit.legs === 'boots' && shoe > 0) return row.slice(0, shoe) + row.slice(shoe, 8).replace(/N/g, 'B') + row.slice(8);
      return outfit.legs === 'fins' && view === 'front' ? row.replace('..BBB', 'BBBBB') : row;
    });
    // The head lolls: `loll` is how far it moves in each frame.
    const frames = (view, legs, loll) => legs.map((l, i) => {
      const hat = outfit.head ? outfit.head[view] || outfit.head : [];
      const head = hat.concat(ZOMBIE_HEAD[view].slice(hat.length));
      const body = overlay(outfit[view].map((row) => `....${row}....`), ZOMBIE_ARMS[view][i]);
      return build([...nudge(head, loll[i]), ...body, ...dress(view, l)], pal);
    });
    const right = frames('side', LEGS_SIDE, [0, 1, 0]);
    return { down: frames('front', LEGS_FRONT, [0, -1, 1]), up: frames('back', LEGS_FRONT, [0, -1, 1]), right, left: right.map(flipH) };
  }

  /** Every pose for one costume (see costumes.js). */
  function playerSet(c) {
    const legs = (sets) => sets.map((rows) => rows.map((row, i) =>
      i !== 1 ? row : c.bareLegs ? row.replace(/P/g, 'S') : c.tallBoots ? row.replace(/P/g, 'B') : row));
    const behind = (rows) => rows.map((row) => row.replace(/./g, (ch) => c.backPal[ch] || ch));
    const front = legs(LEGS_FRONT);
    const side = walker(c.side.concat(c.sideBody), legs(LEGS_SIDE), c.pal);
    return {
      down:  front.map((l) => build(c.front.concat(c.body, l), c.pal)),
      up:    front.map((l) => build(c.back.concat(c.backBody || behind(c.body), l), c.pal)),
      right: side.right,
      left:  side.left,
    };
  }

  const sheet = {};

  function init() {
    sheet.players = {}; // one costume per theme
    for (const [theme, costume] of Object.entries(COSTUMES)) sheet.players[theme] = playerSet(costume);

    sheet.zombies = {};
    sheet.tiles = {};
    sheet.rocks = {};
    sheet.decor = {};
    sheet.themeIcon = {};
    for (const [name, t] of Object.entries(THEMES)) {
      sheet.zombies[name] = zombieSet(name, t.zombie);
      if (t.ghost) for (const [dir, frames] of Object.entries(sheet.zombies[name])) sheet.zombies[name][dir] = frames.map((img) => faded(img, 0.78));
      sheet.tiles[name] = Tiles.tilesFor(t);
      if (t.rock) {
        const [K, k, w] = t.rock;
        sheet.rocks[name] = build(t.block ? ITEMS.block : ITEMS.rock, { K, k, w });
      }
      sheet.decor[name] = (DECOR[name] || []).map((rows) => build(rows, DECOR_PAL[name], null)); // none on electric floors
      sheet.themeIcon[name] = build(THEME_ICONS[name], ICON_PAL[name], null);
    }
    // Hunters: a list of frames for each direction. `icon` is a 16-pixel crop of the front, to fit an icon slot.
    const hunter = (pal, right, up = right, down = right) => {
      const side = right.map((rows) => build(rows, pal)), first = side[0];
      const icon = makeCanvas(TILE, first.height);
      icon.getContext('2d').drawImage(first, -(first.width - TILE), 0);
      return { right: side, left: side.map(flipH), up: up.map((rows) => build(rows, pal)), down: down.map((rows) => build(rows, pal)), icon };
    };
    const flick = (rows) => [rows, rows.map((row) => row.replace(/R/g, '.'))]; // the snake's tongue, out and in
    const stride = (top, legs) => legs.map((l) => top.concat(l));
    sheet.hunters = {
      shark: hunter(SHARK_PAL, [SHARK], [SHARK_UP], [SHARK_DOWN]),
      snake: hunter(SNAKE_PAL, flick(SNAKE_HEAD), flick(SNAKE_UP), flick(SNAKE_DOWN)),
      alien: hunter(SAUCER_PAL, [SAUCER]),
      bloodman: hunter(BLOODMAN_PAL, stride(BLOODMAN.side, BLOODMAN.legsSide), stride(BLOODMAN.back, BLOODMAN.legsFront), stride(BLOODMAN.front, BLOODMAN.legsFront)),
    };
    // The saucer is centred in its icon rather than cropped to one side.
    const saucer = sheet.hunters.alien;
    saucer.icon.getContext('2d').clearRect(0, 0, TILE, SAUCER.length);
    saucer.icon.getContext('2d').drawImage(saucer.right[0], 0, 0, saucer.right[0].width, SAUCER.length, 0, 2, TILE, 8);

    // The scientists, before and after.
    sheet.doctors = {};
    for (const [theme, { pal, head, body, zombie }] of Object.entries(DOCTORS.LOOKS)) {
      const rows = head.concat(body), human = { R: '#202030', D: '#b04848', ...pal };
      sheet.doctors[theme] = { before: build(rows, human), after: build(rows, { ...human, ...DOCTORS.ZOMBIE_LOOK, ...zombie }) };
    }
    // Who each theme's zombies turn back into: its scientist first, then the people who live there.
    sheet.residents = {};
    sheet.healed = {};
    for (const [theme, people] of Object.entries(RESIDENTS)) {
      sheet.residents[theme] = people.map(({ rows, pal }) => build(rows, pal));
      const doctor = sheet.doctors[theme]; // the lab has none of its own
      sheet.healed[theme] = doctor ? [doctor.before, ...sheet.residents[theme]] : sheet.residents[theme];
    }
    sheet.cash = build(DOCTORS.CASH.rows, DOCTORS.CASH.pal);
    sheet.helmet = build(DOCTORS.HELMET.rows, DOCTORS.HELMET.pal);

    // A vial for each piece of the cure, by theme.
    sheet.pieces = {};
    for (const [theme, note] of Object.entries(NOTES)) {
      sheet.pieces[theme] = build(ITEMS.vial, { ...CURE_PAL, L: note.colour, l: '#ffffff' });
    }
    const cityWall = sheet.tiles.city.walls[0];
    sheet.tunnel = { right: Tiles.tunnelTile(cityWall, 1), left: Tiles.tunnelTile(cityWall, -1) };
    sheet.rail = Tiles.railTile();
    const train = Tiles.trainSprite(TRAIN_CARS);
    sheet.train = { right: train, left: flipH(train) };
    sheet.machine = Tiles.machineSprite();
    sheet.table = Tiles.tableSprite();
    sheet.shelves = Tiles.shelfSprites();

    const fire = build(ITEMS.fire, FIRE_PAL, null);
    sheet.fire = [fire, flipH(fire)];
    sheet.switchOff = Tiles.switchOverlay(false);
    sheet.switchOn = Tiles.switchOverlay(true);
    sheet.jet = DIRS.map(Tiles.jetOverlay);

    sheet.key   = build(ITEMS.key, ITEM_PAL);
    sheet.heart = build(ITEMS.heart, ITEM_PAL);
    sheet.cure  = build(ITEMS.cure, CURE_PAL);

    sheet.icon = {
      heart:  build(ICONS.heart, ITEM_PAL, null),
      heartEmpty: build(ICONS.heart, { R: '#3a3a4a', r: '#2a2a36', W: '#4a4a5a' }, null),
      key:    build(ICONS.key, ITEM_PAL, null),
      cure:   build(ICONS.cure, CURE_PAL, null),
      zombie: build(ICONS.zombie, ITEM_PAL, null),
      pause:  build(ICONS.pause, ITEM_PAL, null),
    };
  }

  return { init, sheet };
})();
