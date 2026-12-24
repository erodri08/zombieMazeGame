'use strict';
// =============================================================================
//  Things that move: the player, zombies, the hunters (shark, snake and alien
//  saucer), things zombies throw, and visual effects. Positions are world pixels at the entity's
//  centre.
// =============================================================================

const tileCentre = (t) => t * TILE + TILE / 2;
const toTile = (px) => Math.floor(px / TILE);

/** Which picture of a walk to show at step `n`: stand, one foot, stand, the other. */
const walkFrame = (n) => [0, 1, 0, 2][Math.floor(n) & 3];
/** The direction something moving by (dx, dy) faces, or `was` if it isn't moving. */
const facingFor = (dx, dy, was) => (dx ? (dx > 0 ? 'right' : 'left') : dy ? (dy > 0 ? 'down' : 'up') : was);

// ------------------------------------------------------------------ player ----
class Player {
  constructor(x, y, facing) {
    this.x = x;
    this.y = y;
    this.facing = facing;
    this.moving = false;
    this.walkTime = 0;
    this.invuln = 0;         // frames left when nothing can hurt you
    this.grazed = 0;         // frames left when small hits (thrown things) can't
    this.invis = 0;          // frames of invisibility left
    this.invisCooldown = 0;  // frames until invisibility can be used again
    this.invisRecharge = INVIS_COOLDOWN; // how long that takes on this level
    this.flight = null;      // set while a wind jet carries you over a hedge
    this.jetCooldown = 0;
    this.costume = 'grass';  // which outfit to draw (see costumes.js)
    this.speedScale = 1;     // slower in the rain, faster with the debug speed setting
    this.riding = false;     // aboard the city train
    this.path = null;        // debug click-to-walk: tiles to walk through after a click
  }

  get tx() { return toTile(this.x); }
  get ty() { return toTile(this.y); }
  get flying() { return this.flight !== null; }
  get hidden() { return this.invis > 0; }
  get canHide() { return this.invis === 0 && this.invisCooldown === 0; }

  update(level) {
    if (this.invuln > 0) this.invuln--;
    if (this.grazed > 0) this.grazed--;
    if (this.invis > 0) this.invis--;
    else if (this.invisCooldown > 0) this.invisCooldown--;
    if (this.jetCooldown > 0) this.jetCooldown--;
    if (this.flight) return this.updateFlight();
    if (this.riding) { this.path = null; this.moving = false; return; } // the train moves you

    const ix = (Input.held('right') ? 1 : 0) - (Input.held('left') ? 1 : 0);
    const iy = (Input.held('down') ? 1 : 0) - (Input.held('up') ? 1 : 0);
    if (!ix && !iy && this.path) return this.followPath(level);
    this.moving = ix !== 0 || iy !== 0;

    const total = PLAYER_SPEED * this.speedScale;
    // High (debug) speeds move in several small steps, so walls still work.
    const steps = Math.ceil(total / PLAYER_SPEED - 0.001), speed = total / steps;
    for (let i = 0; i < steps; i++) this.walk(level, ix, iy, speed);
    if (this.moving) this.walkTime++;
  }

  /**
   * One step towards (ix, iy). Held diagonally against a wall (easily done with a thumb on
   * the touch pad), you go along it at full speed, and turn as soon as there's an opening.
   */
  walk(level, ix, iy, speed) {
    if (ix && iy) {
      const openX = !this.collides(level, this.x + ix * speed, this.y);
      const openY = !this.collides(level, this.x, this.y + iy * speed);
      if (openX && openY) speed *= Math.SQRT1_2;
      else if (openX) iy = 0;
      else if (openY) ix = 0;
    }
    this.facing = facingFor(ix, iy, this.facing);
    // Corner assist is only for one direction at a time, so diagonals slide along walls.
    if (ix) this.moveAxis(level, ix * speed, 0, iy === 0);
    if (iy) this.moveAxis(level, 0, iy * speed, ix === 0);
  }

