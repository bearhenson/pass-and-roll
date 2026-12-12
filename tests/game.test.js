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

test('duplicate mode: every player gets the same dice', () => {
  let g = createGame({ playerNames: ['A', 'B'], duplicate: true, rng: () => 0.42 });
  assert.equal(g.duplicate, true);
  // A rolls three times, holding die 0 after the first roll.
  g = rollDice(g);
  const a1 = g.dice.map((d) => d.value);
  g = toggleHold(g, 0);
  g = rollDice(g);
  const a2 = g.dice.map((d) => d.value);
  g = scoreCategory(g, 'chance');
  // B rolls without holding: first roll matches A's first roll exactly.
  g = rollDice(g);
  assert.deepEqual(g.dice.map((d) => d.value), a1);
  // Second roll: the dice B rerolls match what A got on those same dice.
  g = rollDice(g);
  assert.deepEqual(g.dice.slice(1).map((d) => d.value), a2.slice(1));
});

test('duplicate mode: rolls differ from round to round', () => {
  let g = createGame({ playerNames: ['A'], duplicate: true, rng: () => 0.42 });
  const seen = new Set();
  for (let r = 0; r < 6; r++) {
    g = rollDice(g);
    seen.add(g.dice.map((d) => d.value).join(''));
    g = scoreCategory(g, Object.keys(options(g))[0]);
  }
  assert.ok(seen.size >= 5);
});

test('duplicate rainbow: colors match too', () => {
  let g = createGame({ mode: 'rainbow', playerNames: ['A', 'B'], duplicate: true, rng: () => 0.7 });
  g = rollDice(g);
  const a = g.dice.map((d) => d.value + d.color);
  g = scoreCategory(g, 'chance');
  g = rollDice(g);
  assert.deepEqual(g.dice.map((d) => d.value + d.color), a);
});
