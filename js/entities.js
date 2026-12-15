'use strict';
// =============================================================================
//  Things that move: the player, zombies, falling rocks and visual effects.
//  All positions are in world pixels and refer to the centre of the entity.
// =============================================================================

const tileCentre = (t) => t * TILE + TILE / 2;
const toTile = (px) => Math.floor(px / TILE);

// ------------------------------------------------------------------ player ----
class Player {
  constructor(x, y, facing) {
    this.x = x;
    this.y = y;
    this.facing = facing;
    this.moving = false;
    this.walkTime = 0;
    this.invuln = 0;
    this.invis = 0;          // frames of invisibility left
    this.invisCooldown = 0;  // frames until invisibility can be used again
  }

  get tx() { return toTile(this.x); }
  get ty() { return toTile(this.y); }

  update(level) {
    const ix = (Input.held('right') ? 1 : 0) - (Input.held('left') ? 1 : 0);
    const iy = (Input.held('down') ? 1 : 0) - (Input.held('up') ? 1 : 0);
    this.moving = ix !== 0 || iy !== 0;

    if (ix) this.facing = ix > 0 ? 'right' : 'left';
    else if (iy) this.facing = iy > 0 ? 'down' : 'up';

    const speed = PLAYER_SPEED * (ix && iy ? Math.SQRT1_2 : 1);
    // Corner assist only kicks in for single-direction input, so diagonal
    // input still slides along walls the way you'd expect.
    if (ix) this.moveAxis(level, ix * speed, 0, iy === 0);
    if (iy) this.moveAxis(level, 0, iy * speed, ix === 0);

    if (this.moving) this.walkTime++;
    if (this.invuln > 0) this.invuln--;
    if (this.invis > 0) this.invis--;
    else if (this.invisCooldown > 0) this.invisCooldown--;
  }

  get hidden() { return this.invis > 0; }
  get canHide() { return this.invis === 0 && this.invisCooldown === 0; }

  /** Turn invisible. Returns false if it's still recharging. */
  hide() {
    if (!this.canHide) return false;
    this.invis = INVIS_FRAMES;
    this.invisCooldown = INVIS_COOLDOWN;
    return true;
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

  hurt() {
    this.invuln = INVULN_FRAMES;
  }

  draw(ctx, camX, camY) {
    if (this.invuln > 0 && (this.invuln >> 2) % 2 === 0) return; // blink
    const cycle = [0, 1, 0, 2];
    const frame = this.moving ? cycle[(this.walkTime >> 3) % 4] : 0;
    const img = Sprites.sheet.player[this.facing][frame];
    if (this.hidden) {
      // Ghostly shimmer; flickers faster in the last second as a warning.
      const rate = this.invis < 60 ? 2 : 4;
      ctx.globalAlpha = (this.invis >> rate) % 2 ? 0.25 : 0.4;
    }
    ctx.drawImage(img, Math.round(this.x - camX) - 8, Math.round(this.y - camY) - 11);
    ctx.globalAlpha = 1;
  }
}

// ------------------------------------------------------------------ zombie ----
class Zombie {
  /**
   * Zombies move tile-to-tile like arcade ghosts: walk to the centre of the
   * next tile, then pick a new direction (never reversing unless stuck).
   */
  constructor(spawn, index, level, run) {
    this.x = tileCentre(spawn.x);
    this.y = tileCentre(spawn.y);
    this.tx = spawn.x;
    this.ty = spawn.y;
    this.index = index;
    this.chaser = spawn.chaser && !run.returning;
    this.speed = this.chaser ? level.cfg.chaserSpeed : level.cfg.zombieSpeed;
    this.aggroRange = level.cfg.aggro;
    this.dir = null;
    this.alerted = false;
    this.faceLeft = Math.random() < 0.5;
    this.walkTime = Math.floor(Math.random() * 32);
    this.state = 'zombie'; // 'zombie' -> 'human' -> 'gone'
    this.timer = 0;
    this.shirt = index % Sprites.sheet.humans.length;
  }

  get isZombie() { return this.state === 'zombie'; }

  /** Spooked by the player vanishing: if walking towards them, turn round. */
  scare(player) {
    if (!this.isZombie || !this.dir) return;
    const dist = Math.abs(player.tx - this.tx) + Math.abs(player.ty - this.ty);
    if (dist > INVIS_SCARE_TILES) return;
    const towards = this.dir.x * (player.x - this.x) + this.dir.y * (player.y - this.y) > 0;
    if (!towards) return;
    // We're between two tile centres, so heading back to the last one is always open.
    this.tx -= this.dir.x;
    this.ty -= this.dir.y;
    this.dir = { x: -this.dir.x, y: -this.dir.y };
  }

  heal() {
    this.state = 'human';
    this.timer = 90;
  }

