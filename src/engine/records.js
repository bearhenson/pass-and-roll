// Family records and badges. Pure functions: the UI saves the result on the device.

import { totals, categoriesFor } from './scoring.js';
import { standings } from './game.js';

export const BADGES = {
  fiveKind: { icon: '🎲', name: 'Five Alive', how: 'Score a 5 of a Kind' },
  lucky: { icon: '🍀', name: 'Lucky Again', how: 'Earn a 5-of-a-kind bonus' },
  topShelf: { icon: '⬆️', name: 'Top Shelf', how: 'Earn the upper bonus' },
  longRoad: { icon: '🛣️', name: 'Long Road', how: 'Score a Large Straight' },
  flush: { icon: '🌈', name: 'Flush Rush', how: 'Score a Flush in Rainbow' },
  noZeros: { icon: '✨', name: 'Clean Sheet', how: 'Finish a game with no zeros' },
  twoHundred: { icon: '💯', name: 'Double Century', how: 'Finish with 200 or more' },
  threeHundred: { icon: '🚀', name: 'Triple Threat', how: 'Finish with 300 or more' },
  champion: { icon: '🏆', name: 'Champion', how: 'Win a game against family' },
};

const key = (name) => String(name).trim().toLowerCase();
export const modeKey = (game) => `${game.mode}${game.duplicate ? '-duplicate' : ''}`;

// Badges a player earned in a finished game.
export function badgesFor(game, index) {
  const p = game.players[index];
  const s = p.scores;
  const t = totals(p, game.mode);
  const { all } = categoriesFor(game.mode);
  const st = standings(game);
  const out = [];
  if (s.fiveKind === 50) out.push('fiveKind');
  if (p.fiveKindBonus > 0) out.push('lucky');
  if (t.upperBonus > 0) out.push('topShelf');
  if (s.largeStraight > 0) out.push('longRoad');
  if (['redFlush', 'greenFlush', 'blueFlush'].some((c) => s[c] > 0)) out.push('flush');
  if (all.every((c) => s[c] > 0)) out.push('noZeros');
  if (t.grandTotal >= 200) out.push('twoHundred');
  if (t.grandTotal >= 300) out.push('threeHundred');
  if (game.players.length > 1 && st[0].index === index && st[1].total < st[0].total) out.push('champion');
  return out;
}

export const emptyRecords = () => ({ best: {}, players: {} });

/**
 * Add a finished game to the records. Returns { records, news }: the updated records
 * (a new object) and, per player index, { personalBest, familyBest, newBadges }.
 */
export function recordGame(records, game, date = '') {
  const r = structuredClone(records ?? emptyRecords());
  const mk = modeKey(game);
  const st = standings(game);
  const news = [];
  const familyBefore = r.best[mk]?.score ?? -1;
  game.players.forEach((p, i) => {
    const total = totals(p, game.mode).grandTotal;
    const rec = (r.players[key(p.name)] ??= { name: p.name, games: 0, wins: 0, best: {}, badges: [] });
    rec.name = p.name;
    rec.games += 1;
    if (game.players.length > 1 && st[0].index === i && st[1].total < total) rec.wins += 1;
    const personalBest = total > (rec.best[mk] ?? -1) && rec.games > 1;
    rec.best[mk] = Math.max(rec.best[mk] ?? 0, total);
    const earned = badgesFor(game, i);
    const newBadges = earned.filter((b) => !rec.badges.includes(b));
    rec.badges.push(...newBadges);
    news[i] = { personalBest, familyBest: false, newBadges, total };
  });
  const top = st[0];
  if (top.total > familyBefore) {
    r.best[mk] = { score: top.total, name: top.name, date };
    if (familyBefore >= 0) news[top.index].familyBest = true;
  }
  return { records: r, news };
}

