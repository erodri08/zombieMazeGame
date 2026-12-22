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
  const KEY = 'zombieMaze.progress.v4';
  const FRESH = { unlocked: 1, seenStory: false, last: 0, finished: false };
  const data = Object.assign({}, FRESH, loadJson(KEY, null) || fromOld());
  // `finished` came later: a saved time on the final level means it has been beaten.
  if (!('finished' in loadJson(KEY, {}))) data.finished = !!(loadJson('zombieMaze.levelScores.v2', {}).lab || []).length;

  /** Progress saved before the beach and castle were added (v3), or before the jungle, city and space (v2). */
  function fromOld() {
    const order = ['grass', 'sand', 'mud', 'stone', 'water', 'ice', 'fire', 'jungle', 'city', 'wind', 'electric', 'space', 'lab'];
    const at = (i) => Math.max(0, Math.min(order.length - 1, i | 0));
    const now = (i) => LEVELS.findIndex((l) => l.theme === order[at(i)]);
    // Far enough to keep every level they had, though the order has changed.
    const reached = (count) => Math.max(...order.slice(0, at(count - 1) + 1).map((_, i) => now(i))) + 1;
    const v3 = loadJson('zombieMaze.progress.v3', null);
    if (v3) return { unlocked: reached(v3.unlocked | 0), last: now(v3.last), seenStory: !!v3.seenStory };
    return { unlocked: reached(Math.min(8, loadJson('zombieMaze.progress.v2', {}).unlocked | 0)) };
  }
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
    setLast(index) { data.last = index; saveJson(KEY, data); },
    /** Beating a level unlocks the next one. */
    complete(index) {
      data.unlocked = Math.max(data.unlocked | 0, Math.min(LEVELS.length, index + 2));
      if (index === LEVELS.length - 1) data.finished = true;
      saveJson(KEY, data);
    },
    /** RESTART GAME: back to the first level. Best times are kept. */
    reset() { Object.assign(data, FRESH); saveJson(KEY, data); },
  };
})();

const LevelScores = (() => {
  // Kept by theme, so times stay with their level if the order changes.
  const KEY = 'zombieMaze.levelScores.v2';
  const MAX = 5;
  const data = loadJson(KEY, null) || fromV1();

  /** Times saved when levels were numbered (the final level has changed too much to keep its times). */
  function fromV1() {
    const old = loadJson('zombieMaze.levelScores.v1', {}), out = {};
    ['grass', 'sand', 'mud', 'stone', 'water', 'ice', 'fire', 'wind', 'electric'].forEach((theme, i) => { if (old[i]) out[theme] = old[i]; });
    return out;
  }

  function list(index) {
    const l = data[LEVELS[index].theme];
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
    const top = (data[LEVELS[index].theme] = l.slice(0, MAX));
    saveJson(KEY, data);
    return top.findIndex((s) => s.name === name && s.ms === ms);
  }

  return { list, rankFor, add, best: (index) => list(index)[0] || null, MAX };
})();
