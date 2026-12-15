'use strict';
// =============================================================================
//  A Run is one playthrough: which stage you're on, which way you're heading,
//  your hearts and your time. The Level objects it owns remember what you've
//  collected and explored.
// =============================================================================
class Run {
  constructor() {
    this.usedEasy = false;    // set if easy mode was on at any point; keeps it off the score table
    this.levels = [];
    this.index = 0;
    this.returning = false;   // true on the way back out, after the final level
    this.hasCure = false;
    this.hearts = START_HEARTS;
    this.frames = 0;
    this.penaltyMs = 0;
    this.continues = 0;
  }
  level(i) { return this.levels[i] || (this.levels[i] = new Level(i)); }
  get timeMs() { return this.frames * STEP_MS + this.penaltyMs; }
}

// =============================================================================
//  The main gameplay scene.
// =============================================================================
const PAUSE_PANEL = { w: 200, h: 136 };
PAUSE_PANEL.x = (VIEW_W - PAUSE_PANEL.w) / 2;
PAUSE_PANEL.y = (VIEW_H - PAUSE_PANEL.h) / 2;
const PAUSE_MENU_Y = PAUSE_PANEL.y + 32;

// Small pause button in the status bar, between the objective and the stage name.
const PAUSE_BUTTON = { x: 249, y: 2, w: 12, h: 12 };
const inRect = (r, p) => p && p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

class PlayScene {
  constructor(game, run) {
    this.game = game;
    this.run = run;
    this.lighting = new Lighting();
    this.enterLevel(run.index, run.returning ? 'right' : 'left');
  }

  // ------------------------------------------------------------- setup ----
  enterLevel(index, side) {
    const run = this.run;
    run.index = index;
    const L = (this.level = run.level(index));

    L.entry.open = false;
    if (L.exit) L.exit.open = !run.returning && L.keysLeft() === 0;

    const sx = side === 'left' ? 1 : L.exit.x - 1;
    const sy = side === 'left' ? L.entry.y : L.exit.y;
    this.player = new Player(tileCentre(sx), tileCentre(sy), side === 'left' ? 'right' : 'left');
    this.player.invuln = 60;

    this.zombies = L.zombieSpawns
      .map((spawn, i) => (L.healed[i] ? null : new Zombie(spawn, i, L, run)))
      .filter(Boolean);
    this.rocks = [];
    this.rockTimer = L.cfg.rockEvery;
    this.effects = new Effects();
    this.chaseField = null;
    this.chaseFrom = -1;

    this.frame = 0;
    this.toast = null;
    this.shake = 0;
    this.intro = 150;
    this.dying = 0;
    this.fade = 0;
    this.pending = null;
    this.paused = false;

    this.openEntryIfDone(false);
    L.visit(this.player.tx, this.player.ty);
    this.updateCamera();
    Sound.setTempo(this.musicTempo());
    Sound.playSong(run.hasCure ? 'heal' : L.cfg.final ? 'final' : 'dungeon');
  }

  /** How far through the run this stage is: 0..3 on the way in, 4..6 on the way back. */
  get progressStep() {
    return this.run.returning ? 2 * (LEVELS.length - 1) - this.level.index : this.level.index;
  }

  musicTempo() {
    const ramp = Math.min(1, this.frame / TEMPO_RAMP_FRAMES) * TEMPO_RAMP_MAX;
    return 1 + this.progressStep * TEMPO_PER_STAGE + ramp;
  }

  get healPhase() {
    return this.run.hasCure && (this.run.returning || this.level.cfg.final);
  }

