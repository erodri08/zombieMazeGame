'use strict';
// Environmental hazards. Each one sits on a tile, warns you first, and then
// "lands": update() returns true on that frame and the play scene checks
// hits(player) to see if you were caught.
//
//    FallingRock  a growing shadow, then a rock (themed; on fire in the volcano, a block in the
//                 castle, blown off course on the wind level)
//    Quicksand    the sand darkens and swirls, then swallows (dark mud in the jungle)
//    BlackHole    the same in space: a hole opens in the floor
//    Strike       sparks gather, then lightning hits and lights the area
//    Fire         flares up and burns for a few seconds; touching it hurts
//    Asteroid     different: it sweeps right across the view

class Hazard {
  constructor(tx, ty, theme) {
    this.tx = tx;
    this.ty = ty;
    this.x = tileCentre(tx);
    this.y = tileCentre(ty);
    this.theme = theme;
    this.t = 0;
  }
  get landed() { return this.t >= this.warn; }
  get done() { return this.t >= this.warn + this.linger; }
  /** Light given off, as a radius in tiles (0 = none). */
  get light() { return 0; }
  update() { this.t++; return this.t === this.warn; }
  hits(p) { return Math.hypot(this.x - p.x, this.y - p.y) < 11; }

  /** Blinking "!" above the target while it's about to land. */
  drawWarning(ctx, sx, sy, progress) {
    if (progress > 0.35 && (this.t >> 2) % 2 === 0) {
      ctx.fillStyle = UI.red;
      ctx.fillRect(sx - 1, sy - 9, 2, 4);
      ctx.fillRect(sx - 1, sy - 4, 2, 1);
    }
  }
}

class FallingRock extends Hazard {
  /** `to`: the tile {tx, ty} it really lands on, if the wind blows it off course. */
  constructor(tx, ty, theme, to = null) {
    super(tx, ty, theme);
    this.warn = 75;
    this.linger = 60;
    this.blown = to && { x: this.x, y: this.y, dx: tileCentre(to.tx) - this.x, dy: tileCentre(to.ty) - this.y, sway: Math.random() * 6 };
  }

  /** In the wind, the shadow wavers and only settles just before the rock lands. */
  update() {
    const lands = super.update(), b = this.blown;
    if (b && !this.landed) {
      const p = this.t / this.warn, slide = Math.max(0, Math.min(1, (p - 0.45) / 0.35)), waver = 6 * (1 - slide);
      this.x = b.x + b.dx * slide + Math.sin(this.t / 5 + b.sway) * waver;
      this.y = b.y + b.dy * slide + Math.cos(this.t / 7 + b.sway) * waver;
    }
    return lands;
  }

  draw(ctx, camX, camY) {
    const sx = Math.round(this.x - camX), sy = Math.round(this.y - camY);
    const img = Sprites.sheet.rocks[this.theme];
    const burning = THEMES[this.theme].burning;
    if (!this.landed) {
      const p = this.t / this.warn;
      const w = Math.round(4 + 10 * p); // warning shadow grows as it falls
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(sx - (w >> 1), sy + 1, w, 3);
      ctx.fillRect(sx - (w >> 1) + 2, sy, Math.max(1, w - 4), 5);
      this.drawWarning(ctx, sx, sy, p);
      const drop = Math.round((1 - p) * (1 - p) * 150);
      if (burning) ctx.drawImage(Sprites.sheet.fire[(this.t >> 2) % 2], sx - 8, sy - 20 - drop);
      ctx.drawImage(img, sx - 8, sy - 10 - drop);
    } else {
      const left = this.warn + this.linger - this.t;
      ctx.globalAlpha = Math.min(1, left / 20);
      if (burning && left > 20) ctx.drawImage(Sprites.sheet.fire[(this.t >> 3) % 2], sx - 8, sy - 16);
      ctx.drawImage(img, sx - 8, sy - 10);
      ctx.globalAlpha = 1;
    }
  }
}

class Quicksand extends Hazard {
  constructor(tx, ty, theme) {
    super(tx, ty, theme);
    this.warn = 110;
    this.linger = 50;
  }

