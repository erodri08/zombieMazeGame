'use strict';
// =============================================================================
//  The last room of the game: the lab, where the fourteen pieces become the cure.
//  Zombies come for you as soon as you walk in, so shut the door (its switch is
//  just inside), load the pieces into the machine, start it and wait. It only
//  runs with the door shut.
//
//  state: 'empty' -> 'loading' -> 'loaded' -> 'mixing' -> 'done'
// =============================================================================
/** Where piece `i` sits on the machine sprite: a rack of seven (four over three) each side of the tank. */
function machineSocket(i) {
  const k = i % 7;
  return { x: (i < 7 ? 1 : 35) + (k % 4) * 3, y: k < 4 ? 4 : 8, w: 2, h: 3 };
}

class CureLab {
  constructor(level) {
    this.level = level;
    this.room = level.labRoom;
    this.state = 'empty';
    this.pieces = 0;   // loaded so far
    this.t = 0;
    this.entered = false;
    this.noteRead = false;
  }

  get doorShut() { return !this.level.labDoor.open && !this.level.labDoor.keyLock; }
  get secondsLeft() { return Math.ceil((MIX_FRAMES - this.t) / 60); }

  /** Is the player standing at this piece of furniture? */
  at(p, f) { return p.ty === f.y + 1 && p.tx >= f.x && p.tx < f.x + f.w; }

  update(scene) {
    const L = this.level, p = scene.player;
    if (!this.entered && L.inLab(p.tx, p.ty)) {
      this.entered = true;
      for (const z of scene.zombies) if (L.zones[z.zone].theme === 'space') z.hunting = true;
      scene.say('THEY FOLLOWED YOU! SHUT THE DOOR WITH ITS SWITCH!', UI.red, 300);
      Sound.sfx('hunter');
    }
    if (this.at(p, this.room.table)) {
      scene.prompt = Input.say('PRESS E TO READ THE NOTE', 'TAP USE TO READ THE NOTE');
      if (Input.pressed('confirm')) {
        this.noteRead = true;
        Sound.sfx('select');
        scene.game.setScene(new NoteScene(scene.game, scene));
      }
    }
    if (this.at(p, this.room.machine)) this.useMachine(scene);

    if (this.state === 'loading' && ++this.t % LOAD_FRAMES === 0) {
      this.pieces++;
      Sound.sfx('piece');
      if (this.pieces === PIECES) this.state = 'loaded';
    }
    if (this.state === 'mixing' && this.doorShut) {
      this.t++;
      if (this.t % 45 === 0) Sound.sfx('mix');
      if (this.t % 170 === 0) { // they're at the door
        Sound.sfx('rock');
        scene.shake = Math.max(scene.shake, 6);
      }
      if (this.t >= MIX_FRAMES) {
        this.state = 'done';
        L.cure = { x: this.room.machine.x + 1, y: this.room.machine.y + 1, taken: false };
        Sound.sfx('win');
        scene.say('THE CURE IS READY! TAKE IT!', UI.green, 260);
      }
    }
  }

  useMachine(scene) {
    const press = Input.pressed('confirm');
    const ask = (keys, taps) => { scene.prompt = Input.say(`PRESS E TO ${keys}`, `TAP USE TO ${taps || keys}`); };
    if (this.state === 'empty') {
      ask('LOAD ALL FOURTEEN PIECES');
      if (press) { this.state = 'loading'; this.t = 0; }
    } else if (this.state === 'loaded') {
      if (!this.doorShut) scene.prompt = 'SHUT THE DOOR FIRST, WITH THE SWITCH BESIDE IT';
      else {
        ask('START THE MACHINE');
        if (press) { this.state = 'mixing'; this.t = 0; Sound.sfx('switch'); }
      }
    } else if (this.state === 'mixing' && !this.doorShut) scene.prompt = 'IT STOPPED! SHUT THE DOOR';
  }

  /** What the status bar should say, once the lab is open. */
  objective(p) {
    if (!this.entered) return 'GO TO THE LAB';
    if (this.state === 'done') return 'TAKE THE CURE';
    if (this.state === 'mixing') return this.doorShut ? `MIXING... ${this.secondsLeft}` : 'SHUT THE DOOR!';
    if (this.state === 'loading') return `PIECES ${this.pieces}/${PIECES}`;
    if (!this.doorShut && this.level.inLab(p.tx, p.ty)) return 'SHUT THE DOOR';
    if (this.state === 'loaded') return 'START THE MACHINE';
    return this.noteRead ? 'LOAD THE MACHINE' : 'READ THE NOTE';
  }

  /** Light in the room, for Lighting.compute. */
  get lights() {
    const m = this.room.machine, busy = this.state === 'mixing';
    return [
      { x: tileCentre(m.x + 1), y: tileCentre(m.y + 1), r: busy ? 6 + Math.sin(this.t / 6) * 0.4 : 5 },
      { x: tileCentre(this.room.table.x), y: tileCentre(this.room.table.y + 1), r: 3.5 },
    ];
  }

  draw(ctx, ox, oy, frame) {
    const s = Sprites.sheet, m = this.room.machine, tb = this.room.table;
    ctx.drawImage(s.table, tb.x * TILE - ox, tb.y * TILE - 4 - oy);
    const x = m.x * TILE - ox, y = m.y * TILE - 20 - oy;
    ctx.drawImage(s.machine, x, y);
    const notes = Object.values(NOTES);
    // The sockets light up as the pieces go in.
    for (let i = 0; i < PIECES; i++) {
      const at = machineSocket(i);
      ctx.fillStyle = i < this.pieces ? notes[i].colour : '#2a3440';
      ctx.fillRect(x + at.x, y + at.y, at.w, at.h);
    }
    // The tank fills as it mixes.
    const p = this.state === 'mixing' ? this.t / MIX_FRAMES : this.state === 'done' ? 1 : 0;
    if (p > 0) {
      const h = Math.max(1, Math.round(p * 17));
      ctx.fillStyle = this.state === 'done' ? '#7dff6a' : notes[(this.t >> 3) % notes.length].colour;
      ctx.fillRect(x + 16, y + 21 - h, 16, h);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (let k = 0; k < 4; k++) ctx.fillRect(x + 17 + ((k * 5 + (frame >> 3)) % 14), y + 21 - ((frame + k * 9) % (h + 1)), 1, 1);
    }
    ctx.fillStyle = this.state === 'done' ? UI.green : this.state === 'mixing' ? ((frame >> 3) % 2 ? UI.yellow : '#101820') : '#3a5a6a';
    ctx.fillRect(x + 38, y + 18, 5, 4);
  }
}
