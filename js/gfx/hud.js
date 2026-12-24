'use strict';
// =============================================================================
//  UI drawing helpers: retro window panels, the status bar, the minimap and
//  the "this way!" arrows that point at off-screen objectives.
// =============================================================================
const Hud = (() => {

  const OVERLAY_ALPHA = 0.75;
  let layer = null;
  /** Draw something over the maze, but see-through, so keys behind it still show. `paint` gets the context to draw on. */
  function seeThrough(ctx, paint) {
    if (!layer) {
      layer = document.createElement('canvas');
      layer.width = VIEW_W;
      layer.height = VIEW_H;
    }
    const g = layer.getContext('2d');
    g.clearRect(0, 0, VIEW_W, VIEW_H);
    paint(g);
    ctx.globalAlpha = OVERLAY_ALPHA;
    ctx.drawImage(layer, 0, 0);
    ctx.globalAlpha = 1;
  }

  /** A boxed window with a double border, like an old RPG text box. `solid`: how dark its background is. */
  function panel(ctx, x, y, w, h, border = UI.light, solid = 1) {
    ctx.globalAlpha = solid;
    ctx.fillStyle = UI.black;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
    ctx.fillStyle = border;
    ctx.fillRect(x + 1, y + 1, w - 2, 1);
    ctx.fillRect(x + 1, y + h - 2, w - 2, 1);
    ctx.fillRect(x + 1, y + 1, 1, h - 2);
    ctx.fillRect(x + w - 2, y + 1, 1, h - 2);
    ctx.fillStyle = UI.grey;
    ctx.fillRect(x + 3, y + 3, w - 6, 1);
    ctx.fillRect(x + 3, y + h - 4, w - 6, 1);
    ctx.fillRect(x + 3, y + 3, 1, h - 6);
    ctx.fillRect(x + w - 4, y + 3, 1, h - 6);
  }

  function formatTime(ms) {
    const total = Math.floor(ms / 100);
    const tenths = total % 10;
    const secs = Math.floor(total / 10) % 60;
    const mins = Math.floor(total / 600);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }

  /** Top status bar: hearts, objective, level, theme icon and time. */
  function statusBar(ctx, { hearts, objective, objectiveIcon, objectiveColor, stage, theme, timeMs, frame }) {
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, HUD_H);
    ctx.fillStyle = THEMES[theme].lo;
    ctx.fillRect(0, HUD_H - 1, VIEW_W, 1);

    // Bonus hearts beyond the normal cap get extra slots. Hearts can be
    // partly empty: ice and sparks take a quarter at a time.
    const slots = Math.max(MAX_HEARTS, Math.ceil(hearts - 0.001));
    const full = Sprites.sheet.icon.heart, empty = Sprites.sheet.icon.heartEmpty;
    for (let i = 0; i < slots; i++) {
      const fill = Math.max(0, Math.min(1, hearts - i));
      // The last heart pulses when you're down to it.
      const bob = hearts <= 1 && i === 0 && (frame >> 4) % 2 ? 1 : 0;
      ctx.drawImage(empty, 4 + i * 9, 4 - bob);
      const w = Math.round(fill * 7);
      if (w > 0) ctx.drawImage(full, 0, 0, w, 8, 4 + i * 9, 4 - bob, w, 8);
    }

    const ox = 11 + slots * 9;
    if (objectiveIcon) ctx.drawImage(objectiveIcon, ox, 4);
    PixelFont.draw(ctx, objective, objectiveIcon ? ox + 11 : ox, 5, { color: objectiveColor || UI.white });

    PixelFont.draw(ctx, stage, VIEW_W - 64, 5, { color: UI.grey, align: 'right' });
    ctx.drawImage(Sprites.sheet.themeIcon[theme], VIEW_W - 58, 4);
    PixelFont.draw(ctx, formatTime(timeMs), VIEW_W - 4, 5, { color: UI.white, align: 'right' });
  }

  /** One pixel per tile. Shows only where you've walked (and the walls beside it). */
  function minimap(ctx, level, player, items, frame, zombies = []) {
    const x0 = VIEW_W - level.w - 5;
    const y0 = HUD_H + 4;
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = UI.black;
    ctx.fillRect(x0 - 2, y0 - 2, level.w + 4, level.h + 4);
    ctx.globalAlpha = 1;
    ctx.fillStyle = UI.dark;
    ctx.fillRect(x0 - 2, y0 - 2, level.w + 4, 1);
    ctx.fillRect(x0 - 2, y0 + level.h + 1, level.w + 4, 1);

    for (let y = 0; y < level.h; y++) {
      for (let x = 0; x < level.w; x++) {
        if (!level.explored[y * level.w + x]) continue;
        ctx.fillStyle = level.isWallTile(x, y) ? level.themeAt(x, y).map || level.themeAt(x, y).hi : '#2a2a3a';
        ctx.fillRect(x0 + x, y0 + y, 1, 1);
      }
    }
    for (const it of items) {
      if (!level.explored[it.y * level.w + it.x]) continue;
      if (it.blink && (frame >> 3) % 2) continue;
      ctx.fillStyle = it.color;
      ctx.fillRect(x0 + it.x, y0 + it.y, 1, 1);
    }
    // Once you have the cure, the zombies you still need to catch show up.
    if ((frame >> 2) % 2) {
      ctx.fillStyle = UI.green;
      for (const z of zombies) ctx.fillRect(x0 + toTile(z.x), y0 + toTile(z.y), 1, 1);
    }
    if ((frame >> 3) % 2 === 0) {
      ctx.fillStyle = UI.white;
      ctx.fillRect(x0 + player.tx, y0 + player.ty, 1, 1);
    }
  }

  /**
   * Blinking arrow at the screen edge pointing at an off-screen target.
   * (tx, ty) are world pixels; (ox, oy) the world-to-screen offset.
   */
  function pointer(ctx, tx, ty, ox, oy, color, frame) {
    const sx = tx - ox, sy = ty - oy;
    const margin = 8;
    const inside = sx > 0 && sx < VIEW_W && sy > HUD_H && sy < VIEW_H;
    if (inside || (frame >> 4) % 2) return;
    const cx = VIEW_W / 2, cy = HUD_H + (VIEW_H - HUD_H) / 2;
    const dx = sx - cx, dy = sy - cy;
    const scale = Math.min(
      (VIEW_W / 2 - margin) / Math.max(1e-6, Math.abs(dx)),
      ((VIEW_H - HUD_H) / 2 - margin) / Math.max(1e-6, Math.abs(dy)),
    );
    const ax = cx + dx * scale, ay = cy + dy * scale;
    const glyph = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '→' : '←') : (dy > 0 ? '↓' : '↑');
    PixelFont.draw(ctx, glyph, ax, ay - 3, { color, align: 'center', outline: UI.black });
  }

  /** Invisibility status in the top-left corner: ready, active or recharging. */
  function invisMeter(ctx, player, frame) {
    const x = 4, y = HUD_H + 4, barW = 40;
    let label, color, fill;
    if (player.hidden) {
      label = 'INVISIBLE';
      color = UI.blue;
      fill = player.invis / INVIS_FRAMES;
    } else if (player.invisCooldown > 0) {
      label = 'RECHARGING';
      color = UI.grey;
      fill = 1 - player.invisCooldown / player.invisRecharge;
    } else {
      label = Input.say('SHIFT: HIDE', 'HIDE READY');
      color = (frame >> 5) % 2 ? UI.blue : UI.light;
      fill = 1;
    }
    PixelFont.draw(ctx, label, x, y, { color, outline: UI.black });
    ctx.fillStyle = UI.black;
    ctx.fillRect(x - 1, y + 9, barW + 2, 5);
    ctx.fillStyle = UI.dark;
    ctx.fillRect(x, y + 10, barW, 3);
    ctx.fillStyle = color;
    ctx.fillRect(x, y + 10, Math.round(barW * fill), 3);
  }

  return { seeThrough, panel, statusBar, minimap, pointer, invisMeter, formatTime };
})();
