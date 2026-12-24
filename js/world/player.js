'use strict';
// The player: walking, invisibility, and flying on a wind jet. (x, y) is the centre, in world pixels.

/** Which way you're pressing: ix and iy are -1, 0 or 1. */
const heldDirection = () => ({ ix: Input.held('right') - Input.held('left'), iy: Input.held('down') - Input.held('up') });

class Player {
  /** `costume`: which outfit to draw (see costumes.js). `recharge`: frames before you can hide again. */
  constructor(x, y, costume, recharge) {
    this.x = x;
    this.y = y;
    this.costume = costume;
    this.facing = 'right';
    this.moving = false;
    this.walkTime = 0;
    this.invuln = 60;        // frames left when nothing can hurt you
    this.grazed = 0;         // frames left when small hits (thrown things) can't
    this.invis = 0;          // frames of invisibility left
    this.invisCooldown = 0;  // frames until invisibility can be used again
    this.invisRecharge = recharge;
    this.flight = null;      // set while a wind jet carries you over a hedge
    this.jetCooldown = 0;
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

    const { ix, iy } = heldDirection();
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
