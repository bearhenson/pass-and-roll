// Game state machine. Pure functions: each takes a state and returns a NEW state.
// Randomness is injected (rng) so tests can be deterministic.

import { COLORS, categoriesFor, availableScores, isFiveKind, totals, POINTS } from './scoring.js';

export const MAX_PLAYERS = 4;
export const ROLLS_PER_TURN = 3;

export function createGame({ mode = 'classic', playerNames = ['Player 1'] } = {}) {
  if (!['classic', 'rainbow'].includes(mode)) throw new Error(`Unknown mode: ${mode}`);
  const names = playerNames.map((n) => String(n).trim()).filter(Boolean);
  if (names.length < 1 || names.length > MAX_PLAYERS) {
    throw new Error(`Need 1 to ${MAX_PLAYERS} players`);
  }
  const { all } = categoriesFor(mode);
  return {
    version: 1,
    mode,
    players: names.map((name) => ({
      name,
      scores: Object.fromEntries(all.map((c) => [c, null])),
      fiveKindBonus: 0,
    })),
    current: 0,
    round: 1,
    rounds: all.length,
    dice: Array.from({ length: 5 }, () => ({ value: null, color: null, held: false })),
    rollsLeft: ROLLS_PER_TURN,
    over: false,
  };
}

function rollDie(rng, mode) {
  return {
    value: 1 + Math.floor(rng() * 6),
    color: mode === 'rainbow' ? COLORS[Math.floor(rng() * COLORS.length)] : null,
    held: false,
  };
}

export function rollDice(state, rng = Math.random) {
  if (state.over || state.rollsLeft <= 0) return state;
  const dice = state.dice.map((d) => (d.held ? d : rollDie(rng, state.mode)));
  return { ...state, dice, rollsLeft: state.rollsLeft - 1 };
}

export function hasRolled(state) {
  return state.rollsLeft < ROLLS_PER_TURN;
}

export function toggleHold(state, index) {
  if (state.over || !hasRolled(state) || state.rollsLeft === 0) return state;
  const dice = state.dice.map((d, i) => (i === index ? { ...d, held: !d.held } : d));
  return { ...state, dice };
}

export function options(state) {
  if (!hasRolled(state) || state.over) return {};
  const player = state.players[state.current];
  return availableScores(player.scores, state.dice, state.mode);
}

export function scoreCategory(state, category) {
  const opts = options(state);
  if (!(category in opts)) return state;
  const player = state.players[state.current];

  let fiveKindBonus = player.fiveKindBonus;
  if (isFiveKind(state.dice) && player.scores.fiveKind === POINTS.fiveKind) {
    fiveKindBonus += POINTS.fiveKindBonus;
  }
  const updated = {
    ...player,
    scores: { ...player.scores, [category]: opts[category] },
    fiveKindBonus,
  };
  const players = state.players.map((p, i) => (i === state.current ? updated : p));

  const nextPlayer = (state.current + 1) % players.length;
  const round = nextPlayer === 0 ? state.round + 1 : state.round;
  const over = round > state.rounds;

  return {
    ...state,
    players,
    current: over ? state.current : nextPlayer,
    round: over ? state.rounds : round,
    dice: state.dice.map(() => ({ value: null, color: null, held: false })),
    rollsLeft: ROLLS_PER_TURN,
    over,
  };
}

export function standings(state) {
  return state.players
    .map((p, i) => ({ index: i, name: p.name, total: totals(p, state.mode).grandTotal }))
    .sort((a, b) => b.total - a.total);
}
