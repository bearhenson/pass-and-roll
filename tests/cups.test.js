import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { cleanSticker, cleanStickers, placeSticker, stickerAt, stickerRing, firstEmoji, MAX_STICKERS, SIZE } from '../src/ui/stickers.js';
import { CUPS, SEAT_CUPS, cupHTML } from '../src/ui/cups.js';
import { toDrawing, toCup } from '../src/ui/cupshape.js';
import { cleanCups, settleCups, nameCups, trimCups, cupsFor } from '../src/ui/cupstore.js';

const src = 'data:image/png;base64,iVBORw0KGgo=';
const sticker = (more) => cleanSticker({ src, x: 0.4, y: 0.4, size: 60, turn: 15, ...more });
const cup = (color, name = null, used = 0) => ({ color, list: [], name, used });

// ---------- stickers ----------
test('a spot on the cup to the drawing and back', () => {
  for (const [d, a] of [[0.1, 0], [0.5, -1.2], [0.9, 0.8]]) {
    const p = toDrawing(d, a); const back = toCup(p.x, p.y);
    assert.ok(Math.abs(back.d - d) < 1e-6 && Math.abs(back.a - a) < 1e-6, `${d} ${a}`);
  }
});

test('dragging: a sticker lands where it was dropped and never leaves the cup', () => {
  const s = sticker(); const on = placeSticker(s);
  const p = toDrawing(on.d, on.a); const back = stickerAt(p.x, p.y);
  assert.ok(Math.abs(back.x - s.x) < 1e-6 && Math.abs(back.y - s.y) < 1e-6);
  const off = stickerAt(-500, 900);
  assert.deepEqual(cleanSticker({ ...s, ...off }), { ...s, ...off });
});

test('stickers bend around the cup: narrower near the edge, and curved like its bands', () => {
  const wide = (x) => { const xs = stickerRing(sticker({ x }), 25).map((p) => p.x); return Math.max(...xs) - Math.min(...xs); };
  assert.ok(wide(0.85) < wide(0) * 0.75);
  assert.ok(toDrawing(0.5, 0).y > toDrawing(0.5, 0.8).y, 'the front hangs lower than the sides');
});

test('a damaged save loses only the bad stickers', () => {
  assert.deepEqual(cleanStickers(null), []);
  const list = cleanStickers([{ src: 'https://example.com/a.png' }, { src: 'data:image/png;base64,"><script>' }, null, { src, x: 'no', size: 9999, turn: -90 }]);
  assert.equal(list.length, 1);
  assert.deepEqual([list[0].x, list[0].size, list[0].turn], [0, SIZE.max, 270]);
  assert.equal(cleanStickers(Array(20).fill(sticker())).length, MAX_STICKERS);
});

test('finds a whole emoji, and nothing in plain words', () => {
  assert.equal(firstEmoji('hi 👨‍👩‍👧 there 🎲'), '👨‍👩‍👧');
  assert.equal(firstEmoji('🇺🇸'), '🇺🇸');
  assert.equal(firstEmoji('❤️'), '❤️');
  assert.equal(firstEmoji('Room 101!'), null);
});

test('the cup only gets a sticker layer when it has stickers', () => {
  assert.ok(!cupHTML({ color: 'red', list: [] }).includes('canvas'));
  assert.ok(cupHTML({ color: 'red', list: [sticker()] }).includes('canvas'));
});

// ---------- whose cup is whose ----------
test('everyone starts with a different cup, even beside a decorated one', () => {
  const plain = cupsFor({}, [{}, {}, {}, {}]).map((c) => c.color);
  assert.deepEqual(plain, SEAT_CUPS);
  const mixed = cupsFor({ a: cup('teal') }, [{ cup: 'a' }, {}, {}, {}]).map((c) => c.color);
  assert.equal(new Set(mixed).size, 4);
  assert.ok(mixed.every((c) => CUPS[c]));
});

test('a player who has played before gets their own cup back in any seat', () => {
  const cups = { a: cup('blue', 'mom'), b: cup('red', 'scott') };
  const [x, y] = settleCups(cups, [{ name: 'Scott ' }, { name: 'MOM' }]);
  assert.deepEqual([x.cup, y.cup], ['b', 'a']);
});

test('renaming a row: a new cup follows it, somebody else\'s cup does not', () => {
  assert.equal(settleCups({ a: cup('blue') }, [{ name: 'Scott', cup: 'a' }])[0].cup, 'a');
  assert.equal(settleCups({ a: cup('blue', 'mom') }, [{ name: 'Dad', cup: 'a' }])[0].cup, null);
});

test('two players with one name never share a cup', () => {
  const [x, y] = settleCups({ a: cup('blue', 'sam') }, [{ name: 'Sam' }, { name: 'Sam' }]);
  assert.deepEqual([x.cup, y.cup], ['a', null]);
});

test('starting a game puts names on cups, but not "Player 1"', () => {
  const cups = nameCups({ a: cup('blue'), b: cup('red'), old: cup('pink', 'mom') }, [{ name: 'Mom', cup: 'a' }, { name: 'Player 2', cup: 'b' }], 5);
  assert.equal(cups.a.name, 'mom');
  assert.equal(cups.b.name, null);
  assert.equal(cups.old, undefined, 'one cup per name');
});

test('when cups run out of room, the ones unused longest go first and never one in use', () => {
  const big = (name, used) => ({ ...cup('red', name, used), list: ['x'.repeat(100)] });
  const cups = { a: big('a', 1), b: big('b', 3), c: big('c', 2), junk: big(null, 9) };
  assert.deepEqual(Object.keys(trimCups(cups, ['a'], 1e6)), ['a', 'b', 'c']);
  assert.deepEqual(Object.keys(trimCups(cups, ['a'], 400)), ['a', 'b']);
  assert.equal(trimCups(cups, ['a', 'b', 'c'], 400), null);
});

test('a damaged save loses only the bad cups', () => {
  assert.deepEqual(cleanCups('nope'), {});
  assert.deepEqual(Object.keys(cleanCups({ a: cup('blue'), b: { color: 'constructor' }, c: null })), ['a']);
});

test('every script the game loads is saved for offline play', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const dir of ['ui', 'engine']) {
    for (const f of readdirSync(new URL(`../src/${dir}/`, import.meta.url))) assert.ok(sw.includes(`'src/${dir}/${f}'`), `${f} is missing from sw.js`);
  }
});