  /**
   * Debug mode's click-to-walk: head for the centre of the next tile on the
   * path. Every tile on it is open, so this needs no wall checks.
   */
  followPath(level) {
    const next = this.path[0];
    if (!next || level.blocksPlayer(next.x, next.y)) { this.path = null; this.moving = false; return; }
    const dx = tileCentre(next.x) - this.x, dy = tileCentre(next.y) - this.y;
    const dist = Math.hypot(dx, dy), speed = PLAYER_SPEED * this.speedScale;
    if (Math.abs(dx) > Math.abs(dy)) this.facing = dx > 0 ? 'right' : 'left';
    else if (dy) this.facing = dy > 0 ? 'down' : 'up';
    if (dist <= speed) {
      this.x += dx;
      this.y += dy;
      this.path.shift();
      if (!this.path.length) this.path = null;
    } else {
      this.x += (dx / dist) * speed;
      this.y += (dy / dist) * speed;
    }
    this.moving = true;
    this.walkTime++;
  }

  /** Turn invisible. Returns false if it's still recharging. */
  hide() {
    if (!this.canHide) return false;
    this.invis = INVIS_FRAMES;
    this.invisCooldown = this.invisRecharge;
    return true;
  }

  /** Blown by a wind jet: fly in an arc to the centre of tile (tx, ty). */
  launch(tx, ty) {
    this.flight = { x0: this.x, y0: this.y, x1: tileCentre(tx), y1: tileCentre(ty), t: 0 };
    this.path = null;
  }

  updateFlight() {
    const f = this.flight;
    f.t++;
    const p = Math.min(1, f.t / JET_FLIGHT);
    this.x = f.x0 + (f.x1 - f.x0) * p;
    this.y = f.y0 + (f.y1 - f.y0) * p;
    this.walkTime++;
    if (p >= 1) {
      this.flight = null;
      this.jetCooldown = 30;
    }
  }

  /** Height above the ground while flying (for drawing). */
  get lift() {
    return this.flight ? Math.sin(Math.min(1, this.flight.t / JET_FLIGHT) * Math.PI) * 18 : 0;
  }

  collides(level, x, y) {
    const h = PLAYER_HALF;
    const x0 = toTile(x - h), x1 = toTile(x + h - 0.01);
    const y0 = toTile(y - h), y1 = toTile(y + h - 0.01);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (level.blocksPlayer(tx, ty)) return true;
      }
    }
    return false;
  }

  moveAxis(level, dx, dy, assist) {
    if (!this.collides(level, this.x + dx, this.y + dy)) {
      this.x += dx;
      this.y += dy;
      return;
    }
    if (!assist) return;
    // Blocked: if we're nearly lined up with an open corridor, slide into it.
    const along = dx !== 0 ? 'y' : 'x';
    const lane = tileCentre(toTile(this[along]));
    const off = lane - this[along];
    if (off === 0 || Math.abs(off) > CORNER_ASSIST_PX) return;
    const aheadX = dx !== 0 ? this.tx + Math.sign(dx) : this.tx;
    const aheadY = dy !== 0 ? this.ty + Math.sign(dy) : this.ty;
    if (level.blocksPlayer(aheadX, aheadY)) return;
    const step = Math.sign(off) * Math.min(Math.abs(off), Math.abs(dx + dy));
    const nx = along === 'x' ? this.x + step : this.x;
    const ny = along === 'y' ? this.y + step : this.y;
    if (!this.collides(level, nx, ny)) {
      this.x = nx;
      this.y = ny;
    }
  }

  draw(ctx, camX, camY) {
    const safe = Math.max(this.invuln, this.grazed);
    if (safe > 0 && (safe >> 2) % 2 === 0) return; // blink
    const sx = Math.round(this.x - camX), sy = Math.round(this.y - camY);
    const lift = Math.round(this.lift);
    if (lift) { // shadow on the ground under you
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(sx - 4, sy + 3, 8, 2);
    }
    const frame = this.moving || this.flight ? walkFrame(this.walkTime / 8) : 0;
    const set = Sprites.sheet.players[this.costume];
    if (this.hidden) {
      // Ghostly shimmer; flickers faster in the last second as a warning.
      const rate = this.invis < 60 ? 2 : 4;
      ctx.globalAlpha = (this.invis >> rate) % 2 ? 0.25 : 0.4;
    }
    ctx.drawImage(set[this.facing][frame], sx - 8, sy - 11 - lift);
    ctx.globalAlpha = 1;
  }
}

