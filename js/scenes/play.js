'use strict';
// =============================================================================
//  A Run is one attempt at one level: your hearts, your time, and whether you
//  have the cure (final level only).
// =============================================================================
class Run {
  /** `debug`: played in debug mode, using the Debug switches; the time isn't saved. */
  constructor(index, debug = false) {
    this.index = index;
    this.debug = debug;
    this.hearts = START_HEARTS;
    this.frames = 0;
    this.penaltyMs = 0;
    this.continues = 0;
    this.hasCure = false;
  }
  get cfg() { return LEVELS[this.index]; }
  get timeMs() { return this.frames * STEP_MS + this.penaltyMs; }
}

// =============================================================================
//  The main gameplay scene.
// =============================================================================
const PAUSE_ITEMS_BEFORE = ['RESUME', 'HOW TO PLAY'];
const PAUSE_ITEMS_AFTER = ['RESTART LEVEL', 'BACK TO HOME'];
/** The pause panel, sized to fit `rows` menu items; `menuY` is where the first item sits. */
function pausePanel(rows) {
  const w = 210, h = rows * MENU_ROW + 59;
  const x = (VIEW_W - w) / 2, y = Math.round((VIEW_H - h) / 2);
  return { x, y, w, h, menuY: y + 32 };
}

// Small pause button in the status bar, just left of the level number.
const PAUSE_BUTTON = { x: 257, y: 2, w: 12, h: 12 };
const inRect = (r, p) => p && p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

class PlayScene {
  constructor(game, run) {
    this.game = game;
    this.run = run;
    const L = (this.level = new Level(run.index));
    this.lighting = new Lighting();
    Settings.set('map', true); // every level starts with the minimap on (M hides it)
    this.ambience = new Ambience();
    this.effects = new Effects();
    this.player = new Player(tileCentre(1), tileCentre(L.entry.y), 'right');
    this.player.invuln = 60;
    this.player.invisRecharge = INVIS_COOLDOWN - run.index * INVIS_COOLDOWN_STEP;
    this.zombies = L.zombieSpawns.map((spawn, i) => new Zombie(spawn, i, L));
    this.totalZombies = this.zombies.length;

    this.hazards = [];
    this.hazardTimer = L.cfg.hazardEvery || 0;
    this.hazardsLeft = 0; // still to come in this burst
    this.doorsOpened = false; // the debug switch DOORS OPEN has been applied
    this.fires = [];
    this.nearFire = false; // in a section with fires
    this.fireTimer = FIRE_EVERY;
    this.shots = [];
    this.asteroids = [];
    this.hunter = null; // the shark, bloodman, snake or alien, while it's after you
    this.hunterKind = THEMES[L.cfg.theme].hunter;
    this.hunterTimer = HUNTER_FIRST;
    this.hunterField = null;
    this.hunterFrom = -1;
    this.rain = new Rain();
    this.raining = false;
    this.meteors = new Spell(METEOR_EVERY, METEOR_FRAMES);
    this.haunting = new Haunting(L.cfg.final ? HAUNT_FIRST_FINAL : HAUNT_FIRST);
    this.arrived = null; // the portal pair you've just come through
    this.train = L.track ? new Train(L.track) : null;
    this.lab = L.labRoom ? new CureLab(L) : null;
    this.huntFrom = -1;  // where the final lab's zombies are heading
    this.huntField = null;
    this.player.costume = L.cfg.theme;
    // ZAPPED's floor surge: 'idle' -> 'warn' (3 s) -> 'shock' (1 s) -> 'idle'.
    // In the final level it only counts down while you're in the electric section, and starts sooner.
    this.surge = { phase: 'idle', t: L.safe ? (L.cfg.final ? 1200 : SURGE_EVERY) : Infinity, hit: false };

    this.frame = 0;
    this.toast = null;
    this.prompt = null;
    this.doorHint = null;
    this.doorSparkWait = 0; // frames until an electric door can spark again
    this.shake = 0;
    this.fadeIn = 20;
    this.dying = 0;
    this.fade = 0;
    this.finishTimer = 0;
    this.paused = false;
    this.pauseMenu = { index: 0 };

    L.visit(this.player.tx, this.player.ty);
    this.updateCamera();
    this.startMusic();
    if (L.cfg.final) this.say('FIND A KEY IN EVERY SECTION TO OPEN THE LAB!', UI.purple, 260);
  }

  startMusic() {
    Sound.setTempo(this.musicTempo());
    Sound.playSong(this.songName());
  }

  get chased() { return !!this.hunter && !this.hunter.leaving; }

  songName() {
    if (this.run.hasCure) return 'heal';
    if (this.chased) return this.hunter.kind; // each hunter has its own chase music
    return this.level.cfg.theme; // each level's song is named after its theme
  }

  /** Songs speed up the longer you take. Chase music doesn't: it's timed to the chase. */
  musicTempo() {
    if (this.chased) return 1;
    const ramp = Math.min(1, this.frame / TEMPO_RAMP_FRAMES) * TEMPO_RAMP_MAX;
    return 1 + ramp;
  }

  /** The theme of the zone you're standing in (always the level's theme, except in the final level). */
  get zoneTheme() { return this.level.themeNameAt(this.player.tx, this.player.ty); }

  // ------------------------------------------------------------ update ----
  update() {
    if (this.paused) return this.updatePause();
    if (this.fade > 0) return this.updateFade();
    if (this.fadeIn > 0) this.fadeIn--;
    if (inRect(PAUSE_BUTTON, Input.pointer)) Input.wantPointerCursor();
    if (this.dying === 0 && (Input.pressed('pause') || inRect(PAUSE_BUTTON, Input.clicked()))) {
      this.paused = true;
      this.pauseMenu = { index: 0 };
      Sound.sfx('pause');
      return;
    }
    if (this.dying > 0) {
      this.effects.update();
      if (--this.dying === 0) this.game.setScene(new GameOverScene(this.game, this));
      return;
    }

    this.frame++;
    this.run.frames++;
    Sound.setTempo(this.musicTempo());
    const L = this.level, p = this.player;
    this.updateRain();
    p.speedScale = (this.run.debug ? Debug.get('speed') : 1) * (this.raining ? RAIN_SLOW : 1);
    if (this.debugOn('clickWalk')) this.handleClickToMove();
    else p.path = null; // switched off mid-walk
    this.updateDebugDoors();
    p.update(L);
    L.visit(p.tx, p.ty);
    if (Input.pressed('invis')) this.turnInvisible();

    this.prompt = null;
    this.handleDoorShock();
    this.handleSwitches();
    this.handleJets();
    this.handlePortals();
    this.updateTrain();
    if (this.lab && !this.run.hasCure) this.lab.update(this);
    if (this.game.scene !== this) return; // reading the note in the lab

    const world = { hasCure: this.run.hasCure, huntField: this.trailToPlayer() };
    for (const z of this.zombies) z.update(L, p, world);
    this.zombies = this.zombies.filter((z) => z.state !== 'gone');
    this.handleShooting();
    this.updateHunter();
    this.updateHaunting();
    this.updateSunset();

    this.handleZombieContact();
    this.handlePickups();
    this.updateSurge();
    this.updateHazards();
    this.updateAsteroids();
    this.updateFires();
    this.effects.update();
    this.ambience.update(this.zoneTheme, () => this.litFloorSpot());
    this.handleExit();

    if (this.finishTimer > 0 && --this.finishTimer === 0) this.finish();
    if (this.toast && --this.toast.t <= 0) this.toast = null;
    if (this.doorHint && --this.doorHint.t <= 0) this.doorHint = null;
    if (this.shake > 0) this.shake--;
    this.updateCamera();
  }

