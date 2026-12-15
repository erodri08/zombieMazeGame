'use strict';
// =============================================================================
//  Player settings, shared by the Settings screen, the pause menu and the
//  keyboard shortcuts (M, N, C). Map, sound and CRT are remembered between
//  visits; easy mode is not, so a testing toggle can't stay on by accident.
// =============================================================================
const Settings = (() => {
  const KEY = 'zombieMaze.settings.v1';
  const SAVED = ['map', 'sound', 'crt'];

  // Menu order and labels. `easy` is a TEMP testing aid: the whole maze is
  // lit and you can't be hurt; runs that use it don't go on the score table.
  const OPTIONS = [
    { key: 'map',   label: 'MINIMAP' },
    { key: 'sound', label: 'SOUND' },
    { key: 'crt',   label: 'CRT FILTER' },
    { key: 'easy',  label: 'EASY MODE' },
  ];

  const values = { map: true, sound: true, crt: true, easy: false };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const k of SAVED) if (typeof saved[k] === 'boolean') values[k] = saved[k];
  } catch { /* storage blocked: use defaults */ }

  const listeners = [];

  function save() {
    const out = {};
    for (const k of SAVED) out[k] = values[k];
    try { localStorage.setItem(KEY, JSON.stringify(out)); } catch { /* ignore */ }
  }

  function set(key, value) {
    values[key] = value;
    save();
    listeners.forEach((fn) => fn(key, value));
  }

  return {
    OPTIONS,
    get: (key) => values[key],
    set,
    toggle: (key) => set(key, !values[key]),
    /** Menu labels for the toggles, e.g. "SOUND: ON". */
    labels: () => OPTIONS.map((o) => `${o.label}: ${values[o.key] ? 'ON' : 'OFF'}`),
    /** Call fn(key, value) on every change, and once now for each setting. */
    onChange(fn) {
      listeners.push(fn);
      for (const k of Object.keys(values)) fn(k, values[k]);
    },
  };
})();
