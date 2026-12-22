'use strict';
// =============================================================================
//  Shared menu helpers, plus the title, story, settings and debug screens.
// =============================================================================

const MENU_ROW = 13;

/** Which menu row (drawn by drawMenu at `y`) a point is over, or -1. */
function menuRowAt(items, y, px, py) {
  for (let i = 0; i < items.length; i++) {
    const half = PixelFont.measure(items[i]) / 2 + 14;
    const top = y + i * MENU_ROW - 3;
    if (px >= VIEW_W / 2 - half && px <= VIEW_W / 2 + half && py >= top && py < top + MENU_ROW) return i;
  }
  return -1;
}

/**
 * Shared menu handling for keyboard, gamepad and mouse. `state.index` is the
 * highlighted row. Returns the chosen row, or -1.
 */
function menuInput(state, items, y) {
  const count = items.length;
  if (Input.pressed('up')) { state.index = (state.index + count - 1) % count; Sound.sfx('move'); }
  if (Input.pressed('down')) { state.index = (state.index + 1) % count; Sound.sfx('move'); }

  const p = Input.pointer;
  const hover = menuRowAt(items, y, p.x, p.y);
  if (hover >= 0) {
    Input.wantPointerCursor();
    if (p.moved && hover !== state.index) { state.index = hover; Sound.sfx('move'); }
  }
  const click = Input.clicked();
  if (click) {
    const row = menuRowAt(items, y, click.x, click.y);
    if (row >= 0) { state.index = row; Sound.sfx('select'); return row; }
  }
  if (Input.pressed('confirm')) { Sound.sfx('select'); return state.index; }
  return -1;
}

/** "Any key" screens: Enter, Esc, Backspace or a click anywhere. */
function anyKeyOrClick() {
  Input.wantPointerCursor();
  return Input.pressed('confirm') || Input.pressed('back') || Input.pressed('pause') || Input.clicked() !== null;
}

function drawMenu(ctx, items, index, y, frame) {
  items.forEach((label, i) => {
    const sel = i === index;
    const color = sel ? UI.yellow : UI.light;
    PixelFont.draw(ctx, label, VIEW_W / 2, y + i * MENU_ROW, { color, align: 'center', shadow: UI.black });
    if (sel && (frame >> 3) % 4 !== 0) {
      const half = PixelFont.measure(label) / 2;
      PixelFont.draw(ctx, '>', VIEW_W / 2 - half - 10, y + i * MENU_ROW, { color });
      PixelFont.draw(ctx, '<', VIEW_W / 2 + half + 5, y + i * MENU_ROW, { color });
    }
  });
}

/** Rows of wall tiles along the top and bottom of a menu screen. */
function drawBrickFrame(ctx, theme = 'grass') {
  const t = Sprites.sheet.tiles[theme];
  for (let x = 0; x < VIEW_W; x += TILE) {
    ctx.drawImage(t.faces[t.wallAt(x >> 4, 1)], x, 0);
    ctx.drawImage(t.walls[t.wallAt(x >> 4, 0)], x, VIEW_H - TILE);
  }
}

/** A themed floor (with decorations) framed by walls: the backdrop for level screens. */
function drawThemeBackdrop(ctx, theme) {
  const s = Sprites.sheet, t = s.tiles[theme];
  for (let ty = 0; ty * TILE < VIEW_H; ty++) {
    for (let tx = 0; tx * TILE < VIEW_W; tx++) {
      const h = (tx * 7 + ty * 13) % 11;
      ctx.drawImage(t.floors[h % 4], tx * TILE, ty * TILE);
      const decor = s.decor[theme][h % 3]; // electric floors have none
      if ((h === 3 || h === 8) && decor) ctx.drawImage(decor, tx * TILE + 4, ty * TILE + 4);
    }
  }
  for (let x = 0; x < VIEW_W; x += TILE) {
    ctx.drawImage(t.faces[t.wallAt(x >> 4, 1)], x, 0);
    ctx.drawImage(t.walls[t.wallAt(x >> 4, 0)], x, VIEW_H - TILE);
  }
}

/** A level's name in big letters, or small ones if it's too long to fit in `width`. */
function drawLevelName(ctx, name, x, y, width, opts) {
  const big = PixelFont.measure(name, 2) <= width;
  PixelFont.draw(ctx, name, x, big ? y : y + 4, Object.assign({ align: 'center', scale: big ? 2 : 1 }, opts));
}

