'use strict';
// Game over, and the results of a level: your time, initials and the best times.

const GAME_OVER_ITEMS = ['CONTINUE (+30 SEC)', 'RETRY LEVEL', 'LEVEL SELECT'];
const GAME_OVER_MENU_Y = 124;

class GameOverScene {
  constructor(game, play) {
    this.game = game;
    this.play = play;
    this.index = 0;
    this.frame = 0;
  }

  update() {
    this.frame++;
    if (this.frame < 40) return; // don't let a held key skip this screen
    const choice = GAME_OVER_ITEMS[menuInput(this, GAME_OVER_ITEMS, GAME_OVER_MENU_Y)];
    const level = this.play.run.index;
    if (choice === 'CONTINUE (+30 SEC)') {
      this.play.revive();
      this.game.setScene(this.play);
    } else if (choice === 'RETRY LEVEL') {
      this.game.setScene(new PlayScene(this.game, new Run(level, Debug.active)));
    } else if (choice === 'LEVEL SELECT') {
      this.game.setScene(new LevelSelectScene(this.game, level));
    }
  }

  draw(ctx) {
    clearScreen(ctx);
    const run = this.play.run;
    const drop = Math.max(0, 40 - this.frame) * 2;
    PixelFont.draw(ctx, 'GAME OVER', VIEW_W / 2, 40 - drop, { color: UI.red, align: 'center', scale: 4, shadow: '#5a1010' });
    PixelFont.draw(ctx, `LEVEL ${run.index + 1} - ${run.cfg.name}`, VIEW_W / 2, 84, { color: UI.light, align: 'center' });
    PixelFont.draw(ctx, `TIME ${Hud.formatTime(run.timeMs)}`, VIEW_W / 2, 96, { color: UI.grey, align: 'center' });
    if (this.frame >= 40) {
      drawMenu(ctx, GAME_OVER_ITEMS, this.index, GAME_OVER_MENU_Y, this.frame);
      PixelFont.draw(ctx, 'CONTINUE PICKS UP RIGHT WHERE YOU FELL', VIEW_W / 2, 176, { color: UI.grey, align: 'center' });
    }
  }
}

const NAME_KEYS = (() => {
  const W = 32, H = 25, X = (VIEW_W - 10 * W) / 2, Y = 114;
  const row = (keys, r, x) => keys.map((key) => {
    const w = key.length > 1 ? 1.5 * W : W, at = { key, x, y: Y + r * H, w, h: H };
    x += w;
    return at;
  });
  return [...row([...'QWERTYUIOP'], 0, X), ...row([...'ASDFGHJKL'], 1, X + W / 2), ...row(['BACK', ...'ZXCVBNM', 'OK'], 2, X)];
})();

class ResultsScene {
  static ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.-';
  static LETTER_X = VIEW_W / 2 - 40;
  static DONE_Y = 150;
  static MENU_Y = 142;

  constructor(game, run) {
    this.game = game;
    this.run = run;
    this.frame = 0;
    this.ms = Math.round(run.timeMs);
    this.rank = run.debug ? -1 : LevelScores.rankFor(run.index, this.ms);
    this.entering = this.rank >= 0;
    this.highlight = -1;
    this.letters = [...LevelScores.lastName()];
    this.cursor = 0;
    this.menu = { index: 0 };
    const last = run.index === LEVELS.length - 1;
    this.items = last ? ['PLAY AGAIN', 'LEVEL SELECT', 'TITLE'] : ['NEXT LEVEL', 'RETRY', 'LEVEL SELECT'];
    Sound.setTempo(1);
    Sound.playSong('heal');
  }

  /** Touch screens get a keyboard, so the letters move up to make room. */
  get letterY() { return Input.touch ? 82 : 100; }

