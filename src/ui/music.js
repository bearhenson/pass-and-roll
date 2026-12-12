// Background music: three little jazz combos that play live in the browser with the Web
// Audio API. Every note is made here in code, so there are no music files: the music works
// offline and is all our own. A small "band" (bass, keys, drums and a lead) follows a chord
// chart; the lead improvises from the chords, with the same tune each time round.

import { audioContext } from './sound.js';

// ---------- the charts ----------
// Each chord: [bass root, ...voicing] as MIDI note numbers (60 = middle C).
const C = {
  Gm9: [43, 58, 62, 65, 69], C13: [36, 58, 62, 64, 69], Fmaj9: [41, 57, 60, 64, 67], Dm9: [38, 53, 57, 60, 64],
  C7b9: [36, 58, 61, 64, 67], Fmaj7: [41, 53, 57, 60, 64], F6: [41, 57, 62, 65, 69], Am7: [45, 55, 60, 64, 67],
  Cm7: [36, 58, 63, 67, 70], F7: [41, 57, 60, 63, 67], Bbmaj7: [46, 57, 62, 65, 69], G7: [43, 59, 62, 65, 69],
  Bb6: [46, 55, 62, 65, 67], Fm7: [41, 56, 60, 63, 67], Bb7: [46, 56, 62, 65, 68], Ebmaj7: [39, 55, 58, 62, 67],
  Ab7: [44, 54, 60, 63, 66], Dm7: [38, 53, 57, 60, 65], Cmaj9: [36, 52, 55, 59, 62], Em7: [40, 55, 59, 62, 64],
  A7b9: [45, 55, 58, 61, 64], Dm9b: [38, 57, 60, 64, 65], G13: [43, 53, 57, 59, 64], Cmaj7: [36, 52, 55, 59, 64],
};

export const TRACKS = {
  lounge: {
    name: 'Late Night Lounge', bpm: 84, swing: true, feel: 'lounge',
    bars: [['Gm9'], ['C13'], ['Fmaj9'], ['Dm9'], ['Gm9'], ['C7b9'], ['Fmaj7'], ['Am7', 'Dm9']],
    scale: [65, 67, 69, 70, 72, 74, 76, 77, 79, 81], // F major, up high
  },
  bebop: {
    name: 'Bebop Breakfast', bpm: 152, swing: true, feel: 'bebop',
    bars: [['Cm7', 'F7'], ['Bbmaj7', 'G7'], ['Cm7', 'F7'], ['Bb6'], ['Fm7', 'Bb7'], ['Ebmaj7', 'Ab7'], ['Dm7', 'G7'], ['Cm7', 'F7']],
    scale: [65, 67, 69, 70, 72, 74, 75, 77, 79, 81, 82], // Bb major
  },
  bossa: {
    name: 'Bossa Breeze', bpm: 118, swing: false, feel: 'bossa',
    bars: [['Cmaj9'], ['Cmaj9'], ['Dm9b'], ['G13'], ['Em7'], ['A7b9'], ['Dm7'], ['G13']],
    scale: [64, 65, 67, 69, 71, 72, 74, 76, 77, 79], // C major
  },
};

const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// A small repeatable random number generator, so the lead plays the same tune each loop.
function rand(seed) {
  let h = seed * 2654435761 >>> 0;
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
}

