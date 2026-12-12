import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rawScore, availableScores, totals, categoriesFor, celebrations, cheersFor } from '../src/engine/scoring.js';

// d('34456') -> plain dice; d('34456', 'rrgbb') -> rainbow dice
const C = { r: 'red', g: 'green', b: 'blue' };
const d = (values, colors) =>
  [...values].map((v, i) => ({ value: Number(v), color: colors ? C[colors[i]] : null, held: false }));

const empty = (mode) => Object.fromEntries(categoriesFor(mode).all.map((c) => [c, null]));

test('upper section counts only matching faces', () => {
  assert.equal(rawScore('threes', d('33315')), 9);
  assert.equal(rawScore('sixes', d('12345')), 0);
});

test('3 and 4 of a kind score the sum of all dice', () => {
  assert.equal(rawScore('threeKind', d('44412')), 15);
  assert.equal(rawScore('threeKind', d('44123')), 0);
  assert.equal(rawScore('fourKind', d('55552')), 22);
  assert.equal(rawScore('fourKind', d('55522')), 0);
});

test('full house needs exactly 3 + 2', () => {
  assert.equal(rawScore('fullHouse', d('22333')), 25);
  assert.equal(rawScore('fullHouse', d('33333')), 0); // only via Joker rule
  assert.equal(rawScore('fullHouse', d('22334')), 0);
});

test('straights', () => {
  assert.equal(rawScore('smallStraight', d('12346')), 30);
  assert.equal(rawScore('smallStraight', d('34561')), 30);
  assert.equal(rawScore('smallStraight', d('12356')), 0);
  assert.equal(rawScore('largeStraight', d('23456')), 40);
  assert.equal(rawScore('largeStraight', d('12346')), 0);
});

test('5 of a kind and chance', () => {
  assert.equal(rawScore('fiveKind', d('66666')), 50);
  assert.equal(rawScore('fiveKind', d('66665')), 0);
  assert.equal(rawScore('chance', d('12345')), 15);
});

test('rainbow color flushes', () => {
  assert.equal(rawScore('redFlush', d('12345', 'rrrrr')), 35);
  assert.equal(rawScore('redFlush', d('12345', 'rrrrg')), 0);
  assert.equal(rawScore('blueFlush', d('66661', 'bbbbb')), 35);
});

test('rainbow color full house needs exactly 3 of one color + 2 of another', () => {
  assert.equal(rawScore('colorFullHouse', d('12345', 'rrrbb')), 15);
  assert.equal(rawScore('colorFullHouse', d('12345', 'rrrrb')), 0);
  assert.equal(rawScore('colorFullHouse', d('12345', 'rrgbb')), 0);
});

test('upper bonus at 63', () => {
  const scores = { ...empty('classic'), ones: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 };
  assert.deepEqual(
    { s: totals({ scores }, 'classic').upperSum, b: totals({ scores }, 'classic').upperBonus },
    { s: 63, b: 35 },
  );
  scores.sixes = 12;
  assert.equal(totals({ scores }, 'classic').upperBonus, 0);
});

test('Joker: matching upper box must be used first', () => {
  const scores = { ...empty('classic'), fiveKind: 50 };
  assert.deepEqual(availableScores(scores, d('44444'), 'classic'), { fours: 20 });
});

test('Joker: if upper box is filled, any open lower box scores full value', () => {
  const scores = { ...empty('classic'), fiveKind: 50, fours: 12 };
  const opts = availableScores(scores, d('44444'), 'classic');
  assert.equal(opts.fullHouse, 25);
  assert.equal(opts.smallStraight, 30);
  assert.equal(opts.largeStraight, 40);
  assert.equal(opts.threeKind, 20);
  assert.equal(opts.ones, undefined);
});

test('Joker: if all lower boxes are filled, take a zero in an upper box', () => {
  const lowerFilled = Object.fromEntries(categoriesFor('classic').lower.map((c) => [c, 0]));
  const scores = { ...empty('classic'), ...lowerFilled, fours: 12 };
  const opts = availableScores(scores, d('44444'), 'classic');
  assert.ok(Object.values(opts).every((v) => v === 0));
  assert.ok('ones' in opts && !('fours' in opts));
});

test('celebrations: 5 of a kind, flush, both, or nothing', () => {
  assert.deepEqual(celebrations(d('44444')), ['fiveKind']);
  assert.deepEqual(celebrations(d('12345', 'ggggg')), ['flush']);
  assert.deepEqual(celebrations(d('66666', 'bbbbb')), ['fiveKind', 'flush']);
  assert.deepEqual(celebrations(d('12345', 'ggggr')), []);
  assert.deepEqual(celebrations([{ value: null, color: null }, ...d('4444')]), []);
});

test('cheers: only for open boxes, 5 of a Kind always', () => {
  assert.deepEqual(cheersFor(d('12345', 'bbbbb'), {}, 'rainbow'), ['blueFlush', 'largeStraight']);
  assert.deepEqual(cheersFor(d('12346', 'bbbbb'), { blueFlush: 15 }, 'rainbow'), ['smallStraight']);
  assert.deepEqual(cheersFor(d('12345', 'bbbbb'), { blueFlush: 15, largeStraight: 40 }, 'rainbow'), ['smallStraight']);
  assert.deepEqual(cheersFor(d('22333'), {}, 'classic'), ['fullHouse']);
  assert.deepEqual(cheersFor(d('22333'), { fullHouse: 25 }, 'classic'), []);
  assert.deepEqual(cheersFor(d('55555'), { fiveKind: 50 }, 'classic'), ['fiveKind']);
  assert.deepEqual(cheersFor(d('12345', 'bbbbb'), {}, 'classic'), ['largeStraight']);
});
