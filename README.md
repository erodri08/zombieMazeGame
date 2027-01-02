# Apocalypse Labyrinth

Play the game at: https://erodri08.github.io/zombieMazeGame/

**Created by Ethan Rodrigues**

A retro, 8-bit style maze game. A disease has turned the world into zombies, and only you are immune. Fight through fifteen themed mazes, collect the fourteen pieces of the cure, put them together and heal everyone.


---

## How to Run

**Easiest:** double-click `index.html`.

**Or** in the project folder: 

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
| E | Use what's next to you: switches, hopping off the train, the note and machine in the lab |
| Shift / X | Turn invisible for 3 seconds (recharges in 1 minute, a little faster each level and much faster from level 6 on) |
| Esc / P | Pause (or click the II button in the status bar) |
| M | Toggle minimap |
| N | Toggle sound |

Every menu and setting can also be clicked with the mouse, and switches can be clicked too. Gamepads
work: d-pad or left stick to move, A to confirm, X to turn invisible, Start to pause.

### Phones and tablets

Hold the phone sideways (upright shows a reminder to turn it). Menus are all tap-to-choose. While
you play, see-through controls sit over the corners of the screen:

- **Movement pad** (bottom left): drag your thumb toward any arrow; diagonals work too, and pushing
  diagonally against a wall slides you along it at full speed.
- **USE** does what E does (switches, the train, the lab), **HIDE** turns you invisible, and **II** pauses.

The game fills as much of the window as it can while keeping its 16:9 shape, so there are never
black bars on more than one pair of sides.

### Levels

**Play** opens the level select: one level per screen, browsed with the arrows (keys or the on-screen
buttons). Beating a level unlocks the next, and any beaten level can be replayed for a better time.
The first time you play a level, a short How to Play screen shows its goal, controls and dangers, with
what's new marked. It's always available from the pause menu.

In levels 1–14, collect every **key** to open the exit. Levels grow until level 7, and
stay large after that. You wear a different outfit in each one.

