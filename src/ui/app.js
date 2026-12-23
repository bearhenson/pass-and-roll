// The screens. All game rules live in src/engine: this file only draws and handles taps.
//
// Screens: home (setup), resume, game. On top of the game: pass-the-device, menu sheet,
// scorecard sheet and game over. The dice table (dice3d.js) stays put while the rest of the
// game screen redraws around it, so the dice can keep rolling.

import { createGame, rollDice, toggleHold, options, scoreCategory, standings, hasRolled, MAX_PLAYERS, ROLLS_PER_TURN } from '../engine/game.js';
import { categoriesFor, totals, LABELS, POINTS, cheerForScore } from '../engine/scoring.js';
import { playScore, playFanfare, playHit, playTap, playDoorbell, playWhoosh, playFireworks, playLead, setMuted, isMuted } from './sound.js';
import { playMusic, stopMusic, musicPlaying } from './music.js';
import { DiceTable } from './dice3d.js';
import { suggest } from '../engine/coach.js';
import { BOTS, chooseHolds, chooseBox } from '../engine/bot.js';
import { recordGame, BADGES, modeKey, emptyRecords } from '../engine/records.js';

const SAVE_KEY = 'passandroll.game.v2';
const OLD_SAVE_KEY = 'passandroll.game.v1';
const SETUP_KEY = 'passandroll.setup.v2';
const OLD_SETUP_KEY = 'passandroll.setup.v1';
const SETTINGS_KEY = 'passandroll.settings.v1';
const RECORDS_KEY = 'passandroll.records.v1';

const app = document.getElementById('app');
const layer = document.getElementById('layer');

// ---------- persistence (works offline; wrapped because storage can be unavailable) ----------
function showNotice(message) {
  let notice = document.getElementById('notice');
  if (!notice) {
    notice = document.createElement('p');
    notice.id = 'notice';
    notice.className = 'notice';
    notice.setAttribute('role', 'status');
    document.body.prepend(notice);
  }
  notice.textContent = message;
}
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { showNotice('Saved progress could not be read. You can still play a new game.'); return null; } };
const save = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { showNotice('Progress cannot be saved in this browser. Keep this page open to finish your game.'); } };

const EMOJIS = ['🦊', '🐻', '🐼', '🐸', '🦁', '🐯', '🐨', '🐵', '🦄', '🐙', '🐧', '🐢', '🐝', '🦖'];
const SEAT_COLORS = ['var(--seat-0)', 'var(--seat-1)', 'var(--seat-2)', 'var(--seat-3)'];

const settings = { muted: false, coach: false, shake: 'off', music: 'off', calm: false, ...load(SETTINGS_KEY) };
let records = load(RECORDS_KEY) || emptyRecords();
setMuted(settings.muted);
// The full 3D roll is the heart of the game, so it plays on every device, even with the
// phone's Reduce Motion on. Anyone who wants less movement can turn on Calm motion in the Menu.
const reducedMotion = () => document.documentElement.classList.contains('calm');
const applyMotion = () => document.documentElement.classList.toggle('calm', !!settings.calm);
applyMotion();
const buzz = (pattern) => { try { navigator.vibrate?.(pattern); } catch { /* ignore */ } };

// Background music: Off by default. Browsers only allow sound after a tap, so music
// starts from a tap and from the first tap of each visit when a track is chosen.
const MUSIC = [['off', 'Off'], ['lounge', 'Lounge'], ['bebop', 'Bebop'], ['bossa', 'Bossa']];
function syncMusic() {
  const want = settings.muted || document.hidden || settings.music === 'off' ? null : settings.music;
  if (want === musicPlaying()) return;
  if (want) playMusic(want); else stopMusic();
}
window.addEventListener('pointerdown', syncMusic, { capture: true });
document.addEventListener('visibilitychange', syncMusic);
function musicRow() {
  return `<div class="row-btn seg-row stack"><span>🎷 Music</span>
        <span class="seg" role="radiogroup" aria-label="Background music">
          ${MUSIC.map(([v, l]) =>
            `<button role="radio" aria-checked="${settings.music === v}" data-action="music" data-v="${v}">${l}</button>`).join('')}
        </span>
      </div>`;
}

function loadSetup() {
  const s = load(SETUP_KEY);
  if (s?.players?.length) return s;
  const old = load(OLD_SETUP_KEY);
  const names = old?.names?.length ? old.names : ['Player 1', 'Player 2'];
  return { mode: old?.mode || 'classic', duplicate: false, players: names.map((name, i) => ({ name, emoji: EMOJIS[i] })) };
}
let setup = loadSetup();

function loadGame() {
  const s = load(SAVE_KEY);
  if (s?.game && !s.game.over) return s;
  const old = load(OLD_SAVE_KEY);
  if (old?.players && !old.over) return { game: old, seats: old.players.map((_, i) => ({ emoji: EMOJIS[i] })) };
  return null;
}
const saved = loadGame();
let game = saved?.game ?? null;
let seats = saved?.seats ?? [];

const freshUi = (screen) => ({
  screen, pending: null, overlay: null, confirmQuit: false, rolling: false, undo: null, stamp: null,
});
let ui = freshUi(game ? 'resume' : 'setup');
let offlineReady = false;
let table = null; // the DiceTable while the game screen is showing
let toy = null; // the home screen's toy dice

const isBot = (i) => !!seats[i]?.bot;
const humans = () => (game ? game.players.map((_, i) => i).filter((i) => !isBot(i)) : []);

