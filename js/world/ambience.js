'use strict';
// Ambience: drifting screen-space particles that set each theme's mood
// (petals, dust, bubbles, snow, embers and gusts). Mud bubbles and the garden's
// butterfly are the exceptions: they live in the world and scroll with it, and
// only show where it's lit.

class Ambience {
  constructor() {
    this.parts = [];
  }

  /** `floorSpot()` and `flowerSpot()`: a random world point near the player, on lit floor or a lit flowery hedge, or null. */
  update(theme, floorSpot, flowerSpot) {
    const r = Math.random;
    const add = (p) => this.parts.push(Object.assign({ life: 400, w: 1, h: 1 }, p));
    const top = HUD_H, bottom = VIEW_H, anyY = () => top + r() * (bottom - top);
    switch (theme) {
      case 'grass':
        if (r() < 0.05) add({ x: r() * VIEW_W, y: top, vx: 0.2 + r() * 0.2, vy: 0.25, color: r() < 0.5 ? '#ffb0c8' : '#ffe080', sway: true });
        if (r() < 0.006 && !this.parts.some((p) => p.butterfly)) { // one at a time
          const to = flowerSpot(), side = r() < 0.5 ? -1 : 1;
          if (to) add({ x: to.x + side * 110, y: to.y - 50, vx: 0, vy: 0, to, rest: 0, visits: 3, color: r() < 0.5 ? '#ffa048' : '#9cc4ff', butterfly: true, life: 3000 });
        }
        break;
      case 'sand':
        if (r() < 0.3) add({ x: -2, y: anyY(), vx: 1 + r(), vy: (r() - 0.5) * 0.2, color: '#d8c090' });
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
        if (r() < 0.06) add({ x: r() * VIEW_W, y: anyY(), vx: (r() - 0.5) * 0.3, vy: (r() - 0.5) * 0.3, color: '#d8ff70', life: 120, sway: true });
        if (r() < 0.05) add({ x: r() * VIEW_W, y: top, vx: 0.2, vy: 0.4, color: '#3a8a3a', w: 2, sway: true });
        break;
      case 'space': // drifting starlight
        if (r() < 0.12) add({ x: VIEW_W, y: anyY(), vx: -0.2 - r() * 0.6, vy: 0, color: r() < 0.7 ? '#ffffff' : '#8aa4ff', life: 900 });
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
        if (r() < 0.3) add({ x: -10, y: anyY(), vx: 3 + r() * 2, vy: 0, color: '#ffffff', w: 4 + Math.floor(r() * 6) });
        if (r() < 0.03) add({ x: -4, y: anyY(), vx: 1.6, vy: 0.2, color: '#d8b050', w: 2, h: 2, sway: true });
        break;
    }
    for (const p of this.parts) {
      if (p.butterfly) this.flutter(p, flowerSpot);
      p.x += p.vx + (p.sway ? Math.sin(p.life / 12) * 0.3 : 0);
      p.y += p.vy;
      p.life--;
    }
    this.parts = this.parts.filter((p) => p.life > 0 && (p.pop || p.butterfly || (p.x > -20 && p.x < VIEW_W + 20 && p.y >= HUD_H - 2 && p.y <= VIEW_H + 2)));
    if (this.parts.length > 160) this.parts.splice(0, this.parts.length - 160);
  }

  /** A butterfly goes from flower to flower, resting on each, then away. */
  flutter(p, flowerSpot) {
    p.vx = p.vy = 0;
    if (p.rest > 0) { p.rest--; return; }
    const dx = p.to.x - p.x, dy = p.to.y - p.y, far = Math.hypot(dx, dy);
    if (far < 1.5) {
      if (p.visits === 0) { p.life = 0; return; } // out of sight by now
      const next = --p.visits ? flowerSpot() : { x: p.x + (p.x % 2 < 1 ? -220 : 220), y: p.y - 120 };
      p.rest = 90 + Math.random() * 120;
      if (next) p.to = next;
      else p.visits++;
      return;
    }
    p.vx = (dx / far) * 0.45 + Math.sin(p.life / 9) * 0.35;
    p.vy = (dy / far) * 0.45 + Math.cos(p.life / 6) * 0.45;
    if (far < 8) { p.vx = (dx / far) * 0.45; p.vy = (dy / far) * 0.45; } // it settles
  }

  /** (ox, oy) is the camera offset (screen = world - offset), for what lives in the world. */
  draw(ctx, ox, oy, lighting) {
    ctx.globalAlpha = 0.55;
    for (const p of this.parts) {
      const inWorld = p.pop || p.butterfly;
      const x = Math.round(inWorld ? p.x - ox : p.x), y = Math.round(inWorld ? p.y - oy : p.y);
      ctx.fillStyle = p.color;
      if (p.butterfly) {
        if (!lighting.isLit(toTile(p.x), toTile(p.y))) continue;
        const open = p.rest > 0 ? (p.life >> 4) % 4 > 0 : (p.life >> 2) % 2, w = open ? 2 : 1;
        ctx.globalAlpha = 1;
        ctx.fillRect(x - w, y - 1, w, 2); ctx.fillRect(x + 1, y - 1, w, 2);
        if (open) { ctx.fillRect(x - 1, y + 1, 1, 1); ctx.fillRect(x + 1, y + 1, 1, 1); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2, y - 1, 1, 1); ctx.fillRect(x + 2, y - 1, 1, 1); }
        ctx.fillStyle = '#2a1c20'; ctx.fillRect(x, y - 1, 1, 3);
        ctx.globalAlpha = 0.55;
      } else if (p.bat) { // flapping wings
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
