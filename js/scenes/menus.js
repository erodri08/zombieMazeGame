'use strict';
// =============================================================================
//  Non-gameplay screens: title, how-to-play, high scores, game over, victory.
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

/** Rows of brick tiles along the top and bottom of a menu screen. */
function drawBrickFrame(ctx, theme = 'garden') {
  const t = Sprites.sheet.tiles[theme];
  for (let x = 0; x < VIEW_W; x += TILE) {
    ctx.drawImage(t.wallFace, x, 0);
    ctx.drawImage(t.wall, x, VIEW_H - TILE);
  }
}

// --------------------------------------------------------------- title ----
const TITLE_ITEMS = ['START GAME', 'SETTINGS', 'HOW TO PLAY', 'HIGH SCORES'];
const TITLE_MENU_Y = 100;

class TitleScene {
  constructor(game) {
    this.game = game;
    this.index = 0;
    this.frame = 0;
    Sound.setTempo(1);
    Sound.playSong('title');
  }

  update() {
    this.frame++;
    const choice = TITLE_ITEMS[menuInput(this, TITLE_ITEMS, TITLE_MENU_Y)];
    if (choice === 'START GAME') this.game.setScene(new PlayScene(this.game, new Run()));
    if (choice === 'SETTINGS') this.game.setScene(new SettingsScene(this.game));
    if (choice === 'HOW TO PLAY') this.game.setScene(new HowToScene(this.game));
    if (choice === 'HIGH SCORES') this.game.setScene(new ScoresScene(this.game, -1));
  }

  draw(ctx) {
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawBrickFrame(ctx);

    // Wavy title, one letter at a time.
    // Each letter is 20px wide at this scale; the gap leaves room for the
    // outline and drop shadow so neighbouring letters never touch.
    const wave = (word, y, color, shadow) => {
      const scale = 4;
      const step = 5 * scale + 14;
      let x = Math.round(VIEW_W / 2 - (word.length * step - 14) / 2);
      [...word].forEach((ch, i) => {
        const dy = Math.round(Math.sin(this.frame / 14 + i * 0.6) * 2);
        PixelFont.draw(ctx, ch, x, y + dy, { color, scale, shadow, outline: UI.black });
        x += step;
      });
    };
    wave('ZOMBIE', 20, UI.green, '#2a5a1a');
    wave('MAZE', 54, UI.white, UI.grey);

    drawMenu(ctx, TITLE_ITEMS, this.index, TITLE_MENU_Y, this.frame);
    PixelFont.draw(ctx, 'ARROWS + ENTER, OR CLICK', VIEW_W / 2, TITLE_MENU_Y + TITLE_ITEMS.length * MENU_ROW + 6,
      { color: UI.grey, align: 'center' });

    this.drawParade(ctx);
  }

  /** A survivor running from a conga line of zombies along the bottom. */
  drawParade(ctx) {
    const s = Sprites.sheet;
    const span = VIEW_W + 160;
    const baseX = (this.frame * 0.9) % span - 40;
    const y = VIEW_H - TILE - 18;
    const walk = [0, 1, 0, 2][(this.frame >> 3) % 4];
    ctx.drawImage(s.player.right[walk], Math.round(baseX), y);
    ['garden', 'cellar', 'caves', 'lab'].forEach((theme, i) => {
      const zx = Math.round(baseX - 30 - i * 20);
      ctx.drawImage(s.zombies[theme].right[((this.frame >> 4) + i) % 2], zx, y);
    });
  }
}

// ----------------------------------------------------------- settings ----
const SETTINGS_MENU_Y = 62;

class SettingsScene {
  constructor(game) {
    this.game = game;
    this.index = 0;
    this.frame = 0;
  }

  items() { return [...Settings.labels(), 'BACK']; }

  update() {
    this.frame++;
    if (Input.pressed('pause') || Input.pressed('back')) {
      Sound.sfx('select');
      this.game.setScene(new TitleScene(this.game));
      return;
    }
    const items = this.items();
    const choice = menuInput(this, items, SETTINGS_MENU_Y);
    if (choice === items.length - 1) this.game.setScene(new TitleScene(this.game));
    else if (choice >= 0) Settings.toggle(Settings.OPTIONS[choice].key);
  }

