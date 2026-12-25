'use strict';
// HOW TO PLAY: everything in a level, with what's new first. Shown the first time you play
// it, and from the pause menu. Keep each line short: it has to be read at a glance on a phone.

/** The guide for a level: cards of { id, icon, title, text, color }. A card is NEW if no earlier level had its id. */
function levelCards(index) {
  const cfg = LEVELS[index], s = Sprites.sheet, theme = cfg.theme, t = THEMES[theme], falls = fallKinds(theme);
  const use = Input.say('PRESS E', 'TAP USE');
  const cards = [], add = (id, icon, title, text, color = t.accent) => cards.push({ id, icon, title, text, color });

  if (cfg.final) {
    add('lab keys', s.key, `FIND ${cfg.keys} KEYS`, 'ONE PER SECTION. THEY OPEN THE LAB.', UI.yellow);
    add('sections', s.zombies.ice.right[0], 'EVERY DANGER SO FAR', 'EACH SECTION HAS ITS OWN.', UI.red);
    add('jets', s.themeIcon.wind, 'WIND JETS AND SWITCHES', `RIDE THE JETS. ${use} AT SWITCHES.`, UI.electric);
    add('lab', s.switchOff, 'THE LAB', 'SHUT THE DOOR, THEN READ THE NOTE.', UI.purple);
    add('cure', s.cure, 'THE CURE', 'ZOMBIES FLEE FROM IT. CATCH THEM ALL TO WIN.', UI.green);
    return cards;
  }

  add('keys', s.key, `FIND ${cfg.keys} KEYS`, 'THEN REACH THE EXIT.', UI.yellow);

  const zombie = s.zombies[theme].right[0];
  const thrown = { ice: 'ICE', fireball: 'FIREBALLS', rubble: 'ROCKS', stone: 'STONES', zap: 'SPARKS' }[t.shoot];
  if (t.ghost) add('ghosts', zombie, 'GHOSTS', 'THEY CAN PASS THROUGH WALLS.');
  else if (thrown) add(`throw ${t.shoot}`, zombie, `ZOMBIES THROW ${thrown}`, 'STAY OUT OF THEIR SIGHT.');
  else if (cfg.aggro) add('chase', zombie, 'ZOMBIES', 'THEY CHASE YOU ON SIGHT.');
  else add('zombies', zombie, 'ZOMBIES', "DON'T LET THEM TOUCH YOU.");
  if (index === 0) add('hearts', s.heart, 'HEARTS', 'PICK THEM UP TO HEAL.', UI.red);

  if (falls.includes('quicksand')) {
    if (theme === 'jungle') add('mud', s.themeIcon.mud, 'QUICKSAND', 'STEP OFF DARK MUD.', '#c08a58');
    else add('quicksand', s.themeIcon.sand, 'QUICKSAND', 'STEP OFF DARK SAND.');
  }
  if (falls.includes('rock')) {
    const what = { fire: 'FIREBALLS', ice: 'ICE', sunset: 'COCONUTS', castle: 'BLOCKS' }[theme] || 'ROCKS';
    add(`falling ${what}`, s.rocks[theme], `FALLING ${what}`, 'STEP OUT OF THE SHADOW.');
  }
  if (falls.includes('strike')) add('lightning', s.themeIcon.electric, 'LIGHTNING', 'MOVE AWAY FROM SPARKS.');
  if (falls.includes('asteroid')) add('asteroids', s.rocks.space, 'ASTEROIDS', 'DODGE THEM. SHOWERS BRING MORE.', '#ffb070');
  if (falls.includes('blackhole')) add('black holes', s.themeIcon.space, 'BLACK HOLES', 'STEP AWAY FAST.', UI.purple);
  if (t.hunter) {
    const title = { shark: 'ZOMBIE SHARK', snake: 'GIANT SNAKE', bloodman: 'THE BLOODMAN', alien: 'ALIEN SAUCER' }[t.hunter];
    add(t.hunter, s.hunters[t.hunter].icon, title, `HUNTS YOU FOR ${(HUNTERS[t.hunter].chase || HUNTER_CHASE) / 60} SECONDS. RUN OR HIDE.`, UI.red);
  }
  if (t.haunted) add('hauntings', s.themeIcon.castle, 'HAUNTINGS', `YOUR LIGHT GOES OUT FOR ${HAUNT_FRAMES / 60} SECONDS.`);
  if (t.rain) add('rain', s.themeIcon.water, 'RAINSTORMS', 'THEY SLOW YOU DOWN.', UI.blue);
  if (t.fires) add('fires', s.fire[0], 'FIRES', "DON'T TOUCH THEM.");
  if (cfg.secret === 'train') {
    add('train', s.themeIcon.city, 'TRAIN', 'THE FRONT HURTS. BOARD FROM THE SIDE.', '#7af0ff');
    add('station', s.key, 'HIDDEN STATION', `RIDE TO ITS KEY. ${use} TO HOP OFF.`, UI.yellow);
  }
  if (t.jets) add('jets', s.themeIcon.wind, 'WIND JETS', 'THEY BLOW YOU OVER WALLS, ON AND OFF.');
  if (cfg.secret === 'jets') add('hidden area', s.key, 'HIDDEN AREA', 'ONLY A JET REACHES ITS KEY.', UI.yellow);
  if (cfg.doors) add('doors', s.switchOff, 'ELECTRIC DOORS', `THEY SHOCK YOU. ${use} AT THEIR SWITCH.`);
  if (cfg.surge) add('live floor', s.themeIcon.electric, 'LIVE FLOOR', 'WHEN IT GLOWS, STAND ON A GREEN MAT.', '#9affc8');
  if (t.portals) add('portals', s.themeIcon.space, 'PORTALS', 'THEY OPEN AND SHUT. ONE LEADS TO A KEY.', '#ff7ae0');
  if (t.noMemory) add('no map', s.themeIcon.space, 'NO MAP', "IT WON'T SHOW WHERE YOU'VE BEEN.");
  return cards;
}

