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
    this.zombies = L.zombieSpawns.map((spawn, i) => new Zombie(spawn, i, L));
    this.totalZombies = this.zombies.length;

    this.hazards = [];
    this.hazardTimer = L.cfg.hazardEvery || 0;
    this.fires = [];
    this.fireTimer = FIRE_EVERY;
    this.shots = [];
    this.shark = null;
    this.sharkTimer = SHARK_FIRST;
    this.sharkZone = L.cfg.final ? L.zones.findIndex((z) => THEMES[z.theme].shark) : -1;
    this.sharkField = null;
    this.sharkFrom = -1;
    // ZAPPED's floor surge: 'idle' -> 'warn' (3 s) -> 'shock' (1 s) -> 'idle'.
    // In the final level it only counts down while you're in the electric section, and starts sooner.
    this.surge = { phase: 'idle', t: L.safe ? (L.cfg.final ? 1200 : SURGE_EVERY) : Infinity, hit: false };

    this.frame = 0;
    this.toast = null;
    this.prompt = null;
    this.doorHint = null;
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

  songName() {
    if (this.run.hasCure) return 'heal';
    if (this.shark && !this.shark.leaving) return 'shark';
    return this.level.cfg.final ? 'final' : 'dungeon';
  }

  musicTempo() {
    const ramp = Math.min(1, this.frame / TEMPO_RAMP_FRAMES) * TEMPO_RAMP_MAX;
    return 1 + this.run.index * TEMPO_PER_LEVEL + ramp;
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
    p.snorkel = this.zoneTheme === 'water';
    if (this.debugOn('clickWalk')) this.handleClickToMove();
    else p.path = null; // switched off mid-walk
    p.update(L);
    L.visit(p.tx, p.ty);
    if (Input.pressed('invis')) this.turnInvisible();

    this.prompt = null;
    this.handleDoorShock();
    this.handleSwitches();
    this.handleJets();

    const world = { hasCure: this.run.hasCure };
    for (const z of this.zombies) z.update(L, p, world);
    this.zombies = this.zombies.filter((z) => z.state !== 'gone');
    this.handleShooting();
    this.updateShark();

    this.handleZombieContact();
    this.handlePickups();
    this.updateSurge();
    this.updateHazards();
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
    if (--this.fade === 0) this.game.setScene(new ResultsScene(this.game, this.run));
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
    if (p.flying) return;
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

  /** Lose `amount` hearts (1 for most things, 0.25 for ice and sparks). */
  damage(amount) {
    if ((this.run.debug && !Debug.get('damage')) || this.dying) return;
    const p = this.player;
    this.run.hearts = Math.max(0, Math.round((this.run.hearts - amount) * 4) / 4);
    p.hurt(amount < 1 ? SMALL_HIT_INVULN : INVULN_FRAMES);
    this.shake = amount < 1 ? 4 : 12;
    this.effects.burst(p.x, p.y - 4, [UI.red, '#ff9090'], amount < 1 ? 6 : 14);
    if (this.run.hearts <= 0) {
      this.dying = 100;
      Sound.stopSong();
      Sound.sfx('death');
    } else {
      Sound.sfx('hurt');
    }
  }

  canBeHit() {
    const p = this.player;
    return p.invuln === 0 && !p.flying && this.dying === 0;
  }

  handlePickups() {
    const p = this.player;
    const L = this.level;
    if (p.flying) return;
    const near = (it) => !it.taken && Math.hypot(tileCentre(it.x) - p.x, tileCentre(it.y) - p.y) < PICKUP_RANGE;

    for (const k of L.keys) {
      if (!near(k)) continue;
      k.taken = true;
      Sound.sfx('key');
      this.effects.burst(p.x, p.y - 6, [UI.yellow, UI.white]);
      const left = L.keysLeft();
      this.effects.text(p.x, p.y - 22, left ? `${left} TO GO` : 'ALL KEYS!', UI.yellow);
      if (left === 0 && L.exit) {
        L.exit.open = true;
        this.say('THE EXIT IS OPEN! FOLLOW THE ARROW →', UI.green);
        setTimeout(() => Sound.sfx('gate'), 250);
      } else if (left === 0 && L.labDoor) {
        L.labDoor.open = true;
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
      if (this.shark) this.shark.leave();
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
      if (door.open || !door.switch) continue;
      const sw = door.switch;
      const steps = Math.abs(p.tx - sw.fx) + Math.abs(p.ty - sw.fy);
      const onSwitch = (pt) => pt && pt.y > HUD_H && toTile(pt.x + this.camX) === sw.x && toTile(pt.y + this.camY - HUD_H) === sw.y;
      if (onSwitch(Input.pointer)) Input.wantPointerCursor();
      if (steps <= 1) this.prompt = Input.say('PRESS E OR CLICK THE SWITCH', 'TAP USE OR TAP THE SWITCH');
      const clicked = onSwitch(click);
      if ((steps <= 1 && Input.pressed('confirm')) || (clicked && steps <= 3)) {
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

  /** Walking into a locked electric door costs a heart (the lab's key door is just locked). */
  handleDoorShock() {
    const p = this.player;
    if (!p.moving || p.flying) return;
    const ix = (Input.held('right') ? 1 : 0) - (Input.held('left') ? 1 : 0);
    const iy = (Input.held('down') ? 1 : 0) - (Input.held('up') ? 1 : 0);
    const reach = TILE / 2 + PLAYER_HALF + 1; // touching distance, centre to centre
    for (const door of this.level.doors) {
      if (door.open || !door.switch) continue;
      const dx = tileCentre(door.x) - p.x, dy = tileCentre(door.y) - p.y;
      const pushing = (Math.abs(dx) <= reach && Math.abs(dy) < TILE / 2 && Math.sign(dx) === ix) ||
                      (Math.abs(dy) <= reach && Math.abs(dx) < TILE / 2 && Math.sign(dy) === iy);
      if (!pushing || !this.canBeHit()) continue;
      this.damage(1);
      Sound.sfx('zap');
      this.effects.burst(p.x + Math.sign(dx) * 6, p.y + Math.sign(dy) * 6, ['#f0ff40', UI.white], 14, 1.6);
      this.say('THE DOOR IS ELECTRIFIED! FIND ITS SWITCH.', '#f0ff40', 180);
    }
  }

  /** Each wind jet blows for JET_ON frames, then rests for JET_OFF, on its own timing. */
  jetTime(jet) { return (this.frame + jet.phase) % (JET_ON + JET_OFF); }
  jetOn(jet) { return this.jetTime(jet) < JET_ON; }

  handleJets() {
    const p = this.player;
    if (p.flying || p.jetCooldown > 0) return;
    const jet = this.level.jetFrom(p.tx, p.ty);
    if (!jet || !this.jetOn(jet) || Math.abs(p.x - tileCentre(jet.fx)) > 5 || Math.abs(p.y - tileCentre(jet.fy)) > 5) return;
    p.launch(jet.tx, jet.ty);
    Sound.sfx('wind');
    this.effects.burst(p.x, p.y, [UI.white, '#d8e4e4'], 12, 1.4);
  }

  // ------------------------------------------------- shooters and shark ----
  handleShooting() {
    const L = this.level, p = this.player;
    if (!this.run.hasCure && !p.hidden && !p.flying) {
      for (const z of this.zombies) {
        if (!z.wantsToShoot(L, p)) continue;
        this.shots.push(new Projectile(z.x, z.y, p.x, p.y - 4, z.shoots));
        z.reload = SHOTS[z.shoots].reload + Math.floor(Math.random() * 30);
        Sound.sfx(z.shoots);
      }
    }
    for (const s of this.shots) {
      s.update(L);
      if (s.dead || p.flying || Math.hypot(s.x - p.x, s.y - (p.y - 4)) >= 7) continue;
      s.dead = true;
      if (this.canBeHit() && !p.hidden) this.damage(SHOT_DAMAGE);
    }
    for (const s of this.shots) {
      if (s.dead) this.effects.burst(s.x, s.y, s.debris, 5, 0.8);
    }
    this.shots = this.shots.filter((s) => !s.dead);
  }

  /**
   * The zombie shark shows up now and then while you're in the water, hunts
   * you for 15 seconds, then swims off.
   */
  updateShark() {
    const L = this.level, p = this.player;
    const inWater = !!THEMES[this.zoneTheme].shark;
    if (this.shark) {
      const s = this.shark;
      const wasLeaving = s.leaving;
      if (this.run.hasCure || !inWater) s.leave();
      const key = p.ty * L.w + p.tx;
      if (key !== this.sharkFrom) {
        this.sharkField = L.distanceField(p.tx, p.ty, this.sharkZone);
        this.sharkFrom = key;
      }
      s.update(L, p, this.sharkField);
      if (s.dangerous && this.canBeHit() && !p.hidden && Math.abs(s.x - p.x) < 11 && Math.abs(s.y - p.y) < 10) this.damage(1);
      if (s.leaving && !wasLeaving) this.startMusic(); // the chase is over
      if (s.gone) {
        this.shark = null;
        this.sharkTimer = SHARK_EVERY;
      }
      return;
    }
    if (!inWater || this.run.hasCure || --this.sharkTimer > 0) return;
    const field = L.distanceField(p.tx, p.ty, this.sharkZone);
    const spots = [], backup = [];
    for (let i = 0; i < field.length; i++) {
      const d = field[i];
      const tx = i % L.w, ty = (i / L.w) | 0;
      if (d >= 9 && d <= 16 && !this.lighting.isLit(tx, ty)) spots.push({ tx, ty });
      else if (d >= 6) backup.push({ tx, ty });
    }
    const pool = spots.length ? spots : backup;
    if (!pool.length) { this.sharkTimer = 60; return; }
    const at = pool[Math.floor(Math.random() * pool.length)];
    this.shark = new Shark(at.tx, at.ty, this.sharkZone);
    this.sharkFrom = -1;
    Sound.sfx('shark');
    this.startMusic();
    this.say('A ZOMBIE SHARK! SWIM FOR IT!', UI.red, 200);
  }

  // ------------------------------------------------------------ hazards ----
  updateHazards() {
    const L = this.level, p = this.player;
    const fall = THEMES[this.zoneTheme].fall;
    if (fall && L.cfg.hazardEvery > 0 && --this.hazardTimer <= 0) {
      this.hazardTimer = Math.round(L.cfg.hazardEvery * (0.6 + Math.random() * 0.8));
      // No lightning while the floor charges up or is live (or about to be).
      const surging = this.surge.phase !== 'idle' || this.surge.t < 90;
      if (!p.flying && !(fall === 'strike' && surging)) this.spawnHazard(fall);
    }
    for (const h of this.hazards) {
      if (!h.update()) continue;
      if (h instanceof Quicksand) {
        Sound.sfx('quicksand');
        this.effects.burst(h.x, h.y, ['#c8b080', '#8a7040'], 8, 0.8);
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

  /** Drop something on a lit floor tile near the player (often right on them). */
  spawnHazard(kind) {
    const L = this.level, p = this.player;
    const ok = (tx, ty) => !L.blocksZombie(tx, ty) && THEMES[L.themeNameAt(tx, ty)].fall === kind &&
      !this.hazards.some((h) => h.tx === tx && h.ty === ty);
    const spots = [];
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const tx = p.tx + dx, ty = p.ty + dy;
        if (ok(tx, ty) && this.lighting.isLit(tx, ty)) spots.push({ tx, ty });
      }
    }
    if (!spots.length) return;
    const target = Math.random() < 0.5 && ok(p.tx, p.ty) ? { tx: p.tx, ty: p.ty } : spots[Math.floor(Math.random() * spots.length)];
    this.hazards.push(new HAZARD_TYPES[kind](target.tx, target.ty, L.themeNameAt(target.tx, target.ty)));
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
    if (THEMES[this.zoneTheme].fires && --this.fireTimer <= 0) {
      this.fireTimer = Math.round(FIRE_EVERY * (0.7 + Math.random() * 0.6));
      if (this.fires.length < FIRE_MAX) this.spawnFire();
    }
    for (const f of this.fires) {
      if (f.update() && Math.hypot(f.x - p.x, f.y - p.y) < 7 * TILE) Sound.sfx('fire');
      if (f.hits(p) && this.canBeHit()) this.damage(1);
    }
    this.fires = this.fires.filter((f) => !f.done);
  }

  spawnFire() {
    const L = this.level, p = this.player;
    for (let tries = 0; tries < 30; tries++) {
      const tx = p.tx + Math.floor(Math.random() * 15) - 7, ty = p.ty + Math.floor(Math.random() * 11) - 5;
      if (Math.abs(tx - p.tx) + Math.abs(ty - p.ty) < 2) continue;
      if (L.blocksZombie(tx, ty) || !THEMES[L.themeNameAt(tx, ty)].fires) continue;
      if (this.fires.some((f) => f.tx === tx && f.ty === ty)) continue;
      if ([...L.keys, ...L.hearts].some((it) => !it.taken && it.x === tx && it.y === ty)) continue;
      this.fires.push(new Fire(tx, ty, 'fire'));
      return;
    }
  }

  say(text, color, frames = 220) {
    this.toast = { text, color, t: frames };
  }

  objective() {
    const L = this.level, icons = Sprites.sheet.icon;
    const left = L.keysLeft();
    if (L.cfg.final) {
      if (left > 0) return { text: `FIND KEYS ${L.keys.length - left}/${L.keys.length}`, icon: icons.key, color: UI.yellow };
      if (!this.run.hasCure) return { text: 'FIND THE CURE', icon: icons.cure, color: UI.purple };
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
    const flicker = Math.random() < 0.03 ? -0.6 : 0;
    let radius = L.cfg.light + (this.run.hasCure ? 1 : 0) + flicker;
    if (this.surge.phase === 'warn') radius += 1.5 * (1 - this.surge.t / SURGE_WARN); // the floor's glow
    if (this.surge.phase === 'shock') radius += 3;
    const lights = [...this.fires, ...this.hazards].map((h) => ({ x: h.x, y: h.y, r: h.light }));
    this.lighting.compute(L, p, this.camX, this.camY, radius, this.debugOn('fullLight'), lights);

    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    this.drawTiles(ctx, ox, oy);
    this.drawSurge(ctx, ox, oy);
    this.drawItems(ctx, ox, oy);
    this.drawJetWind(ctx, ox, oy);
    for (const h of this.hazards) if (h instanceof Quicksand) h.draw(ctx, ox, oy);
    for (const f of this.fires) f.draw(ctx, ox, oy);

    // Y-sort characters. Zombies show in lit areas and, faintly (under the
    // dither), in places you've walked. They stay hidden everywhere else.
    const visible = (e) => this.lighting.shadeAt(toTile(e.x), toTile(e.y)) <= 3;
    const actors = this.zombies.filter(visible);
    if (this.shark && visible(this.shark)) actors.push(this.shark);
    if (this.dying === 0 || (this.dying >> 2) % 2) actors.push(p);
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) a.draw(ctx, ox, oy);
    for (const s of this.shots) s.draw(ctx, ox, oy);
    for (const h of this.hazards) if (h instanceof FallingRock) h.draw(ctx, ox, oy);

    this.lighting.draw(ctx, ox, oy);
    for (const h of this.hazards) if (h instanceof Strike) h.draw(ctx, ox, oy);
    this.effects.draw(ctx, ox, oy);
    this.ambience.draw(ctx, ox, oy);
    this.drawPointers(ctx, ox, oy);
    this.drawHud(ctx);

    if (this.paused) this.drawPause(ctx);
    if (this.fade > 0) drawFade(ctx, 1 - this.fade / 30);
    else if (this.fadeIn > 0) drawFade(ctx, this.fadeIn / 20);
  }

  drawHud(ctx) {
    const L = this.level, p = this.player;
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
    if (Settings.get('map')) {
      const toCatch = this.run.hasCure ? this.zombies.filter((z) => z.isZombie) : [];
      Hud.minimap(ctx, L, p, this.minimapItems(), this.frame, toCatch);
    }
    let y = HUD_H + 4;
    if (!this.run.hasCure) {
      Hud.invisMeter(ctx, p, this.frame);
      y = HUD_H + 22;
    }
    if (this.shark && !this.shark.leaving && (this.frame >> 3) % 2) {
      PixelFont.draw(ctx, `SHARK! ${Math.ceil(this.shark.timer / 60)}`, 4, y, { color: UI.red, outline: UI.black });
    }
    if (this.run.debug) {
      // List whatever differs from normal play.
      const notes = [];
      if (Debug.get('fullLight')) notes.push('FULL LIGHT');
      if (!Debug.get('damage')) notes.push('NO DAMAGE');
      if (Debug.get('clickWalk')) notes.push(Input.say('CLICK TO WALK', 'TAP TO WALK'));
      PixelFont.draw(ctx, ['DEBUG', ...notes].join('  '), 4, y + 12, { color: UI.blue, outline: UI.black });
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
          ctx.drawImage(L.isWallTile(tx, ty + 1) ? tiles.wall : tiles.wallFace, sx, sy);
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
    if (this.doorHint) {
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
    if (L.exit) items.push({ x: L.exit.x, y: L.exit.y, color: L.exit.open ? UI.green : UI.red });
    for (const d of L.doors) items.push({ x: d.x, y: d.y, color: d.open ? UI.green : d.keyLock ? UI.yellow : '#f0ff40' });
    return items;
  }

  drawToast(ctx, text, color, t) {
    if (t < 20 && t % 4 < 2) return;
    const w = PixelFont.measure(text) + 16;
    const x = Math.round((VIEW_W - w) / 2), y = VIEW_H - 24;
    Hud.panel(ctx, x, y, w, 19, color);
    PixelFont.draw(ctx, text, VIEW_W / 2, y + 6, { color, align: 'center' });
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
