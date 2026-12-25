'use strict';
// Everything saved between visits, kept in the browser's localStorage: progress (levels
// unlocked, guides seen), best times, and the player's initials and settings.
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

/** Delete everything the game has ever saved. (Only its own keys: other sites on the same address share the storage.) */
function clearSaved() {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith('zombieMaze.')) localStorage.removeItem(key);
  } catch { /* storage blocked: nothing was saved */ }
}

const Progress = (() => {
  const KEY = 'zombieMaze.progress.v5';
  // finished: beat the final level. guides: the themes of levels whose HOW TO PLAY has been seen.
  const FRESH = { unlocked: 1, seenStory: false, last: 0, finished: false, guides: [] };
  const data = Object.assign({}, FRESH, loadJson(KEY, {}));
  // Open the game with ?unlock to try any level (handy for testing).
  const unlockAll = new URLSearchParams(location.search).has('unlock');

  return {
    /** How many levels can be played (1 = only the first). */
    get unlocked() { return unlockAll ? LEVELS.length : Math.min(LEVELS.length, Math.max(1, data.unlocked | 0)); },
    get seenStory() { return data.seenStory; },
    get last() { return Math.min(this.unlocked - 1, data.last | 0); },
    /** Has this level been beaten? (Its cutscene can then be replayed.) */
    beaten(index) { return index + 1 < LEVELS.length ? this.unlocked > index + 1 : unlockAll || data.finished; },
    markStorySeen() { data.seenStory = true; saveJson(KEY, data); },
    guideSeen(index) { return data.guides.includes(LEVELS[index].theme); },
    markGuideSeen(index) { data.guides = [...data.guides, LEVELS[index].theme]; saveJson(KEY, data); },
    setLast(index) { data.last = index; saveJson(KEY, data); },
    /** Beating a level unlocks the next one. */
    complete(index) {
      data.unlocked = Math.max(data.unlocked | 0, Math.min(LEVELS.length, index + 2));
      if (index === LEVELS.length - 1) data.finished = true;
      saveJson(KEY, data);
    },
    reset() { Object.assign(data, FRESH); },
  };
})();

const LevelScores = (() => {
  // Kept by theme, so times stay with their level if the order changes.
  const KEY = 'zombieMaze.levelScores.v2';
  const NAME_KEY = 'zombieMaze.name';
  const MAX = 5;
  let data = loadJson(KEY, {});

  function list(index) {
    return data[LEVELS[index].theme] || [];
  }

  /** Where a time would land (0-based), or -1 if it doesn't make the table. */
  function rankFor(index, ms) {
    const rank = list(index).filter((s) => s.ms <= ms).length;
    return rank < MAX ? rank : -1;
  }

  /** Adds the time and returns its rank. */
  function add(index, name, ms) {
    const top = [...list(index), { name, ms }].sort((a, b) => a.ms - b.ms).slice(0, MAX);
    data[LEVELS[index].theme] = top;
    saveJson(KEY, data);
    saveJson(NAME_KEY, { name });
    return top.findIndex((s) => s.name === name && s.ms === ms);
  }

  /** The initials entered last time, to start from. */
  function lastName() {
    return loadJson(NAME_KEY, {}).name || 'AAA';
  }

  return { list, rankFor, add, lastName, reset: () => { data = {}; }, best: (index) => list(index)[0] || null, MAX };
})();