  // ------------------------------------------------------------ update ----
  update() {
    if (this.paused) return this.updatePause();
    if (this.fade > 0) return this.updateFade();
    if (this.intro > 0) {
      this.intro--;
      this.frame++;
      Input.wantPointerCursor();
      if ((Input.pressed('confirm') || Input.clicked()) && this.intro < 130) this.intro = 0;
      return;
    }
    const overButton = inRect(PAUSE_BUTTON, Input.pointer);
    if (overButton) Input.wantPointerCursor();
    if (Input.pressed('pause') || inRect(PAUSE_BUTTON, Input.clicked())) {
      this.paused = true;
      this.pauseMenu = { index: 0 };
      Sound.sfx('pause');
      return;
    }
    if (Settings.get('easy')) this.run.usedEasy = true;
    if (this.dying > 0) {
      this.effects.update();
      if (--this.dying === 0) this.game.setScene(new GameOverScene(this.game, this.run));
      return;
    }

    this.frame++;
    this.run.frames++;
    Sound.setTempo(this.musicTempo());
    const L = this.level;
    this.player.update(L);
    L.visit(this.player.tx, this.player.ty);
    if (Input.pressed('invis')) this.turnInvisible();

    if (this.zombies.some((z) => z.chaser)) {
      const key = this.player.ty * L.w + this.player.tx;
      if (key !== this.chaseFrom) {
        this.chaseField = L.distanceField(this.player.tx, this.player.ty);
        this.chaseFrom = key;
      }
    }
    const world = { hasCure: this.run.hasCure, chaseField: this.chaseField };
    for (const z of this.zombies) z.update(L, this.player, world);
    this.zombies = this.zombies.filter((z) => z.state !== 'gone');

    this.handleZombieContact();
    this.handlePickups();
    this.updateRocks();
    this.effects.update();
    this.handleGates();

    if (this.toast && --this.toast.t <= 0) this.toast = null;
    if (this.shake > 0) this.shake--;
    this.updateCamera();
  }

  /** Pause menu: resume, the settings toggles, then quit. */
  pauseItems() { return ['RESUME', ...Settings.labels(), 'QUIT TO TITLE']; }

  updatePause() {
    if (inRect(PAUSE_BUTTON, Input.pointer)) Input.wantPointerCursor();
    if (Input.pressed('pause') || Input.pressed('back') || inRect(PAUSE_BUTTON, Input.clicked())) {
      this.paused = false;
      return;
    }
    const items = this.pauseItems();
    const choice = menuInput(this.pauseMenu, items, PAUSE_MENU_Y);
    if (choice === 0) this.paused = false;
    else if (choice === items.length - 1) this.game.setScene(new TitleScene(this.game));
    else if (choice > 0) Settings.toggle(Settings.OPTIONS[choice - 1].key);
  }

  updateFade() {
    this.fade--;
    if (this.fade > 0) return;
    const next = this.pending;
    this.pending = null;
    if (next.win) this.game.setScene(new WinScene(this.game, this.run));
    else this.enterLevel(next.index, next.side);
  }

  updateCamera() {
    const L = this.level;
    const viewH = VIEW_H - HUD_H;
    const worldW = L.w * TILE, worldH = L.h * TILE;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    this.camX = Math.round(worldW <= VIEW_W ? (worldW - VIEW_W) / 2 : clamp(this.player.x - VIEW_W / 2, 0, worldW - VIEW_W));
    this.camY = Math.round(worldH <= viewH ? (worldH - viewH) / 2 : clamp(this.player.y - viewH / 2, 0, worldH - viewH));
  }

  // ---------------------------------------------------------- gameplay ----
  handleZombieContact() {
    const p = this.player;
    for (const z of this.zombies) {
      if (!z.isZombie) continue;
      if (Math.abs(z.x - p.x) >= CONTACT_RANGE || Math.abs(z.y - p.y) >= CONTACT_RANGE) continue;
      if (this.run.hasCure) {
        z.heal();
        this.level.healed[z.index] = true;
        this.effects.burst(z.x, z.y - 4, [UI.yellow, UI.white, UI.green], 16);
        this.effects.text(z.x, z.y - 24, 'THANKS!', UI.yellow);
        Sound.sfx('heal');
        this.openEntryIfDone(true);
      } else if (p.invuln === 0 && !p.hidden) {
        this.damage();
      }
    }
  }

  /** Vanish for a few seconds; zombies heading your way turn round. */
  turnInvisible() {
    const p = this.player;
    if (this.run.hasCure || !p.hide()) return; // no need once zombies are harmless
    for (const z of this.zombies) z.scare(p);
    Sound.sfx('invis');
    this.effects.burst(p.x, p.y - 4, [UI.blue, UI.white], 14, 1.2);
  }

  damage() {
    if (Settings.get('easy')) return;
    const p = this.player;
    this.run.hearts--;
    p.hurt();
    this.shake = 12;
    this.effects.burst(p.x, p.y - 4, [UI.red, '#ff9090'], 14);
    if (this.run.hearts <= 0) {
      this.dying = 100;
      Sound.stopSong();
      Sound.sfx('death');
    } else {
      Sound.sfx('hurt');
    }
  }