| # | Level | Theme | Special danger |
|---|-------|-------|----------------|
| 1 | The Garden | grass | zombies only |
| 2 | Deserted | sand | quicksand: the ground darkens, then swallows a heart |
| 3 | The Mudflat | mud | falling mud-brown rocks |
| 4 | Sunset Beach | sunset beach | falling coconuts; you start with a wide view, but the sun sets over 3 minutes and you see less and less |
| 5 | Caving In | cave | falling rocks |
| 6 | Drowned | underwater | a zombie shark hunts you for 15 s every 2 minutes |
| 7 | Rainforest | jungle | quicksand (dark mud on the grass); a giant snake hunts you like the shark; a rainstorm every 45 s lasts 15 s and slows you down (never while the snake is around) |
| 8 | Frosty | ice | falling ice; zombies throw ice (1/4 heart, every ~2 s; see below) |
| 9 | Volcanic | fire | burning rocks; fires flare up for 8 s, hurt you and light the area; zombies throw fireballs |
| 10 | Haunted Castle | haunted castle | ghosts that sometimes drift through walls; falling grey blocks; the bloodman hunts you with a knife for 9 s every 2 minutes; hauntings put out your flashlight for 6 s (never while the bloodman is around) |
| 11 | Neon City | neon city | falling rocks; zombies throw rocks; a train (see below) |
| 12 | In the Clouds | wind | wind jets blow you over a wall into another part of the maze (each blows for 5–12 s, then rests for 2–6 s, at random); one walled-off area, with a key and a heart, can only be reached and left by jet; zombies throw stones from a little farther, but less often (~4 s); the wind shifts falling rocks by up to a tile before they land; every 45 s a windstorm builds up for 3.5 s, then blows for 2 s (1 heart) unless you're under a shelter (the blue roofs, which also keep off rocks) |
| 13 | Electric | electric | lightning strikes (they light the area), zombies zap you, locked doors that shock you (1 heart) until you flip their switch (always on the maze's outer wall); once a minute the floor charges for 3 s, then shocks for 1 s (1 heart) unless you're on a safe mat (the green-rimmed squares) |
| 14 | Extra-Terrestrial | space | asteroids sweep straight across from the top, bottom, left or right, and every 75 s a meteor shower brings many more for 6 s, anywhere on the screen (never while the alien is around); eclipses put out your flashlight, the minimap and the places you've been for 10 s (never during a meteor shower or while the alien is around); black holes open around you; an alien saucer hunts you like the shark; zombies shoot lasers; portals (8 s open, 4 s shut) in about 60% of the dead ends link far-apart places, and one pair is the only way to a hidden key |
| 15 | Abandoned Laboratory | all of them | see below |

**The train** (level 11) crosses the map in alternate directions. Each red lamp along the
track flashes from 2 seconds before it gets there, with warning beeps if you're on the track or
within 2 tiles of it. The train itself sounds louder the closer it is. Its front costs a heart,
but walk into its side and you're aboard. It goes through tunnels to a hidden station with a key and a heart that
you can only reach and leave by train. Press up, down or E (USE on
phones) to hop off anywhere outside a tunnel. At the end of the line you're put off.

**The final level** is a winding chain of tunnels through a section of every theme, each with its own
hazards and zombies, which stay in their section. The room with the cure machine, at the far end, is locked until you've found
the key hidden in each of the fifteen sections before it. The sun doesn't set in its beach section. In the wind section only a wind jet takes
you on to the second half, and in the electric section a door opens only once you've flipped its switch.
In the space section only a portal crosses to the far side, where there's a key, one zombie and the way to the lab.
The lab is a maze too, with the last key and two zombie scientists.

With every key, unlock the door to the machine's room. The lab's zombies follow you in, so shut the electric door with the switch beside
it, read the note on the table, load the fourteen pieces into the machine and start it. It needs 15
seconds with the door shut. Once you have the cure, zombies can't hurt you, they run away and can
cross sections, and touching one heals it. They turn back into people dressed for their section, and the first
in each is its scientist. Heal everyone to win.

### The story

After each of levels 1–14 a short cutscene shows the scientist who worked there, their note, and the
piece of the cure they left behind. The last level is
the abandoned laboratory at the World Government's offices, where the cure machine is. The words are all in `js/data/story.js`
(notes too long for one page carry on to the next). Esc skips a cutscene.

**Story** on the title screen replays the opening and any cutscene you've unlocked by beating its level,
including the ending. Replays play that level's own song.

### Hazards and help

- Zombies cost a heart on contact. They stop for a moment at each corner before turning it, so you can see them coming. In later levels they chase you if they see you up close.
- Wandering zombies that pass a dead end go in about half the time, or whenever they see you in one. They start spread out and steer
  away from each other, so you rarely meet two at once.
- Zombies that **throw things** do it when they can see you from 2 to 5 tiles away. Any closer and they stop
  throwing and come for you.
- A **shadow with a "!"** means something is about to land there. Move! Rocks, quicksand, lightning and black
  holes come one or two at a time (rarely three), at random distances around you: 1 in 4 right on you, the rest up to 6 steps away.
- **Keys** are mostly hidden in dead ends, in the most winding ones each maze has.
- **Hearts** are spread evenly through every level (more from level 5 on, and more again from level 10). Grab one at full health for a
  bonus heart beyond the usual five.
- **Cornered?** Turn invisible. Zombies lose track of you: they stand still with a "?" over their heads
  and stop throwing things. It lasts 3 seconds, then takes a minute to recharge on level 1, down to
  26.5 seconds on the final level (see the meter in the top-left).
- Zombies you can't see directly still show faintly in parts of the maze you've walked through.
- The minimap, meters and messages are slightly see-through, so you can spot keys behind them.
- The **minimap** fills in only where you've actually walked. **Arrows** at the edge of the screen
  point to the open exit, an open door, or the nearest zombie still to heal. Once the exit is in
  view, its arrow sits on the doorway, even in the dark.
- Out of hearts? **Continue** picks up right where you fell, for a 30-second time penalty.

### Best times

Each level has its own top-5 table of best times (saved in your own browser), shown when you finish the level. Enter your
initials if you made the board (phones and tablets get an on-screen keyboard); the last ones you used are
filled in for you.

### Settings and pausing

- **Settings** on the title screen turns sound on or off, which is remembered between visits.
  The **pause menu** has those plus the minimap, which starts ON in every level (M hides it).
- **Restart game** (in Settings) erases everything saved, after asking if you're sure: progress, best times,
  initials, settings, and which How to Play screens you've seen.
- Pause with Esc / P or the small **II button** in the status bar. Every option is clickable, and
  **Back to home** returns to the title screen.
- **Debug** (in Settings) is a testing aid. Its screen has five options, also in the pause menu
  during a debug run:
  - **Full light:** light the whole maze instead of just the flashlight (default ON).
  - **Damage:** whether anything can hurt you (default OFF).
  - **Click to walk:** click anywhere in the maze to walk there (default ON).
  - **Doors open:** every door and the exit are open and every key counts as collected (default OFF).
    The lab's door can still be shut to make the cure. Switched off mid-level, doors already open stay
    open until you restart the level.
  - **Player speed:** 1x, 1.5x, 2x or 3x (default 1x).

  **Choose level** then opens the level select with every level unlocked. Debug times aren't
  saved and don't unlock levels. Going back to the title screen leaves debug mode.

---

## Hosting on GitHub Pages

The game is a plain static site with relative paths, so it works on GitHub Pages as-is: push the repo,
then under **Settings → Pages** choose "Deploy from a branch", pick `main` and the `/ (root)` folder.

---

## File Tree

There are no libraries or build step: the game is plain JavaScript drawn onto one small canvas,
and its art, font and sound effects are generated in code. The only other files are the site icons
and the songs.

```
zombieMazeGame/
├── index.html                  The page: the game canvas, mobile settings (no zooming, full screen
│                               from the home screen), the site icons, and the <script> tags. Scripts
│                               share globals, so their order matters: each file only uses ones above it.
├── README.md                   This file.
├── .gitignore                  Files git should skip (macOS .DS_Store, logs, local tool settings).
│
├── assets/
│   ├── icons/                  The green zombie head shown in the browser tab and on phone home screens.
│   │   ├── favicon.svg         Browser tab icon (transparent background).
│   │   ├── favicon.png         The same as a PNG, for browsers without SVG icons.
│   │   └── apple-touch-icon.png  180x180 on black, for "Add to Home Screen".
│   └── music/                  The songs, as MIDI files (see "Changing the music").
│       ├── title.mid           Title screen and menus.
│       ├── grass.mid, sand.mid ...  One per level, named after its theme (it speeds up the longer you take).
│       ├── shark.mid, snake.mid, bloodman.mid, alien.mid  While that hunter is chasing you.
│       └── heal.mid            Cutscenes, the results screen, and once you have the cure.
│
├── css/
│   └── style.css               Centres the canvas, and styles the touch controls and the
│                               "turn your phone sideways" reminder.
│
├── js/
│   ├── main.js                 Starts everything: scales the canvas to the screen, runs the game at a
│   │                           fixed 60 updates a second, switches scenes, and shows the touch
│   │                           controls only while a level is being played.
│   │
│   ├── data/                   The numbers and words to change when tinkering.
│   │   ├── config.js           Speeds, hearts, timings, damage, and the menu colours.
│   │   ├── themes.js           Each theme's colours, tile style and hazards.
│   │   ├── levels.js           The 15 levels (size, seed, keys, zombies) and the final level's sections.
│   │   └── story.js            All the story text: the opening, each scientist's note and piece of
│   │                           the cure, the machine's instructions and the ending.
│   │
│   ├── core/                   Groundwork the rest of the game builds on.
│   │   ├── util.js             Small shared helpers, including the seeded random numbers.
│   │   ├── storage.js          Saving to the browser: unlocked levels, which story and How to Play
│   │   │                       screens were seen, and each level's top-5 best times.
│   │   ├── settings.js         The minimap and sound toggles, and the debug-mode switches.
│   │   ├── input.js            Keyboard, mouse/touch, gamepad and the touch controls, turned into
│   │   │                       actions such as "up", "confirm" or "pause". Also picks keyboard or
│   │   │                       touch wording for on-screen hints.
│   │   └── touch.js            The see-through on-screen movement pad and USE / HIDE / pause
│   │                           buttons shown on phones and tablets during a level.
│   │
│   ├── audio/                  Sound and music.
│   │   ├── midi.js             Reads MIDI files: turns a song into notes for the chiptune synth.
│   │   ├── music-data.js       GENERATED copies of the songs, used only when the game is opened
│   │   │                       straight from disk. Rebuild with tools/embed-music.py.
│   │   └── audio.js            The chiptune synth (WebAudio): every sound effect, written in code,
│   │                           and the music player, including the tempo speed-up.
│   │
│   ├── art/                    The pixel art, drawn as grids of text.
│   │   ├── people.js           Zombies, walking legs, and the people you heal. Each level's zombies wear a ragged copy of their healed outfit.
│   │   ├── costumes.js         The player's outfit for each level.
│   │   ├── doctors.js          The cutscene scientists and what each one wears.
│   │   ├── hunters.js          The shark, snake, bloodman and alien saucer.
│   │   ├── items.js            Keys, hearts, the cure, falling things and status bar icons.
│   │   └── decor.js            Floor decorations and an icon for each theme.
│   │
│   ├── gfx/                    Drawing.
│   │   ├── font.js             The hand-made 5x7 pixel font: draws text and wraps it to a width.
│   │   ├── tiles.js            Floors, walls, doors, switches, the train and lab furniture, drawn by code.
│   │   ├── wall-life.js        What moves on the walls: candles, swaying flowers, glowing lava and so on.
│   │   ├── sprites.js          Turns the text art into images when the game starts.
│   │   ├── lighting.js         The flashlight: which tiles you can see, shadows from walls, extra
│   │   │                       light from fires and lightning, and the dithered darkness.
│   │   └── hud.js              On-screen info: hearts, keys and timer bar, minimap, edge arrows and
│   │                           the invisibility meter.
│   │
│   ├── world/                  The mazes and everything in them.
│   │   ├── maze.js             The maze generator, including shaped mazes for the final level.
│   │   ├── level.js            Builds one level from its config: tile grid, themed zones, keys,
│   │   │                       hearts, exit, doors and switches, wind jets, portals, the train line,
│   │   │                       the lab room, safe mats, shelters, decor, plus path-finding and line-of-sight checks.
│   │   ├── player.js           Walking, invisibility and wind flights (and debug click-to-walk).
│   │   ├── zombies.js          Zombies and ghosts, and the things some of them throw.
│   │   ├── hunters.js          How the shark, bloodman, snake and alien chase you.
│   │   ├── hazards.js          Falling rocks, quicksand, black holes, lightning, fires and asteroids.
│   │   ├── weather.js          Rainstorms, meteor showers, hauntings and eclipses.
│   │   ├── ambience.js         Drifting background particles that give each theme its mood.
│   │   ├── effects.js          Bursts of particles and floating words.
│   │   ├── train.js            The city train.
│   │   └── lab.js              The final lab: the note, the cure machine and its steps.
│   │
│   └── scenes/                 Each screen of the game is a "scene" with update() and draw().
│       ├── menu.js             Shared by the menus: lists, buttons, backgrounds and typed-out text.
│       ├── title.js            The title screen (pixel fade-in, theme parade).
│       ├── story-screens.js    The opening story, and the menu that replays cutscenes.
│       ├── settings-screens.js Settings, and the debug switches.
│       ├── level-select.js     Choosing a level.
│       ├── briefing.js         How to Play, shown the first time you play each level.
│       ├── play.js             The game itself, one attempt at a level: pickups, damage, hazards,
│       │                       hunters, portals, switches and the pause menu.
│       ├── play-view.js        Draws what play.js is doing: the maze, items, overlays and hints.
│       ├── results.js          Game Over, and the results screen with initials and best times.
│       └── cutscenes.js        The still-picture cutscenes and notes after each level, the note in
│                               the lab, and the ending.
│
└── tools/                      Helper scripts; the game itself never runs these.
    ├── embed-music.py          Copies the songs into js/audio/music-data.js after you edit them.
    └── make-icons.py           Redraws the icons in assets/icons/.
```

### Changing the music

Each song is a standard MIDI file (`.mid` or `.midi`) in `assets/music/`. Open it in any MIDI editor (GarageBand,
MuseScore, Logic, the free online [Signal](https://signal.vercel.app/edit) editor and so on), change it,
and save it back under the same name.

- **Which song plays where:** `title.mid` (menus and the opening story), `heal.mid` (cutscenes after a level, results, and once you have the cure), one chase song for
  each hunter (`shark.mid`, `snake.mid`, `bloodman.mid`, `alien.mid`: two creeping notes that close in, played on the instruments of that hunter's level), and one song
  per level, named after the level's theme. Each level's song is a little faster than the last
  and lasts at least two minutes before it repeats:

  | Level | File | Beats per minute | Sound |
  | --- | --- | --- | --- |
  | 1 The Garden | `grass.mid` | 72 | slow and a little unsure, but comfortable |
  | 2 Deserted | `sand.mid` | 88 | an old western: galloping, twangy guitar and a lonely whistle |
  | 3 The Mudflat | `mud.mid` | 96 | gooey notes that ooze up from below, with popping bubbles |
  | 4 Sunset Beach | `sunset.mid` | 118 | childish, fun sing-song, with waves breaking on the beat |
  | 5 Caving In | `stone.mid` | 120 | ringing crystals and clanging metal over a low guitar riff |
  | 6 Drowned | `water.mid` | 122 | muffled, distant and somber, with a sonar ping and rising bubbles |
  | 7 Rainforest | `jungle.mid` | 126 | bongos, a low chant and a bone flute, with the odd cricket and cicada |
  | 8 Frosty | `ice.mid` | 130 | thin, glassy and bare, with the crackle of ice |
  | 9 Volcanic | `fire.mid` | 142 | a dark, growling low trumpet and snarling trombones over electric guitars, a deep galloping bass, pounding toms and roaring flames |
  | 10 Haunted Castle | `castle.mid` | 160 | Bach's Toccata in D minor (public domain) on the organ, then new passages in its style, over heavy drums |
  | 11 Neon City | `city.mid` | 162 | racing synths and a squelchy bass, with laser blasts that fly past from ear to ear |
  | 12 In the Clouds | `wind.mid` | 164 | a weightless waltz: breathy flutes over drifting chords, with gusts of wind blowing past |
  | 13 Electric | `electric.mid` | 168 | ambient electronic synths over quick, broken drums, with a crackling Tesla coil that sings the tune |
  | 14 Extra-Terrestrial | `space.mid` | 170 | classical, like the film *2001*: Richard Strauss's sunrise fanfare, then Johann Strauss's *Blue Danube* waltz (both public domain), with new waltzes and a weightless stretch before the waltz returns |
  | 15 Abandoned Laboratory | `lab.mid` | 176 | nearly five minutes: the title and cure songs link a journey through a passage from every earlier level (the Tesla coil included), then play together at two climaxes |

- **Parts:** a word in each MIDI track's name picks its sound: **Lead** (or Melody), **Bass**, **Sub** (deep bass),
  **Pulse** (short and thin), **Reed**, **Saw** (synth), **Fuzz** (electric guitar), **Guitar** (twangy), **Goo**,
  **Deep** (underwater), **Flute**, **Glass**, **Metal** (clanging), **Bell**, **Organ**, **Far** (distant organ), **Coil** (a buzzing, crackling Tesla coil),
  **Synth** (a big, bright one), **Acid** (squelchy bass), **Laser** (a blast that falls to its note; longer notes fall slower),
  **Trumpet**, **Trombone** (low, snarling brass), **Flame** (a roar of fire, whatever the note),
  **Airy** (a breathy flute), **Float** (soft, drifting chords), **Gust** (wind that swells and blows past; low notes sound like waves),
  **Bubble**, **Frost** (cracking ice) or **Insect** (a chirp, or a cicada on long notes). How each one sounds is
  set in `PARTS` in `js/audio/audio.js`.
  - **Drums** (MIDI channel 10, or a track named Drums): kick on notes up to 36, snare/clap on 37-40,
    toms on 41, 43, 45 and 47, bongos and congas on 60-64, and hi-hat/cymbal on the rest (46 and 49 ring longer)
  - Tracks with other names: the first plays as the lead and the rest as bass.
- **Tempo:** set by the file's first tempo marking. The game also speeds a level's song up the longer you take.
- **Length:** the song loops at the end of its last bar.
- **Loudness:** note velocity 100 is the normal volume.

**After editing, run** `python3 tools/embed-music.py`. On GitHub Pages or a local server the game
reads the `.mid` files directly, so your change is heard straight away. A page opened by
double-clicking `index.html` isn't allowed to read files, so it plays the copies in
`js/audio/music-data.js`, which this command updates.

Sound effects (pickups, hits, wind and so on) are still written in code in `js/audio/audio.js`,
because they rely on pitch slides and noise that MIDI can't express well.

### Notes for tinkering

- **Levels are generated from a fixed seed** in `LEVELS` (`js/data/levels.js`), so everyone plays the
  same mazes and every one is guaranteed solvable. Change `seed`, `cols`, `rows` or `braid` to get
  a new layout. A higher `braid` means more loops and fewer dead ends, so the level is easier.
- Each level picks a theme from `THEMES` (`js/data/themes.js`), which sets its colours, zombies and hazards
  (`fall`, `shoot`, `hunter`, `rain`, `fires`, `jets`, `portals`, `meteors`, `ghost`, `blackout`, `drift`, `surge`). The final level's sections are in `FINAL_LAYOUT`.
- Difficulty: each level's zombies, how far they can see you (`aggro`), flashlight radius (`light`),
  hazard frequency (`hazardEvery`) and keys are in `levels.js`. Speeds, damage and hearts are in `config.js`.
- The game runs at a fixed 60 updates per second, whatever the monitor's refresh rate.
- Everything saved lives in the browser's `localStorage`, under names starting `zombieMaze.`.
- Open `index.html?unlock` to play any level without beating the ones before it.
- Open `index.html?debug` to expose the game as `window.zombieMaze` in the browser console.