// ---------- the instruments ----------
function makeNoise(a) {
  const buf = a.createBuffer(1, a.sampleRate, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function envGain(a, out, t, peak, attack, decay) {
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  g.connect(out);
  return g;
}

function osc(a, type, freq, t, dur, dest) {
  const o = a.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.05);
  return o;
}

const INSTR = {
  // Upright bass: a round, plucked low note.
  bass(a, out, t, m, dur) {
    const g = envGain(a, out, t, 0.5, 0.01, Math.max(0.25, dur));
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(g);
    osc(a, 'triangle', hz(m), t, dur + 0.3, lp);
    osc(a, 'sine', hz(m + 12), t, 0.12, envGain(a, out, t, 0.08, 0.005, 0.1));
  },
  // Electric piano: soft bell-like tone with a slow tremolo.
  keys(a, out, t, m, dur, vel = 0.11) {
    const g = envGain(a, out, t, vel, 0.01, dur + 0.6);
    const trem = a.createGain(); trem.gain.value = 1; trem.connect(g);
    const lfo = a.createOscillator(); lfo.frequency.value = 4.5;
    const depth = a.createGain(); depth.gain.value = 0.25; lfo.connect(depth).connect(trem.gain);
    lfo.start(t); lfo.stop(t + dur + 0.7);
    osc(a, 'sine', hz(m), t, dur + 0.6, trem);
    osc(a, 'sine', hz(m) * 4.01, t, 0.25, envGain(a, out, t, vel * 0.25, 0.003, 0.2));
  },
  // Nylon guitar for the bossa: a quick, soft pluck.
  guitar(a, out, t, m, dur, vel = 0.1) {
    const g = envGain(a, out, t, vel, 0.004, Math.min(1.2, dur + 0.3));
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.connect(g);
    osc(a, 'triangle', hz(m), t, dur + 0.4, lp);
    osc(a, 'sawtooth', hz(m), t, 0.06, envGain(a, out, t, vel * 0.15, 0.002, 0.05));
  },
  // Vibraphone lead (lounge).
  vibes(a, out, t, m, dur) {
    const g = envGain(a, out, t, 0.12, 0.005, dur + 0.8);
    const trem = a.createGain(); trem.connect(g);
    const lfo = a.createOscillator(); lfo.frequency.value = 5.5;
    const depth = a.createGain(); depth.gain.value = 0.35; lfo.connect(depth).connect(trem.gain);
    lfo.start(t); lfo.stop(t + dur + 0.9);
    osc(a, 'sine', hz(m), t, dur + 0.8, trem);
    osc(a, 'sine', hz(m) * 3.98, t, 0.15, envGain(a, out, t, 0.03, 0.002, 0.12));
  },
  // Muted horn lead (bebop): a soft, reedy tone with a touch of vibrato.
  horn(a, out, t, m, dur) {
    const g = envGain(a, out, t, 0.07, 0.03, dur * 0.9);
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 2; lp.connect(g);
    const o = osc(a, 'sawtooth', hz(m), t, dur, lp);
    const vib = a.createOscillator(); vib.frequency.value = 5;
    const vd = a.createGain(); vd.gain.value = hz(m) * 0.006; vib.connect(vd).connect(o.frequency);
    vib.start(t + 0.08); vib.stop(t + dur + 0.05);
  },
  // Breathy flute lead (bossa).
  flute(a, out, t, m, dur) {
    const g = envGain(a, out, t, 0.09, 0.05, dur + 0.15);
    const o = osc(a, 'sine', hz(m), t, dur + 0.2, g);
    const vib = a.createOscillator(); vib.frequency.value = 4.8;
    const vd = a.createGain(); vd.gain.value = hz(m) * 0.005; vib.connect(vd).connect(o.frequency);
    vib.start(t); vib.stop(t + dur + 0.2);
  },
};

// Drums made of filtered noise and a soft kick.
function hit(a, out, noise, t, { freq = 8000, q = 1, type = 'highpass', vel = 0.1, decay = 0.08, attack = 0.002 }) {
  const src = a.createBufferSource(); src.buffer = noise;
  const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  src.connect(f).connect(envGain(a, out, t, vel, attack, decay));
  src.start(t, Math.random() * 0.5); src.stop(t + attack + decay + 0.05);
}
const ride = (a, o, n, t, v = 0.05) => hit(a, o, n, t, { freq: 7000, vel: v, decay: 0.22 });
const hat = (a, o, n, t, v = 0.04) => hit(a, o, n, t, { freq: 9000, vel: v, decay: 0.04 });
const brush = (a, o, n, t, v = 0.05) => hit(a, o, n, t, { type: 'bandpass', freq: 3500, q: 0.6, vel: v, decay: 0.18, attack: 0.04 });
const rim = (a, o, n, t, v = 0.08) => hit(a, o, n, t, { type: 'bandpass', freq: 1900, q: 6, vel: v, decay: 0.03 });
const shaker = (a, o, n, t, v = 0.025) => hit(a, o, n, t, { type: 'bandpass', freq: 6000, q: 1.5, vel: v, decay: 0.05, attack: 0.01 });
function kick(a, out, t, vel = 0.25) {
  const g = envGain(a, out, t, vel, 0.003, 0.25);
  const o = osc(a, 'sine', 90, t, 0.3, g);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.2);
}

