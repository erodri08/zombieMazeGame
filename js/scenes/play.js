'use strict';
// The game itself: one attempt at a level.

/** Your hearts, your time, and whether you have the cure (final level only). */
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

class PlayScene extends PlayView {
  constructor(game, run) {
    super();
    this.game = game;
    this.run = run;
    const L = (this.level = new Level(run.index));
    this.lighting = new Lighting();
    Settings.set('map', true); // every level starts with the minimap on (M hides it)
    this.ambience = new Ambience();
    this.effects = new Effects();
    const recharge = INVIS_COOLDOWN - run.index * INVIS_COOLDOWN_STEP - (run.index + 1 >= INVIS_FAST_LEVEL ? INVIS_FAST_BONUS : 0);
    this.player = new Player(tileCentre(1), tileCentre(L.entry.y), L.cfg.theme, recharge);
    this.zombies = L.zombieSpawns.map((spawn, i) => new Zombie(spawn, i, L));
    this.totalZombies = this.zombies.length;

    this.hazards = [];
    this.hazardTimer = L.cfg.hazardEvery;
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
    this.meteorWait = 0; // frames until the shower's next asteroid
    this.blackout = new Blackout(L.cfg.final ? BLACKOUT_FIRST_FINAL : BLACKOUT_FIRST);
    this.arrived = null; // the portal pair you've just come through
    this.train = L.track ? new Train(L.track) : null;
    this.nextBeep = 0;   // frames until the train's next warning beep
    this.lab = L.labRoom ? new CureLab(L) : null;
    this.huntFrom = -1;  // where the final lab's zombies are heading
    this.huntField = null;
    // The electric floor or the windstorm (see SURGES): 'idle' -> 'warn' -> 'live' -> 'idle'.
    // It only counts down while you're somewhere it can hit. `kind`: the one that can hit you here.
    const surge = SURGES[L.surgeAt(1, L.entry.y)];
    this.surge = { kind: null, phase: 'idle', t: surge ? surge.every : SURGE_FIRST_FINAL, hit: false };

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
  }

  startMusic() {
    Sound.setTempo(this.musicTempo());
    Sound.playSong(this.songName());
  }

  /** Is a hunter after you? */
  get chased() { return !!this.hunter && !this.hunter.leaving; }

  songName() {
    if (this.run.hasCure) return 'heal';
    if (this.chased) return this.hunter.kind; // each hunter has its own chase music
    return this.level.cfg.theme; // each level's song is named after its theme
  }

  /** Songs speed up the longer you take. Chase music doesn't: it's timed to the chase. */
  musicTempo() {
    if (this.chased) return 1;
    return 1 + Math.min(1, this.frame / TEMPO_RAMP_FRAMES) * TEMPO_RAMP_MAX;
  }

  /** The theme of the zone you're standing in (always the level's theme, except in the final level). */
  get zoneTheme() { return this.level.themeNameAt(this.player.tx, this.player.ty); }