  draw(ctx, camX, camY) {
    const sx = Math.round(this.x - camX), sy = Math.round(this.y - camY);
    const p = Math.min(1, this.t / this.warn);
    const fade = this.landed ? 1 - (this.t - this.warn) / this.linger : 1;
    const r = Math.round(3 + 4 * p);
    ctx.globalAlpha = (0.35 + 0.55 * p) * fade;
    const [dark, swirl, glug] = THEMES[this.theme].quicksand;
    ctx.fillStyle = dark;
    ctx.fillRect(sx - r, sy - r + 2, r * 2, r * 2 - 4);
    ctx.fillRect(sx - r + 2, sy - r, r * 2 - 4, r * 2);
    // Sand swirling towards the middle.
    ctx.fillStyle = swirl;
    for (let i = 0; i < 3; i++) {
      const a = this.t / 10 + (i * Math.PI * 2) / 3;
      const d = r - 1 - ((this.t / 3 + i * 2) % Math.max(1, r - 1));
      ctx.fillRect(sx + Math.round(Math.cos(a) * d), sy + Math.round(Math.sin(a) * d), 1, 1);
    }
    if (this.landed && this.t - this.warn < 20) { // glug
      ctx.fillStyle = glug;
      ctx.fillRect(sx - 3, sy - 2 - ((this.t >> 2) % 3), 2, 2);
      ctx.fillRect(sx + 2, sy - 1 - ((this.t >> 1) % 3), 1, 1);
    }
    ctx.globalAlpha = 1;
    if (!this.landed) this.drawWarning(ctx, sx, sy, p);
  }
}

class Strike extends Hazard {
  constructor(tx, ty, theme) {
    super(tx, ty, theme);
    this.warn = 70;
    this.linger = 50;
  }

  hits(p) { return Math.hypot(this.x - p.x, this.y - p.y) < 13; }
  get light() { return this.landed ? 4.5 * Math.max(0, 1 - (this.t - this.warn) / 40) : 0; }

  draw(ctx, camX, camY) {
    const sx = Math.round(this.x - camX), sy = Math.round(this.y - camY);
    if (!this.landed) {
      const p = this.t / this.warn;
      ctx.fillStyle = UI.electric; // sparks gathering
      const r = 12 * (1 - p) + 2;
      for (let i = 0; i < 5; i++) {
        const a = Math.random() * Math.PI * 2;
        ctx.fillRect(sx + Math.round(Math.cos(a) * r), sy + Math.round(Math.sin(a) * r * 0.6), 1, 1);
      }
      this.drawWarning(ctx, sx, sy, p);
      return;
    }
    const since = this.t - this.warn;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; // scorch mark
    ctx.fillRect(sx - 5, sy - 2, 10, 5);
    if (since < 14) { // the bolt itself, from off the top of the screen
      ctx.fillStyle = since % 4 < 2 ? '#ffffff' : UI.electric;
      let x = sx;
      for (let y = sy; y > HUD_H - 4; y -= 6) {
        const nx = x + Math.round((Math.random() - 0.5) * 8);
        ctx.fillRect(Math.min(x, nx), y - 6, Math.abs(nx - x) + 2, 7);
        x = nx;
      }
    }
  }
}

class Fire extends Hazard {
  constructor(tx, ty, theme) {
    super(tx, ty, theme);
    this.warn = 60;
    this.linger = FIRE_FRAMES + 30;
  }

  get burning() { return this.t >= this.warn && this.t < this.warn + FIRE_FRAMES; }
  hits(p) { return this.burning && Math.abs(this.x - p.x) < 10 && Math.abs(this.y - p.y) < 10; }
  get light() {
    if (this.t < this.warn) return 1.5 * (this.t / this.warn);
    if (!this.burning) return 0;
    return 2.6 + (Math.random() < 0.1 ? -0.4 : 0);
  }

  draw(ctx, camX, camY) {
    const sx = Math.round(this.x - camX), sy = Math.round(this.y - camY);
    const img = Sprites.sheet.fire[(this.t >> 3) % 2];
    if (this.t < this.warn) { // smoke and a small flame growing
      const p = this.t / this.warn;
      ctx.fillStyle = '#5a5050';
      ctx.fillRect(sx - 2 + ((this.t >> 3) % 3), sy - 8 - ((this.t >> 1) % 8), 2, 2);
      const s = Math.round(6 + 10 * p);
      ctx.drawImage(img, sx - s / 2, sy + 6 - s, s, s);
      return;
    }
    ctx.globalAlpha = this.burning ? 1 : Math.max(0, 1 - (this.t - this.warn - FIRE_FRAMES) / 30);
    ctx.drawImage(img, sx - 8, sy - 12);
    ctx.globalAlpha = 1;
  }
}

