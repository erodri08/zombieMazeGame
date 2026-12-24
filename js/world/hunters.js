'use strict';
// The shark, bloodman, snake and alien saucer that chase you now and then.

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
