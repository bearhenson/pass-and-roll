// The dice table: real 3D dice (CSS 3D cubes) that tumble across a felt tray using the
// throws worked out in physics.js. Held dice slide down onto the rail nearest the player.
//
// The table never decides a number. It is told what the dice show and animates to it.

import { cupHTML, paintCup } from './cups.js';
import { simulateThrow, restingOrientation, qMatrix, qRotate, qSlerp, FACE_ROT, FACE_NORMAL } from './physics.js';

const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const LIGHT = (() => { const v = [-0.35, -0.55, 0.76]; const n = Math.hypot(...v); return v.map((c) => c / n); })();
// Calm motion is the game's own setting (Menu > Calm motion), not the phone's Reduce Motion,
// so every device shows the full 3D roll unless the family turns it down here.
const reducedMotion = () => document.documentElement.classList.contains('calm');

function faceHTML(value, color) {
  const cells = Array.from({ length: 9 }, (_, k) => {
    if (k === 1 && color) return `<span class="mark ${color}"></span>`;
    return `<span class="pip${PIPS[value].includes(k) ? '' : ' off'}"></span>`;
  }).join('');
  return `<div class="face" data-v="${value}">${cells}</div>`;
}

// matrix3d() for a rotation plus a move, from our row-major matrix.
function css(q, tx = 0, ty = 0, tz = 0) {
  const m = qMatrix(q);
  return `matrix3d(${m[0][0]},${m[1][0]},${m[2][0]},0,${m[0][1]},${m[1][1]},${m[2][1]},0,${m[0][2]},${m[1][2]},${m[2][2]},0,${tx},${ty},${tz},1)`;
}