// ---------- the band ----------
let player = null;

function chordAt(track, bar, half) {
  const names = track.bars[bar % track.bars.length];
  return C[names[Math.min(names.length - 1, half)]];
}

// Walking bass: chord tones on the beat, stepping towards the next chord.
function walkingNote(track, bar, beat, r) {
  const ch = chordAt(track, bar, beat >= 2 ? 1 : 0);
  const root = ch[0];
  if (beat === 0 || (beat === 2 && track.bars[bar % track.bars.length].length > 1)) return root;
  if (beat === 3) { // approach the next root from a step above or below
    const next = chordAt(track, bar + 1, 0)[0];
    return next + (r() < 0.5 ? -1 : 2);
  }
  const tones = [root + 3 + (ch[2] % 12 === (root + 4) % 12 ? 1 : 0), root + 7, root + 10, root + 12];
  return tones[Math.floor(r() * tones.length)];
}

function scheduleBar(p, bar, t0) {
  const { a, out, noise, track } = p;
  const beat = 60 / track.bpm;
  const off = track.swing ? beat * 2 / 3 : beat / 2; // where the "and" of a beat falls
  const at = (step) => t0 + Math.floor(step / 2) * beat + (step % 2 ? off : 0);
  const r = rand(1000 + (bar % 16) * 31 + track.bpm);

  // Bass.
  if (track.feel === 'bossa') {
    const ch = chordAt(track, bar, 0);
    INSTR.bass(a, out, at(0), ch[0], beat * 1.4);
    INSTR.bass(a, out, at(3), ch[0] + 7, beat * 0.5);
    INSTR.bass(a, out, at(4), ch[0] + 7, beat * 1.4);
  } else {
    for (let b = 0; b < 4; b++) INSTR.bass(a, out, at(b * 2), walkingNote(track, bar, b, r), beat * 0.9);
  }

  // Chords.
  const comp = { lounge: [[0, 3.2], [5, 1.2]], bebop: [[0, 0.5], [3, 0.4], [5, 0.3]], bossa: bar % 2 ? [[1, 0.4], [4, 0.4], [6, 0.8]] : [[0, 0.4], [3, 0.4], [6, 0.8]] }[track.feel];
  for (const [step, len] of comp) {
    if (track.feel === 'lounge' && step === 5 && r() < 0.5) continue;
    const ch = chordAt(track, bar, step >= 4 ? 1 : 0);
    ch.slice(1).forEach((m, k) => {
      const tt = at(step) + (track.feel === 'bossa' ? k * 0.012 : 0); // a guitar strum
      if (track.feel === 'bossa') INSTR.guitar(a, out, tt, m, beat * len);
      else INSTR.keys(a, out, tt, m, beat * len, track.feel === 'bebop' ? 0.08 : 0.1);
    });
  }

  // Drums.
  for (let s = 0; s < 8; s++) {
    const t = at(s);
    if (track.feel === 'lounge') {
      if (s % 2 === 0) ride(a, out, noise, t, 0.03);
      if (s === 2 || s === 6) brush(a, out, noise, t, 0.06);
      if (s === 5 || s === 7) ride(a, out, noise, t, 0.02);
    } else if (track.feel === 'bebop') {
      if ([0, 2, 3, 4, 6, 7].includes(s)) ride(a, out, noise, t, s % 2 ? 0.03 : 0.05);
      if (s === 2 || s === 6) hat(a, out, noise, t, 0.05);
      if (r() < 0.12) rim(a, out, noise, t, 0.04); // snare "comping"
    } else {
      shaker(a, out, noise, t, s % 2 ? 0.02 : 0.03);
      if ((bar % 2 ? [2, 5] : [0, 3, 6]).includes(s)) rim(a, out, noise, t, 0.06);
      if (s === 0 || s === 3) kick(a, out, t, 0.18);
    }
  }

  // Lead: plays two bars, rests two, so it breathes.
  if (bar % 4 < 2) {
    const lead = { lounge: INSTR.vibes, bebop: INSTR.horn, bossa: INSTR.flute }[track.feel];
    const busy = { lounge: 0.45, bebop: 0.75, bossa: 0.5 }[track.feel];
    let idx = p.leadIdx ?? 4;
    for (let s = 0; s < 8; s++) {
      if (r() > busy) continue;
      // Step around the scale, landing on chord tones on the beat.
      idx = Math.max(0, Math.min(track.scale.length - 1, idx + [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)]));
      let m = track.scale[idx];
      if (s % 2 === 0) {
        const tones = chordAt(track, bar, s >= 4 ? 1 : 0).slice(1).map((n) => n + 12);
        m = tones.reduce((best, n) => (Math.abs(n - m) < Math.abs(best - m) ? n : best), tones[0]);
      }
      const len = (r() < 0.3 ? 2 : 1) * (s % 2 ? beat - off : off);
      lead(a, out, at(s), m, Math.max(0.12, len * 0.95));
    }
    p.leadIdx = idx;
  }
}