  // ------------------------------------------------------------ update ----
  update() {
    if (this.paused) return this.updatePause();
    if (this.fade > 0) {
      if (--this.fade === 0) this.game.setScene(cutsceneFor(this.game, this.run));
      return;
    }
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

    const world = { hasCure: this.run.hasCure, huntField: this.trailToPlayer(), zombies: this.zombies };
    for (const z of this.zombies) z.update(L, p, world);
    this.zombies = this.zombies.filter((z) => z.state !== 'gone');
    this.handleShooting();
    this.updateHunter();
    this.updateBlackout();

    this.handleZombieContact();
    this.handlePickups();
    this.updateSurge();
    this.updateHazards();
    this.updateAsteroids();
    this.updateFires();
    this.effects.update();
    this.ambience.update(this.zoneTheme, () => this.litSpot(false), () => this.litSpot(true));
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
      if (left > 0) continue;
      if (L.exit) {
        L.exit.open = true;
        setTimeout(() => Sound.sfx('gate'), 250);
        this.say('THE EXIT IS OPEN! FOLLOW THE ARROW →', UI.green);
      } else this.say('NOW UNLOCK THE LAB DOOR! FOLLOW THE ARROW', UI.purple, 260);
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

  /** A random lit spot near the player: on the floor, or on a flowery hedge. Null if it picks a bad one. */
  litSpot(flowers) {
    const L = this.level, p = this.player, reach = 4 * TILE;
    const x = p.x + (Math.random() * 2 - 1) * reach, y = p.y + (Math.random() * 2 - 1) * reach;
    const tx = toTile(x), ty = toTile(y);
    if (L.isWallTile(tx, ty) !== flowers || !this.lighting.isLit(tx, ty) || L.themeNameAt(tx, ty) !== this.zoneTheme) return null;
    if (flowers && !Tiles.onWall(this.zoneTheme, Sprites.sheet.tiles[this.zoneTheme].wallAt(tx, ty))) return null;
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
      if (!door.switch || (door.keyLock && L.keysLeft() > 0) || (door.open && !door.toggles)) continue;
      const sw = door.switch;
      // Where you stand to use it (the lab's works from outside too, but not from the doorway).
      const spots = [{ x: sw.fx, y: sw.fy }];
      if (sw.outside) spots.push(sw.outside);
      const inDoorway = p.tx === door.x && p.ty === door.y;
      const beside = !inDoorway && spots.some((f) => Math.abs(p.tx - f.x) + Math.abs(p.ty - f.y) <= 1);
      const onSwitch = (pt) => pt && pt.y > HUD_H && toTile(pt.x + this.camX) === sw.x && toTile(pt.y + this.camY - HUD_H) === sw.y;
      if (onSwitch(Input.pointer)) Input.wantPointerCursor();
      if (beside) {
        this.prompt = door.keyLock ? Input.say('PRESS E TO UNLOCK THE DOOR', 'TAP USE TO UNLOCK THE DOOR')
          : Input.say('PRESS E OR CLICK THE SWITCH', 'TAP USE OR TAP THE SWITCH');
      }
      const clicked = onSwitch(click);
      const inReach = clicked && spots.some((f) => { // not through walls
        const walk = L.distanceField(f.x, f.y)[p.ty * L.w + p.tx];
        return walk >= 0 && walk <= 3;
      });
      if ((beside && Input.pressed('confirm')) || inReach) {
        if (door.keyLock) {
          L.unlockLab();
          this.huntFrom = -1;
          Sound.sfx('gate');
          this.effects.burst(tileCentre(door.x), tileCentre(door.y), [UI.yellow, UI.white], 16);
          continue;
        }
        if (door.toggles) { this.toggleLabDoor(door); continue; }
        door.open = true;
        sw.on = true;
        Sound.sfx('switch');
        this.effects.burst(tileCentre(sw.x), tileCentre(sw.y), [UI.electric, UI.white], 12);
        this.effects.burst(tileCentre(door.x), tileCentre(door.y), [UI.electric, UI.white], 16);
        this.say('A DOOR HAS OPENED! FOLLOW THE ARROW', UI.electric, 240);
        this.doorHint = { door, t: 420 };
      } else if (clicked) {
        this.say('GET CLOSER TO USE THE SWITCH', UI.yellow, 120);
      }
    }
  }

  /** The final lab's door opens and shuts as often as you like. It shoves any zombie in the doorway back out. */
  toggleLabDoor(door) {
    const inDoorway = (e) => (e.tx === door.x && e.ty === door.y) || (Math.abs(e.x - tileCentre(door.x)) < 13 && Math.abs(e.y - tileCentre(door.y)) < 13);
    if (door.open && inDoorway(this.player)) {
      this.say('YOU ARE IN THE DOORWAY!', UI.yellow, 120);
      Sound.sfx('hurt');
      return;
    }
    if (door.open) {
      const away = this.player.x > tileCentre(door.x) ? -1 : 1; // to the side you're not on
      for (const z of this.zombies.filter(inDoorway)) z.moveTo(door.x + away, door.y);
    }
    door.open = !door.open;
    door.switch.on = door.open;
    this.huntFrom = -1;
    Sound.sfx('switch');
    this.effects.burst(tileCentre(door.x), tileCentre(door.y), [UI.electric, UI.white], 16);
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
    const { ix, iy } = heldDirection();
    const reach = TILE / 2 + PLAYER_HALF + 1; // touching distance, centre to centre
    for (const door of this.level.doors) {
      if (door.open || !door.switch || door.keyLock) continue;
      const dx = tileCentre(door.x) - p.x, dy = tileCentre(door.y) - p.y;
      const pushing = (Math.abs(dx) <= reach && Math.abs(dy) < TILE / 2 && Math.sign(dx) === ix) ||
                      (Math.abs(dy) <= reach && Math.abs(dx) < TILE / 2 && Math.sign(dy) === iy);
      if (!pushing) continue;
      const colors = [UI.electric, UI.white, '#9ae0ff'];
      this.doorSparkWait = DOOR_SPARK_EVERY;
      this.effects.burst((p.x + tileCentre(door.x)) / 2, (p.y + tileCentre(door.y)) / 2, colors, 22, 2);
      if (this.canBeHit()) this.damage(1, { colors, sound: null });
      Sound.sfx('doorzap');
      this.say(door.toggles ? 'THE DOOR IS ELECTRIFIED! USE ITS SWITCH.' : 'THE DOOR IS ELECTRIFIED! FIND ITS SWITCH.', UI.electric, 180);
    }
  }