  /** Pause menu: resume, how to play, the settings toggles, restart, quit. */
  pauseItems() {
    const debug = this.run.debug ? Debug.labels() : [];
    return [...PAUSE_ITEMS_BEFORE, ...Settings.labels(true), ...debug, ...PAUSE_ITEMS_AFTER];
  }

  updatePause() {
    this.frame++;
    if (inRect(PAUSE_BUTTON, Input.pointer)) Input.wantPointerCursor();
    if (Input.pressed('pause') || Input.pressed('back') || inRect(PAUSE_BUTTON, Input.clicked())) {
      this.paused = false;
      return;
    }
    const items = this.pauseItems();
    const choice = items[menuInput(this.pauseMenu, items, pausePanel(items.length).menuY)];
    if (choice === undefined) return;
    if (choice === 'RESUME') this.paused = false;
    else if (choice === 'HOW TO PLAY') this.game.setScene(new BriefingScene(this.game, this.run.index, this));
    else if (choice === 'RESTART LEVEL') this.game.setScene(new PlayScene(this.game, new Run(this.run.index, this.run.debug)));
    else if (choice === 'BACK TO HOME') this.game.setScene(new TitleScene(this.game));
    else {
      // One of the toggles: the settings first, then (in debug runs) the debug switches.
      const settings = Settings.options(true);
      const i = this.pauseMenu.index - PAUSE_ITEMS_BEFORE.length;
      if (i < settings.length) Settings.toggle(settings[i].key);
      else Debug.toggle(Debug.options()[i - settings.length].key);
    }
  }

  updateFade() {
    if (--this.fade === 0) this.game.setScene(levelEndScene(this.game, this.run));
  }

  updateCamera() {
    const L = this.level;
    const viewH = VIEW_H - HUD_H;
    const worldW = L.w * TILE, worldH = L.h * TILE;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const py = this.player.y - this.player.lift;
    this.camX = Math.round(worldW <= VIEW_W ? (worldW - VIEW_W) / 2 : clamp(this.player.x - VIEW_W / 2, 0, worldW - VIEW_W));
    this.camY = Math.round(worldH <= viewH ? (worldH - viewH) / 2 : clamp(py - viewH / 2, 0, worldH - viewH));
  }

  /** Called by the Game Over screen's CONTINUE: carry on where you fell. */
  revive() {
    const run = this.run;
    run.hearts = CONTINUE_HEARTS;
    run.penaltyMs += CONTINUE_PENALTY_MS;
    run.continues++;
    this.dying = 0;
    this.player.invuln = INVULN_FRAMES;
    this.fadeIn = 20;
    this.startMusic();
  }

  // ---------------------------------------------------------- gameplay ----
  handleZombieContact() {
    const p = this.player;
    if (p.flying || p.riding) return;
    for (const z of this.zombies) {
      if (!z.isZombie) continue;
      if (Math.abs(z.x - p.x) >= CONTACT_RANGE || Math.abs(z.y - p.y) >= CONTACT_RANGE) continue;
      if (this.run.hasCure) {
        z.heal();
        this.effects.burst(z.x, z.y - 4, [UI.yellow, UI.white, UI.green], 16);
        this.effects.text(z.x, z.y - 24, 'THANKS!', UI.yellow);
        Sound.sfx('heal');
        if (this.zombiesLeft() === 0) {
          this.say('EVERYONE IS SAVED!', UI.green, 200);
          this.finishTimer = 90;
        }
      } else if (p.invuln === 0 && !p.hidden) {
        this.damage(1);
      }
    }
  }

  zombiesLeft() { return this.zombies.filter((z) => z.isZombie).length; }

  /** Vanish for a few seconds; zombies stop where they are, puzzled. */
  turnInvisible() {
    const p = this.player;
    if (this.run.hasCure || !p.hide()) return; // no need once zombies are harmless
    Sound.sfx('invis');
    this.effects.burst(p.x, p.y - 4, [UI.blue, UI.white], 14, 1.2);
  }

  /** Lose `amount` hearts (1 for most things, 0.25 for ice and sparks). `colors` and `sound` show what hit you. */
  damage(amount, { colors = [UI.red, '#ff9090'], sound = 'hurt' } = {}) {
    if ((this.run.debug && !Debug.get('damage')) || this.dying) return;
    const p = this.player;
    this.run.hearts = Math.max(0, Math.round((this.run.hearts - amount) * 4) / 4);
    // A small hit mustn't protect you from the zombie that threw it.
    if (amount < 1) p.grazed = SMALL_HIT_INVULN;
    else p.invuln = INVULN_FRAMES;
    this.shake = amount < 1 ? 4 : 12;
    this.effects.burst(p.x, p.y - 4, colors, amount < 1 ? 6 : 14);
    if (this.run.hearts <= 0) {
      this.dying = 100;
      Sound.stopSong();
      Sound.sfx('death');
    } else {
      Sound.sfx(sound);
    }
  }

  canBeHit() {
    const p = this.player;
    return p.invuln === 0 && !p.flying && !p.riding && this.dying === 0;
  }

  handlePickups() {
    const p = this.player;
    const L = this.level;
    if (p.flying || p.riding) return;
    const near = (it) => !it.taken && Math.hypot(tileCentre(it.x) - p.x, tileCentre(it.y) - p.y) < PICKUP_RANGE;

    for (const k of L.keys) {
      if (!near(k)) continue;
      k.taken = true;
      Sound.sfx('key');
      this.effects.burst(p.x, p.y - 6, [UI.yellow, UI.white]);
      const left = L.keysLeft();
      this.effects.text(p.x, p.y - 22, left ? `${left} TO GO` : 'ALL KEYS!', UI.yellow);
      if (left === 0) L.openEnd();
      if (left === 0 && L.exit) {
        this.say('THE EXIT IS OPEN! FOLLOW THE ARROW →', UI.green);
        setTimeout(() => Sound.sfx('gate'), 250);
      } else if (left === 0 && L.labDoor) {
        this.say('THE LAB IS OPEN! FOLLOW THE ARROW', UI.purple, 260);
        this.doorHint = { door: L.labDoor, t: 600 };
        setTimeout(() => Sound.sfx('gate'), 250);
      }
    }

    for (const h of L.hearts) {
      if (!near(h) || this.run.hearts >= HEART_LIMIT) continue; // full health still gets a bonus heart
      h.taken = true;
      this.run.hearts = Math.min(HEART_LIMIT, this.run.hearts + 1);
      Sound.sfx('heart');
      this.effects.burst(p.x, p.y - 6, [UI.red, UI.white]);
      this.effects.text(p.x, p.y - 22, '+♥', UI.red);
    }

    if (L.cure && near(L.cure)) {
      L.cure.taken = true;
      this.run.hasCure = true;
      this.shots = [];
      if (this.hunter) this.hunter.leave();
      Sound.sfx('cure');
      Sound.playSong('heal');
      this.effects.burst(p.x, p.y - 6, [UI.purple, UI.white, '#7dff6a'], 30, 2.2);
      this.say('YOU HAVE THE CURE! CATCH THE ZOMBIES TO HEAL THEM', UI.purple, 320);
    }
  }

  handleExit() {
    const L = this.level, p = this.player;
    if (L.exit && L.exit.open && p.tx === L.exit.x && p.ty === L.exit.y && !this.fade) this.finish();
  }

  finish() {
    if (this.fade) return;
    if (!this.run.debug) Progress.complete(this.run.index); // debug runs don't unlock anything
    this.fade = 30;
    Sound.stopSong();
    Sound.sfx('win');
  }

