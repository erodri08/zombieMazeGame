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

  /** Scale the canvas by the largest whole number that fits the window. */
  function fit() {
    const scale = Math.max(1, Math.floor(Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H)));
    frameEl.style.width = `${VIEW_W * scale}px`;
    frameEl.style.height = `${VIEW_H * scale}px`;
    frameEl.style.setProperty('--px', `${scale}px`);
  }
  window.addEventListener('resize', fit);
  fit();

  Sprites.init();
  Input.attach(canvas);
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
  }

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    acc += Math.min(250, now - last); // don't spiral after a background tab
    last = now;
    while (acc >= STEP_MS) {
      step();
      acc -= STEP_MS;
    }
    game.scene.draw(ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
