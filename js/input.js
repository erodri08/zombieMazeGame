'use strict';
// =============================================================================
//  Input: keyboard + gamepad mapped to abstract actions. Scenes only ever ask
//  "is ACTION held?" or "was ACTION pressed this frame?".
// =============================================================================
const Input = (() => {
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Enter: 'confirm', Space: 'confirm', KeyZ: 'confirm',
    Escape: 'pause', KeyP: 'pause',
    Backspace: 'back',
    KeyM: 'map',
    KeyN: 'mute',
    KeyC: 'crt',
  };
  // Standard gamepad layout: A, B, Start, D-pad.
  const PAD_BUTTONS = { 0: 'confirm', 1: 'back', 9: 'pause', 8: 'map', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

  const heldCodes = new Set();
  const queued = new Set();
  let pressed = new Set();
  let typedQueue = [];
  let typed = [];
  let padHeld = new Set();

  const listeners = [];

  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (action) e.preventDefault();
    listeners.forEach((fn) => fn());
    if (/^[a-z]$/i.test(e.key) && !e.repeat) typedQueue.push(e.key.toUpperCase());
    if (!action) return;
    heldCodes.add(e.code);
    if (!e.repeat) queued.add(action);
  });
  window.addEventListener('keyup', (e) => heldCodes.delete(e.code));
  window.addEventListener('blur', () => heldCodes.clear());
  window.addEventListener('pointerdown', () => listeners.forEach((fn) => fn()));

  function pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && Array.from(pads).find(Boolean);
    const now = new Set();
    if (pad) {
      for (const [idx, action] of Object.entries(PAD_BUTTONS)) {
        if (pad.buttons[idx] && pad.buttons[idx].pressed) now.add(action);
      }
      const [ax = 0, ay = 0] = pad.axes;
      if (ax < -0.45) now.add('left');
      if (ax > 0.45) now.add('right');
      if (ay < -0.45) now.add('up');
      if (ay > 0.45) now.add('down');
    }
    for (const a of now) if (!padHeld.has(a)) queued.add(a);
    padHeld = now;
  }

  /** Call once at the start of every simulation step. */
  function beginFrame() {
    pollPad();
    pressed = new Set(queued);
    queued.clear();
    typed = typedQueue;
    typedQueue = [];
  }

  function held(action) {
    if (padHeld.has(action)) return true;
    for (const code of heldCodes) if (KEYMAP[code] === action) return true;
    return false;
  }

  return {
    beginFrame,
    held,
    pressed: (action) => pressed.has(action),
    typedLetters: () => typed,
    onAnyInput: (fn) => listeners.push(fn),
  };
})();
