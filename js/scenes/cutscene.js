'use strict';
// =============================================================================
//  Cutscenes: still pictures with text.
//    PieceScene   after each level: the scientist, what became of them, their
//                 note, and the piece of the cure you found (words in story.js)
//    NoteScene    the instructions on the table in the final lab
//    EndingScene  after the final level
//    StoryMenuScene  STORY on the title screen: replay the ones you've unlocked
//  Enter, a click or a tap goes on; Esc skips to the end.
// =============================================================================

/** What comes after finishing a level: its cutscene, then the results. */
function levelEndScene(game, run) {
  if (run.cfg.final) return new EndingScene(game, run);
  return NOTES[run.cfg.theme] ? new PieceScene(game, run) : new ResultsScene(game, run);
}

/** Where a cutscene leads: the results, or back to the story menu if it was a replay. */
function afterCutscene(scene) {
  return scene.replay ? new StoryMenuScene(scene.game, scene.run.index + 1) : new ResultsScene(scene.game, scene.run);
}

/** A framed still picture: this theme's wall and floor, for `paint` to draw on. */
const STILL = { x: 72, y: 22, w: 240, h: 96 };
const STILL_FLOOR = STILL.y + 48;
function drawStill(ctx, theme, paint, dark = 0) {
  const { x, y, w, h } = STILL, tiles = Sprites.sheet.tiles[theme], s = Sprites.sheet;
  Hud.panel(ctx, x - 5, y - 5, w + 10, h + 10, THEMES[theme].accent);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let j = 0; j < 6; j++) {
    for (let i = 0; i < 15; i++) {
      const v = (i * 7 + j * 13) & 3;
      const wall = tiles.wallAt(i, j);
      const img = j < 2 ? tiles.walls[wall] : j === 2 ? tiles.faces[wall] : tiles.floors[v];
      ctx.drawImage(img, x + i * TILE, y + j * TILE);
      const decor = s.decor[theme][(i + j) % 3];
      if (j > 3 && (i * 5 + j * 3) % 7 === 0 && decor) ctx.drawImage(decor, x + i * TILE + 4, y + j * TILE + 4);
    }
  }
  paint(x, STILL_FLOOR);
  if (dark) {
    ctx.fillStyle = `rgba(5,5,15,${dark})`;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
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

function drawContinue(ctx, frame, done, y = 203) {
  if ((frame >> 4) % 2) return;
  PixelFont.draw(ctx, done ? Input.say('ENTER OR CLICK', 'TAP TO GO ON') : Input.say('ENTER TO SKIP', 'TAP TO SKIP'), VIEW_W / 2, y, { color: UI.yellow, align: 'center' });
}

/** A sheet of note paper with a heading, typed text and a signature. */
const PAPER = { x: 26, y: 8, w: VIEW_W - 52, h: 188 };
const NOTE_TEXT_W = PAPER.w - 32;
const NOTE_LINES = 14; // that fit on one sheet

/** Split a note into sheets, keeping its paragraphs whole. */
function notePages(text) {
  const pages = [];
  for (const para of text.split('\n\n')) {
    const joined = pages.length ? `${pages.at(-1)}\n\n${para}` : para;
    if (pages.length && PixelFont.wrap(joined, NOTE_TEXT_W).length <= NOTE_LINES) pages[pages.length - 1] = joined;
    else pages.push(para);
  }
  return pages;
}

function drawNote(ctx, heading, typed, from) {
  const { x, y, w, h } = PAPER;
  ctx.fillStyle = '#6a5a3a';
  ctx.fillRect(x + 3, y + 3, w, h);
  ctx.fillStyle = '#efe4c4';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#ddcfa4';
  for (let ly = y + 32; ly < y + h - 8; ly += 10) ctx.fillRect(x + 8, ly, w - 16, 1);
  ctx.fillStyle = '#cdbb88'; // a coffee ring and a torn corner
  for (let i = 0; i < 40; i++) ctx.fillRect(Math.round(x + w - 30 + Math.cos(i / 6.4) * 11), Math.round(y + h - 24 + Math.sin(i / 6.4) * 11), 2, 1);
  ctx.fillStyle = UI.black;
  for (let i = 0; i < 9; i++) ctx.fillRect(x + w - 9 + i, y + i, 9 - i, 1);
  PixelFont.draw(ctx, heading, x + 16, y + 11, { color: '#8a2a2a' });
  typed.draw(ctx, x + 16, y + 25, 10, { color: '#33291a' });
  if (typed.done && from) PixelFont.draw(ctx, from, x + 16, y + h - 15, { color: '#8a2a2a' });
}

class PieceScene {
  /** `replay`: go back to the story menu afterwards, not on to the results. */
  constructor(game, run, replay = false) {
    this.game = game;
    this.replay = replay;
    this.run = run;
    this.theme = run.cfg.theme;
    this.note = NOTES[this.theme];
    this.frame = 0;
    this.page = 0;
    const n = this.note;
    const caption = (text) => new Typewriter(text, VIEW_W - 60);
    this.pages = [
      caption(`${n.nation}. DAY ${n.day} OF THE OUTBREAK.\n${n.doctor} HAS FOUND A PIECE OF THE CURE.`),
      caption(`${n.nation}. TODAY.\nALL THAT IS LEFT IS A NOTE AND A SMALL GLASS VIAL.`),
      ...notePages(n.text).map((text) => new Typewriter(text, NOTE_TEXT_W)),
      caption(''),
    ];
    Sound.setTempo(1);
    Sound.playSong('heal');
  }

  /** Which piece this is, from 1. */
  get number() { return this.run.index + 1; }
  /** The last page shows the piece; the note's sheets are between the pictures and that. */
  get onPiece() { return this.page === this.pages.length - 1; }
  finish() { this.game.setScene(afterCutscene(this)); }

  update() {
    this.frame++;
    const typed = this.pages[this.page];
    typed.update();
    if (this.frame < 15) return;
    if (Input.pressed('pause') || Input.pressed('back')) { Sound.sfx('select'); this.finish(); return; }
    if (!anyKeyOrClick()) return;
    Sound.sfx('select');
    if (!typed.done) { typed.finish(); return; }
    if (++this.page === this.pages.length) { this.page--; this.finish(); return; }
    this.frame = 0;
    if (this.onPiece) Sound.sfx('cure');
  }

  draw(ctx) {
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const n = this.note, typed = this.pages[this.page];
    if (this.onPiece) this.drawPiece(ctx);
    else if (this.page >= 2) {
      const sheet = this.page - 1, sheets = this.pages.length - 3;
      drawNote(ctx, `${n.doctor}, ${n.nation} - DAY ${n.day}`, typed, sheet < sheets ? `PAGE ${sheet} OF ${sheets}` : `- ${n.doctor}`);
    } else {
      drawStill(ctx, this.theme, (x, y) => (this.page === 0 ? this.paintBefore(ctx, x, y) : this.paintAfter(ctx, x, y)), this.page ? 0.45 : 0);
      typed.draw(ctx, 30, 140, 13, { color: UI.light });
    }
    drawContinue(ctx, this.frame, typed.done);
  }

  /** The scientist's workbench. `y` is where the floor begins. */
  paintBench(ctx, x, y) {
    ctx.fillStyle = UI.black; ctx.fillRect(x + 126, y + 8, 66, 24);
    ctx.fillStyle = '#c8d2de'; ctx.fillRect(x + 127, y + 9, 64, 8);
    ctx.fillStyle = '#8a96a8'; ctx.fillRect(x + 127, y + 17, 64, 4);
    ctx.fillStyle = '#5a6678'; ctx.fillRect(x + 129, y + 21, 5, 10); ctx.fillRect(x + 184, y + 21, 5, 10);
    if (this.theme === 'space') this.drawBig(ctx, Sprites.sheet.helmet, x + 167, y - 4);
  }

  paintBefore(ctx, x, y) {
    const s = Sprites.sheet;
    this.paintBench(ctx, x, y);
    if (this.theme === 'city') this.drawBig(ctx, s.cash, x + 14, y - 4);
    ctx.drawImage(s.pieces[this.theme], x + 150, y - 5);
    ctx.fillStyle = this.note.colour; // it's glowing
    for (const [dx, dy] of [[-6, 2], [-3, -5], [8, -8], [18, -4], [21, 3]]) ctx.fillRect(x + 150 + dx, y + dy, 2, 2);
    ctx.fillStyle = UI.white; ctx.fillRect(x + 132, y + 9, 14, 7); // their papers
    ctx.fillStyle = '#6a6a8a'; ctx.fillRect(x + 134, y + 11, 9, 1); ctx.fillRect(x + 134, y + 13, 7, 1);
    this.drawBig(ctx, s.doctors[this.theme].before, x + 78, y - 6);
    if (this.run.index >= 4) { // later on, they lock everyone else out
      ctx.fillStyle = UI.black; ctx.fillRect(x + 14, y - 28, 50, 15);
      ctx.fillStyle = UI.red; ctx.fillRect(x + 15, y - 27, 48, 13);
      PixelFont.draw(ctx, 'KEEP OUT', x + 39, y - 24, { color: UI.white, align: 'center' });
    }
  }

  paintAfter(ctx, x, y) {
    const s = Sprites.sheet;
    this.paintBench(ctx, x, y);
    if (this.theme === 'city') this.drawBig(ctx, s.cash, x + 70, y - 4);
    ctx.drawImage(s.pieces[this.theme], x + 150, y - 5);
    ctx.fillStyle = '#efe4c4'; ctx.fillRect(x + 104, y + 34, 11, 8); // the note, dropped
    ctx.fillStyle = '#6a5a3a'; ctx.fillRect(x + 106, y + 36, 7, 1); ctx.fillRect(x + 106, y + 38, 5, 1);
    this.drawBig(ctx, s.doctors[this.theme].after, x + 30, y - 6);
    for (let i = 0; i < 2; i++) ctx.drawImage(s.zombies[this.theme].left[i], x + 202 + i * 16, y + 14 + i * 8);
  }

  /** People in the pictures are drawn at double size. */
  drawBig(ctx, img, x, y) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, img.width, img.height, x, y, img.width * 2, img.height * 2);
  }

  /** The piece you found, and the row of them filling up. */
  drawPiece(ctx) {
    const s = Sprites.sheet, n = this.note;
    PixelFont.draw(ctx, 'YOU FOUND A PIECE OF THE CURE', VIEW_W / 2, 22, { color: UI.light, align: 'center' });
    const cx = VIEW_W / 2, cy = 78;
    ctx.fillStyle = n.colour;
    for (let i = 0; i < 16; i++) { // rays
      const a = (i / 16) * Math.PI * 2 + this.frame / 90;
      for (let r = 34; r < 48; r += 4) ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.8), 2, 2);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(s.pieces[this.theme], 0, 0, TILE, TILE, cx - 32, cy - 32, 64, 64);
    PixelFont.draw(ctx, n.piece, cx, 124, { color: n.colour, align: 'center', scale: 2, shadow: UI.dark });
    PixelFont.draw(ctx, `PIECE ${this.number} OF ${PIECES}`, cx, 144, { color: UI.grey, align: 'center' });
    Object.keys(NOTES).forEach((theme, i) => {
      const x = cx - PIECES * 11 + i * 22 + 3, y = 162;
      ctx.fillStyle = i === this.run.index ? n.colour : UI.dark;
      ctx.fillRect(x - 1, y - 1, 18, 20);
      ctx.fillStyle = UI.black;
      ctx.fillRect(x, y, 16, 18);
      if (i <= this.run.index) ctx.drawImage(s.pieces[theme], x, y + 1);
      else PixelFont.draw(ctx, '?', x + 8, y + 6, { color: UI.grey, align: 'center' });
    });
  }
}

