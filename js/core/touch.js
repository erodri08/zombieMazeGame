'use strict';
// =============================================================================
//  On-screen touch controls for phones and tablets: a movement pad in the
//  bottom-left corner and USE / HIDE / pause buttons in the bottom-right.
//  They're outlines over the game, so you can still see the maze through
//  them, and they only appear on touch devices while a level is being played.
//  Everything they do goes through Input as ordinary actions.
// =============================================================================
const Touch = (() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  let root = null;
  let visible = false;

  /** A small SVG element with attributes. */
  function svg(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  }

  /** Keep getting a finger's moves even after it slides off the control. */
  function capture(el, e) {
    try { el.setPointerCapture(e.pointerId); } catch { /* finger already lifted */ }
  }

  // ------------------------------------------------------------ the pad ----
  // A ring with four arrows. Drag a thumb anywhere on it: straight directions
  // and diagonals both work, and the arrows you're pressing light up.
  function buildPad() {
    const pad = document.createElement('div');
    pad.className = 'touch-pad';
    const art = svg('svg', { viewBox: '-50 -50 100 100', 'aria-hidden': 'true' });
    art.appendChild(svg('circle', { class: 'ring', r: 47 }));
    const arrows = {};
    const ARROW = 'M 0 -40 L 11 -27 L -11 -27 Z'; // pointing up; rotated for the others
    for (const [dir, angle] of [['up', 0], ['right', 90], ['down', 180], ['left', 270]]) {
      arrows[dir] = svg('path', { class: 'arrow', d: ARROW, transform: `rotate(${angle})` });
      art.appendChild(arrows[dir]);
    }
    const knob = svg('circle', { class: 'knob', r: 13 });
    art.appendChild(knob);
    pad.appendChild(art);

    let pointerId = null;
    const DIRS4 = ['up', 'down', 'left', 'right'];
    function set(held) {
      for (const dir of DIRS4) {
        Input.setTouch(dir, held.has(dir));
        arrows[dir].classList.toggle('on', held.has(dir));
      }
    }
    function track(e) {
      const r = pad.getBoundingClientRect();
      if (!r.width) return; // hidden: nothing to measure against
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy);
      const radius = r.width / 2;
      const held = new Set();
      if (dist > radius * 0.18) {
        // Within 60° of an axis counts as that direction. Only the 30° between two of them is a
        // diagonal, so a thumb that's a bit off still goes straight.
        if (dx > dist * 0.5) held.add('right');
        if (dx < -dist * 0.5) held.add('left');
        if (dy > dist * 0.5) held.add('down');
        if (dy < -dist * 0.5) held.add('up');
      }
      set(held);
      // The knob follows your thumb (kept inside the ring).
      const k = Math.min(1, (radius * 0.6) / Math.max(dist, 1));
      knob.setAttribute('cx', (dx * k * 50) / radius);
      knob.setAttribute('cy', (dy * k * 50) / radius);
      knob.classList.add('on');
    }
    function release() {
      pointerId = null;
      set(new Set());
      knob.setAttribute('cx', 0);
      knob.setAttribute('cy', 0);
      knob.classList.remove('on');
    }
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      Input.sawTouch();
      pointerId = e.pointerId;
      capture(pad, e);
      track(e);
    });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === pointerId) track(e); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      pad.addEventListener(type, (e) => { if (e.pointerId === pointerId) release(); });
    }
    pad.release = release;
    return pad;
  }

  // -------------------------------------------------------- the buttons ----
  function buildButton(label, action, className) {
    const btn = document.createElement('div');
    btn.className = `touch-btn ${className}`;
    btn.textContent = label;
    btn.setAttribute('aria-label', label);
    const up = () => { Input.setTouch(action, false); btn.classList.remove('on'); };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      Input.sawTouch();
      capture(btn, e);
      Input.setTouch(action, true);
      btn.classList.add('on');
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(type, up);
    btn.release = up;
    return btn;
  }

  function init() {
    root = document.createElement('div');
    root.id = 'touch';
    root.append(
      buildPad(),
      buildButton('USE', 'confirm', 'touch-use'),
      buildButton('HIDE', 'invis', 'touch-hide'),
      buildButton('II', 'pause', 'touch-pause'),
    );
    // Stop long-presses opening the text-selection / context menu.
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    document.body.appendChild(root);
    const markTouch = () => document.body.classList.add('touch');
    if (Input.touch) markTouch();
    Input.onTouchDetected(markTouch);
  }

  /** Show the controls (touch devices only) while a level is being played. */
  function show(on) {
    if (on === visible || !root) return;
    visible = on;
    root.classList.toggle('show', on);
    // Let go of everything when they hide, so nothing stays held down.
    if (!on) for (const el of root.children) el.release();
  }

  return { init, show };
})();
