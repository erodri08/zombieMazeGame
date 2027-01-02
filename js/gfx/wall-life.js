'use strict';
// The small things that move on the walls: swaying flowers, candle flames, glowing lava and so on.
// They're drawn over the still tiles from tiles.js, each in its own time. Most of them rest most of
// the time, so that only a few move at once.

const WallLife = (() => {
  /** Frames into its current spell, for something that happens for `lasts` frames about every `every`, or -1 in between. */
  function spell(seed, frame, every, lasts) {
    const t = (frame + seed * 53) % (every + (seed * 7) % every);
    return t < lasts ? t : -1;
  }
  const hash = (n) => Math.imul(n ^ (n >>> 9), 374761393) >>> 15;
  /** A light cutting out: on and off quickly for `stutter` frames, then off. `t` is from spell(). */
  const cutOut = (t, stutter) => t >= 0 && (t >= stutter || (t >> 2) % 3 === 1);

  /** Make something once for each picture, and keep it. */
  function oncePer(make) {
    const made = new Map();
    return (img) => {
      if (!made.has(img)) made.set(img, make(img));
      return made.get(img);
    };
  }

  /** The [x, y] of every pixel of a tile that's one of `colours`. */
  function pixelsOf(img, colours) {
    const { data } = img.getContext('2d').getImageData(0, 0, TILE, TILE), found = [];
    for (let i = 0; i < TILE * TILE; i++) {
      const colour = '#' + [0, 1, 2].map((k) => data[i * 4 + k].toString(16).padStart(2, '0')).join('');
      if (colours.includes(colour)) found.push([i % TILE, Math.floor(i / TILE), colours.indexOf(colour)]);
    }
    return found;
  }

  // ------------------------------------------------------ one for each theme ----
  // Each gets `w`, the wall: dot(colour, x, y, w, h) draws on it; `thing` is what the wall has on it
  // and `v` its variant; `y0` is how far down that sits; `seed` is a number of its own, 0-1023;
  // `face` says it has floor below it, and `sides` where else there's floor (see Level.openSides).

  /** Garden: the flowers lean one way and back, now and then. */
  function grass({ ctx, tiles, v, face, seed, frame, x, y }) {
    const t = spell(seed, frame, 420, 72), lean = t < 0 ? 0 : [1, 0, -1][Math.floor(t / 24)];
    if (lean) ctx.drawImage(tiles.swayed[lean > 0 ? 1 : 0][face ? 'faces' : 'walls'][v], x, y);
  }

  /** Desert: sand trickles out of some of the cracks. */
  const cracks = oncePer((img) => pixelsOf(img, ['#2e2210']).filter(([, y]) => y > 2 && y < 7));
  function sand({ dot, tiles, thing, v, face, seed, frame }) {
    if ((thing !== 'cracked' && thing !== 'split') || seed % 3 === 0) return;
    const t = spell(seed, frame, 380, 170), from = cracks((face ? tiles.faces : tiles.walls)[v]);
    if (t < 0 || !from.length) return;
    const [x, y] = from[seed % from.length], fall = TILE - y;
    for (let k = 0; k < 5; k++) {
      const at = t * 0.45 - k * 2.6; // it starts, and stops, a grain at a time
      if (at < 0 || t - at / 0.45 > 110) continue;
      dot(k % 2 ? '#fff0b8' : '#e8cc88', x + (k === 3 ? 1 : 0), y + Math.floor(at % (fall - 1)), 1, k % 2 ? 2 : 1);
    }
    if (face && t > 30) dot('#e8cc88', x - 1, 15, 3, 1); // a little heap
  }

  /** Mudflats: muddy water gathers under the moss on a stone, then drips. */
  const mossEdges = oncePer((img) => {
    const moss = pixelsOf(img, ['#4c6a2a', '#6c8a3a']);
    return moss.filter(([x, y]) => x > 0 && x < 15 && y > 1 && y < 9 && !moss.some(([mx, my]) => mx === x && my === y + 1));
  });
  function mud({ dot, tiles, v, seed, frame }) {
    const from = seed % 5 < 2 ? mossEdges(tiles.walls[v]) : [], t = spell(seed, frame, 200, 76);
    if (t < 0 || !from.length) return;
    const [x, y] = from[seed % from.length], fallen = Math.floor(((t - 40) / 9) ** 2);
    if (t < 40) dot(t < 20 ? '#8a6a42' : '#b8905c', x, y + 1, 1, t < 28 ? 1 : 2);
    else if (y + 1 + fallen < 14) { dot('#94703f', x, y + 1 + fallen); dot('#c09a66', x, y + 2 + fallen); }
    else if (t < 72) { dot('#a07c4c', x - 1, 14); dot('#a07c4c', x + 1, 14); dot('#84623a', x - 1, 15, 3, 1); } // splat
  }

  /** Sunset Beach: the huts' windows light up one by one as the sun goes down. */
  function sunset({ dot, thing, y0, seed, dusk }) {
    if (thing !== 'window') return;
    const since = dusk - (0.12 + 0.75 * (seed % 32) / 32);
    if (since < 0 || (since < 0.012 && Math.floor(since * 1000) % 4 === 1)) return;
    dot('rgba(255,214,120,0.3)', 3, 1 + y0, 10, 10);
    dot('#ffffff', 4, 2 + y0, 8, 8);
    dot('#ffcf70', 5, 3 + y0, 6, 6); dot('#fff0b4', 5, 4 + y0, 6, 2);
    dot('#ffffff', 8, 3 + y0, 1, 6);
  }

  /** Crystal caves: a crystal glows softly while you're near it. */
  const glowing = [];
  function glowOf(n) {
    if (glowing[n]) return glowing[n];
    const { colours: [mid, light], ...rest } = Tiles.CRYSTALS[n], c = makeCanvas(TILE, TILE), g = c.getContext('2d');
    Tiles.drawCrystals(g, { ...rest, colours: [light, '#ffffff', mid] });
    const outline = pixelsOf(c, ['#1a1426']);
    for (const [x, y] of outline) { g.clearRect(x, y, 1, 1); g.globalAlpha = 0.6; g.fillStyle = mid; g.fillRect(x, y, 1, 1); g.globalAlpha = 1; }
    return (glowing[n] = c);
  }
  function stone({ ctx, v, x, y, away }) {
    if (v < 16 || away > 3.4) return;
    ctx.globalAlpha = Math.min(4, Math.ceil((3.4 - away) * 2)) * 0.17; // in four steps
    ctx.drawImage(glowOf((v >> 4) - 1), x, y);
    ctx.globalAlpha = 1;
  }

  /** Ocean: a little fish peeks out of the reef, looks about, and goes back in. */
  const FISH = ['.oooo.', 'owooeo', 'owoooo', '.oooo.']; // its nose is on the right
  const FISH_COLOURS = { o: '#f08a3c', w: '#ffffff', e: '#101830' };
  function water({ ctx, seed, frame, sides, x, y }) {
    const right = sides & 2, t = spell(seed, frame, 620, 190);
    if (seed % 3 || !(sides & 10) || t < 0) return;
    const out = Math.round(Math.min(t / 5, (190 - t) / 3, 5)), blink = t > 90 && t < 98;
    ctx.save();
    ctx.beginPath();
    ctx.rect(right ? x + TILE : x - TILE, y, TILE, TILE); // the reef hides the rest of it
    ctx.clip();
    FISH.forEach((row, j) => [...row].forEach((c, i) => {
      if (c === '.') return;
      ctx.fillStyle = FISH_COLOURS[c === 'e' && blink ? 'o' : c];
      ctx.fillRect(right ? x + TILE - 6 + out + i : x + 5 - out - i, y + 5 + (seed & 3) + j, 1, 1);
    }));
    ctx.restore();
  }

  /** Ice: a sparkle here and there, and very rarely the frozen fish blinks. */
  function ice({ dot, thing, y0, seed, frame }) {
    if (thing === 'fish') {
      const t = spell(seed, frame, 700, 30);
      if (t >= 0 && (t < 10 || t >= 20)) { dot('#e89a6a', 6, 6 + y0); dot('#b0683e', 6, 7 + y0); }
    }
    if (seed % 3) return;
    const t = spell(seed + 400, frame, 1100, 30);
    if (t < 0) return;
    const at = hash(seed + Math.floor(frame / 2000)), x = 3 + at % 10, y = 3 + (at >> 4) % 7, size = t < 8 || t >= 22 ? 0 : t < 12 || t >= 18 ? 1 : 2;
    dot('#ffffff', x - size, y, size * 2 + 1, 1); dot('#ffffff', x, y - size, 1, size * 2 + 1);
  }

  /** Volcano: the lava in the cracks slowly brightens and dims, in waves across the walls. */
  const lavaOf = oncePer((img) => {
    const lava = pixelsOf(img, ['#ffb040', '#e8481a', '#5a1a18']);
    return [['#8e3a18', '#6e2016', '#2e1218'], ['#ffe890', '#ff8434', '#a02c1a']].map((colours) => {
      const c = makeCanvas(TILE, TILE), g = c.getContext('2d');
      for (const [x, y, n] of lava) { g.fillStyle = colours[n]; g.fillRect(x, y, 1, 1); }
      return c;
    });
  });
  function fire({ ctx, tiles, v, face, frame, tx, ty, x, y }) {
    const heat = Math.sin(frame / 65 + tx * 0.5 + ty * 0.35), [dim, bright] = lavaOf(tiles.walls[v]), img = heat < 0 ? dim : bright;
    const whole = face ? 11 : TILE; // the foot of the wall is in shadow
    ctx.globalAlpha = Math.round(Math.abs(heat) * 5) * 0.16;
    ctx.drawImage(img, 0, 0, TILE, whole, x, y, TILE, whole);
    ctx.globalAlpha *= 0.5;
    if (face) ctx.drawImage(img, 0, whole, TILE, TILE - whole, x, y + whole, TILE, TILE - whole);
    ctx.globalAlpha = 1;
  }

  /** Castle: candle flames, portraits that watch you, and skulls whose eyes glow. */
  function castle({ dot, thing, y0, seed, frame, toX, toY }) {
    if (thing === 'candles') {
      Tiles.CANDLES.forEach(([x, h], i) => {
        const n = seed + i * 37, beat = (frame + n) >> 3; // a new shape every 8 frames
        const shape = (Math.imul(beat * 31 + n, 374761393) >>> 15) & 7, y = 7 - h + y0;
        const glow = shape === 7 ? 'rgba(255,170,60,0.08)' : shape > 2 ? 'rgba(255,170,60,0.22)' : 'rgba(255,170,60,0.15)';
        dot(glow, x - 2, y, 5, 2); dot(glow, x - 1, y - 1, 3, 4);
        if (shape === 7) { dot('#8a3c14', x, y); dot('#d8701c', x, y + 1); } // nearly out
        else if (shape > 4) dot('#ffb840', x + (shape === 5 ? -1 : 1), y); // leaning
        else if (shape > 2) dot('#ffb840', x, y - 1); // tall
      });
    } else if (thing === 'portrait') {
      const aside = Math.abs(toX) > 0.7 ? Math.sign(toX) : 0, down = Math.abs(toY) > 0.7 ? Math.sign(toY) : 0;
      dot('#b8a898', 6, 4 + y0, 4, 3);
      for (const x of aside < 0 ? [6, 8] : aside > 0 ? [7, 9] : [6, 9]) dot('#e8283a', x, 5 + down + y0);
    } else if (thing === 'skull') {
      const t = spell(seed, frame, 900, 110);
      if (t < 0) return;
      const glow = Math.round(Math.sin((t / 110) * Math.PI) * 4) / 4; // it comes and goes
      for (const x of [6, 9]) { dot(`rgba(255,50,30,${glow})`, x, 5 + y0, 1, 2); dot(`rgba(255,60,30,${glow * 0.3})`, x - 1, 4 + y0, 3, 4); }
    }
  }

  /** Neon city: one sign in three buzzes, and cuts out for a moment. */
  function city({ dot, thing, y0, seed, frame }) {
    if (!['noodles', 'cocktail', 'fish', 'upright'].includes(thing) || seed % 3) return;
    const t = spell(seed, frame, 330, 120);
    if (!cutOut(t, 44) || (t > 100 && (t >> 2) % 2)) return;
    dot('rgba(14,10,24,0.78)', ...(thing === 'upright' ? [4, 1 + y0, 8, 10] : [1, 1 + y0, 13, 9]));
  }

  /** Clouds: their edges slowly puff in and out, and there's a soft flash deep inside one now and then. */
  function wind({ dot, face, seed, frame, sides, tx, ty }) {
    const puff = (along) => Math.round(0.9 + Math.cos((along / 8) * Math.PI * 2) * 0.9 + Math.sin(frame / 55 + along / 13 + (tx + ty) * 0.7) * 1.1);
    for (let k = 0; k < TILE; k++) {
      const across = face && k > 10 ? 0 : puff(ty * TILE + k), up = puff(tx * TILE + k + 3);
      if (sides & 2 && across > 0) { dot('#f4f4f5', TILE, k, across, 1); dot('#b8b8bb', TILE + across - 1, k); }
      if (sides & 8 && across > 0) { dot('#f4f4f5', -across, k, across, 1); dot('#b8b8bb', -across, k); }
      if (sides & 1 && up > 0) { dot('#f4f4f5', k, -up, 1, up); dot('#b8b8bb', k, -up); }
    }
    const t = seed % 4 ? -1 : spell(seed, frame, 2400, 56);
    if (t < 0) return;
    const glow = t < 8 ? t / 8 : t < 16 ? 0.35 : t < 22 ? 1 : (56 - t) / 34; // twice, then it fades
    for (const [r, strength] of [[7, 0.16], [5, 0.2], [3, 0.24]]) {
      for (let y = -r; y <= r; y++) { const half = Math.round(Math.sqrt(r * r - y * y)); dot(`rgba(122,122,128,${(glow * strength).toFixed(2)})`, 8 - half, 7 + y, half * 2, 1); }
    }
  }

  /** Electric: waves run across the screens, needles twitch, and once in a while a fuse flickers. */
  function electric({ dot, thing, y0, seed, frame }) {
    if (thing === 'screen') {
      dot('#12283c', 3, 3 + y0, 10, 6);
      for (let x = 0; x < 10; x++) dot('#6ac8f8', 3 + x, [6, 5, 4, 4, 5, 6, 7, 8, 8, 7][(x + (frame + seed) / 7 | 0) % 10] + y0);
    } else if (thing === 'dial') {
      const t = spell(seed, frame, 320, 60);
      if (t < 0 || (t >> 3) % 2) return;
      dot('#e4dcc0', 8, 4 + y0, 2, 2); // the needle drops
      dot('#c83c28', 7, 4 + y0); dot('#c83c28', 7, 5 + y0);
    } else if (thing === 'lamps') {
      if (cutOut(spell(seed, frame, 900, 80), 56)) { const x = seed & 1 ? 4 : 10; dot('#4a3418', x, 5 + y0, 2, 3); dot('#6a4c24', x, 5 + y0); }
    }
  }

  /** Space station: a failing lamp in each row, screens that jitter, and hatch lights that take turns. */
  function space({ dot, thing, y0, seed, frame }) {
    const t = (frame + seed * 7) % (170 + (seed & 127));
    const out = t < 46 ? (t >> 2) % 3 !== 1 : t < 80 && (seed & 1); // it stutters, and may go dark for a moment
    if (thing === 'lamps') {
      if (out) dot('#1e3350', Tiles.LAMPS[seed % 3], 5 + y0, 1, 2);
    } else if (thing === 'screen') {
      dot('#06102a', 3, 3 + y0, 9, 6);
      const jitter = (k) => (Math.imul(((frame + seed) >> 4) * 7 + k + seed, 374761393) >>> 15) & 3, [line, mark] = out ? ['#2a6a86', '#7a3c78'] : ['#6ae0ff', '#ff7ae0'];
      dot(line, 4, 4 + y0, 2 + (jitter(1) >> 1), 1); dot(line, 4, 6 + y0, 3 + jitter(2), 1); dot(mark, 9, 4 + y0, 2, 1); dot('#8aa4ff', 4, 8 + y0, 1 + jitter(3), 1);
    } else if (thing === 'hatch') {
      dot('#5a4050', ((frame + seed) >> 5) % 2 ? 5 : 9, 6 + y0, 1, 2);
    }
  }

  const LIVELY = { grass, sand, mud, sunset, stone, water, ice, fire, castle, city, wind, electric, space };
  const seedAt = (tx, ty) => ((Math.imul(tx, 73856093) ^ Math.imul(ty, 19349663)) >>> 4) & 1023;

  /**
   * Draw whatever moves on the wall at (tx, ty), over its tile at (x, y) on the screen. `sides`: where
   * it has floor beside it (see Level.openSides). `dusk`: 0-1, how far the sun has gone down.
   */
  function draw(ctx, theme, tx, ty, x, y, { frame, player, dusk, sides }) {
    const live = LIVELY[theme];
    if (!live) return;
    const tiles = Sprites.sheet.tiles[theme], v = tiles.wallAt(tx, ty), face = (sides & 4) > 0;
    const toX = player.x / TILE - tx - 0.5, toY = player.y / TILE - ty - 0.5;
    live({
      ctx, tiles, v, face, sides, tx, ty, x, y, frame, dusk, toX, toY,
      dot: (colour, px, py, w = 1, h = 1) => { ctx.fillStyle = colour; ctx.fillRect(x + px, y + py, w, h); },
      thing: Tiles.onWall(theme, v), y0: face ? 0 : 2 + (theme === 'ice' ? 1 : 0), seed: seedAt(tx, ty), away: Math.hypot(toX, toY),
    });
  }

  /** The electric level's floor fans turn for a few seconds, rarely. Which picture to draw, or 0 for the still one. */
  function fanTurn(tx, ty, frame) {
    const t = spell(seedAt(tx, ty), frame, 1000, 200);
    return t < 0 ? 0 : (t >> (t < 30 || t > 170 ? 3 : 2)) % 3;
  }

  return { draw, fanTurn };
})();
