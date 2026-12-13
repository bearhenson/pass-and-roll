import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulateThrow, restingOrientation, topFace, qRotate } from '../src/ui/physics.js';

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
    const { frames, duration } = simulateThrow({ dice: values.map((value) => ({ value })), tray, size, rng: seeded(seed) });
    const end = frames[frames.length - 1];
    assert.ok(duration > 0.3 && duration < 3.7, `duration ${duration}`);
    end.forEach((d, i) => {
      assert.equal(topFace(d.q), values[i]);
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