/** The text you'd use for "go back" on each screen. */
const backPressed = () => Input.pressed('pause') || Input.pressed('back');

// --------------------------------------------------------------- title ----
const TITLE_ITEMS = ['PLAY', 'STORY', 'SETTINGS'];
const TITLE_MENU_Y = 100;
const TITLE_THEMES = LEVELS.map((l) => l.theme);
const PARADE_SPEED = 0.9;
const PARADE_SPAN = VIEW_W + 160;
const REVEAL_FRAMES = 80;

class TitleScene {
  constructor(game) {
    this.game = game;
    this.index = 0;
    this.frame = 0;
    this.jitter = 0;
    Debug.active = false; // back home leaves debug mode (Settings > DEBUG)
    // The very first time the title appears, it fades in pixel by pixel.
    this.reveal = game.booted ? 1 : 0;
    game.booted = true;
    Sound.setTempo(1);
    Sound.playSong('title');
  }

  /** Each lap of the parade along the bottom switches to the next level's theme. */
  get lap() { return Math.floor((this.frame * PARADE_SPEED) / PARADE_SPAN); }
  get theme() { return TITLE_THEMES[this.lap % TITLE_THEMES.length]; }

  update() {
    const lap = this.lap;
    this.frame++;
    if (this.lap !== lap) this.jitter = 24;
    if (this.jitter > 0) this.jitter--;
    if (this.reveal < 1) {
      this.reveal = Math.min(1, this.reveal + 1 / REVEAL_FRAMES);
      if (anyKeyOrClick()) this.reveal = 1;
      return;
    }
    const choice = TITLE_ITEMS[menuInput(this, TITLE_ITEMS, TITLE_MENU_Y)];
    if (choice === 'PLAY') {
      this.game.setScene(Progress.seenStory ? new LevelSelectScene(this.game) : new StoryScene(this.game, true));
    }
    if (choice === 'STORY') this.game.setScene(new StoryMenuScene(this.game));
    if (choice === 'SETTINGS') this.game.setScene(new SettingsScene(this.game));
  }

  draw(ctx) {
    if (this.reveal >= 1) {
      this.drawScreen(ctx);
      return;
    }
    // Draw off-screen, then copy over only the pixels that have "arrived".
    if (!this.buffer) {
      this.buffer = document.createElement('canvas');
      this.buffer.width = VIEW_W;
      this.buffer.height = VIEW_H;
      this.order = new Float32Array(VIEW_W * VIEW_H).map(() => Math.random());
    }
    const g = this.buffer.getContext('2d');
    this.drawScreen(g);
    const img = g.getImageData(0, 0, VIEW_W, VIEW_H);
    const d = img.data;
    for (let i = 0; i < this.order.length; i++) {
      if (this.order[i] < this.reveal) continue;
      d[i * 4] = 11; d[i * 4 + 1] = 11; d[i * 4 + 2] = 18; // UI.black
    }
    ctx.putImageData(img, 0, 0);
  }

  drawScreen(ctx) {
    const theme = this.theme, t = THEMES[theme];
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // When the theme changes the whole screen shakes for a moment, fading out.
    ctx.save();
    if (this.jitter > 0) {
      const amp = Math.ceil(this.jitter / 8);
      const n = (this.frame >> 1) * 53;
      ctx.translate((n % (2 * amp + 1)) - amp, ((n >> 2) % (2 * amp + 1)) - amp);
    }
    drawBrickFrame(ctx, theme);

    // Big letters. They sit still, and each one shakes on its own when the theme changes.
    // Each letter is 20px wide at this scale, plus a small gap. Every shadow and
    // outline is drawn before any letter, so they never cover a neighbour.
    const word = (text, y, color, shadow, seed) => {
      const scale = 4, gap = 6;
      const step = 5 * scale + gap;
      const left = Math.round(VIEW_W / 2 - (text.length * step - gap) / 2);
      const letters = [...text].map((ch, i) => {
        let dx = 0, dy = 0;
        if (this.jitter > 0) {
          const n = (i + seed) * 97 + (this.frame >> 1) * 31;
          dx = (n % 5) - 2;
          dy = ((n >> 3) % 5) - 2;
        }
        return { ch, x: left + i * step + dx, y: y + dy };
      });
      for (const l of letters) PixelFont.draw(ctx, l.ch, l.x, l.y, { color: shadow, scale, shadow, outline: UI.black });
      for (const l of letters) PixelFont.draw(ctx, l.ch, l.x, l.y, { color, scale });
    };
    word('APOCALYPSE', 20, t.accent, t.lo, 0);
    word('LABYRINTH', 54, UI.white, UI.grey, 7);

    drawMenu(ctx, TITLE_ITEMS, this.index, TITLE_MENU_Y, this.frame);
    PixelFont.draw(ctx, Input.say('ARROWS + ENTER, OR CLICK', 'TAP TO CHOOSE'), VIEW_W / 2, TITLE_MENU_Y + TITLE_ITEMS.length * MENU_ROW + 8,
      { color: UI.grey, align: 'center' });

    this.drawParade(ctx, theme);
    ctx.restore();
  }