  update() {
    this.frame++;
    if (this.frame < 50) return;
    if (this.entering) return this.updateNameEntry();
    const choice = this.items[menuInput(this.menu, this.items, ResultsScene.MENU_Y)];
    const i = this.run.index;
    if (choice === 'NEXT LEVEL') this.game.setScene(new BriefingScene(this.game, i + 1));
    else if (choice === 'RETRY' || choice === 'PLAY AGAIN') this.game.setScene(new BriefingScene(this.game, i));
    else if (choice === 'LEVEL SELECT') this.game.setScene(new LevelSelectScene(this.game, Math.min(i + 1, LEVELS.length - 1)));
    else if (choice === 'TITLE') this.game.setScene(new TitleScene(this.game));
  }

  updateNameEntry() {
    const A = ResultsScene.ALPHABET;
    const cycle = (dir) => {
      const i = A.indexOf(this.letters[this.cursor]);
      this.letters[this.cursor] = A[(i + dir + A.length) % A.length];
      Sound.sfx('move');
    };
    const typed = Input.typedLetters();
    if (typed.length) {
      // Typing letters. (WASD are letters here, not directions.)
      for (const ch of typed) this.typeLetter(ch);
    } else {
      if (Input.pressed('up')) cycle(1);
      if (Input.pressed('down')) cycle(-1);
      if (Input.pressed('left') || Input.pressed('back')) this.cursor = Math.max(0, this.cursor - 1);
      if (Input.pressed('right')) this.cursor = Math.min(2, this.cursor + 1);
    }

    // Mouse: click the top half of a letter to go forward, bottom half to go back.
    // Touch: tap a letter to change that one, and use the keyboard.
    const p = Input.pointer, click = Input.clicked();
    const letterAt = (x, y) => this.letters.findIndex((_, i) => {
      const lx = ResultsScene.LETTER_X + i * 28;
      return x >= lx - 4 && x < lx + 19 && y >= this.letterY - 4 && y < this.letterY + 28;
    });
    const onDone = (x, y) => !Input.touch && menuRowAt(['DONE'], ResultsScene.DONE_Y, x, y) === 0;
    if (letterAt(p.x, p.y) >= 0 || onDone(p.x, p.y)) Input.wantPointerCursor();
    let done = !typed.length && Input.pressed('confirm'); // E and Z are letters here, not "OK"
    if (click) {
      const i = letterAt(click.x, click.y);
      if (i >= 0) {
        this.cursor = i;
        if (Input.touch) Sound.sfx('move');
        else cycle(click.y < this.letterY + 10 ? 1 : -1);
      } else if (onDone(click.x, click.y)) {
        done = true;
      } else if (Input.touch) {
        const hit = NAME_KEYS.find((k) => inRect(k, click));
        if (hit) this.tapped = { key: hit.key, t: this.frame };
        if (hit && hit.key === 'OK') done = true;
        else if (hit && hit.key === 'BACK') { this.cursor = Math.max(0, this.cursor - 1); Sound.sfx('move'); }
        else if (hit) this.typeLetter(hit.key);
      }
    }
    if (done) {
      Sound.sfx('select');
      this.highlight = LevelScores.add(this.run.index, this.letters.join(''), this.ms);
      this.entering = false;
    }
  }

  /** Put a letter in the highlighted place and move on to the next. */
  typeLetter(ch) {
    this.letters[this.cursor] = ch;
    this.cursor = Math.min(2, this.cursor + 1);
    Sound.sfx('move');
  }

  drawKeyboard(ctx) {
    for (const { key, x, y, w, h } of NAME_KEYS) {
      const lit = this.tapped && this.tapped.key === key && this.frame - this.tapped.t < 10;
      ctx.fillStyle = key === 'OK' ? UI.green : lit ? UI.yellow : UI.grey;
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      ctx.fillStyle = lit ? UI.yellow : UI.dark;
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      const scale = key.length > 1 ? 1 : 2;
      PixelFont.draw(ctx, key, x + w / 2, y + (scale > 1 ? 6 : 9), { color: lit ? UI.black : key === 'OK' ? UI.green : UI.white, align: 'center', scale });
    }
  }

