'use strict';
// =============================================================================
//  Flashlight + fog of war, done the old-school way: light is calculated per
//  tile (with line of sight, so walls cast shadows) and darkness is drawn as
//  ordered-dither patterns rather than smooth gradients.
//
//  Shade levels: 0 = fully lit, 1-2 = dithered edge of the beam,
//                3 = remembered (somewhere you've walked, but not lit now),
//                4 = dark. Seeing a place with the flashlight doesn't make it
//                remembered; only walking there does (see Level.visit).
// =============================================================================
class Lighting {
  constructor() {
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const pattern = (threshold) => {
      const c = document.createElement('canvas');
      c.width = TILE;
      c.height = TILE;
      const g = c.getContext('2d');
      g.fillStyle = UI.black;
      for (let y = 0; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          if (BAYER[(y % 4) * 4 + (x % 4)] < threshold) g.fillRect(x, y, 1, 1);
        }
      }
      return c;
    };
    this.patterns = [null, pattern(5), pattern(9), pattern(12)];
    this.shade = new Uint8Array(0);
    this.x0 = 0;
    this.y0 = 0;
    this.cols = 0;
    this.rows = 0;
  }

  /**
   * Recalculate light for every tile in view. `lights` are extra sources
   * such as fires and lightning: [{x, y, r}] in world pixels, r in tiles.
   * `forget` hides the remembered places (during a haunting).
   * `fullBright` (debug mode's FULL LIGHT) lights and reveals the whole level.
   */
  compute(level, player, camX, camY, radius, fullBright = false, lights = [], forget = false) {
    // One spare tile on every side so screen shake never reveals unlit tiles.
    this.x0 = Math.floor(camX / TILE) - 1;
    this.y0 = Math.floor(camY / TILE) - 1;
    this.cols = Math.ceil(VIEW_W / TILE) + 3;
    this.rows = Math.ceil((VIEW_H - HUD_H) / TILE) + 3;
    if (this.shade.length !== this.cols * this.rows) this.shade = new Uint8Array(this.cols * this.rows);

    const ptx = player.tx, pty = player.ty;
    const shadeFor = (tx, ty) => {
      const d = Math.hypot(tileCentre(tx) - player.x, tileCentre(ty) - player.y) / TILE;
      return d < radius - 2 ? 0 : d < radius - 1 ? 1 : d <= radius ? 2 : 4;
    };
    const sources = lights.filter((l) => l.r > 0).map((l) => ({ x: l.x, y: l.y, r: l.r, tx: toTile(l.x), ty: toTile(l.y) }));
    const { cols, rows, shade } = this;
    shade.fill(4);
    if (fullBright) {
      level.explored.fill(1);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          if (level.inBounds(this.x0 + i, this.y0 + j)) shade[j * cols + i] = 0;
        }
      }
      return;
    }

    // Pass 1: open tiles the player can see directly.
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const tx = this.x0 + i, ty = this.y0 + j;
        if (level.isWallTile(tx, ty)) continue;
        let s = shadeFor(tx, ty);
        if (s < 4 && !level.lineOfSight(ptx, pty, tx, ty)) s = 4;
        for (const l of sources) {
          const d = Math.hypot(tileCentre(tx) - l.x, tileCentre(ty) - l.y) / TILE;
          const ls = d < l.r - 1.5 ? 0 : d < l.r - 0.5 ? 1 : d <= l.r ? 2 : 4;
          if (ls < s && level.lineOfSight(l.tx, l.ty, tx, ty)) s = ls;
        }
        shade[j * cols + i] = s;
      }
    }
    // Pass 2: walls are lit when they border a lit open tile (including
    // diagonally, so corners don't stay dark).
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const tx = this.x0 + i, ty = this.y0 + j;
        if (!level.inBounds(tx, ty) || !level.isWallTile(tx, ty)) continue;
        let best = 4;
        for (let dj = -1; dj <= 1; dj++) {
          for (let di = -1; di <= 1; di++) {
            const ni = i + di, nj = j + dj;
            if (ni < 0 || nj < 0 || ni >= cols || nj >= rows || level.isWallTile(tx + di, ty + dj)) continue;
            best = Math.min(best, shade[nj * cols + ni]);
          }
        }
        if (best < 4) shade[j * cols + i] = best;
      }
    }
    // Pass 3: unlit places you've walked through show dimly (not in space).
    if (forget) return;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const tx = this.x0 + i, ty = this.y0 + j;
        if (shade[j * cols + i] === 4 && level.inBounds(tx, ty) && level.explored[ty * level.w + tx] && !level.themeAt(tx, ty).noMemory) {
          shade[j * cols + i] = 3;
        }
      }
    }
  }

  /** Shade level of a world tile (4 if it's outside the computed window). */
  shadeAt(tx, ty) {
    const i = tx - this.x0, j = ty - this.y0;
    if (i < 0 || j < 0 || i >= this.cols || j >= this.rows) return 4;
    return this.shade[j * this.cols + i];
  }

  isLit(tx, ty) { return this.shadeAt(tx, ty) <= 2; }

  /** (ox, oy) is the world-to-screen offset: screen = world - offset. */
  draw(ctx, ox, oy) {
    ctx.fillStyle = UI.black;
    for (let j = 0; j < this.rows; j++) {
      for (let i = 0; i < this.cols; i++) {
        const s = this.shade[j * this.cols + i];
        if (s === 0) continue;
        const sx = (this.x0 + i) * TILE - ox;
        const sy = (this.y0 + j) * TILE - oy;
        if (s === 4) ctx.fillRect(sx, sy, TILE, TILE);
        else ctx.drawImage(this.patterns[s], sx, sy);
      }
    }
  }
}