function tick() {
  const p = player;
  if (!p) return;
  const barLen = (60 / p.track.bpm) * 4;
  while (p.nextBarTime < p.a.currentTime + 0.6) {
    scheduleBar(p, p.bar, p.nextBarTime);
    p.bar += 1;
    p.nextBarTime += barLen;
  }
}

export function stopMusic() {
  if (!player) return;
  const p = player;
  player = null;
  clearInterval(p.timer);
  const t = p.a.currentTime;
  p.master.gain.cancelScheduledValues(t);
  p.master.gain.setValueAtTime(p.master.gain.value, t);
  p.master.gain.linearRampToValueAtTime(0, t + 0.6);
  setTimeout(() => p.master.disconnect(), 900);
}

// Start a track ('lounge', 'bebop' or 'bossa'). Call it from a tap: browsers only let a
// page make sound after the person has touched it.
export function playMusic(id) {
  if (player?.id === id) return;
  stopMusic();
  const track = TRACKS[id];
  const a = audioContext();
  if (!track || !a) return;
  const master = a.createGain();
  master.gain.setValueAtTime(0, a.currentTime);
  master.gain.linearRampToValueAtTime(0.55, a.currentTime + 1.5);
  // A gentle low-pass and a little room echo make the band sit behind the game sounds.
  const tone = a.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 5000;
  const echo = a.createDelay(); echo.delayTime.value = 0.18;
  const fb = a.createGain(); fb.gain.value = 0.18;
  const wet = a.createGain(); wet.gain.value = 0.2;
  tone.connect(master);
  tone.connect(echo); echo.connect(fb).connect(echo); echo.connect(wet).connect(master);
  master.connect(a.destination);
  player = { id, track, a, master, out: tone, noise: makeNoise(a), bar: 0, nextBarTime: a.currentTime + 0.15 };
  tick();
  player.timer = setInterval(tick, 100);
}

export const musicPlaying = () => player?.id ?? null;
