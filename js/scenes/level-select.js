'use strict';
// Choosing a level.

/** Short names for what makes a level dangerous (level select). */
function levelDangers(cfg) {
  if (cfg.final) return ['EVERY DANGER SO FAR'];
  const t = THEMES[cfg.theme], falls = fallKinds(cfg.theme);
  const list = [t.ghost ? 'GHOSTS' : 'ZOMBIES'];
  if (falls.includes('quicksand')) list.push('QUICKSAND');
  if (falls.includes('strike')) list.push('LIGHTNING');
  if (falls.includes('rock')) list.push({ fire: 'FIREBALLS', ice: 'FALLING ICE', sunset: 'FALLING COCONUTS', castle: 'FALLING BLOCKS' }[cfg.theme] || 'FALLING ROCKS');
  if (falls.includes('asteroid')) list.push('ASTEROIDS');
  if (t.meteors) list.push('METEOR SHOWERS');
  if (cfg.sunset) list.push('FADING LIGHT');
  if (t.haunted) list.push('HAUNTINGS');
  if (falls.includes('blackhole')) list.push('BLACK HOLES');
  if (t.hunter) list.push({ shark: 'ZOMBIE SHARK', snake: 'GIANT SNAKE', alien: 'ALIENS', bloodman: 'THE BLOODMAN' }[t.hunter]);
  if (t.shoot) list.push({ ice: 'ICE THROWERS', zap: 'ZAPPERS', fireball: 'FIRE THROWERS', stone: 'STONE THROWERS', rubble: 'ROCK THROWERS' }[t.shoot]);
  if (t.rain) list.push('RAINSTORMS');
  if (cfg.secret === 'train') list.push('A TRAIN');
  if (cfg.surge) list.push('LIVE FLOOR');
  if (t.fires) list.push('FIRES');
  if (t.jets) list.push('WIND JETS');
  if (cfg.doors) list.push('LOCKED DOORS');
  return list;
}

const SELECT_PLAY_Y = 150;
const SELECT_LEFT = { x: 6, y: 86, w: 26, h: 36 };
const SELECT_RIGHT = { x: VIEW_W - 32, y: 86, w: 26, h: 36 };

/** How many levels you can pick: all of them in debug mode (Settings > DEBUG). */
const unlockedLevels = () => (Debug.active ? LEVELS.length : Progress.unlocked);

class LevelSelectScene {
  constructor(game, index = Progress.last) {
    this.game = game;
    this.index = Math.max(0, Math.min(unlockedLevels() - 1, index));
    this.frame = 0;
    this.menu = { index: 0 };
    this.lockedMsg = 0;
    this.slide = 0;
    Sound.setTempo(1);
    Sound.playSong('title');
  }

  update() {
    this.frame++;
    if (this.lockedMsg > 0) this.lockedMsg--;
    if (this.slide !== 0) this.slide -= Math.sign(this.slide) * Math.min(Math.abs(this.slide), 24);
    const p = Input.pointer, click = Input.clicked();
    if ([SELECT_LEFT, SELECT_RIGHT, BACK_BUTTON].some((r) => inRect(r, p))) Input.wantPointerCursor();
    if (backPressed() || inRect(BACK_BUTTON, click)) {
      Sound.sfx('select');
      this.game.setScene(new TitleScene(this.game));
      return;
    }
    if (Input.pressed('left') || inRect(SELECT_LEFT, click)) this.move(-1);
    if (Input.pressed('right') || inRect(SELECT_RIGHT, click)) this.move(1);
    if (menuInput(this.menu, ['PLAY'], SELECT_PLAY_Y) === 0) {
      Progress.setLast(this.index);
      this.game.setScene(new BriefingScene(this.game, this.index));
    }
  }

  move(dir) {
    const next = this.index + dir;
    if (next < 0) return;
    if (next >= unlockedLevels()) {
      // Future levels stay hidden until the one before them is beaten.
      if (next < LEVELS.length) { this.lockedMsg = 120; Sound.sfx('hurt'); }
      return;
    }
    this.index = next;
    this.slide = dir * VIEW_W * 0.5;
    Sound.sfx('move');
  }

