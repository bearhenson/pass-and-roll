// Starter UI. Deliberately simple: one render() that rebuilds the screen from state.
// All game rules live in src/engine — this file only draws and handles taps.

import { createGame, rollDice, toggleHold, options, scoreCategory, standings, hasRolled, MAX_PLAYERS } from '../engine/game.js';
import { categoriesFor, totals, LABELS, COLORS, celebrations } from '../engine/scoring.js';
import { playRoll, playScore, playFanfare, setMuted, isMuted } from './sound.js';

const SAVE_KEY = 'passandroll.game.v1';
const SETUP_KEY = 'passandroll.setup.v1';
const SETTINGS_KEY = 'passandroll.settings.v1';
let offlineReady = false;
const app = document.getElementById('app');

// ---------- persistence (works offline; wrapped because storage can be unavailable) ----------
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const save = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

// ---------- app state ----------
let game = load(SAVE_KEY);
if (game && game.over) game = null;
const settings = load(SETTINGS_KEY) || { muted: false };
setMuted(settings.muted);
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let setup = load(SETUP_KEY) || { mode: 'classic', names: ['Player 1', 'Player 2'] };
const freshUi = (screen) => ({ screen, pending: null, passing: false, menu: false, confirmQuit: false, rolling: false, undo: null });
let ui = freshUi(game ? 'resume' : 'setup');

