'use strict';
// =============================================================================
//  Environmental hazards. Each one sits on a tile, warns you first, and then
//  "lands": update() returns true on that frame and the play scene checks
//  hits(player) to see if you were caught.
//
//    FallingRock  a growing shadow, then a rock (themed; on fire in Volcanic)
//    Quicksand    the sand darkens and swirls, then swallows
//    Strike       sparks gather, then lightning hits and lights the area
//    Fire         flares up and burns for 15 seconds; touching it hurts
// =============================================================================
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
  constructor(tx, ty, theme) {
    super(tx, ty, theme);
    this.warn = 75;
    this.linger = 60;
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
    ctx.fillStyle = '#2e220e';
    ctx.fillRect(sx - r, sy - r + 2, r * 2, r * 2 - 4);
    ctx.fillRect(sx - r + 2, sy - r, r * 2 - 4, r * 2);
    // Sand swirling towards the middle.
    ctx.fillStyle = '#8a7040';
    for (let i = 0; i < 3; i++) {
      const a = this.t / 10 + (i * Math.PI * 2) / 3;
      const d = r - 1 - ((this.t / 3 + i * 2) % Math.max(1, r - 1));
      ctx.fillRect(sx + Math.round(Math.cos(a) * d), sy + Math.round(Math.sin(a) * d), 1, 1);
    }
    if (this.landed && this.t - this.warn < 20) { // glug
      ctx.fillStyle = '#c8b080';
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
      ctx.fillStyle = '#f0ff40'; // sparks gathering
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
      ctx.fillStyle = since % 4 < 2 ? '#ffffff' : '#f0ff40';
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
  static IGNITE = 60;

  constructor(tx, ty, theme) {
    super(tx, ty, theme);
    this.warn = Fire.IGNITE;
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

const HAZARD_TYPES = { rock: FallingRock, quicksand: Quicksand, strike: Strike };

// =============================================================================
//  Ambience: drifting screen-space particles that set each theme's mood
//  (petals, dust, bubbles and fish, snow, embers, gusts, sparks). Mud bubbles
//  are the exception: they pop on the ground, so they live in the world and
//  scroll with it, and only on lit mud floor.
// =============================================================================
class Ambience {
  constructor() {
    this.parts = [];
  }

  /** `floorSpot()`: a random world point on lit floor near the player, or null. */
  update(theme, floorSpot) {
    const r = Math.random;
    const add = (p) => this.parts.push(Object.assign({ life: 400, w: 1, h: 1 }, p));
    const top = HUD_H, bottom = VIEW_H;
    switch (theme) {
      case 'grass':
        if (r() < 0.05) add({ x: r() * VIEW_W, y: top, vx: 0.2 + r() * 0.2, vy: 0.25, color: r() < 0.5 ? '#ffb0c8' : '#ffe080', sway: true });
        break;
      case 'sand':
        if (r() < 0.3) add({ x: -2, y: top + r() * (bottom - top), vx: 1 + r(), vy: (r() - 0.5) * 0.2, color: '#d8c090' });
        break;
      case 'mud':
        if (r() < 0.05) {
          let at = null;
          for (let tries = 0; tries < 8 && !at; tries++) at = floorSpot(); // most nearby spots are walls
          if (at) add({ x: at.x, y: at.y, vx: 0, vy: 0, color: '#8e6640', life: 24, w: 2, h: 2, pop: true });
        }
        break;
      case 'stone':
        if (r() < 0.08) add({ x: r() * VIEW_W, y: top, vx: 0, vy: 0.4 + r() * 0.3, color: '#a0a0a8' });
        break;
      case 'water':
        if (r() < 0.15) add({ x: r() * VIEW_W, y: bottom, vx: 0, vy: -0.4 - r() * 0.4, color: '#a8d8ff', w: r() < 0.3 ? 2 : 1, h: r() < 0.3 ? 2 : 1, sway: true });
        if (r() < 0.006) {
          const left = r() < 0.5;
          add({ x: left ? -8 : VIEW_W + 8, y: top + 10 + r() * (bottom - top - 20), vx: left ? 0.6 : -0.6, vy: 0, color: r() < 0.5 ? '#ffb040' : '#f06a8a', fish: true, life: 900 });
        }
        break;
      case 'ice':
        if (r() < 0.25) add({ x: r() * VIEW_W, y: top, vx: -0.1, vy: 0.35 + r() * 0.3, color: '#ffffff', sway: true });
        break;
      case 'fire':
        if (r() < 0.25) add({ x: r() * VIEW_W, y: bottom, vx: (r() - 0.5) * 0.3, vy: -0.5 - r() * 0.5, color: r() < 0.5 ? '#ff8a30' : '#ffd040', life: 200 });
        break;
      case 'wind':
        if (r() < 0.3) add({ x: -10, y: top + r() * (bottom - top), vx: 3 + r() * 2, vy: 0, color: '#ffffff', w: 4 + Math.floor(r() * 6) });
        if (r() < 0.03) add({ x: -4, y: top + r() * (bottom - top), vx: 1.6, vy: 0.2, color: '#d8b050', w: 2, h: 2, sway: true });
        break;
      case 'electric':
        if (r() < 0.2) add({ x: r() * VIEW_W, y: top + r() * (bottom - top), vx: 0, vy: 0, color: '#f0ff40', life: 5, spark: true });
        break;
    }
    for (const p of this.parts) {
      p.x += p.vx + (p.sway ? Math.sin(p.life / 12) * 0.3 : 0);
      p.y += p.vy;
      p.life--;
    }
    this.parts = this.parts.filter((p) => p.life > 0 && (p.pop || (p.x > -20 && p.x < VIEW_W + 20 && p.y >= HUD_H - 2 && p.y <= VIEW_H + 2)));
    if (this.parts.length > 160) this.parts.splice(0, this.parts.length - 160);
  }

  /** The camera offset (screen = world - offset), for the mud bubbles. */
  draw(ctx, ox, oy) {
    ctx.globalAlpha = 0.55;
    for (const p of this.parts) {
      const x = Math.round(p.pop ? p.x - ox : p.x), y = Math.round(p.pop ? p.y - oy : p.y);
      ctx.fillStyle = p.color;
      if (p.fish) {
        const d = p.vx > 0 ? 1 : -1;
        ctx.fillRect(x - 3, y - 1, 6, 3);
        ctx.fillRect(x - 4 * d - (d > 0 ? 1 : 0), y - 2, 1, 5); // tail
        ctx.fillStyle = UI.black;
        ctx.fillRect(x + 2 * d, y - 1, 1, 1);
      } else if (p.spark) {
        ctx.fillRect(x, y, 1, 1);
        ctx.fillRect(x + 1, y - 1, 1, 1);
        ctx.fillRect(x - 1, y + 1, 1, 1);
      } else if (p.pop) {
        ctx.fillRect(x, y, p.w, 1);
        ctx.fillRect(x, y + 2, p.w, 1);
      } else {
        ctx.fillRect(x, y, p.w, p.h);
      }
    }
    ctx.globalAlpha = 1;
  }
}