  draw(ctx) {
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawBrickFrame(ctx, 'cellar');
    PixelFont.draw(ctx, 'SETTINGS', VIEW_W / 2, 28, { color: UI.yellow, align: 'center', scale: 2, shadow: UI.dark });
    drawMenu(ctx, this.items(), this.index, SETTINGS_MENU_Y, this.frame);
    drawSettingsNotes(ctx, 140);
  }
}

/** Small print under a settings list (used here and in the pause menu). */
function drawSettingsNotes(ctx, y) {
  PixelFont.draw(ctx, 'EASY MODE LIGHTS THE WHOLE MAZE AND STOPS DAMAGE.', VIEW_W / 2, y, { color: UI.grey, align: 'center' });
  PixelFont.draw(ctx, 'RUNS THAT USE IT ARE NOT SAVED AS HIGH SCORES.', VIEW_W / 2, y + 11, { color: UI.grey, align: 'center' });
  PixelFont.draw(ctx, 'SHORTCUTS: M MAP   N SOUND   C CRT', VIEW_W / 2, y + 28, { color: UI.grey, align: 'center' });
}

// ------------------------------------------------------------ how to ----
class HowToScene {
  constructor(game) {
    this.game = game;
    this.frame = 0;
  }

  update() {
    this.frame++;
    if (anyKeyOrClick()) {
      Sound.sfx('select');
      this.game.setScene(new TitleScene(this.game));
    }
  }

  draw(ctx) {
    const s = Sprites.sheet;
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    Hud.panel(ctx, 6, 6, VIEW_W - 12, VIEW_H - 12);
    PixelFont.draw(ctx, 'HOW TO PLAY', VIEW_W / 2, 14, { color: UI.yellow, align: 'center', scale: 2 });

    // Every line must fit inside the panel: text starts at x=40 and the
    // panel's inner edge is at x=VIEW_W-12, leaving room for 55 characters.
    const steps = [
      [s.key, 'COLLECT EVERY KEY TO UNLOCK THE EXIT.', UI.yellow],
      [s.cure, 'IN THE FINAL STAGE, GRAB THE CURE.', UI.purple],
      [s.humans[0].right[0], 'GO BACK AND TOUCH EVERY ZOMBIE TO HEAL IT.', UI.green],
      [s.heart, 'HEARTS HEAL YOU. ZOMBIES AND ROCKS HURT.', UI.red],
      [s.rock, 'A SHADOW ON THE FLOOR MEANS A ROCK IS COMING!', UI.light],
      [s.player.down[0], 'CORNERED? TURN INVISIBLE FOR 3 SECONDS.', UI.blue],
    ];
    steps.forEach(([img, text, color], i) => {
      const y = 36 + i * 16;
      ctx.drawImage(img, 18, y - 5);
      PixelFont.draw(ctx, text, 40, y, { color });
    });

    const controls = [
      ['ARROWS/WASD', 'MOVE'], ['SHIFT / X', 'INVISIBLE'],
      ['ENTER/SPACE', 'OK'], ['M', 'MAP'],
      ['ESC / P', 'PAUSE'], ['N / C', 'SOUND / CRT'],
    ];
    controls.forEach(([key, what], i) => {
      const x = i % 2 === 0 ? 22 : 200;
      const y = 138 + Math.floor(i / 2) * 12;
      PixelFont.draw(ctx, key, x, y, { color: UI.white });
      PixelFont.draw(ctx, what, x + 72, y, { color: UI.grey });
    });
    if ((this.frame >> 4) % 2 === 0) {
      PixelFont.draw(ctx, 'PRESS ENTER OR CLICK', VIEW_W / 2, 186, { color: UI.yellow, align: 'center' });
    }
  }
}

// ------------------------------------------------------------- scores ----
class ScoresScene {
  constructor(game, highlight) {
    this.game = game;
    this.highlight = highlight;
    this.frame = 0;
  }

  update() {
    this.frame++;
    if (anyKeyOrClick()) {
      Sound.sfx('select');
      this.game.setScene(new TitleScene(this.game));
    }
  }