function setGame(next) {
  game = next;
  save(SAVE_KEY, game && !game.over ? { game, seats } : null);
  if (!game || game.over) save(OLD_SAVE_KEY, null);
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const modeName = (m) => (m === 'rainbow' ? 'Rainbow' : 'Classic');
const seatColor = (i) => SEAT_COLORS[i % SEAT_COLORS.length];
const avatar = (i, cls = '') => `<span class="avatar ${cls}" style="--seat:${seatColor(i)}">${seats[i]?.emoji ?? EMOJIS[i]}</span>`;

// Little flat die faces for the scorecard's upper boxes.
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const miniDie = (v, cls = '') => `<span class="mini-die ${cls}" aria-hidden="true">${Array.from({ length: 9 }, (_, k) =>
  `<i${PIPS[v].includes(k) ? '' : ' class="off"'}></i>`).join('')}</span>`;

// The Rattle logo: the plum dice cup with a die coming out (same drawing as the app icon).
// The title letters sit at small tilts so they look rattled; CSS jiggles them when the home screen opens.
const WORD_RATTLE = [...'Rattle'].map((ch, i) => `<span class="jig" style="--i:${i}">${ch}</span>`).join('');
// Pips for the die in the cup logo, on its 100-unit face.
const PIP_SPOTS = { 1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[30, 30], [50, 50], [70, 70]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]], 5: [[30, 30], [70, 30], [50, 50], [30, 70], [70, 70]], 6: [[30, 30], [70, 30], [30, 50], [70, 50], [30, 70], [70, 70]] };
function logoPips(n) { return PIP_SPOTS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#26223f"/>`).join(''); }
const LOGO_CUP = `<svg class="logo-cup" aria-hidden="true" viewBox="-4 0 128 120"><defs><linearGradient id="logoPlum" x1="0" x2="1"><stop offset="0" stop-color="#3f1636"/><stop offset=".38" stop-color="#8e3b70"/><stop offset=".5" stop-color="#b0558c"/><stop offset=".72" stop-color="#6c2854"/><stop offset="1" stop-color="#3f1636"/></linearGradient></defs><g class="logo-arcs" fill="none" stroke="#ffc83d" stroke-linecap="round"><path d="M16.8,54.3 A46,46 0 0 0 16.8,85.7" stroke-width="6"/><path d="M4.0,49.5 A60,60 0 0 0 4.0,90.5" stroke-width="4.5" opacity=".7"/><path d="M103.2,54.3 A46,46 0 0 1 103.2,85.7" stroke-width="6"/><path d="M116.0,49.5 A60,60 0 0 1 116.0,90.5" stroke-width="4.5" opacity=".7"/></g><g class="logo-cup-body"><g transform="translate(0 2) scale(.82) translate(13 13) rotate(-10 60 70)"><ellipse cx="60" cy="46" rx="47.5" ry="11.5" fill="none" stroke="#e6b44a" stroke-width="1.6"/><ellipse cx="60" cy="46" rx="46" ry="10" fill="#1b0a16" stroke="#b0558c" stroke-width="3"/><g class="logo-die"><g transform="translate(40 6) rotate(18 23.0 23.0) scale(0.46)"><rect x="6" y="10" width="88" height="88" rx="20" fill="#cbbd9f"/><rect x="6" y="6" width="88" height="88" rx="20" fill="#fbf7ee"/><g class="logo-pips">${logoPips(3)}</g></g></g><path d="M14,46 A46,10 0 0 0 106,46 L94,114 L26,114 Z" fill="url(#logoPlum)"/><polygon points="18.2,70 101.8,70 101.1,74 18.9,74" fill="#e6b44a"/><polygon points="23.5,100 96.5,100 95.8,104 24.2,104" fill="#e6b44a"/><path d="M14,46 A46,10 0 0 0 106,46" fill="none" stroke="#b0558c" stroke-width="3"/></g></g></svg>`;

// ================================================================== home
function setupScreen() {
  return `
    <div class="home">
      <header class="hero">
        <div class="toy" id="toy" aria-label="Tap the dice to toss them"></div>
        <div class="title">
          <h1 class="wordmark" aria-label="Rattle" data-action="logo">${LOGO_CUP}<span class="word" aria-hidden="true">${WORD_RATTLE}</span></h1>
          <p class="slogan">Shake up game night.</p>
        </div>
      </header>
      <div id="setup-body">${setupBody()}</div>
    </div>`;
}

function setupBody() {
  const modeCard = (m, title, sub, art) => `
    <button class="mode-card ${m}" data-action="mode" data-mode="${m}" aria-pressed="${setup.mode === m}">
      <span class="mode-art" aria-hidden="true">${art}</span>
      <span class="mode-text"><strong>${title}</strong><small>${sub}</small></span>
      <span class="check" aria-hidden="true">✓</span>
    </button>`;
  const rows = setup.players.map((p, i) => (p.bot ? `
    <div class="player-row bot" style="--seat:${seatColor(i)}">
      <button class="avatar big-tap" data-action="botkind" data-i="${i}" aria-label="Change computer player">${p.emoji}</button>
      <button class="bot-name" data-action="botkind" data-i="${i}"><b>${esc(p.name)} <span class="cpu">CPU</span></b><small>${BOTS[p.bot].style}</small></button>
      <button class="icon-btn" data-action="remove" data-i="${i}" aria-label="Remove ${esc(p.name)}">✕</button>
    </div>` : `
    <div class="player-row" style="--seat:${seatColor(i)}">
      <button class="avatar big-tap" data-action="emoji" data-i="${i}" aria-label="Change ${esc(p.name)}'s animal">${p.emoji}</button>
      <span class="name-slot" data-i="${i}"></span>
      ${setup.players.length > 1 ? `<button class="icon-btn" data-action="remove" data-i="${i}" aria-label="Remove ${esc(p.name)}">✕</button>` : ''}
    </div>`)).join('');
  return `
      <section class="panel">
        <h2>Pick a game</h2>
        <div class="modes">
          ${modeCard('classic', 'Classic', '13 rounds', `${miniDie(5, 'ivory')}${miniDie(3, 'ivory')}`)}
          ${modeCard('rainbow', 'Rainbow', '17 rounds · colored dice', `${miniDie(4, 'red')}${miniDie(6, 'green')}${miniDie(2, 'blue')}`)}
        </div>

      </section>

      <section class="panel">
        <h2>Who's playing?</h2>
        ${rows}
        ${setup.players.length < MAX_PLAYERS ? `<div class="add-row">
          <button class="add-player" data-action="add"><span>＋</span> Person</button>
          <button class="add-player" data-action="addbot"><span>＋</span> Computer</button>
        </div>` : ''}
      </section>

      <button class="cta" data-action="start">Let's roll! <span aria-hidden="true">🎲</span></button>
      ${game && !game.over ? '<button class="ghost" data-action="resume">Back to saved game</button>' : ''}
      <details class="setup-options" ${ui.setupOptions ? 'open' : ''}>
        <summary>More game options${setup.duplicate ? ' · Duplicate on' : ''}</summary>
        <div class="panel">
          <button class="row-btn dup" data-action="duplicate" role="switch" aria-checked="${!!setup.duplicate}">
            <span><b>Duplicate</b><small>Everyone gets the same dice. Best decisions win!</small></span>
            <span class="switch ${setup.duplicate ? 'on' : ''}"><i></i></span>
          </button>
          ${musicRow()}
        </div>
      </details>
      <button class="ghost" data-action="records">🏆 Family records</button>
      ${offlineReady ? '<p class="offline-note">✓ Ready to play without internet</p>' : ''}`;
}

function resumeScreen() {
  const cur = game.current;
  return `
    <div class="home resume-home">
      <header class="hero small">
        <h1 class="wordmark" aria-label="Rattle" data-action="logo">${LOGO_CUP}<span class="word" aria-hidden="true">${WORD_RATTLE}</span></h1>
        <p class="tagline">Welcome back! Your game is right where you left it.</p>
      </header>
      <section class="panel resume">
        <h2>${modeName(game.mode)} · Round ${game.round} of ${game.rounds}</h2>
        <ul class="resume-list">
          ${game.players.map((p, i) => `
            <li class="${i === cur ? 'up' : ''}">${avatar(i)}<span>${esc(p.name)}</span>
            <b>${totals(p, game.mode).grandTotal}</b>${i === cur ? '<small>up next</small>' : ''}</li>`).join('')}
        </ul>
      </section>
      <button class="cta" data-action="resume">Keep playing</button>
      <button class="ghost" data-action="newsetup">Start a new game</button>
    </div>`;
}

// ================================================================== game
function gameSkeleton() {
  return `
    <div class="game">
      <header class="g-top">
        <div class="chips" id="chips"></div>
        <small class="compact-round" id="compact-round"></small>
        <button class="round-btn" data-action="menu" aria-label="Menu"><span></span><span></span><span></span></button>
      </header>
      <div class="turn-line" id="turn-line"></div>
      <div class="table-hint" id="hint"></div>
      <div class="table-wrap"><div id="table"></div></div>
      <div class="controls" id="controls"></div>
      <section class="sheet-card" id="tiles"></section>
    </div>`;
}

function chipsHTML() {
  return game.players.map((p, i) => `
    <button class="chip ${i === game.current ? 'current' : ''}" style="--seat:${seatColor(i)}" data-action="scores"
      aria-label="${esc(p.name)}: ${totals(p, game.mode).grandTotal} points${i === game.current ? ', playing now' : ''}. Show scorecards">
      ${avatar(i)}<span class="chip-name">${esc(p.name)}</span><b>${totals(p, game.mode).grandTotal}</b>
    </button>`).join('');
}

function turnLineHTML() {
  const p = game.players[game.current];
  return `<b>${esc(p.name)}</b>'s turn <span class="dot">·</span> ${modeName(game.mode)}${game.duplicate ? ' Duplicate' : ''} <span class="dot">·</span> Round ${game.round}/${game.rounds}`;
}

function coachPick() {
  if (!settings.coach || ui.rolling || ui.botTurn || !hasRolled(game)) return null;
  const opts = options(game);
  const pick = suggest(opts, game.players[game.current].scores);
  // Before the last roll, only speak up for a great roll worth keeping.
  if (game.rollsLeft > 0 && !(opts[pick] >= 25)) return null;
  return pick;
}

function hintText() {
  if (ui.botTurn) return BOTS[seats[game.current].bot]?.style ?? '';
  if (ui.rolling) return '';
  const pick = coachPick();
  if (pick && !ui.pending) {
    const pts = options(game)[pick];
    return pts ? `💡 Coach: ${LABELS[pick]} for ${pts}` : `💡 Coach: take the 0 in ${LABELS[pick]}, it costs the least`;
  }
  if (!hasRolled(game) && !settings.flickTried) return 'The dice are in the cup. Tap it, tap Roll, or flick the table';
  if (!hasRolled(game)) return 'The dice are in the cup. Tap it to roll!';
  if (ui.pending) return 'Tap the box again, or the button, to score it';
  if (game.rollsLeft > 0) return 'Tap dice to hold them, or pick a box';
  return 'Pick a box to score';
}

// Full names for the Confirm button, where the scorecard tiles use short ones.
const FULL_NAMES = { smallStraight: 'Small Straight', largeStraight: 'Large Straight' };

function controlsHTML() {
  const rolled = hasRolled(game);
  if (ui.botTurn) {
    const i = game.current;
    const what = ui.pending ? `scores ${options(game)[ui.pending]} in ${LABELS[ui.pending]}` : ui.rolling ? 'is rolling…' : 'is thinking…';
    return `<div class="bot-banner" style="--seat:${seatColor(i)}">${avatar(i)}<span><b>${esc(game.players[i].name)}</b> ${what}</span>
      ${ui.undo ? `<button class="round-btn dark" data-action="undo" aria-label="Undo the last score">↶</button>` : ''}</div>`;
  }
  const dots = Array.from({ length: ROLLS_PER_TURN }, (_, i) =>
    `<i class="${i < game.rollsLeft ? 'on' : ''}"></i>`).join('');
  if (ui.pending) {
    const pts = options(game)[ui.pending];
    return `
      <button class="cta score-cta" data-action="confirm"><span>Confirm ${FULL_NAMES[ui.pending] ?? LABELS[ui.pending]}</span><b class="pts">${pts}</b></button>
      <button class="round-btn cancel" data-action="cancel" aria-label="Cancel">✕</button>`;
  }
  const label = ui.rolling ? 'Rolling…' : !rolled ? 'Roll' : game.rollsLeft > 0 ? 'Roll again' : 'Pick a box';
  const left = game.rollsLeft === 0 ? 'No rolls left' : game.rollsLeft === 1 ? 'Last roll' : `${game.rollsLeft} rolls left`;
  return `
    <button class="cta roll-cta ${game.rollsLeft === 1 ? 'last' : ''}" data-action="roll" ${game.rollsLeft === 0 || ui.rolling ? 'disabled' : ''}>
      <span>${label}</span><span class="left"><span class="rolls" aria-hidden="true">${dots}</span>${left}</span>
    </button>
    ${ui.undo ? `<button class="round-btn" data-action="undo" aria-label="Undo the last score">↶</button>` : ''}`;
}

function tilesHTML() {
  const { upper, lower } = categoriesFor(game.mode);
  const player = game.players[game.current];
  const opts = ui.rolling ? {} : options(game);
  const t = totals(player, game.mode);

  const coach = coachPick();
  const tile = (cat, inner, extra = '') => {
    const v = player.scores[cat];
    const can = cat in opts;
    const state = v != null ? 'filled' : can ? (opts[cat] === 0 ? 'zero' : 'open') : 'empty';
    const shown = v != null ? v : can ? opts[cat] : '';
    const sel = (ui.pending === cat ? ' selected' : '') + (coach === cat && !ui.pending ? ' coach' : '');
    const stamp = ui.stamp === cat ? ' stamped' : '';
    const aria = v != null ? `${LABELS[cat]}: scored ${v}` : can ? `Score ${opts[cat]} in ${LABELS[cat]}` : `${LABELS[cat]}: empty`;
    return `<button class="tile ${state}${sel}${stamp} ${extra}" data-action="tile" data-cat="${cat}" aria-label="${aria}" ${can ? '' : 'aria-disabled="true"'}>
      ${inner}<b class="val">${shown}</b></button>`;
  };
  const upperTiles = upper.map((c, i) => tile(c, miniDie(i + 1, 'ivory'), 'up')).join('');
  const lowerTiles = lower.map((c) => {
    const flush = c.endsWith('Flush') ? `<span class="swatch mark ${c.replace('Flush', '')}"></span>` : '';
    const chf = c === 'colorFullHouse' ? '<span class="tri"><span class="swatch mark red"></span><span class="swatch mark green"></span></span>' : '';
    return tile(c, `<span class="lbl">${flush}${chf}${LABELS[c]}</span>`, 'low');
  }).join('');
  const pct = Math.min(100, Math.round((t.upperSum / POINTS.upperBonusThreshold) * 100));
  const upperDone = upper.every((c) => player.scores[c] != null);
  const bonusText = t.upperBonus ? `Bonus earned! +${POINTS.upperBonus}`
    : upperDone ? 'No bonus this time' : `${t.upperSum} / ${POINTS.upperBonusThreshold} for +${POINTS.upperBonus} bonus`;
  return `
    <div class="upper-grid">${upperTiles}</div>
    <div class="bonus ${t.upperBonus ? 'got' : ''} ${ui.bonusFlash ? 'just-got' : ''}"><div class="bar"><i style="width:${pct}%"></i></div><span>${bonusText}</span></div>
    <div class="lower-grid">${lowerTiles}</div>
    <div class="sheet-total">
      ${t.fiveKindBonus ? `<span>5-of-a-kind bonus <b>+${t.fiveKindBonus}</b></span>` : '<span></span>'}
      <span>Total <b class="grand">${t.grandTotal}</b></span>
    </div>`;
}

function updateGame() {
  const chips = document.getElementById('chips');
  chips.innerHTML = chipsHTML();
  document.getElementById('compact-round').textContent = `Round ${game.round}/${game.rounds}`;
  chips.classList.toggle('many', game.players.length > 2);
  document.getElementById('turn-line').innerHTML = turnLineHTML();
  document.getElementById('hint').textContent = hintText();
  document.getElementById('controls').innerHTML = controlsHTML();
  document.getElementById('tiles').innerHTML = tilesHTML();
  document.querySelector('.game').style.setProperty('--seat', seatColor(game.current));
  // The cup is out whenever the player can still roll.
  table?.setCupReady(!ui.rolling && !game.over && game.rollsLeft > 0);
  const current = chips.querySelector('.current');
  if (current) chips.scrollLeft = current.offsetLeft - (chips.clientWidth - current.offsetWidth) / 2;
}

// ================================================================== overlays
function passOverlay() {
  const i = game.current;
  const p = game.players[i];
  return `
    <div class="pass" style="--seat:${seatColor(i)}" data-action="unpass">
      <div class="pass-inner">
        <p class="pass-kicker">Round ${game.round} of ${game.rounds}</p>
        ${avatar(i, 'huge bounce')}
        <p class="pass-to">Pass to</p>
        <h2 class="pass-name">${esc(p.name)}</h2>
        <p class="pass-score">${totals(p, game.mode).grandTotal} points so far</p>
        <button class="cta light" data-action="unpass">I've got it!</button>
        ${ui.undo ? `<button class="ghost light" data-action="undo">↶ Oops, undo ${esc(ui.undo.players[ui.undo.current].name)}'s last score</button>` : ''}
      </div>
    </div>`;
}

function menuOverlay() {
  if (ui.confirmQuit) {
    return `
      <div class="scrim" data-action="closemenu"></div>
      <div class="sheet" role="dialog" aria-label="End this game?">
        <div class="grabber"></div>
        <h2>End this game?</h2>
        <p class="muted">Everyone's scores will be lost.</p>
        <button class="cta" data-action="closemenu">Keep playing</button>
        <button class="danger" data-action="quit">Yes, end the game</button>
      </div>`;
  }
  return `
    <div class="scrim" data-action="closemenu"></div>
    <div class="sheet menu-sheet" role="dialog" aria-label="Menu">
      <div class="grabber"></div>
      <div class="sheet-heading"><h2>Paused</h2><button class="sheet-close" data-action="closemenu" aria-label="Close menu">✕</button></div>
      <div class="sheet-body menu-grid"><div>
      <button class="row-btn" data-action="mute" role="switch" aria-checked="${!isMuted()}">
        <span>${isMuted() ? '🔇' : '🔊'} Sound</span><span class="switch ${isMuted() ? '' : 'on'}"><i></i></span>
      </button>
      <button class="row-btn" data-action="coach" role="switch" aria-checked="${!!settings.coach}">
        <span>💡 Coach hints</span><span class="switch ${settings.coach ? 'on' : ''}"><i></i></span>
      </button>
      <button class="row-btn" data-action="calm" role="switch" aria-checked="${!!settings.calm}">
        <span>🌙 Calm motion</span><span class="switch ${settings.calm ? 'on' : ''}"><i></i></span>
      </button>
      ${musicRow()}
      </div><div>
      <div class="row-btn seg-row"><span>📳 Shake to roll</span>
        <span class="seg" role="radiogroup" aria-label="Shake to roll">
          ${[['off', 'Off'], ['hard', 'Hard'], ['light', 'Light']].map(([v, l]) =>
            `<button role="radio" aria-checked="${settings.shake === v}" data-action="shake" data-v="${v}">${l}</button>`).join('')}
        </span>
      </div>
      <button class="row-btn" data-action="scores"><span>📋 Everyone's scorecards</span><span class="chev">›</span></button>
      <details class="rules">
        <summary class="row-btn"><span>📖 How to play</span><span class="chev">›</span></summary>
        <div class="rules-body">
          <p>Roll five dice up to three times. Tap dice to hold them between rolls.</p>
          <p>Then fill one box on your scorecard, even if it scores 0. Most points after every box is filled wins.</p>
          <p><b>Top boxes</b> add up one number. Get 63 or more there for a +35 bonus.</p>
          <p><b>3 / 4 of a Kind</b> and <b>Chance</b> add up all five dice. <b>Full House</b> (3 + 2) is 25, <b>Small Straight</b> (4 in a row) is 30, <b>Large Straight</b> (5 in a row) is 40, and <b>5 of a Kind</b> is 50. Another 5 of a Kind later is +100.</p>
          <p><b>Rolling:</b> tap Roll, flick the table upward (faster flicks throw harder), or turn on Shake to roll.</p>
          ${game.duplicate ? '<p><b>Duplicate:</b> everyone gets the same dice each round. If you reroll a die on your 2nd or 3rd roll, it lands the same as it did for anyone else who rerolled that die.</p>' : ''}
          ${game.mode === 'rainbow' ? '<p><b>Rainbow:</b> all five dice the same color is a Flush (35). Three of one color and two of another is a Color Full House (15).</p>' : ''}
        </div>
      </details>
      </div></div>
      <div class="sheet-footer">
      <button class="cta" data-action="closemenu">Back to the game</button>
      <button class="text-btn" data-action="askquit">End this game</button>
      </div>
    </div>`;
}

function scoresOverlay() {
  const { upper, lower } = categoriesFor(game.mode);
  const head = game.players.map((p, i) => `<th>${avatar(i, 'small')}<span>${esc(p.name)}</span></th>`).join('');
  const row = (cat) => `<tr><td>${LABELS[cat]}</td>${game.players.map((p) => `<td>${p.scores[cat] ?? ''}</td>`).join('')}</tr>`;
  const tot = (label, key, cls = '') => `<tr class="${cls}"><td>${label}</td>${game.players.map((p) => `<td>${totals(p, game.mode)[key]}</td>`).join('')}</tr>`;
  return `
    <div class="scrim" data-action="closescores"></div>
    <div class="sheet tall score-sheet" role="dialog" aria-label="Scorecards">
      <div class="grabber"></div>
      <div class="sheet-heading"><h2>Scorecards</h2><button class="sheet-close" data-action="closescores" aria-label="Close scorecards">✕</button></div>
      <div class="table-scroll">
        <table class="scorecard">
          <thead><tr><th></th>${head}</tr></thead>
          <tbody>
            ${upper.map(row).join('')}
            ${tot('Bonus', 'upperBonus', 'sub')}
            ${lower.map(row).join('')}
            ${tot('5-of-a-kind bonus', 'fiveKindBonus', 'sub')}
            ${tot('Total', 'grandTotal', 'grand')}
          </tbody>
        </table>
      </div>
      <div class="sheet-footer"><button class="cta" data-action="closescores">Done</button></div>
    </div>`;
}

// "New family record!", personal bests and new badges, under a player's name at game over.
function newsLine(i, big = false) {
  const n = ui.news?.[i];
  if (!n) return '';
  const bits = [];
  if (n.familyBest) bits.push('<span class="flag gold">New family record!</span>');
  else if (n.personalBest) bits.push('<span class="flag">Personal best!</span>');
  for (const b of n.newBadges) bits.push(`<span class="badge" title="${BADGES[b].how}">${BADGES[b].icon} ${BADGES[b].name}</span>`);
  return bits.length ? `<span class="news${big ? ' big' : ''}">${bits.join('')}</span>` : '';
}

function recordsOverlay() {
  const modes = ['classic', 'rainbow', 'classic-duplicate', 'rainbow-duplicate'];
  const modeLabel = (m) => m.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
  const bests = modes.filter((m) => records.best[m]).map((m) => `
    <li><span>${modeLabel(m)}</span><b>${records.best[m].score}</b><small>${esc(records.best[m].name)}</small></li>`).join('');
  const players = Object.values(records.players).sort((a, b) => b.wins - a.wins || b.games - a.games);
  const allBadges = Object.entries(BADGES);
  const people = players.map((p) => `
    <div class="person">
      <div class="person-top"><b>${esc(p.name)}</b><span>${p.games} game${p.games === 1 ? '' : 's'} · ${p.wins} win${p.wins === 1 ? '' : 's'}</span></div>
      <div class="person-best">${modes.filter((m) => p.best[m] != null).map((m) => `<span>${modeLabel(m)} best <b>${p.best[m]}</b></span>`).join('')}</div>
      <div class="badges">${allBadges.map(([id, b]) => `<span class="badge ${p.badges.includes(id) ? '' : 'locked'}" title="${b.how}">${b.icon}<small>${b.name}</small></span>`).join('')}</div>
    </div>`).join('');
  return `
    <div class="scrim" data-action="closeoverlay"></div>
    <div class="sheet tall records-sheet" role="dialog" aria-label="Family records">
      <div class="grabber"></div>
      <div class="sheet-heading"><h2>🏆 Family records</h2><button class="sheet-close" data-action="closeoverlay" aria-label="Close family records">✕</button></div>
      <div class="sheet-body">
      ${bests ? `<ul class="bests">${bests}</ul>` : '<p class="muted">Finish a game to set the first record!</p>'}
      ${people}
      ${players.length ? `<details class="rules"><summary class="row-btn"><span>How to earn badges</span><span class="chev">›</span></summary>
        <div class="rules-body">${allBadges.map(([, b]) => `<p>${b.icon} <b>${b.name}</b>: ${b.how}</p>`).join('')}</div></details>` : ''}
      </div><div class="sheet-footer"><button class="cta" data-action="closeoverlay">Done</button></div>
    </div>`;
}

function overOverlay() {
  const st = standings(game);
  const top = st[0].total;
  const winners = st.filter((s) => s.total === top);
  const solo = game.players.length === 1;
  const medal = ['🥇', '🥈', '🥉', '🎈'];
  let place = 0;
  const rows = st.map((s, k) => {
    if (k > 0 && s.total < st[k - 1].total) place = k;
    return `<li style="--seat:${seatColor(s.index)};--delay:${0.25 + k * 0.15}s">
      <span class="medal">${medal[place]}</span>${avatar(s.index)}<span class="nm">${esc(s.name)}</span>
      <b class="count" data-to="${s.total}">0</b></li>`;
  }).join('');
  const title = solo ? 'Final score' : winners.length > 1 ? 'It\'s a tie!' : `${esc(winners[0].name)} wins!`;
  const awards = game.players.map((p, i) => newsLine(i) ? `<div class="result-award"><b>${esc(p.name)}</b>${newsLine(i)}</div>` : '').join('');
  return `
    <div class="over" style="--seat:${seatColor(winners[0].index)}">
      <div class="over-card">
        <div class="trophy" aria-hidden="true">${solo ? '🎯' : '🏆'}</div>
        <h2>${title}</h2>
        <div class="over-results">
          ${solo ? `<p class="solo-score count" data-to="${top}">0</p>` : `<ol class="podium">${rows}</ol>`}
          ${awards ? `<details class="result-badges"><summary>New badges &amp; records</summary>${awards}</details>` : ''}
        </div>
        <div class="over-actions">
        <button class="cta" data-action="rematch">Play again</button>
        <button class="ghost dark" data-action="newsetup">Change players or game</button>
        ${ui.undo ? `<button class="text-btn" data-action="undo">↶ Undo the last score</button>` : ''}
        </div>
      </div>
    </div>`;
}

function updateLayer() {
  let html = '';
  if (ui.overlay === 'replace') html = `
    <div class="scrim" data-action="closeoverlay"></div>
    <div class="sheet" role="dialog" aria-label="Replace saved game?">
      <h2>Start a new game?</h2><p class="muted">This will replace your saved game and its scores.</p>
      <button class="cta" data-action="resume">Keep saved game</button>
      <button class="danger" data-action="replace">Start new game</button>
    </div>`;
  else if (ui.overlay === 'records') html = recordsOverlay();
  else if (ui.screen === 'game' && game) {
    if (game.over) html = overOverlay();
    else if (ui.overlay === 'pass') html = passOverlay();
    else if (ui.overlay === 'menu') html = menuOverlay();
    else if (ui.overlay === 'scores') html = scoresOverlay();
  }
  const key = html ? `${ui.overlay}|${game?.over}|${ui.confirmQuit}` : '';
  layer.innerHTML = html;
  layer.classList.toggle('open', !!html);
  if (html && layer.dataset.key !== key) layer.querySelector('.sheet, .pass-inner, .over-card')?.classList.add('enter');
  layer.dataset.key = key;
  if (game?.over) countUp();
}

function countUp() {
  layer.querySelectorAll('.count').forEach((el) => {
    const to = Number(el.dataset.to);
    if (reducedMotion()) { el.textContent = to; return; }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 1100);
      el.textContent = Math.round(to * (1 - (1 - p) ** 3));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

// ================================================================== drawing
let shownScreen = null;
function render() {
  if (ui.screen !== shownScreen) {
    table?.destroy(); table = null;
    toy?.destroy(); toy = null;
    shownScreen = ui.screen;
    if (ui.screen === 'game') {
      app.innerHTML = gameSkeleton();
      table = new DiceTable(document.getElementById('table'), {
        onTap: (i) => act('hold', i),
        onCup: () => act('roll'),
        onFlick: (power) => { if (!settings.flickTried) { settings.flickTried = true; save(SETTINGS_KEY, settings); } act('roll', power); },
        onHit: (s) => { playHit(s); if (s > 0.5) buzz(8); },
      });
      table.sync(game.dice.map((d, i) => ({ ...d, value: d.value ?? (i % 6) + 1 })), { waiting: !hasRolled(game) });
    }
  }
  if (ui.screen === 'setup') {
    ui.setupOptions = document.querySelector('.setup-options')?.open ?? ui.setupOptions;
    // Keep the toy dice when only the options below them change.
    const body = document.getElementById('setup-body');
    if (body && toy) body.innerHTML = setupBody();
    else { app.innerHTML = setupScreen(); mountToy(); }
    mountNameFields();
  }
  else if (ui.screen === 'resume') app.innerHTML = resumeScreen();
  else updateGame();
  updateLayer();
}

// Name boxes live in their own little frames. iPhones keep an "Undo Typing" history for
// typing on a page and offer it whenever the phone is shaken, which would pop up during
// Shake to roll. Typing inside a frame that is removed when the screen changes leaves no
// history behind, so shaking never brings that box up.
function mountNameFields() {
  const css = getComputedStyle(document.body);
  document.querySelectorAll('.name-slot').forEach((slot) => {
    const i = Number(slot.dataset.i);
    const row = slot.closest('.player-row');
    const seat = getComputedStyle(row).getPropertyValue('--seat').trim() || '#ff8a3d';
    const frame = document.createElement('iframe');
    frame.className = 'name-frame';
    frame.title = `Player ${i + 1} name`;
    frame.srcdoc = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
      html,body{margin:0;background:transparent;overflow:hidden}
      input{box-sizing:border-box;width:100%;height:52px;padding:0 14px;font-family:${css.fontFamily.replace(/"/g, "'")};font-size:1.1rem;font-weight:700;
        color:#26223f;border-radius:14px;border:2.5px solid #ebe3d0;background:#fff;transition:border-color .2s;-webkit-appearance:none;appearance:none}
      input:focus{outline:none;border-color:${seat}}
    </style></head><body><input maxlength="14" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Player ${i + 1} name"></body></html>`;
    frame.addEventListener('load', () => {
      const input = frame.contentDocument?.querySelector('input');
      if (!input) return;
      input.value = setup.players[i]?.name ?? '';
      input.addEventListener('input', () => {
        if (!setup.players[i]) return;
        setup.players[i].name = input.value;
        save(SETUP_KEY, setup);
      });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
    });
    slot.replaceWith(frame);
  });
}

