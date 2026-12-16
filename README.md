# Zombie Maze

Play the game at: https://erodri08.github.io/zombieMazeGame/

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

### Phones and tablets

Hold the phone sideways (upright shows a reminder to turn it). Menus are all tap-to-choose. While
you play, see-through controls sit over the corners of the screen:

- **Movement pad** (bottom left): drag your thumb toward any arrow; diagonals work too.
- **USE** flips a switch next to you, **HIDE** turns you invisible, and **II** pauses.

On small screens the game stretches to fill the display; on big screens it scales in whole steps
so every pixel stays the same size.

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
| 7 | Volcanic | fire | burning rocks; fires flare up for 8 s, hurt you and light the area |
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

- **Settings** on the title screen holds sound and the CRT filter, both remembered between visits.
  The **pause menu** has those plus the minimap, which starts ON in every level (M hides it).
- Pause with Esc / P or the small **II button** in the status bar. Every option is clickable, and
  **Back to home** returns to the title screen.
- **Debug** (in Settings) is a testing aid. Its screen has three switches, also in the pause menu
  during a debug run:
  - **Full light:** light the whole maze instead of just the flashlight (default ON).
  - **Damage:** whether anything can hurt you (default OFF).
  - **Click to walk:** click anywhere in the maze to walk there (default ON).

  **Choose level** then opens the level select with every level unlocked. Debug times aren't
  saved and don't unlock levels. Going back to the title screen leaves debug mode.

---

## Hosting on GitHub Pages

The game is a plain static site with relative paths, so it works on GitHub Pages as-is: push the repo,
then under **Settings → Pages** choose "Deploy from a branch", pick `main` and the `/ (root)` folder.

---

## File Tree

There are no libraries or build step: the game is plain JavaScript drawn onto one small canvas,
and its art, font and sound are all generated in code. The only image files are the site icons.

```
zombieMazeGame/
├── index.html                  The page: the game canvas, mobile settings (no zooming, full screen
│                               from the home screen), the site icons, and the <script> tags. Scripts
│                               share globals, so their order matters: each file only uses ones above it.
├── README.md                   This file.
├── .gitignore                  Files git should skip (macOS .DS_Store, logs, local tool settings).
│
├── assets/
│   └── icons/                  The green zombie head shown in the browser tab and on phone home screens.
│       ├── favicon.svg         Browser tab icon (transparent background).
│       ├── favicon.png         The same as a PNG, for browsers without SVG icons.
│       └── apple-touch-icon.png  180x180 on black, for "Add to Home Screen".
│
├── css/
│   └── style.css               Centres and scales the canvas, the optional CRT scanline overlay, the
│                               touch controls and the "turn your phone sideways" reminder.
│
├── js/
│   ├── core/                   Groundwork the rest of the game builds on.
│   │   ├── config.js           Every tuning number in one place: speeds, hearts, timings, the 10
│   │   │                       levels (size, seed, keys, zombies), the colour themes and their
│   │   │                       hazards, the final level's section layout, and the story text.
│   │   ├── storage.js          Saving to the browser: unlocked levels, whether the story was seen,
│   │   │                       and each level's top-5 best times.
│   │   ├── audio.js            Chiptune sound effects and music generated live with WebAudio,
│   │   │                       including the tempo speed-up and the shark chase song.
│   │   ├── input.js            Keyboard, mouse/touch, gamepad and the touch controls, turned into
│   │   │                       actions such as "up", "confirm" or "pause". Also picks keyboard or
│   │   │                       touch wording for on-screen hints.
│   │   ├── touch.js            The see-through on-screen movement pad and USE / HIDE / pause
│   │   │                       buttons shown on phones and tablets during a level.
│   │   └── settings.js         The minimap, sound and CRT toggles, and the debug-mode switches
│   │                           (full light, damage, click to walk).
│   │
│   ├── world/                  The mazes and everything in them.
│   │   ├── maze.js             Seeded random numbers and the maze generator (so every player gets
│   │   │                       the same mazes), including shaped mazes for the final level.
│   │   ├── level.js            Builds one level from its config: tile grid, themed zones, keys,
│   │   │                       hearts, exit, cure, doors and switches, wind jets and decorations,
│   │   │                       plus path-finding and line-of-sight checks.
│   │   ├── entities.js         Things that move: the player (including debug click-to-walk),
│   │   │                       zombies, the shark, ice and electric shots, and particle effects.
│   │   └── hazards.js          Level dangers (falling rocks, quicksand, lightning, fires) and the
│   │                           drifting background particles that give each theme its mood.
│   │
│   ├── gfx/                    Drawing.
│   │   ├── font.js             The hand-made 5x7 pixel font: draws text and wraps it to a width.
│   │   ├── sprites.js          All the pixel art, written as text grids and turned into images at
│   │   │                       start: player, themed zombies, people, shark, walls and floors for
│   │   │                       every theme, hazards, decorations and icons.
│   │   ├── lighting.js         The flashlight: which tiles you can see, shadows from walls, extra
│   │   │                       light from fires and lightning, and the dithered darkness.
│   │   └── hud.js              On-screen info: hearts, keys and timer bar, minimap, edge arrows and
│   │                           the invisibility meter.
│   │
│   ├── scenes/                 Each screen of the game is a "scene" with update() and draw().
│   │   ├── play.js             The game itself: one attempt at a level, movement, hazards, damage,
│   │   │                       pickups, the shark, switches, the pause menu and drawing the maze.
│   │   ├── menus.js            The title screen (pixel fade-in, theme parade), story, settings, debug.
│   │   └── levels.js           Level select, the How to Play briefing before each level, Game Over,
│   │                           and the results screen with initials entry and best times.
│   │
│   └── main.js                 Starts everything: scales the canvas to the screen, runs the game at a
│                               fixed 60 updates a second, switches scenes, and shows the touch
│                               controls only while a level is being played.
│
└── tools/
    └── make-icons.py           Redraws the icons in assets/icons/ (python3 tools/make-icons.py).
                                Not used by the game itself.
```

### Notes for tinkering

- **Levels are generated from a fixed seed** in `LEVELS` (`js/core/config.js`), so everyone plays the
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