class NoteScene {
  /** `resume`: the scene to go back to. */
  constructor(game, resume) {
    this.game = game;
    this.resume = resume;
    this.frame = 0;
    this.typed = new Typewriter(MACHINE_NOTE.text, NOTE_TEXT_W);
  }

  update() {
    this.frame++;
    this.typed.update();
    if (this.frame < 10 || !anyKeyOrClick()) return;
    Sound.sfx('select');
    if (!this.typed.done) this.typed.finish();
    else this.game.setScene(this.resume);
  }

  draw(ctx) {
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawNote(ctx, MACHINE_NOTE.title, this.typed, MACHINE_NOTE.from);
    drawContinue(ctx, this.frame, this.typed.done);
  }
}

class EndingScene {
  constructor(game, run, replay = false) {
    this.game = game;
    this.replay = replay;
    this.run = run;
    this.frame = 0;
    this.page = 0;
    this.pages = ENDING.map((text) => new Typewriter(text, VIEW_W - 60));
    Sound.setTempo(1);
    Sound.playSong('heal');
  }

  finish() { this.game.setScene(afterCutscene(this)); }

  update() {
    this.frame++;
    const typed = this.pages[this.page];
    typed.update();
    if (this.frame < 15) return;
    if (Input.pressed('pause') || Input.pressed('back')) { Sound.sfx('select'); this.finish(); return; }
    if (!anyKeyOrClick()) return;
    Sound.sfx('select');
    if (!typed.done) { typed.finish(); return; }
    if (this.page + 1 === this.pages.length) { this.finish(); return; }
    this.page++;
    this.frame = 0;
  }

