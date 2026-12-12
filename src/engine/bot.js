// Computer players. Pure functions: randomness comes in through `rng`.
//
// A computer player looks at the dice, tries every way of holding them, imagines the
// reroll many times, and keeps the dice that tend to end up scoring best. Each
// personality judges "best" its own way.

import { availableScores, COLORS } from './scoring.js';
import { optionValue } from './coach.js';

export const BOTS = {
  owl: { name: 'Wise Owl', emoji: '🦉', style: 'Careful. Plays the long game.' },
  dino: { name: 'Daring Dino', emoji: '🦖', style: 'Risky. Chases big rolls.' },
  goat: { name: 'Greedy Goat', emoji: '🐐', style: 'Greedy. Grabs points now.' },
  sloth: { name: 'Sleepy Sloth', emoji: '🦥', style: 'Easy. Sometimes dozes off.' },
};

const BIG = new Set(['fiveKind', 'largeStraight', 'smallStraight', 'fullHouse', 'redFlush', 'greenFlush', 'blueFlush']);

// How each personality values putting `pts` in `cat`.
export function botValue(kind) {
  if (kind === 'goat') return (cat, pts) => pts + optionValue(cat, pts) * 0.2;
  if (kind === 'dino') return (cat, pts) => optionValue(cat, pts) + (BIG.has(cat) && pts > 0 ? pts * 0.35 : 0);
  return (cat, pts) => optionValue(cat, pts);
}

const best = (opts, valueOf) => {
  let v = -Infinity; let cat = null;
  for (const [c, p] of Object.entries(opts)) { const x = valueOf(c, p); if (x > v) { v = x; cat = c; } }
  return { cat, value: v };
};

// Which box to score. The sloth sometimes picks its second or third choice.
export function chooseBox(scores, dice, mode, kind = 'owl', rng = Math.random) {
  const opts = availableScores(scores, dice, mode);
  const valueOf = botValue(kind);
  const ranked = Object.keys(opts).sort((a, b) => valueOf(b, opts[b]) - valueOf(a, opts[a]));
  if (kind === 'sloth' && ranked.length > 2 && rng() < 0.35) return ranked[1 + Math.floor(rng() * 2)];
  return ranked[0] ?? null;
}

/**
 * Which dice to hold before the next roll. Returns an array of 5 booleans, or null to
 * stop rolling and score now.
 */
export function chooseHolds(scores, dice, mode, kind = 'owl', rng = Math.random, samples = 60) {
  const valueOf = botValue(kind);
  const nowValue = best(availableScores(scores, dice, mode), valueOf).value;
  let bestMask = 31; let bestScore = nowValue; // 31 = hold everything = stop
  for (let mask = 0; mask < 31; mask++) {
    let total = 0;
    for (let k = 0; k < samples; k++) {
      const next = dice.map((d, i) => ((mask >> i) & 1 ? d : {
        value: 1 + Math.floor(rng() * 6),
        color: mode === 'rainbow' ? COLORS[Math.floor(rng() * 3)] : null,
      }));
      total += best(availableScores(scores, next, mode), valueOf).value;
    }
    const avg = total / samples;
    if (avg > bestScore + 0.5) { bestScore = avg; bestMask = mask; }
  }
  if (kind === 'sloth' && rng() < 0.3) return null; // dozes off and scores early
  if (bestMask === 31) return null;
  return dice.map((_, i) => !!((bestMask >> i) & 1));
}
