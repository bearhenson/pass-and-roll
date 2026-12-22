import test from 'node:test';
import assert from 'node:assert/strict';
import { DiceTable } from '../src/ui/dice3d.js';

test('short landscape preserves die size and separates dice after rotation', () => {
  const previous = globalThis.getComputedStyle;
  globalThis.getComputedStyle = () => ({ getPropertyValue: () => '1' });
  try {
    const table = Object.assign(Object.create(DiceTable.prototype), {
      el: { clientWidth: 406, parentElement: { clientHeight: 178, classList: { contains: () => true } }, style: { setProperty() {} } },
      w: 573, trayH0: 250, count: 5, hasRail: true, compact: false, busy: false,
      dice: Array.from({ length: 5 }, () => ({ x: 80, y: 80, held: false, home: { x: 80, y: 80 } })),
      draw() {},
    });
    table.layout();
    assert.ok(table.size >= 40);
    for (const [i, die] of table.dice.entries()) {
      assert.ok(die.x > 0 && die.x < table.w && die.y > 0 && die.y < table.trayH);
      for (const other of table.dice.slice(i + 1)) assert.ok(Math.hypot(die.x - other.x, die.y - other.y) >= table.size * 1.32 - 0.01);
    }
  } finally {
    if (previous) globalThis.getComputedStyle = previous;
    else delete globalThis.getComputedStyle;
  }
});