  draw(ctx) {
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawBrickFrame(ctx, 'caves');
    PixelFont.draw(ctx, 'BEST TIMES', VIEW_W / 2, 26, { color: UI.yellow, align: 'center', scale: 2, shadow: UI.dark });

    const list = Scores.load();
    for (let i = 0; i < Scores.MAX; i++) {
      const entry = list[i];
      const y = 54 + i * 14;
      const hl = i === this.highlight && (this.frame >> 3) % 2 === 0;
      const color = hl ? UI.yellow : entry ? UI.white : UI.grey;
      PixelFont.draw(ctx, `${i + 1}.`, 120, y, { color, align: 'right' });
      PixelFont.draw(ctx, entry ? entry.name : '---', 140, y, { color });
      PixelFont.draw(ctx, entry ? Hud.formatTime(entry.ms) : '--:--.-', 264, y, { color, align: 'right' });
    }
    if ((this.frame >> 4) % 2 === 0) {
      PixelFont.draw(ctx, 'PRESS ENTER OR CLICK', VIEW_W / 2, VIEW_H - 32, { color: UI.grey, align: 'center' });
    }
  }
}

// ---------------------------------------------------------- game over ----
const GAME_OVER_ITEMS = ['CONTINUE (+30 SEC)', 'QUIT TO TITLE'];
const GAME_OVER_MENU_Y = 128;

class GameOverScene {
  constructor(game, run) {
    this.game = game;
    this.run = run;
    this.index = 0;
    this.frame = 0;
  }

  update() {
    this.frame++;
    if (this.frame < 40) return; // don't let a held key skip this screen
    const choice = menuInput(this, GAME_OVER_ITEMS, GAME_OVER_MENU_Y);
    if (choice === 0) {
      const run = this.run;
      run.hearts = CONTINUE_HEARTS;
      run.penaltyMs += CONTINUE_PENALTY_MS;
      run.continues++;
      this.game.setScene(new PlayScene(this.game, run));
    } else if (choice === 1) {
      this.game.setScene(new TitleScene(this.game));
    }
  }

  draw(ctx) {
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const drop = Math.max(0, 40 - this.frame) * 2;
    PixelFont.draw(ctx, 'GAME OVER', VIEW_W / 2, 40 - drop, { color: UI.red, align: 'center', scale: 4, shadow: '#5a1010' });
    const L = LEVELS[this.run.index];
    PixelFont.draw(ctx, `STAGE ${this.run.index + 1} - ${L.name}`, VIEW_W / 2, 84, { color: UI.light, align: 'center' });
    PixelFont.draw(ctx, `TIME ${Hud.formatTime(this.run.timeMs)}`, VIEW_W / 2, 96, { color: UI.grey, align: 'center' });
    if (this.frame >= 40) {
      drawMenu(ctx, GAME_OVER_ITEMS, this.index, GAME_OVER_MENU_Y, this.frame);
      PixelFont.draw(ctx, 'CONTINUING KEEPS YOUR KEYS AND PROGRESS', VIEW_W / 2, 170, { color: UI.grey, align: 'center' });
    }
  }
}

// ---------------------------------------------------------------- win ----
class WinScene {
  static ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.-';
  static LETTER_X = VIEW_W / 2 - 40;
  static LETTER_Y = 112;
  static DONE_Y = 162;

  constructor(game, run) {
    this.game = game;
    this.run = run;
    this.frame = 0;
    this.ms = Math.round(run.timeMs);
    // Easy-mode runs don't go on the high-score table.
    this.rank = run.usedEasy ? -1 : Scores.rankFor(this.ms);
    this.letters = ['A', 'A', 'A'];
    this.cursor = 0;
    Sound.setTempo(1);
    Sound.playSong('heal');
  }

  update() {
    this.frame++;
    if (this.frame < 60) return;
    if (this.rank < 0) {
      if (anyKeyOrClick()) {
        Sound.sfx('select');
        this.game.setScene(new ScoresScene(this.game, -1));
      }
      return;
    }
    this.updateNameEntry();
  }