// ------------------------------------------------------------------ zombie ----
const ZOMBIE_STEP = 7; // pixels it shuffles between one picture of its walk and the next

class Zombie {
  /**
   * Zombies move tile-to-tile like arcade ghosts: walk to the centre of the
   * next tile, then pick a new direction (never reversing unless stuck).
   * Until the cure is found each one stays inside its own zone.
   */
  constructor(spawn, index, level) {
    this.x = tileCentre(spawn.x);
    this.y = tileCentre(spawn.y);
    this.tx = spawn.x;
    this.ty = spawn.y;
    this.index = index;
    this.zone = spawn.zone;
    this.theme = level.zones[spawn.zone].theme;
    this.shoots = THEMES[this.theme].shoot || null; // what it throws: a key of SHOTS
    this.reload = this.shoots ? 60 + Math.floor(Math.random() * SHOTS[this.shoots].reload) : 0;
    this.hunting = false; // coming for you in the final lab, from anywhere
    this.ghost = !!THEMES[this.theme].ghost;
    this.phasing = false; // a ghost on its way through a wall
    this.confused = false; // standing still, puzzled, while you're invisible
    this.speed = level.cfg.zombieSpeed;
    this.aggroRange = level.cfg.aggro;
    this.dir = null;
    this.alerted = false;
    this.facing = ['down', 'left', 'right'][Math.floor(Math.random() * 3)];
    this.walkTime = Math.floor(Math.random() * 32);
    this.walked = this.walkTime; // pixels: its feet keep pace with the ground
    this.state = 'zombie'; // 'zombie' -> 'human' -> 'gone'
    this.timer = 0;
    this.person = index % Sprites.sheet.humans.length;
  }

  get isZombie() { return this.state === 'zombie'; }

  heal() {
    this.state = 'human';
    this.timer = 90;
  }

  update(level, player, world) {
    if (this.state === 'human') {
      if (--this.timer <= 0) this.state = 'gone';
      return;
    }
    // You've vanished: stop dead and look puzzled until you reappear.
    this.confused = player.hidden && !world.hasCure;
    if (this.confused) return;
    if (this.reload > 0) this.reload--;
    const speed = this.speed * (world.hasCure ? 0.85 : this.alerted ? 1.3 : 1);
    const goalX = tileCentre(this.tx), goalY = tileCentre(this.ty);
    const dx = goalX - this.x, dy = goalY - this.y;
    if (Math.abs(dx) + Math.abs(dy) <= speed) {
      this.x = goalX;
      this.y = goalY;
      this.chooseNext(level, player, world);
    } else {
      this.x += Math.sign(dx) * Math.min(Math.abs(dx), speed);
      this.y += Math.sign(dy) * Math.min(Math.abs(dy), speed);
      this.facing = facingFor(dx, dy, this.facing);
      this.walked += speed;
    }
    this.walkTime++;
  }

