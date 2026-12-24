'use strict';
// The title screen.

const TITLE_ITEMS = ['PLAY', 'STORY', 'SETTINGS'];
const TITLE_MENU_Y = 100;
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
  get theme() { return LEVELS[this.lap % LEVELS.length].theme; }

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
      this.buffer = makeCanvas(VIEW_W, VIEW_H);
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
    clearScreen(ctx);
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
    const walk = walkFrame(this.frame / 8);
    ctx.drawImage(s.players[theme].right[walk], Math.round(baseX), y);
    for (let i = 0; i < 4; i++) {
      const zx = Math.round(baseX - 30 - i * 20);
      ctx.drawImage(s.zombies[theme].right[walkFrame(this.frame / 12 + i)], zx, y);
    }
  }
}
