import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine/game.js';
import { categoriesFor } from '../src/engine/scoring.js';
import { recordGame, badgesFor } from '../src/engine/records.js';
import { suggest } from '../src/engine/coach.js';

// A finished game with the given scorecards.
function finished(mode, cards) {
  const g = createGame({ mode, playerNames: cards.map((c) => c.name) });
  const { all } = categoriesFor(mode);
  g.players = cards.map((c) => ({ name: c.name, scores: Object.fromEntries(all.map((k) => [k, c.scores[k] ?? 0])), fiveKindBonus: c.bonus ?? 0 }));
  g.over = true;
  return g;
}

const strong = { ones: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18, threeKind: 25, fourKind: 20, fullHouse: 25, smallStraight: 30, largeStraight: 40, fiveKind: 50, chance: 23 };

test('badges: bonus, 5 of a kind, straight, no zeros, 200+, champion', () => {
  const g = finished('classic', [{ name: 'Mom', scores: strong, bonus: 100 }, { name: 'Scott', scores: { chance: 20 } }]);
  const b = badgesFor(g, 0);
  for (const id of ['fiveKind', 'lucky', 'topShelf', 'longRoad', 'noZeros', 'twoHundred', 'threeHundred', 'champion']) assert.ok(b.includes(id), id);
  assert.deepEqual(badgesFor(g, 1), []);
});

test('records: family best, personal best and new badges only once', () => {
  const g1 = finished('classic', [{ name: 'Mom', scores: { chance: 20 } }, { name: 'Scott', scores: { chance: 25 } }]);
  let { records, news } = recordGame(null, g1, '2026-12-12');
  assert.equal(records.best.classic.name, 'Scott');
  assert.equal(records.players.scott.wins, 1);
  assert.equal(news[1].familyBest, false, 'the very first game is not a "new record"');

  const g2 = finished('classic', [{ name: 'mom', scores: strong }, { name: 'Scott', scores: { chance: 10 } }]);
  ({ records, news } = recordGame(records, g2));
  assert.equal(news[0].familyBest, true);
  assert.equal(news[0].personalBest, true);
  assert.ok(news[0].newBadges.includes('topShelf'));
  assert.equal(records.players.mom.games, 2);

  ({ records, news } = recordGame(records, g2));
  assert.deepEqual(news[0].newBadges, []);
  assert.equal(news[0].familyBest, false);
});

test('coach: takes a big score and protects the bonus', () => {
  assert.equal(suggest({ fullHouse: 25, threes: 9, chance: 17, threeKind: 17 }), 'fullHouse');
  assert.equal(suggest({ fiveKind: 50, sixes: 30, chance: 30 }), 'fiveKind');
  assert.equal(suggest({ sixes: 18, chance: 22, threeKind: 22 }), 'sixes');
  assert.equal(suggest({}), null);
});