  draw(ctx) {
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const s = Sprites.sheet, typed = this.pages[this.page];
    drawStill(ctx, this.page ? 'grass' : 'lab', (x, y) => {
      if (this.page === 0) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(s.machine, 0, 0, 48, 36, x + 72, y - 28, 96, 72);
        ctx.fillStyle = '#7dff6a'; ctx.fillRect(x + 104, y - 20, 32, 30);
        Object.values(NOTES).forEach((n, i) => {
          ctx.fillStyle = n.colour;
          const at = machineSocket(i);
          ctx.fillRect(x + 72 + 2 * at.x, y - 28 + 2 * at.y, 2 * at.w, 2 * at.h);
        });
        ctx.drawImage(s.players.lab.up[0], 0, 0, TILE, TILE, x + 30, y + 10, 32, 32);
      } else {
        s.humans.forEach((h, i) => ctx.drawImage(h[i % 2 ? 'left' : 'right'][0], x + 14 + (i * 212) / s.humans.length, y + 8 + (i % 3) * 8));
        ctx.drawImage(s.players.lab.down[0], x + 112, y + 26);
        ctx.drawImage(s.cure, x + 112, y + 8);
      }
    });
    typed.draw(ctx, 30, 136, 12, { color: UI.light });
    drawContinue(ctx, this.frame, typed.done);
  }
}