  /** A random point on lit floor near the player, in the zone you're in, or null. */
  litFloorSpot() {
    const L = this.level, p = this.player, reach = 4 * TILE;
    const x = p.x + (Math.random() * 2 - 1) * reach, y = p.y + (Math.random() * 2 - 1) * reach;
    const tx = toTile(x), ty = toTile(y);
    if (L.isWallTile(tx, ty) || !this.lighting.isLit(tx, ty) || L.themeNameAt(tx, ty) !== this.zoneTheme) return null;
    return { x, y };
  }

  // ----------------------------------------------------- debug mode ----
  /** Is this Debug switch on for this run? (Always false outside debug mode.) */
  debugOn(key) { return this.run.debug && Debug.get(key); }

  /**
   * DOORS OPEN: opens everything once, when it's switched on, so the lab door can
   * still be shut to make the cure. Switching it off leaves this attempt's doors open.
   */
  updateDebugDoors() {
    const on = this.debugOn('doors');
    if (on && !this.doorsOpened) {
      this.level.openEverything();
      this.huntFrom = -1; // zombies hunting you may have a new way through
      this.say('ALL DOORS ARE OPEN', UI.green, 120);
    }
    this.doorsOpened = on;
  }

  /** Debug mode: click (or tap) a spot in the maze and the player walks there. */
  handleClickToMove() {
    const L = this.level, p = this.player;
    if (['up', 'down', 'left', 'right'].some((a) => Input.held(a))) { p.path = null; return; } // the keys take over
    const click = Input.clicked();
    if (!click || click.y <= HUD_H || inRect(PAUSE_BUTTON, click)) return;
    const tx = toTile(click.x + this.camX), ty = toTile(click.y + this.camY - HUD_H);
    if (L.blocksPlayer(tx, ty) || (tx === p.tx && ty === p.ty)) return;
    const path = this.findPath(p.tx, p.ty, tx, ty);
    if (path) p.path = [{ x: p.tx, y: p.ty }, ...path]; // centre up first so you never clip a corner
  }

  /** Shortest walkable route between two tiles (a list of tiles, start excluded), or null. */
  findPath(sx, sy, gx, gy) {
    const L = this.level;
    const prev = new Int32Array(L.w * L.h).fill(-1);
    const start = sy * L.w + sx, goal = gy * L.w + gx;
    const queue = [start];
    prev[start] = start;
    for (let head = 0; head < queue.length && prev[goal] < 0; head++) {
      const i = queue[head], x = i % L.w, y = (i / L.w) | 0;
      for (const d of DIRS) {
        const nx = x + d.x, ny = y + d.y, ni = ny * L.w + nx;
        if (nx < 0 || ny < 0 || nx >= L.w || ny >= L.h || prev[ni] >= 0 || L.blocksPlayer(nx, ny)) continue;
        prev[ni] = i;
        queue.push(ni);
      }
    }
    if (prev[goal] < 0) return null;
    const path = [];
    for (let i = goal; i !== start; i = prev[i]) path.unshift({ x: i % L.w, y: (i / L.w) | 0 });
    return path;
  }

  // ------------------------------------------------- switches and jets ----
  handleSwitches() {
    const L = this.level, p = this.player;
    const click = Input.clicked();
    for (const door of L.doors) {
      if (!door.switch || door.keyLock || (door.open && !door.toggles)) continue;
      if (door.toggles && !L.inLab(p.tx, p.ty)) continue; // only from inside
      const sw = door.switch;
      const steps = Math.abs(p.tx - sw.fx) + Math.abs(p.ty - sw.fy);
      const onSwitch = (pt) => pt && pt.y > HUD_H && toTile(pt.x + this.camX) === sw.x && toTile(pt.y + this.camY - HUD_H) === sw.y;
      if (onSwitch(Input.pointer)) Input.wantPointerCursor();
      if (steps <= 1) this.prompt = Input.say('PRESS E OR CLICK THE SWITCH', 'TAP USE OR TAP THE SWITCH');
      const clicked = onSwitch(click);
      if ((steps <= 1 && Input.pressed('confirm')) || (clicked && steps <= 3)) {
        if (door.toggles) { this.toggleLabDoor(door); continue; }
        door.open = true;
        sw.on = true;
        Sound.sfx('switch');
        this.effects.burst(tileCentre(sw.x), tileCentre(sw.y), ['#f0ff40', UI.white], 12);
        this.effects.burst(tileCentre(door.x), tileCentre(door.y), ['#f0ff40', UI.white], 16);
        this.say('A DOOR HAS OPENED! FOLLOW THE ARROW', '#f0ff40', 240);
        this.doorHint = { door, t: 420 };
      } else if (clicked) {
        this.say('GET CLOSER TO USE THE SWITCH', UI.yellow, 120);
      }
    }
  }

  /** The final lab's door opens and shuts as often as you like. */
  toggleLabDoor(door) {
    const inDoorway = (e) => (e.tx === door.x && e.ty === door.y) || (Math.abs(e.x - tileCentre(door.x)) < 13 && Math.abs(e.y - tileCentre(door.y)) < 13);
    if (door.open && (inDoorway(this.player) || this.zombies.some(inDoorway))) {
      this.say('SOMETHING IS IN THE DOORWAY!', UI.yellow, 120);
      Sound.sfx('hurt');
      return;
    }
    door.open = !door.open;
    door.switch.on = door.open;
    this.huntFrom = -1;
    Sound.sfx('switch');
    this.effects.burst(tileCentre(door.x), tileCentre(door.y), ['#f0ff40', UI.white], 16);
    this.say(door.open ? 'THE DOOR IS OPEN' : 'THE DOOR IS LOCKED. YOU ARE SAFE IN HERE.', '#f0ff40', 160);
  }

  /** Walking distance to you from everywhere, for the zombies that hunt you to the lab. */
  trailToPlayer() {
    if (this.run.hasCure || !this.lab || !this.lab.entered) return null;
    const L = this.level, p = this.player, key = p.ty * L.w + p.tx;
    if (key !== this.huntFrom) {
      this.huntFrom = key;
      this.huntField = L.distanceField(p.tx, p.ty);
    }
    return this.huntField;
  }

  /**
   * Walking into a locked electric door costs a heart (until you have the keys, the lab's is just
   * locked). It sparks as long as you push, even while you can't be hurt again yet.
   */
  handleDoorShock() {
    const p = this.player;
    if (this.doorSparkWait > 0) { this.doorSparkWait--; return; }
    if (!p.moving || p.flying) return;
    const ix = (Input.held('right') ? 1 : 0) - (Input.held('left') ? 1 : 0);
    const iy = (Input.held('down') ? 1 : 0) - (Input.held('up') ? 1 : 0);
    const reach = TILE / 2 + PLAYER_HALF + 1; // touching distance, centre to centre
    for (const door of this.level.doors) {
      if (door.open || !door.switch || door.keyLock) continue;
      const dx = tileCentre(door.x) - p.x, dy = tileCentre(door.y) - p.y;
      const pushing = (Math.abs(dx) <= reach && Math.abs(dy) < TILE / 2 && Math.sign(dx) === ix) ||
                      (Math.abs(dy) <= reach && Math.abs(dx) < TILE / 2 && Math.sign(dy) === iy);
      if (!pushing) continue;
      const colors = ['#f0ff40', UI.white, '#9ae0ff'];
      this.doorSparkWait = DOOR_SPARK_EVERY;
      this.effects.burst((p.x + tileCentre(door.x)) / 2, (p.y + tileCentre(door.y)) / 2, colors, 22, 2);
      if (this.canBeHit()) this.damage(1, { colors, sound: null });
      Sound.sfx('doorzap');
      this.say(door.toggles ? 'THE DOOR IS ELECTRIFIED! USE ITS SWITCH.' : 'THE DOOR IS ELECTRIFIED! FIND ITS SWITCH.', '#f0ff40', 180);
    }
  }

