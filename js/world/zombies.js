'use strict';
// Zombies, the ghosts among them, and the things some of them throw.

const ZOMBIE_STEP = 7; // pixels it shuffles between one picture of its walk and the next

class Zombie {
  /**
   * Zombies move tile-to-tile like arcade ghosts: walk to the centre of the
   * next tile, then pick a new direction (never reversing unless stuck, or
   * to keep out of a dead end).
   * Until the cure is found each one stays inside its own zone.
   */
  constructor(spawn, index, level) {
    this.moveTo(spawn.x, spawn.y);
    this.index = index;
    this.zone = spawn.zone;
    this.theme = level.zones[spawn.zone].theme;
    this.shoots = THEMES[this.theme].shoot; // what it throws: a key of SHOTS
    this.reload = this.shoots ? 60 + Math.floor(Math.random() * SHOTS[this.shoots].reload) : 0;
    this.chaser = !!spawn.chaser; // it follows you into the final lab...
    this.hunting = false; // ...from the moment you walk in
    this.ghost = !!THEMES[this.theme].ghost;
    this.phasing = false; // a ghost on its way through a wall
    this.pause = 0; // frames left standing at a corner, looking the way it's about to go
    this.confused = false; // standing still, puzzled, while you're invisible
    this.speed = level.cfg.zombieSpeed;
    this.aggroRange = level.cfg.aggro;
    this.alerted = false;
    this.facing = ['down', 'left', 'right'][Math.floor(Math.random() * 3)];
    this.walkTime = Math.floor(Math.random() * 32);
    this.walked = this.walkTime; // pixels: its feet keep pace with the ground
    this.state = 'zombie'; // 'zombie' -> 'human' -> 'gone'
    this.timer = 0;
    this.person = level.zombieSpawns.filter((s) => s.zone === spawn.zone).indexOf(spawn); // who it is once healed
  }

  get isZombie() { return this.state === 'zombie'; }

  moveTo(tx, ty) {
    this.x = tileCentre(tx);
    this.y = tileCentre(ty);
    this.tx = tx;
    this.ty = ty;
    this.dir = null;
    this.pause = 0;
  }

  heal() {
    this.state = 'human';
    this.timer = 90;
  }

  update(level, player, world) {
    if (this.state === 'human') {
      if (--this.timer <= 0) this.state = 'gone';
      return;
    }
    // You've vanished: stop dead and look puzzled until you reappear.
    this.confused = player.hidden && !world.hasCure;
    if (this.confused) return;
    if (this.reload > 0) this.reload--;
    if (this.pause > 0) { this.pause--; this.walkTime++; return; }
    const speed = this.speed * (world.hasCure ? 0.85 : this.alerted ? 1.3 : 1);
    const goalX = tileCentre(this.tx), goalY = tileCentre(this.ty);
    const dx = goalX - this.x, dy = goalY - this.y;
    if (Math.abs(dx) + Math.abs(dy) <= speed) {
      this.x = goalX;
      this.y = goalY;
      this.chooseNext(level, player, world);
    } else {
      this.x += Math.sign(dx) * Math.min(Math.abs(dx), speed);
      this.y += Math.sign(dy) * Math.min(Math.abs(dy), speed);
      this.facing = facingFor(dx, dy, this.facing);
      this.walked += speed;
    }
    this.walkTime++;
  }

