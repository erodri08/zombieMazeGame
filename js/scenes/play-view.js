'use strict';
// The drawing half of the game itself: PlayScene (play.js) adds the rules.

class PlayView {
  draw(ctx) {
    const L = this.level, p = this.player;
    const jolt = () => (this.shake ? Math.round((Math.random() - 0.5) * 4) : 0);
    const ox = this.camX + jolt(), oy = this.camY - HUD_H + jolt();

    // Light radius flickers a tiny bit now and then, like a cheap torch.
    const flicker = !L.cfg.sunset && Math.random() < 0.03 ? -0.6 : 0;
    let radius = L.cfg.light + (this.run.hasCure ? 1 : 0) + flicker;
    radius += (SUNSET_LIGHT - L.cfg.light) * this.dusk;
    const dark = this.blackout.on;
    if (dark) { // it splutters, then dies
      const { t } = this.blackout;
      radius = t < 40 && (t >> 2) % 3 === 0 ? radius : BLACKOUT_LIGHT;
    }
    if (this.surge.kind === 'shock') { // the floor's glow
      if (this.surge.phase === 'warn') radius += 1.5 * (1 - this.surge.t / SURGES.shock.warn);
      if (this.surge.phase === 'live') radius += 3;
    }
    const lights = [...this.fires, ...this.hazards].map((h) => ({ x: h.x, y: h.y, r: h.light }));
    if (this.lab && this.lab.entered) lights.push(...this.lab.lights);
    this.lighting.compute(L, p, this.camX, this.camY, radius, this.debugOn('fullLight'), lights, dark);

    clearScreen(ctx);
    this.drawTiles(ctx, ox, oy);
    this.drawSurge(ctx, ox, oy);
    this.drawItems(ctx, ox, oy);
    this.drawJetWind(ctx, ox, oy);
    this.drawPortals(ctx, ox, oy);
    if (this.lab) this.lab.draw(ctx, ox, oy, this.frame);
    for (const h of this.hazards) if (h instanceof Quicksand) h.draw(ctx, ox, oy);
    for (const f of this.fires) f.draw(ctx, ox, oy);
    if (this.train) this.train.drawLamps(ctx, ox, oy, this.frame, this.lighting, false);

    // Y-sort characters. Zombies show in lit areas and, faintly (under the
    // dither), in places you've walked. They stay hidden everywhere else.
    const visible = (e) => this.lighting.shadeAt(toTile(e.x), toTile(e.y)) <= 3;
    const actors = this.zombies.filter(visible);
    if (this.hunter && this.hunter.parts.some(visible)) actors.push(this.hunter);
    if (!p.riding && (this.dying === 0 || (this.dying >> 2) % 2)) actors.push(p);
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) a.draw(ctx, ox, oy);
    if (this.train) this.train.draw(ctx, ox, oy, p.riding ? p : null);
    for (const s of this.shots) s.draw(ctx, ox, oy);
    for (const h of this.hazards) if (h instanceof FallingRock) h.draw(ctx, ox, oy);

    this.drawShelterRoofs(ctx, ox, oy);

    this.lighting.draw(ctx, ox, oy);
    if (this.train) this.train.drawLamps(ctx, ox, oy, this.frame, this.lighting, true);
    for (const a of this.asteroids) a.draw(ctx, ox, oy);
    for (const h of this.hazards) if (h instanceof Strike) h.draw(ctx, ox, oy);
    this.effects.draw(ctx, ox, oy);
    this.ambience.draw(ctx, ox, oy, this.lighting);
    if (this.raining) this.rain.draw(ctx, ox, oy);
    this.drawStorm(ctx);
    if (dark) this.blackout.draw(ctx, THEMES[this.zoneTheme].blackout);
    if (L.cfg.sunset) this.drawDusk(ctx);
    this.drawHud(ctx);
    this.drawPointers(ctx, ox, oy); // over the darkness and the minimap, so the way out is never hidden