  draw(ctx) {
    const run = this.run, cfg = run.cfg, t = THEMES[cfg.theme];
    const keyboard = this.entering && Input.touch && this.frame >= 50;
    drawThemeBackdrop(ctx, cfg.theme);
    Hud.panel(ctx, 24, 6, VIEW_W - 48, keyboard ? 192 : 180, t.accent);
    const title = cfg.final ? 'YOU SAVED EVERYONE!' : 'LEVEL COMPLETE!';
    PixelFont.draw(ctx, title, VIEW_W / 2, 14, { color: cfg.final ? UI.green : t.accent, align: 'center', scale: 2, shadow: UI.dark });
    PixelFont.draw(ctx, `LEVEL ${run.index + 1} - ${cfg.name}`, VIEW_W / 2, 34, { color: UI.grey, align: 'center' });
    PixelFont.draw(ctx, `TIME  ${Hud.formatTime(this.ms)}`, VIEW_W / 2, 46, { color: UI.white, align: 'center' });
    let note = run.continues ? `CONTINUES USED: ${run.continues} (+30 SEC EACH)` : 'NO CONTINUES. NICE!';
    if (run.debug) note = 'DEBUG MODE - TIME NOT RECORDED';
    PixelFont.draw(ctx, note, VIEW_W / 2, 57, { color: run.debug ? UI.blue : UI.grey, align: 'center' });
    if (cfg.final && !keyboard) this.drawCrowd(ctx);
    if (this.frame < 50) return;

    if (this.entering) {
      const title = `NEW BEST TIME! RANK ${this.rank + 1}`;
      PixelFont.draw(ctx, keyboard ? `${title}. YOUR INITIALS?` : title, VIEW_W / 2, keyboard ? 69 : 74, { color: UI.yellow, align: 'center' });
      if (!keyboard) PixelFont.draw(ctx, 'ENTER YOUR INITIALS', VIEW_W / 2, 86, { color: UI.light, align: 'center' });
      this.letters.forEach((ch, i) => {
        const x = ResultsScene.LETTER_X + i * 28;
        const sel = i === this.cursor;
        PixelFont.draw(ctx, ch, x, this.letterY, { color: sel ? UI.yellow : UI.white, scale: 3 });
        if (sel && (this.frame >> 3) % 2 === 0) {
          ctx.fillStyle = UI.yellow;
          ctx.fillRect(x, this.letterY + 24, 15, 2);
        }
      });
      if (keyboard) { this.drawKeyboard(ctx); return; }
      PixelFont.draw(ctx, '↑↓ LETTER  ←→ MOVE  ENTER OK', VIEW_W / 2, 134, { color: UI.grey, align: 'center' });
      drawMenu(ctx, ['DONE'], 0, ResultsScene.DONE_Y, this.frame);
      return;
    }

    // This level's leaderboard.
    PixelFont.draw(ctx, 'BEST TIMES', VIEW_W / 2, 72, { color: UI.yellow, align: 'center' });
    const list = LevelScores.list(run.index);
    for (let i = 0; i < LevelScores.MAX; i++) {
      const entry = list[i];
      const y = 84 + i * 10;
      const hl = i === this.highlight && (this.frame >> 3) % 2 === 0;
      const color = hl ? UI.yellow : entry ? UI.white : UI.grey;
      PixelFont.draw(ctx, `${i + 1}.`, 140, y, { color, align: 'right' });
      PixelFont.draw(ctx, entry ? entry.name : '---', 152, y, { color });
      PixelFont.draw(ctx, entry ? Hud.formatTime(entry.ms) : '--:--.-', 250, y, { color, align: 'right' });
    }
    drawMenu(ctx, this.items, this.menu.index, ResultsScene.MENU_Y, this.frame);
  }

  /** Everyone you healed, celebrating along the bottom. */
  drawCrowd(ctx) {
    const crowd = Sprites.sheet.humans;
    crowd.forEach((h, i) => {
      const x = Math.round(((i + 1) * VIEW_W) / (crowd.length + 1)) - 8;
      const hop = Math.round(Math.abs(Math.sin(this.frame / 8 + i)) * 5);
      ctx.drawImage(h[i % 2 ? 'left' : 'right'][0], x, VIEW_H - TILE - 14 - hop);
    });
  }
}