  chooseNext(level, player, world) {
    const lock = world.hasCure || this.hunting ? -1 : this.zone;
    const arriving = !this.dir || this.phasing; // just put here, or just through a wall
    this.phasing = false;
    if (this.ghost && !world.hasCure && Math.random() < GHOST_CHANCE && this.throughWall(level, lock)) return;
    // They know better than to wander onto the train line.
    const open = (x, y) => !level.blocksZombie(x, y, lock) && !level.trackAt(x, y);
    const exits = DIRS.filter((d) => open(this.tx + d.x, this.ty + d.y));
    let options = exits;
    if (options.length === 0) return;
    const ptx = player.tx, pty = player.ty;
    const dist = Math.abs(ptx - this.tx) + Math.abs(pty - this.ty);
    // With the cure in your hands, zombies run from you instead.
    const fleeing = world.hasCure && dist <= FLEE_TILES;
    const trail = this.hunting && !world.hasCure && world.huntField;
    const at = (d) => trail[(this.ty + d.y) * level.w + this.tx + d.x];
    const onTrail = trail ? options.filter((d) => at(d) >= 0) : [];
    // Normally zombies never turn back; a fleeing or hunting one may.
    if (this.dir && options.length > 1 && !fleeing && !onTrail.length) {
      options = options.filter((d) => !(d.x === -this.dir.x && d.y === -this.dir.y));
    }

    const seesYou = !player.hidden && level.lineOfSight(this.tx, this.ty, ptx, pty);
    this.alerted = !world.hasCure && this.aggroRange > 0 && dist <= this.aggroRange && seesYou;

    let choice;
    if (fleeing) choice = minBy(options, (d) => -Math.hypot(this.tx + d.x - ptx, this.ty + d.y - pty));
    else if (onTrail.length) choice = minBy(onTrail, at);
    else if (this.alerted) choice = minBy(options, (d) => Math.hypot(this.tx + d.x - ptx, this.ty + d.y - pty));
    else {
      // Wandering. At a junction with a dead end, it's down to chance whether to go in; if
      // not, and there's no other way on, turn back.
      if (arriving || exits.length > 2) {
        const through = (d) => !this.corridor(d, open, seesYou ? player : null).deadEnd;
        const ways = options.filter(through), deadEnds = options.filter((d) => !ways.includes(d));
        if (deadEnds.length && Math.random() < DEAD_END_CHANCE) options = deadEnds;
        else options = ways.length ? ways : exits.filter(through);
        if (!options.length) options = exits; // nothing but dead ends here
      }
      // Of the ways left, take the one that leads furthest from the other zombies.
      choice = options.length === 1 ? options[0] : minBy(options, (d) => this.crowding(this.corridor(d, open), world.zombies));
    }
    const turning = this.dir && !arriving && this.dir.x * choice.x + this.dir.y * choice.y === 0;
    if (turning && !world.hasCure) {
      this.pause = CORNER_PAUSE;
      this.facing = facingFor(choice.x, choice.y, this.facing);
    }
    this.dir = choice;
    this.tx += choice.x;
    this.ty += choice.y;
  }

  /** Where the corridor that way comes out: {x, y, deadEnd}. With `prey` in it, it doesn't count as a dead end. */
  corridor(dir, open, prey) {
    let x = this.tx + dir.x, y = this.ty + dir.y, d = dir;
    while (x !== this.tx || y !== this.ty) { // (a loop comes back round to here)
      if (prey && prey.tx === x && prey.ty === y) break;
      const on = DIRS.filter((n) => !(n.x === -d.x && n.y === -d.y) && open(x + n.x, y + n.y));
      if (on.length !== 1) return { x, y, deadEnd: on.length === 0 };
      d = on[0];
      x += d.x;
      y += d.y;
    }
    return { x, y, deadEnd: false };
  }

  /** How close the other zombies are to a place: 0 if none is within ZOMBIE_SPACE, more the nearer they are. */
  crowding(place, zombies) {
    let sum = 0;
    for (const z of zombies) {
      if (z !== this && z.isZombie) sum += Math.max(0, 1 - Math.hypot(z.tx - place.x, z.ty - place.y) / ZOMBIE_SPACE);
    }
    return sum;
  }

  /** Ghosts: drift through a wall to the corridor on its other side, if there is one. */
  throughWall(level, lock) {
    const ways = DIRS.filter((d) => {
      const x = this.tx + 2 * d.x, y = this.ty + 2 * d.y;
      return level.inBounds(x, y) && level.isWallTile(this.tx + d.x, this.ty + d.y) && !level.blocksZombie(x, y, lock) && !level.trackAt(x, y);
    });
    if (!ways.length) return false;
    this.dir = ways[Math.floor(Math.random() * ways.length)];
    this.tx += 2 * this.dir.x;
    this.ty += 2 * this.dir.y;
    this.phasing = true;
    return true;
  }

  /** Some themes' zombies throw things when they see you, but not once they're close: then they go for you. */
  wantsToShoot(level, player) {
    if (!this.shoots || !this.isZombie || this.reload > 0 || this.confused) return false;
    const away = Math.hypot(player.x - this.x, player.y - this.y) / TILE;
    if (away < SHOT_MIN_TILES || away > SHOTS[this.shoots].range) return false;
    return level.lineOfSight(toTile(this.x), toTile(this.y), player.tx, player.ty);
  }

