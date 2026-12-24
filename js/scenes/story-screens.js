'use strict';
// The opening story, and the STORY menu that replays the cutscenes you have unlocked.

class StoryScene {
  /** `toLevels`: carry on to level select afterwards (the first time you press Play), rather than the story menu. */
  constructor(game, toLevels) {
    this.game = game;
    this.toLevels = toLevels;
    this.frame = 0;
    this.typed = new Typewriter(STORY, VIEW_W - 64);
  }

  update() {
    this.frame++;
    this.typed.update();
    if (!anyKeyOrClick() || this.frame < 10) return;
    Sound.sfx('select');
    if (!this.typed.done) { this.typed.finish(); return; } // the first press shows all the text
    Progress.markStorySeen();
    this.game.setScene(this.toLevels ? new LevelSelectScene(this.game) : new StoryMenuScene(this.game));
  }

  draw(ctx) {
    const s = Sprites.sheet;
    clearScreen(ctx);
    drawBrickFrame(ctx, 'lab');
    PixelFont.draw(ctx, 'THE STORY', VIEW_W / 2, 26, { color: UI.purple, align: 'center', scale: 2, shadow: UI.dark });

    this.typed.draw(ctx, 32, 50, 11, { color: UI.light });

    // The player, the cure, and the horde in between.
    const y = 160;
    const walk = walkFrame(this.frame / 8);
    ctx.drawImage(s.players.grass.right[walk], 60, y);
    ['grass', 'sand', 'water', 'fire'].forEach((theme, i) => {
      ctx.drawImage(s.zombies[theme].left[walkFrame(this.frame / 12 + i)], 140 + i * 30, y);
    });
    ctx.drawImage(s.cure, 300, y - 2 + Math.round(Math.sin(this.frame / 12) * 2));

    if ((this.frame >> 4) % 2 === 0) {
      const prompt = this.typed.done ? Input.say('PRESS ENTER OR CLICK', 'TAP TO CONTINUE') : Input.say('PRESS ENTER TO SKIP', 'TAP TO SKIP');
      PixelFont.draw(ctx, prompt, VIEW_W / 2, 186, { color: UI.yellow, align: 'center' });
    }
  }
}

// A box for the opening story, then one per level (the last is the ending).
const STORY_GRID = { cols: 8, x: 50, y: 60, step: 36, size: 32 };

class StoryMenuScene {
  /** `index`: the box to start on (0 = the opening, then level numbers). */
  constructor(game, index = 0) {
    this.game = game;
    this.index = index;
    this.count = LEVELS.length + 1;
    this.frame = 0;
    Sound.setTempo(1);
    Sound.playSong('title');
  }

  box(i) {
    const g = STORY_GRID;
    return { x: g.x + (i % g.cols) * g.step, y: g.y + Math.floor(i / g.cols) * g.step, w: g.size, h: g.size };
  }

  unlocked(i) { return i === 0 || Progress.beaten(i - 1); }

  move(by) {
    this.index = (this.index + by + this.count) % this.count;
    Sound.sfx('move');
  }

  update() {
    this.frame++;
    const p = Input.pointer, click = Input.clicked();
    if (inRect(BACK_BUTTON, p)) Input.wantPointerCursor();
    if (backPressed() || inRect(BACK_BUTTON, click)) {
      Sound.sfx('select');
      this.game.setScene(new TitleScene(this.game));
      return;
    }
    if (Input.pressed('left')) this.move(-1);
    if (Input.pressed('right')) this.move(1);
    if (Input.pressed('up')) this.move(-STORY_GRID.cols);
    if (Input.pressed('down')) this.move(STORY_GRID.cols);

    let chosen = Input.pressed('confirm');
    for (let i = 0; i < this.count; i++) {
      if (inRect(this.box(i), p)) {
        Input.wantPointerCursor();
        if (p.moved && i !== this.index) { this.index = i; Sound.sfx('move'); }
      }
      if (inRect(this.box(i), click)) { this.index = i; chosen = true; }
    }
    if (chosen) this.play();
  }

  play() {
    if (!this.unlocked(this.index)) { Sound.sfx('hurt'); return; }
    Sound.sfx('select');
    if (this.index === 0) { this.game.setScene(new StoryScene(this.game, false)); return; }
    this.game.setScene(cutsceneFor(this.game, new Run(this.index - 1), true));
  }

  /** Two lines about the highlighted box. */
  caption() {
    const i = this.index;
    if (i === 0) return ['THE STORY', 'HOW IT ALL BEGAN'];
    const cfg = LEVELS[i - 1], note = NOTES[cfg.theme];
    if (!this.unlocked(i)) return ['LOCKED', `BEAT LEVEL ${i} TO UNLOCK THIS CUTSCENE`];
    return note ? [`LEVEL ${i}: ${cfg.name}`, `${note.doctor} - ${note.piece}`] : ['THE ENDING', cfg.name];
  }

  draw(ctx) {
    const s = Sprites.sheet;
    clearScreen(ctx);
    drawBrickFrame(ctx, 'lab');
    PixelFont.draw(ctx, 'STORY', VIEW_W / 2, 24, { color: UI.purple, align: 'center', scale: 2, shadow: UI.dark });
    PixelFont.draw(ctx, 'REPLAY THE CUTSCENES YOU HAVE UNLOCKED', VIEW_W / 2, 45, { color: UI.grey, align: 'center' });

    for (let i = 0; i < this.count; i++) {
      const b = this.box(i), on = this.unlocked(i), sel = i === this.index;
      ctx.fillStyle = sel ? UI.yellow : on ? UI.grey : UI.dark;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = UI.black;
      ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
      if (!on) {
        PixelFont.draw(ctx, '?', b.x + 16, b.y + 13, { color: UI.grey, align: 'center' });
        continue;
      }
      const theme = i ? LEVELS[i - 1].theme : 'grass';
      ctx.globalAlpha = sel ? 0.8 : 0.45; // the level's own floor behind its picture
      for (let k = 0; k < 4; k++) ctx.drawImage(s.tiles[theme].floors[k], 0, 0, 15, 15, b.x + 1 + (k % 2) * 15, b.y + 1 + (k >> 1) * 15, 15, 15);
      ctx.globalAlpha = 1;
      const img = i === 0 ? s.zombies.grass.right[sel ? walkFrame(this.frame / 12) : 0] : s.pieces[theme] || s.cure;
      ctx.drawImage(img, b.x + 8, b.y + 8 + (sel && i ? Math.round(Math.sin(this.frame / 12)) : 0));
    }

    const [title, detail] = this.caption(), on = this.unlocked(this.index);
    PixelFont.draw(ctx, title, VIEW_W / 2, 145, { color: on ? UI.white : UI.red, align: 'center' });
    PixelFont.draw(ctx, detail, VIEW_W / 2, 158, { color: UI.light, align: 'center' });
    PixelFont.draw(ctx, Input.say('ARROWS CHOOSE   ENTER PLAY   ESC BACK', 'TAP A PICTURE TO PLAY IT'), VIEW_W / 2, 182, { color: UI.grey, align: 'center' });
    drawBackButton(ctx);
  }
}
