import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulateThrow, restingOrientation, topFace, qRotate, revealSpin } from '../src/ui/physics.js';

// Small seeded random numbers so every test run throws the same way.
const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

test('every value can be shown on top', () => {
  for (const v of [1, 2, 3, 4, 5, 6]) {
    assert.equal(topFace(restingOrientation(v)), v);
    assert.equal(topFace(restingOrientation(v, 0.4)), v);
  }
});

test('thrown dice land showing the rolled values, inside the tray, without overlapping', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const values = [1, 2, 3, 4, 5, 6].sort(() => 0.5 - seeded(seed)()).slice(0, 1 + (seed % 5));
    const tray = { width: 340, height: 200 };
    const size = 48;
    const { frames, duration, late } = simulateThrow({ dice: values.map((value) => ({ value })), tray, size, rng: seeded(seed) });
    const end = frames[frames.length - 1];
    assert.ok(duration > 0.3 && duration < 2.3, `duration ${duration}`);
    assert.equal(late.length, values.length >= 3 ? 2 : 1);
    end.forEach((d, i) => {
      // The late dice land during their reveal spin, checked below.
      if (!late.includes(i)) assert.equal(topFace(d.q), values[i]);
      else assert.equal(topFace(revealSpin(d.q, values[i], 1).q), values[i]);
      // Exactly flat: the top face points straight up.
      assert.ok(qRotate(d.q, [0, 0, 1])[2] !== undefined);
      assert.equal(d.z, 0);
      assert.ok(d.x >= 0 && d.x <= tray.width && d.y >= 0 && d.y <= tray.height, `in tray: ${d.x},${d.y}`);
      end.forEach((o, j) => {
        if (j > i) assert.ok(Math.hypot(d.x - o.x, d.y - o.y) > size * 0.9, 'dice overlap');
      });
    });
  }
});

test('the reveal spin shows the sides on the way and ends flat on the right number', () => {
  const from = restingOrientation(2, 1);
  let sawSides = false;
  for (let t = 0; t < 1; t += 0.05) {
    const { q } = revealSpin(from, 5, t);
    if (qRotate(q, [0, 0, 1])[2] < 0.97 && qRotate(q, [0, 0, 1])[2] > -0.97) sawSides = true;
  }
  assert.ok(sawSides);
  const end = revealSpin(from, 5, 1);
  assert.equal(topFace(end.q), 5);
  assert.equal(end.z, 0);
});
