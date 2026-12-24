'use strict';
// Small helpers used all over the game.

const tileCentre = (t) => t * TILE + TILE / 2;
const toTile = (px) => Math.floor(px / TILE);

/** Which picture of a walk to show at step `n`: stand, one foot, stand, the other. */
const walkFrame = (n) => [0, 1, 0, 2][Math.floor(n) & 3];
/** The direction something moving by (dx, dy) faces, or `was` if it isn't moving. */
const facingFor = (dx, dy, was) => (dx ? (dx > 0 ? 'right' : 'left') : dy ? (dy > 0 ? 'down' : 'up') : was);

/** Is point `p` (which may be null) inside rectangle `r`? */
const inRect = (r, p) => p && p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

/** The item with the lowest score; ties are broken at random. */
function minBy(list, score) {
  let best = list[0], bestScore = Infinity;
  for (const item of list) {
    const s = score(item) + Math.random() * 0.01; // random tie-break
    if (s < bestScore) { best = item; bestScore = s; }
  }
  return best;
}

/** A new off-screen canvas. */
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Small, fast, seedable PRNG (mulberry32). */
class Rng {
  constructor(seed) {
    this.state = seed >>> 0;
  }
  float() {
    let t = (this.state = (this.state + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n) { return Math.floor(this.float() * n); }
  chance(p) { return this.float() < p; }
  pick(list) { return list[this.int(list.length)]; }
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
}