  /** Each wind jet blows for JET_ON frames, then rests for JET_OFF, on its own timing. */
  jetTime(jet) { return (this.frame + jet.phase) % (JET_ON + JET_OFF); }
  jetOn(jet) { return this.jetTime(jet) < JET_ON; }

  handleJets() {
    const p = this.player;
    if (p.flying || p.riding || p.jetCooldown > 0) return;
    const jet = this.level.jetFrom(p.tx, p.ty);
    if (!jet || !this.jetOn(jet) || Math.abs(p.x - tileCentre(jet.fx)) > 5 || Math.abs(p.y - tileCentre(jet.fy)) > 5) return;
    p.launch(jet.tx, jet.ty);
    Sound.sfx('wind');
    this.effects.burst(p.x, p.y, [UI.white, '#d8e4e4'], 12, 1.4);
  }

  // ----------------------------------------------- shooters and hunters ----
  handleShooting() {
    const L = this.level, p = this.player;
    if (!this.run.hasCure && !p.hidden && !p.flying && !p.riding) {
      for (const z of this.zombies) {
        if (!z.wantsToShoot(L, p)) continue;
        this.shots.push(new Projectile(z.x, z.y, p.x, p.y - 4, z.shoots));
        z.reload = SHOTS[z.shoots].reload + Math.floor(Math.random() * 30);
        Sound.sfx(z.shoots);
      }
    }
    for (const s of this.shots) {
      s.update(L);
      if (s.dead || p.flying || p.riding || Math.hypot(s.x - p.x, s.y - (p.y - 4)) >= 7) continue;
      s.dead = true;
      if (this.canBeHit() && p.grazed === 0 && !p.hidden) this.damage(SHOT_DAMAGE);
    }
    for (const s of this.shots) {
      if (s.dead) this.effects.burst(s.x, s.y, s.debris, 5, 0.8);
    }
    this.shots = this.shots.filter((s) => !s.dead);
  }

  /**
   * The shark, bloodman, snake or alien (the zone theme's `hunter`) shows up now and
   * then, hunts you for 15 seconds, then leaves.
   */
  updateHunter() {
    const L = this.level, p = this.player;
    const kind = THEMES[this.zoneTheme].hunter;
    if (this.hunter) {
      const h = this.hunter;
      const wasLeaving = h.leaving;
      if (this.run.hasCure || kind !== h.kind) h.leave();
      const key = p.ty * L.w + p.tx;
      if (key !== this.hunterFrom) {
        this.hunterField = L.distanceField(p.tx, p.ty, h.zone);
        this.hunterFrom = key;
      }
      h.update(L, p, this.hunterField);
      const bites = (q) => Math.abs(q.x - p.x) < 11 && Math.abs(q.y - p.y) < 10;
      if (h.dangerous && this.canBeHit() && !p.hidden && h.parts.some(bites)) this.damage(1);
      if (h.leaving && !wasLeaving) this.startMusic(); // the chase is over
      if (h.gone) {
        this.hunter = null;
        this.hunterTimer = HUNTER_EVERY;
      }
      return;
    }
    if (kind !== this.hunterKind) { // walked into another section (final level)
      this.hunterKind = kind;
      this.hunterTimer = HUNTER_FIRST_FINAL;
    }
    if (!kind || this.run.hasCure || --this.hunterTimer > 0) return;
    const zone = L.cfg.final ? L.zoneAt(p.tx, p.ty) : -1;
    const field = L.distanceField(p.tx, p.ty, zone);
    const spots = [], backup = [];
    for (let i = 0; i < field.length; i++) {
      const d = field[i];
      const tx = i % L.w, ty = (i / L.w) | 0;
      if (d >= 9 && d <= 16 && !this.lighting.isLit(tx, ty)) spots.push({ tx, ty });
      else if (d >= 6) backup.push({ tx, ty });
    }
    const pool = spots.length ? spots : backup;
    if (!pool.length) { this.hunterTimer = 60; return; }
    const at = pool[Math.floor(Math.random() * pool.length)];
    this.hunter = new Hunter(at.tx, at.ty, zone, kind);
    this.hunterFrom = -1;
    Sound.sfx(kind);
    this.startMusic();
    this.say(HUNTERS[kind].toast, UI.red, 200);
  }

  // ------------------------------------------- weather, portals and train ----
  /** Jungle: a 15-second rainstorm every 45 seconds. Wading through it is slow. */
  updateRain() {
    this.raining = false;
    if (!THEMES[this.zoneTheme].rain) return;
    const change = this.rain.update();
    this.raining = this.rain.raining;
    if (change === 'start') this.say('A RAINSTORM! IT SLOWS YOU DOWN', UI.blue, 200);
    if (this.raining && this.frame % 40 === 0) Sound.sfx('rain');
  }

  /** Castle: now and then your flashlight goes out for a few seconds (never while the bloodman's about). */
  updateHaunting() {
    const H = this.haunting;
    if (!THEMES[this.zoneTheme].haunted || this.run.hasCure) {
      if (H.on) H.stop();
      return;
    }
    const change = H.update(this.hunter ? 0 : this.hunterTimer);
    if (change === 'start') {
      Sound.sfx('haunt');
      this.say('A HAUNTING! YOUR LIGHT HAS GONE OUT', UI.red, 200);
    } else if (change === 'stop') {
      Sound.sfx('switch');
      this.say('YOUR LIGHT IS BACK', UI.yellow, 120);
    } else if (H.on && H.left % 200 === 0) Sound.sfx('haunt');
  }

  /** Beach: how far the sun has set, 0 to 1. (Always 0 on other levels, and in the final level.) */
  get dusk() { return this.level.cfg.sunset ? Math.min(1, this.run.frames / SUNSET_FRAMES) : 0; }

  updateSunset() {
    if (!this.level.cfg.sunset) return;
    if (this.run.frames === SUNSET_FRAMES >> 1) this.say('THE SUN IS GETTING LOW. HURRY!', '#ffb070', 200);
    if (this.run.frames === SUNSET_FRAMES) this.say('THE SUN HAS SET', '#c8a8ff', 200);
  }

  /** Each portal pair opens for PORTAL_ON frames, then shuts for PORTAL_OFF, on its own timing. */
  portalTime(portal) { return (this.frame + portal.phase) % (PORTAL_ON + PORTAL_OFF); }
  portalOn(portal) { return this.portalTime(portal) < PORTAL_ON; }

  handlePortals() {
    const p = this.player, here = this.level.portalAt(p.tx, p.ty);
    if (!here) { this.arrived = null; return; }
    // Step off the one you came out of before using it again.
    if (here.portal === this.arrived || p.flying || !this.portalOn(here.portal)) return;
    if (Math.hypot(p.x - tileCentre(p.tx), p.y - tileCentre(p.ty)) > 6) return;
    const colours = [here.portal.colour, UI.white];
    this.effects.burst(p.x, p.y, colours, 16, 1.6);
    p.x = tileCentre(here.to.x);
    p.y = tileCentre(here.to.y);
    p.path = null;
    p.invuln = Math.max(p.invuln, 40); // a moment to look around
    this.arrived = here.portal;
    this.effects.burst(p.x, p.y, colours, 16, 1.6);
    Sound.sfx('portal');
  }

  /**
   * Where you'd land if you hopped off now, or null (in a tunnel). `dy` is -1 or
   * 1 to step off that side; if there's a wall there, or for 0, it's the back.
   */
  trainExit(dy) {
    const L = this.level, train = this.train, row = L.track.y, seat = toTile(train.seatX);
    const beside = (side) => {
      for (const tx of [seat, seat - 1, seat + 1]) {
        if (L.trackAt(tx, row) && !L.blocksPlayer(tx, row + side)) return { x: tx, y: row + side };
      }
      return null;
    };
    const back = toTile(train.behindX);
    const behind = L.trackAt(back, row) ? { x: back, y: row } : null;
    return (dy && beside(dy)) || behind || beside(-1) || beside(1);
  }