  draw(ctx) {
    const cfg = LEVELS[this.index], theme = cfg.theme, t = THEMES[theme], s = Sprites.sheet;
    drawThemeBackdrop(ctx, theme);
    const ox = Math.round(this.slide);

    const px = 44 + ox, pw = VIEW_W - 88;
    Hud.panel(ctx, px, 22, pw, 166, t.accent);
    const cx = VIEW_W / 2 + ox;
    PixelFont.draw(ctx, `LEVEL ${this.index + 1} OF ${LEVELS.length}`, cx, 30, { color: UI.grey, align: 'center' });
    drawLevelName(ctx, cfg.name, cx, 42, pw - 16, { color: t.accent, shadow: t.lo });

    // A little scene: the player facing this level's zombies and its hazard.
    const stageY = 66;
    for (let i = -3; i <= 2; i++) ctx.drawImage(s.tiles[theme].floors[(i + 3) % 4], cx + i * TILE, stageY + 8);
    ctx.drawImage(s.players[theme].right[0], cx - 44, stageY);
    if (cfg.final) {
      ['grass', 'ice', 'fire', 'electric'].forEach((z, i) => ctx.drawImage(s.zombies[z].left[walkFrame(this.frame / 12 + i)], cx - 22 + i * 12, stageY));
    } else {
      ctx.drawImage(s.zombies[theme].left[walkFrame(this.frame / 12)], cx - 14, stageY);
      ctx.drawImage(s.zombies[theme].left[walkFrame(this.frame / 12 + 2)], cx + 4, stageY);
    }
    this.drawHazard(ctx, cfg, cx + 26, stageY);

    PixelFont.wrap(`DANGERS: ${levelDangers(cfg).join(', ')}`, pw - 24).forEach((line, i) => {
      PixelFont.draw(ctx, line, cx, 98 + i * 10, { color: UI.light, align: 'center' });
    });

    const best = LevelScores.best(this.index);
    const bestText = best ? `BEST TIME ${Hud.formatTime(best.ms)}  ${best.name}` : 'NOT BEATEN YET';
    PixelFont.draw(ctx, bestText, cx, 126, { color: best ? UI.yellow : UI.grey, align: 'center' });

    if (ox === 0) drawMenu(ctx, ['PLAY'], 0, SELECT_PLAY_Y, this.frame);
    const hint = this.lockedMsg > 0 ? 'BEAT THIS LEVEL TO UNLOCK THE NEXT ONE' : Input.say('← → CHOOSE   ENTER PLAY', 'TAP < > TO CHOOSE');
    PixelFont.draw(ctx, hint, cx, 172, { color: this.lockedMsg > 0 ? UI.red : UI.grey, align: 'center' });

    // Arrows either side, and a dot per level along the bottom.
    const canLeft = this.index > 0, canRight = this.index + 1 < unlockedLevels();
    const arrow = (glyph, r, on) => {
      const hover = inRect(r, Input.pointer);
      PixelFont.draw(ctx, glyph, r.x + r.w / 2, r.y + 8, {
        color: on ? (hover ? UI.yellow : UI.white) : UI.grey, align: 'center', scale: 3, outline: UI.black,
      });
    };
    arrow('<', SELECT_LEFT, canLeft);
    arrow('>', SELECT_RIGHT, canRight);
    const dotsX = VIEW_W / 2 - (LEVELS.length * 10) / 2;
    for (let i = 0; i < LEVELS.length; i++) {
      ctx.fillStyle = UI.black;
      ctx.fillRect(dotsX + i * 10 - 1, 203, 8, 8);
      ctx.fillStyle = i === this.index ? t.accent : i < unlockedLevels() ? UI.light : UI.dark;
      ctx.fillRect(dotsX + i * 10, 204, 6, 6);
    }
    drawBackButton(ctx);
    if (Debug.active) PixelFont.draw(ctx, 'DEBUG MODE', VIEW_W - 6, 5, { color: UI.blue, align: 'right', outline: UI.black });
  }

  drawHazard(ctx, cfg, x, y) {
    const s = Sprites.sheet, t = THEMES[cfg.theme];
    if (cfg.final) ctx.drawImage(s.cure, x, y + Math.round(Math.sin(this.frame / 12) * 2));
    else if (t.hunter) {
      const img = s.hunters[t.hunter].left[0]; // may be wider than a tile
      ctx.drawImage(img, x - 2, y + Math.max(0, 14 - img.height));
    } else if (cfg.secret === 'train') ctx.drawImage(s.train.left, 0, 0, 34, 16, x - 2, y + 2, 34, 16);
    else if (t.fires) ctx.drawImage(s.fire[(this.frame >> 3) % 2], x, y - 2);
    else if (t.fall === 'rock') ctx.drawImage(s.rocks[cfg.theme], x, y - 2 - Math.abs(Math.round(Math.sin(this.frame / 10) * 4)));
    else if (t.fall === 'quicksand') {
      ctx.fillStyle = '#2e220e';
      ctx.fillRect(x + 2, y + 10, 12, 5);
      ctx.fillRect(x + 4, y + 9, 8, 7);
    } else if (t.fall === 'strike') drawIcon(ctx, s.themeIcon.electric, x, y);
    else drawIcon(ctx, s.themeIcon[cfg.theme], x, y);
  }
}
