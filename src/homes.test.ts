import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Dock, DockNode } from '../../moonglass/src/core/dock.ts';
import { close, groupOf, open, views } from '../../moonglass/src/core/dock.ts';
import { homed } from './homes.ts';
import { classic, info, places } from './info.ts';
import { pageDock } from './page.ts';

const begins = (): Dock => classic();
const homeOf = (id: string) => info.panels.find((one) => one.id === id)!.home!;
/** A layout as it is seen: which way each part is cut and what is in it, without the names of the cuts. */
const seen = (node: DockNode): unknown => (node.kind === 'group' ? [...node.tabs].sort() : { [node.dir]: [seen(node.first), seen(node.second)], sizing: node.sizing });
const reopened = (now: Dock, id: string) => open(homed(now, id, homeOf(id), places()), id, homeOf(id));
const all = info.panels.map((one) => one.id);

const first = views(begins().root);
const rest = all.filter((id) => !first.includes(id));

test('every panel has a place, its home', () => {
  assert.deepEqual(views(places().root).sort(), [...all].sort());
  for (const id of all) assert.equal(groupOf(places().root, id)!.id, homeOf(id));
});

test('the panels closed to begin with open in their places, in any order, and closed again leave the layout as it was', () => {
  for (const order of [rest, [...rest].reverse()]) {
    let now = begins();
    for (const id of order) now = reopened(now, id);
    assert.deepEqual(seen(now.root), seen(places().root), order.join());
    for (const id of order) now = close(now, id);
    assert.deepEqual(seen(now.root), seen(begins().root));
  }
});

for (const id of first) test(`${id}, closed and opened again, stands where it stood`, () => {
  const back = reopened(close(begins(), id), id);
  assert.deepEqual(seen(back.root), seen(begins().root));
  assert.equal(groupOf(back.root, id)!.active, id);
});

test('all closed but the code, and all opened again in any order, is the layout it began with', () => {
  const others = first.filter((id) => id !== 'assembly');
  const orders = [others, [...others].reverse(), [...others].sort()];
  for (const order of orders) {
    let now = begins();
    for (const id of others) now = close(now, id);
    assert.deepEqual(views(now.root), ['assembly']);
    for (const id of order) now = reopened(now, id);
    assert.deepEqual(seen(now.root), seen(begins().root), order.join());
  }
});

test('every panel closed, one opened again is seen', () => {
  let now = begins();
  for (const id of all) now = close(now, id);
  for (const id of all) assert.ok(views(reopened(now, id).root).includes(id));
});

test('a fresh start opens the lesson as one page: the tree, the notebook and the column beside it', () => {
  assert.deepEqual(views(info.dock(info.defaults).root), views(pageDock().root));
  assert.deepEqual(views(pageDock().root), ['notebook']);
});

test('the panels as they were open what the first lesson needs, its lesson, its code and its registers, and no shader and no picture', async () => {
  assert.deepEqual([...first].sort(), ['assembly', 'lesson', 'projects', 'registers']);
  // What it opens on: Assembly's first lesson, a part with nothing in it that draws.
  const { Places, treeIn } = await import('./places.ts');
  const held = new Map<string, string>();
  const kept = { read: (key: string) => held.get(key) ?? null, write: (key: string, value: string) => void held.set(key, value), lasting: true };
  const places = new Places(kept);
  assert.deepEqual([places.project.name, places.part.name], ['Assembly', '1 · Add up with a loop']);
  // Its first program, and the one of its second step.
  assert.deepEqual(treeIn(kept, places.part).all.map((one) => one.kind).sort(), ['assembly', 'assembly', 'conversation', 'lesson']);
});
