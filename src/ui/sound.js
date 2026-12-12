// Tiny sound effects made on the fly with the Web Audio API: no sound files to download,
// so they work offline. Every function is silent when muted or when audio isn't available.

let ctx = null;
let muted = false;

export const setMuted = (m) => { muted = !!m; };
export const isMuted = () => muted;

// The shared audio context (also used by the music player), or null if audio isn't available.
export function audioContext() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}

function audio() {
  if (muted) return null;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}

// A short burst of filtered noise: one die clacking on the table.
function clack(a, when, gain = 0.25) {
  const len = Math.floor(a.sampleRate * 0.04);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800 + Math.random() * 1600;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(a.destination);
  src.start(when);
}

function tone(a, freq, when, dur, gain = 0.18, type = 'triangle') {
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(gain, when + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(g).connect(a.destination);
  osc.start(when);
  osc.stop(when + dur + 0.05);
}

export function playRoll(diceCount = 5) {
  const a = audio(); if (!a) return;
  const t = a.currentTime;
  const hits = 4 + diceCount * 2;
  for (let i = 0; i < hits; i++) clack(a, t + (i / hits) * 0.45 + Math.random() * 0.03, 0.12 + Math.random() * 0.15);
}

export function playScore() {
  const a = audio(); if (!a) return;
  const t = a.currentTime;
  tone(a, 660, t, 0.12, 0.12);
  tone(a, 990, t + 0.07, 0.18, 0.1);
}

export function playFanfare() {
  const a = audio(); if (!a) return;
  const t = a.currentTime;
  [523, 659, 784, 1047].forEach((f, i) => tone(a, f, t + i * 0.11, 0.25, 0.16));
  tone(a, 1047, t + 0.48, 0.7, 0.14);
  tone(a, 784, t + 0.48, 0.7, 0.1);
}

// One die hitting the table, a wall or another die. strength: 0 to 1.
let lastHit = 0;
export function playHit(strength = 0.5) {
  const a = audio(); if (!a) return;
  const now = a.currentTime;
  if (now - lastHit < 0.018) return; // a pile-up of hits in the same instant sounds like one
  lastHit = now;
  clack(a, now, 0.05 + 0.3 * strength);
}

// A soft "pop" for taps such as holding a die.
export function playTap() {
  const a = audio(); if (!a) return;
  tone(a, 880, a.currentTime, 0.07, 0.06, 'sine');
}


// A two-note doorbell, "ding-dong", for a full house.
export function playDoorbell() {
  const a = audio(); if (!a) return;
  const t = a.currentTime;
  const bell = (f, when) => {
    tone(a, f, when, 1.3, 0.2, 'sine');
    tone(a, f * 2.01, when, 0.6, 0.05, 'sine'); // a little shimmer on top
  };
  bell(659, t); // E
  bell(523, t + 0.42); // C
}

// Breathy noise that sweeps up and away, for a straight.
export function playWhoosh() {
  const a = audio(); if (!a) return;
  const t = a.currentTime;
  const len = 0.7;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource(); src.buffer = buf;
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(300, t);
  bp.frequency.exponentialRampToValueAtTime(4200, t + len * 0.8);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5, t + len * 0.45);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(bp).connect(g).connect(a.destination);
  src.start(t); src.stop(t + len);
}

// Fireworks: rising whistles that burst into crackles, over a fanfare. For 5 of a Kind.
export function playFireworks() {
  const a = audio(); if (!a) return;
  const t0 = a.currentTime;
  playFanfare();
  for (let k = 0; k < 5; k++) {
    const t = t0 + 0.3 + k * 0.42;
    const o = a.createOscillator(); const g = a.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(700 + k * 60, t);
    o.frequency.exponentialRampToValueAtTime(2200 + k * 100, t + 0.35);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.4);
    // The burst: a quick thump, then a scatter of clicks.
    clack(a, t + 0.4, 0.45);
    for (let c = 0; c < 9; c++) clack(a, t + 0.45 + Math.random() * 0.45, 0.05 + Math.random() * 0.1);
  }
}

// A rising three-note "ta-da" for a new leader.
export function playLead() {
  const a = audio(); if (!a) return;
  const t = a.currentTime;
  [587, 740, 880].forEach((f, i) => tone(a, f, t + i * 0.09, 0.35, 0.13));
}
