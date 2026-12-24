'use strict';
// =============================================================================
//  Level screens: level select, the how-to-play briefing shown before each
//  level (and from the pause menu), game over, and the results screen with
//  each level's leaderboard.
// =============================================================================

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

/** Draw a 16px sprite, or an 8px icon centred in the same space. */
function drawIcon(ctx, img, x, y) {
  const off = img.width < TILE ? (TILE - img.width) / 2 : 0;
  ctx.drawImage(img, x + off, y + off);
}

// ------------------------------------------------------------ level select ----
const SELECT_PLAY_Y = 150;
const SELECT_LEFT = { x: 6, y: 86, w: 26, h: 36 };
const SELECT_RIGHT = { x: VIEW_W - 32, y: 86, w: 26, h: 36 };
const SELECT_BACK = { x: 2, y: 2, w: 48, h: 12 };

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
    if ([SELECT_LEFT, SELECT_RIGHT, SELECT_BACK].some((r) => inRect(r, p))) Input.wantPointerCursor();
    if (backPressed() || inRect(SELECT_BACK, click)) {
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
    PixelFont.draw(ctx, '< BACK', 6, 5, { color: inRect(SELECT_BACK, Input.pointer) ? UI.yellow : UI.white, outline: UI.black });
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

// --------------------------------------------------------------- briefing ----
/** The how-to-play lines for a level: [icon, text, colour]. */
function briefingLines(index) {
  const cfg = LEVELS[index], s = Sprites.sheet, theme = cfg.theme, t = THEMES[theme];
  const lines = [];
  if (cfg.final) {
    lines.push([s.pieces.space, 'YOU HAVE ALL FOURTEEN PIECES. TAKE THEM TO THE LAB.', UI.purple]);
    lines.push([s.key, 'THE LAB IS LOCKED. FIND A KEY IN EVERY SECTION.', UI.yellow]);
    lines.push([s.zombies.ice.right[0], 'EACH SECTION HAS ITS OWN ZOMBIES AND DANGERS.', UI.light]);
    lines.push([s.switchOff, 'YOU WILL NEED THE WIND JETS AND THE DOOR SWITCHES.', '#f0ff40']);
    lines.push([s.cure, 'IN THE LAB, LOCK THE DOOR AND READ THE NOTE.', UI.light]);
    lines.push([s.humans[3].right[0], 'WITH THE CURE, ZOMBIES RUN. CATCH THEM ALL TO WIN!', UI.green]);
  } else {
    lines.push([s.key, `FIND ALL ${cfg.keys} KEYS, THEN ESCAPE THROUGH THE EXIT.`, UI.yellow]);
    // By the later levels you know this, and there's plenty else to explain.
    if (!cfg.secret || theme === 'wind') lines.push([s.zombies[theme].right[0], t.ghost ? 'GHOSTS HURT, AND SOMETIMES DRIFT THROUGH WALLS!' : 'ZOMBIES HURT IF THEY TOUCH YOU.', t.accent]);
  }
  lines.push([s.heart, 'HEARTS HEAL YOU. AT FULL HEALTH THEY ADD A BONUS.', UI.red]);
  if (!cfg.final) {
    const falls = fallKinds(theme);
    if (falls.includes('quicksand')) {
      lines.push(theme === 'jungle'
        ? [s.themeIcon.mud, 'DARK MUD ON THE GRASS IS QUICKSAND. STEP OFF IT!', '#c08a58']
        : [s.themeIcon.sand, 'DARKENING SAND IS QUICKSAND. STEP OFF IT FAST!', t.accent]);
    }
    if (falls.includes('asteroid')) lines.push([s.rocks.space, 'DODGE ASTEROIDS. METEOR SHOWERS BRING MANY MORE!', '#ffb070']);
    if (falls.includes('blackhole')) lines.push([s.themeIcon.space, 'BLACK HOLES OPEN AROUND YOU. STEP AWAY FAST!', '#c77dff']);
    if (falls.includes('rock')) {
      const what = theme === 'fire' ? 'A FIREBALL' : theme === 'ice' ? 'ICE' : theme === 'sunset' ? 'A COCONUT' : theme === 'castle' ? 'A BLOCK' : 'A ROCK';
      lines.push([s.rocks[theme], `A SHADOW ON THE GROUND? ${what} IS FALLING!`, t.accent]);
    }
    const hunter = {
      shark: 'A ZOMBIE SHARK HUNTS YOU EVERY 2 MINUTES. SWIM!',
      snake: 'A GIANT SNAKE HUNTS YOU EVERY 2 MINUTES. RUN!',
      bloodman: 'THE BLOODMAN HUNTS YOU EVERY 2 MINUTES. RUN!',
      alien: 'AN ALIEN SAUCER HUNTS YOU EVERY 2 MINUTES. RUN!',
    }[t.hunter];
    if (hunter) lines.push([s.hunters[t.hunter].icon, hunter, UI.red]);
    if (cfg.sunset) lines.push([s.themeIcon.sunset, 'THE SUN IS SETTING. THE LONGER YOU TAKE, THE DARKER!', '#ffc070']);
    if (t.haunted) lines.push([s.themeIcon.castle, 'HAUNTINGS PUT OUT YOUR FLASHLIGHT FOR 6 SECONDS.', '#c04858']);
    if (t.rain) lines.push([s.themeIcon.water, 'RAINSTORMS SLOW YOU DOWN. THEY LAST 15 SECONDS.', UI.blue]);
    if (cfg.secret === 'train') {
      lines.push([s.themeIcon.city, 'THE FRONT OF THE TRAIN HURTS. GET ON FROM THE SIDE!', '#7af0ff']);
      lines.push([s.key, Input.say('RIDE TO A HIDDEN STATION. UP, DOWN OR E: HOP OFF.', 'RIDE TO A HIDDEN STATION. UP, DOWN OR USE: HOP OFF.'), UI.yellow]);
    }
    if (t.portals) {
      lines.push([s.themeIcon.space, 'PORTALS OPEN AND SHUT. ONE LEADS TO A HIDDEN KEY.', '#ff7ae0']);
      lines.push([s.themeIcon.space, "YOU CAN'T MAP SPACE, SO REMEMBER THE WAY.", t.accent]);
    }
    if (t.shoot === 'rubble') lines.push([s.zombies.city.right[0], 'CITY ZOMBIES THROW ROCKS ON SIGHT (1/4 HEART).', t.accent]);
    if (t.shoot === 'ice') lines.push([s.zombies.ice.right[0], 'ICE ZOMBIES THROW ICE ON SIGHT (1/4 HEART).', t.accent]);
    if (t.fires) lines.push([s.fire[0], "FIRES FLARE UP AROUND YOU. DON'T WALK INTO THEM.", t.accent]);
    if (t.shoot === 'fireball') lines.push([s.zombies.fire.right[0], 'FIRE ZOMBIES THROW FIREBALLS ON SIGHT (1/4 HEART).', t.accent]);
    if (t.jets) lines.push([s.themeIcon.wind, 'WIND JETS BLOW YOU OVER HEDGES, BUT REST AT TIMES.', t.accent]);
    if (cfg.secret === 'jets') lines.push([s.key, 'A KEY AND A HEART HIDE WHERE ONLY WIND CAN TAKE YOU.', UI.yellow]);
    if (t.shoot === 'stone') lines.push([s.zombies.wind.right[0], 'WIND ZOMBIES THROW STONES FROM FARTHER (1/4 HEART).', t.accent]);
    if (t.shoot === 'zap') lines.push([s.zombies.electric.right[0], 'ELECTRIC ZOMBIES ZAP YOU ON SIGHT (1/4 HEART).', t.accent]);
    if (falls.includes('strike')) lines.push([s.themeIcon.electric, 'SPARKS ON THE GROUND MEAN LIGHTNING. MOVE!', t.accent]);
    if (cfg.surge && !cfg.final) lines.push([s.themeIcon.electric, 'THE FLOOR SHOCKS ONCE A MINUTE. STAND ON A GREEN MAT!', '#9affc8']);
    if (cfg.doors) lines.push([s.switchOff, Input.say('LOCKED DOOR? FIND ITS SWITCH. PRESS E OR CLICK IT.', 'LOCKED DOOR? FIND ITS SWITCH AND TAP USE BESIDE IT.'), '#f0ff40']);
  }
  const me = s.players[theme];
  lines.push([me.down[0], Input.say('CORNERED? SHIFT MAKES YOU INVISIBLE FOR 3 SECONDS.', 'CORNERED? HIDE MAKES YOU INVISIBLE FOR 3 SECONDS.'), UI.blue]);
  return lines;
}

class BriefingScene {
  /** `resume`: the paused PlayScene to go back to, when opened from the pause menu. */
  constructor(game, index, resume = null) {
    this.game = game;
    this.index = index;
    this.resume = resume;
    this.frame = 0;
    this.lines = briefingLines(index);
  }

  update() {
    this.frame++;
    if (this.frame < 12) return;
    if (backPressed() && !this.resume) {
      Sound.sfx('select');
      this.game.setScene(new LevelSelectScene(this.game, this.index));
      return;
    }
    if (!anyKeyOrClick()) return;
    Sound.sfx('select');
    if (this.resume) {
      this.resume.paused = true;
      this.game.setScene(this.resume);
    } else {
      this.game.setScene(new PlayScene(this.game, new Run(this.index, Debug.active)));
    }
  }

  draw(ctx) {
    const cfg = LEVELS[this.index], t = THEMES[cfg.theme];
    drawThemeBackdrop(ctx, cfg.theme);
    Hud.panel(ctx, 10, 8, VIEW_W - 20, 200, t.accent);
    PixelFont.draw(ctx, `LEVEL ${this.index + 1} - HOW TO PLAY`, VIEW_W / 2, 16, { color: UI.grey, align: 'center' });
    drawLevelName(ctx, cfg.name, VIEW_W / 2, 27, VIEW_W - 36, { color: t.accent, shadow: t.lo });

    const gap = this.lines.length > 7 ? 14 : 16;
    this.lines.forEach(([img, text, color], i) => {
      const y = 50 + i * gap;
      drawIcon(ctx, img, 20, y - 5);
      PixelFont.draw(ctx, text, 42, y, { color });
    });

    const controls = Input.say('MOVE: ARROWS/WASD   HIDE: SHIFT   PAUSE: ESC', 'MOVE: PAD   HIDE: HIDE BUTTON   PAUSE: II');
    PixelFont.draw(ctx, controls, VIEW_W / 2, 170, { color: UI.grey, align: 'center' });
    if ((this.frame >> 4) % 2 === 0) {
      const prompt = this.resume
        ? Input.say('PRESS ENTER OR CLICK TO GO BACK', 'TAP TO GO BACK')
        : Input.say('PRESS ENTER OR CLICK TO START', 'TAP TO START');
      PixelFont.draw(ctx, prompt, VIEW_W / 2, 188, { color: UI.yellow, align: 'center' });
    }
  }
}

// -------------------------------------------------------------- game over ----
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
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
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

// ---------------------------------------------------------------- results ----
/** The on-screen keyboard for initials on phones and tablets: every key as { key, x, y, w, h }. */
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
    // Debug runs don't go on the leaderboard.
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
      // Typing letters directly. (Skip the movement keys that share these letters.)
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
