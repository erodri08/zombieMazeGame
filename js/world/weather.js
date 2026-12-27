'use strict';
// Things that come and go: rainstorms (jungle), meteor showers (space), and blackouts (castle, space).

/** Weather that comes round every `every` frames and lasts `frames`. Update it only while you're in its section. */
class Spell {
  constructor(every, frames) {
    this.every = every;
    this.frames = frames;
    this.t = 0;
  }
  get on() { return this.t % this.every >= this.every - this.frames; }
  /** Frames until the next one starts, or 0 during one. */
  get due() { return Math.max(0, this.every - this.frames - (this.t % this.every)); }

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
 * Your flashlight goes out for a few seconds, and you can't see where you've been: the
 * castle's hauntings and the space level's eclipses. One never overlaps a hunter or a meteor
 * shower: it waits until they're over, and only starts if it can finish before the next.
 */
class Blackout {
  constructor(first) {
    this.wait = first;
    this.t = 0;    // frames since the light went out...
    this.left = 0; // ...and until it comes back
  }
  get on() { return this.left > 0; }

  /**
   * `kind`: the theme's `blackout`. `due`: frames until the next hunter or meteor shower, or 0
   * during one. Returns 'start', 'stop' or null.
   */
  update(kind, due) {
    this.t++;
    if (this.on) return --this.left > 0 ? null : this.stop();
    if (this.wait > 0) this.wait--;
    if (this.wait > 0 || due < BLACKOUT_FRAMES[kind] + 60) return null;
    this.t = 0;
    this.left = BLACKOUT_FRAMES[kind];
    return 'start';
  }

  stop() {
    this.left = 0;
    this.wait = BLACKOUT_EVERY;
    return 'stop';
  }

  /** Drawn over everything but the HUD. */
  draw(ctx, kind) {
    if (kind === 'eclipse') this.drawEclipse(ctx, this.t);
    else this.drawHaunting(ctx, this.t);
  }

  /** The sun, blotted out, where the minimap was: a black disc in a flickering ring of light. */
  drawEclipse(ctx, t) {
    ctx.fillStyle = 'rgba(10,6,40,0.3)';
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    const x = VIEW_W - 30, y = HUD_H + 28;
    const disc = (r, colour) => {
      ctx.fillStyle = colour;
      for (let dy = -r; dy <= r; dy++) {
        const w = Math.round(Math.sqrt(r * r - dy * dy));
        ctx.fillRect(x - w, y + dy, w * 2, 1);
      }
    };
    ctx.globalAlpha = Math.min(1, t / 30, this.left / 30);
    disc(17 + ((t >> 3) % 2), 'rgba(255,140,60,0.25)');
    disc(14, '#ffb050');
    disc(13, '#fff0c0');
    disc(12, UI.black);
    ctx.globalAlpha = 1;
  }

  /** A blood-red gloom with pale faces drifting through it. */
  drawHaunting(ctx, t) {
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
