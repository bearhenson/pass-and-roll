import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseHolds, chooseBox } from '../src/engine/bot.js';
import { createGame, rollDice, toggleHold, scoreCategory, options, standings } from '../src/engine/game.js';
import { categoriesFor } from '../src/engine/scoring.js';

const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const d = (v) => [...v].map((x) => ({ value: Number(x), color: null, held: false }));
const empty = () => Object.fromEntries(categoriesFor('classic').all.map((c) => [c, null]));

test('bot keeps a 5 of a kind and scores it', () => {
  assert.equal(chooseHolds(empty(), d('44444'), 'classic', 'owl', seeded(1)), null);
  assert.equal(chooseBox(empty(), d('44444'), 'classic', 'owl'), 'fiveKind');
});

test('bot holds the four of a kind and rerolls the odd die', () => {
  const holds = chooseHolds(empty(), d('66626'), 'classic', 'owl', seeded(2));
  assert.deepEqual(holds, [true, true, true, false, true]);
});

test('every personality plays a whole legal game', () => {
  for (const kind of ['owl', 'dino', 'goat', 'sloth']) {
    const rng = seeded(kind.length * 7);
    let g = createGame({ playerNames: ['Bot'] });
    while (!g.over) {
      g = rollDice(g, rng);
      while (g.rollsLeft > 0) {
        const p = g.players[g.current];
        const holds = chooseHolds(p.scores, g.dice, g.mode, kind, rng, 20);
        if (!holds) break;
        holds.forEach((h, i) => { if (h !== g.dice[i].held) g = toggleHold(g, i); });
        g = rollDice(g, rng);
      }
      const cat = chooseBox(g.players[g.current].scores, g.dice, g.mode, kind, rng);
      assert.ok(cat in options(g), `${kind} picked a legal box`);
      g = scoreCategory(g, cat);
    }
    assert.ok(standings(g)[0].total > 80, `${kind} scored ${standings(g)[0].total}`);
  }
});