  chooseNext(level, player, world) {
    const lock = world.hasCure || this.hunting ? -1 : this.zone;
    this.phasing = false;
    if (this.ghost && !world.hasCure && Math.random() < GHOST_CHANCE && this.throughWall(level, lock)) return;
    // They know better than to wander onto the train line.
    let options = DIRS.filter((d) => !level.blocksZombie(this.tx + d.x, this.ty + d.y, lock) && !level.trackAt(this.tx + d.x, this.ty + d.y));
    if (options.length === 0) return;
    const ptx = player.tx, pty = player.ty;
    const dist = Math.abs(ptx - this.tx) + Math.abs(pty - this.ty);
    // With the cure in your hands, zombies run from you instead.
    const fleeing = world.hasCure && dist <= FLEE_TILES;
    const trail = this.hunting && !world.hasCure && world.huntField;
    const at = (d) => trail[(this.ty + d.y) * level.w + this.tx + d.x];
    const onTrail = trail ? options.filter((d) => at(d) >= 0) : [];
    // Normally zombies never turn back; a fleeing or hunting one may.
    if (this.dir && options.length > 1 && !fleeing && !onTrail.length) {
      options = options.filter((d) => !(d.x === -this.dir.x && d.y === -this.dir.y));
    }

    this.alerted = !world.hasCure && !player.hidden && this.aggroRange > 0 && dist <= this.aggroRange &&
      level.lineOfSight(this.tx, this.ty, ptx, pty);

    let choice;
    if (fleeing) choice = minBy(options, (d) => -Math.hypot(this.tx + d.x - ptx, this.ty + d.y - pty));
    else if (onTrail.length) choice = minBy(onTrail, at);
    else if (this.alerted) choice = minBy(options, (d) => Math.hypot(this.tx + d.x - ptx, this.ty + d.y - pty));
    else choice = options[Math.floor(Math.random() * options.length)];
    this.dir = choice;
    this.tx += choice.x;
    this.ty += choice.y;
  }

  /** Ghosts: drift through a wall to the corridor on its other side, if there is one. */
  throughWall(level, lock) {
    const ways = DIRS.filter((d) => {
      const x = this.tx + 2 * d.x, y = this.ty + 2 * d.y;
      return level.inBounds(x, y) && level.isWallTile(this.tx + d.x, this.ty + d.y) && !level.blocksZombie(x, y, lock) && !level.trackAt(x, y);
    });
    if (!ways.length) return false;
    this.dir = ways[Math.floor(Math.random() * ways.length)];
    this.tx += 2 * this.dir.x;
    this.ty += 2 * this.dir.y;
    this.phasing = true;
    return true;
  }

  /** Some themes' zombies throw things when they see you, but not once they're close: then they go for you. */
  wantsToShoot(level, player) {
    if (!this.shoots || !this.isZombie || this.reload > 0 || this.confused) return false;
    const away = Math.hypot(player.x - this.x, player.y - this.y) / TILE;
    if (away < SHOT_MIN_TILES || away > SHOTS[this.shoots].range) return false;
    return level.lineOfSight(toTile(this.x), toTile(this.y), player.tx, player.ty);
  }

  draw(ctx, camX, camY) {
    let img;
    let hop = 0;
    if (this.state === 'human') {
      img = Sprites.sheet.humans[this.person][this.facing === 'left' ? 'left' : 'right'][0];
      hop = Math.abs(Math.sin(this.timer * 0.25)) * 4;
      ctx.globalAlpha = Math.min(1, this.timer / 30);
    } else {
      img = Sprites.sheet.zombies[this.theme][this.facing][this.confused ? 0 : walkFrame(this.walked / ZOMBIE_STEP)];
      // Shooters glow just before they fire.
      if (this.shoots && this.reload < 20 && (this.reload >> 1) % 2) ctx.globalAlpha = 0.6;
      if (this.ghost) { // see-through and floating, fainter still inside a wall
        if (this.phasing) ctx.globalAlpha = 0.55;
        hop = 4 + Math.sin(this.walkTime / 12 + this.index) * 2;
        ctx.fillStyle = 'rgba(0,0,0,0.45)'; // its shadow stays on the ground
        ctx.fillRect(Math.round(this.x - camX) - 4, Math.round(this.y - camY) + 5, 8, 2);
      }
    }
    const sx = Math.round(this.x - camX), sy = Math.round(this.y - camY - hop);
    ctx.drawImage(img, sx - 8, sy - 11);
    ctx.globalAlpha = 1;
    if (this.confused) { // a bobbing "?" over its head
      PixelFont.draw(ctx, '?', sx, sy - 21 + ((this.walkTime + this.index * 7) % 40 < 20 ? 0 : -1),
        { color: UI.white, align: 'center', outline: UI.black });
    }
  }
}