  handlePickups() {
    const p = this.player;
    const L = this.level;
    const near = (it) => !it.taken && Math.hypot(tileCentre(it.x) - p.x, tileCentre(it.y) - p.y) < PICKUP_RANGE;

    for (const k of L.keys) {
      if (!near(k)) continue;
      k.taken = true;
      Sound.sfx('key');
      this.effects.burst(p.x, p.y - 6, [UI.yellow, UI.white]);
      const left = L.keysLeft();
      this.effects.text(p.x, p.y - 22, left ? `${left} TO GO` : 'ALL KEYS!', UI.yellow);
      if (left === 0 && L.exit && !this.run.returning) {
        L.exit.open = true;
        this.say('THE EXIT IS OPEN! FOLLOW THE ARROW →', UI.green);
        setTimeout(() => Sound.sfx('gate'), 250);
      }
    }

    for (const h of L.hearts) {
      if (!near(h) || this.run.hearts >= HEART_LIMIT) continue; // full health still gets a bonus heart
      h.taken = true;
      this.run.hearts++;
      Sound.sfx('heart');
      this.effects.burst(p.x, p.y - 6, [UI.red, UI.white]);
      this.effects.text(p.x, p.y - 22, '+♥', UI.red);
    }

    if (L.cure && near(L.cure)) {
      L.cure.taken = true;
      this.run.hasCure = true;
      Sound.sfx('cure');
      Sound.playSong('heal');
      this.effects.burst(p.x, p.y - 6, [UI.purple, UI.white, '#7dff6a'], 30, 2.2);
      this.say('YOU HAVE THE CURE! TOUCH ZOMBIES TO HEAL THEM', UI.purple, 300);
    }
  }

  updateRocks() {
    const L = this.level;
    if (L.cfg.rockEvery > 0 && --this.rockTimer <= 0) {
      this.rockTimer = Math.round(L.cfg.rockEvery * (0.6 + Math.random() * 0.8));
      this.spawnRock();
    }
    for (const r of this.rocks) {
      if (!r.update()) continue;
      Sound.sfx('rock');
      this.shake = Math.max(this.shake, 6);
      this.effects.burst(r.x, r.y, ['#8a8078', '#4a4440', '#c8c0b8'], 12, 1.2);
      const p = this.player;
      if (Math.hypot(r.x - p.x, r.y - p.y) < 11 && p.invuln === 0 && this.dying === 0) this.damage();
    }
    this.rocks = this.rocks.filter((r) => !r.done);
  }

