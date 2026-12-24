'use strict';
// HOW TO PLAY: shown before each level, and from the pause menu.

/** The how-to-play lines for a level: [icon, text, colour]. */
function briefingLines(index) {
  const cfg = LEVELS[index], s = Sprites.sheet, theme = cfg.theme, t = THEMES[theme];
  const lines = [], add = (icon, text, color) => lines.push([icon, text, color]);
  if (cfg.final) {
    add(s.pieces.space, 'YOU HAVE ALL FOURTEEN PIECES. TAKE THEM TO THE LAB.', UI.purple);
    add(s.key, 'THE LAB IS LOCKED. FIND A KEY IN EVERY SECTION.', UI.yellow);
    add(s.zombies.ice.right[0], 'EACH SECTION HAS ITS OWN ZOMBIES AND DANGERS.', UI.light);
    add(s.switchOff, 'YOU WILL NEED THE WIND JETS AND THE DOOR SWITCHES.', UI.electric);
    add(s.cure, 'IN THE LAB, LOCK THE DOOR AND READ THE NOTE.', UI.light);
    add(s.humans[3].right[0], 'WITH THE CURE, ZOMBIES RUN. CATCH THEM ALL TO WIN!', UI.green);
  } else {
    add(s.key, `FIND ALL ${cfg.keys} KEYS, THEN ESCAPE THROUGH THE EXIT.`, UI.yellow);
    // By the later levels you know this, and there's plenty else to explain.
    if (!cfg.secret || theme === 'wind') add(s.zombies[theme].right[0], t.ghost ? 'GHOSTS HURT, AND SOMETIMES DRIFT THROUGH WALLS!' : 'ZOMBIES HURT IF THEY TOUCH YOU.', t.accent);
  }
  add(s.heart, 'HEARTS HEAL YOU. AT FULL HEALTH THEY ADD A BONUS.', UI.red);
  if (!cfg.final) {
    const falls = fallKinds(theme);
    if (falls.includes('quicksand')) {
      if (theme === 'jungle') add(s.themeIcon.mud, 'DARK MUD ON THE GRASS IS QUICKSAND. STEP OFF IT!', '#c08a58');
      else add(s.themeIcon.sand, 'DARKENING SAND IS QUICKSAND. STEP OFF IT FAST!', t.accent);
    }
    if (falls.includes('asteroid')) add(s.rocks.space, 'DODGE ASTEROIDS. METEOR SHOWERS BRING MANY MORE!', '#ffb070');
    if (falls.includes('blackhole')) add(s.themeIcon.space, 'BLACK HOLES OPEN AROUND YOU. STEP AWAY FAST!', '#c77dff');
    if (falls.includes('rock')) {
      const what = { fire: 'A FIREBALL', ice: 'ICE', sunset: 'A COCONUT', castle: 'A BLOCK' }[theme] || 'A ROCK';
      add(s.rocks[theme], `A SHADOW ON THE GROUND? ${what} IS FALLING!`, t.accent);
    }
    const hunter = {
      shark: 'A ZOMBIE SHARK HUNTS YOU EVERY 2 MINUTES. SWIM!',
      snake: 'A GIANT SNAKE HUNTS YOU EVERY 2 MINUTES. RUN!',
      bloodman: 'THE BLOODMAN HUNTS YOU EVERY 2 MINUTES. RUN!',
      alien: 'AN ALIEN SAUCER HUNTS YOU EVERY 2 MINUTES. RUN!',
    }[t.hunter];
    if (hunter) add(s.hunters[t.hunter].icon, hunter, UI.red);
    if (cfg.sunset) add(s.themeIcon.sunset, 'THE SUN IS SETTING. THE LONGER YOU TAKE, THE DARKER!', '#ffc070');
    if (t.haunted) add(s.themeIcon.castle, 'HAUNTINGS PUT OUT YOUR FLASHLIGHT FOR 6 SECONDS.', '#c04858');
    if (t.rain) add(s.themeIcon.water, 'RAINSTORMS SLOW YOU DOWN. THEY LAST 15 SECONDS.', UI.blue);
    if (cfg.secret === 'train') {
      add(s.themeIcon.city, 'THE FRONT OF THE TRAIN HURTS. GET ON FROM THE SIDE!', '#7af0ff');
      add(s.key, Input.say('RIDE TO A HIDDEN STATION. UP, DOWN OR E: HOP OFF.', 'RIDE TO A HIDDEN STATION. UP, DOWN OR USE: HOP OFF.'), UI.yellow);
    }
    if (t.portals) {
      add(s.themeIcon.space, 'PORTALS OPEN AND SHUT. ONE LEADS TO A HIDDEN KEY.', '#ff7ae0');
      add(s.themeIcon.space, "YOU CAN'T MAP SPACE, SO REMEMBER THE WAY.", t.accent);
    }
    if (t.shoot === 'rubble') add(s.zombies.city.right[0], 'CITY ZOMBIES THROW ROCKS ON SIGHT (1/4 HEART).', t.accent);
    if (t.shoot === 'ice') add(s.zombies.ice.right[0], 'ICE ZOMBIES THROW ICE ON SIGHT (1/4 HEART).', t.accent);
    if (t.fires) add(s.fire[0], "FIRES FLARE UP AROUND YOU. DON'T WALK INTO THEM.", t.accent);
    if (t.shoot === 'fireball') add(s.zombies.fire.right[0], 'FIRE ZOMBIES THROW FIREBALLS ON SIGHT (1/4 HEART).', t.accent);
    if (t.jets) add(s.themeIcon.wind, 'WIND JETS BLOW YOU OVER HEDGES, BUT REST AT TIMES.', t.accent);
    if (cfg.secret === 'jets') add(s.key, 'A KEY AND A HEART HIDE WHERE ONLY WIND CAN TAKE YOU.', UI.yellow);
    if (t.shoot === 'stone') add(s.zombies.wind.right[0], 'WIND ZOMBIES THROW STONES FROM FARTHER (1/4 HEART).', t.accent);
    if (t.shoot === 'zap') add(s.zombies.electric.right[0], 'ELECTRIC ZOMBIES ZAP YOU ON SIGHT (1/4 HEART).', t.accent);
    if (falls.includes('strike')) add(s.themeIcon.electric, 'SPARKS ON THE GROUND MEAN LIGHTNING. MOVE!', t.accent);
    if (cfg.surge) add(s.themeIcon.electric, 'THE FLOOR SHOCKS ONCE A MINUTE. STAND ON A GREEN MAT!', '#9affc8');
    if (cfg.doors) add(s.switchOff, Input.say('LOCKED DOOR? FIND ITS SWITCH. PRESS E OR CLICK IT.', 'LOCKED DOOR? FIND ITS SWITCH AND TAP USE BESIDE IT.'), UI.electric);
  }
  add(s.players[theme].down[0], Input.say('CORNERED? SHIFT MAKES YOU INVISIBLE FOR 3 SECONDS.', 'CORNERED? HIDE MAKES YOU INVISIBLE FOR 3 SECONDS.'), UI.blue);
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