// A box for the opening story, then one per level (the last is the ending).
const STORY_GRID = { cols: 8, x: 50, y: 60, step: 36, size: 32 };

class StoryMenuScene {
  /** `index`: the box to start on (0 = the opening, then level numbers). */
  constructor(game, index = 0) {
    this.game = game;
    this.index = index;
    this.count = LEVELS.length + 1;
    this.frame = 0;
    Sound.setTempo(1);
    Sound.playSong('title');
  }

  box(i) {
    const g = STORY_GRID;
    return { x: g.x + (i % g.cols) * g.step, y: g.y + Math.floor(i / g.cols) * g.step, w: g.size, h: g.size };
  }

  unlocked(i) { return i === 0 || Progress.beaten(i - 1); }

  move(by) {
    this.index = (this.index + by + this.count) % this.count;
    Sound.sfx('move');
  }

  update() {
    this.frame++;
    const p = Input.pointer, click = Input.clicked();
    if (inRect(SELECT_BACK, p)) Input.wantPointerCursor();
    if (backPressed() || inRect(SELECT_BACK, click)) {
      Sound.sfx('select');
      this.game.setScene(new TitleScene(this.game));
      return;
    }
    if (Input.pressed('left')) this.move(-1);
    if (Input.pressed('right')) this.move(1);
    if (Input.pressed('up')) this.move(-STORY_GRID.cols);
    if (Input.pressed('down')) this.move(STORY_GRID.cols);

    let chosen = Input.pressed('confirm');
    for (let i = 0; i < this.count; i++) {
      if (inRect(this.box(i), p)) {
        Input.wantPointerCursor();
        if (p.moved && i !== this.index) { this.index = i; Sound.sfx('move'); }
      }
      if (inRect(this.box(i), click)) { this.index = i; chosen = true; }
    }
    if (chosen) this.play();
  }