  /** The city train: its front hurts, its side takes you aboard. */
  updateTrain() {
    const train = this.train, p = this.player;
    if (!train) return;
    const inCity = this.zoneTheme === 'city';
    const event = train.update();
    if (event && inCity) Sound.sfx(event === 'soon' ? 'bell' : 'train');
    if (event === 'soon' && inCity) this.say('A TRAIN IS COMING! KEEP OFF THE TRACK', UI.red, 120);

    if (p.riding) {
      this.sitOnTrain();
      // Only a new press counts, not the one that walked you aboard.
      const up = Input.held('up'), down = Input.held('down');
      const dy = Input.pressed('up') || (up && !this.rideHeld.up) ? -1 : Input.pressed('down') || (down && !this.rideHeld.down) ? 1 : 0;
      this.rideHeld = { up, down };
      const exit = this.trainExit(dy);
      if (exit) this.prompt = Input.say('UP, DOWN OR E: HOP OFF', 'UP, DOWN OR USE: HOP OFF');
      if (exit && (dy || train.lastStop || Input.pressed('confirm'))) {
        p.riding = false;
        p.x = tileCentre(exit.x);
        p.y = tileCentre(exit.y);
        p.invuln = Math.max(p.invuln, 40);
        train.noBoarding = 60;
        Sound.sfx('select');
      }
      return;
    }
    if (!train.touches(p)) { train.bumped = false; return; }
    if (train.bumped || train.noBoarding > 0 || p.flying || this.dying) return;
    if (train.hitsHeadOn(p)) {
      train.bumped = true;
      if (this.canBeHit()) this.damage(1);
    } else {
      p.riding = true;
      p.path = null;
      this.rideHeld = { up: Input.held('up'), down: Input.held('down') };
      this.sitOnTrain();
      Sound.sfx('gate');
    }
  }

  /** Move the player with the train, but never past the ends of the line. */
  sitOnTrain() {
    const train = this.train;
    this.player.x = Math.max(train.left + TILE / 2, Math.min(train.right - TILE / 2, train.seatX));
    this.player.y = train.y;
  }

  // ------------------------------------------------------------ hazards ----
  updateHazards() {
    const L = this.level, p = this.player;
    const kinds = fallKinds(this.zoneTheme);
    if (kinds.length && L.cfg.hazardEvery > 0 && --this.hazardTimer <= 0) {
      if (this.hazardsLeft === 0) {
        const r = Math.random();
        this.hazardsLeft = r < HAZARD_TRIPLE ? 3 : r < HAZARD_TRIPLE + HAZARD_PAIR ? 2 : 1;
      }
      this.hazardTimer = Math.round(--this.hazardsLeft > 0 ? HAZARD_GAP * (1 + Math.random()) : L.cfg.hazardEvery * (0.6 + Math.random() * 0.8));
      // No lightning while the floor charges up or is live (or about to be).
      const surging = this.surge.phase !== 'idle' || this.surge.t < 90;
      const fall = kinds[Math.floor(Math.random() * kinds.length)];
      if (fall === 'asteroid') this.spawnAsteroid();
      else if (!p.flying && !p.riding && !(fall === 'strike' && surging)) this.spawnHazard(fall);
    }
    for (const h of this.hazards) {
      if (!h.update()) continue;
      if (h instanceof Quicksand) {
        const hole = h instanceof BlackHole;
        Sound.sfx(hole ? 'blackhole' : 'quicksand');
        this.effects.burst(h.x, h.y, hole ? ['#c77dff', '#ff8a4a'] : (THEMES[h.theme].quicksand || ['#8a7040', '#c8b080']).slice(-2), 8, 0.8);
      } else if (h instanceof Strike) {
        Sound.sfx('strike');
        this.shake = Math.max(this.shake, 8);
        this.effects.burst(h.x, h.y, ['#f0ff40', UI.white], 16, 1.8);
      } else {
        Sound.sfx('rock');
        this.shake = Math.max(this.shake, 6);
        const [a, b, c] = THEMES[h.theme].rock || ['#8a8078', '#4a4440', '#c8c0b8'];
        this.effects.burst(h.x, h.y, [a, b, c], 12, 1.2);
      }
      if (h.hits(p) && this.canBeHit()) this.damage(1);
    }
    this.hazards = this.hazards.filter((h) => !h.done);
  }

  /** Space: an asteroid sweeps across the view from any side. */
  spawnAsteroid(spread) {
    const cx = this.camX + VIEW_W / 2, cy = this.camY + (VIEW_H - HUD_H) / 2;
    this.asteroids.push(new Asteroid(cx, cy, this.player, this.zoneTheme, spread));
    Sound.sfx('asteroid');
  }

  updateAsteroids() {
    const p = this.player;
    if (THEMES[this.zoneTheme].meteors) {
      if (this.meteors.update() === 'start') {
        Sound.sfx('meteors');
        this.say('METEOR SHOWER! WATCH THE EDGES', '#ffb070', 200);
      }
      // Spread out more than single asteroids, so there's room to dodge.
      if (this.meteors.on && this.meteors.t % METEOR_GAP === 0) this.spawnAsteroid(220);
    }
    for (const a of this.asteroids) {
      a.update();
      if (THEMES[this.zoneTheme].portals && a.hits(p) && this.canBeHit()) this.damage(1);
    }
    this.asteroids = this.asteroids.filter((a) => !a.done);
  }

  /**
   * Drop something right on the player (HAZARD_DIRECT) or around them: pick how many steps
   * away at random, then any spot that far along the corridors.
   */
  spawnHazard(kind) {
    const L = this.level, p = this.player, steps = L.distanceField(p.tx, p.ty);
    const rings = [];
    for (let ty = p.ty - HAZARD_REACH; ty <= p.ty + HAZARD_REACH; ty++) {
      for (let tx = p.tx - HAZARD_REACH; tx <= p.tx + HAZARD_REACH; tx++) {
        const d = L.inBounds(tx, ty) ? steps[ty * L.w + tx] : -1;
        if (d < 0 || d > HAZARD_REACH || L.blocksZombie(tx, ty) || !fallKinds(L.themeNameAt(tx, ty)).includes(kind)) continue;
        if (!this.hazards.some((h) => h.tx === tx && h.ty === ty)) (rings[d] = rings[d] || []).push({ tx, ty });
      }
    }
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const ring = rings[0] && Math.random() < HAZARD_DIRECT ? rings[0] : pick(rings.slice(1).filter(Boolean));
    if (!ring) return;
    const { tx, ty } = pick(ring);
    this.hazards.push(new HAZARD_TYPES[kind](tx, ty, L.themeNameAt(tx, ty)));
  }

  /**
   * ZAPPED: once a minute the floor charges up for 3 seconds, then shocks for
   * 1 second. Anyone not standing on a safe mat loses a heart.
   */
  updateSurge() {
    const S = this.surge, L = this.level, p = this.player;
    if (!L.safe || this.run.hasCure) return;
    if (!L.surgeAt(p.tx, p.ty)) {
      // Left the electric section: the floor powers down until you come back.
      if (S.phase !== 'idle') Object.assign(S, { phase: 'idle', t: 600 });
      return;
    }
    if (--S.t > 0) {
      if (S.phase === 'shock' && !S.hit && !p.flying && !L.safeAt(p.tx, p.ty) && this.canBeHit()) {
        S.hit = true;
        this.damage(1);
        this.effects.burst(p.x, p.y, ['#f0ff40', UI.white], 14, 1.6);
      }
      return;
    }
    if (S.phase === 'idle') {
      Object.assign(S, { phase: 'warn', t: SURGE_WARN });
      Sound.sfx('charge');
      this.say('THE FLOOR IS CHARGING! STAND ON A SAFE MAT!', '#f0ff40', SURGE_WARN);
    } else if (S.phase === 'warn') {
      Object.assign(S, { phase: 'shock', t: SURGE_FRAMES, hit: false });
      Sound.sfx('shock');
      this.shake = Math.max(this.shake, 10);
    } else {
      Object.assign(S, { phase: 'idle', t: SURGE_EVERY - SURGE_WARN - SURGE_FRAMES });
    }
  }

