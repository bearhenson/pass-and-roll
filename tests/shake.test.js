import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ShakeDetector, RollHold, SHAKE_FORCE } from '../src/ui/shake.js';

test('off never starts a shake', () => {
  const s = new ShakeDetector('off');
  for (let t = 0; t < 1000; t += 20) assert.equal(s.feed(50, t), null);
});

test('one bump does not roll; two strong jolts close together start shaking', () => {
  const s = new ShakeDetector('hard');
  assert.equal(s.feed(30, 0), null);
  assert.equal(s.feed(30, 800), null, 'too far apart');
  assert.equal(s.feed(30, 1000), 'start');
  assert.equal(s.active, true);
});

test('light reacts to a gentler shake than hard', () => {
  const gentle = (SHAKE_FORCE.light + SHAKE_FORCE.hard) / 2;
  const light = new ShakeDetector('light'); const hard = new ShakeDetector('hard');
  light.feed(gentle, 0); hard.feed(gentle, 0);
  assert.equal(light.feed(gentle, 100), 'start');
  assert.equal(hard.feed(gentle, 100), null);
});

test('the cup rattles while you keep shaking and pours soon after you stop', () => {
  const s = new ShakeDetector('light');
  s.feed(20, 0); s.feed(20, 50);
  let rattles = 0;
  for (let t = 100; t <= 1500; t += 20) {
    if (s.feed(18, t) === 'rattle') rattles++;
    assert.equal(s.tick(t), false, `still shaking at ${t}`);
  }
  assert.ok(rattles >= 15, `rattles: ${rattles}`);
  assert.equal(s.tick(1700), false, 'a short pause is not stopping');
  assert.equal(s.tick(1900), true, 'pours after you stop');
  assert.equal(s.tick(1950), false, 'only once');
});

test('a shake rattles for at least half a second, and has no time limit', () => {
  const s = new ShakeDetector('light');
  s.feed(20, 0); s.feed(20, 10);
  assert.equal(s.tick(400), false);
  assert.equal(s.tick(600), true);
  const long = new ShakeDetector('light');
  long.feed(20, 0); long.feed(20, 10);
  for (let t = 20; t <= 60000; t += 20) { long.feed(20, t); assert.equal(long.tick(t), false, `still shaking at ${t}`); }
  assert.equal(long.tick(60400), true, 'pours once you stop');
});

test('after a roll it waits a moment before another shake can start', () => {
  const s = new ShakeDetector('light');
  s.feed(20, 0); s.feed(20, 10); s.tick(1000);
  assert.equal(s.feed(20, 1100), null); assert.equal(s.feed(20, 1150), null);
  assert.equal(s.feed(20, 2300), null); assert.equal(s.feed(20, 2350), 'start');
});

test('a harder shake throws harder', () => {
  const soft = new ShakeDetector('light'); soft.feed(14, 0); soft.feed(14, 10);
  const big = new ShakeDetector('light'); big.feed(40, 0); big.feed(40, 10);
  assert.ok(big.power() > soft.power());
  assert.ok(soft.power() >= 0.85 && big.power() <= 1.45);
});

test('a quick tap on Roll is not a hold', () => {
  const h = new RollHold();
  h.press(0);
  assert.equal(h.tick(100), false);
  h.release();
  assert.equal(h.tick(400), false);
  assert.equal(h.shaking(400), false);
});

test('holding Roll shakes until you let go, however long that is', () => {
  const h = new RollHold();
  h.press(1000);
  assert.equal(h.tick(1240), true);
  assert.equal(h.tick(1280), false, 'starts only once');
  for (let t = 1300; t <= 61000; t += 500) assert.equal(h.shaking(t), true, `still shaking at ${t}`);
  h.release();
  assert.equal(h.shaking(61001), false, 'pours when you let go');
});

test('a short hold still gets a proper shake', () => {
  const h = new RollHold();
  h.press(0); h.tick(240); h.release();
  assert.equal(h.shaking(900), true);
  assert.equal(h.shaking(1600), false);
});