function mountToy() {
  const el = document.getElementById('toy');
  if (!el) return;
  toy = new DiceTable(el, { count: 3, rail: false, compact: true, onHit: (s) => playHit(s * 0.7) });
  const faces = () => [0, 1, 2].map(() => ({ value: 1 + Math.floor(Math.random() * 6), color: null, held: false }));
  toy.sync([{ value: 5 }, { value: 3 }, { value: 6 }].map((d) => ({ ...d, color: null, held: false })));
  toy.onTap = () => toy.roll(faces());
  if (!reducedMotion()) setTimeout(() => toy?.roll(faces()), 450);
}

// ================================================================== celebrations
// The player strictly ahead of everyone else, or null when there's a tie at the top.
function leaderOf(g) {
  if (g.players.length < 2) return null;
  const t = g.players.map((p) => totals(p, g.mode).grandTotal);
  const top = Math.max(...t);
  return t.filter((v) => v === top).length === 1 ? t.indexOf(top) : null;
}

// Cheers for a scored box (see cheerForScore): what the banner says, its look and its sound.
// Returns how long it lasts, so the next cheer can wait its turn.
function cheerScore(kind, cat, name) {
  if (kind === 'fiveKind') {
    playFireworks();
    buzz([60, 50, 60, 50, 60, 50, 200]);
    celebrate(['5 of a Kind!', name], 'fivekind', 5200, { fireworks: true });
    return 5200;
  }
  const text = `${FULL_NAMES[cat] ?? LABELS[cat]}!`;
  const look = kind === 'flush' ? cat.replace('Flush', '') : kind;
  ({ flush: playFanfare, straight: playWhoosh, house: playDoorbell })[kind]();
  buzz([40, 60, 40, 60, 120]);
  celebrate([text, name], look, 2600);
  return 2600;
}