  /** Volcanic: fires flare up near you, burn for 8 seconds, then die down. */
  updateFires() {
    const p = this.player;
    const near = !!THEMES[this.zoneTheme].fires;
    // The final level's fire section is small, so some are lit as you arrive.
    if (this.level.cfg.final && near && !this.nearFire) {
      while (this.fires.length < FIRE_WELCOME && this.spawnFire()) { /* spawnFire adds one */ }
    }
    this.nearFire = near;
    if (near && --this.fireTimer <= 0) {
      this.fireTimer = Math.round(FIRE_EVERY * (0.7 + Math.random() * 0.6));
      if (this.fires.length < FIRE_MAX) this.spawnFire();
    }
    for (const f of this.fires) {
      if (f.update() && Math.hypot(f.x - p.x, f.y - p.y) < 7 * TILE) Sound.sfx('fire');
      if (f.hits(p) && this.canBeHit()) this.damage(1);
    }
    this.fires = this.fires.filter((f) => !f.done);
  }

  /** Returns whether it found somewhere to put one. */
  spawnFire() {
    const L = this.level, p = this.player;
    for (let tries = 0; tries < 30; tries++) {
      const tx = p.tx + Math.floor(Math.random() * 15) - 7, ty = p.ty + Math.floor(Math.random() * 11) - 5;
      if (Math.abs(tx - p.tx) + Math.abs(ty - p.ty) < 2) continue;
      if (L.blocksZombie(tx, ty) || !THEMES[L.themeNameAt(tx, ty)].fires) continue;
      if (this.fires.some((f) => f.tx === tx && f.ty === ty)) continue;
      if ([...L.keys, ...L.hearts].some((it) => !it.taken && it.x === tx && it.y === ty)) continue;
      this.fires.push(new Fire(tx, ty, 'fire'));
      return true;
    }
    return false;
  }

  say(text, color, frames = 220) {
    this.toast = { text, color, t: frames };
  }

  objective() {
    const L = this.level, icons = Sprites.sheet.icon;
    const left = L.keysLeft();
    if (L.cfg.final) {
      if (left > 0) return { text: `FIND KEYS ${L.keys.length - left}/${L.keys.length}`, icon: icons.key, color: UI.yellow };
      if (!this.run.hasCure) return { text: this.lab.objective(this.player), icon: icons.cure, color: UI.purple };
      const saved = this.totalZombies - this.zombiesLeft();
      return { text: `HEAL ZOMBIES ${saved}/${this.totalZombies}`, icon: icons.zombie, color: UI.green };
    }
    if (left > 0) return { text: `FIND KEYS ${L.keys.length - left}/${L.keys.length}`, icon: icons.key, color: UI.yellow };
    return { text: 'EXIT OPEN! GO →', color: UI.green };
  }

  // -------------------------------------------------------------- draw ----
  draw(ctx) {
    const L = this.level, p = this.player;
    const shakeX = this.shake ? Math.round((Math.random() - 0.5) * 4) : 0;
    const shakeY = this.shake ? Math.round((Math.random() - 0.5) * 4) : 0;
    const ox = this.camX + shakeX;
    const oy = this.camY - HUD_H + shakeY;

    // Light radius flickers a tiny bit now and then, like a cheap torch.
    const flicker = !L.cfg.sunset && Math.random() < 0.03 ? -0.6 : 0;
    let radius = L.cfg.light + (this.run.hasCure ? 1 : 0) + flicker;
    radius += (SUNSET_LIGHT - L.cfg.light) * this.dusk;
    const haunted = this.haunting.on;
    if (haunted) { // it splutters, then dies
      const t = HAUNT_FRAMES - this.haunting.left;
      radius = t < 40 && (t >> 2) % 3 === 0 ? radius : HAUNT_LIGHT;
    }
    if (this.surge.phase === 'warn') radius += 1.5 * (1 - this.surge.t / SURGE_WARN); // the floor's glow
    if (this.surge.phase === 'shock') radius += 3;
    const lights = [...this.fires, ...this.hazards].map((h) => ({ x: h.x, y: h.y, r: h.light }));
    if (this.lab && this.lab.entered) lights.push(...this.lab.lights);
    this.lighting.compute(L, p, this.camX, this.camY, radius, this.debugOn('fullLight'), lights, haunted);

    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    this.drawTiles(ctx, ox, oy);
    this.drawSurge(ctx, ox, oy);
    this.drawItems(ctx, ox, oy);
    this.drawJetWind(ctx, ox, oy);
    this.drawPortals(ctx, ox, oy);
    if (this.lab) this.lab.draw(ctx, ox, oy, this.frame);
    for (const h of this.hazards) if (h instanceof Quicksand) h.draw(ctx, ox, oy);
    for (const f of this.fires) f.draw(ctx, ox, oy);

    // Y-sort characters. Zombies show in lit areas and, faintly (under the
    // dither), in places you've walked. They stay hidden everywhere else.
    const visible = (e) => this.lighting.shadeAt(toTile(e.x), toTile(e.y)) <= 3;
    const actors = this.zombies.filter(visible);
    if (this.hunter && this.hunter.parts.some(visible)) actors.push(this.hunter);
    if (!p.riding && (this.dying === 0 || (this.dying >> 2) % 2)) actors.push(p);
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) a.draw(ctx, ox, oy);
    if (this.train) this.train.draw(ctx, ox, oy, p.riding ? p : null, this.frame);
    for (const s of this.shots) s.draw(ctx, ox, oy);
    for (const h of this.hazards) if (h instanceof FallingRock) h.draw(ctx, ox, oy);

    this.lighting.draw(ctx, ox, oy);
    for (const a of this.asteroids) a.draw(ctx, ox, oy);
    for (const h of this.hazards) if (h instanceof Strike) h.draw(ctx, ox, oy);
    this.effects.draw(ctx, ox, oy);
    this.ambience.draw(ctx, ox, oy);
    if (this.raining) this.rain.draw(ctx, ox, oy);
    if (haunted) this.haunting.draw(ctx);
    if (L.cfg.sunset) this.drawDusk(ctx);
    this.drawPointers(ctx, ox, oy);
    this.drawHud(ctx);