  play() {
    if (!this.unlocked(this.index)) { Sound.sfx('hurt'); return; }
    Sound.sfx('select');
    if (this.index === 0) { this.game.setScene(new StoryScene(this.game, false)); return; }
    const run = new Run(this.index - 1);
    this.game.setScene(run.cfg.final ? new EndingScene(this.game, run, true) : new PieceScene(this.game, run, true));
  }

  /** Two lines about the highlighted box. */
  caption() {
    const i = this.index;
    if (i === 0) return ['THE STORY', 'HOW IT ALL BEGAN'];
    const cfg = LEVELS[i - 1], note = NOTES[cfg.theme];
    if (!this.unlocked(i)) return ['LOCKED', `BEAT LEVEL ${i} TO UNLOCK THIS CUTSCENE`];
    return note ? [`LEVEL ${i}: ${cfg.name}`, `${note.doctor} - ${note.piece}`] : ['THE ENDING', cfg.name];
  }

  draw(ctx) {
    const s = Sprites.sheet;
    ctx.fillStyle = UI.black;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawBrickFrame(ctx, 'lab');
    PixelFont.draw(ctx, 'STORY', VIEW_W / 2, 24, { color: UI.purple, align: 'center', scale: 2, shadow: UI.dark });
    PixelFont.draw(ctx, 'REPLAY THE CUTSCENES YOU HAVE UNLOCKED', VIEW_W / 2, 45, { color: UI.grey, align: 'center' });

    for (let i = 0; i < this.count; i++) {
      const b = this.box(i), on = this.unlocked(i), sel = i === this.index;
      ctx.fillStyle = sel ? UI.yellow : on ? UI.grey : UI.dark;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = UI.black;
      ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
      if (!on) {
        PixelFont.draw(ctx, '?', b.x + 16, b.y + 13, { color: UI.grey, align: 'center' });
        continue;
      }
      const theme = i ? LEVELS[i - 1].theme : 'grass';
      ctx.globalAlpha = sel ? 0.8 : 0.45; // the level's own floor behind its picture
      for (let k = 0; k < 4; k++) ctx.drawImage(s.tiles[theme].floors[k], 0, 0, 15, 15, b.x + 1 + (k % 2) * 15, b.y + 1 + (k >> 1) * 15, 15, 15);
      ctx.globalAlpha = 1;
      const img = i === 0 ? s.zombies.grass.right[sel ? walkFrame(this.frame / 12) : 0] : s.pieces[theme] || s.cure;
      ctx.drawImage(img, b.x + 8, b.y + 8 + (sel && i ? Math.round(Math.sin(this.frame / 12)) : 0));
    }

    const [title, detail] = this.caption(), on = this.unlocked(this.index);
    PixelFont.draw(ctx, title, VIEW_W / 2, 145, { color: on ? UI.white : UI.red, align: 'center' });
    PixelFont.draw(ctx, detail, VIEW_W / 2, 158, { color: UI.light, align: 'center' });
    PixelFont.draw(ctx, Input.say('ARROWS CHOOSE   ENTER PLAY   ESC BACK', 'TAP A PICTURE TO PLAY IT'), VIEW_W / 2, 182, { color: UI.grey, align: 'center' });
    PixelFont.draw(ctx, '< BACK', 6, 5, { color: inRect(SELECT_BACK, Input.pointer) ? UI.yellow : UI.white, outline: UI.black });
  }
}
