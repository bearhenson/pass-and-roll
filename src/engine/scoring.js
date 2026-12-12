// Pure scoring rules. No DOM, no randomness. Every function here is covered by tests/.
// The source of truth for these rules is docs/RULES.md — change that first, then this.

export const COLORS = ['red', 'green', 'blue'];

export const UPPER = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
export const LOWER_CLASSIC = [
  'threeKind', 'fourKind', 'fullHouse', 'smallStraight', 'largeStraight', 'fiveKind', 'chance',
];
export const RAINBOW_EXTRA = ['redFlush', 'greenFlush', 'blueFlush', 'colorFullHouse'];

// Tunable point values. Rainbow values marked VERIFY in docs/RULES.md.
export const POINTS = {
  fullHouse: 25,
  smallStraight: 30,
  largeStraight: 40,
  fiveKind: 50,
  fiveKindBonus: 100,
  upperBonus: 35,
  upperBonusThreshold: 63,
  colorFlush: 35,
  colorFullHouse: 15,
};

export const LABELS = {
  ones: 'Ones', twos: 'Twos', threes: 'Threes', fours: 'Fours', fives: 'Fives', sixes: 'Sixes',
  threeKind: '3 of a Kind', fourKind: '4 of a Kind', fullHouse: 'Full House',
  smallStraight: 'Sm Straight', largeStraight: 'Lg Straight', fiveKind: '5 of a Kind',
  chance: 'Chance',
  redFlush: 'Red Flush', greenFlush: 'Green Flush', blueFlush: 'Blue Flush',
  colorFullHouse: 'Color Full House',
};

export function categoriesFor(mode) {
  const lower = mode === 'rainbow' ? [...LOWER_CLASSIC, ...RAINBOW_EXTRA] : LOWER_CLASSIC;
  return { upper: UPPER, lower, all: [...UPPER, ...lower] };
}

const sum = (dice) => dice.reduce((t, d) => t + d.value, 0);

function counts(dice, key = 'value') {
  const c = new Map();
  for (const d of dice) c.set(d[key], (c.get(d[key]) || 0) + 1);
  return [...c.values()].sort((a, b) => b - a);
}

export function isFiveKind(dice) {
  return dice.length === 5 && counts(dice)[0] === 5;
}

// All five dice the same color (Rainbow only).
export function isFlush(dice) {
  return dice.length === 5 && dice[0].color != null && dice.every((d) => d.color === dice[0].color);
}

// Special rolls worth celebrating, in the order the UI should announce them.
// Returns [] if the dice haven't been rolled yet.
export function celebrations(dice) {
  if (dice.some((d) => d.value == null)) return [];
  const out = [];
  if (isFiveKind(dice)) out.push('fiveKind');
  if (isFlush(dice)) out.push('flush');
  return out;
}

/**
 * What a roll deserves a cheer for, given the player's scorecard. Only boxes still open
 * count, so a second flush of the same color isn't cheered again. 5 of a Kind is always
 * cheered, alone (it's the biggest moment in the game).
 * Returns keys from: fiveKind, <color>Flush, largeStraight, smallStraight, fullHouse, colorFullHouse.
 */
export function cheersFor(dice, scores, mode) {
  if (dice.some((d) => d.value == null)) return [];
  if (isFiveKind(dice)) return ['fiveKind'];
  const all = categoriesFor(mode).all;
  const open = (c) => all.includes(c) && scores[c] == null;
  const out = [];
  if (mode === 'rainbow' && isFlush(dice) && open(`${dice[0].color}Flush`)) out.push(`${dice[0].color}Flush`);
  if (open('largeStraight') && rawScore('largeStraight', dice)) out.push('largeStraight');
  else if (open('smallStraight') && rawScore('smallStraight', dice)) out.push('smallStraight');
  if (open('fullHouse') && rawScore('fullHouse', dice)) out.push('fullHouse');
  if (open('colorFullHouse') && rawScore('colorFullHouse', dice)) out.push('colorFullHouse');
  return out;
}