  /** A survivor running from a conga line of this theme's zombies, on a strip of its floor. */
  drawParade(ctx, theme) {
    const s = Sprites.sheet, tiles = s.tiles[theme];
    const groundY = VIEW_H - 2 * TILE;
    for (let x = 0; x < VIEW_W; x += TILE) {
      ctx.drawImage(tiles.floors[(x >> 4) % 4], x, groundY);
      const decor = s.decor[theme][(x >> 4) % 3]; // electric floors have none
      if ((x >> 4) % 5 === 2 && decor) ctx.drawImage(decor, x + 4, groundY + 4);
    }
    const baseX = ((this.frame * PARADE_SPEED) % PARADE_SPAN) - 40;
    const y = groundY - 4;
    const walk = [0, 1, 0, 2][(this.frame >> 3) % 4];
    ctx.drawImage(s.players[theme].right[walk], Math.round(baseX), y);
    for (let i = 0; i < 4; i++) {
      const zx = Math.round(baseX - 30 - i * 20);
      ctx.drawImage(s.zombies[theme].right[((this.frame >> 4) + i) % 2], zx, y);
    }
  }
}

// --------------------------------------------------------------- story ----
class StoryScene {
  /** `toLevels`: carry on to level select afterwards (the first time you press Play), rather than the story menu. */
  constructor(game, toLevels) {
    this.game = game;
    this.toLevels = toLevels;
    this.frame = 0;
    this.shown = 0;
    this.lines = PixelFont.wrap(STORY, VIEW_W - 64);
    this.total = this.lines.join('').length;
  }

  update() {
    this.frame++;
    this.shown = Math.min(this.total, this.shown + 1.2);
    if (!anyKeyOrClick() || this.frame < 10) return;
    Sound.sfx('select');
    if (this.shown < this.total) {
      this.shown = this.total; // first press shows all the text
      return;
    }
    Progress.markStorySeen();
    this.game.setScene(this.toLevels ? new LevelSelectScene(this.game) : new StoryMenuScene(this.game));
  }

  draw(ctx) {
    const s = Sprites.sheet;
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawBrickFrame(ctx, 'lab');
    PixelFont.draw(ctx, 'THE STORY', VIEW_W / 2, 26, { color: UI.purple, align: 'center', scale: 2, shadow: UI.dark });

    // Typewriter text.
    let left = Math.floor(this.shown);
    this.lines.forEach((line, i) => {
      const part = line.slice(0, Math.max(0, left));
      left -= line.length;
      PixelFont.draw(ctx, part, 32, 50 + i * 11, { color: UI.light });
    });

    // The player, the cure, and the horde in between.
    const y = 160;
    const walk = [0, 1, 0, 2][(this.frame >> 3) % 4];
    ctx.drawImage(s.players.grass.right[walk], 60, y);
    ['grass', 'sand', 'water', 'fire'].forEach((theme, i) => {
      ctx.drawImage(s.zombies[theme].left[((this.frame >> 4) + i) % 2], 140 + i * 30, y);
    });
    ctx.drawImage(s.cure, 300, y - 2 + Math.round(Math.sin(this.frame / 12) * 2));

    if ((this.frame >> 4) % 2 === 0) {
      const prompt = this.shown < this.total ? Input.say('PRESS ENTER TO SKIP', 'TAP TO SKIP') : Input.say('PRESS ENTER OR CLICK', 'TAP TO CONTINUE');
      PixelFont.draw(ctx, prompt, VIEW_W / 2, 186, { color: UI.yellow, align: 'center' });
    }
  }
}

