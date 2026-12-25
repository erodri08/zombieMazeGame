'use strict';
// Player settings, shared by the Settings screen, the pause menu and the
// keyboard shortcuts (M, N). Sound is remembered between visits.
// The minimap isn't: it switches back on at the start of every level.
const Settings = (() => {
  const KEY = 'zombieMaze.settings.v1';

  // Menu order and labels. `levelOnly` options appear in the pause menu but
  // not on the title's Settings screen.
  const OPTIONS = [
    { key: 'map',   label: 'MINIMAP', levelOnly: true },
    { key: 'sound', label: 'SOUND' },
  ];

  const DEFAULTS = { map: true, sound: true };
  const values = { ...DEFAULTS, ...loadJson(KEY, {}) };
  const listeners = [];

  function set(key, value) {
    values[key] = value;
    const { map, ...saved } = values;
    saveJson(KEY, saved);
    listeners.forEach((fn) => fn(key, value));
  }

  /** The options for a menu: every one in a level, or only the general ones. */
  const options = (inLevel) => OPTIONS.filter((o) => inLevel || !o.levelOnly);

  return {
    options,
    get: (key) => values[key],
    set,
    toggle: (key) => set(key, !values[key]),
    reset: () => Object.keys(DEFAULTS).forEach((k) => set(k, DEFAULTS[k])),
    /** Menu labels for the toggles, e.g. "SOUND: ON". */
    labels: (inLevel) => options(inLevel).map((o) => `${o.label}: ${values[o.key] ? 'ON' : 'OFF'}`),
    /** Call fn(key, value) on every change, and once now for each setting. */
    onChange(fn) {
      listeners.push(fn);
      for (const k of Object.keys(values)) fn(k, values[k]);
    },
  };
})();

// Debug mode (Settings > DEBUG): a testing aid. While it's on, every level is
// unlocked, and levels are played with these switches. Times from a debug run
// aren't saved and don't unlock anything. Going back to the title ends it.
const Debug = (() => {
  const OPTIONS = [
    { key: 'fullLight', label: 'FULL LIGHT' },    // light the whole maze instead of just the flashlight
    { key: 'damage',    label: 'DAMAGE' },        // OFF: nothing can hurt you
    { key: 'clickWalk', label: 'CLICK TO WALK' }, // click a spot in the maze to walk there
    { key: 'doors',     label: 'DOORS OPEN' },    // every door and the exit open, every key collected
    { key: 'speed',     label: 'PLAYER SPEED', steps: [1, 1.5, 2, 3] }, // times normal
  ];
  const values = { fullLight: true, damage: false, clickWalk: true, doors: false, speed: 1 };
  return {
    active: false,
    get: (key) => values[key],
    /** Flip a switch, or move a stepped option on to its next value. */
    toggle: (key) => {
      const { steps } = OPTIONS.find((o) => o.key === key);
      values[key] = steps ? steps[(steps.indexOf(values[key]) + 1) % steps.length] : !values[key];
    },
    options: () => OPTIONS,
    labels: () => OPTIONS.map((o) => `${o.label}: ${o.steps ? `${values[o.key]}X` : values[o.key] ? 'ON' : 'OFF'}`),
  };
})();
