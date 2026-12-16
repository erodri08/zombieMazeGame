# Zombie Maze

**Created by Ethan Rodrigues**

A retro, 8-bit style maze game. A disease has turned the world into zombies, and only you are immune.
Fight through ten themed mazes, from a quiet garden to a volcano and an electric storm, to reach a
secret underground lab, find the cure and heal everyone.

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
| Enter / Space / Z | Confirm |
| E | Flip a switch next to you (level 9 and the final level) |
| Shift / X | Turn invisible for 3 seconds (recharges in 1 minute) |
| Esc / P | Pause (or click the II button in the status bar) |
| M | Toggle minimap |
| N | Toggle sound |
| C | Toggle CRT scanline filter |

Every menu and setting can also be clicked with the mouse, and switches can be clicked too. Gamepads
work: d-pad or left stick to move, A to confirm, X to turn invisible, Start to pause.

### Levels

**Play** opens the level select: one level per screen, browsed with the arrows (keys or the on-screen
buttons). Beating a level unlocks the next, and any beaten level can be replayed for a better time.
Each level shows a How to Play briefing before it starts, also available from the pause menu.

In levels 1–9, collect every **key** to open the exit. Each level is bigger than the last.

| # | Level | Theme | Special danger |
|---|-------|-------|----------------|
| 1 | The Garden | grass | zombies only |
| 2 | Deserted | sand | quicksand: the ground darkens, then swallows a heart |
| 3 | The Sludge | mud | falling mud-brown rocks |
| 4 | Rocky Terrain | stone | falling grey rocks |
| 5 | Just Keep Swimming | underwater | a zombie shark hunts you for 15 s every 2 minutes (you wear a snorkel) |
| 6 | The Glacier | ice | falling ice; zombies throw ice within 3 tiles (1/4 heart, ~2 s reload) |
| 7 | Volcanic | fire | burning rocks; fires flare up for 15 s, hurt you and light the area |
| 8 | Windswept | wind | wind jets in the hedges blow you over a wall into another part of the maze |
| 9 | Zapped | electric | lightning strikes (they light the area), zapping zombies, switches that open doors |
| 10 | The Cure | all of them | see below |

**The Cure** is a winding chain of tunnels through a section of every theme, each with its own
hazards and zombies, which stay in their section. The cure sits in a white medical lab at the far end.
Once you have it, zombies can't hurt you, they run away and can cross sections, and touching one heals
it. Heal everyone to win.

### Hazards and help

- Zombies cost a heart on contact. In later levels they chase you if they see you up close.
- A **shadow with a "!"** means something is about to land there. Move!
- **Hearts** are scattered through every level. Grab one at full health for a bonus heart beyond the usual five.
- **Cornered?** Turn invisible. Zombies lose track of you, and any heading your way turn round and
  walk off. It lasts 3 seconds, then needs a full minute to recharge (see the meter in the top-left).
- Zombies you can't see directly still show faintly in parts of the maze you've walked through.
- The **minimap** fills in only where you've actually walked. **Arrows** at the edge of the screen
  point to the open exit, an open door, or the nearest zombie still to heal.
- Out of hearts? **Continue** picks up right where you fell, for a 30-second time penalty.

### Best times

Each level has its own top-5 table of best times, shown when you finish the level. Enter your
initials if you made the board.

### Settings and pausing

- **Settings** on the title screen and the **pause menu** both hold the same toggles: minimap,
  sound, CRT filter and easy mode. Map, sound and CRT are remembered between visits.
- Pause with Esc / P or the small **II button** in the status bar. Every option is clickable.
- **Easy mode** is a temporary testing aid: the whole maze is lit and you can't be hurt. It always
  starts OFF, and a level played with it on isn't saved as a best time. To remove it,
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
  config.js           tuning numbers, the 10 levels, colour themes, final-level layout, story text
  font.js             5x7 bitmap font renderer with word wrap
  maze.js             seeded RNG + maze generator (recursive backtracker, braiding, shaped masks)
  storage.js          saved progress (unlocked levels) and per-level best times
  sprites.js          pixel art (as text) -> canvases: themed tiles, zombies, shark, hazards, decor
  audio.js            WebAudio chiptune sound effects and music
  input.js            keyboard, mouse + gamepad -> actions
  settings.js         minimap / sound / CRT / easy-mode toggles (saved in localStorage)
  level.js            Level: tile grid, zones, doors/switches, wind jets, item placement, path-finding
  entities.js         Player, Zombie, Shark, projectiles, particle effects
  hazards.js          falling rocks, quicksand, lightning, fires, and background ambience
  lighting.js         per-tile flashlight with shadows, extra light sources, dithered darkness
  hud.js              status bar, minimap, edge arrows
  scenes/play.js      Run (one attempt at a level) + PlayScene (the game itself)
  scenes/menus.js     title, story, settings
  scenes/levels.js    level select, how-to-play briefing, game over, results + best times
  main.js             boot, fixed-timestep game loop, screen scaling
```

### Notes for tinkering

- **Levels are generated from a fixed seed** in `LEVELS` (`js/config.js`), so everyone plays the
  same mazes and every one is guaranteed solvable. Change `seed`, `cols`, `rows` or `braid` to get
  a new layout. A higher `braid` means more loops and fewer dead ends, so the level is easier.
- Each level picks a theme from `THEMES`, which sets its colours, zombies and hazards
  (`fall`, `shoot`, `shark`, `fires`, `jets`). The final level's sections are in `FINAL_LAYOUT`.
- Difficulty is all in `config.js`: zombie speed, how far zombies can see you (`aggro`),
  flashlight radius (`light`), hazard frequency (`hazardEvery`), keys, and hearts.
- The game runs at a fixed 60 updates per second, whatever the monitor's refresh rate.
- Progress and best times live in the browser's `localStorage`.
- Open `index.html?unlock` to play any level without beating the ones before it.
- Open `index.html?debug` to expose the game as `window.zombieMaze` in the browser console.
