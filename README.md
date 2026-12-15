# Zombie Maze

**Created by Ethan Rodrigues**

A retro, 8-bit style maze game. Sneak through dark mazes with a flashlight, collect keys, find the cure,
then fight your way back out, healing every zombie you pass.

It runs in any modern browser. There's nothing to install or build, no images or sound files: every sprite is
pixel art defined in code, the font is a hand-made 5x7 bitmap font, and the music and sound effects
are synthesised chiptune.

---

## How to Run

**Easiest:** double-click `index.html`.

**Or** serve the folder (handy while editing, and needed by some browsers' privacy settings):

```bash
python3 -m http.server 8765
```

then open <http://localhost:8765>.

---

## How to Play

| Input | Action |
|-------|--------|
| Arrows / WASD | Move |
| Enter / Space / Z | Confirm, skip stage card |
| Shift / X | Turn invisible for 3 seconds (recharges in 1 minute) |
| Esc / P | Pause (or click the II button in the status bar) |
| M | Toggle minimap |
| N | Toggle sound |
| C | Toggle CRT scanline filter |

Every menu and setting can also be clicked with the mouse. Gamepads work too: d-pad or left stick to move,
A to confirm, X to turn invisible, Start to pause.

### The run

1. **Stages 1–3:** collect every **key** to unlock the exit gate on the right side of the maze.
2. **Final stage (the Lab):** find the **cure**. One zombie here will hunt you.
3. **The way back:** once you have the cure, zombies can't hurt you. Touching one heals it.
   Each stage's left gate opens once every zombie on that stage is healed.
4. Leave through Stage 1's left gate to win. Your total time goes on the high-score table.

### Hazards and help

- Zombies cost a heart on contact. In later stages they chase you if they see you up close.
- A **shadow with a "!"** on the floor means a rock is about to land there. Move!
- **Hearts** in the maze restore health. Grab one at full health for a bonus heart beyond the usual five.
- **Cornered?** Turn invisible. Zombies lose track of you, and any heading your way turn round and
  walk off. It lasts 3 seconds, then needs a full minute to recharge (see the meter in the top-left).
- Zombies you can't see directly still show faintly in parts of the maze you've walked through.
- The **minimap** fills in only where you've actually walked; spotting a corridor with the
  flashlight isn't enough. **Arrows** at the edge of the screen point to open
  exits and, on the way back, to the nearest zombie that still needs healing.
- Out of hearts? **Continue** restarts the current stage with your keys and progress intact, for a
  30-second time penalty.

### Settings and pausing

- **Settings** on the title screen and the **pause menu** both hold the same toggles: minimap,
  sound, CRT filter and easy mode. Map, sound and CRT are remembered between visits.
- Pause with Esc / P or the small **II button** in the status bar. Every option is clickable.
- **Easy mode** is a temporary testing aid: the whole maze is lit and you can't be hurt. It always
  starts OFF, and a run that turns it on at any point isn't saved as a high score. To remove it,
  delete its entry from `OPTIONS` in `js/settings.js`.

---

## Hosting on GitHub Pages

The game is a plain static site with relative paths, so it works on GitHub Pages as-is: push the repo,
then under **Settings → Pages** choose "Deploy from a branch", pick `main` and the `/ (root)` folder.

---

## Project Layout

```
index.html            page + script load order
css/style.css         pixel-perfect scaling and the CRT filter
js/
  config.js           every tuning number: speeds, hearts, level list, colour themes
  font.js             5x7 bitmap font renderer
  maze.js             seeded RNG + maze generator (recursive backtracker with braiding)
  sprites.js          pixel art (as text) -> canvases, palette swaps, brick/floor tiles
  audio.js            WebAudio chiptune sound effects and music
  input.js            keyboard, mouse + gamepad -> actions
  settings.js         minimap / sound / CRT / easy-mode toggles (saved in localStorage)
  level.js            Level: tile grid, gates, item placement, path-finding, line of sight
  entities.js         Player, Zombie, FallingRock, particle effects
  lighting.js         per-tile flashlight with shadows, fog of war, dithered darkness
  hud.js              status bar, minimap, edge arrows, high-score storage
  scenes/play.js      Run (one playthrough) + PlayScene (the game itself)
  scenes/menus.js     title, how to play, high scores, game over, victory
  main.js             boot, fixed-timestep game loop, screen scaling
```

### Notes for tinkering

- **Levels are generated from a fixed seed** in `LEVELS` (`js/config.js`), so everyone plays the
  same mazes and every one is guaranteed solvable. Change `seed`, `cols`, `rows` or `braid` to get
  a new layout. A higher `braid` means more loops and fewer dead ends, so the stage is easier.
- Difficulty is all in `config.js`: zombie speed, how far zombies can see you (`aggro`),
  flashlight radius (`light`), rock frequency (`rockEvery`), keys, and hearts.
- The game runs at a fixed 60 updates per second, whatever the monitor's refresh rate.
- High scores live in the browser's `localStorage`.
- Open `index.html?debug` to expose the game as `window.zombieMaze` in the browser console.
