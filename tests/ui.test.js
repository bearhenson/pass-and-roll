import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as engine from '../src/engine/game.js';
import * as scoring from '../src/engine/scoring.js';
import * as records from '../src/engine/records.js';
import * as cupstore from '../src/ui/cupstore.js';
import * as shake from '../src/ui/shake.js';

// Run the actual UI handlers with drawing disabled; saves and game rules remain real.
function loadUI() {
  const original = engine.rollDice(engine.createGame(), () => 0.5);
  const storage = new Map([['passandroll.game.v2', JSON.stringify({ game: original, seats: [{ emoji: '🦊' }] })]]);
  const elements = new Map([['app', {}], ['layer', {}]]);
  const context = vm.createContext({
    ...engine, ...scoring, ...records, ...cupstore, ...shake, performance, CupEditor: class { reset() {} },
    localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: (k) => storage.delete(k) },
    document: {
      getElementById: (id) => elements.get(id), querySelector: () => null,
      createElement: () => ({ setAttribute() {} }),
      body: { prepend: (el) => elements.set(el.id, el) },
      documentElement: { classList: { toggle() {}, contains: () => false } },
      addEventListener() {},
    },
    window: { addEventListener() {} }, navigator: {},
    setMuted() {}, playTap() {}, setTimeout, audioContext() {},
  });
  const source = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8')
    .replace(/^import .*;$/gm, '').replace(/\nrender\(\);\n/, '\n');
  vm.runInContext(source + `
    render = () => {};
    globalThis.uiTest = { actions, save, startShake, finishShake, changeCup, cupOf, setTable: (t) => { table = t; }, state: () => ({ game, ui }),
      overlay: (value) => { ui.overlay = value; }, select: (value) => { ui.pending = value; } };
  `, context);
  return { context, storage, elements, ...context.uiTest };
}

test('setup preserves the saved game until replacement is explicitly confirmed', () => {
  const h = loadUI();
  const before = h.storage.get('passandroll.game.v2');
  h.actions.newsetup();
  assert.equal(h.storage.get('passandroll.game.v2'), before);
  h.actions.start();
  assert.equal(h.state().ui.overlay, 'replace');
  assert.equal(h.storage.get('passandroll.game.v2'), before);
  h.actions.resume();
  assert.equal(h.state().game.rollsLeft, 2);
  assert.equal(h.state().ui.screen, 'game');
  h.actions.newsetup();
  h.actions.start();
  h.actions.replace();
  assert.equal(h.state().game.rollsLeft, 3);
  assert.notEqual(h.storage.get('passandroll.game.v2'), before);
});

test('paused overlays block holding, selecting and confirming scores', () => {
  const h = loadUI();
  const before = h.storage.get('passandroll.game.v2');
  h.select('chance');
  h.overlay('menu');
  h.actions.hold(0);
  h.actions.tile({ dataset: { cat: 'ones' } });
  h.actions.confirm();
  assert.equal(h.storage.get('passandroll.game.v2'), before);
  assert.equal(h.state().ui.pending, 'chance');
  assert.equal(h.state().game.dice[0].held, false);
});

test('holding Roll takes one roll, however long the cup shakes', async () => {
  const h = loadUI();
  const calls = [];
  h.setTable({ setCupReady() {}, beginShake: () => { calls.push('shake'); }, endShake: async () => { calls.push('pour'); } });
  h.actions.resume();
  h.overlay('menu');
  h.startShake('hold');
  assert.deepEqual(calls, [], 'not while the game is paused');
  h.overlay(null);
  h.startShake('hold');
  h.actions.roll();
  h.startShake('hold');
  assert.equal(h.state().game.rollsLeft, 1);
  assert.equal(h.state().ui.rolling, true);
  h.finishShake();
  await new Promise((r) => setTimeout(r));
  assert.deepEqual(calls, ['shake', 'pour']);
  assert.equal(h.state().ui.rolling, false);
});

test('a cup changed during a game is kept with that player', () => {
  const h = loadUI();
  assert.equal(h.cupOf(0).color, 'orange');
  h.actions.resume();
  assert.equal(h.changeCup(0, { color: 'blue', list: [] }), true);
  assert.equal(h.cupOf(0).color, 'blue');
  const id = JSON.parse(h.storage.get('passandroll.game.v2')).seats[0].cup;
  assert.equal(JSON.parse(h.storage.get('passandroll.cups.v1'))[id].color, 'blue');
  h.context.localStorage.setItem = () => { throw new Error('full'); };
  assert.equal(h.changeCup(0, { color: 'red', list: [] }), false);
  assert.equal(h.cupOf(0).color, 'blue', 'no room: the cup stays as it was');
});

test('unavailable saving and motion show useful recovery messages', () => {
  const h = loadUI();
  h.context.localStorage.setItem = () => { throw new Error('Storage unavailable'); };
  h.save('test', {});
  assert.match(h.elements.get('notice').textContent, /cannot be saved/);
  h.actions.shake({ dataset: { v: 'light' } });
  assert.match(h.elements.get('notice').textContent, /unavailable.*Tap Roll/);
});

test('audit fixtures cannot replace saves on the published game origin', () => {
  const html = readFileSync(new URL('../artifacts/design-audit-2026-12-22/fixtures.html', import.meta.url), 'utf8');
  const source = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1].replace(/^import .*;$/gm, '');
  for (const origin of ['https://bearhenson.github.io', 'http://127.0.0.1:8013']) {
    const button = { dataset: { mode: 'classic' } };
    const storage = new Map([['passandroll.game.v2', 'existing game']]);
    const context = vm.createContext({
      ...engine, ...scoring, document: { querySelectorAll: () => [button] },
      location: { origin }, alert() {},
      localStorage: { setItem: (k, v) => storage.set(k, v), removeItem: (k) => storage.delete(k) },
    });
    vm.runInContext(source, context);
    button.onclick();
    if (origin === 'https://bearhenson.github.io') assert.equal(storage.get('passandroll.game.v2'), 'existing game');
    else assert.equal(JSON.parse(storage.get('passandroll.game.v2')).game.round, 13);
  }
});
