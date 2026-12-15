'use strict';
// =============================================================================
//  Non-gameplay screens: title, how-to-play, high scores, game over, victory.
// =============================================================================

/** Shared up/down menu handling. Returns the chosen index, or -1. */
function menuInput(scene, count) {
  if (Input.pressed('up')) { scene.index = (scene.index + count - 1) % count; Sound.sfx('move'); }
  if (Input.pressed('down')) { scene.index = (scene.index + 1) % count; Sound.sfx('move'); }
  if (Input.pressed('confirm')) { Sound.sfx('select'); return scene.index; }
  return -1;
}

function drawMenu(ctx, items, index, y, frame) {
  items.forEach((label, i) => {
    const sel = i === index;
    const color = sel ? UI.yellow : UI.light;
    PixelFont.draw(ctx, label, VIEW_W / 2, y + i * 13, { color, align: 'center', shadow: UI.black });
    if (sel && (frame >> 3) % 4 !== 0) {
      const half = PixelFont.measure(label) / 2;
      PixelFont.draw(ctx, '>', VIEW_W / 2 - half - 10, y + i * 13, { color });
      PixelFont.draw(ctx, '<', VIEW_W / 2 + half + 5, y + i * 13, { color });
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
class TitleScene {
  constructor(game) {
    this.game = game;
    this.index = 0;
    this.frame = 0;
    Sound.playSong('title');
  }

  update() {
    this.frame++;
    const choice = menuInput(this, 3);
    if (choice === 0) this.game.setScene(new PlayScene(this.game, new Run()));
    if (choice === 1) this.game.setScene(new HowToScene(this.game));
    if (choice === 2) this.game.setScene(new ScoresScene(this.game, -1));
  }

  draw(ctx) {
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawBrickFrame(ctx);

    // Wavy title, one letter at a time.
    const wave = (word, y, color, shadow) => {
      const scale = 4;
      let x = VIEW_W / 2 - PixelFont.measure(word, scale) / 2;
      [...word].forEach((ch, i) => {
        const dy = Math.round(Math.sin(this.frame / 14 + i * 0.6) * 2);
        PixelFont.draw(ctx, ch, x, y + dy, { color, scale, shadow, outline: UI.black });
        x += PixelFont.ADVANCE * scale;
      });
    };
    wave('ZOMBIE', 26, UI.green, '#2a5a1a');
    wave('MAZE', 62, UI.white, UI.grey);

    drawMenu(ctx, ['START GAME', 'HOW TO PLAY', 'HIGH SCORES'], this.index, 104, this.frame);
    PixelFont.draw(ctx, 'ARROWS / WASD + ENTER', VIEW_W / 2, 146, { color: UI.grey, align: 'center' });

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

// ------------------------------------------------------------ how to ----
class HowToScene {
  constructor(game) {
    this.game = game;
    this.frame = 0;
  }

  update() {
    this.frame++;
    if (Input.pressed('confirm') || Input.pressed('back') || Input.pressed('pause')) {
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

    const steps = [
      [s.key, 'COLLECT EVERY KEY TO UNLOCK THE EXIT GATE.', UI.yellow],
      [s.cure, 'IN THE FINAL STAGE, GRAB THE CURE.', UI.purple],
      [s.humans[0].right[0], 'WALK BACK THROUGH EVERY STAGE AND TOUCH', UI.green],
      [null, 'EACH ZOMBIE TO HEAL IT. THEN ESCAPE!', UI.green],
      [s.heart, 'HEARTS HEAL YOU. ZOMBIES AND ROCKS HURT.', UI.red],
      [s.rock, 'A SHADOW ON THE FLOOR MEANS A ROCK IS FALLING!', UI.light],
    ];
    steps.forEach(([img, text, color], i) => {
      const y = 36 + i * 17;
      if (img) ctx.drawImage(img, 20, y - 5);
      PixelFont.draw(ctx, text, 42, y, { color });
    });

    const controls = [
      ['ARROWS / WASD', 'MOVE'], ['ENTER / SPACE', 'OK'],
      ['ESC / P', 'PAUSE'], ['M / N / C', 'MAP / SOUND / CRT'],
    ];
    controls.forEach(([key, what], i) => {
      const x = i % 2 === 0 ? 24 : 200;
      const y = 146 + Math.floor(i / 2) * 12;
      PixelFont.draw(ctx, key, x, y, { color: UI.white });
      PixelFont.draw(ctx, what, x + 86, y, { color: UI.grey });
    });
    PixelFont.draw(ctx, 'GAMEPADS WORK TOO.', VIEW_W / 2, 176, { color: UI.grey, align: 'center' });
    if ((this.frame >> 4) % 2 === 0) {
      PixelFont.draw(ctx, 'PRESS ENTER', VIEW_W / 2, 192, { color: UI.yellow, align: 'center' });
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
    if (Input.pressed('confirm') || Input.pressed('back') || Input.pressed('pause')) {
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
      PixelFont.draw(ctx, 'PRESS ENTER', VIEW_W / 2, VIEW_H - 32, { color: UI.grey, align: 'center' });
    }
  }
}

// ---------------------------------------------------------- game over ----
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
    const choice = menuInput(this, 2);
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
      drawMenu(ctx, ['CONTINUE (+30 SEC)', 'QUIT TO TITLE'], this.index, 128, this.frame);
      PixelFont.draw(ctx, 'CONTINUING KEEPS YOUR KEYS AND PROGRESS', VIEW_W / 2, 170, { color: UI.grey, align: 'center' });
    }
  }
}

// ---------------------------------------------------------------- win ----
class WinScene {
  static ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.-';

  constructor(game, run) {
    this.game = game;
    this.run = run;
    this.frame = 0;
    this.ms = Math.round(run.timeMs);
    this.rank = Scores.rankFor(this.ms);
    this.letters = ['A', 'A', 'A'];
    this.cursor = 0;
    Sound.playSong('heal');
  }

  update() {
    this.frame++;
    if (this.frame < 60) return;
    if (this.rank < 0) {
      if (Input.pressed('confirm')) {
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
    if (Input.pressed('confirm')) {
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
    Sprites.sheet.humans.forEach((h, i) => {
      const x = 60 + i * 60;
      const hop = Math.round(Math.abs(Math.sin(this.frame / 8 + i)) * 5);
      ctx.drawImage(h[i % 2 ? 'left' : 'right'][0], x, VIEW_H - TILE - 18 - hop);
    });

    PixelFont.draw(ctx, 'YOU SAVED EVERYONE!', VIEW_W / 2, 26, { color: UI.green, align: 'center', scale: 2, shadow: '#1a4a1a' });
    PixelFont.draw(ctx, `TIME  ${Hud.formatTime(this.ms)}`, VIEW_W / 2, 52, { color: UI.white, align: 'center' });
    const note = this.run.continues ? `CONTINUES USED: ${this.run.continues}` : 'NO CONTINUES. NICE!';
    PixelFont.draw(ctx, note, VIEW_W / 2, 64, { color: UI.grey, align: 'center' });
    if (this.frame < 60) return;

    if (this.rank < 0) {
      if ((this.frame >> 4) % 2 === 0) PixelFont.draw(ctx, 'PRESS ENTER', VIEW_W / 2, 120, { color: UI.yellow, align: 'center' });
      return;
    }
    PixelFont.draw(ctx, `NEW HIGH SCORE! RANK ${this.rank + 1}`, VIEW_W / 2, 84, { color: UI.yellow, align: 'center' });
    PixelFont.draw(ctx, 'ENTER YOUR INITIALS', VIEW_W / 2, 96, { color: UI.light, align: 'center' });
    const scale = 3;
    const startX = VIEW_W / 2 - 40;
    this.letters.forEach((ch, i) => {
      const x = startX + i * 28;
      const sel = i === this.cursor;
      PixelFont.draw(ctx, ch, x, 112, { color: sel ? UI.yellow : UI.white, scale });
      if (sel && (this.frame >> 3) % 2 === 0) {
        ctx.fillStyle = UI.yellow;
        ctx.fillRect(x, 136, 15, 2);
      }
    });
    PixelFont.draw(ctx, '↑↓ LETTER  ←→ MOVE  ENTER OK', VIEW_W / 2, 146, { color: UI.grey, align: 'center' });
  }
}