function minBy(list, score) {
  let best = list[0], bestScore = Infinity;
  for (const item of list) {
    const s = score(item) + Math.random() * 0.01; // random tie-break
    if (s < bestScore) { best = item; bestScore = s; }
  }
  return best;
}

/**
 * Draw a picture in one-pixel slices, each pushed sideways by bend(k), where k runs from 0 to 1
 * along it. `upright`: bend it along its height, not its width.
 */
function drawBent(ctx, img, x, y, upright, bend) {
  const { width: w, height: h } = img, n = upright ? h : w;
  for (let i = 0; i < n; i++) {
    const off = Math.round(bend(i / (n - 1)));
    if (upright) ctx.drawImage(img, 0, i, w, 1, x + off, y + i, w, 1);
    else ctx.drawImage(img, i, 0, 1, h, x + i, y + off, 1, h);
  }
}

// ----------------------------------------------------------------- hunters ----
/** The zombie shark, the bloodman, the giant snake or the alien saucer (`kind`: a key of HUNTERS). */
class Hunter {
  /** Moves tile to tile through the maze, downhill on a distance field. */
  constructor(tx, ty, zone, kind) {
    this.kind = kind;
    this.tx = tx;
    this.ty = ty;
    this.x = tileCentre(tx);
    this.y = tileCentre(ty);
    this.zone = zone;
    this.dir = null;
    this.timer = HUNTERS[kind].chase || HUNTER_CHASE;
    this.leaving = false;
    this.alpha = 0;
    this.facing = 'right';
    this.t = 0;
    this.trail = []; // where it has been lately: the snake's body follows this
  }

  get gone() { return this.leaving && this.alpha <= 0; }
  get dangerous() { return !this.leaving && this.alpha >= 1; }
  leave() { this.leaving = true; }

  update(level, player, field) {
    this.t++;
    if (this.leaving) this.alpha -= 1 / 50;
    else {
      this.alpha = Math.min(1, this.alpha + 1 / 30);
      if (--this.timer <= 0) this.leave();
    }
    const speed = HUNTERS[this.kind].speed * (this.leaving ? 1.2 : 1);
    this.trail.unshift({ x: this.x, y: this.y });
    if (this.trail.length > 70) this.trail.pop();
    const gx = tileCentre(this.tx), gy = tileCentre(this.ty);
    const dx = gx - this.x, dy = gy - this.y;
    if (Math.abs(dx) + Math.abs(dy) <= speed) {
      this.x = gx;
      this.y = gy;
      let options = DIRS.filter((d) => !level.blocksZombie(this.tx + d.x, this.ty + d.y, this.zone));
      if (!options.length) return;
      if (this.dir && options.length > 1) options = options.filter((d) => !(d.x === -this.dir.x && d.y === -this.dir.y));
      const at = (d) => field[(this.ty + d.y) * level.w + this.tx + d.x];
      let choice;
      if (this.leaving) choice = minBy(options, (d) => -at(d));
      else if (player.hidden) choice = options[Math.floor(Math.random() * options.length)];
      else choice = minBy(options, (d) => (at(d) < 0 ? 1e9 : at(d)));
      this.dir = choice;
      this.tx += choice.x;
      this.ty += choice.y;
    } else {
      this.x += Math.sign(dx) * Math.min(Math.abs(dx), speed);
      this.y += Math.sign(dy) * Math.min(Math.abs(dy), speed);
      this.facing = facingFor(dx, dy, this.facing);
    }
  }

