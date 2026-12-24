'use strict';
// =============================================================================
//  Environmental hazards. Each one sits on a tile, warns you first, and then
//  "lands": update() returns true on that frame and the play scene checks
//  hits(player) to see if you were caught.
//
//    FallingRock  a growing shadow, then a rock (themed; on fire in Volcanic, a block in the castle)
//    Quicksand    the sand darkens and swirls, then swallows (dark mud in the jungle)
//    BlackHole    the same in space: a hole opens in the floor
//    Strike       sparks gather, then lightning hits and lights the area
//    Fire         flares up and burns for a few seconds; touching it hurts
//
//  Others work differently: an Asteroid sweeps right across the view, Rain
//  slows you down, and in the castle a Haunting puts out your flashlight.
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
    const [dark, swirl, glug] = THEMES[this.theme].quicksand || ['#2e220e', '#8a7040', '#c8b080'];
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
  /** (cx, cy): world pixels at the middle of the view; aimed at `p`, give or take `spread` px in all. */
  constructor(cx, cy, p, theme, spread = 160) {
    const side = Math.floor(Math.random() * 4);
    const w = VIEW_W / 2 + 16, h = (VIEW_H - HUD_H) / 2 + 16;
    const along = Math.random() * 1.6 - 0.8;
    this.x = cx + [along * w, w, along * w, -w][side];
    this.y = cy + [-h, along * h, h, along * h][side];
    const a = Math.atan2(p.y - this.y + (Math.random() - 0.5) * spread, p.x - this.x + (Math.random() - 0.5) * spread);
    this.vx = Math.cos(a) * ASTEROID_SPEED;
    this.vy = Math.sin(a) * ASTEROID_SPEED;
    this.theme = theme;
    this.t = 0;
    this.life = ASTEROID_WARN + Math.ceil((VIEW_W + 160) / ASTEROID_SPEED);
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

/** Weather that comes round every `every` frames and lasts `frames`. Update it only while you're in its section. */
class Spell {
  constructor(every, frames) {
    this.every = every;
    this.frames = frames;
    this.t = 0;
  }
  get on() { return this.t % this.every >= this.every - this.frames; }

  /** Returns 'start' or 'stop' when it changes. */
  update() {
    const was = this.on;
    this.t++;
    return this.on === was ? null : was ? 'stop' : 'start';
  }
}

/** Jungle rainstorms. */
class Rain extends Spell {
  constructor() { super(RAIN_EVERY, RAIN_FRAMES); }

  draw(ctx, camX, camY) {
    ctx.fillStyle = 'rgba(20,50,90,0.25)';
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    const h = VIEW_H - HUD_H;
    for (let i = 0; i < 110; i++) {
      const speed = 5 + (i % 4);
      const y = HUD_H + ((((i * 71 + this.t * speed - camY) % h) + h) % h);
      const x = (((i * 97 - this.t * 1.5 - camX) % VIEW_W) + VIEW_W) % VIEW_W;
      ctx.fillStyle = i % 3 ? 'rgba(150,200,240,0.45)' : 'rgba(210,235,255,0.7)';
      ctx.fillRect(Math.round(x), Math.round(y), 1, 4 + (i % 3));
    }
  }
}

/**
 * The castle's hauntings: your flashlight goes out for HAUNT_FRAMES. One never
 * overlaps the bloodman: it waits until he's gone, and only starts if there's
 * time for it to finish before he's next due.
 */
class Haunting {
  constructor(first) {
    this.wait = first;
    this.left = 0; // frames until the light comes back
  }
  get on() { return this.left > 0; }

  /** `hunterDue`: frames until the bloodman comes, or 0 while he's here. Returns 'start', 'stop' or null. */
  update(hunterDue) {
    if (this.on) return --this.left > 0 ? null : this.stop();
    if (this.wait > 0) this.wait--;
    if (this.wait > 0 || hunterDue < HAUNT_FRAMES + 60) return null;
    this.left = HAUNT_FRAMES;
    return 'start';
  }

  stop() {
    this.left = 0;
    this.wait = HAUNT_EVERY;
    return 'stop';
  }

  /** A blood-red gloom with pale faces drifting through it, drawn over everything but the HUD. */
  draw(ctx) {
    const t = HAUNT_FRAMES - this.left;
    ctx.fillStyle = `rgba(90,0,10,${0.16 + 0.06 * Math.sin(t / 14)})`;
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    for (let i = 0; i < 3; i++) {
      const age = (t + i * 70) % 210;
      const n = i * 7 + Math.floor((t + i * 70) / 210) * 5;
      ctx.globalAlpha = 0.3 * Math.sin((age / 210) * Math.PI);
      const img = Sprites.sheet.zombies.castle[n % 2 ? 'left' : 'right'][0];
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, 16, 16, 20 + (n * 53) % (VIEW_W - 90), HUD_H + 10 + (n * 37) % 110 - age / 8, 48, 48);
    }
    ctx.globalAlpha = 1;
  }
}