    if (this.paused) this.drawPause(ctx);
    if (this.fade > 0) drawFade(ctx, 1 - this.fade / 30);
    else if (this.fadeIn > 0) drawFade(ctx, this.fadeIn / 20);
  }

  /** Beach: golden light that turns to violet as the sun goes down. */
  drawDusk(ctx) {
    const d = this.dusk, mix = (a, b) => Math.round(a + (b - a) * d);
    ctx.fillStyle = `rgba(${mix(255, 50)},${mix(180, 30)},${mix(120, 110)},${(0.06 + 0.26 * d).toFixed(3)})`;
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
  }

  drawHud(ctx) {
    const L = this.level;
    const obj = this.objective();
    Hud.statusBar(ctx, {
      hearts: this.run.hearts,
      objective: obj.text, objectiveIcon: obj.icon, objectiveColor: obj.color,
      stage: `LEVEL ${L.index + 1}`,
      theme: this.zoneTheme,
      timeMs: this.run.timeMs,
      frame: this.frame,
    });
    this.drawPauseButton(ctx);
    Hud.seeThrough(ctx, (g) => this.drawOverlays(g));
  }

  /** Everything that sits over the maze: the minimap, meters, warnings and messages. */
  drawOverlays(ctx) {
    const L = this.level, p = this.player;
    if (Settings.get('map')) {
      const toCatch = this.run.hasCure ? this.zombies.filter((z) => z.isZombie) : [];
      Hud.minimap(ctx, L, p, this.minimapItems(), this.frame, toCatch);
    }
    let y = HUD_H + 4;
    if (!this.run.hasCure) {
      Hud.invisMeter(ctx, p, this.frame);
      y = HUD_H + 22;
    }
    if (L.cfg.sunset) { // how much daylight is left
      PixelFont.draw(ctx, 'SUN', 4, y, { color: '#ffc070', outline: UI.black });
      ctx.fillStyle = UI.black;
      ctx.fillRect(25, y + 1, 42, 6);
      ctx.fillStyle = this.dusk < 0.5 ? '#ffc070' : this.dusk < 0.8 ? '#ff8a8a' : '#a890e8';
      ctx.fillRect(26, y + 2, Math.round(40 * (1 - this.dusk)), 4);
    }
    if (this.haunting.on && (this.frame >> 3) % 2) {
      PixelFont.draw(ctx, `HAUNTED! ${Math.ceil(this.haunting.left / 60)}`, 4, y, { color: UI.red, outline: UI.black });
    }
    if (this.hunter && !this.hunter.leaving && (this.frame >> 3) % 2) {
      PixelFont.draw(ctx, `${HUNTERS[this.hunter.kind].name}! ${Math.ceil(this.hunter.timer / 60)}`, 4, y, { color: UI.red, outline: UI.black });
    }
    if (this.run.debug) {
      // List whatever differs from normal play.
      const notes = [];
      if (Debug.get('fullLight')) notes.push('FULL LIGHT');
      if (!Debug.get('damage')) notes.push('NO DAMAGE');
      if (Debug.get('doors')) notes.push('DOORS OPEN');
      if (Debug.get('speed') !== 1) notes.push(`SPEED ${Debug.get('speed')}X`);
      if (Debug.get('clickWalk')) notes.push(Input.say('CLICK TO WALK', 'TAP TO WALK'));
      const words = ['DEBUG', ...notes];
      for (let i = 0; i < words.length; i += 4) { // four to a line, to stay clear of the minimap
        PixelFont.draw(ctx, words.slice(i, i + 4).join('  '), 4, y + 12 + i * 2.5, { color: UI.blue, outline: UI.black });
      }
    }
    if (this.toast) this.drawToast(ctx, this.toast.text, this.toast.color, this.toast.t);
    else if (this.prompt) this.drawToast(ctx, this.prompt, UI.white, 99);
  }

  drawTiles(ctx, ox, oy) {
    const L = this.level, s = Sprites.sheet;
    const x0 = Math.floor(ox / TILE), y0 = Math.floor((oy + HUD_H) / TILE);
    const x1 = x0 + Math.ceil(VIEW_W / TILE) + 1, y1 = y0 + Math.ceil(VIEW_H / TILE) + 1;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (!L.inBounds(tx, ty)) continue;
        const sx = tx * TILE - ox, sy = ty * TILE - oy;
        const name = L.themeNameAt(tx, ty);
        const tiles = s.tiles[name];
        if (L.isWallTile(tx, ty)) {
          const v = tiles.wallAt(tx, ty);
          const mouth = L.track && ty === L.track.y && (L.trackAt(tx + 1, ty) ? 'right' : L.trackAt(tx - 1, ty) ? 'left' : null);
          if (mouth) ctx.drawImage(s.tiles.city.tunnel[mouth], sx, sy);
          else ctx.drawImage((L.isWallTile(tx, ty + 1) ? tiles.walls : tiles.faces)[v], sx, sy);
          const sw = L.switchAt(tx, ty);
          if (sw) ctx.drawImage(sw.switch.on ? s.switchOn : s.switchOff, sx, sy);
          const jet = L.jetAt(tx, ty);
          if (jet) {
            if (!this.jetOn(jet)) ctx.globalAlpha = 0.45; // resting
            ctx.drawImage(s.jet[DIRS.indexOf(jet.dir)], sx, sy);
            ctx.globalAlpha = 1;
          }
          continue;
        }
        const i = ty * L.w + tx;
        const gate = L.gateAt(tx, ty), door = L.doorAt(tx, ty);
        if (gate && !gate.open) ctx.drawImage(tiles.gate, sx, sy);
        else if (door && !door.open) ctx.drawImage(door.keyLock ? tiles.gate : tiles.door[(this.frame >> 2) % 2], sx, sy);
        else {
          ctx.drawImage(tiles.floors[L.floorVariant[i]], sx, sy);
          if (L.trackAt(tx, ty)) ctx.drawImage(s.rail, sx, sy);
          if (L.decor[i]) ctx.drawImage(s.decor[name][L.decor[i] - 1], sx + 4, sy + 4);
          if (L.safe && L.safe[i]) this.drawMat(ctx, sx, sy, THEMES[name].floor);
        }
        if (gate && gate.open && (this.frame >> 4) % 2 === 0) {
          PixelFont.draw(ctx, '→', sx + 8, sy + 4, { color: UI.green, align: 'center' });
        }
      }
    }
  }

  /** A safe mat: floor-coloured, with a green rim and ridges that pulse as the floor charges. */
  drawMat(ctx, sx, sy, floor) {
    const S = this.surge;
    const glow = S.phase === 'shock' || (S.phase === 'warn' && (this.frame >> 3) % 2);
    ctx.fillStyle = glow ? '#9affc8' : '#3a9a6a';
    ctx.fillRect(sx + 2, sy + 2, 12, 12);
    ctx.fillStyle = floor;
    ctx.fillRect(sx + 3, sy + 3, 10, 10);
    ctx.fillStyle = glow ? '#9affc8' : '#2e6a4a'; // ridges
    for (let k = 0; k < 3; k++) ctx.fillRect(sx + 5, sy + 5 + k * 3, 6, 1);
  }

  /** ZAPPED: the floor flickers brighter as it charges, then blazes while it's live. */
  drawSurge(ctx, ox, oy) {
    const S = this.surge, L = this.level;
    if (S.phase === 'idle') return;
    const charging = S.phase === 'warn';
    const p = charging ? 1 - S.t / SURGE_WARN : 1;
    const pulse = (this.frame >> (charging && p < 0.6 ? 3 : 1)) % 2;
    ctx.globalAlpha = charging ? (0.1 + 0.3 * p) * (pulse ? 1 : 0.55) : pulse ? 0.55 : 0.4;
    ctx.fillStyle = charging || pulse ? '#f0ff40' : '#ffffff';
    const x0 = Math.floor(ox / TILE), y0 = Math.floor((oy + HUD_H) / TILE);
    for (let ty = y0; ty <= y0 + Math.ceil(VIEW_H / TILE) + 1; ty++) {
      for (let tx = x0; tx <= x0 + Math.ceil(VIEW_W / TILE) + 1; tx++) {
        if (L.blocksPlayer(tx, ty) || L.safeAt(tx, ty) || !L.surgeAt(tx, ty)) continue;
        ctx.fillRect(tx * TILE - ox, ty * TILE - oy, TILE, TILE);
      }
    }
    ctx.globalAlpha = 1;
    if (charging) return;
    ctx.fillStyle = UI.white; // crackles across the live floor
    for (let k = 0; k < 40; k++) {
      const tx = x0 + Math.floor(Math.random() * (VIEW_W / TILE + 1)), ty = y0 + Math.floor(Math.random() * (VIEW_H / TILE + 1));
      if (L.blocksPlayer(tx, ty) || L.safeAt(tx, ty) || !L.surgeAt(tx, ty)) continue;
      ctx.fillRect(tx * TILE - ox + Math.floor(Math.random() * 14), ty * TILE - oy + Math.floor(Math.random() * 15), 3, 1);
    }
  }

  /** Streaks of air rushing out of each wind jet that's blowing; they sputter before it stops. */
  drawJetWind(ctx, ox, oy) {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (const j of this.level.jets) {
      const cx = tileCentre(j.fx) - ox, cy = tileCentre(j.fy) - oy;
      if (cx < -16 || cy < -16 || cx > VIEW_W + 16 || cy > VIEW_H + 16) continue;
      const t = this.jetTime(j);
      if (t >= JET_ON || (t > JET_ON - 60 && (this.frame >> 2) % 2)) continue;
      for (let k = 0; k < 3; k++) {
        const along = ((this.frame * 2 + k * 6) % 18) - 9;
        const side = (k - 1) * 4;
        if (j.dir.x) ctx.fillRect(cx + along * j.dir.x - 2, cy + side, 4, 1);
        else ctx.fillRect(cx + side, cy + along * j.dir.y - 2, 1, 4);
      }
    }
  }

  /** Space: glowing rings, one colour per pair. They shrink to a dot while shut. */
  drawPortals(ctx, ox, oy) {
    for (const pt of this.level.portals) {
      const t = this.portalTime(pt), on = t < PORTAL_ON;
      const closing = on && t > PORTAL_ON - 60 && (this.frame >> 2) % 2;
      for (const end of [pt.a, pt.b]) {
        const cx = tileCentre(end.x) - ox, cy = tileCentre(end.y) - oy;
        if (cx < -16 || cy < -16 || cx > VIEW_W + 16 || cy > VIEW_H + 16) continue;
        ctx.fillStyle = pt.colour;
        if (!on) {
          ctx.globalAlpha = 0.5;
          ctx.fillRect(cx - 2, cy - 1, 4, 2);
          ctx.globalAlpha = 1;
          continue;
        }
        ctx.globalAlpha = closing ? 0.35 : 1;
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2 + this.frame / 20;
          const r = i % 2 ? 7 : 5;
          ctx.fillStyle = i % 6 === 0 ? UI.white : pt.colour;
          ctx.fillRect(Math.round(cx + Math.cos(a) * r - 1), Math.round(cy + Math.sin(a) * r - 1), 2, 2);
        }
        ctx.fillStyle = '#1a1040';
        ctx.fillRect(cx - 3, cy - 3, 6, 6);
        ctx.globalAlpha = 1;
      }
    }
  }

  drawItems(ctx, ox, oy) {
    const L = this.level, s = Sprites.sheet;
    const bob = (i) => Math.round(Math.sin(this.frame / 12 + i) * 1.5);
    const drawAt = (img, it, i) => {
      if (it.taken || this.lighting.shadeAt(it.x, it.y) > 3) return;
      ctx.drawImage(img, it.x * TILE - ox, it.y * TILE - oy + bob(i) - 2);
    };
    L.keys.forEach((k, i) => drawAt(s.key, k, i));
    L.hearts.forEach((h, i) => drawAt(s.heart, h, i + 3));
    if (L.cure) drawAt(s.cure, L.cure, 0);
  }

  drawPointers(ctx, ox, oy) {
    const L = this.level;
    if (L.exit && L.exit.open) Hud.pointer(ctx, tileCentre(L.exit.x), tileCentre(L.exit.y), ox, oy, UI.green, this.frame);
    if (this.lab && !this.lab.entered && L.keysLeft() === 0) {
      Hud.pointer(ctx, tileCentre(L.labDoor.x), tileCentre(L.labDoor.y), ox, oy, UI.purple, this.frame);
    } else if (this.doorHint) {
      const d = this.doorHint.door;
      Hud.pointer(ctx, tileCentre(d.x), tileCentre(d.y), ox, oy, '#f0ff40', this.frame);
    }
    if (this.run.hasCure) {
      // Point at the closest zombie still waiting to be healed.
      let best = null, bestD = Infinity;
      for (const z of this.zombies) {
        if (!z.isZombie) continue;
        const d = Math.hypot(z.x - this.player.x, z.y - this.player.y);
        if (d < bestD) { best = z; bestD = d; }
      }
      if (best) Hud.pointer(ctx, best.x, best.y, ox, oy, UI.yellow, this.frame + 8);
    }
  }

  minimapItems() {
    const L = this.level;
    const items = [];
    for (const k of L.keys) if (!k.taken) items.push({ x: k.x, y: k.y, color: UI.yellow, blink: true });
    for (const h of L.hearts) if (!h.taken) items.push({ x: h.x, y: h.y, color: UI.red });
    if (L.cure && !L.cure.taken) items.push({ x: L.cure.x, y: L.cure.y, color: UI.purple, blink: true });
    if (this.lab && !this.run.hasCure) items.push({ x: this.lab.room.machine.x + 1, y: this.lab.room.y0, color: UI.purple });
    if (L.exit) items.push({ x: L.exit.x, y: L.exit.y, color: L.exit.open ? UI.green : UI.red });
    for (const d of L.doors) items.push({ x: d.x, y: d.y, color: d.open ? UI.green : d.keyLock ? UI.yellow : '#f0ff40' });
    return items;
  }

  drawToast(ctx, text, color, t) {
    if (t < 20 && t % 4 < 2) return;
    const w = PixelFont.measure(text) + 16;
    const x = Math.round((VIEW_W - w) / 2), y = VIEW_H - 24;
    Hud.panel(ctx, x, y, w, 19, color, 0.5);
    PixelFont.draw(ctx, text, VIEW_W / 2, y + 6, { color, align: 'center', outline: UI.black });
  }

  drawPause(ctx) {
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalAlpha = 1;
    const items = this.pauseItems();
    const { x, y, w, h, menuY } = pausePanel(items.length);
    Hud.panel(ctx, x, y, w, h, THEMES[this.zoneTheme].accent);
    PixelFont.draw(ctx, 'PAUSED', VIEW_W / 2, y + 9, { color: UI.white, align: 'center', scale: 2 });
    drawMenu(ctx, items, this.pauseMenu.index, menuY, this.frame);
    PixelFont.draw(ctx, Input.say('ESC OR CLICK II TO RESUME', 'TAP II TO RESUME'), VIEW_W / 2, y + h - 15, { color: UI.grey, align: 'center' });
    this.drawPauseButton(ctx); // stays visible (and clickable) above the dimmed screen
  }

  /** The two-bar pause icon in the status bar; brightens under the mouse. */
  drawPauseButton(ctx) {
    const b = PAUSE_BUTTON;
    const hover = inRect(b, Input.pointer);
    ctx.fillStyle = hover || this.paused ? UI.dark : UI.black;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = hover ? UI.white : this.paused ? UI.yellow : UI.grey;
    ctx.fillRect(b.x + 3, b.y + 3, 2, 6);
    ctx.fillRect(b.x + 7, b.y + 3, 2, 6);
  }
}

/** Stepped fade to black (0 = clear, 1 = black), in 4 hard steps. */
function drawFade(ctx, amount) {
  const step = Math.min(4, Math.max(0, Math.floor(amount * 5)));
  if (step === 0) return;
  ctx.globalAlpha = step / 4;
  ctx.fillStyle = UI.black;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.globalAlpha = 1;
}
