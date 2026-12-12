// Coach: suggests a good box to score right now. A simple rule of thumb, not a perfect
// player: it compares each option with what that box usually scores ("par") and picks
// the option that beats par by the most (or misses it by the least).

import { UPPER, POINTS } from './scoring.js';

// Roughly what a box scores in a typical game.
const PAR = {
  ones: 2, twos: 5, threes: 8, fours: 11, fives: 14, sixes: 17,
  threeKind: 22, fourKind: 14, fullHouse: 18, smallStraight: 25, largeStraight: 28,
  fiveKind: 18, chance: 22,
  redFlush: 6, greenFlush: 6, blueFlush: 6, colorFullHouse: 8,
};

/**
 * opts: { category: points } as options() returns. scores: the player's scorecard.
 * Returns the suggested category, or null if there's nothing to pick.
 */
// How good it is to put `pts` in `cat` now, compared with what that box usually scores.
export function optionValue(cat, pts) {
  let value = pts - (PAR[cat] ?? 10);
  const face = UPPER.indexOf(cat) + 1;
  if (face) {
    // Three of a number keeps you on track for the upper bonus: worth a little extra.
    if (pts >= face * 3) value += 2;
    // While the bonus is still possible, don't waste a high number on a low score.
    if (pts < face * 2) value -= face;
  }
  if (cat === 'fiveKind' && pts === POINTS.fiveKind) value += 100;
  if (cat === 'chance') value -= 4; // Chance is a safety net: save it if you can
  return value;
}

export function suggest(opts, scores = {}, valueOf = optionValue) {
  let best = null;
  let bestValue = -Infinity;
  for (const [cat, pts] of Object.entries(opts)) {
    const value = valueOf(cat, pts, scores);
    if (value > bestValue) { bestValue = value; best = cat; }
  }
  return best;
}