const HAZARD_TYPES = { rock: FallingRock, quicksand: Quicksand, strike: Strike, blackhole: BlackHole };
/** What can appear near the player in a theme, as a list. */
const fallKinds = (theme) => [].concat(THEMES[theme].fall || []);

// =============================================================================
//  Ambience: drifting screen-space particles that set each theme's mood
//  (petals, dust, bubbles, snow, embers and gusts). Mud bubbles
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
      case 'stone': // drips from the roof, and the odd bat
        if (r() < 0.06) add({ x: r() * VIEW_W, y: top, vx: 0, vy: 1.6 + r(), color: '#7a9ab0', h: 3 });
        if (r() < 0.004) add({ x: -6, y: top + 20 + r() * 120, vx: 1.6 + r() * 0.8, vy: 0, color: '#0b0b12', bat: true });
        break;
      case 'sunset': // glints off the sea, and the odd gull
        if (r() < 0.08) add({ x: r() * VIEW_W, y: bottom, vx: 0.15, vy: -0.25 - r() * 0.2, color: r() < 0.5 ? '#fff0c0' : '#ffd0e0', sway: true });
        if (r() < 0.003) add({ x: -6, y: top + 10 + r() * 70, vx: 0.9 + r() * 0.5, vy: 0, color: '#ffffff', bat: true });
        break;
      case 'castle': // dead red leaves, and bats
        if (r() < 0.09) add({ x: r() * VIEW_W, y: top, vx: -0.35, vy: 0.45 + r() * 0.3, color: ['#a81826', '#6a0e18', '#d83040'][Math.floor(r() * 3)], w: 2, sway: true, life: 500 });
        if (r() < 0.006) add({ x: VIEW_W + 6, y: top + 15 + r() * 120, vx: -1.6 - r(), vy: 0, color: '#6a1a22', bat: true });
        break;
      case 'jungle': // fireflies and falling leaves
        if (r() < 0.06) add({ x: r() * VIEW_W, y: top + r() * (bottom - top), vx: (r() - 0.5) * 0.3, vy: (r() - 0.5) * 0.3, color: '#d8ff70', life: 120, sway: true });
        if (r() < 0.05) add({ x: r() * VIEW_W, y: top, vx: 0.2, vy: 0.4, color: '#3a8a3a', w: 2, sway: true });
        break;
      case 'city': // neon drizzle
        if (r() < 0.3) add({ x: r() * VIEW_W, y: top, vx: -0.3, vy: 2.4 + r(), color: ['#ff5ac8', '#7af0ff', '#c77dff'][Math.floor(r() * 3)], h: 2 });
        break;
      case 'space': // drifting starlight
        if (r() < 0.12) add({ x: VIEW_W, y: top + r() * (bottom - top), vx: -0.2 - r() * 0.6, vy: 0, color: r() < 0.7 ? '#ffffff' : '#8aa4ff', life: 900 });
        break;
      case 'water':
        if (r() < 0.15) add({ x: r() * VIEW_W, y: bottom, vx: 0, vy: -0.4 - r() * 0.4, color: '#a8d8ff', w: r() < 0.3 ? 2 : 1, h: r() < 0.3 ? 2 : 1, sway: true });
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
      if (p.bat) { // flapping wings
        const up = (p.life >> 2) % 2;
        ctx.fillRect(x - 1, y, 3, 2);
        ctx.fillRect(x - 4, y - (up ? 2 : 0), 3, 1);
        ctx.fillRect(x + 2, y - (up ? 2 : 0), 3, 1);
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
