'use strict';
// HOW TO PLAY: everything in a level, with what's new first. Shown the first time you play
// it, and from the pause menu. Say what it does and what to do about it, in two lines at most:
// it has to be read at a glance on a phone.

/** The guide for a level: cards of { id, icon, title, text, color }. A card is NEW if no earlier level had its id. */
function levelCards(index) {
  const cfg = LEVELS[index], s = Sprites.sheet, theme = cfg.theme, t = THEMES[theme], falls = fallKinds(theme);
  const use = Input.say('PRESS E', 'TAP USE');
  const cards = [], add = (id, icon, title, text, color = t.accent) => cards.push({ id, icon, title, text, color });

  if (cfg.final) {
    add('lab keys', s.key, `FIND ${cfg.keys} KEYS`, 'ONE IN EACH SECTION. FIND THEM ALL TO OPEN THE LAB AT THE END.', UI.yellow);
    add('sections', s.zombies.ice.right[0], 'EVERY DANGER SO FAR', 'EACH SECTION HAS THE ZOMBIES AND DANGERS OF AN EARLIER LEVEL.', UI.red);
    add('jets', s.themeIcon.wind, 'WIND JETS AND SWITCHES', `RIDE A WIND JET TO CROSS THE CLOUDS. ${use} AT THE SWITCH TO OPEN THE ELECTRIC DOOR.`, UI.electric);
    add('lab', s.switchOff, 'THE LAB', 'ZOMBIES FOLLOW YOU THERE. SHUT THE DOOR WITH THE SWITCH INSIDE, THEN READ THE NOTE.', UI.purple);
    add('cure', s.cure, 'THE CURE', 'ZOMBIES RUN FROM YOU ONCE YOU HAVE IT. TOUCH EVERY ONE OF THEM TO HEAL THEM AND WIN.', UI.green);
    return cards;
  }

  add('keys', s.key, `FIND ${cfg.keys} KEYS`, 'FIND THEM ALL TO OPEN THE EXIT, THEN FOLLOW THE ARROW TO IT.', UI.yellow);

  const zombie = s.zombies[theme].right[0];
  const thrown = { ice: 'ICE', fireball: 'FIREBALLS', rubble: 'ROCKS', stone: 'STONES', zap: 'SPARKS' }[t.shoot];
  if (t.ghost) add('ghosts', zombie, 'GHOSTS', 'THEY CHASE YOU LIKE ZOMBIES, AND SOMETIMES DRIFT THROUGH WALLS.');
  else if (thrown) add(`throw ${t.shoot}`, zombie, `ZOMBIES THROW ${thrown}`, 'THEY THROW WHEN THEY SEE YOU FROM A DISTANCE. EACH HIT COSTS A QUARTER OF A HEART.');
  else if (cfg.aggro) add('chase', zombie, 'ZOMBIES', 'IF ONE SEES YOU UP CLOSE, IT CHASES YOU. TOUCHING IT COSTS A HEART.');
  else add('zombies', zombie, 'ZOMBIES', 'TOUCHING ONE COSTS A HEART. KEEP AWAY FROM THEM.');
  if (index === 0) add('hearts', s.heart, 'HEARTS', 'PICK ONE UP TO GET A HEART BACK, OR A BONUS HEART IF YOU HAVE THEM ALL.', UI.red);

  if (falls.includes('quicksand')) {
    if (theme === 'jungle') add('mud', s.themeIcon.mud, 'QUICKSAND', 'THE GROUND TURNS TO DARK MUD, THEN SWALLOWS YOU. STEP OFF IT OR LOSE A HEART.', '#c08a58');
    else add('quicksand', s.themeIcon.sand, 'QUICKSAND', 'THE SAND TURNS DARK, THEN SWALLOWS YOU. STEP OFF IT OR LOSE A HEART.');
  }
  if (falls.includes('rock')) {
    const what = { fire: 'FIREBALLS', ice: 'ICE', sunset: 'COCONUTS', castle: 'BLOCKS' }[theme] || 'ROCKS';
    if (t.drift) add('drift', s.rocks[theme], 'BLOWN ROCKS', 'THE WIND SHIFTS THEM AS THEY FALL. WATCH THE SHADOW: IT CAN MOVE A STEP ANY WAY.');
    else add(`falling ${what}`, s.rocks[theme], `FALLING ${what}`, 'A SHADOW WITH A RED ! SHOWS WHERE ONE WILL LAND. MOVE AWAY OR LOSE A HEART.');
  }
  if (falls.includes('strike')) add('lightning', s.themeIcon.electric, 'LIGHTNING', 'SPARKS SHOW WHERE IT WILL STRIKE. MOVE AWAY OR LOSE A HEART.');
  if (falls.includes('asteroid')) add('asteroids', s.rocks.space, 'ASTEROIDS', 'A RED ! AT THE EDGE OF THE SCREEN SHOWS WHERE ONE WILL FLY IN. GET OUT OF ITS PATH.', '#ffb070');
  if (falls.includes('blackhole')) add('black holes', s.themeIcon.space, 'BLACK HOLES', 'A HOLE GROWS IN THE FLOOR, THEN SWALLOWS YOU. MOVE AWAY OR LOSE A HEART.', UI.purple);
  if (t.hunter) {
    const title = { shark: 'ZOMBIE SHARK', snake: 'GIANT SNAKE', bloodman: 'THE BLOODMAN', alien: 'ALIEN SAUCER' }[t.hunter];
    add(t.hunter, s.hunters[t.hunter].icon, title, `IT HUNTS YOU FOR ${(HUNTERS[t.hunter].chase || HUNTER_CHASE) / 60} SECONDS, THEN LEAVES. KEEP RUNNING, OR TURN INVISIBLE TO LOSE IT.`, UI.red);
  }
  if (t.haunted) add('hauntings', s.themeIcon.castle, 'HAUNTINGS', `YOUR FLASHLIGHT GOES OUT FOR ${HAUNT_FRAMES / 60} SECONDS, THEN COMES BACK ON.`);
  if (t.rain) add('rain', s.themeIcon.water, 'RAINSTORMS', 'YOU WALK MORE SLOWLY UNTIL THE RAIN STOPS.', UI.blue);
  if (t.fires) add('fires', s.fire[0], 'FIRES', `THEY BURN FOR ${FIRE_FRAMES / 60} SECONDS. WAIT FOR THEM TO GO OUT, OR GO ANOTHER WAY.`);
  if (cfg.secret === 'train') {
    add('train', s.themeIcon.city, 'TRAIN', "RED LAMPS FLASH WHEN IT'S COMING. GET OFF THE TRACK: BEING HIT BY ITS FRONT COSTS A HEART.", '#7af0ff');
    add('riding', s.themeIcon.city, 'RIDING THE TRAIN', `WALK INTO THE SIDE OF THE TRAIN AS IT PASSES TO GET ON. ${use} TO GET OFF.`, '#7af0ff');
    add('station', s.key, 'HIDDEN STATION', 'ONE KEY IS AT A STATION THAT ONLY THE TRAIN GOES TO. RIDE THERE, THEN GET OFF.', UI.yellow);
  }
  if (t.jets) add('jets', s.themeIcon.wind, 'WIND JETS', 'VENTS IN THE WALLS BLOW ON AND OFF. STAND IN THE WIND TO FLY OVER THE WALL OPPOSITE.');
  if (cfg.secret === 'jets') add('hidden area', s.key, 'HIDDEN AREA', 'ONE KEY IS IN A WALLED-OFF AREA. ONLY WIND JETS CARRY YOU IN AND OUT.', UI.yellow);
  if (cfg.doors) add('doors', s.switchOff, 'ELECTRIC DOORS', `TOUCHING A SHUT ONE COSTS A HEART. FIND ITS SWITCH ON THE MAZE'S OUTER WALL AND ${use}.`);
  if (t.surge === 'storm') add('storm', s.themeIcon.wind, 'WINDSTORMS', 'WHEN ONE IS COMING, GET UNDER A BLUE SHELTER AND WAIT, OR LOSE A HEART.', '#8cc4ec');
  if (t.surge === 'shock') add('live floor', s.themeIcon.electric, 'LIVE FLOOR', 'ONCE A MINUTE THE FLOOR GLOWS, THEN SHOCKS YOU. STAND ON A GREEN MAT TO STAY SAFE.', '#9affc8');
  if (t.portals) add('portals', s.themeIcon.space, 'PORTALS', 'WALK INTO AN OPEN ONE TO COME OUT OF ITS TWIN. ONE PAIR LEADS TO A HIDDEN KEY.', '#ff7ae0');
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
  if (all) cards.push(card(s.switchOff, 'USE', `${Input.say('PRESS E', 'TAP USE')} TO FLIP A SWITCH BESIDE YOU, GET OFF THE TRAIN, OR WORK THINGS IN THE LAB.`, UI.electric));
  return cards;
}