  /** Drop a rock on a lit floor tile near the player (often right on them). */
  spawnRock() {
    const L = this.level, p = this.player;
    const spots = [];
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const tx = p.tx + dx, ty = p.ty + dy;
        if (!L.blocksZombie(tx, ty) && this.lighting.isLit(tx, ty)) spots.push({ tx, ty });
      }
    }
    if (!spots.length) return;
    const target = Math.random() < 0.5 ? { tx: p.tx, ty: p.ty } : spots[Math.floor(Math.random() * spots.length)];
    if (L.blocksZombie(target.tx, target.ty)) return;
    this.rocks.push(new FallingRock(tileCentre(target.tx), tileCentre(target.ty)));
  }

  openEntryIfDone(announce) {
    const L = this.level;
    if (!this.healPhase || L.entry.open || !L.healed.every(Boolean)) return;
    L.entry.open = true;
    if (announce) {
      this.say(L.index === 0 ? 'EVERYONE IS SAVED! ESCAPE ←' : 'EVERYONE HERE IS SAVED! GO BACK ←', UI.green);
      setTimeout(() => Sound.sfx('gate'), 250);
    }
  }

  handleGates() {
    const L = this.level, tx = this.player.tx, ty = this.player.ty;
    if (L.exit && L.exit.open && tx === L.exit.x && ty === L.exit.y) {
      this.startTransition({ index: L.index + 1, side: 'left' });
    } else if (L.entry.open && tx === L.entry.x && ty === L.entry.y) {
      this.run.returning = true;
      this.startTransition(L.index === 0 ? { win: true } : { index: L.index - 1, side: 'right' });
    }
  }

  startTransition(next) {
    this.pending = next;
    this.fade = 30;
    if (next.win) {
      Sound.stopSong();
      Sound.sfx('win');
    }
  }

  say(text, color, frames = 220) {
    this.toast = { text, color, t: frames };
  }

  objective() {
    const L = this.level, icons = Sprites.sheet.icon;
    if (!this.run.hasCure) {
      if (L.cfg.final) return { text: 'FIND THE CURE', icon: icons.cure, color: UI.purple };
      const left = L.keysLeft();
      if (left > 0) return { text: `FIND KEYS ${L.keys.length - left}/${L.keys.length}`, icon: icons.key, color: UI.yellow };
      return { text: 'EXIT OPEN! GO →', color: UI.green };
    }
    const saved = L.healed.filter(Boolean).length;
    if (saved < L.healed.length) return { text: `HEAL ZOMBIES ${saved}/${L.healed.length}`, icon: icons.zombie, color: UI.green };
    return { text: L.index === 0 ? 'ESCAPE! GO ←' : 'GO BACK ←', color: UI.green };
  }

  // -------------------------------------------------------------- draw ----
  draw(ctx) {
    const L = this.level;
    const shakeX = this.shake ? Math.round((Math.random() - 0.5) * 4) : 0;
    const shakeY = this.shake ? Math.round((Math.random() - 0.5) * 4) : 0;
    const ox = this.camX + shakeX;
    const oy = this.camY - HUD_H + shakeY;

    // Light radius flickers a tiny bit now and then, like a cheap torch.
    const flicker = Math.random() < 0.03 ? -0.6 : 0;
    const radius = L.cfg.light + (this.run.hasCure ? 1 : 0) + flicker;
    this.lighting.compute(L, this.player, this.camX, this.camY, radius, Settings.get('easy'));

    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    this.drawTiles(ctx, ox, oy);
    this.drawItems(ctx, ox, oy);

    // Y-sort characters so they overlap correctly.
    // Zombies show in lit areas and, faintly (under the dither), in areas
    // you've explored. They stay hidden in places you've never been.
    const actors = this.zombies.filter((z) => this.lighting.shadeAt(toTile(z.x), toTile(z.y)) <= 3);
    if (this.dying === 0 || (this.dying >> 2) % 2) actors.push(this.player);
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) a === this.player ? a.draw(ctx, ox, oy) : a.draw(ctx, ox, oy, L.tileset);
    for (const r of this.rocks) r.draw(ctx, ox, oy);

    this.lighting.draw(ctx, ox, oy);
    this.effects.draw(ctx, ox, oy);
    this.drawPointers(ctx, ox, oy);

    const obj = this.objective();
    Hud.statusBar(ctx, {
      hearts: this.run.hearts,
      objective: obj.text, objectiveIcon: obj.icon, objectiveColor: obj.color,
      stage: `STAGE ${L.index + 1}`,
      timeMs: this.run.timeMs,
      frame: this.frame,
    });
    this.drawPauseButton(ctx);
    if (Settings.get('map')) Hud.minimap(ctx, L, this.player, this.minimapItems(), this.frame);
    if (!this.run.hasCure) Hud.invisMeter(ctx, this.player, this.frame);
    if (Settings.get('easy')) PixelFont.draw(ctx, 'EASY MODE', 4, HUD_H + 22, { color: UI.blue, outline: UI.black });
    if (this.toast) this.drawToast(ctx);

    if (this.intro > 0) this.drawIntro(ctx);
    if (this.paused) this.drawPause(ctx);
    if (this.fade > 0) this.drawFade(ctx, 1 - this.fade / 30);
    else if (this.intro > 130) this.drawFade(ctx, (this.intro - 130) / 20);
  }

  drawTiles(ctx, ox, oy) {
    const L = this.level;
    const tiles = Sprites.sheet.tiles[L.tileset];
    const x0 = Math.floor(ox / TILE), y0 = Math.floor((oy + HUD_H) / TILE);
    const x1 = x0 + Math.ceil(VIEW_W / TILE) + 1, y1 = y0 + Math.ceil(VIEW_H / TILE) + 1;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (!L.inBounds(tx, ty)) continue;
        const sx = tx * TILE - ox, sy = ty * TILE - oy;
        const gate = L.gateAt(tx, ty);
        let img;
        if (L.isWallTile(tx, ty)) img = L.isWallTile(tx, ty + 1) ? tiles.wall : tiles.wallFace;
        else if (gate && !gate.open) img = tiles.gate;
        else img = tiles.floors[L.floorVariant[ty * L.w + tx]];
        ctx.drawImage(img, sx, sy);
        if (gate && gate.open && (this.frame >> 4) % 2 === 0) {
          PixelFont.draw(ctx, gate === L.exit ? '→' : '←', sx + 8, sy + 4, { color: UI.green, align: 'center' });
        }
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
    const gateTarget = (g) => Hud.pointer(ctx, tileCentre(g.x), tileCentre(g.y), ox, oy, UI.green, this.frame);
    if (L.exit && L.exit.open && !this.run.returning) gateTarget(L.exit);
    if (L.entry.open) gateTarget(L.entry);
    if (this.healPhase) {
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
    if (L.exit) items.push({ x: L.exit.x, y: L.exit.y, color: L.exit.open && !this.run.returning ? UI.green : UI.red });
    items.push({ x: L.entry.x, y: L.entry.y, color: L.entry.open ? UI.green : UI.red });
    return items;
  }

  drawToast(ctx) {
    const { text, color, t } = this.toast;
    if (t < 20 && t % 4 < 2) return;
    const w = PixelFont.measure(text) + 16;
    const x = Math.round((VIEW_W - w) / 2), y = VIEW_H - 24;
    Hud.panel(ctx, x, y, w, 19, color);
    PixelFont.draw(ctx, text, VIEW_W / 2, y + 6, { color, align: 'center' });
  }

  drawIntro(ctx) {
    const L = this.level, run = this.run;
    const title = run.returning ? `STAGE ${L.index + 1} - RETURN` : L.cfg.final ? 'FINAL STAGE' : `STAGE ${L.index + 1}`;
    let goal;
    if (run.hasCure) goal = `HEAL ALL ${L.healed.filter((h) => !h).length} ZOMBIES`;
    else if (L.cfg.final) goal = 'FIND THE CURE. ONE OF THEM HUNTS YOU!';
    else goal = `FIND ${L.keys.length} KEYS TO OPEN THE EXIT`;

    // The box grows to fit its widest line, with a margin inside the border.
    const textW = Math.max(PixelFont.measure(title, 2), PixelFont.measure(goal), PixelFont.measure(L.cfg.name));
    const w = Math.max(220, textW + 28), h = 78;
    const x = Math.round((VIEW_W - w) / 2), y = HUD_H + (VIEW_H - HUD_H - h) / 2;
    Hud.panel(ctx, x, y, w, h, L.theme.hi);
    PixelFont.draw(ctx, title, VIEW_W / 2, y + 10, { color: UI.white, align: 'center', scale: 2 });
    PixelFont.draw(ctx, L.cfg.name, VIEW_W / 2, y + 30, { color: L.theme.hi, align: 'center' });
    PixelFont.draw(ctx, goal, VIEW_W / 2, y + 46, { color: UI.yellow, align: 'center' });
    if ((this.frame >> 4) % 2 === 0) {
      PixelFont.draw(ctx, 'PRESS ENTER', VIEW_W / 2, y + 62, { color: UI.grey, align: 'center' });
    }
  }

  drawPause(ctx) {
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalAlpha = 1;
    const { x, y, w, h } = PAUSE_PANEL;
    Hud.panel(ctx, x, y, w, h);
    PixelFont.draw(ctx, 'PAUSED', VIEW_W / 2, y + 9, { color: UI.white, align: 'center', scale: 2 });
    drawMenu(ctx, this.pauseItems(), this.pauseMenu.index, PAUSE_MENU_Y, this.frame);
    PixelFont.draw(ctx, 'ESC OR CLICK II TO RESUME', VIEW_W / 2, y + h - 16, { color: UI.grey, align: 'center' });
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

  /** Stepped fade to black (0 = clear, 1 = black), in 4 hard steps. */
  drawFade(ctx, amount) {
    const step = Math.min(4, Math.max(0, Math.floor(amount * 5)));
    if (step === 0) return;
    ctx.globalAlpha = step / 4;
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalAlpha = 1;
  }
}
