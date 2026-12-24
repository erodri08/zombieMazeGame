'use strict';
// Things that come and go: rainstorms (jungle), meteor showers (space) and hauntings (castle).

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
