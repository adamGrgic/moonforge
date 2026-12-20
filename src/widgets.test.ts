import { test } from 'node:test';
import assert from 'node:assert/strict';
import { info } from './info.ts';
import { withWidgets } from './widgets.ts';

test('the kit’s Window menu is Widgets, with every widget in it, and the app’s own menus are as they were', () => {
  // As the kit does it: a copy of each of the app's, then its own after them.
  const menus = withWidgets([{ name: 'View', items: ['a'] }], info.panels).map((one) => ({ ...one, items: [...one.items] }));
  menus.push({ name: 'Window', items: ['panel.lesson'] }, { name: 'Help', items: ['b'] });
  assert.deepEqual(menus.map((one) => one.name), ['View', 'Widgets', 'Help']);
  assert.deepEqual([...menus].map((one) => one.items.length), [1, info.panels.length + 2, 1]);
});