  update(level, player, world) {
    if (this.state === 'human') {
      if (--this.timer <= 0) this.state = 'gone';
      return;
    }
    const speed = this.speed * (this.alerted ? 1.3 : 1);
    const goalX = tileCentre(this.tx), goalY = tileCentre(this.ty);
    const dx = goalX - this.x, dy = goalY - this.y;
    if (Math.abs(dx) + Math.abs(dy) <= speed) {
      this.x = goalX;
      this.y = goalY;
      this.chooseNext(level, player, world);
    } else {
      this.x += Math.sign(dx) * Math.min(Math.abs(dx), speed);
      this.y += Math.sign(dy) * Math.min(Math.abs(dy), speed);
      if (dx !== 0) this.faceLeft = dx < 0;
    }
    this.walkTime++;
  }

  chooseNext(level, player, world) {
    let options = DIRS.filter((d) => !level.blocksZombie(this.tx + d.x, this.ty + d.y));
    if (options.length === 0) return;
    const ptx = player.tx, pty = player.ty;
    const dist = Math.abs(ptx - this.tx) + Math.abs(pty - this.ty);
    const fleeing = player.hidden && dist <= INVIS_SCARE_TILES;
    // Normally zombies never turn back; a frightened one may.
    if (this.dir && options.length > 1 && !fleeing) {
      options = options.filter((d) => !(d.x === -this.dir.x && d.y === -this.dir.y));
    }

    const near = dist <= this.aggroRange;
    this.alerted = !world.hasCure && !player.hidden && this.aggroRange > 0 && near &&
      level.lineOfSight(this.tx, this.ty, ptx, pty);

    let choice;
    if (fleeing) {
      choice = minBy(options, (d) => -Math.hypot(this.tx + d.x - ptx, this.ty + d.y - pty));
    } else if (this.chaser && world.chaseField && !player.hidden) {
      // Follow the walking-distance field downhill towards the player.
      choice = minBy(options, (d) => {
        const v = world.chaseField[(this.ty + d.y) * level.w + this.tx + d.x];
        return v < 0 ? 1e9 : v;
      });
    } else if (this.alerted) {
      choice = minBy(options, (d) => Math.hypot(this.tx + d.x - ptx, this.ty + d.y - pty));
    } else {
      choice = options[Math.floor(Math.random() * options.length)];
    }
    this.dir = choice;
    this.tx += choice.x;
    this.ty += choice.y;
  }

  draw(ctx, camX, camY, tileset) {
    const frame = (this.walkTime >> 4) % 2;
    const side = this.faceLeft ? 'left' : 'right';
    let img;
    let hop = 0;
    if (this.state === 'human') {
      img = Sprites.sheet.humans[this.shirt][side][0];
      hop = Math.abs(Math.sin(this.timer * 0.25)) * 4;
      ctx.globalAlpha = Math.min(1, this.timer / 30);
    } else {
      img = Sprites.sheet.zombies[tileset][side][frame];
    }
    ctx.drawImage(img, Math.round(this.x - camX) - 8, Math.round(this.y - camY - hop) - 11);
    ctx.globalAlpha = 1;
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

// ------------------------------------------------------------ falling rock ----
class FallingRock {
  static FALL = 75;      // frames from warning shadow to impact
  static LINGER = 60;    // frames the rubble stays after landing

  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.t = 0;
  }

  get landed() { return this.t >= FallingRock.FALL; }
  get done() { return this.t >= FallingRock.FALL + FallingRock.LINGER; }

  /** Returns true on the exact frame the rock hits the ground. */
  update() {
    this.t++;
    return this.t === FallingRock.FALL;
  }

  draw(ctx, camX, camY) {
    const sx = Math.round(this.x - camX), sy = Math.round(this.y - camY);
    if (!this.landed) {
      const p = this.t / FallingRock.FALL;
      // Warning shadow grows as the rock gets closer.
      const w = Math.round(4 + 10 * p);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(sx - (w >> 1), sy + 1, w, 3);
      ctx.fillRect(sx - (w >> 1) + 2, sy, Math.max(1, w - 4), 5);
      if (p > 0.35 && (this.t >> 2) % 2 === 0) {
        ctx.fillStyle = UI.red;
        ctx.fillRect(sx - 1, sy - 8, 2, 4);
        ctx.fillRect(sx - 1, sy - 3, 2, 1);
      }
      const drop = Math.round((1 - p) * (1 - p) * 150);
      ctx.drawImage(Sprites.sheet.rock, sx - 8, sy - 10 - drop);
    } else {
      const left = FallingRock.FALL + FallingRock.LINGER - this.t;
      ctx.globalAlpha = Math.min(1, left / 20);
      ctx.drawImage(Sprites.sheet.rock, sx - 8, sy - 10);
      ctx.globalAlpha = 1;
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
