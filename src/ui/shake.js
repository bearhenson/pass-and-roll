// Shake to roll: works out from the phone's motion when you start shaking it, when to rattle
// the cup, and when you've stopped, so the dice pour out. Pure logic (no DOM), brought
// over from Liar's Dice, so it can be tested in Node. The app feeds it how hard the phone is moving and the time.
//
// Two strong jolts within half a second start a shake, so a phone being passed around or
// set down doesn't roll by accident. "Hard" needs a real shake; "Light" reacts to a gentler one.
//
// Holding the Roll button shakes the cup too: RollHold, below, tells a hold from a quick tap.

export const SHAKE_FORCE = { light: 13, hard: 22 }; // m/s², not counting gravity
const STOP_MS = 350; // this long without shaking and the dice pour out
const MIN_MS = 500; // a shake always rattles at least this long
const RATTLE_MS = 70; // at most one rattle sound this often
const QUIET_MS = 1200; // after a roll, wait before a new shake can start

export class ShakeDetector {
  constructor(level = 'off') { this.setLevel(level); }

  setLevel(level) {
    this.level = SHAKE_FORCE[level] ? level : 'off';
    this.reset();
  }

  reset() {
    this.active = false; this.jolts = []; this.quietUntil = 0; this.peak = 0;
    this.started = 0; this.last = 0; this.lastRattle = 0;
  }

  /** force: how hard the phone is moving (m/s²). t: time in ms. Returns 'start', 'rattle' or null. */
  feed(force, t) {
    const need = SHAKE_FORCE[this.level];
    if (!need) return null;
    if (!this.active) {
      if (t < this.quietUntil || force < need) return null;
      this.jolts = this.jolts.filter((j) => t - j < 500);
      this.jolts.push(t);
      if (this.jolts.length < 2) return null;
      Object.assign(this, { active: true, jolts: [], started: t, last: t, lastRattle: t, peak: force });
      return 'start';
    }
    if (force < need * 0.6) return null;
    this.last = t;
    this.peak = Math.max(this.peak, force);
    if (t - this.lastRattle < RATTLE_MS) return null;
    this.lastRattle = t;
    return 'rattle';
  }

  /** Call often. True once, when the shaking has stopped and the dice should pour out. */
  tick(t) {
    if (!this.active) return false;
    // There's no time limit: the fun is in shaking for as long as you like.
    if (t - this.last <= STOP_MS || t - this.started <= MIN_MS) return false;
    this.active = false;
    this.quietUntil = t + QUIET_MS;
    return true;
  }

  /** How hard to throw: a harder shake throws harder (0.85 to 1.45, like a flick). */
  power() { return Math.max(0.85, Math.min(1.45, 0.85 + this.peak / 60)); }
}

const HOLD_MS = 200; // press Roll this long and it's a hold; any shorter is a tap
const HOLD_MIN_MS = 1500; // a hold shakes at least as long as a tap's roll does

/** Holding the Roll button: the cup shakes until you let go. Times are in ms. */
export class RollHold {
  constructor() { this.reset(); }

  reset() { this.pressed = false; this.held = false; this.at = 0; }

  press(t) { this.pressed = true; this.held = false; this.at = t; }

  /** Call often. True once, when a press has lasted long enough to be a hold. */
  tick(t) {
    if (!this.pressed || this.held || t - this.at < HOLD_MS) return false;
    this.held = true;
    return true;
  }

  release() { this.pressed = false; }

  /** Should the cup still be shaking? */
  shaking(t) { return this.held && (this.pressed || t - this.at < HOLD_MIN_MS); }
}

// How hard the phone is moving, from a devicemotion event (m/s², without gravity).
export function motionForce(e) {
  const a = e.acceleration?.x != null ? e.acceleration : null;
  const g = e.accelerationIncludingGravity;
  if (a) return Math.hypot(a.x, a.y, a.z);
  if (g?.x != null) return Math.abs(Math.hypot(g.x, g.y, g.z) - 9.81);
  return 0;
}
