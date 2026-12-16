'use strict';
// =============================================================================
//  Input: keyboard, gamepad and the on-screen touch controls, mapped to
//  abstract actions. Scenes only ever ask "is ACTION held?" or "was ACTION
//  pressed this frame?".
// =============================================================================
const Input = (() => {
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Enter: 'confirm', Space: 'confirm', KeyZ: 'confirm', KeyE: 'confirm',
    Escape: 'pause', KeyP: 'pause',
    Backspace: 'back',
    ShiftLeft: 'invis', ShiftRight: 'invis', KeyX: 'invis',
    KeyM: 'map',
    KeyN: 'mute',
    KeyC: 'crt',
  };
  // Standard gamepad layout: A, B, X, Select, Start, D-pad.
  const PAD_BUTTONS = { 0: 'confirm', 1: 'back', 2: 'invis', 9: 'pause', 8: 'map', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

  const heldCodes = new Set();
  const queued = new Set();
  let pressed = new Set();
  let typedQueue = [];
  let typed = [];
  let padHeld = new Set();
  const touchHeld = new Set(); // actions held on the on-screen touch controls (see touch.js)

  // Touch devices get the on-screen pad and touch wording in the menus. A
  // phone or tablet is detected up front; any later touch switches it on too.
  let touch = window.matchMedia('(pointer: coarse)').matches;
  const touchListeners = [];
  function sawTouch() {
    if (touch) return;
    touch = true;
    touchListeners.forEach((fn) => fn());
  }

  const listeners = [];

  // Mouse / touch, in game pixels (0..VIEW_W, 0..VIEW_H).
  let canvas = null;
  const pointer = { x: -1, y: -1, moved: false };
  const clickQueue = []; // clicks wait here so two quick clicks in one frame aren't lost
  let click = null;
  let pointerMoved = false;

  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * VIEW_W,
      y: ((e.clientY - r.top) / r.height) * VIEW_H,
    };
  }

  let wantCursor = false;

  function attach(el) {
    canvas = el;
    el.addEventListener('pointermove', (e) => {
      Object.assign(pointer, toGame(e));
      pointerMoved = true;
    });
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') sawTouch();
      Object.assign(pointer, toGame(e));
      clickQueue.push({ x: pointer.x, y: pointer.y });
      pointerMoved = true;
    });
    el.addEventListener('pointerleave', () => { pointer.x = -1; pointer.y = -1; });
  }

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
    click = clickQueue.shift() || null; // one click per step
    pointer.moved = pointerMoved;
    pointerMoved = false;
    wantCursor = false;
  }

  /** Show a hand cursor if any scene asked for one during this frame's update. */
  function endFrame() {
    if (canvas) canvas.style.cursor = wantCursor ? 'pointer' : 'default';
  }

  function held(action) {
    if (padHeld.has(action) || touchHeld.has(action)) return true;
    for (const code of heldCodes) if (KEYMAP[code] === action) return true;
    return false;
  }

  return {
    beginFrame,
    held,
    pressed: (action) => pressed.has(action),
    typedLetters: () => typed,
    attach,
    endFrame,
    /** Call while the mouse is over something clickable. */
    wantPointerCursor: () => { wantCursor = true; },
    /** Where the mouse is, plus whether it moved this frame. */
    pointer,
    /** The click this frame ({x, y} in game pixels), or null. */
    clicked: () => click,
    onAnyInput: (fn) => listeners.push(fn),
    /** Hold or release an action from the on-screen touch controls. */
    setTouch(action, down) {
      if (down && !touchHeld.has(action)) {
        touchHeld.add(action);
        queued.add(action);
        listeners.forEach((fn) => fn()); // e.g. lets the first tap start the sound
      } else if (!down) {
        touchHeld.delete(action);
      }
    },
    /** True on phones and tablets (or once anything has been touched). */
    get touch() { return touch; },
    onTouchDetected: (fn) => touchListeners.push(fn),
    sawTouch,
    /** Pick the wording for the player's controls: keyboard or touch. */
    say: (keys, taps) => (touch ? taps : keys),
  };
})();