// Drawn outside #app so redrawing the game doesn't interrupt it. Taps pass straight through.
function celebrate(lines, color, ms = 2600, { fireworks = false, seat = null, emoji = null } = {}) {
  document.querySelector('.celebration')?.remove();
  const el = document.createElement('div');
  el.className = `celebration${color ? ' ' + color : ''}`;
  el.setAttribute('role', 'status');
  const confetti = reducedMotion() ? '' : Array.from({ length: fireworks ? 90 : 48 }, (_, i) =>
    `<i style="--x:${Math.random() * 100}vw;--d:${(Math.random() * (fireworks ? 2.2 : 0.7)).toFixed(2)}s;--r:${Math.floor(Math.random() * 900 - 450)}deg;--c:var(--confetti-${i % 5});--w:${6 + Math.floor(Math.random() * 7)}px"></i>`).join('');
  // Fireworks: bursts of sparks from points across the top of the screen, one after another.
  const bursts = !fireworks || reducedMotion() ? '' : Array.from({ length: 7 }, (_, b) => {
    const hue = ['#ffd75e', '#ff7a90', '#7ee0ff', '#9dff8a', '#c79bff', '#ffffff', '#ffb14a'][b];
    const sparks = Array.from({ length: 26 }, (_, k) =>
      `<b style="--a:${Math.round((k / 26) * 360 + Math.random() * 8)}deg;--r:${Math.round(70 + Math.random() * 70)}px"></b>`).join('');
    return `<span class="burst" style="left:${12 + Math.random() * 76}vw;top:${10 + Math.random() * 45}vh;--delay:${(0.3 + b * 0.42).toFixed(2)}s;--h:${hue}">${sparks}</span>`;
  }).join('');
  if (seat) el.style.setProperty('--seat', seat);
  const icon = emoji ? `<span class="banner-icon">${emoji}</span>` : '';
  el.innerHTML = `${bursts}${confetti}${lines.length ? `<div class="banner">${icon}${lines.map(esc).join('<br>')}</div>` : ''}`;
  document.body.append(el);
  setTimeout(() => el.remove(), ms);
}