class BlackHole extends Quicksand {
  draw(ctx, camX, camY) {
    const sx = Math.round(this.x - camX), sy = Math.round(this.y - camY);
    const p = Math.min(1, this.t / this.warn);
    const fade = this.landed ? 1 - (this.t - this.warn) / this.linger : 1;
    const r = 2 + 6 * p * (this.landed ? fade : 1);
    ctx.globalAlpha = (0.4 + 0.6 * p) * fade;
    // Glowing rings of light spiralling into a black middle.
    for (let i = 0; i < 26; i++) {
      const a = this.t / 7 + i * 0.75, d = r + 3 - ((this.t / 5 + i) % 4);
      ctx.fillStyle = ['#ff8a4a', '#ffd8a0', '#c77dff'][i % 3];
      ctx.fillRect(sx + Math.round(Math.cos(a) * d), sy + Math.round(Math.sin(a) * d * 0.8), 1, 1);
    }
    ctx.fillStyle = '#000000';
    const q = Math.round(r);
    ctx.fillRect(sx - q + 1, sy - q + 2, q * 2 - 2, q * 2 - 4);
    ctx.fillRect(sx - q + 2, sy - q + 1, q * 2 - 4, q * 2 - 2);
    ctx.globalAlpha = 1;
    if (!this.landed) this.drawWarning(ctx, sx, sy, p);
  }
}

/**
 * Sweeps across the whole view in a straight line, over the walls, from the
 * top, bottom or either side. A blinking "!" at the edge shows where from.
 */
class Asteroid {
  /** (cx, cy): world pixels at the middle of the view; lined up roughly with `p`, or anywhere at all in a `shower`. */
  constructor(cx, cy, p, theme, shower) {
    this.shower = shower;
    const side = Math.floor(Math.random() * 4);
    const w = VIEW_W / 2 + 16, h = (VIEW_H - HUD_H) / 2 + 16;
    const r = Math.random() - 0.5;
    const lane = (at, mid, half) => { // always in view
      const reach = half - 24;
      return shower ? mid + r * 2 * reach : Math.max(mid - reach, Math.min(mid + reach, at + r * 160));
    };
    const speed = ASTEROID_SPEED * (shower ? 0.75 + Math.random() * 0.5 : 1);
    this.x = [lane(p.x, cx, w), cx + w, lane(p.x, cx, w), cx - w][side];
    this.y = [cy - h, lane(p.y, cy, h), cy + h, lane(p.y, cy, h)][side];
    this.vx = [0, -1, 0, 1][side] * speed;
    this.vy = [1, 0, -1, 0][side] * speed;
    this.theme = theme;
    this.t = 0;
    this.life = ASTEROID_WARN + Math.ceil((VIEW_W + 160) / speed);
    this.done = false;
  }

  update() {
    this.t++;
    if (this.t > ASTEROID_WARN) { this.x += this.vx; this.y += this.vy; }
    if (this.t >= this.life) this.done = true;
  }
  hits(p) { return this.t > ASTEROID_WARN && Math.hypot(this.x - p.x, this.y - p.y) < 11; }

  /** Drawn on top of the darkness, so you can see it coming. */
  draw(ctx, camX, camY) {
    const sx = Math.round(this.x - camX), sy = Math.round(this.y - camY);
    if (this.t <= ASTEROID_WARN) {
      if ((this.t >> 2) % 2) return;
      const ex = Math.max(8, Math.min(VIEW_W - 8, sx)), ey = Math.max(HUD_H + 4, Math.min(VIEW_H - 12, sy));
      PixelFont.draw(ctx, '!', ex, ey, { color: UI.red, align: 'center', scale: 2, outline: UI.black });
      return;
    }
    for (let i = 1; i <= 5; i++) { // a dusty tail
      ctx.fillStyle = i < 3 ? '#ffb070' : '#6a5a8a';
      ctx.fillRect(sx - Math.round(this.vx * i * 4) + (i * 5 + this.t) % 5 - 2, sy - Math.round(this.vy * i * 4) + (i * 3 + this.t) % 5 - 2, 2, 2);
    }
    const spin = (this.t >> 3) % 4;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(spin % 3 ? -1 : 1, spin > 1 ? -1 : 1);
    ctx.drawImage(Sprites.sheet.rocks[this.theme], -7, -8);
    ctx.restore();
  }
}

const HAZARD_TYPES = { rock: FallingRock, quicksand: Quicksand, strike: Strike, blackhole: BlackHole };
/** What can appear near the player in a theme, as a list. */
const fallKinds = (theme) => [].concat(THEMES[theme].fall || []);
