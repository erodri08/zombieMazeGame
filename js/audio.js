'use strict';
// =============================================================================
//  Chiptune sound: every effect and song is synthesised with WebAudio square,
//  triangle and noise channels, so there are no audio files to ship.
//  Browsers block audio until the first key press, so call Sound.unlock()
//  from an input handler.
// =============================================================================
const Sound = (() => {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let muted = false;
  let noiseBuffer = null;

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.35;
    musicBus.connect(master);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    if (pendingSong) playSong(pendingSong);
  }

  function setMuted(value) {
    muted = value;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.02);
  }

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  /** One oscillator note with a short attack/decay envelope. */
  function tone(freq, dur, { type = 'square', vol = 0.15, slide = 0, at = 0, bus = master } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.linearRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, { vol = 0.2, at = 0, filter = 1200, bus = master } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = filter;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(lp).connect(gain).connect(bus);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  const arp = (notes, step, opts = {}) =>
    notes.forEach((n, i) => n && tone(midi(n), step * 1.6, { ...opts, at: (opts.at || 0) + i * step }));

  const EFFECTS = {
    move:    () => tone(880, 0.05, { vol: 0.08 }),
    select:  () => arp([72, 79], 0.05, { vol: 0.1 }),
    key:     () => arp([76, 81, 88], 0.06, { vol: 0.12 }),
    heart:   () => arp([72, 76, 79, 84], 0.05, { type: 'triangle', vol: 0.25 }),
    gate:    () => arp([60, 64, 67, 72, 76], 0.08, { vol: 0.12 }),
    cure:    () => arp([60, 64, 67, 72, 67, 72, 76, 79, 84], 0.07, { vol: 0.12 }),
    heal:    () => { arp([79, 84, 91], 0.05, { type: 'triangle', vol: 0.25 }); },
    hurt:    () => { tone(220, 0.25, { slide: -160, vol: 0.18 }); noise(0.15, { vol: 0.15 }); },
    rock:    () => { noise(0.35, { vol: 0.35, filter: 500 }); tone(90, 0.2, { type: 'triangle', slide: -50, vol: 0.3 }); },
    death:   () => arp([67, 63, 60, 55, 51, 48], 0.12, { vol: 0.14 }),
    win:     () => arp([60, 64, 67, 72, 0, 67, 72, 76, 79, 84], 0.1, { vol: 0.12 }),
    pause:   () => arp([84, 79], 0.05, { vol: 0.08 }),
    quicksand: () => { tone(110, 0.5, { type: 'triangle', slide: -60, vol: 0.3 }); noise(0.4, { vol: 0.2, filter: 300 }); },
    ice:     () => { tone(1400, 0.12, { type: 'triangle', slide: 600, vol: 0.12 }); noise(0.08, { vol: 0.08, filter: 5000 }); },
    zap:     () => { tone(1600, 0.1, { slide: -1200, vol: 0.08 }); tone(900, 0.1, { slide: 700, vol: 0.06, at: 0.03 }); },
    fire:    () => noise(0.5, { vol: 0.15, filter: 900 }),
    wind:    () => { noise(0.7, { vol: 0.25, filter: 2400 }); tone(300, 0.6, { type: 'triangle', slide: 500, vol: 0.08 }); },
    strike:  () => { noise(0.5, { vol: 0.45, filter: 4000 }); tone(70, 0.4, { type: 'triangle', slide: -30, vol: 0.35 }); },
    switch:  () => { arp([60, 72], 0.04, { vol: 0.12 }); arp([67, 79, 84], 0.06, { vol: 0.1, at: 0.15 }); },
    shark:   () => { tone(55, 0.3, { type: 'triangle', vol: 0.4 }); tone(58, 0.3, { type: 'triangle', vol: 0.4, at: 0.4 }); },
    invis:   () => { tone(900, 0.4, { type: 'triangle', slide: -700, vol: 0.2 }); arp([84, 79, 76, 72], 0.04, { vol: 0.06 }); },
  };

  function sfx(name) {
    if (!ctx || muted) return;
    const fn = EFFECTS[name];
    if (fn) fn();
  }

  // --------------------------------------------------------------- music ----
  // Songs are 16-step loops. Each channel is an array of MIDI notes; 0 = rest.
  // An optional `drums` channel plays noise hits: 1 = kick, 2 = snare.
  const SONGS = {
    title: {
      bpm: 104,
      bass: [45, 0, 52, 0, 45, 0, 48, 47, 45, 0, 52, 0, 43, 0, 40, 0],
      lead: [69, 0, 0, 72, 0, 71, 0, 67, 69, 0, 0, 0, 64, 0, 0, 0],
    },
    dungeon: {
      bpm: 92,
      bass: [33, 0, 33, 0, 40, 0, 33, 0, 36, 0, 36, 0, 35, 0, 31, 0],
      lead: [0, 0, 57, 0, 0, 0, 60, 0, 0, 0, 59, 0, 0, 0, 52, 0],
    },
    final: {
      bpm: 104,
      bass: [33, 33, 45, 33, 33, 45, 33, 36, 31, 31, 43, 31, 32, 32, 44, 32],
      lead: [69, 0, 68, 0, 69, 0, 72, 0, 71, 0, 69, 0, 68, 0, 64, 0],
    },
    // The zombie shark's chase: fast, low and pounding, with drums.
    shark: {
      bpm: 150,
      bass: [28, 29, 28, 29, 28, 29, 28, 29, 28, 29, 28, 29, 31, 30, 29, 28],
      lead: [64, 0, 0, 0, 65, 0, 0, 0, 64, 0, 67, 0, 70, 0, 69, 0],
      drums: [1, 0, 2, 0, 1, 1, 2, 0, 1, 0, 2, 0, 1, 1, 2, 2],
    },
    heal: {
      bpm: 112,
      bass: [36, 0, 43, 0, 41, 0, 43, 0, 33, 0, 40, 0, 41, 0, 43, 0],
      lead: [72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 76, 0, 74, 0, 71, 0],
    },
  };

  let song = null;
  let pendingSong = null;
  let stepIndex = 0;
  let nextStepTime = 0;
  let schedulerId = null;

  function scheduler() {
    if (!ctx || !song) return;
    const stepDur = 60 / (song.bpm * tempo) / 2; // eighth notes
    while (nextStepTime < ctx.currentTime + 0.12) {
      const at = nextStepTime - ctx.currentTime;
      const b = song.bass[stepIndex % song.bass.length];
      const l = song.lead[stepIndex % song.lead.length];
      if (b) tone(midi(b), stepDur * 0.9, { type: 'square', vol: 0.1, at, bus: musicBus });
      if (l) tone(midi(l), stepDur * 1.8, { type: 'triangle', vol: 0.18, at, bus: musicBus });
      const d = song.drums ? song.drums[stepIndex % song.drums.length] : 0;
      if (d === 1) tone(110, 0.09, { type: 'triangle', vol: 0.3, slide: -70, at, bus: musicBus });
      if (d === 2) noise(0.07, { vol: 0.12, at, filter: 3000, bus: musicBus });
      nextStepTime += stepDur;
      stepIndex++;
    }
  }

  // Multiplier on every song's speed (1 = as written). Changes take effect
  // on the next note, so the music can speed up smoothly while it plays.
  let tempo = 1;
  function setTempo(value) { tempo = value; }

  function playSong(name) {
    pendingSong = name;
    if (!ctx) return;
    if (song === SONGS[name] && schedulerId) return;
    song = SONGS[name] || null;
    stepIndex = 0;
    nextStepTime = ctx.currentTime + 0.05;
    if (!schedulerId) schedulerId = setInterval(scheduler, 25);
  }

  function stopSong() {
    song = null;
    pendingSong = null;
  }

  return { unlock, sfx, playSong, stopSong, setMuted, setTempo, get muted() { return muted; } };
})();