function setGame(next) {
  game = next;
  save(SAVE_KEY, game && !game.over ? game : null);
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- dice ----------
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

function dieHTML(d, i) {
  if (d.value == null) return `<div class="die blank" aria-hidden="true"></div>`;
  // Cells 1 and 7 (top and bottom middle) never hold a pip, so colored dice show their shape in cell 1.
  const pips = Array.from({ length: 9 }, (_, k) =>
    (k === 1 && d.color ? `<span class="mark ${d.color}"></span>`
      : `<span class="pip" style="visibility:${PIPS[d.value].includes(k) ? 'visible' : 'hidden'}"></span>`)).join('');
  const label = `${d.value}${d.color ? ' ' + d.color : ''}${d.held ? ', held' : ''}`;
  const cls = ['die', d.color || '', d.held ? 'held' : '', ui.rolling && !d.held ? 'rolling' : ''].join(' ');
  return `<button class="${cls}" data-action="hold" data-i="${i}" aria-label="Die ${i + 1}: ${label}">${pips}</button>`;
}

// ---------- screens ----------
function setupScreen() {
  const modeBtn = (m, title, sub) =>
    `<button data-action="mode" data-mode="${m}" aria-pressed="${setup.mode === m}"><strong>${title}</strong><small>${sub}</small></button>`;
  const rows = setup.names.map((n, i) => `
    <div class="player-row">
      <input data-i="${i}" value="${esc(n)}" maxlength="14" aria-label="Player ${i + 1} name">
      ${setup.names.length > 1 ? `<button class="icon-btn" data-action="remove" data-i="${i}" aria-label="Remove player ${i + 1}">−</button>` : ''}
    </div>`).join('');
  return `
    <h1 class="title">Pass &amp; Roll</h1>
    <p class="subtitle">Five dice. One device. The whole family.</p>
    <section class="card">
      <h2>Game</h2>
      <div class="segmented">
        ${modeBtn('classic', 'Classic', '13 rounds')}
        ${modeBtn('rainbow', 'Rainbow', '17 rounds · colored dice')}
      </div>
    </section>
    <section class="card">
      <h2>Players</h2>
      ${rows}
      ${setup.names.length < MAX_PLAYERS ? `<button class="link-btn" data-action="add">+ Add player</button>` : ''}
    </section>
    <div class="stack" style="margin-top:16px">
      <button class="primary" data-action="start">Start game</button>
    </div>
    ${offlineReady ? '<p class="offline-note">✓ Ready to play without internet</p>' : ''}`;
}

function resumeScreen() {
  return `
    <h1 class="title">Pass &amp; Roll</h1>
    <p class="subtitle">You have a game in progress.</p>
    <section class="card">
      <h2>${game.mode === 'rainbow' ? 'Rainbow' : 'Classic'} · Round ${game.round} of ${game.rounds}</h2>
      <p style="margin:0;color:var(--muted)">${game.players.map((p) => esc(p.name)).join(', ')}</p>
    </section>
    <div class="stack" style="margin-top:16px">
      <button class="primary" data-action="resume">Keep playing</button>
      <button class="secondary" data-action="newsetup">New game</button>
    </div>`;
}

function scorecardHTML() {
  const { upper, lower } = categoriesFor(game.mode);
  const opts = options(game);
  const cur = game.current;
  const head = game.players.map((p, i) => `<th class="${i === cur ? 'current' : ''}">${esc(p.name)}</th>`).join('');

  const row = (cat) => {
    const swatch = cat.endsWith('Flush') ? `<span class="swatch mark ${cat.replace('Flush', '')}"></span>` : '';
    const cells = game.players.map((p, i) => {
      const v = p.scores[cat];
      if (i === cur && v == null && cat in opts) {
        const pts = opts[cat];
        const cls = ['option', pts === 0 ? 'zero' : '', ui.pending === cat ? 'confirm' : ''].join(' ');
        const label = ui.pending === cat ? `✓ ${pts}` : pts;
        return `<td class="current"><button class="${cls}" data-action="score" data-cat="${cat}" aria-label="Score ${pts} in ${LABELS[cat]}">${label}</button></td>`;
      }
      return `<td class="${i === cur ? 'current' : ''}">${v ?? ''}</td>`;
    }).join('');
    return `<tr><td>${swatch}${LABELS[cat]}</td>${cells}</tr>`;
  };
  const totalRow = (label, key, cls) =>
    `<tr class="${cls}"><td>${label}</td>${game.players.map((p, i) =>
      `<td class="${i === cur ? 'current' : ''}">${totals(p, game.mode)[key]}</td>`).join('')}</tr>`;
  const span = game.players.length + 1;
  // Upper bonus row: shows how many points each player still needs.
  const bonusRow = `<tr class="sub"><td>Bonus <small>(63+)</small></td>${game.players.map((p, i) => {
    const t = totals(p, game.mode);
    const done = upper.every((c) => p.scores[c] != null);
    const cell = t.upperBonus || done ? t.upperBonus : `<small class="togo">${t.upperSum} / 63</small>`;
    return `<td class="${i === cur ? 'current' : ''}">${cell}</td>`;
  }).join('')}</tr>`;

  return `
    <table class="scorecard">
      <thead><tr><th></th>${head}</tr></thead>
      <tbody>
        <tr class="section"><td colspan="${span}">Upper</td></tr>
        ${upper.map(row).join('')}
        ${bonusRow}
        <tr class="section"><td colspan="${span}">Lower</td></tr>
        ${lower.map(row).join('')}
        ${totalRow('5-of-a-kind bonus', 'fiveKindBonus', 'sub')}
        ${totalRow('Total', 'grandTotal', 'grand')}
      </tbody>
    </table>`;
}

function gameScreen() {
  const player = game.players[game.current];
  const rolled = hasRolled(game);
  let hint = 'Tap Roll to start your turn';
  if (ui.pending) hint = `Tap ✓ again to score ${LABELS[ui.pending]}`;
  else if (rolled && game.rollsLeft > 0) hint = 'Tap dice to hold them, or pick a score';
  else if (rolled) hint = 'Pick a box to score';

  const rollLabel = game.rollsLeft === 3 ? 'Roll' : game.rollsLeft > 0 ? `Roll again (${game.rollsLeft} left)` : 'No rolls left';
  return `
    <div class="topbar">
      <div><div class="turn">${esc(player.name)}'s turn</div><small>${game.mode === 'rainbow' ? 'Rainbow' : 'Classic'} · Round ${game.round} of ${game.rounds}</small></div>
      <div class="topbar-actions">
        ${ui.undo && !ui.passing ? `<button data-action="undo">↶ Undo</button>` : ''}
        <button data-action="menu">Menu</button>
      </div>
    </div>
    <div class="play">
      <div class="tray">${game.dice.map(dieHTML).join('')}</div>
      <p class="hint">${hint}</p>
      <button class="primary" data-action="roll" ${game.rollsLeft === 0 ? 'disabled' : ''}>${rollLabel}</button>
    </div>
    <section class="card scorecard-card">${scorecardHTML()}</section>
    ${ui.passing ? passOverlay() : ''}
    ${ui.menu ? menuOverlay() : ''}`;
}

const passOverlay = () => `
  <div class="overlay" data-action="unpass">
    <div class="card stack"><div>Pass the device to</div><div class="big">${esc(game.players[game.current].name)}</div>
    <button class="primary" data-action="unpass">I'm ready</button>
    ${ui.undo ? `<button class="link-btn" data-action="undo">↶ Oops, undo ${esc(ui.undo.players[ui.undo.current].name)}'s last score</button>` : ''}</div>
  </div>`;

const menuOverlay = () => (ui.confirmQuit ? `
  <div class="overlay">
    <div class="card stack">
      <div class="big">End this game?</div>
      <p>The scores will be lost.</p>
      <button class="primary" data-action="closemenu">Keep playing</button>
      <button class="danger" data-action="quit">Yes, end the game</button>
    </div>
  </div>` : `
  <div class="overlay">
    <div class="card stack">
      <div class="big">Paused</div>
      <button class="primary" data-action="closemenu">Back to game</button>
      <button class="secondary-dark" data-action="mute" aria-pressed="${!isMuted()}">${isMuted() ? '🔇 Sound is off' : '🔊 Sound is on'}</button>
      <button class="link-btn" data-action="askquit">End this game</button>
    </div>
  </div>`);

function overScreen() {
  const st = standings(game);
  const top = st[0].total;
  const winners = st.filter((s) => s.total === top).map((s) => esc(s.name));
  return `
    <div class="overlay">
      <div class="card">
        <div>${game.players.length === 1 ? 'Final score' : winners.length > 1 ? 'It’s a tie!' : 'Winner'}</div>
        <div class="big">${game.players.length === 1 ? top : winners.join(' & ')}</div>
        <ol class="standings">${st.map((s) => `<li><span>${esc(s.name)}</span><span>${s.total}</span></li>`).join('')}</ol>
        <div class="stack">
          <button class="primary" data-action="rematch">Play again</button>
          ${ui.undo ? `<button class="link-btn" data-action="undo">↶ Undo the last score</button>` : ''}
          <button class="link-btn" data-action="newsetup">Change players or mode</button>
        </div>
      </div>
    </div>`;
}

function render() {
  if (ui.screen === 'setup') app.innerHTML = setupScreen();
  else if (ui.screen === 'resume') app.innerHTML = resumeScreen();
  else app.innerHTML = gameScreen() + (game.over ? overScreen() : '');
}

// ---------- actions ----------
function startGame(mode, names) {
  setGame(createGame({ mode, playerNames: names }));
  ui = freshUi('game');
}

const actions = {
  mode: (el) => { setup.mode = el.dataset.mode; },
  add: () => { if (setup.names.length < MAX_PLAYERS) setup.names.push(`Player ${setup.names.length + 1}`); },
  remove: (el) => { setup.names.splice(Number(el.dataset.i), 1); },
  start: () => {
    const names = setup.names.map((n, i) => n.trim() || `Player ${i + 1}`);
    setup.names = names;
    save(SETUP_KEY, setup);
    startGame(setup.mode, names);
  },
  resume: () => { ui.screen = 'game'; },
  newsetup: () => { setGame(null); ui = freshUi('setup'); },
  rematch: () => startGame(game.mode, game.players.map((p) => p.name)),
  roll: () => {
    if (game.rollsLeft === 0) return;
    setGame(rollDice(game));
    ui.pending = null;
    ui.undo = null; // once the next roll is seen, the last score is locked in
    playRoll(game.dice.filter((d) => !d.held).length);
    navigator.vibrate?.(25);
    if (reducedMotion()) { afterRoll(); return; }
    ui.rolling = true;
    tumble();
  },
  hold: (el) => { setGame(toggleHold(game, Number(el.dataset.i))); ui.pending = null; },
  score: (el) => {
    const cat = el.dataset.cat;
    if (ui.pending !== cat) { ui.pending = cat; return; }
    ui.undo = game; // states are never mutated, so the old one is a perfect snapshot
    setGame(scoreCategory(game, cat));
    playScore();
    ui.pending = null;
    ui.passing = !game.over && game.players.length > 1;
  },
  undo: () => {
    if (!ui.undo) return;
    setGame(ui.undo);
    ui = { ...ui, undo: null, pending: null, passing: false };
  },
  unpass: () => { ui.passing = false; },
  menu: () => { ui.menu = true; ui.confirmQuit = false; },
  askquit: () => { ui.confirmQuit = true; },
  mute: () => { settings.muted = !settings.muted; setMuted(settings.muted); save(SETTINGS_KEY, settings); },
  closemenu: () => { ui.menu = false; ui.confirmQuit = false; },
  quit: () => { setGame(null); ui = freshUi('setup'); },
};

// ---------- roll animation and celebrations ----------
// While the dice tumble, their faces flicker through random values (UI only: the real
// result is already decided by the engine), then settle on the rolled values.
function showFace(el, value, color) {
  el.querySelectorAll('.pip').forEach((pip, k) => {
    const cell = k < 1 ? k : k + (el.querySelector('.mark') ? 1 : 0);
    pip.style.visibility = PIPS[value].includes(cell) ? 'visible' : 'hidden';
  });
  if (color) {
    el.classList.remove(...COLORS); el.classList.add(color);
    const mark = el.querySelector('.mark');
    if (mark) { mark.classList.remove(...COLORS); mark.classList.add(color); }
  }
}

function tumble() {
  let ticks = 0;
  const timer = setInterval(() => {
    ticks += 1;
    if (ticks > 6) {
      clearInterval(timer);
      ui.rolling = false;
      render();
      afterRoll();
      return;
    }
    document.querySelectorAll('.tray .die').forEach((el, i) => {
      if (game.dice[i].held) return;
      const color = game.mode === 'rainbow' ? COLORS[Math.floor(Math.random() * COLORS.length)] : null;
      showFace(el, 1 + Math.floor(Math.random() * 6), color);
    });
  }, 75);
}

const CELEBRATION_TEXT = { fiveKind: '5 of a Kind!', flush: 'Flush!' };

function afterRoll() {
  const found = celebrations(game.dice);
  if (!found.length) return;
  const color = found.includes('flush') ? game.dice[0].color : null;
  const lines = found.map((f) => (f === 'flush' ? `${color[0].toUpperCase()}${color.slice(1)} Flush!` : CELEBRATION_TEXT[f]));
  playFanfare();
  navigator.vibrate?.([40, 60, 40, 60, 120]);
  celebrate(lines, color);
}

// Drawn outside #app so re-rendering the game doesn't interrupt it. Taps pass straight through.
function celebrate(lines, color) {
  document.querySelector('.celebration')?.remove();
  const el = document.createElement('div');
  el.className = `celebration${color ? ' ' + color : ''}`;
  el.setAttribute('role', 'status');
  const confetti = reducedMotion() ? '' : Array.from({ length: 36 }, (_, i) =>
    `<i style="--x:${Math.random() * 100}vw;--d:${(Math.random() * 0.6).toFixed(2)}s;--r:${Math.floor(Math.random() * 720 - 360)}deg;--c:var(--${['accent', 'red', 'green', 'blue'][i % 4]})"></i>`).join('');
  el.innerHTML = `${confetti}<div class="banner">${lines.map(esc).join('<br>')}</div>`;
  document.body.append(el);
  setTimeout(() => el.remove(), 2600);
}

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || !actions[el.dataset.action]) return;
  if (ui.rolling && ['roll', 'hold', 'score'].includes(el.dataset.action)) return;
  actions[el.dataset.action](el);
  render();
});

app.addEventListener('input', (e) => {
  if (e.target.matches('.player-row input')) setup.names[Number(e.target.dataset.i)] = e.target.value;
});

render();

// Offline support: cache the app so it works on trains and planes.
// Once the offline copy is saved, the setup screen says so.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.ready.then(() => {
    offlineReady = true;
    if (ui.screen === 'setup') render();
  });
}