  draw(ctx, camX, camY) {
    let img;
    let hop = 0;
    if (this.state === 'human') {
      const people = Sprites.sheet.healed[this.theme];
      img = people[this.person % people.length];
      hop = Math.abs(Math.sin(this.timer * 0.25)) * 4;
      ctx.globalAlpha = Math.min(1, this.timer / 30);
    } else {
      img = Sprites.sheet.zombies[this.theme][this.facing][this.confused || this.pause ? 0 : walkFrame(this.walked / ZOMBIE_STEP)];
      // Shooters glow just before they fire.
      if (this.shoots && this.reload < 20 && (this.reload >> 1) % 2) ctx.globalAlpha = 0.6;
      if (this.ghost) { // see-through and floating, fainter still inside a wall
        if (this.phasing) ctx.globalAlpha = 0.55;
        hop = 4 + Math.sin(this.walkTime / 12 + this.index) * 2;
        ctx.fillStyle = 'rgba(0,0,0,0.45)'; // its shadow stays on the ground
        ctx.fillRect(Math.round(this.x - camX) - 4, Math.round(this.y - camY) + 5, 8, 2);
      }
    }
    const sx = Math.round(this.x - camX), sy = Math.round(this.y - camY - hop);
    ctx.drawImage(img, sx - 8, sy - 11);
    ctx.globalAlpha = 1;
    if (this.confused) { // a bobbing "?" over its head
      PixelFont.draw(ctx, '?', sx, sy - 21 + ((this.walkTime + this.index * 7) % 40 < 20 ? 0 : -1),
        { color: UI.white, align: 'center', outline: UI.black });
    }
  }
}

class Projectile {
  constructor(x, y, targetX, targetY, kind) {
    const a = Math.atan2(targetY - y, targetX - x);
    const spec = SHOTS[kind];
    this.x = x;
    this.y = y - 4;
    this.vx = Math.cos(a) * spec.speed;
    this.vy = Math.sin(a) * spec.speed;
    this.kind = kind;
    this.life = Math.ceil((spec.range + 2) * TILE / spec.speed);
    this.dead = false;
    this.t = 0;
  }

  update(level) {
    this.x += this.vx;
    this.y += this.vy;
    this.t++;
    if (--this.life <= 0 || level.isWallTile(toTile(this.x), toTile(this.y + 4))) this.dead = true;
  }

  /** Colours for the little burst when it hits something. */
  get debris() {
    return { ice: ['#e8f8ff', '#9ad8f8'], zap: [UI.electric, UI.white], laser: ['#ff4a6a', '#ffd0d8'], fireball: ['#ffd040', '#ff6a20'], stone: ['#b0b8bc', '#6a7478'], rubble: ['#b0a8c0', '#5a5468'] }[this.kind];
  }

  draw(ctx, camX, camY) {
    const sx = Math.round(this.x - camX), sy = Math.round(this.y - camY);
    const back = (n) => [sx - Math.round(this.vx * n), sy - Math.round(this.vy * n)];
    if (this.kind === 'ice') {
      ctx.fillStyle = '#5a9ac0';
      ctx.fillRect(...back(2), 2, 2);
      ctx.fillStyle = '#e8f8ff';
      ctx.fillRect(sx - 1, sy - 2, 2, 4);
      ctx.fillRect(sx - 2, sy - 1, 4, 2);
    } else if (this.kind === 'fireball') {
      ctx.fillStyle = '#c03010'; // flickering trail
      ctx.fillRect(...back(3), 2, 2);
      ctx.fillStyle = '#ff6a20';
      ctx.fillRect(...back(1.5), 3, 3);
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
      ctx.fillStyle = this.t % 4 < 2 ? '#ffd040' : '#fff0a0';
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
    } else if (this.kind === 'stone' || this.kind === 'rubble') {
      ctx.fillStyle = '#4a5458';
      ctx.fillRect(sx - 2, sy - 1, 4, 3);
      ctx.fillRect(sx - 1, sy - 2, 2, 4);
      ctx.fillStyle = '#c8d0d4';
      ctx.fillRect(sx - 1, sy - 1, 2, 1);
      ctx.fillStyle = this.kind === 'stone' ? 'rgba(255,255,255,0.6)' : 'rgba(255,90,200,0.6)'; // wind, or a neon glint
      ctx.fillRect(...back(3), 2, 1);
    } else if (this.kind === 'laser') { // a straight beam, white-hot in the middle
      for (let n = 0; n <= 4; n += 0.5) {
        const [bx, by] = back(n);
        ctx.fillStyle = '#ff2a50';
        ctx.fillRect(bx - 1, by - 1, 3, 3);
      }
      ctx.fillStyle = '#ffe0e6';
      for (let n = 0; n <= 3; n += 0.5) ctx.fillRect(...back(n), 1, 1);
    } else {
      // A crackling bolt: a jagged line back along its path, with a white-hot head.
      ctx.fillStyle = UI.electric;
      let [px, py] = [sx, sy];
      for (let i = 1; i <= 3; i++) {
        const [bx, by] = back(i * 1.2);
        const jx = bx + Math.round((Math.random() - 0.5) * 4), jy = by + Math.round((Math.random() - 0.5) * 4);
        ctx.fillRect(Math.min(px, jx), Math.min(py, jy), Math.abs(jx - px) + 1, Math.abs(jy - py) + 1);
        [px, py] = [jx, jy];
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 1, sy - 1, 3, 3);
    }
  }
}