  /** Places on it that hurt: the head, plus the front half of a snake's body. */
  get parts() {
    return this.kind === 'snake' ? [this, ...[12, 24, 36].map((i) => this.trail[i]).filter(Boolean)] : [this];
  }

  draw(ctx, camX, camY) {
    const sx = Math.round(this.x - camX), sy = Math.round(this.y - camY);
    const frames = Sprites.sheet.hunters[this.kind][this.facing], img = frames[0];
    const upright = this.facing === 'up' || this.facing === 'down';
    ctx.globalAlpha = Math.max(0, this.alpha);
    if (this.kind === 'snake') {
      // The body, tail first and thickening towards the head: a dark outline, then the skin.
      for (const outline of [true, false]) {
        for (let i = this.trail.length - 1; i >= 4; i -= 2) {
          const p = this.trail[i], r = Math.max(2, 5 - Math.floor(i / 18)) - (outline ? 0 : 1);
          // It slithers from side to side, across whichever way that bit is heading.
          const sway = Math.sin((this.t - i) / 5) * 1.5, across = p.x === this.trail[i - 1].x;
          const x = Math.round(p.x - camX + (across ? sway : 0)), y = Math.round(p.y - camY + (across ? 0 : sway));
          ctx.fillStyle = outline ? UI.black : Math.floor((this.t - i) / 6) % 2 ? '#6ab02c' : '#4a8420';
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
      ctx.drawImage(frames[this.t % 50 < 20 ? 0 : 1], sx - 8, sy - 5);
    } else if (this.kind === 'bloodman') {
      ctx.fillStyle = '#8a0e18'; // he leaves a trail of drips
      for (let i = 8; i < this.trail.length; i += 9) {
        const p = this.trail[i];
        ctx.fillRect(Math.round(p.x - camX) + ((i * 5) % 7) - 3, Math.round(p.y - camY) + 3 + (i % 3), i < 40 ? 2 : 1, 1);
      }
      ctx.drawImage(frames[walkFrame(this.t / 7)], sx - 8, sy - 11);
    } else if (this.kind === 'alien') {
      const hover = Math.round(Math.sin(this.t / 8) * 2);
      ctx.fillStyle = `rgba(122,255,200,${0.18 + 0.08 * Math.sin(this.t / 4)})`; // tractor beam
      for (let k = 0; k < 9; k++) ctx.fillRect(sx - 4 - (k >> 1), sy - 2 + k, 8 + (k >> 1) * 2, 1);
      // It banks into the way it's flying.
      const lean = this.facing === 'right' ? 1 : this.facing === 'left' ? -1 : 0;
      drawBent(ctx, img, sx - 12, sy - 13 + hover, false, (k) => lean * (k - 0.5) * 5);
    } else {
      // The shark swims: its tail sweeps while its head stays nearly still.
      const headLast = this.facing === 'right' || this.facing === 'down';
      const swim = (k) => { const back = headLast ? 1 - k : k; return Math.sin(this.t / 5 - back * 3) * back * 2.5; };
      drawBent(ctx, img, sx - img.width / 2, upright ? sy - img.height / 2 : sy - 9, upright, swim);
    }
    ctx.globalAlpha = 1;
  }
}

// --------------------------------------------- thrown ice, fire, stones, zaps ----
class Projectile {
  constructor(x, y, targetX, targetY, kind) {
    const a = Math.atan2(targetY - y, targetX - x);
    const spec = SHOTS[kind];
    this.x = x;
    this.y = y - 4;
    this.vx = Math.cos(a) * spec.speed;
    this.vy = Math.sin(a) * spec.speed;
    this.kind = kind;
    this.life = Math.ceil((spec.range + 2) * TILE / spec.speed);
    this.dead = false;
    this.t = 0;
  }

  update(level) {
    this.x += this.vx;
    this.y += this.vy;
    this.t++;
    if (--this.life <= 0 || level.isWallTile(toTile(this.x), toTile(this.y + 4))) this.dead = true;
  }

  /** Colours for the little burst when it hits something. */
  get debris() {
    return { ice: ['#e8f8ff', '#9ad8f8'], zap: ['#f0ff40', UI.white], fireball: ['#ffd040', '#ff6a20'], stone: ['#b0b8bc', '#6a7478'], rubble: ['#b0a8c0', '#5a5468'] }[this.kind];
  }

  draw(ctx, camX, camY) {
    const sx = Math.round(this.x - camX), sy = Math.round(this.y - camY);
    const back = (n) => [sx - Math.round(this.vx * n), sy - Math.round(this.vy * n)];
    if (this.kind === 'ice') {
      ctx.fillStyle = '#5a9ac0';
      ctx.fillRect(...back(2), 2, 2);
      ctx.fillStyle = '#e8f8ff';
      ctx.fillRect(sx - 1, sy - 2, 2, 4);
      ctx.fillRect(sx - 2, sy - 1, 4, 2);
    } else if (this.kind === 'fireball') {
      ctx.fillStyle = '#c03010'; // flickering trail
      ctx.fillRect(...back(3), 2, 2);
      ctx.fillStyle = '#ff6a20';
      ctx.fillRect(...back(1.5), 3, 3);
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
      ctx.fillStyle = this.t % 4 < 2 ? '#ffd040' : '#fff0a0';
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
    } else if (this.kind === 'stone' || this.kind === 'rubble') {
      ctx.fillStyle = '#4a5458';
      ctx.fillRect(sx - 2, sy - 1, 4, 3);
      ctx.fillRect(sx - 1, sy - 2, 2, 4);
      ctx.fillStyle = '#c8d0d4';
      ctx.fillRect(sx - 1, sy - 1, 2, 1);
      ctx.fillStyle = this.kind === 'stone' ? 'rgba(255,255,255,0.6)' : 'rgba(255,90,200,0.6)'; // wind, or a neon glint
      ctx.fillRect(...back(3), 2, 1);
    } else {
      // A crackling bolt: a jagged line back along its path, with a white-hot head.
      ctx.fillStyle = '#f0ff40';
      let [px, py] = [sx, sy];
      for (let i = 1; i <= 3; i++) {
        const [bx, by] = back(i * 1.2);
        const jx = bx + Math.round((Math.random() - 0.5) * 4), jy = by + Math.round((Math.random() - 0.5) * 4);
        ctx.fillRect(Math.min(px, jx), Math.min(py, jy), Math.abs(jx - px) + 1, Math.abs(jy - py) + 1);
        [px, py] = [jx, jy];
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 1, sy - 1, 3, 3);
    }
  }
}

// ----------------------------------------------------------------- effects ----
class Effects {
  constructor() {
    this.particles = [];
    this.floaters = [];
  }

  burst(x, y, colors, count = 12, speed = 1.6) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6,
        life: 30 + Math.floor(Math.random() * 20),
        color: colors[i % colors.length],
      });
    }
  }

  text(x, y, str, color) {
    this.floaters.push({ x, y, str, color, life: 70 });
  }

  update() {
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.vx *= 0.97;
      p.life--;
    }
    for (const f of this.floaters) {
      f.y -= 0.35;
      f.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  draw(ctx, camX, camY) {
    for (const p of this.particles) {
      ctx.fillStyle = p.color;
      const s = p.life > 20 ? 2 : 1;
      ctx.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), s, s);
    }
    for (const f of this.floaters) {
      if (f.life < 15 && f.life % 2) continue;
      PixelFont.draw(ctx, f.str, f.x - camX, f.y - camY, { color: f.color, align: 'center', outline: UI.black });
    }
  }
}
