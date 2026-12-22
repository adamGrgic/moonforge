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

test('what was kept under the id it had before, the layout among it, is kept under moonforge again, once and by a rename', () => {
  const held = new Map([['pluto.code.loop', 'li t0, 7'], ['pluto.p.tried.tree', '[]'], ['moonglass.template.pluto.layout', '{"a":1}'], ['moonglass.look', 'dark']]);
  assert.equal(carry(storage(held), 'moonforge'), 3);
  assert.deepEqual([...held.entries()].sort(), [['moonforge.code.loop', 'li t0, 7'], ['moonforge.p.tried.tree', '[]'], ['moonglass.look', 'dark'], ['moonglass.template.moonforge.layout', '{"a":1}']]);
  assert.equal(carry(storage(held), 'moonforge'), 0, 'started again, there is nothing left to carry');
});

test('what was kept under moonforge and never moved is left as it is, and so is the old one beside it', () => {
  const held = new Map([['pluto.sky', 'dusk'], ['moonforge.sky', 'dawn'], ['moonforge.code.loop', 'li t0, 1']]);
  assert.equal(carry(storage(held), 'moonforge'), 0);
  assert.equal(held.get('moonforge.sky'), 'dawn');
  assert.equal(held.get('pluto.sky'), 'dusk');
  assert.equal(held.get('moonforge.code.loop'), 'li t0, 1');
});

test('only the names of the id it had before are renamed', () => {
  assert.equal(renamed('pluto.open', 'moonforge'), 'moonforge.open');
  assert.equal(renamed('plutonium.open', 'moonforge'), null);
  assert.equal(renamed('moonglass.template.other.layout', 'moonforge'), null);
  assert.equal(renamed('moonforge.open', 'moonforge'), null);
});