  updateNameEntry() {
    const A = WinScene.ALPHABET;
    const typed = Input.typedLetters();
    if (typed.length) {
      // Typing letters directly. (Ignore the movement keys that share these letters.)
      for (const ch of typed) {
        this.letters[this.cursor] = ch;
        this.cursor = Math.min(2, this.cursor + 1);
      }
      Sound.sfx('move');
      return;
    }
    const cycle = (dir) => {
      const i = A.indexOf(this.letters[this.cursor]);
      this.letters[this.cursor] = A[(i + dir + A.length) % A.length];
      Sound.sfx('move');
    };
    if (Input.pressed('up')) cycle(1);
    if (Input.pressed('down')) cycle(-1);
    if (Input.pressed('left') || Input.pressed('back')) this.cursor = Math.max(0, this.cursor - 1);
    if (Input.pressed('right')) this.cursor = Math.min(2, this.cursor + 1);

    // Mouse: click the top half of a letter to go forward, bottom half to go back.
    const p = Input.pointer, click = Input.clicked();
    const letterAt = (x, y) => this.letters.findIndex((_, i) => {
      const lx = WinScene.LETTER_X + i * 28;
      return x >= lx - 4 && x < lx + 19 && y >= WinScene.LETTER_Y - 4 && y < WinScene.LETTER_Y + 25;
    });
    const onDone = (x, y) => menuRowAt(['DONE'], WinScene.DONE_Y, x, y) === 0;
    if (letterAt(p.x, p.y) >= 0 || onDone(p.x, p.y)) Input.wantPointerCursor();
    let done = Input.pressed('confirm');
    if (click) {
      const i = letterAt(click.x, click.y);
      if (i >= 0) {
        this.cursor = i;
        cycle(click.y < WinScene.LETTER_Y + 10 ? 1 : -1);
      } else if (onDone(click.x, click.y)) {
        done = true;
      }
    }
    if (done) {
      Sound.sfx('select');
      Scores.add(this.letters.join(''), this.ms);
      this.game.setScene(new ScoresScene(this.game, Scores.rankFor(this.ms) - 1));
    }
  }

  draw(ctx) {
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawBrickFrame(ctx, 'lab');

    // Healed humans celebrating.
    const crowd = Sprites.sheet.humans;
    crowd.forEach((h, i) => {
      const x = Math.round(((i + 1) * VIEW_W) / (crowd.length + 1)) - 8;
      const hop = Math.round(Math.abs(Math.sin(this.frame / 8 + i)) * 5);
      ctx.drawImage(h[i % 2 ? 'left' : 'right'][0], x, VIEW_H - TILE - 18 - hop);
    });

    PixelFont.draw(ctx, 'YOU SAVED EVERYONE!', VIEW_W / 2, 26, { color: UI.green, align: 'center', scale: 2, shadow: '#1a4a1a' });
    PixelFont.draw(ctx, `TIME  ${Hud.formatTime(this.ms)}`, VIEW_W / 2, 52, { color: UI.white, align: 'center' });
    const note = this.run.continues ? `CONTINUES USED: ${this.run.continues}` : 'NO CONTINUES. NICE!';
    PixelFont.draw(ctx, note, VIEW_W / 2, 64, { color: UI.grey, align: 'center' });
    if (this.frame < 60) return;

    if (this.rank < 0) {
      if (this.run.usedEasy) PixelFont.draw(ctx, 'EASY MODE - TIME NOT RECORDED', VIEW_W / 2, 90, { color: UI.blue, align: 'center' });
      if ((this.frame >> 4) % 2 === 0) PixelFont.draw(ctx, 'PRESS ENTER OR CLICK', VIEW_W / 2, 120, { color: UI.yellow, align: 'center' });
      return;
    }
    PixelFont.draw(ctx, `NEW HIGH SCORE! RANK ${this.rank + 1}`, VIEW_W / 2, 84, { color: UI.yellow, align: 'center' });
    PixelFont.draw(ctx, 'ENTER YOUR INITIALS', VIEW_W / 2, 96, { color: UI.light, align: 'center' });
    const scale = 3;
    this.letters.forEach((ch, i) => {
      const x = WinScene.LETTER_X + i * 28;
      const sel = i === this.cursor;
      PixelFont.draw(ctx, ch, x, WinScene.LETTER_Y, { color: sel ? UI.yellow : UI.white, scale });
      if (sel && (this.frame >> 3) % 2 === 0) {
        ctx.fillStyle = UI.yellow;
        ctx.fillRect(x, 136, 15, 2);
      }
    });
    PixelFont.draw(ctx, '↑↓ LETTER  ←→ MOVE  ENTER OK', VIEW_W / 2, 146, { color: UI.grey, align: 'center' });
    drawMenu(ctx, ['DONE'], 0, WinScene.DONE_Y, this.frame);
  }
}
