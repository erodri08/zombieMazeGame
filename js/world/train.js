'use strict';
// =============================================================================
//  The city train. It runs back and forth along the level's track (see
//  Level.layTrack), passing through any tunnels, with a pause between trips.
//  Being hit by the front hurts. Walking into its side puts you aboard, in the
//  last carriage, until you hop off or the line ends.
// =============================================================================
class Train {
  constructor(track) {
    this.track = track;
    this.left = track.x0 * TILE;
    this.right = (track.x1 + 1) * TILE;
    this.y = tileCentre(track.y);
    this.length = TRAIN_CARS * 32;
    this.dir = 1;
    this.front = this.left;
    this.wait = TRAIN_WAIT; // frames until the next trip; 0 while it's running
    this.bumped = false;    // it has just hit you: you can't board until it has gone by
    this.noBoarding = 0;    // frames after hopping off
  }

  get running() { return this.wait === 0; }
  /** The track lights flash while it's running or about to. */
  get signals() { return this.wait < TRAIN_WARN; }
  get lo() { return this.dir > 0 ? this.front - this.length : this.front; }
  get hi() { return this.dir > 0 ? this.front : this.front + this.length; }
  /** Where a passenger sits: near the back. */
  get seatX() { return this.front - this.dir * (this.length - 12); }
  /** Just behind the back of the train, where you land when you hop off. */
  get behindX() { return this.front - this.dir * (this.length + 9); }
  /** Has the passenger reached the end of the line? */
  get lastStop() { return this.dir > 0 ? this.seatX >= this.right - TILE : this.seatX <= this.left + TILE; }

  /** Returns 'soon' when the signals start, 'depart' when it sets off, or null. */
  update() {
    if (this.noBoarding > 0) this.noBoarding--;
    if (this.wait > 0) {
      this.wait--;
      return this.wait === TRAIN_WARN ? 'soon' : this.wait === 0 ? 'depart' : null;
    }
    this.front += this.dir * TRAIN_SPEED;
    const gone = this.dir > 0 ? this.lo > this.right : this.hi < this.left;
    if (gone) { // turn round for the next trip
      this.dir = -this.dir;
      this.front = this.dir > 0 ? this.left : this.right;
      this.wait = TRAIN_WAIT;
    }
    return null;
  }

  touches(p) {
    return this.running && Math.abs(p.y - this.y) < 11 && p.x + PLAYER_HALF > this.lo && p.x - PLAYER_HALF < this.hi;
  }
  /** Is this point right at the front of the train? */
  hitsHeadOn(p) { return (this.dir > 0 ? this.hi - p.x : p.x - this.lo) < 9; }

  draw(ctx, camX, camY, passenger, frame) {
    const y = Math.round(this.y - camY);
    // Signal lamps beside the track.
    if (this.signals) {
      ctx.fillStyle = (frame >> 3) % 2 ? '#ff3a6a' : '#5a1a30';
      for (const [a, b] of this.track.spans) for (let tx = a; tx <= b; tx += 4) ctx.fillRect(Math.round(tx * TILE + 7 - camX), y - 8, 2, 2);
    }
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
}
