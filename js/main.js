'use strict';
// =============================================================================
//  Boot + main loop. The simulation runs at a fixed 60 steps per second no
//  matter the monitor's refresh rate; rendering happens once per frame.
// =============================================================================
(() => {
  const canvas = document.getElementById('screen');
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  ctx.imageSmoothingEnabled = false;

  const frameEl = document.getElementById('frame');

  /**
   * Scale the canvas to fit the window. Big screens use a whole number so
   * every game pixel is the same size; phones and small windows fill the
   * screen instead, since a whole-number fit there can be tiny.
   */
  function fit() {
    const fits = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
    const scale = fits >= 3 ? Math.floor(fits) : fits;
    frameEl.style.width = `${VIEW_W * scale}px`;
    frameEl.style.height = `${VIEW_H * scale}px`;
    frameEl.style.setProperty('--px', `${scale}px`);
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', () => setTimeout(fit, 100));
  fit();

  Sprites.init();
  Input.attach(canvas);
  Touch.init();
  Input.onAnyInput(() => Sound.unlock());

  // Apply settings now and whenever they change.
  Settings.onChange((key, value) => {
    if (key === 'sound') Sound.setMuted(!value);
    if (key === 'crt') frameEl.classList.toggle('crt', value);
  });

  const game = {
    scene: null,
    setScene(scene) { this.scene = scene; },
  };
  game.setScene(new TitleScene(game));
  // Open index.html?debug to poke at the game from the browser console.
  if (new URLSearchParams(location.search).has('debug')) window.zombieMaze = game;

  function step() {
    Input.beginFrame();
    // Keyboard shortcuts work on every screen.
    if (Input.pressed('mute')) Settings.toggle('sound');
    if (Input.pressed('crt')) Settings.toggle('crt');
    if (Input.pressed('map')) Settings.toggle('map');
    game.scene.update();
    Input.endFrame();
    // The touch pad only shows while you're actually moving around a level.
    const s = game.scene;
    Touch.show(s instanceof PlayScene && !s.paused && !s.dying && !s.fade);
  }

  let last = performance.now();
  let acc = 0;
  /**
   * Browsers (tablets above all) report frame times a little early or late, which would run two
   * steps in one frame and none in the next: jerky, uneven movement. So a frame that's within a
   * millisecond of a common length (120, 60 or 30 a second) counts as exactly that.
   */
  function steady(ms) {
    return [STEP_MS / 2, STEP_MS, STEP_MS * 2].find((usual) => Math.abs(ms - usual) <= 1) || ms;
  }
  function frame(now) {
    acc += Math.min(250, steady(now - last)); // don't spiral after a background tab
    last = now;
    while (acc >= STEP_MS - 0.001) {
      step();
      acc -= STEP_MS;
    }
    game.scene.draw(ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
