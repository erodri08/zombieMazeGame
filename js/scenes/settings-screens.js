'use strict';
// Settings, and the debug switches inside it.

const SETTINGS_MENU_Y = 62;
const DEBUG_MENU_Y = 54;
const RESTART_ITEMS = ['NO, KEEP PLAYING', 'YES, START OVER'];

class SettingsScene {
  constructor(game) {
    this.game = game;
    this.index = 0;
    this.frame = 0;
    this.confirming = false; // asking "are you sure?" about RESTART GAME
    this.restarted = false;
  }

  items() { return this.confirming ? RESTART_ITEMS : [...Settings.labels(false), 'RESTART GAME', 'DEBUG', 'BACK']; }

  /** Back to how the game was on the very first visit. */
  restartGame() {
    Progress.reset();
    LevelScores.reset();
    Settings.reset();
    clearSaved();
  }

  update() {
    this.frame++;
    if (backPressed()) {
      Sound.sfx('select');
      if (this.confirming) { this.confirming = false; this.index = 0; } else this.game.setScene(new TitleScene(this.game));
      return;
    }
    const items = this.items();
    const choice = items[menuInput(this, items, SETTINGS_MENU_Y)];
    if (choice === undefined) return;
    if (this.confirming) {
      if (choice === RESTART_ITEMS[1]) { this.restartGame(); this.restarted = true; }
      this.confirming = false;
      this.index = 0;
    } else if (choice === 'BACK') this.game.setScene(new TitleScene(this.game));
    else if (choice === 'RESTART GAME') {
      this.confirming = true;
      this.index = 0;
    } else if (choice === 'DEBUG') {
      this.game.setScene(new DebugScene(this.game));
    } else Settings.toggle(Settings.options(false)[this.index].key);
  }

  draw(ctx) {
    clearScreen(ctx);
    drawBrickFrame(ctx, 'stone');
    PixelFont.draw(ctx, 'SETTINGS', VIEW_W / 2, 28, { color: UI.yellow, align: 'center', scale: 2, shadow: UI.dark });
    drawMenu(ctx, this.items(), this.index, SETTINGS_MENU_Y, this.frame);
    const note = (text, y, color = UI.grey) => PixelFont.draw(ctx, text, VIEW_W / 2, y, { color, align: 'center' });
    if (this.confirming) {
      note('START AGAIN FROM LEVEL 1?', 110, UI.red);
      note('ERASES ALL PROGRESS, BEST TIMES AND SETTINGS.', 124);
      return;
    }
    if (this.restarted) note('GAME RESTARTED. GOOD LUCK!', 132, UI.green);
    note('DEBUG: TEST ANY LEVEL WITH FULL LIGHT,', 146);
    note('NO DAMAGE, CLICK TO WALK OR EXTRA SPEED.', 157);
    note('SHORTCUTS: M MAP   N SOUND', 174);
  }
}

/** Settings > DEBUG: pick the debug switches, then choose any level to test. */
class DebugScene {
  constructor(game) {
    this.game = game;
    this.index = 0;
    this.frame = 0;
  }

  items() { return [...Debug.labels(), 'CHOOSE LEVEL', 'BACK']; }

  update() {
    this.frame++;
    const back = () => this.game.setScene(new SettingsScene(this.game));
    if (backPressed()) {
      Sound.sfx('select');
      back();
      return;
    }
    const items = this.items();
    const choice = items[menuInput(this, items, DEBUG_MENU_Y)];
    if (choice === undefined) return;
    if (choice === 'BACK') back();
    else if (choice === 'CHOOSE LEVEL') {
      Debug.active = true; // every level unlocked until you go back to the title
      this.game.setScene(new LevelSelectScene(this.game, 0));
    } else Debug.toggle(Debug.options()[this.index].key);
  }

  draw(ctx) {
    clearScreen(ctx);
    drawBrickFrame(ctx, 'stone');
    PixelFont.draw(ctx, 'DEBUG', VIEW_W / 2, 28, { color: UI.blue, align: 'center', scale: 2, shadow: UI.dark });
    drawMenu(ctx, this.items(), this.index, DEBUG_MENU_Y, this.frame);
    const note = (text, y) => PixelFont.draw(ctx, text, VIEW_W / 2, y, { color: UI.grey, align: 'center' });
    note('FOR TESTING: EVERY LEVEL IS UNLOCKED.', 152);
    note('TIMES ARE NOT SAVED AND NOTHING NEW UNLOCKS.', 163);
    note('THESE CAN ALSO BE CHANGED FROM THE PAUSE MENU.', 178);
  }
}
