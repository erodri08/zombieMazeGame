'use strict';
// =============================================================================
//  A small reader for standard MIDI files (.mid), used for the game's music
//  in assets/music/. It turns a file into a list of notes the chiptune synth
//  in audio.js can play:
//
//    { ppq, bpm, loopTicks, notes: [{ tick, length, note, velocity, part }] }
//
//  Each note goes to one of three chiptune parts:
//    'drums'  MIDI channel 10, or a track whose name contains "drum"
//    'bass'   a track whose name contains "bass"           (square wave)
//    'lead'   a track whose name contains "lead"/"melody"  (soft triangle)
//  Unnamed parts: the first is the lead, any others play as bass.
//
//  The song loops after its last bar (rounded up to a whole bar), and plays at
//  its first tempo marking. Tempo changes later in the file are ignored.
// =============================================================================
const Midi = (() => {
  function parse(buffer) {
    const bytes = new Uint8Array(buffer);
    let pos = 0;
    const u8 = () => bytes[pos++];
    const u16 = () => (bytes[pos++] << 8) | bytes[pos++];
    const u32 = () => ((bytes[pos++] << 24) | (bytes[pos++] << 16) | (bytes[pos++] << 8) | bytes[pos++]) >>> 0;
    const text = (n) => String.fromCharCode(...bytes.subarray(pos, (pos += n)));
    const vlq = () => {
      let n = 0, b;
      do { b = u8(); n = (n << 7) | (b & 0x7f); } while (b & 0x80);
      return n;
    };

    if (text(4) !== 'MThd') throw new Error('not a MIDI file');
    const headerLen = u32();
    const format = u16();
    const trackCount = u16();
    const division = u16();
    pos = 8 + headerLen;
    const ppq = division & 0x8000 ? 480 : division; // time-code timing is rare; treat as 480

    let bpm = 120, beatsPerBar = 4, tempoSet = false, endTick = 0;
    const notes = [];
    const partNames = {}; // part key -> track name
    for (let t = 0; t < trackCount && pos < bytes.length; t++) {
      if (text(4) !== 'MTrk') throw new Error('bad track');
      const trackEnd = u32() + pos;
      let tick = 0, status = 0, trackName = '';
      const open = {}; // `${channel}:${note}` -> started notes
      while (pos < trackEnd) {
        tick += vlq();
        let byte = bytes[pos];
        if (byte & 0x80) { status = byte; pos++; } else byte = status; // running status
        const kind = status & 0xf0, channel = status & 0x0f;
        if (status === 0xff) { // meta event
          const type = u8(), len = vlq(), start = pos;
          if (type === 0x51 && !tempoSet) { bpm = 60000000 / ((bytes[pos] << 16) | (bytes[pos + 1] << 8) | bytes[pos + 2]); tempoSet = true; }
          if (type === 0x58) beatsPerBar = bytes[pos] * (4 / Math.pow(2, bytes[pos + 1]));
          if (type === 0x03) trackName = text(len);
          pos = start + len;
        } else if (status === 0xf0 || status === 0xf7) { // system exclusive
          pos += vlq();
        } else if (kind === 0x90 || kind === 0x80) {
          const note = u8(), velocity = u8();
          const key = `${channel}:${note}`;
          const part = format === 0 ? `c${channel}` : `t${t}c${channel}`;
          if (kind === 0x90 && velocity > 0) {
            (open[key] = open[key] || []).push({ tick, note, velocity, part, channel });
          } else if (open[key] && open[key].length) {
            const n = open[key].shift();
            n.length = Math.max(1, tick - n.tick);
            notes.push(n);
          }
        } else if (kind === 0xc0 || kind === 0xd0) {
          pos += 1;
        } else {
          pos += 2; // other channel messages carry two data bytes
        }
      }
      // Notes never switched off end where the track ends.
      for (const list of Object.values(open)) for (const n of list) { n.length = Math.max(1, tick - n.tick); notes.push(n); }
      for (const n of notes) if (n.part.startsWith(format === 0 ? 'c' : `t${t}c`) && !(n.part in partNames)) partNames[n.part] = trackName;
      endTick = Math.max(endTick, tick);
      pos = trackEnd;
    }

    // Decide which chiptune part each MIDI part plays.
    const roles = {};
    let leadTaken = false;
    for (const part of Object.keys(partNames).sort(byTrackThenChannel)) {
      const name = (partNames[part] || '').toLowerCase();
      const isDrumChannel = notes.some((n) => n.part === part && n.channel === 9);
      if (isDrumChannel || name.includes('drum')) roles[part] = 'drums';
      else if (name.includes('bass')) roles[part] = 'bass';
      else if (name.includes('lead') || name.includes('melody')) { roles[part] = 'lead'; leadTaken = true; }
    }
    for (const part of Object.keys(partNames).sort(byTrackThenChannel)) {
      if (roles[part]) continue;
      roles[part] = leadTaken ? 'bass' : 'lead';
      leadTaken = true;
    }

    const lastNoteEnd = notes.reduce((m, n) => Math.max(m, n.tick + n.length), 0);
    const bar = Math.round(ppq * beatsPerBar);
    const loopTicks = Math.max(bar, Math.ceil(Math.max(endTick, lastNoteEnd - 1) / bar) * bar);
    return {
      ppq, bpm, loopTicks,
      notes: notes
        .map((n) => ({ tick: n.tick, length: n.length, note: n.note, velocity: n.velocity, part: roles[n.part] }))
        .sort((a, b) => a.tick - b.tick),
    };
  }

  /** Sort part keys like "t2c9" by track number, then channel. */
  function byTrackThenChannel(a, b) {
    const num = (k) => k.match(/\d+/g).map(Number);
    const [ta, ca = ta] = num(a), [tb, cb = tb] = num(b);
    return ta - tb || ca - cb;
  }

  /** Decode a base64 string (the embedded copies in music-data.js) to bytes. */
  function fromBase64(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  }

  return { parse, fromBase64 };
})();