function hasRun(dice, length) {
  const v = new Set(dice.map((d) => d.value));
  for (let start = 1; start + length - 1 <= 6; start++) {
    let ok = true;
    for (let k = 0; k < length; k++) if (!v.has(start + k)) { ok = false; break; }
    if (ok) return true;
  }
  return false;
}

// Raw score for a category, ignoring Joker rules.
export function rawScore(category, dice) {
  const upperIdx = UPPER.indexOf(category);
  if (upperIdx >= 0) {
    const face = upperIdx + 1;
    return dice.filter((d) => d.value === face).length * face;
  }
  const c = counts(dice);
  const colorCounts = counts(dice, 'color');
  switch (category) {
    case 'threeKind': return c[0] >= 3 ? sum(dice) : 0;
    case 'fourKind': return c[0] >= 4 ? sum(dice) : 0;
    case 'fullHouse': return c[0] === 3 && c[1] === 2 ? POINTS.fullHouse : 0;
    case 'smallStraight': return hasRun(dice, 4) ? POINTS.smallStraight : 0;
    case 'largeStraight': return hasRun(dice, 5) ? POINTS.largeStraight : 0;
    case 'fiveKind': return c[0] === 5 ? POINTS.fiveKind : 0;
    case 'chance': return sum(dice);
    case 'redFlush':
    case 'greenFlush':
    case 'blueFlush': {
      const color = category.replace('Flush', '');
      return dice.every((d) => d.color === color) ? POINTS.colorFlush : 0;
    }
    case 'colorFullHouse':
      return colorCounts[0] === 3 && colorCounts[1] === 2 ? POINTS.colorFullHouse : 0;
    default: throw new Error(`Unknown category: ${category}`);
  }
}

// Joker scores: a bonus 5-of-a-kind can fill these lower boxes at full value.
const JOKER_FIXED = { fullHouse: 'fullHouse', smallStraight: 'smallStraight', largeStraight: 'largeStraight' };

/**
 * Scores the current player could take right now, keyed by open category.
 * Applies the official "forced Joker" rule when a 5-of-a-kind is rolled
 * and the 5-of-a-kind box is already filled (with 50 or 0).
 */
export function availableScores(scores, dice, mode) {
  const { all, lower } = categoriesFor(mode);
  const open = all.filter((c) => scores[c] == null);
  const result = {};

  const joker = isFiveKind(dice) && scores.fiveKind != null;
  if (!joker) {
    for (const c of open) result[c] = rawScore(c, dice);
    return result;
  }

  const face = dice[0].value;
  const matchingUpper = UPPER[face - 1];
  if (scores[matchingUpper] == null) {
    // Must use the matching upper box.
    result[matchingUpper] = rawScore(matchingUpper, dice);
    return result;
  }
  const openLower = lower.filter((c) => scores[c] == null);
  if (openLower.length) {
    for (const c of openLower) {
      result[c] = JOKER_FIXED[c] ? POINTS[JOKER_FIXED[c]] : rawScore(c, dice);
    }
    return result;
  }
  // Only upper boxes left: score zero in any of them.
  for (const c of open) result[c] = 0;
  return result;
}

export function totals(player, mode) {
  const { upper, lower } = categoriesFor(mode);
  const s = player.scores;
  const upperSum = upper.reduce((t, c) => t + (s[c] || 0), 0);
  const upperBonus = upperSum >= POINTS.upperBonusThreshold ? POINTS.upperBonus : 0;
  const lowerSum = lower.reduce((t, c) => t + (s[c] || 0), 0);
  const bonus = player.fiveKindBonus || 0;
  return {
    upperSum,
    upperBonus,
    upperTotal: upperSum + upperBonus,
    lowerSum,
    fiveKindBonus: bonus,
    grandTotal: upperSum + upperBonus + lowerSum + bonus,
  };
}