  /** Wind jets start and stop on their own, for a different time each time. */
  handleJets() {
    for (const j of this.level.jets) {
      if (--j.left > 0) continue;
      const [min, max] = j.on ? JET_OFF : JET_ON;
      j.on = !j.on;
      j.left = min + Math.random() * (max - min);
    }
    const p = this.player;
    if (p.flying || p.riding || p.jetCooldown > 0) return;
    const jet = this.level.jetFrom(p.tx, p.ty);
    if (!jet || !jet.on || Math.abs(p.x - tileCentre(jet.fx)) > 5 || Math.abs(p.y - tileCentre(jet.fy)) > 5) return;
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
    if (this.raining) this.hunterTimer = Math.max(this.hunterTimer, RAIN_CALM); // it waits out the storm...
    if (this.showering) this.hunterTimer = Math.max(this.hunterTimer, METEOR_CALM); // ...or the meteor shower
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
  /** Jungle: a 15-second rainstorm every 45 seconds, on hold while the snake's about. Wading through it is slow. */
  updateRain() {
    this.raining = false;
    if (!THEMES[this.zoneTheme].rain || this.hunter) return;
    const change = this.rain.update();
    this.raining = this.rain.on;
    if (change === 'start') this.say('A RAINSTORM! IT SLOWS YOU DOWN', UI.blue, 200);
    if (this.raining && this.frame % RAIN_PATTER === 0) Sound.sfx('rain');
  }

  /** Castle and space: now and then your flashlight goes out for a few seconds (see Blackout). */
  updateBlackout() {
    const B = this.blackout, t = THEMES[this.zoneTheme];
    if (!t.blackout || this.run.hasCure) {
      if (B.on) B.stop();
      return;
    }
    let due = this.hunter ? 0 : this.hunterTimer;
    if (t.meteors) due = this.showering ? 0 : Math.min(due, this.meteors.due);
    const change = B.update(t.blackout, due), sound = t.blackout === 'eclipse' ? 'eclipse' : 'haunt';
    if (change === 'stop') Sound.sfx('switch');
    else if (change === 'start' || (B.on && B.left % 200 === 0)) Sound.sfx(sound);
  }

  /** Beach: how far the sun has set, 0 to 1. (Always 0 on other levels, and in the final level.) */
  get dusk() { return this.level.cfg.sunset ? Math.min(1, this.run.frames / SUNSET_FRAMES) : 0; }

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
    const sound = train.update();
    if (sound && inCity) Sound.sfx(sound, train.loudnessAt(p));
    if (this.nextBeep > 0) this.nextBeep--;
    else if (inCity && !p.riding && train.warns(p)) {
      Sound.sfx('bell');
      this.nextBeep = TRAIN_BEEPS - 1;
    }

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
      // No lightning or rocks during a surge, or just before one.
      const surging = this.surge.kind && (this.surge.phase !== 'idle' || this.surge.t < 90);
      const fall = kinds[Math.floor(Math.random() * kinds.length)];
      if (fall === 'asteroid') { if (!this.blackout.on) this.spawnAsteroid(); }
      else if (!p.flying && !p.riding && !surging) this.spawnHazard(fall);
    }
    for (const h of this.hazards) {
      if (!h.update()) continue;
      if (h instanceof Quicksand) {
        const hole = h instanceof BlackHole;
        Sound.sfx(hole ? 'blackhole' : 'quicksand');
        this.effects.burst(h.x, h.y, hole ? ['#c77dff', '#ff8a4a'] : THEMES[h.theme].quicksand.slice(1), 8, 0.8);
      } else if (h instanceof Strike) {
        Sound.sfx('strike');
        this.shake = Math.max(this.shake, 8);
        this.effects.burst(h.x, h.y, [UI.electric, UI.white], 16, 1.8);
      } else {
        Sound.sfx('rock');
        this.shake = Math.max(this.shake, 6);
        this.effects.burst(h.x, h.y, THEMES[h.theme].rock, 12, 1.2);
      }
      if (h.hits(p) && this.canBeHit() && !this.sheltered) this.damage(1);
    }
    this.hazards = this.hazards.filter((h) => !h.done);
  }

  /** Space: an asteroid sweeps straight across the view from any side. */
  spawnAsteroid(shower = false) {
    const cx = this.camX + VIEW_W / 2, cy = this.camY + (VIEW_H - HUD_H) / 2;
    this.asteroids.push(new Asteroid(cx, cy, this.player, this.zoneTheme, shower));
    Sound.sfx('asteroid');
  }

  /** Is there a meteor shower here, or the last of one still flying? */
  get showering() { return !!THEMES[this.zoneTheme].meteors && (this.meteors.on || this.asteroids.some((a) => a.shower)); }

  updateAsteroids() {
    const p = this.player;
    if (THEMES[this.zoneTheme].meteors && !this.hunter) { // showers are on hold while the alien's about
      if (this.meteors.update() === 'start') {
        Sound.sfx('meteors');
        this.say('METEOR SHOWER! WATCH THE EDGES', '#ffb070', 200);
      }
      if (this.meteors.on && --this.meteorWait <= 0) {
        const [min, max] = METEOR_GAP;
        this.meteorWait = min + Math.random() * (max - min);
        this.spawnAsteroid(true);
      }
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
    const theme = L.themeNameAt(tx, ty), landings = [];
    if (THEMES[theme].drift) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!L.blocksZombie(tx + dx, ty + dy)) landings.push({ tx: tx + dx, ty: ty + dy });
    }
    this.hazards.push(new HAZARD_TYPES[kind](tx, ty, theme, landings.length ? pick(landings) : null));
  }

  /** Are you under one of the wind level's shelters? They keep off windstorms and falling rocks. */
  get sheltered() {
    const { tx, ty } = this.player;
    return this.level.surgeAt(tx, ty) === 'storm' && this.level.safeAt(tx, ty);
  }

  /**
   * Now and then the electric floor charges up and shocks, or a windstorm blows in.
   * Anyone not on a safe mat, or under a shelter, loses a heart.
   */
  updateSurge() {
    const S = this.surge, L = this.level, p = this.player;
    if (this.run.hasCure) return;
    const kind = L.surgeAt(p.tx, p.ty), storm = kind === 'storm';
    if (kind !== S.kind) {
      // Left the section: it dies down until you come back.
      if (S.phase !== 'idle') Object.assign(S, { phase: 'idle', t: 600 });
      S.kind = kind;
    }
    if (!kind) return;
    const { every, warn, frames } = SURGES[kind];
    if (--S.t > 0) {
      if (S.phase !== 'live') return;
      if (storm) this.shake = Math.max(this.shake, 2);
      if (!S.hit && !p.flying && !L.safeAt(p.tx, p.ty) && this.canBeHit()) {
        S.hit = true;
        this.damage(1);
        this.effects.burst(p.x, p.y, [storm ? '#a8d0f0' : UI.electric, UI.white], 14, 1.6);
      }
      return;
    }
    if (S.phase === 'idle') {
      Object.assign(S, { phase: 'warn', t: warn });
      Sound.sfx(storm ? 'gusts' : 'charge');
      if (storm) this.say('A WINDSTORM IS COMING! GET UNDER A SHELTER!', '#a8d0f0', warn);
      else this.say('THE FLOOR IS CHARGING! STAND ON A SAFE MAT!', UI.electric, warn);
    } else if (S.phase === 'warn') {
      Object.assign(S, { phase: 'live', t: frames, hit: false });
      Sound.sfx(storm ? 'storm' : 'shock');
      this.shake = Math.max(this.shake, 10);
    } else {
      Object.assign(S, { phase: 'idle', t: every - warn - frames });
    }
  }

  /** Volcano: fires flare up near you, burn for 8 seconds, then die down. */
  updateFires() {
    const p = this.player;
    const near = !!THEMES[this.zoneTheme].fires, { final } = this.level.cfg;
    if (final && near && !this.nearFire) {
      while (this.fires.length < FIRE_WELCOME && this.spawnFire()) { /* spawnFire adds one */ }
    }
    this.nearFire = near;
    if (near && --this.fireTimer <= 0) {
      this.fireTimer = Math.round((final ? FIRE_EVERY_FINAL : FIRE_EVERY) * (0.7 + Math.random() * 0.6));
      if (this.fires.length < (final ? FIRE_MAX_FINAL : FIRE_MAX)) this.spawnFire();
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
    if (left > 0) return { text: `FIND KEYS ${L.keys.length - left}/${L.keys.length}`, icon: icons.key, color: UI.yellow };
    if (L.cfg.final) {
      if (!this.run.hasCure) return { text: this.lab.objective(this.player), icon: icons.cure, color: UI.purple };
      const saved = this.totalZombies - this.zombiesLeft();
      return { text: `HEAL ZOMBIES ${saved}/${this.totalZombies}`, icon: icons.zombie, color: UI.green };
    }
    return { text: 'EXIT OPEN! GO →', color: UI.green };
  }
}
