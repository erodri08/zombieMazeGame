'use strict';
// Shared by all the menu and story screens.

const MENU_ROW = 13;
const BACK_BUTTON = { x: 2, y: 2, w: 48, h: 12 };

/** Fill the whole screen with black. */
function clearScreen(ctx) {
  ctx.fillStyle = UI.black;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

/** The "< BACK" in the top corner; brightens under the mouse. */
function drawBackButton(ctx) {
  PixelFont.draw(ctx, '< BACK', 6, 5, { color: inRect(BACK_BUTTON, Input.pointer) ? UI.yellow : UI.white, outline: UI.black });
}

/** Which menu row (drawn by drawMenu at `y`) a point is over, or -1. */
function menuRowAt(items, y, px, py) {
  for (let i = 0; i < items.length; i++) {
    const half = PixelFont.measure(items[i]) / 2 + 14;
    const top = y + i * MENU_ROW - 3;
    if (px >= VIEW_W / 2 - half && px <= VIEW_W / 2 + half && py >= top && py < top + MENU_ROW) return i;
  }
  return -1;
}

/**
 * Shared menu handling for keyboard, gamepad and mouse. `state.index` is the
 * highlighted row. Returns the chosen row, or -1.
 */
function menuInput(state, items, y) {
  const count = items.length;
  if (Input.pressed('up')) { state.index = (state.index + count - 1) % count; Sound.sfx('move'); }
  if (Input.pressed('down')) { state.index = (state.index + 1) % count; Sound.sfx('move'); }

  const p = Input.pointer;
  const hover = menuRowAt(items, y, p.x, p.y);
  if (hover >= 0) {
    Input.wantPointerCursor();
    if (p.moved && hover !== state.index) { state.index = hover; Sound.sfx('move'); }
  }
  const click = Input.clicked();
  if (click) {
    const row = menuRowAt(items, y, click.x, click.y);
    if (row >= 0) { state.index = row; Sound.sfx('select'); return row; }
  }
  if (Input.pressed('confirm')) { Sound.sfx('select'); return state.index; }
  return -1;
}

/** "Any key" screens: Enter, Esc, Backspace or a click anywhere. */
function anyKeyOrClick() {
  Input.wantPointerCursor();
  return Input.pressed('confirm') || Input.pressed('back') || Input.pressed('pause') || Input.clicked() !== null;
}

function drawMenu(ctx, items, index, y, frame) {
  items.forEach((label, i) => {
    const sel = i === index;
    const color = sel ? UI.yellow : UI.light;
    PixelFont.draw(ctx, label, VIEW_W / 2, y + i * MENU_ROW, { color, align: 'center', shadow: UI.black });
    if (sel && (frame >> 3) % 4 !== 0) {
      const half = PixelFont.measure(label) / 2;
      PixelFont.draw(ctx, '>', VIEW_W / 2 - half - 10, y + i * MENU_ROW, { color });
      PixelFont.draw(ctx, '<', VIEW_W / 2 + half + 5, y + i * MENU_ROW, { color });
    }
  });
}

/** Rows of wall tiles along the top and bottom of a menu screen. */
function drawBrickFrame(ctx, theme) {
  const t = Sprites.sheet.tiles[theme];
  for (let x = 0; x < VIEW_W; x += TILE) {
    ctx.drawImage(t.faces[t.wallAt(x >> 4, 1)], x, 0);
    ctx.drawImage(t.walls[t.wallAt(x >> 4, 0)], x, VIEW_H - TILE);
  }
}

/** A themed floor (with decorations) framed by walls: the backdrop for level screens. */
function drawThemeBackdrop(ctx, theme) {
  const s = Sprites.sheet, t = s.tiles[theme];
  for (let ty = 0; ty * TILE < VIEW_H; ty++) {
    for (let tx = 0; tx * TILE < VIEW_W; tx++) {
      const h = (tx * 7 + ty * 13) % 11;
      ctx.drawImage(t.floorAt(tx, ty, h % 4), tx * TILE, ty * TILE);
      const decor = s.decor[theme][h % 3]; // electric floors have none
      if ((h === 3 || h === 8) && decor) ctx.drawImage(decor, tx * TILE + 4, ty * TILE + 4);
    }
  }
  for (let x = 0; x < VIEW_W; x += TILE) {
    ctx.drawImage(t.faces[t.wallAt(x >> 4, 1)], x, 0);
    ctx.drawImage(t.walls[t.wallAt(x >> 4, 0)], x, VIEW_H - TILE);
  }
}

/** A level's name in big letters, or small ones if it's too long to fit in `width`. */
function drawLevelName(ctx, name, x, y, width, opts) {
  const big = PixelFont.measure(name, 2) <= width;
  PixelFont.draw(ctx, name, x, big ? y : y + 4, { align: 'center', scale: big ? 2 : 1, ...opts });
}

/** Esc or Backspace. */
const backPressed = () => Input.pressed('pause') || Input.pressed('back');

/** Draw a 16px sprite, or an 8px icon centred in the same space. */
function drawIcon(ctx, img, x, y) {
  const off = img.width < TILE ? (TILE - img.width) / 2 : 0;
  ctx.drawImage(img, x + off, y + off);
}

/** Text that types itself out. Call done() to see if it has finished, finish() to jump there. */
class Typewriter {
  constructor(text, width) {
    this.lines = PixelFont.wrap(text, width);
    this.total = this.lines.join('').length;
    this.shown = 0;
  }
  update() { this.shown = Math.min(this.total, this.shown + 1.2); }
  get done() { return this.shown >= this.total; }
  finish() { this.shown = this.total; }
  draw(ctx, x, y, gap, opts) {
    let left = Math.floor(this.shown);
    this.lines.forEach((line, i) => {
      const part = line.slice(0, Math.max(0, left));
      left -= line.length;
      PixelFont.draw(ctx, part, x, y + i * gap, opts);
    });
  }
}
