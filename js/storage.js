'use strict';
// =============================================================================
//  Saved progress (which levels are unlocked) and a best-times table for each
//  level, kept in the browser's localStorage.
// =============================================================================
function loadJson(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === 'object' ? value : fallback;
  } catch {
    return fallback;
  }
}
function saveJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
}

const Progress = (() => {
  const KEY = 'zombieMaze.progress.v2';
  const data = Object.assign({ unlocked: 1, seenStory: false, last: 0 }, loadJson(KEY, {}));
  // Open the game with ?unlock to try any level (handy for testing).
  const unlockAll = new URLSearchParams(location.search).has('unlock');

  return {
    /** How many levels can be played (1 = only the first). */
    get unlocked() { return unlockAll ? LEVELS.length : Math.min(LEVELS.length, Math.max(1, data.unlocked | 0)); },
    get seenStory() { return data.seenStory; },
    get last() { return Math.min(this.unlocked - 1, data.last | 0); },
    markStorySeen() { data.seenStory = true; saveJson(KEY, data); },
    setLast(index) { data.last = index; saveJson(KEY, data); },
    /** Beating a level unlocks the next one. */
    complete(index) {
      data.unlocked = Math.max(data.unlocked | 0, Math.min(LEVELS.length, index + 2));
      saveJson(KEY, data);
    },
  };
})();

const LevelScores = (() => {
  const KEY = 'zombieMaze.levelScores.v1';
  const MAX = 5;
  const data = loadJson(KEY, {});

  function list(index) {
    const l = data[index];
    return Array.isArray(l) ? l.filter((s) => typeof s.ms === 'number') : [];
  }

  /** Where a time would land (0-based), or -1 if it doesn't make the table. */
  function rankFor(index, ms) {
    const rank = list(index).filter((s) => s.ms <= ms).length;
    return rank < MAX ? rank : -1;
  }

  /** Adds the time and returns its rank. */
  function add(index, name, ms) {
    const l = list(index);
    l.push({ name, ms });
    l.sort((a, b) => a.ms - b.ms);
    data[index] = l.slice(0, MAX);
    saveJson(KEY, data);
    return data[index].findIndex((s) => s.name === name && s.ms === ms);
  }

  return { list, rankFor, add, best: (index) => list(index)[0] || null, MAX };
})();
