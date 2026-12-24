'use strict';
// Bursts of particles and floating words.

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