const PLAYBACK = 0.78; // roll playback speed (1 = as simulated)
const ease = (t) => 1 - (1 - t) ** 3;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class DiceTable {
  /**
   * el: an empty element to draw in. count: number of dice.
   * onTap(i): called when a resting die is tapped. onHit(strength): a die hit something.
   * rail: whether to show the hold rail (the home screen's toy dice don't need one).
   */
  constructor(el, { count = 5, onTap = () => {}, onHit = () => {}, onFlick = null, onCup = () => {}, rail = true, compact = false } = {}) {
    this.el = el;
    this.count = count;
    this.onTap = onTap;
    this.onHit = onHit;
    this.onFlick = onFlick;
    this.hasRail = rail;
    this.compact = compact;
    this.busy = false;
    this.anim = null;
    this.dice = Array.from({ length: count }, (_, i) => ({
      value: (i % 6) + 1, color: null, held: false, x: 0, y: 0, z: 0, q: restingOrientation((i % 6) + 1, 0), home: null,
    }));

    el.classList.add('dice-table');
    el.innerHTML = `
      <div class="stage"><div class="floor">
        <div class="felt"></div>
        ${rail ? '<div class="rail"><span>HOLD</span></div>' : ''}
        ${this.dice.map((_, i) => `
          <div class="shadow" data-i="${i}"></div>
          <div class="die3d" data-i="${i}" aria-hidden="true">
            <div class="core cx"></div><div class="core cy"></div><div class="core cz"></div>
            ${[1, 2, 3, 4, 5, 6].map((v) => faceHTML(v, null)).join('')}
          </div>`).join('')}
        ${this.dice.map((_, i) => `<div class="hit" data-i="${i}" role="button" tabindex="0"></div>`).join('')}
      </div></div>
      ${rail ? '<button class="cup" aria-label="Roll the dice" tabindex="-1"></button>' : ''}`;
    this.floor = el.querySelector('.floor');
    this.cupEl = el.querySelector('.cup');
    if (this.cupEl) {
      // While a roll is available the cup rests at the end of the hold rail: tap it to roll.
      this.cupEl.addEventListener('click', (e) => { e.stopPropagation(); if (!this.busy && this.el.classList.contains('cup-ready')) onCup(); });
    }
    this.dieEls = [...el.querySelectorAll('.die3d')];
    this.shadowEls = [...el.querySelectorAll('.shadow')];
    // Flat, invisible tap targets level with the dice tops. (Tapping the 3D cubes themselves
    // is unreliable: a face seen edge-on can catch taps far away from the die.)
    this.hitEls = [...el.querySelectorAll('.hit')];

    const tap = (e) => {
      const d = e.target.closest('.hit');
      if (!d || this.busy || this.dragged) return;
      if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      this.onTap(Number(d.dataset.i));
    };
    el.addEventListener('click', tap);
    el.addEventListener('keydown', tap);

    // Flick to roll: swipe up across the table. A faster swipe throws harder.
    if (onFlick) {
      el.classList.add('flickable');
      let start = null;
      el.addEventListener('pointerdown', (e) => {
        start = { x: e.clientX, y: e.clientY, t: performance.now() };
        this.dragged = false;
      });
      el.addEventListener('pointermove', (e) => {
        if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12) this.dragged = true;
      });
      el.addEventListener('pointerup', (e) => {
        if (!start) return;
        const dy = start.y - e.clientY;
        const dx = Math.abs(e.clientX - start.x);
        const ms = Math.max(16, performance.now() - start.t);
        start = null;
        if (dy > 40 && dy > dx && ms < 700) {
          const speed = dy / ms; // pixels per millisecond
          this.onFlick(Math.max(0.75, Math.min(1.45, 0.6 + speed * 0.45)));
        }
        // Let the click that follows a drag be ignored, then reset.
        setTimeout(() => { this.dragged = false; }, 0);
      });
      el.addEventListener('pointercancel', () => { start = null; this.dragged = false; });
    }

    this.resizeObserver = new ResizeObserver(() => this.layout());
    this.resizeObserver.observe(el);
    if (el.parentElement) this.resizeObserver.observe(el.parentElement);
    this.layout();
  }

  destroy() { this.resizeObserver.disconnect(); cancelAnimationFrame(this.anim); this.stopRattle(); }

  // Whose cup it is: its color and stickers (see cups.js). A different cup pops into place.
  setCup(cup) {
    if (!this.cupEl || (this.cup?.color === cup.color && this.cup.list === cup.list)) return;
    const swapped = !!this.cup;
    this.cup = cup;
    this.cupEl.innerHTML = cupHTML(cup, 360);
    if (swapped) this.cupEl.firstElementChild.classList.add('new');
    paintCup(this.cupEl, cup.list);
  }

  layout() {
    const w = this.el.clientWidth || 340;
    const oldW = this.w;
    this.w = w;
    // In landscape the table gets a fixed amount of height (see .fit in styles.css); shrink to it.
    const box = this.el.parentElement;
    const cap = box?.classList.contains('table-wrap') && getComputedStyle(box).getPropertyValue('--fit').trim() === '1'
      ? box.clientHeight : 0;
    let size = Math.round(Math.max(this.compact ? 26 : 40, Math.min(66, w / (this.compact ? 6 : 7.2))));
    let trayH; let railH;
    for (;;) {
      trayH = Math.round(this.compact ? size * 2.4 : Math.max(size * 3.1, Math.min(w * 0.5, 250)));
      railH = this.hasRail ? Math.round(size * 1.4) : 0;
      if (!cap) break;
      trayH = Math.max(size * 2.7, Math.min(trayH, Math.floor((cap - 22) / 0.95 - railH)));
      if (trayH <= Math.floor((cap - 22) / 0.95 - railH) || size <= 40) break;
      size -= 1;
    }
    this.size = size; this.trayH = trayH; this.railH = railH;
    this.el.style.setProperty('--die', `${this.size}px`);
    this.el.style.setProperty('--tray-h', `${this.trayH}px`);
    this.el.style.setProperty('--rail-h', `${this.railH}px`);
    this.el.style.height = `${Math.round((this.trayH + this.railH) * 0.95 + 22)}px`;
    const oldH = this.trayH0;
    this.trayH0 = this.trayH;
    if (oldW && oldW !== w) {
      const k = w / oldW;
      for (const d of this.dice) { d.x *= k; if (d.home) d.home.x *= k; }
    }
    if (oldH && oldH !== this.trayH) {
      const k = this.trayH / oldH;
      for (const d of this.dice) if (!d.held) { d.y *= k; if (d.home) d.home.y *= k; }
    }
    for (const d of this.dice) if (d.held) Object.assign(d, this.railSpot(this.dice.indexOf(d)));
    if (oldW && !this.busy && !this.allInCup) {
      const placed = [];
      this.dice.forEach((d, i) => {
        if (d.held) return;
        const spot = this.freeSpot(i, d, placed);
        Object.assign(d, { x: spot.x, y: spot.y });
        if (d.home) Object.assign(d.home, { x: d.x, y: d.y });
        placed.push(d);
      });
    }
    if (this.cupEl) {
      // Resting spot: the right end of the rail. Rolling spot: front and center of the tray.
      const cw = this.size * 1.7; const ch = cw * 1.19;
      const restLeft = this.w - cw - 2;
      const restTop = (this.trayH + this.railH) * 0.95 + 22 - ch - 4;
      const rollLeft = this.w / 2 - cw / 2;
      const rollTop = this.trayH * 0.93 - this.size * 1.75;
      Object.assign(this.cupEl.style, { left: `${restLeft}px`, top: `${restTop}px`, width: `${cw}px`, height: `${ch}px` });
      this.el.style.setProperty('--cup-dx', `${rollLeft - restLeft}px`);
      this.el.style.setProperty('--cup-dy', `${rollTop - restTop}px`);
    }
    this.draw();
  }

  railSpot(i) {
    const pad = this.size * 0.35;
    const gap = (this.w - pad * 2 - this.cupZone()) / this.count;
    return { x: pad + gap * (i + 0.5), y: this.trayH + this.railH / 2 + 2 };
  }

  cupZone() { return this.hasRail ? this.size * 1.55 : 0; }

  // Show the resting cup (a roll is available) or hide it (no rolls left, or rolling).
  setCupReady(ready) {
    if (!this.cupEl) return;
    this.el.classList.toggle('cup-ready', !!ready);
    this.cupEl.tabIndex = ready ? 0 : -1;
  }

  // Neat resting spots in the tray, used when there's no throw to show (resume, undo).
  // A resting spot for die i near `want` that doesn't touch any of `others` (dice already
  // lying in the tray). Dice can sit at any angle, so they need about 1.3 sizes between centers.
  freeSpot(i, want, others = this.dice.filter((o, j) => j !== i && !o.held)) {
    const need = this.size * 1.32;
    const clear = (p) => others.every((o) => Math.hypot(o.x - p.x, o.y - p.y) >= need);
    const m = this.size * 0.75 + 6;
    const inTray = (p) => ({ x: Math.min(this.w - m, Math.max(m, p.x)), y: Math.min(this.trayH - m, Math.max(m, p.y)) });
    const start = inTray(want);
    if (clear(start)) return { ...want, ...start };
    let best = null; let bestScore = Infinity; let roomiest = start; let roomiestGap = -1;
    const step = this.size * 0.25;
    for (let x = m; x <= this.w - m + 0.1; x += step) {
      for (let y = m; y <= this.trayH - m + 0.1; y += step) {
        const p = { x, y };
        const d = Math.hypot(x - start.x, y - start.y);
        if (clear(p)) { if (d < bestScore) { best = p; bestScore = d; } }
        else {
          const gap = Math.min(...others.map((o) => Math.hypot(o.x - x, o.y - y)));
          if (gap > roomiestGap) { roomiestGap = gap; roomiest = p; }
        }
      }
    }
    return { ...want, ...(best ?? roomiest) };
  }

  traySpot(i, n = this.count) {
    const gap = this.w / (n + 1);
    const wobble = [0, 0.18, -0.12, 0.1, -0.2][i % 5];
    return { x: gap * (i + 1), y: this.trayH * (0.5 + wobble * 0.6) };
  }

  setFaces(i, value, color) {
    const d = this.dice[i];
    if (d.color === color && d.faced) { d.value = value; return; }
    d.value = value; d.color = color; d.faced = true;
    const el = this.dieEls[i];
    el.classList.remove('red', 'green', 'blue', 'ivory');
    el.classList.add(color || 'ivory');
    el.querySelectorAll('.face').forEach((f) => f.remove());
    el.insertAdjacentHTML('beforeend', [1, 2, 3, 4, 5, 6].map((v) => faceHTML(v, color)).join(''));
    this.placeFaces(i);
  }

  placeFaces(i) {
    const h = this.size / 2;
    this.dieEls[i].querySelectorAll('.face').forEach((f) => {
      const v = Number(f.dataset.v);
      const n = FACE_NORMAL[v];
      f.style.transform = css(FACE_ROT[v], n[0] * h, n[1] * h, n[2] * h);
    });
  }

  label(i) {
    const d = this.dice[i];
    return `Die ${i + 1}: ${d.value}${d.color ? ', ' + d.color : ''}${d.held ? ', held. Tap to put it back' : '. Tap to hold'}`;
  }

  draw() {
    const s = this.size;
    this.dice.forEach((d, i) => {
      const el = this.dieEls[i];
      if (!el.dataset.placed || el.dataset.size !== String(s)) { this.placeFaces(i); el.dataset.placed = '1'; el.dataset.size = String(s); }
      el.style.transform = `translate3d(${d.x - s / 2}px, ${d.y - s / 2}px, ${d.z + s / 2}px) ${css(d.q)}`;
      el.classList.toggle('held', d.held);
      const hit = this.hitEls[i];
      hit.style.transform = `translate3d(${d.x - s * 0.65}px, ${d.y - s * 0.65}px, ${s + d.z}px)`;
      hit.setAttribute('aria-label', this.label(i));
      // Light each face by how much it faces the lamp.
      el.querySelectorAll('.face').forEach((f) => {
        const n = qRotate(d.q, FACE_NORMAL[f.dataset.v]);
        const lit = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
        f.style.setProperty('--shade', (0.42 * (1 - Math.max(0, lit))).toFixed(3));
      });
      const sh = this.shadowEls[i];
      const lift = Math.min(1, d.z / (s * 2));
      sh.style.transform = `translate3d(${d.x - s / 2 + d.z * 0.25}px, ${d.y - s / 2 + d.z * 0.35}px, 0.5px) scale(${1 + lift * 0.5})`;
      sh.style.opacity = (0.55 * (1 - lift * 0.7)).toFixed(2);
    });
  }

  // Show the dice for a game state with no animation.
  sync(dice, { waiting = false } = {}) {
    cancelAnimationFrame(this.anim);
    this.busy = false;
    this.stopRattle();
    this.el.classList.remove('cup-on', 'cup-shake', 'cup-toss');
    this.el.querySelectorAll('.in-cup').forEach((e) => e.classList.remove('in-cup'));
    this.allInCup = false;
    const rolling = dice.filter((d) => !d.held).length;
    let k = 0;
    const placed = [];
    dice.forEach((src, i) => {
      const d = this.dice[i];
      if (src.value != null) this.setFaces(i, src.value, src.color);
      d.held = !!src.held;
      if (d.held) Object.assign(d, this.railSpot(i), { z: 0, q: restingOrientation(d.value, 0) });
      else {
        const spot = this.freeSpot(i, d.home ?? this.traySpot(k, rolling), placed);
        if (d.home) d.home = { ...d.home, x: spot.x, y: spot.y };
        Object.assign(d, { x: spot.x, y: spot.y }, { z: 0, q: restingOrientation(d.value, d.home?.yaw ?? 0) });
        placed.push(d);
        k++;
      }
    });
    this.el.classList.toggle('waiting', waiting);
    if (waiting && this.cupEl) this.hideInCup();
    this.draw();
  }

  // End of a turn: every die hops into the resting cup, ready to be passed to the next player.
  gather() {
    this.dice.forEach((d) => { d.held = false; d.home = null; });
    this.el.classList.add('waiting');
    if (!this.cupEl) {
      const targets = this.dice.map((d, i) => ({ ...this.traySpot(i), z: 0, q: restingOrientation(d.value, 0) }));
      return this.tween(targets, 380);
    }
    const spot = this.cupRest();
    const targets = this.dice.map((d) => (this.allInCup ? null : { x: spot.x, y: spot.y, z: this.size * 1.4, q: d.q }));
    return this.tween(targets, 360, true).then(() => this.hideInCup());
  }

  // Where the resting cup's mouth is, in tray coordinates.
  cupRest() { return { x: this.w - this.size * 0.85 - 2, y: this.trayH + this.railH * 0.35 }; }

  hideInCup(indexes = this.dice.map((_, i) => i)) {
    indexes.forEach((i) => { this.dieEls[i].classList.add('in-cup'); this.shadowEls[i].classList.add('in-cup'); this.hitEls[i].classList.add('in-cup'); });
    this.allInCup = this.dice.every((_, i) => this.dieEls[i].classList.contains('in-cup'));
  }

  // Slide one die to or from the rail.
  setHeld(i, held) {
    const d = this.dice[i];
    d.held = held;
    const targets = this.dice.map((o, j) => {
      if (j !== i) return null;
      if (held) {
        d.home = { x: d.x, y: d.y, yaw: Math.atan2(qRotate(d.q, [1, 0, 0])[1], qRotate(d.q, [1, 0, 0])[0]) };
        return { ...this.railSpot(i), z: 0, q: restingOrientation(d.value, 0) };
      }
      // Back to where it was, unless a newer roll has put another die there.
      const home = this.freeSpot(i, d.home ?? this.traySpot(i));
      d.home = { ...home, yaw: home.yaw ?? 0 };
      return { x: home.x, y: home.y, z: 0, q: restingOrientation(d.value, home.yaw ?? 0) };
    });
    return this.tween(targets, 260, true);
  }

  // Move dice to targets (null = stay put), with a little hop.
  tween(targets, ms, hop = false) {
    cancelAnimationFrame(this.anim);
    const from = this.dice.map((d) => ({ x: d.x, y: d.y, z: d.z, q: d.q }));
    if (reducedMotion()) {
      targets.forEach((t, i) => { if (t) Object.assign(this.dice[i], t); });
      this.draw();
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const start = performance.now();
      const frame = (now) => {
        const p = Math.min(1, Math.max(0, now - start) / ms);
        const e = ease(p);
        targets.forEach((t, i) => {
          if (!t) return;
          const a = from[i]; const d = this.dice[i];
          d.x = a.x + (t.x - a.x) * e;
          d.y = a.y + (t.y - a.y) * e;
          d.z = hop ? Math.sin(Math.PI * p) * this.size * 0.6 : a.z + (t.z - a.z) * e;
          d.q = qSlerp(a.q, t.q, e);
        });
        this.draw();
        if (p < 1) this.anim = requestAnimationFrame(frame);
        else { if (hop) this.onHit(0.25); resolve(); }
      };
      this.anim = requestAnimationFrame(frame);
    });
  }

  /**
   * Throw every die that isn't held, landing on the given values.
   * dice: the engine's dice ([{ value, color, held }]). Resolves when they have settled.
   */
  roll(dice, power = 1) {
    cancelAnimationFrame(this.anim);
    this.el.classList.remove('waiting');
    const idx = dice.map((d, i) => (d.held ? -1 : i)).filter((i) => i >= 0);
    if (!idx.length) return Promise.resolve();
    if (!this.hasRail) return this.throwDice(dice, idx, power, null);
    // With Calm motion there are no flying dice, but the roll still takes a real moment.
    return this.beginShake(dice, { steady: true })
      .then(() => wait(reducedMotion() ? 1900 : 1050))
      .then(() => this.endShake(dice, power));
  }

  /**
   * The dice cup rises at the front of the table, the loose dice hop in, and it rattles until
   * endShake. Shaking the phone makes its own noise, one rattle() per jolt; with `steady`
   * (tapping or holding Roll) the dice clatter by themselves.
   */
  beginShake(dice, { steady = false } = {}) {
    cancelAnimationFrame(this.anim);
    this.busy = true;
    this.shaking = true;
    this.el.classList.remove('waiting', 'cup-toss');
    this.el.classList.add('cup-on');
    const idx = dice.map((d, i) => (d.held ? -1 : i)).filter((i) => i >= 0);
    const cup = { x: this.w / 2, y: this.trayH - this.size * 0.3 };
    const loose = idx.filter((i) => !this.dieEls[i].classList.contains('in-cup'));
    const targets = this.dice.map((d, i) => (loose.includes(i) ? { x: cup.x, y: cup.y, z: this.size * 1.2, q: d.q } : null));
    const hopIn = reducedMotion() ? Promise.resolve() : loose.length ? this.tween(targets, 300, true) : wait(320);
    this.shakeReady = hopIn.then(() => {
      if (!this.shaking) return; // the table was cleared meanwhile
      this.hideInCup(idx);
      this.el.classList.add('cup-shake');
      // Louder at each end of the cup's swing, so a long shake has a beat instead of a buzz.
      let n = 0;
      if (steady) this.steady = setInterval(() => this.rattle((n++ % 2 ? 0.1 : 0.5) + Math.random() * 0.3), 85);
    });
    return this.shakeReady;
  }

  // One jolt: the dice clatter in the cup. strength: 0 to 1.
  rattle(strength = 0.5) {
    if (this.shaking) this.onHit(0.1 + 0.35 * Math.min(1, strength));
  }

  stopRattle() { clearInterval(this.steady); this.shaking = false; }

  // The shaking is over: the cup tips forward and the dice pour out across the felt, landing on
  // the engine's values. Resolves when they have settled.
  async endShake(dice, power = 1) {
    await this.shakeReady;
    if (!this.shaking) return undefined;
    this.stopRattle();
    this.el.classList.remove('cup-shake');
    const idx = dice.map((d, i) => (d.held ? -1 : i)).filter((i) => i >= 0);
    if (!idx.length) { this.el.classList.remove('cup-on'); this.busy = false; return undefined; } // every die was held
    if (reducedMotion()) {
      this.el.classList.remove('cup-on');
      return this.throwDice(dice, idx, power, null);
    }
    this.el.classList.add('cup-toss');
    setTimeout(() => this.el.classList.remove('cup-on', 'cup-toss'), 520);
    return this.throwDice(dice, idx, power, { x: this.w / 2, y: this.trayH - this.size * 0.3 });
  }

  throwDice(dice, idx, power, cup) {
    idx.forEach((i) => this.setFaces(i, dice[i].value, dice[i].color));
    const { frames, hits } = simulateThrow({
      dice: idx.map((i) => ({ value: dice[i].value, from: { q: this.dice[i].q } })),
      tray: { width: this.w, height: this.trayH, inset: 10 },
      size: this.size,
      power,
      originX: cup?.x,
    });
    const reveal = () => {
      idx.forEach((i) => { this.dieEls[i].classList.remove('in-cup'); this.shadowEls[i].classList.remove('in-cup'); this.hitEls[i].classList.remove('in-cup'); });
      this.allInCup = false;
    };
    const finish = () => {
      idx.forEach((i) => {
        const d = this.dice[i];
        const ax = qRotate(d.q, [1, 0, 0]);
        d.home = { x: d.x, y: d.y, yaw: Math.atan2(ax[1], ax[0]) };
      });
      this.busy = false;
      this.layout();
    };
    const end = frames[frames.length - 1];
    if (reducedMotion()) {
      idx.forEach((i, k) => {
        Object.assign(this.dice[i], { x: end[k].x, y: end[k].y, z: 0, q: end[k].q });
      });
      reveal(); finish(); this.onHit(0.5);
      return Promise.resolve();
    }

    this.busy = true;
    // The dice start from wherever they are: swing them into the throw over the first frames.
    const start = idx.map((i) => (cup ? { x: cup.x, y: cup.y } : { x: this.dice[i].x, y: this.dice[i].y }));
    const blendFrames = cup ? 12 : 8;
    return new Promise((resolve) => {
      const t0 = performance.now();
      let nextHit = 0;
      const frame = (now) => {
        // Played a little slower than simulated so a roll lasts as long as a real one.
        const t = (Math.max(0, now - t0) / 1000) * PLAYBACK; // the first frame's time can be a hair before t0
        const f = Math.min(frames.length - 1, Math.floor(t * 60));
        idx.forEach((i, k) => {
          const p = frames[f][k]; const d = this.dice[i];
          const blend = Math.min(1, f / blendFrames);
          d.x = start[k].x + (p.x - start[k].x) * blend;
          d.y = start[k].y + (p.y - start[k].y) * blend;
          d.z = p.z; d.q = p.q;
        });
        while (nextHit < hits.length && hits[nextHit].t <= t) this.onHit(hits[nextHit++].strength);
        if (f === 0 || cup) reveal();

        if (f === frames.length - 1) { finish(); resolve(); return; }
        this.draw();
        this.anim = requestAnimationFrame(frame);
      };
      this.anim = requestAnimationFrame(frame);
    });
  }
}