// ----------------------------------------------------------- settings ----
const SETTINGS_MENU_Y = 62;
const DEBUG_MENU_Y = 54;
const RESTART_ITEMS = ['NO, KEEP PLAYING', 'YES, START OVER'];

class SettingsScene {
  constructor(game) {
    this.game = game;
    this.index = 0;
    this.frame = 0;
    this.confirming = false; // asking "are you sure?" about RESTART GAME
    this.restarted = false;
  }

  items() { return this.confirming ? RESTART_ITEMS : [...Settings.labels(false), 'RESTART GAME', 'DEBUG', 'BACK']; }

  update() {
    this.frame++;
    if (backPressed()) {
      Sound.sfx('select');
      if (this.confirming) { this.confirming = false; this.index = 0; } else this.game.setScene(new TitleScene(this.game));
      return;
    }
    const items = this.items();
    const choice = items[menuInput(this, items, SETTINGS_MENU_Y)];
    if (choice === undefined) return;
    if (this.confirming) {
      if (choice === RESTART_ITEMS[1]) { Progress.reset(); this.restarted = true; }
      this.confirming = false;
      this.index = 0;
    } else if (choice === 'BACK') this.game.setScene(new TitleScene(this.game));
    else if (choice === 'RESTART GAME') {
      this.confirming = true;
      this.index = 0;
    } else if (choice === 'DEBUG') {
      this.game.setScene(new DebugScene(this.game));
    } else Settings.toggle(Settings.options(false)[this.index].key);
  }

  draw(ctx) {
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawBrickFrame(ctx, 'stone');
    PixelFont.draw(ctx, 'SETTINGS', VIEW_W / 2, 28, { color: UI.yellow, align: 'center', scale: 2, shadow: UI.dark });
    drawMenu(ctx, this.items(), this.index, SETTINGS_MENU_Y, this.frame);
    const note = (text, y, color = UI.grey) => PixelFont.draw(ctx, text, VIEW_W / 2, y, { color, align: 'center' });
    if (this.confirming) {
      note('START AGAIN FROM LEVEL 1?', 110, UI.red);
      note('LEVELS AND CURE PIECES ARE LOST. BEST TIMES ARE KEPT.', 124);
      return;
    }
    if (this.restarted) note('GAME RESTARTED. GOOD LUCK!', 132, UI.green);
    note('DEBUG: TEST ANY LEVEL WITH FULL LIGHT,', 146);
    note('NO DAMAGE, CLICK TO WALK OR EXTRA SPEED.', 157);
    note('SHORTCUTS: M MAP   N SOUND   C CRT', 174);
  }
}

// --------------------------------------------------------------- debug ----
/** Settings > DEBUG: pick the debug switches, then choose any level to test. */
class DebugScene {
  constructor(game) {
    this.game = game;
    this.index = 0;
    this.frame = 0;
  }

  items() { return [...Debug.labels(), 'CHOOSE LEVEL', 'BACK']; }

  update() {
    this.frame++;
    const back = () => this.game.setScene(new SettingsScene(this.game));
    if (backPressed()) {
      Sound.sfx('select');
      back();
      return;
    }
    const items = this.items();
    const choice = items[menuInput(this, items, DEBUG_MENU_Y)];
    if (choice === undefined) return;
    if (choice === 'BACK') back();
    else if (choice === 'CHOOSE LEVEL') {
      Debug.active = true; // every level unlocked until you go back to the title
      this.game.setScene(new LevelSelectScene(this.game, 0));
    } else Debug.toggle(Debug.options()[this.index].key);
  }

  draw(ctx) {
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawBrickFrame(ctx, 'stone');
    PixelFont.draw(ctx, 'DEBUG', VIEW_W / 2, 28, { color: UI.blue, align: 'center', scale: 2, shadow: UI.dark });
    drawMenu(ctx, this.items(), this.index, DEBUG_MENU_Y, this.frame);
    const note = (text, y) => PixelFont.draw(ctx, text, VIEW_W / 2, y, { color: UI.grey, align: 'center' });
    note('FOR TESTING: EVERY LEVEL IS UNLOCKED.', 152);
    note('TIMES ARE NOT SAVED AND NOTHING NEW UNLOCKS.', 163);
    note('THESE CAN ALSO BE CHANGED FROM THE PAUSE MENU.', 178);
  }
}