// ================================================================== actions
function startGame(mode, players, duplicate = false) {
  seats = players.map((p) => ({ emoji: p.emoji, bot: p.bot || null }));
  setGame(createGame({ mode, duplicate, playerNames: players.map((p) => p.name) }));
  ui = freshUi('game');
  shownScreen = null;
}

// ---------- whose turn: pass screen or computer player ----------
let lastRoll = Promise.resolve();
let botToken = 0;
let botActing = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Called when a turn starts. A person gets the "pass to" screen, unless they're the one
// already holding the device (or the only person playing). A computer player just plays.
function beginTurn(fresh = false) {
  const i = game.current;
  if (isBot(i)) {
    ui.overlay = null;
    botTurn();
    return;
  }
  ui.botTurn = false;
  const people = humans().length;
  ui.overlay = people > 1 && (fresh || ui.lastHuman !== i) ? 'pass' : null;
}

function botDo(name, arg) { botActing = true; try { act(name, arg); } finally { botActing = false; } }

async function botTurn() {
  const token = ++botToken;
  const i = game.current;
  const kind = seats[i].bot;
  ui.botTurn = true;
  const alive = () => token === botToken && ui.screen === 'game' && game && !game.over && game.current === i;
  const pause = async (ms) => {
    await sleep(ms);
    while (alive() && ui.overlay) await sleep(200); // paused while the menu is open
    return alive();
  };
  // A longer first pause leaves time to undo a person's mis-tapped score.
  if (!await pause(ui.undo ? 1600 : 800)) return;
  botDo('roll', 0.8 + Math.random() * 0.5);
  await lastRoll;
  while (game.rollsLeft > 0) {
    if (!await pause(700)) return;
    const p = game.players[i];
    const holds = chooseHolds(p.scores, game.dice, game.mode, kind);
    if (!holds) break;
    for (let k = 0; k < 5; k++) {
      if (holds[k] !== game.dice[k].held) { botDo('hold', k); await sleep(reducedMotion() ? 0 : 220); }
    }
    if (!await pause(450)) return;
    botDo('roll', 0.8 + Math.random() * 0.5);
    await lastRoll;
  }
  if (!await pause(600)) return;
  ui.pending = chooseBox(game.players[i].scores, game.dice, game.mode, kind);
  render();
  if (!await pause(1100)) return;
  botDo('confirm');
}