/** `all`: include USE, which there's nothing to try on in level 1. */
function controlCards(all) {
  const s = Sprites.sheet, me = s.players.grass, card = (icon, title, text, color) => ({ icon, title, text, color });
  const cards = [
    card(me.right[1], 'MOVE', Input.say('ARROW KEYS OR W,A,S,D KEYS', 'DRAG THE PAD'), UI.green),
    card(me.down[0], 'TURN INVISIBLE', `${Input.say('PRESS THE SHIFT KEY', 'TAP HIDE')}. LASTS ${INVIS_FRAMES / 60} SECONDS, THEN RECHARGES.`, UI.blue),
    card(s.icon.pause, 'PAUSE', Input.say('ESC KEY. PRESSING M SHOWS OR HIDES THE MAP.', 'TAP II'), UI.light),
  ];
  if (all) cards.push(card(s.switchOff, 'USE', `${Input.say('E', 'TAP USE')}. WORKS SWITCHES AND MORE.`, UI.electric));
  return cards;
}

const CARDS_PER_PAGE = 5;

/** The pages of a level's guide. The controls come first in level 1, and last when opened from the pause menu. */
function guidePages(index, paused) {
  const before = new Set(LEVELS.slice(0, index).flatMap((_, i) => levelCards(i).map((c) => c.id)));
  const cards = levelCards(index).map((c) => ({ ...c, isNew: index > 0 && !before.has(c.id) }));
  const [goal, ...rest] = cards;
  const sorted = LEVELS[index].final ? cards // in the order you'll do them
    : [goal, ...rest.filter((c) => c.isNew), ...rest.filter((c) => !c.isNew)];
  const pages = [];
  for (let i = 0; i < sorted.length; i += CARDS_PER_PAGE) pages.push(sorted.slice(i, i + CARDS_PER_PAGE));
  if (paused) return [...pages, controlCards(true)];
  return index === 0 ? [controlCards(false), ...pages] : pages;
}

/** Start a level, by way of its guide if you haven't seen that yet. */
function startLevel(game, index, guide = !Progress.guideSeen(index)) {
  game.setScene(guide ? new BriefingScene(game, index) : new PlayScene(game, new Run(index, Debug.active)));
}

class BriefingScene {
  /** `resume`: the paused PlayScene to go back to, when opened from the pause menu. */
  constructor(game, index, resume = null) {
    this.game = game;
    this.index = index;
    this.resume = resume;
    this.frame = 0;
    this.page = 0;
    this.pages = guidePages(index, !!resume);
  }

  leave() {
    if (this.resume) this.resume.paused = true;
    this.game.setScene(this.resume || new LevelSelectScene(this.game, this.index));
  }

  update() {
    this.frame++;
    if (this.frame < 12) return;
    const back = backPressed() || inRect(BACK_BUTTON, Input.clicked());
    if (!back && !anyKeyOrClick()) return;
    Sound.sfx('select');
    this.frame = 0;
    if (back) this.leave();
    else if (this.page + 1 < this.pages.length) this.page++;
    else if (this.resume) this.leave();
    else {
      if (!Debug.active) Progress.markGuideSeen(this.index); // debug runs don't save anything
      startLevel(this.game, this.index, false);
    }
  }

  draw(ctx) {
    const cfg = LEVELS[this.index], t = THEMES[cfg.theme], cards = this.pages[this.page], last = this.page + 1 === this.pages.length;
    drawThemeBackdrop(ctx, cfg.theme);
    Hud.panel(ctx, 10, 18, VIEW_W - 20, 180, t.accent);
    drawBackButton(ctx);
    PixelFont.draw(ctx, `LEVEL ${this.index + 1}`, VIEW_W - 6, 5, { color: UI.white, align: 'right', outline: UI.black });
    drawLevelName(ctx, cfg.name, VIEW_W / 2, 25, VIEW_W - 36, { color: t.accent, shadow: t.lo });

    const gap = Math.min(32, 135 / cards.length), top = 46 + (135 - gap * cards.length) / 2;
    cards.forEach((card, i) => {
      const y = Math.round(top + i * gap + (gap - 18) / 2);
      drawIcon(ctx, card.icon, 26, y);
      PixelFont.draw(ctx, card.title, 54, y, { color: card.color });
      if (card.isNew) {
        const x = 54 + PixelFont.measure(card.title) + 8;
        ctx.fillStyle = UI.yellow;
        ctx.fillRect(x - 2, y - 1, PixelFont.measure('NEW') + 4, 9);
        PixelFont.draw(ctx, 'NEW', x, y, { color: UI.black });
      }
      PixelFont.draw(ctx, card.text, 54, y + 11, { color: UI.white });
    });

    if ((this.frame >> 4) % 2 === 0) {
      const verb = !last ? 'FOR MORE' : this.resume ? 'TO GO BACK' : 'TO START';
      PixelFont.draw(ctx, `${Input.say('ENTER', 'TAP')} ${verb}`, VIEW_W / 2, 185, { color: UI.yellow, align: 'center' });
    }
  }
}
