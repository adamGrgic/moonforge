import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carry, renamed, type Named } from './renamed.ts';

const storage = (held: Map<string, string>): Named => ({
  get length() {
    return held.size;
  },
  key: (at) => [...held.keys()][at] ?? null,
  getItem: (key) => held.get(key) ?? null,
  setItem: (key, value) => void held.set(key, value),
  removeItem: (key) => void held.delete(key),
});

test('what was kept under the old id, the layout among it, is kept under the new one, once and by a rename', () => {
  const held = new Map([['moonforge.code.loop', 'li t0, 7'], ['moonforge.p.tried.tree', '[]'], ['moonglass.template.moonforge.layout', '{"a":1}'], ['moonglass.look', 'dark']]);
  assert.equal(carry(storage(held), 'pluto'), 3);
  assert.deepEqual([...held.entries()].sort(), [['moonglass.look', 'dark'], ['moonglass.template.pluto.layout', '{"a":1}'], ['pluto.code.loop', 'li t0, 7'], ['pluto.p.tried.tree', '[]']]);
  assert.equal(carry(storage(held), 'pluto'), 0, 'started again, there is nothing left to carry');
});

test('what the new id kept already is left as it is, and so is the old one beside it', () => {
  const held = new Map([['moonforge.sky', 'dusk'], ['pluto.sky', 'dawn']]);
  assert.equal(carry(storage(held), 'pluto'), 0);
  assert.equal(held.get('pluto.sky'), 'dawn');
  assert.equal(held.get('moonforge.sky'), 'dusk');
});

test('only the names of the old id are renamed', () => {
  assert.equal(renamed('moonforge.open', 'pluto'), 'pluto.open');
  assert.equal(renamed('moonforgeish.open', 'pluto'), null);
  assert.equal(renamed('moonglass.template.other.layout', 'pluto'), null);
  assert.equal(renamed('pluto.open', 'pluto'), null);
});