const actions = {
  // Tap the Rattle title: the cup rattles, the die tumbles out and lands on a new number, and the letters jiggle.
  logo: (el) => {
    if (el.classList.contains('logo-rolling')) return 'skip-render';
    el.classList.add('logo-rolling', 'logo-still');
    const calm = reducedMotion();
    let n = 0;
    const rattle = setInterval(() => { playHit(0.12 + Math.random() * 0.25); if (++n >= 8) clearInterval(rattle); }, 85);
    const pips = el.querySelector('.logo-pips');
    const value = 1 + Math.floor(Math.random() * 6);
    setTimeout(() => { if (pips) pips.innerHTML = logoPips(value); }, calm ? 700 : 1000);
    if (!calm) setTimeout(() => playHit(0.55), 1380);
    setTimeout(() => el.classList.remove('logo-rolling'), calm ? 800 : 1700);
    return 'skip-render';
  },
  mode: (el) => { setup.mode = el.dataset.mode; save(SETUP_KEY, setup); playTap(); },
  emoji: (el) => {
    const p = setup.players[Number(el.dataset.i)];
    const used = new Set(setup.players.map((o) => o.emoji));
    let k = EMOJIS.indexOf(p.emoji);
    do { k = (k + 1) % EMOJIS.length; } while (used.has(EMOJIS[k]) && EMOJIS[k] !== p.emoji);
    if (toy) toy.onTap(); // the toy dice join in
    p.emoji = EMOJIS[k];
    save(SETUP_KEY, setup);
    playTap();
  },
  add: () => {
    if (setup.players.length >= MAX_PLAYERS) return;
    const used = new Set(setup.players.map((o) => o.emoji));
    setup.players.push({ name: `Player ${setup.players.length + 1}`, emoji: EMOJIS.find((e) => !used.has(e)) });
    save(SETUP_KEY, setup);
  },
  remove: (el) => { setup.players.splice(Number(el.dataset.i), 1); save(SETUP_KEY, setup); },
  start: (confirmed) => {
    if (game && !game.over && confirmed !== true) { ui.overlay = 'replace'; return; }
    setup.players = setup.players.map((p, i) => ({ ...p, name: p.name.trim() || `Player ${i + 1}` }));
    save(SETUP_KEY, setup);
    startGame(setup.mode, setup.players, !!setup.duplicate);
    beginTurn(true);
  },
  replace: () => actions.start(true),
  resume: () => { ui.screen = 'game'; ui.overlay = null; beginTurn(true); },
  newsetup: () => { botToken++; ui = freshUi('setup'); },
  rematch: () => {
    startGame(game.mode, game.players.map((p, i) => ({ name: p.name, emoji: seats[i]?.emoji ?? EMOJIS[i], bot: seats[i]?.bot })), game.duplicate);
    beginTurn(true);
  },

  roll: (arg) => {
    if (ui.rolling || game.rollsLeft === 0 || game.over || ui.overlay || (ui.botTurn && !botActing)) return;
    const power = typeof arg === 'number' ? arg : 1;
    setGame(rollDice(game));
    ui.pending = null;
    ui.undo = null; // once the next roll is seen, the last score is locked in
    ui.rolling = true;
    table.setCupReady(false);
    buzz(15);
    lastRoll = table.roll(game.dice, power).then(() => {
      ui.rolling = false;
      render();
    });
  },
  hold: (i) => {
    if (ui.overlay || ui.rolling || !hasRolled(game) || game.rollsLeft === 0 || (ui.botTurn && !botActing)) return;
    setGame(toggleHold(game, i));
    ui.pending = null;
    playTap();
    buzz(10);
    table.setHeld(i, game.dice[i].held);
  },
  tile: (el) => {
    const cat = el.dataset.cat;
    if (ui.overlay || ui.rolling || ui.botTurn || !(cat in options(game))) return;
    if (ui.pending === cat) { actions.confirm(); return; }
    ui.pending = cat;
    playTap();
  },
  cancel: () => { ui.pending = null; },
  confirm: () => {
    const cat = ui.pending;
    if (ui.overlay || !cat || (ui.botTurn && !botActing)) return;
    if (!isBot(game.current)) ui.lastHuman = game.current;
    // Undo is for people's mis-taps, not the computer's moves.
    ui.undo = isBot(game.current) ? null : game; // states are never mutated, so the old one is a perfect snapshot
    const scorer = game.current;
    const before = totals(game.players[scorer], game.mode);
    const hadBonus = before.upperBonus > 0;
    const pts = options(game)[cat];
    const leaderBefore = leaderOf(game) ?? ui.lastLeader ?? null;
    setGame(scoreCategory(game, cat));
    const after = totals(game.players[scorer], game.mode);
    const gotBonus = !hadBonus && after.upperBonus > 0;
    const cheer = cheerForScore(cat, pts, after.fiveKindBonus > before.fiveKindBonus);
    const leaderAfter = leaderOf(game);
    // Someone new out in front (not just the first person to score): say so.
    const newLeader = leaderAfter != null && leaderBefore != null && leaderAfter !== leaderBefore && !game.over ? leaderAfter : null;
    if (leaderAfter != null) ui.lastLeader = leaderAfter;
    ui.pending = null;
    playScore();
    buzz(20);
    // Show the stamp on the scorer's card for a moment before handing over.
    const next = game.current;
    game = { ...game, current: scorer };
    ui.stamp = cat;
    ui.bonusFlash = gotBonus;
    render();
    game = { ...game, current: next };
    ui.stamp = null;
    ui.bonusFlash = false;
    // The dice go back in the cup, ready to be passed to the next player.
    if (!game.over) table.gather();
    // Celebrations, one after another: the box just scored, the top bonus, a new leader.
    const name = game.players[scorer].name;
    let at = 150;
    if (cheer) { const c = cheer; setTimeout(() => cheerScore(c, cat, name), at); at += c === 'fiveKind' ? 5000 : 2400; }
    if (gotBonus) {
      setTimeout(() => {
        playFanfare();
        buzz([30, 50, 30, 50, 90]);
        celebrate([`Top Bonus! +${POINTS.upperBonus}`, name], 'bonus', 3000);
      }, at);
      at += 2600;
    }
    const handOff = at > 150 ? at - 100 : 650; // the next player waits until the cheering is done
    if (newLeader != null) {
      setTimeout(() => {
        playLead();
        celebrate([`${game.players[newLeader].name} has taken the lead!`], 'lead', 2800, { seat: seatColor(newLeader), emoji: seats[newLeader]?.emoji });
      }, Math.max(at, 250));
    }
    ui.rolling = true; // lock the controls during the hand-off
    setTimeout(() => {
      ui.rolling = false;
      if (ui.screen !== 'game') return;
      if (game.over) {
        ui.recordsBefore = records;
        const result = recordGame(records, game, new Date().toISOString().slice(0, 10));
        records = result.records;
        ui.news = result.news;
        save(RECORDS_KEY, records);
        render();
        if (!reducedMotion()) celebrate([], null, 4000);
        playFanfare();
        return;
      }
      beginTurn();
      render();
    }, handOff);
    return 'skip-render';
  },
  undo: () => {
    if (!ui.undo) return;
    if (game.over && ui.recordsBefore) { records = ui.recordsBefore; save(RECORDS_KEY, records); }
    botToken++; // stop any computer turn that had started
    setGame(ui.undo);
    ui = { ...ui, undo: null, pending: null, overlay: null, news: null, recordsBefore: null, botTurn: false };
    table.sync(game.dice);
  },
  unpass: () => { ui.overlay = null; },
  menu: () => { ui.overlay = 'menu'; ui.confirmQuit = false; },
  scores: () => { ui.overlay = 'scores'; },
  closescores: () => { ui.overlay = null; },
  askquit: () => { ui.confirmQuit = true; },
  closemenu: () => { ui.overlay = null; ui.confirmQuit = false; },
  duplicate: () => { setup.duplicate = !setup.duplicate; save(SETUP_KEY, setup); playTap(); },
  records: () => { ui.overlay = 'records'; },
  closeoverlay: () => { ui.overlay = null; },
  coach: () => { settings.coach = !settings.coach; save(SETTINGS_KEY, settings); playTap(); },
  calm: () => { settings.calm = !settings.calm; save(SETTINGS_KEY, settings); applyMotion(); playTap(); },
  shake: (el) => {
    const v = el.dataset.v;
    const apply = () => { settings.shake = v; save(SETTINGS_KEY, settings); render(); };
    // iPhones ask permission before a page can feel the phone move.
    if (v !== 'off' && !('DeviceMotionEvent' in window)) {
      showNotice('Shake to roll is unavailable in this browser. Tap Roll or flick the table instead.');
      return 'skip-render';
    }
    if (v !== 'off' && typeof window.DeviceMotionEvent.requestPermission === 'function') {
      window.DeviceMotionEvent.requestPermission().then((r) => {
        if (r === 'granted') apply();
        else showNotice('Motion access was not allowed. Tap Roll or flick the table instead.');
      }).catch(() => showNotice('Shake to roll could not start. Tap Roll or flick the table instead.'));
      return 'skip-render';
    }
    apply();
    return 'skip-render';
  },
  mute: () => { settings.muted = !settings.muted; setMuted(settings.muted); save(SETTINGS_KEY, settings); syncMusic(); playTap(); },
  music: (el) => { settings.music = el.dataset.v; save(SETTINGS_KEY, settings); syncMusic(); playTap(); },
  quit: () => { botToken++; setGame(null); ui = freshUi('setup'); },
  addbot: () => {
    if (setup.players.length >= MAX_PLAYERS) return;
    const used = new Set(setup.players.map((o) => o.bot));
    const kind = Object.keys(BOTS).find((k) => !used.has(k));
    setup.players.push({ name: BOTS[kind].name, emoji: BOTS[kind].emoji, bot: kind });
    save(SETUP_KEY, setup);
    playTap();
  },
  botkind: (el) => {
    const p = setup.players[Number(el.dataset.i)];
    const kinds = Object.keys(BOTS);
    const used = new Set(setup.players.map((o) => o.bot));
    let k = kinds.indexOf(p.bot);
    do { k = (k + 1) % kinds.length; } while (used.has(kinds[k]) && kinds[k] !== p.bot);
    Object.assign(p, { bot: kinds[k], name: BOTS[kinds[k]].name, emoji: BOTS[kinds[k]].emoji });
    save(SETUP_KEY, setup);
    playTap();
  },
};

