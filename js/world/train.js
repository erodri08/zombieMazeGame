'use strict';
// The city train. It runs back and forth along the level's track (see
// Level.layTrack), passing through any tunnels, with a pause between trips.
// Being hit by the front hurts. Walking into its side puts you aboard, in the
// last carriage, until you hop off or the line ends.
class Train {
  constructor(track) {
    this.track = track;
    this.left = track.x0 * TILE;
    this.right = (track.x1 + 1) * TILE;
    this.y = tileCentre(track.y);
    this.length = TRAIN_CARS * 32;
    this.lamps = []; // the tiles along the track with a lamp on each side
    for (const [a, b] of track.spans) for (let tx = a; tx <= b; tx += 2) this.lamps.push(tx);
    this.dir = 1;
    this.front = this.left;
    this.wait = TRAIN_WAIT; // frames until the next trip; 0 while it's running
    this.trip = 0;          // frames it has been running
    this.bumped = false;    // it has just hit you: you can't board until it has gone by
    this.noBoarding = 0;    // frames after hopping off
  }

  get running() { return this.wait === 0; }
  /** Should a lamp at `x` be flashing? From just before the train gets there until its back has gone by. */
  nearing(x) {
    const ahead = (x - this.front) * this.dir;
    return ahead > -this.length && this.wait + ahead / TRAIN_SPEED < TRAIN_WARN;
  }
  /** Is it heading for you, with the lamps beside you already flashing? */
  warns(p) {
    // The nearest lamp or, halfway between two, the one the train gets to first.
    const lamp = minBy(this.lamps, (tx) => Math.abs(tx - p.tx) + this.dir * tx / 10);
    if (Math.abs(lamp - p.tx) > TRAIN_BELL || Math.abs(this.track.y - p.ty) > TRAIN_BELL) return false;
    return this.nearing(tileCentre(lamp)) && (p.x - this.front) * this.dir > 0;
  }
  /** How loud it is from where you are, 0 to 1. Before a trip, it's at the end it will come from. */
  loudnessAt(p) {
    const within = (x) => Math.max(this.left, Math.min(this.right, x));
    const dx = Math.max(within(this.lo) - p.x, p.x - within(this.hi), 0);
    const away = Math.hypot(dx, p.y - this.y) / TILE;
    return Math.max(0, Math.min(1, (TRAIN_HEARD - away) / (TRAIN_HEARD - TRAIN_LOUD))) ** 2;
  }
  get lo() { return this.dir > 0 ? this.front - this.length : this.front; }
  get hi() { return this.dir > 0 ? this.front : this.front + this.length; }
  /** Where a passenger sits: near the back. */
  get seatX() { return this.front - this.dir * (this.length - 12); }
  /** Just behind the back of the train, where you land when you hop off. */
  get behindX() { return this.front - this.dir * (this.length + 9); }
  /** Has the passenger reached the end of the line? */
  get lastStop() { return this.dir > 0 ? this.seatX >= this.right - TILE : this.seatX <= this.left + TILE; }

  /** Returns 'train' when it sets off, 'chug' as it runs, or null. */
  update() {
    if (this.noBoarding > 0) this.noBoarding--;
    if (this.wait > 0) {
      this.wait--;
      this.trip = 0;
      return this.wait === 0 ? 'train' : null;
    }
    this.front += this.dir * TRAIN_SPEED;
    const gone = this.dir > 0 ? this.lo > this.right : this.hi < this.left;
    if (gone) { // turn round for the next trip
      this.dir = -this.dir;
      this.front = this.dir > 0 ? this.left : this.right;
      this.wait = TRAIN_WAIT;
      return null;
    }
    return ++this.trip % TRAIN_CHUG === 0 ? 'chug' : null;
  }

  touches(p) {
    return this.running && Math.abs(p.y - this.y) < 11 && p.x + PLAYER_HALF > this.lo && p.x - PLAYER_HALF < this.hi;
  }
  /** Is this point right at the front of the train? */
  hitsHeadOn(p) { return (this.dir > 0 ? this.hi - p.x : p.x - this.lo) < 9; }

  draw(ctx, camX, camY, passenger) {
    const y = Math.round(this.y - camY);
    if (!this.running) return;
    const x = Math.round(this.lo - camX);
    ctx.save();
    ctx.beginPath(); // only where the track is open: tunnels hide it
    for (const [a, b] of this.track.spans) ctx.rect(a * TILE - camX, y - 12, (b - a + 1) * TILE, 24);
    ctx.clip();
    ctx.drawImage(Sprites.sheet.train[this.dir > 0 ? 'right' : 'left'], x, y - 9);
    if (passenger) { // you, looking out of the back window
      const sx = Math.round(this.seatX - camX);
      ctx.drawImage(Sprites.sheet.players[passenger.costume][this.dir > 0 ? 'right' : 'left'][0], 3, 0, 10, 8, sx - 5, y - 7, 10, 8);
    }
    ctx.restore();
  }

  /**
   * Lamps on both sides of the track: dark until the train is nearly there, then flashing red in turn.
   * Drawn in two goes: first the ones in full light, on the ground under everyone. Then, over the
   * darkness (`overDark`), the rest, so they shine in the dark; unlit ones only show where you can see.
   */
  drawLamps(ctx, camX, camY, frame, lighting, overDark) {
    const y = Math.round(this.y - camY);
    for (const tx of this.lamps) {
      const near = this.nearing(tileCentre(tx)), shade = lighting.shadeAt(tx, this.track.y);
      if (overDark !== shade > 0 || (!near && shade > 3)) continue;
      const lit = near && ((frame >> 3) + (tx >> 1)) % 2 === 0;
      const x = Math.round(tileCentre(tx) - camX);
      for (const ly of [y - 9, y + 8]) {
        if (lit) {
          ctx.fillStyle = 'rgba(255,40,80,0.35)'; // glow
          ctx.fillRect(x - 4, ly - 3, 8, 8);
        }
        ctx.fillStyle = UI.black;
        ctx.fillRect(x - 2, ly - 1, 4, 4);
        ctx.fillStyle = lit ? '#ff5a7a' : '#5a1a30';
        ctx.fillRect(x - 1, ly, 2, 2);
      }
    }
  }
}