    if (this.paused) this.drawPause(ctx);
    if (this.fade > 0) drawFade(ctx, 1 - this.fade / 30);
    else if (this.fadeIn > 0) drawFade(ctx, this.fadeIn / 20);
  }

  /** Beach: golden light that turns to violet as the sun goes down. */
  drawDusk(ctx) {
    const d = this.dusk, mix = (a, b) => Math.round(a + (b - a) * d);
    ctx.fillStyle = `rgba(${mix(255, 50)},${mix(180, 30)},${mix(120, 110)},${(0.06 + 0.26 * d).toFixed(3)})`;
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
  }

  drawHud(ctx) {
    const L = this.level;
    const obj = this.objective();
    Hud.statusBar(ctx, {
      hearts: this.run.hearts,
      objective: obj.text, objectiveIcon: obj.icon, objectiveColor: obj.color,
      stage: `LEVEL ${L.index + 1}`,
      theme: this.zoneTheme,
      timeMs: this.run.timeMs,
      frame: this.frame,
    });
    this.drawPauseButton(ctx);
    Hud.seeThrough(ctx, (g) => this.drawOverlays(g));
  }

  /** Everything that sits over the maze: the minimap, meters, warnings and messages. */
  drawOverlays(ctx) {
    const L = this.level, p = this.player;
    const eclipse = this.blackout.on && THEMES[this.zoneTheme].blackout === 'eclipse';
    if (Settings.get('map') && !eclipse) {
      const toCatch = this.run.hasCure ? this.zombies.filter((z) => z.isZombie) : [];
      Hud.minimap(ctx, L, p, this.minimapItems(), this.frame, toCatch);
    }
    let y = HUD_H + 4;
    if (!this.run.hasCure) {
      Hud.invisMeter(ctx, p, this.frame);
      y = HUD_H + 22;
    }
    if (this.blackout.on && (this.frame >> 3) % 2) {
      PixelFont.draw(ctx, `${eclipse ? 'ECLIPSE' : 'HAUNTED'}! ${Math.ceil(this.blackout.left / 60)}`, 4, y, { color: eclipse ? '#ffb050' : UI.red, outline: UI.black });
    }
    if (this.hunter && !this.hunter.leaving && (this.frame >> 3) % 2) {
      PixelFont.draw(ctx, `${HUNTERS[this.hunter.kind].name}! ${Math.ceil(this.hunter.timer / 60)}`, 4, y, { color: UI.red, outline: UI.black });
    }
    if (this.run.debug) {
      // List whatever differs from normal play.
      const notes = [];
      if (Debug.get('fullLight')) notes.push('FULL LIGHT');
      if (!Debug.get('damage')) notes.push('NO DAMAGE');
      if (Debug.get('doors')) notes.push('DOORS OPEN');
      if (Debug.get('speed') !== 1) notes.push(`SPEED ${Debug.get('speed')}X`);
      if (Debug.get('clickWalk')) notes.push(Input.say('CLICK TO WALK', 'TAP TO WALK'));
      const words = ['DEBUG', ...notes];
      for (let i = 0; i < words.length; i += 4) { // four to a line, to stay clear of the minimap
        PixelFont.draw(ctx, words.slice(i, i + 4).join('  '), 4, y + 12 + i * 2.5, { color: UI.blue, outline: UI.black });
      }
    }
    if (this.toast) this.drawToast(ctx, this.toast.text, this.toast.color, this.toast.t);
    else if (this.prompt) this.drawToast(ctx, this.prompt, UI.white, 99);
  }

  /** Neon city: a couple of windows in each block whose lights go on and off, each in its own time. */
  drawWindows(ctx, tx, ty, sx, sy) {
    const { windows } = CITY_BUILDINGS[Sprites.sheet.tiles.city.wallAt(tx, ty)];
    if (!windows.length) return; // it has a sign instead
    const h = (Math.imul(tx, 73856093) ^ Math.imul(ty, 19349663)) >>> 0;
    const first = h % windows.length;
    for (const [i, slot] of [first, (first + 1 + (h >>> 4) % (windows.length - 1)) % windows.length].entries()) {
      const n = (h >> (6 + i * 9)) & 511;
      const period = 200 + n, t = (this.frame + n * 7) % period; // frames
      const on = t < period * 0.6 && !(t < 26 && (t >> 2) % 3 === 1); // it stutters as it comes on
      const [x, y, w, tall] = windows[slot];
      ctx.fillStyle = on ? CITY_LIGHTS[n % CITY_LIGHTS.length] : CITY_DARK;
      ctx.fillRect(sx + x, sy + y, w, tall);
    }
  }

  drawTiles(ctx, ox, oy) {
    const L = this.level, s = Sprites.sheet;
    const x0 = Math.floor(ox / TILE), y0 = Math.floor((oy + HUD_H) / TILE);
    const x1 = x0 + Math.ceil(VIEW_W / TILE) + 1, y1 = y0 + Math.ceil(VIEW_H / TILE) + 1;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (!L.inBounds(tx, ty)) continue;
        const sx = tx * TILE - ox, sy = ty * TILE - oy;
        const name = L.themeNameAt(tx, ty);
        const tiles = s.tiles[name];
        if (L.isWallTile(tx, ty)) {
          const v = tiles.wallAt(tx, ty);
          const mouth = L.track && ty === L.track.y && (L.trackAt(tx + 1, ty) ? 'right' : L.trackAt(tx - 1, ty) ? 'left' : null);
          if (mouth) ctx.drawImage(s.tunnel[mouth], sx, sy);
          else ctx.drawImage((L.isWallTile(tx, ty + 1) ? tiles.walls : tiles.faces)[v], sx, sy);
          if (name === 'city' && !mouth) this.drawWindows(ctx, tx, ty, sx, sy);
          const sw = L.switchAt(tx, ty);
          if (name === 'lab' && !sw && !L.isWallTile(tx, ty + 1) && !L.isSolid(tx, ty + 1)) {
            const shelf = Tiles.shelfAt(tx, ty);
            if (shelf !== null) ctx.drawImage(s.shelves[shelf], sx, sy);
          }
          if (sw) ctx.drawImage(sw.switch.on ? s.switchOn : s.switchOff, sx, sy);
          const jet = L.jetAt(tx, ty);
          if (jet) {
            if (!jet.on) ctx.globalAlpha = 0.45; // resting
            ctx.drawImage(s.jet[DIRS.indexOf(jet.dir)], sx, sy);
            ctx.globalAlpha = 1;
          }
          continue;
        }
        const i = ty * L.w + tx;
        const gate = L.gateAt(tx, ty), door = L.doorAt(tx, ty);
        if (gate && !gate.open) ctx.drawImage(tiles.gate, sx, sy);
        else if (door && !door.open) ctx.drawImage(door.keyLock ? tiles.gate : tiles.door[(this.frame >> 2) % 2], sx, sy);
        else {
          const sides = !tiles.roads ? undefined : L.trackAt(tx, ty) ? 0 : L.openSides(tx, ty);
          ctx.drawImage(tiles.floorAt(tx, ty, L.floorVariant[i], sides), sx, sy);
          if (tiles.fans && L.floorVariant[i] === 3) ctx.drawImage(tiles.fans[WallLife.fanTurn(tx, ty, this.frame)], sx, sy);
          if (L.trackAt(tx, ty)) ctx.drawImage(s.rail, sx, sy);
          if (L.decor[i]) ctx.drawImage(s.decor[name][L.decor[i] - 1], sx + 4, sy + 4);
          if (L.safe && L.safe[i] && L.surgeAt(tx, ty) === 'shock') this.drawMat(ctx, sx, sy, THEMES[name].floor);
        }
      }
    }
    // What moves on the walls goes on last, as some of it reaches over the floor.
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (!L.inBounds(tx, ty) || !L.isWallTile(tx, ty) || L.switchAt(tx, ty) || L.jetAt(tx, ty)) continue;
        if (L.track && ty === L.track.y) continue; // a tunnel's mouth
        WallLife.draw(ctx, L.themeNameAt(tx, ty), tx, ty, tx * TILE - ox, ty * TILE - oy, {
          frame: this.frame, player: this.player, sides: L.openSides(tx, ty), dusk: L.cfg.sunset ? this.dusk : 1,
        });
      }
    }
  }

  /** A safe mat: floor-coloured, with a green rim and ridges that pulse as the floor charges. */
  drawMat(ctx, sx, sy, floor) {
    const S = this.surge;
    const glow = S.phase === 'live' || (S.phase === 'warn' && (this.frame >> 3) % 2);
    ctx.fillStyle = glow ? '#9affc8' : '#3a9a6a';
    ctx.fillRect(sx + 2, sy + 2, 12, 12);
    ctx.fillStyle = floor;
    ctx.fillRect(sx + 3, sy + 3, 10, 10);
    ctx.fillStyle = glow ? '#9affc8' : '#2e6a4a'; // ridges
    for (let k = 0; k < 3; k++) ctx.fillRect(sx + 5, sy + 5 + k * 3, 6, 1);
  }

  /** Electric: the floor flickers brighter as it charges, then blazes while it's live. */
  drawSurge(ctx, ox, oy) {
    const S = this.surge, L = this.level;
    if (S.kind !== 'shock' || S.phase === 'idle') return;
    const charging = S.phase === 'warn';
    const p = charging ? 1 - S.t / SURGES.shock.warn : 1;
    const pulse = (this.frame >> (charging && p < 0.6 ? 3 : 1)) % 2;
    ctx.globalAlpha = charging ? (0.1 + 0.3 * p) * (pulse ? 1 : 0.55) : pulse ? 0.55 : 0.4;
    ctx.fillStyle = charging || pulse ? UI.electric : '#ffffff';
    const x0 = Math.floor(ox / TILE), y0 = Math.floor((oy + HUD_H) / TILE);
    for (let ty = y0; ty <= y0 + Math.ceil(VIEW_H / TILE) + 1; ty++) {
      for (let tx = x0; tx <= x0 + Math.ceil(VIEW_W / TILE) + 1; tx++) {
        if (L.blocksPlayer(tx, ty) || L.safeAt(tx, ty) || !L.surgeAt(tx, ty)) continue;
        ctx.fillRect(tx * TILE - ox, ty * TILE - oy, TILE, TILE);
      }
    }
    ctx.globalAlpha = 1;
    if (charging) return;
    ctx.fillStyle = UI.white; // crackles across the live floor
    for (let k = 0; k < 40; k++) {
      const tx = x0 + Math.floor(Math.random() * (VIEW_W / TILE + 1)), ty = y0 + Math.floor(Math.random() * (VIEW_H / TILE + 1));
      if (L.blocksPlayer(tx, ty) || L.safeAt(tx, ty) || !L.surgeAt(tx, ty)) continue;
      ctx.fillRect(tx * TILE - ox + Math.floor(Math.random() * 14), ty * TILE - oy + Math.floor(Math.random() * 15), 3, 1);
    }
  }

  /** Wind: each shelter is a blue slab on two posts. It goes over your head, and you show through it. */
  drawShelterRoofs(ctx, ox, oy) {
    const L = this.level, S = this.surge, p = this.player;
    if (!L.safe) return;
    const glow = S.kind === 'storm' && S.phase !== 'idle' && (this.frame >> 3) % 2;
    const x0 = Math.floor(ox / TILE), y0 = Math.floor((oy + HUD_H) / TILE);
    for (let ty = y0; ty <= y0 + Math.ceil(VIEW_H / TILE) + 1; ty++) {
      for (let tx = x0; tx <= x0 + Math.ceil(VIEW_W / TILE) + 1; tx++) {
        if (!L.safeAt(tx, ty) || L.surgeAt(tx, ty) !== 'storm') continue;
        const sx = tx * TILE - ox, sy = ty * TILE - oy;
        ctx.fillStyle = '#86a8c4'; // posts
        ctx.fillRect(sx + 1, sy + 4, 2, 11);
        ctx.fillRect(sx + 13, sy + 4, 2, 11);
        ctx.globalAlpha = p.tx === tx && p.ty === ty ? 0.6 : 1;
        ctx.fillStyle = '#1c3448';
        ctx.fillRect(sx - 1, sy - 3, 18, 8);
        ctx.fillStyle = glow ? '#d8f0ff' : '#5a9ccc';
        ctx.fillRect(sx, sy - 2, 16, 5);
        ctx.fillStyle = glow ? '#ffffff' : '#8cc4ec'; // the lit edge
        ctx.fillRect(sx, sy - 2, 16, 1);
        ctx.globalAlpha = 1;
      }
    }
  }

  /** The windstorm: streaks of air racing across the view, thickening as it builds up. */
  drawStorm(ctx) {
    const S = this.surge;
    if (S.kind !== 'storm' || S.phase === 'idle') return;
    const live = S.phase === 'live', power = live ? 1 : 0.5 * (1 - S.t / SURGES.storm.warn);
    ctx.fillStyle = `rgba(200,225,245,${(0.2 * power).toFixed(3)})`;
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    const h = VIEW_H - HUD_H;
    for (let i = 0; i < 130 * power; i++) {
      const len = 10 + (i * 7) % 22, speed = 7 + i % 6;
      const x = (i * 83 + this.frame * speed) % (VIEW_W + len) - len, y = HUD_H + (i * 47 + (this.frame >> 1)) % h;
      ctx.fillStyle = i % 3 ? 'rgba(220,236,248,0.45)' : 'rgba(255,255,255,0.8)';
      ctx.fillRect(x, y, len, 1);
    }
  }

  /** Streaks of air rushing out of each wind jet that's blowing; they sputter before it stops. */
  drawJetWind(ctx, ox, oy) {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (const j of this.level.jets) {
      const cx = tileCentre(j.fx) - ox, cy = tileCentre(j.fy) - oy;
      if (cx < -16 || cy < -16 || cx > VIEW_W + 16 || cy > VIEW_H + 16) continue;
      if (!j.on || (j.left < 60 && (this.frame >> 2) % 2)) continue;
      for (let k = 0; k < 3; k++) {
        const along = ((this.frame * 2 + k * 6) % 18) - 9;
        const side = (k - 1) * 4;
        if (j.dir.x) ctx.fillRect(cx + along * j.dir.x - 2, cy + side, 4, 1);
        else ctx.fillRect(cx + side, cy + along * j.dir.y - 2, 1, 4);
      }
    }
  }

  /** Space: glowing rings, one colour per pair. They shrink to a dot while shut. */
  drawPortals(ctx, ox, oy) {
    for (const pt of this.level.portals) {
      const t = this.portalTime(pt), on = t < PORTAL_ON;
      const closing = on && t > PORTAL_ON - 60 && (this.frame >> 2) % 2;
      for (const end of [pt.a, pt.b]) {
        const cx = tileCentre(end.x) - ox, cy = tileCentre(end.y) - oy;
        if (cx < -16 || cy < -16 || cx > VIEW_W + 16 || cy > VIEW_H + 16) continue;
        ctx.fillStyle = pt.colour;
        if (!on) {
          ctx.globalAlpha = 0.5;
          ctx.fillRect(cx - 2, cy - 1, 4, 2);
          ctx.globalAlpha = 1;
          continue;
        }
        ctx.globalAlpha = closing ? 0.35 : 1;
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2 + this.frame / 20;
          const r = i % 2 ? 7 : 5;
          ctx.fillStyle = i % 6 === 0 ? UI.white : pt.colour;
          ctx.fillRect(Math.round(cx + Math.cos(a) * r - 1), Math.round(cy + Math.sin(a) * r - 1), 2, 2);
        }
        ctx.fillStyle = '#1a1040';
        ctx.fillRect(cx - 3, cy - 3, 6, 6);
        ctx.globalAlpha = 1;
      }
    }
  }

  drawItems(ctx, ox, oy) {
    const L = this.level, s = Sprites.sheet;
    const bob = (i) => Math.round(Math.sin(this.frame / 12 + i) * 1.5);
    const drawAt = (img, it, i) => {
      if (it.taken || this.lighting.shadeAt(it.x, it.y) > 3) return;
      ctx.drawImage(img, it.x * TILE - ox, it.y * TILE - oy + bob(i) - 2);
    };
    L.keys.forEach((k, i) => drawAt(s.key, k, i));
    L.hearts.forEach((h, i) => drawAt(s.heart, h, i + 3));
    if (L.cure) drawAt(s.cure, L.cure, 0);
  }

  drawPointers(ctx, ox, oy) {
    const L = this.level;
    const pointTo = (at, color) => Hud.pointer(ctx, tileCentre(at.x), tileCentre(at.y), ox, oy, color, this.frame);
    // The way out: an arrow at the screen edge, or right on the doorway once it's in view.
    const wayOut = (at, color) => {
      pointTo(at, color);
      const x = tileCentre(at.x) - ox, y = tileCentre(at.y) - oy;
      if (x < 0 || x > VIEW_W || y < HUD_H || y > VIEW_H || (this.frame >> 4) % 2) return;
      PixelFont.draw(ctx, '→', x, y - 4, { color, align: 'center', outline: UI.black });
    };
    if (L.exit && L.exit.open) wayOut(L.exit, UI.green);
    if (this.lab && !this.lab.entered && L.keysLeft() === 0) wayOut(L.labDoor, UI.purple);
    else if (this.doorHint) pointTo(this.doorHint.door, UI.electric);
    if (this.run.hasCure) {
      // Point at the closest zombie still waiting to be healed.
      const away = (z) => Math.hypot(z.x - this.player.x, z.y - this.player.y);
      const [nearest] = this.zombies.filter((z) => z.isZombie).sort((a, b) => away(a) - away(b));
      if (nearest) Hud.pointer(ctx, nearest.x, nearest.y, ox, oy, UI.yellow, this.frame + 8);
    }
  }

  minimapItems() {
    const L = this.level;
    const items = [];
    for (const k of L.keys) if (!k.taken) items.push({ x: k.x, y: k.y, color: UI.yellow, blink: true });
    for (const h of L.hearts) if (!h.taken) items.push({ x: h.x, y: h.y, color: UI.red });
    if (L.cure && !L.cure.taken) items.push({ x: L.cure.x, y: L.cure.y, color: UI.purple, blink: true });
    if (this.lab && !this.run.hasCure) items.push({ x: this.lab.room.machine.x + 1, y: this.lab.room.y0, color: UI.purple });
    if (L.exit) items.push({ x: L.exit.x, y: L.exit.y, color: L.exit.open ? UI.green : UI.red });
    for (const d of L.doors) items.push({ x: d.x, y: d.y, color: d.open ? UI.green : d.keyLock ? UI.yellow : UI.electric });
    return items;
  }

  drawToast(ctx, text, color, t) {
    if (t < 20 && t % 4 < 2) return;
    const w = PixelFont.measure(text) + 16;
    const x = Math.round((VIEW_W - w) / 2), y = VIEW_H - 24;
    Hud.panel(ctx, x, y, w, 19, color, 0.5);
    PixelFont.draw(ctx, text, VIEW_W / 2, y + 6, { color, align: 'center', outline: UI.black });
  }

  drawPause(ctx) {
    ctx.globalAlpha = 0.6;
    clearScreen(ctx);
    ctx.globalAlpha = 1;
    const items = this.pauseItems();
    const { x, y, w, h, menuY } = pausePanel(items.length);
    Hud.panel(ctx, x, y, w, h, THEMES[this.zoneTheme].accent);
    PixelFont.draw(ctx, 'PAUSED', VIEW_W / 2, y + 9, { color: UI.white, align: 'center', scale: 2 });
    drawMenu(ctx, items, this.pauseMenu.index, menuY, this.frame);
    PixelFont.draw(ctx, Input.say('ESC OR CLICK II TO RESUME', 'TAP II TO RESUME'), VIEW_W / 2, y + h - 15, { color: UI.grey, align: 'center' });
    this.drawPauseButton(ctx); // stays visible (and clickable) above the dimmed screen
  }

  /** The two-bar pause icon in the status bar; brightens under the mouse. */
  drawPauseButton(ctx) {
    const b = PAUSE_BUTTON;
    const hover = inRect(b, Input.pointer);
    ctx.fillStyle = hover || this.paused ? UI.dark : UI.black;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = hover ? UI.white : this.paused ? UI.yellow : UI.grey;
    ctx.fillRect(b.x + 3, b.y + 3, 2, 6);
    ctx.fillRect(b.x + 7, b.y + 3, 2, 6);
  }
}

/** Stepped fade to black (0 = clear, 1 = black), in 4 hard steps. */
function drawFade(ctx, amount) {
  const step = Math.min(4, Math.max(0, Math.floor(amount * 5)));
  if (step === 0) return;
  ctx.globalAlpha = step / 4;
  clearScreen(ctx);
  ctx.globalAlpha = 1;
}