function act(name, arg) {
  if (!actions[name]) return;
  if (actions[name](arg) !== 'skip-render') render();
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || !(app.contains(el) || layer.contains(el))) return;
  act(el.dataset.action, el);
});


render();

// Shake to roll. Two strong jolts within half a second count as a shake, and after a roll
// it waits a moment, so a phone being passed around doesn't roll by accident.
// "Hard" needs a real shake; "Light" reacts to a gentler one.
const SHAKE_FORCE = { hard: 24, light: 15 };
let jolts = [];
let shakeQuietUntil = 0;
window.addEventListener('devicemotion', (e) => {
  const need = SHAKE_FORCE[settings.shake];
  if (!need || ui.screen !== 'game' || !game || game.over || ui.overlay || ui.rolling || game.rollsLeft === 0) return;
  const a = e.acceleration?.x != null ? e.acceleration : null;
  const g = e.accelerationIncludingGravity;
  const force = a ? Math.hypot(a.x, a.y, a.z) : g ? Math.abs(Math.hypot(g.x, g.y, g.z) - 9.81) : 0;
  const now = performance.now();
  if (now < shakeQuietUntil || force < need) return;
  jolts = jolts.filter((t) => now - t < 500);
  jolts.push(now);
  if (jolts.length >= 2) {
    jolts = [];
    shakeQuietUntil = now + 1500;
    act('roll', Math.min(1.45, 0.85 + force / 60));
  }
});

// Offline support: cache the app so it works on trains and planes.
// Once the offline copy is saved, the home screen says so.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.ready.then(() => {
    offlineReady = true;
    if (ui.screen === 'setup') {
      const home = document.getElementById('setup-body');
      if (home && !home.querySelector('.offline-note')) home.insertAdjacentHTML('beforeend', '<p class="offline-note">✓ Ready to play without internet</p>');
    }
  });
}
