'use strict';
// Chiptune sound, synthesised with WebAudio square, triangle and noise
// channels. Sound effects are written in code below; songs are MIDI files in
// assets/music/, read by midi.js and played on the same chiptune channels.
// Sound.start() plays straight away if the browser allows it. Most keep a page silent
// until you press or tap something, so Sound.unlock() must be called on input too.
const Sound = (() => {
  let ctx = null;
  let master = null;
  let effectsOut = null;  // where sound effects go: master, or a quieter way there
  let musicBus = null;
  let muted = false;
  let noiseBuffer = null;
  let unlocked = false;

  function unlock() {
    unlocked = true;
    if (ctx && ctx.state !== 'running') ctx.resume();
  }

  function start() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    effectsOut = master;
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.35;
    musicBus.connect(master);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  function setMuted(value) {
    muted = value;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.02);
  }

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  /** One oscillator note with a short attack/decay envelope. */
  function tone(freq, dur, { type = 'square', vol = 0.15, slide = 0, at = 0, bus = effectsOut } = {}) {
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

  function noise(dur, { vol = 0.2, at = 0, filter = 1200, from = 0, bus = effectsOut } = {}) {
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
    src.start(t, from);
    src.stop(t + dur + 0.02);
  }

  const arp = (notes, step, opts = {}) =>
    notes.forEach((n, i) => n && tone(midi(n), step * 1.6, { ...opts, at: (opts.at || 0) + i * step }));

  /** Two thirds of a second of rain: droplets at uneven moments, most of them soft. */
  function patter() {
    const drops = 30;
    for (let i = 0; i < drops; i++) {
      const at = ((i + Math.random()) / drops) * RAIN_PATTER / 60, loud = 0.25 + 0.75 * Math.random() ** 3;
      noise(0.015 + Math.random() * 0.025, { vol: 0.16 * loud, filter: 1500 + Math.random() * 4500, from: Math.random() * 0.9, at });
    }
  }

  const EFFECTS = {
    move:    () => tone(880, 0.05, { vol: 0.08 }),
    select:  () => arp([72, 79], 0.05, { vol: 0.1 }),
    key:     () => arp([76, 81, 88], 0.06, { vol: 0.12 }),
    heart:   () => arp([72, 76, 79, 84], 0.05, { type: 'triangle', vol: 0.25 }),
    gate:    () => arp([60, 64, 67, 72, 76], 0.08, { vol: 0.12 }),
    cure:    () => arp([60, 64, 67, 72, 67, 72, 76, 79, 84], 0.07, { vol: 0.12 }),
    heal:    () => arp([79, 84, 91], 0.05, { type: 'triangle', vol: 0.25 }),
    hurt:    () => { tone(220, 0.25, { slide: -160, vol: 0.18 }); noise(0.15, { vol: 0.15 }); },
    rock:    () => { noise(0.35, { vol: 0.35, filter: 500 }); tone(90, 0.2, { type: 'triangle', slide: -50, vol: 0.3 }); },
    death:   () => arp([67, 63, 60, 55, 51, 48], 0.12, { vol: 0.14 }),
    win:     () => arp([60, 64, 67, 72, 0, 67, 72, 76, 79, 84], 0.1, { vol: 0.12 }),
    pause:   () => arp([84, 79], 0.05, { vol: 0.08 }),
    quicksand: () => { tone(110, 0.5, { type: 'triangle', slide: -60, vol: 0.3 }); noise(0.4, { vol: 0.2, filter: 300 }); },
    ice:     () => { tone(1400, 0.12, { type: 'triangle', slide: 600, vol: 0.12 }); noise(0.08, { vol: 0.08, filter: 5000 }); },
    zap:     () => { tone(1600, 0.1, { slide: -1200, vol: 0.08 }); tone(900, 0.1, { slide: 700, vol: 0.06, at: 0.03 }); },
    laser:   () => { tone(1100, 0.22, { slide: -900, vol: 0.08 }); tone(1110, 0.22, { type: 'sawtooth', slide: -920, vol: 0.05 }); },
    fire:    () => noise(0.5, { vol: 0.15, filter: 900 }),
    fireball: () => { noise(0.25, { vol: 0.2, filter: 1400 }); tone(180, 0.2, { type: 'triangle', slide: -90, vol: 0.12 }); },
    stone:   () => { tone(420, 0.08, { type: 'triangle', slide: -200, vol: 0.14 }); noise(0.12, { vol: 0.1, filter: 2600, at: 0.02 }); },
    charge:  () => [0, 0.6, 1.1, 1.5, 1.85, 2.15, 2.4, 2.6, 2.75, 2.88].forEach((at, i) =>
      tone(260 + i * 90, 0.1, { vol: 0.06 + i * 0.008, at })),
    doorzap: () => { noise(0.35, { vol: 0.35, filter: 7000 }); [0, 0.06, 0.12, 0.2].forEach((at, i) => tone(i % 2 ? 1500 : 1900, 0.07, { slide: -1300, vol: 0.16, at })); tone(98, 0.35, { vol: 0.16 }); },
    shock:   () => { noise(1, { vol: 0.35, filter: 6000 }); tone(60, 1, { vol: 0.12 }); tone(1200, 0.5, { slide: -900, vol: 0.06 }); },
    wind:    () => { noise(0.7, { vol: 0.25, filter: 2400 }); tone(300, 0.6, { type: 'triangle', slide: 500, vol: 0.08 }); },
    gusts:   () => [0, 0.7, 1.4, 2.1, 2.8].forEach((at, i) => noise(0.8, { vol: 0.08 + i * 0.04, filter: 700 + i * 350, from: i * 0.04, at })),
    storm:   () => { [0, 0.35, 0.7, 1.05, 1.4].forEach((at, i) => noise(0.9, { vol: 0.3, filter: i % 2 ? 1600 : 2600, from: i * 0.02, at })); tone(130, 2, { type: 'triangle', slide: 70, vol: 0.2 }); },
    strike:  () => { noise(0.5, { vol: 0.45, filter: 4000 }); tone(70, 0.4, { type: 'triangle', slide: -30, vol: 0.35 }); },
    switch:  () => { arp([60, 72], 0.04, { vol: 0.12 }); arp([67, 79, 84], 0.06, { vol: 0.1, at: 0.15 }); },
    shark:   () => { tone(55, 0.3, { type: 'triangle', vol: 0.4 }); tone(58, 0.3, { type: 'triangle', vol: 0.4, at: 0.4 }); },
    snake:   () => { noise(0.9, { vol: 0.22, filter: 7000 }); tone(140, 0.5, { type: 'triangle', slide: -60, vol: 0.2, at: 0.1 }); },
    alien:   () => [0, 0.18, 0.36, 0.54].forEach((at, i) => tone(700, 0.18, { slide: i % 2 ? 400 : -300, vol: 0.09, at })),
    bloodman: () => { arp([51, 50, 51, 50], 0.16, { vol: 0.16 }); tone(1900, 0.5, { slide: 500, vol: 0.05, at: 0.6 }); noise(0.4, { vol: 0.12, filter: 6000, at: 0.6 }); },
    haunt:   () => { tone(520, 1.4, { type: 'triangle', slide: -330, vol: 0.2 }); tone(551, 1.4, { type: 'triangle', slide: -340, vol: 0.16 }); noise(1.2, { vol: 0.08, filter: 500 }); },
    eclipse: () => { tone(330, 1.6, { type: 'triangle', slide: -270, vol: 0.28 }); tone(110, 1.6, { slide: -60, vol: 0.05 }); arp([79, 74, 70, 67], 0.18, { type: 'triangle', vol: 0.1 }); },
    meteors: () => { noise(1.4, { vol: 0.2, filter: 500 }); arp([79, 74, 79, 74], 0.15, { vol: 0.1 }); },
    hunter:  () => { tone(98, 0.4, { slide: -40, vol: 0.16 }); tone(104, 0.4, { slide: -40, vol: 0.16, at: 0.25 }); },
    rubble:  () => { tone(260, 0.08, { type: 'triangle', slide: -140, vol: 0.16 }); noise(0.14, { vol: 0.12, filter: 1500 }); },
    portal:  () => { tone(300, 0.35, { type: 'triangle', slide: 900, vol: 0.2 }); arp([72, 79, 86], 0.05, { vol: 0.07 }); },
    blackhole: () => { tone(200, 0.7, { type: 'triangle', slide: -170, vol: 0.35 }); noise(0.5, { vol: 0.12, filter: 400 }); },
    asteroid: () => { noise(1.1, { vol: 0.14, filter: 700 }); tone(500, 0.9, { type: 'triangle', slide: -350, vol: 0.08 }); },
    bell:    () => arp([84, 79, 84, 79, 84, 79], 0.14, { vol: 0.08 }),
    train:   () => { [0, 0.16, 0.32, 0.48, 0.64].forEach((at) => noise(0.1, { vol: 0.2, filter: 800, at })); tone(330, 0.6, { vol: 0.07 }); tone(415, 0.6, { vol: 0.07 }); },
    chug:    () => [0, 0.16, 0.32, 0.48].forEach((at, i) => noise(0.1, { vol: i % 2 ? 0.18 : 0.28, filter: 800, at })),
    rain:    patter,
    piece:   () => arp([72, 84], 0.04, { type: 'triangle', vol: 0.2 }),
    mix:     () => tone(120, 0.5, { type: 'triangle', slide: 60, vol: 0.2 }),
    invis:   () => { tone(900, 0.4, { type: 'triangle', slide: -700, vol: 0.2 }); arp([84, 79, 76, 72], 0.04, { vol: 0.06 }); },
  };

  /** `volume`, 0 to 1, is for sounds that come from somewhere far away. */
  function sfx(name, volume = 1) {
    if (!ctx || muted || volume < 0.01) return;
    if (!unlocked && ctx.state !== 'running') return; // or they'd all pile up and play at the first key press
    const fn = EFFECTS[name];
    if (!fn) return;
    if (volume < 1) {
      effectsOut = ctx.createGain();
      effectsOut.gain.value = volume;
      effectsOut.connect(master);
    }
    fn();
    effectsOut = master;
  }

  // --------------------------------------------------------------- music ----
  // Songs are MIDI files in assets/music/ (see midi.js for how their parts are
  // played). Edit them in any MIDI editor. Pages served over http (GitHub
  // Pages, a local server) load the files directly; a page opened straight
  // from disk can't, so it uses the copies embedded in music-data.js instead.
  // Run tools/embed-music.py after editing to refresh those copies.
  const SONGS = {};

  async function loadSong(name) {
    for (const ext of ['mid', 'midi']) {
      try {
        const res = await fetch(`assets/music/${name}.${ext}`, { cache: 'no-cache' });
        if (!res.ok) continue;
        SONGS[name] = Midi.parse(await res.arrayBuffer());
        return;
      } catch { break; } // opened from disk: files can't be read at all
    }
    SONGS[name] = Midi.parse(Midi.fromBase64(MUSIC_FILES[name]));
  }
  for (const name of Object.keys(MUSIC_FILES)) {
    loadSong(name)
      .then(() => { if (name === pendingSong) playSong(name); })
      .catch((e) => console.warn(`Song "${name}" failed to load:`, e));
  }

  // How each part sounds (a track's name picks one: see midi.js). Velocity 100 plays at `vol`.
  // Like an old console, they're simple waves: triangle, square, saw and thin "pulse" waves.
  //   waves    [type, pitch multiple, loudness] for each oscillator
  //   attack   seconds to fade in
  //   hold     true: stays at full volume until the note ends. Otherwise it dies away
  //   release  with `hold`: seconds it takes to fade once the note ends
  //   ring     without `hold`: seconds it takes to die away, whatever the note's length
  //   slide    starts this many cents off (100 = one semitone) and slides to the note
  //   fall     starts this many cents above the note and drops to it over the note's length
  //   fly      true: flies past you, from one ear to the other
  //   vibrato  how far the pitch wobbles, in cents
  //   echo     [seconds, loudness] of each repeat; it repeats twice
  //   filter   muffles everything above this frequency
  //   sweep    [from, to, seconds]: a filter that closes (or opens) as the note sounds; `bite` sharpens its edge
  //   air      loudness of the breath in it: a hiss around the note's own pitch
  //   crackle  loudness of sparks: bursts of noise in time with the note's own buzz
  //   made     instead of all that: the function that makes the sound, out of noise
  const PARTS = {
    lead:   { waves: [['triangle', 1, 1]], vol: 0.18 },
    bass:   { waves: [['square', 1, 1]], vol: 0.1 },
    sub:    { waves: [['triangle', 1, 1]], vol: 0.24, attack: 0.01, hold: true },
    pulse:  { waves: [['pulse25', 1, 1]], vol: 0.07, ring: 0.2 },
    reed:   { waves: [['pulse12', 1, 1]], vol: 0.05, attack: 0.06, hold: true },
    saw:    { waves: [['sawtooth', 1, 1]], vol: 0.06, attack: 0.01, hold: true, vibrato: 8, echo: [0.18, 0.35] },
    fuzz:   { waves: [['sawtooth', 0.996, 0.5], ['square', 1.004, 0.5]], vol: 0.06, hold: true, filter: 4500 },
    guitar: { waves: [['pulse25', 1, 1]], vol: 0.07, ring: 0.5, slide: -60, echo: [0.13, 0.25] },
    goo:    { waves: [['square', 1, 1]], vol: 0.08, attack: 0.03, hold: true, slide: -500, slideTime: 0.16, filter: 900 },
    deep:   { waves: [['triangle', 1, 1]], vol: 0.09, attack: 0.12, hold: true, vibrato: 22, echo: [0.4, 0.45], filter: 700 },
    flute:  { waves: [['triangle', 1, 1], ['sine', 2, 0.2]], vol: 0.08, attack: 0.05, hold: true, vibrato: 14 },
    glass:  { waves: [['pulse12', 1, 0.6], ['triangle', 2, 0.5]], vol: 0.11, ring: 0.35, echo: [0.22, 0.4] },
    metal:  { waves: [['square', 1, 0.4], ['triangle', 2.76, 0.6], ['triangle', 5.4, 0.35]], vol: 0.08, ring: 0.55, echo: [0.16, 0.3] }, // off-key overtones clang like struck iron
    bell:   { waves: [['triangle', 1, 0.9], ['triangle', 4, 0.12]], vol: 0.13, ring: 0.9 },
    far:    { waves: [['square', 1, 0.5], ['square', 2, 0.25], ['triangle', 0.5, 0.5]], vol: 0.07, attack: 0.2, hold: true, vibrato: 10, echo: [0.45, 0.5], filter: 1300 },
    organ:  { waves: [['square', 1, 0.5], ['square', 2, 0.3], ['triangle', 0.5, 0.5]], vol: 0.075, attack: 0.01, hold: true, filter: 3000 },
    coil:   { waves: [['pulse4', 1, 1]], vol: 0.13, attack: 0.003, hold: true, crackle: 0.9, echo: [0.09, 0.22], filter: 5500 }, // a singing Tesla coil
    synth:  { waves: [['sawtooth', 0.992, 0.4], ['sawtooth', 1, 0.4], ['sawtooth', 1.008, 0.4]], vol: 0.07, attack: 0.008, hold: true, sweep: [6500, 1500, 0.35], bite: 5, echo: [0.185, 0.35] },
    acid:   { waves: [['sawtooth', 1, 0.8], ['square', 0.5, 0.35]], vol: 0.12, ring: 0.2, sweep: [2600, 260, 0.14], bite: 9 }, // a squelchy synth bass
    laser:  { waves: [['sawtooth', 1, 0.6], ['pulse25', 1.01, 0.6]], vol: 0.055, hold: true, fall: 2600, fly: true, filter: 4200, echo: [0.13, 0.3] }, // pew!
    trumpet: { waves: [['sawtooth', 0.994, 0.55], ['sawtooth', 1.006, 0.55], ['square', 1, 0.25]], vol: 0.15, attack: 0.03, hold: true, slide: -150, slideTime: 0.07, sweep: [220, 1700, 0.14], bite: 4, vibrato: 7, echo: [0.16, 0.2] }, // dark and growling
    trombone: { waves: [['sawtooth', 0.996, 0.6], ['sawtooth', 1.004, 0.6], ['square', 0.5, 0.2]], vol: 0.07, attack: 0.05, hold: true, slide: -200, slideTime: 0.12, sweep: [220, 1700, 0.3], bite: 3 }, // low, snarling brass
    flame:  { made: flame, vol: 0.38 }, // a roar that swells and dies away over the note, with crackles. It has no pitch
    airy:   { waves: [['triangle', 1, 0.8], ['sine', 2, 0.15]], vol: 0.054, attack: 0.09, hold: true, release: 0.3, vibrato: 12, air: 2.3, echo: [0.37, 0.4] }, // a breathy flute
    float:  { waves: [['triangle', 0.996, 0.5], ['triangle', 1.004, 0.5], ['sine', 2, 0.2]], vol: 0.05, attack: 0.45, hold: true, release: 0.9, vibrato: 6, filter: 1800 }, // soft, drifting chords
    gust:   { made: gust, vol: 0.62 }, // wind that swells, whistles faintly around the note and blows past you (or, on low notes, a wave)
    bubble: { waves: [['sine', 1, 1]], vol: 0.19, attack: 0.012, ring: 0.17, slide: -1000, slideTime: 0.1, echo: [0.25, 0.3] }, // blips up to its note
    frost:  { made: frost, vol: 0.36 }, // ice cracking: one sharp snap, then a trickle of smaller ones
    insect: { made: chirr, vol: 0.8 }, // a dry, rattling chirp around the note; held notes swell like a cicada
  };

  /** A square wave that is "up" for only part of each cycle (`duty`), which sounds thinner and reedier. */
  const pulseWaves = {};
  function pulseWave(type) {
    if (!pulseWaves[type]) {
      const duty = { pulse4: 0.04, pulse12: 0.125, pulse25: 0.25 }[type];
      const real = new Float32Array(32);
      for (let n = 1; n < real.length; n++) real[n] = (2 / (n * Math.PI)) * Math.sin(Math.PI * n * duty);
      pulseWaves[type] = ctx.createPeriodicWave(real, new Float32Array(real.length));
    }
    return pulseWaves[type];
  }

  /** One note of a song, and its echoes. */
  let flySide = 1; // each one that flies past comes from the other side to the last
  function playNote(freq, dur, part, velocity, at) {
    flySide = -flySide;
    if (part.made) { part.made(freq, dur, (part.vol * velocity) / 100, at); return; }
    playOnce(freq, dur, part, velocity, at);
    if (!part.echo) return;
    const [delay, loudness] = part.echo;
    playOnce(freq, dur, part, velocity * loudness, at + delay);
    playOnce(freq, dur, part, velocity * loudness * loudness, at + delay * 2);
  }

  function flame(freq, dur, vol, at) {
    const t = ctx.currentTime + at, end = t + dur;
    const src = ctx.createBufferSource(), roar = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = noiseBuffer;
    src.loop = true;
    roar.type = 'lowpass';
    roar.frequency.setValueAtTime(180, t);
    roar.frequency.exponentialRampToValueAtTime(1100, t + dur * 0.6);
    roar.frequency.exponentialRampToValueAtTime(200, end);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + dur * 0.6);
    gain.gain.linearRampToValueAtTime(0.0001, end);
    src.connect(roar).connect(gain).connect(musicBus);
    src.start(t, Math.random());
    src.stop(end + 0.02);
    for (let i = Math.ceil(dur * 7); i > 0; i--) {
      noise(0.012 + Math.random() * 0.02, { vol: vol * (0.3 + Math.random() * 0.7), filter: 2500 + Math.random() * 4000, from: Math.random() * 0.9, at: at + Math.random() * dur, bus: musicBus });
    }
  }

  function gust(freq, dur, vol, at) {
    const t = ctx.currentTime + at, peak = t + dur * 0.55, end = t + dur;
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = noiseBuffer;
    src.loop = true;
    band.type = 'bandpass';
    band.Q.value = 3;
    band.frequency.setValueAtTime(freq * 0.5, t);
    band.frequency.exponentialRampToValueAtTime(freq, peak);
    band.frequency.exponentialRampToValueAtTime(freq * 0.4, end);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, peak);
    gain.gain.linearRampToValueAtTime(0.0001, end);
    flyPast(src.connect(band).connect(gain), t, end).connect(musicBus);
    src.start(t, Math.random());
    src.stop(end + 0.02);
  }

  function frost(freq, dur, vol, at) {
    const snaps = Math.ceil(dur * 9);
    for (let i = 0; i < snaps; i++) {
      const when = (i / snaps) ** 1.5 * dur, loud = i ? 0.15 + Math.random() * 0.35 : 1;
      noise(i ? 0.008 + Math.random() * 0.014 : 0.035, { vol: vol * loud, filter: freq * (1 + Math.random()), from: Math.random() * 0.9, at: at + when, bus: musicBus });
    }
  }

  function chirr(freq, dur, vol, at) {
    const t = ctx.currentTime + at, end = t + dur;
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), wings = ctx.createGain(), beat = ctx.createOscillator(), depth = ctx.createGain(), gain = ctx.createGain();
    src.buffer = noiseBuffer;
    src.loop = true;
    band.type = 'bandpass';
    band.Q.value = 9;
    band.frequency.value = freq;
    wings.gain.value = 0.5; // the wingbeats open and shut it
    depth.gain.value = 0.5;
    beat.frequency.value = 34;
    beat.connect(depth).connect(wings.gain);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + dur * 0.4);
    gain.gain.linearRampToValueAtTime(0.0001, end);
    src.connect(band).connect(wings).connect(gain).connect(musicBus);
    for (const node of [src, beat]) { node.start(t); node.stop(end + 0.02); }
  }

  /** Move a sound from one ear to the other. */
  function flyPast(out, t, end) {
    if (!ctx.createStereoPanner) return out; // (very old browsers have none)
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(-0.9 * flySide, t);
    pan.pan.linearRampToValueAtTime(0.9 * flySide, end);
    return out.connect(pan);
  }

  function playOnce(freq, dur, part, velocity, at) {
    const { waves, vol, attack = 0.005, hold, release = 0.06, ring, slide, slideTime = 0.06, fall, fly, vibrato, filter, sweep, bite = 1, air, crackle } = part;
    const t = ctx.currentTime + at, peak = Math.max(0.0002, (vol * velocity) / 100);
    const end = t + (hold ? dur + release : ring || dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    if (hold) {
      const full = t + Math.min(attack, dur * 0.6);
      gain.gain.linearRampToValueAtTime(peak, full);
      gain.gain.setValueAtTime(peak, Math.max(full, t + dur));
    } else gain.gain.exponentialRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    let out = gain;
    if (filter || sweep) {
      out = ctx.createBiquadFilter();
      out.type = 'lowpass';
      out.Q.value = bite;
      if (sweep) {
        out.frequency.setValueAtTime(sweep[0], t);
        out.frequency.exponentialRampToValueAtTime(sweep[1], t + sweep[2]);
      } else out.frequency.value = filter;
      gain.connect(out);
    }
    if (fly) out = flyPast(out, t, end);
    out.connect(musicBus);
    if (air) {
      const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), level = ctx.createGain();
      src.buffer = noiseBuffer;
      src.loop = true;
      band.type = 'bandpass';
      band.frequency.value = freq * 2;
      band.Q.value = 2.5;
      level.gain.value = air;
      src.connect(band).connect(level).connect(gain);
      src.start(t, Math.random());
      src.stop(end + 0.02);
    }
    let wobble = null;
    if (vibrato) {
      const lfo = ctx.createOscillator();
      wobble = ctx.createGain();
      lfo.frequency.value = 5;
      wobble.gain.value = vibrato;
      lfo.connect(wobble);
      lfo.start(t);
      lfo.stop(end + 0.02);
    }
    for (const [type, multiple, loudness] of waves) {
      const osc = ctx.createOscillator(), level = ctx.createGain();
      if (type.startsWith('pulse')) osc.setPeriodicWave(pulseWave(type));
      else osc.type = type;
      osc.frequency.value = freq * multiple;
      if (slide) {
        osc.detune.setValueAtTime(slide, t);
        osc.detune.linearRampToValueAtTime(0, t + slideTime);
      }
      if (fall) {
        osc.detune.setValueAtTime(fall, t);
        osc.detune.linearRampToValueAtTime(0, t + dur * 0.7);
      }
      if (wobble) wobble.connect(osc.detune);
      level.gain.value = loudness;
      osc.connect(level).connect(gain);
      if (crackle) { // each cycle of the wave lets through a spark of noise
        const src = ctx.createBufferSource(), spark = ctx.createGain(), sparks = ctx.createGain();
        src.buffer = noiseBuffer;
        src.loop = true;
        spark.gain.value = 0;
        osc.connect(spark.gain);
        sparks.gain.value = crackle;
        src.connect(spark).connect(sparks).connect(gain);
        src.start(t, Math.random());
        src.stop(end + 0.02);
      }
      osc.start(t);
      osc.stop(end + 0.02);
    }
  }

  // Pitched drums, by General MIDI number: toms, then bongos and congas. [Hz, seconds]
  const PITCHED_DRUMS = { 41: [95, 0.2], 43: [120, 0.18], 45: [150, 0.17], 47: [185, 0.15], 60: [430, 0.08], 61: [300, 0.1], 62: [340, 0.05], 63: [240, 0.13], 64: [180, 0.16] };
  /** Drum notes (General MIDI numbers): kicks, snares/claps, toms, bongos, hi-hats/cymbals. */
  function drum(note, velocity, at) {
    const v = velocity / 100;
    if (PITCHED_DRUMS[note]) {
      const [hz, dur] = PITCHED_DRUMS[note];
      tone(hz, dur, { type: 'triangle', vol: 0.3 * v, slide: -hz * 0.3, at, bus: musicBus });
    } else if (note <= 36) tone(110, 0.09, { type: 'triangle', vol: 0.3 * v, slide: -70, at, bus: musicBus });
    else if (note <= 40) noise(0.07, { vol: 0.12 * v, at, filter: 3000, bus: musicBus });
    else noise(note === 46 || note === 49 ? 0.16 : 0.03, { vol: 0.06 * v, at, filter: 9000, bus: musicBus }); // open hat and crash ring longer
  }

  let song = null;
  let pendingSong = null;
  let schedulerId = null;
  // Playback position: `cursorTick` in the song is heard at audio time `cursorTime`.
  let cursorTick = 0;
  let cursorTime = 0;

  /** Every 25 ms, queue the notes due in the next ~0.12 s. */
  function scheduler() {
    if (!ctx || !song) return;
    const ticksPerSec = (song.ppq * song.bpm * tempo) / 60;
    const windowEnd = ctx.currentTime + 0.12;
    if (cursorTime < ctx.currentTime) cursorTime = ctx.currentTime; // after a stall, don't play catch-up
    const endTick = cursorTick + (windowEnd - cursorTime) * ticksPerSec;
    // The window may run past the loop point, so look at this lap and the next.
    for (const lap of [0, song.loopTicks]) {
      for (const n of song.notes) {
        const tick = n.tick + lap;
        if (tick < cursorTick || tick >= endTick) continue;
        const at = cursorTime + (tick - cursorTick) / ticksPerSec - ctx.currentTime;
        if (n.part === 'drums') { drum(n.note, n.velocity, at); continue; }
        playNote(midi(n.note), n.length / ticksPerSec, PARTS[n.part], n.velocity, at);
      }
    }
    cursorTick = endTick;
    cursorTime = windowEnd;
    if (cursorTick >= song.loopTicks) cursorTick -= song.loopTicks;
  }

  // Multiplier on every song's speed (1 = as written). Changes take effect
  // within a fraction of a second, so the music can speed up smoothly.
  let tempo = 1;
  function setTempo(value) { tempo = value; }

  function playSong(name) {
    pendingSong = name;
    if (!ctx || !SONGS[name]) return; // starts once sound is allowed and the song has loaded
    if (song === SONGS[name] && schedulerId) return;
    song = SONGS[name];
    cursorTick = 0;
    cursorTime = ctx.currentTime + 0.05;
    if (!schedulerId) schedulerId = setInterval(scheduler, 25);
  }

  function stopSong() {
    song = null;
    pendingSong = null;
  }

  return { start, unlock, sfx, playSong, stopSong, setMuted, setTempo };
})();