const CARDS_PER_PAGE = 4;
const CARD_TEXT_W = 312; // px

/** The pages of a level's guide. The controls come first in level 1, and last when opened from the pause menu. */
function guidePages(index, paused) {
  const before = new Set(LEVELS.slice(0, index).flatMap((_, i) => levelCards(i).map((c) => c.id)));
  const cards = levelCards(index).map((c) => ({ ...c, isNew: index > 0 && !before.has(c.id) }));
  const [goal, ...rest] = cards;
  const sorted = LEVELS[index].final ? cards // in the order you'll do them
    : [goal, ...rest.filter((c) => c.isNew), ...rest.filter((c) => !c.isNew)];
  const pages = [], size = Math.ceil(sorted.length / Math.ceil(sorted.length / CARDS_PER_PAGE)); // evenly filled
  for (let i = 0; i < sorted.length; i += size) pages.push(sorted.slice(i, i + size));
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

    const gap = Math.min(40, 135 / cards.length), top = 46 + (135 - gap * cards.length) / 2;
    cards.forEach((card, i) => {
      const lines = PixelFont.wrap(card.text, CARD_TEXT_W);
      const y = Math.round(top + i * gap + (gap - 9 - 9 * lines.length) / 2);
      drawIcon(ctx, card.icon, 26, y);
      PixelFont.draw(ctx, card.title, 54, y, { color: card.color });
      if (card.isNew) {
        const x = 54 + PixelFont.measure(card.title) + 8;
        ctx.fillStyle = UI.yellow;
        ctx.fillRect(x - 2, y - 1, PixelFont.measure('NEW') + 4, 9);
        PixelFont.draw(ctx, 'NEW', x, y, { color: UI.black });
      }
      lines.forEach((line, k) => PixelFont.draw(ctx, line, 54, y + 11 + k * 9, { color: UI.white }));
    });

    if ((this.frame >> 4) % 2 === 0) {
      const verb = !last ? 'FOR MORE' : this.resume ? 'TO GO BACK' : 'TO START';
      PixelFont.draw(ctx, `${Input.say('ENTER', 'TAP')} ${verb}`, VIEW_W / 2, 185, { color: UI.yellow, align: 'center' });
    }
  }
}
