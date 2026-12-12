import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, rollDice, toggleHold, options, scoreCategory, standings } from '../src/engine/game.js';

// Deterministic "random" numbers: cycles through the given list.
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };
// rng value that produces face n (1-6): (n - 1) / 6 + a little
const face = (n) => (n - 1) / 6 + 0.01;

test('creates 1 to 4 players, rejects 0 or 5', () => {
  assert.equal(createGame({ playerNames: ['A'] }).players.length, 1);
  assert.equal(createGame({ playerNames: ['A', 'B', 'C', 'D'] }).players.length, 4);
  assert.throws(() => createGame({ playerNames: [] }));
  assert.throws(() => createGame({ playerNames: ['A', 'B', 'C', 'D', 'E'] }));
});

test('classic has 13 rounds, rainbow has 17', () => {
  assert.equal(createGame({ mode: 'classic' }).rounds, 13);
  assert.equal(createGame({ mode: 'rainbow' }).rounds, 17);
});

test('three rolls per turn, held dice keep their value and color', () => {
  let g = createGame({ mode: 'rainbow' });
  g = rollDice(g, seq(face(6), 0.1));
  const first = g.dice[0];
  g = toggleHold(g, 0);
  g = rollDice(g, seq(face(1), 0.9));
  assert.equal(g.dice[0].value, first.value);
  assert.equal(g.dice[0].color, first.color);
  assert.equal(g.dice[1].value, 1);
  g = rollDice(g);
  assert.equal(g.rollsLeft, 0);
  assert.equal(rollDice(g), g, 'no fourth roll');
});

test('cannot hold before rolling or score before rolling', () => {
  const g = createGame();
  assert.equal(toggleHold(g, 0), g);
  assert.deepEqual(options(g), {});
});

test('turns pass between players and the game ends after the last round', () => {
  let g = createGame({ playerNames: ['A', 'B'] });
  for (let turn = 0; turn < 26; turn++) {
    g = rollDice(g, seq(face(2)));
    const open = Object.keys(options(g));
    assert.ok(open.length > 0);
    assert.equal(g.current, turn % 2);
    g = scoreCategory(g, open[0]);
  }
  assert.equal(g.over, true);
  assert.equal(standings(g).length, 2);
});

test('second 5-of-a-kind earns a 100-point bonus', () => {
  let g = createGame();
  g = rollDice(g, seq(face(3)));
  g = scoreCategory(g, 'fiveKind');
  g = rollDice(g, seq(face(3)));
  assert.deepEqual(options(g), { threes: 15 }); // forced Joker
  g = scoreCategory(g, 'threes');
  assert.equal(g.players[0].fiveKindBonus, 100);
});

test('no bonus if the 5-of-a-kind box holds a zero', () => {
  let g = createGame();
  g = rollDice(g, seq(face(1), face(2), face(3), face(5), face(5)));
  g = scoreCategory(g, 'fiveKind'); // scratch it for 0
  g = rollDice(g, seq(face(3)));
  g = scoreCategory(g, 'threes');
  assert.equal(g.players[0].fiveKindBonus, 0);
});
