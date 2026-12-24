import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { LABS } from './labs.ts';
import { Tree } from './tree.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
const names = (tree: Tree, from: string | null = null): unknown[] => tree.children(from).map((one) => (one.kind === 'folder' ? { [one.name]: names(tree, one.id) } : one.name));

test('a project begins with a folder for each lab, and its conversation', () =>
  assert.deepEqual(names(new Tree(store())), [{ '1 · Add up with a loop': ['Lesson', 'loop.s', 'countdown.s'] }, { '2 · A list in memory': ['Lesson', 'list.s', 'mend.s', 'largest.s'] }, { '3 · A picture from a few lines': ['Lesson', 'dots.glsl', 'two.glsl'] }, { '4 · The moon on the water': ['Lesson', 'moon.glsl', 'mirror.glsl'] }, 'Conversation']));

test('what was written before there was a tree is in the file of its lab', () => {
  const tree = new Tree(store(new Map([['moonforge.code.loop', 'li t0, 7']])));
  assert.equal(tree.words('loop'), 'li t0, 7');
  assert.equal(tree.words('list'), LABS[1]!.start);
  assert.equal(tree.came('loop'), LABS[0]!.start);
});

test('a file is added with its ending and a name of its own, and is there the next time', () => {
  const kept = store();
  const tree = new Tree(kept);
  const one = tree.add('assembly', 'program', null);
  const two = tree.add('assembly', 'program.s', null);
  assert.deepEqual([one.name, two.name], ['program.s', 'program 2.s']);
  tree.write(one.id, 'nop');
  const again = new Tree(kept);
  assert.equal(again.words(one.id), 'nop');
  assert.equal(again.words(two.id), '', 'it begins with nothing in it');
});

test('whatever stands in a lab’s folder has its lab, however deep, and what stands elsewhere has none', () => {
  const tree = new Tree(store());
  const deep = tree.add('folder', 'Tries', 'f-loop');
  assert.equal(tree.labOf(tree.add('assembly', 'a', deep.id))?.id, 'loop');
  assert.equal(tree.labOf(tree.add('assembly', 'a', null)), null);
  assert.equal(tree.beside(tree.get('loop')!, ['lesson'])?.id, 'l-loop');
});

test('things are moved between folders and among what is there, and never into themselves', () => {
  const tree = new Tree(store());
  assert.equal(tree.move('loop', 'f-list', 0), undefined);
  assert.deepEqual(names(tree, 'f-list'), ['loop.s', 'Lesson', 'list.s', 'mend.s', 'largest.s']);
  assert.equal(tree.move('talk', null, 0), undefined);
  assert.equal(tree.children(null)[0]!.id, 'talk');
  const inner = tree.add('folder', 'Inner', 'f-list');
  assert.match(String(tree.move('f-list', inner.id, 0)), /itself/);
  assert.match(String(tree.move('loop', 'list', 0)), /Only a folder/);
  assert.match(String(tree.move('l-loop', 'f-list', 0)), /called Lesson here already/);
});

test('a folder goes with all that is in it, and comes back as it was', () => {
  const tree = new Tree(store());
  const was = names(tree);
  const taken = tree.remove('f-loop');
  assert.equal(tree.get('loop'), null);
  assert.ok(typeof taken !== 'string');
  tree.putBack(taken);
  assert.deepEqual(names(tree), was);
});

test('a project keeps its conversation, also in a folder', () => {
  const tree = new Tree(store());
  assert.match(String(tree.remove('talk')), /one conversation/);
  tree.move('talk', 'f-loop', 0);
  assert.match(String(tree.remove('f-loop')), /one conversation/);
  assert.ok(tree.get('loop'));
});

test('a copy has what is in it now, and a name that is taken is refused', () => {
  const tree = new Tree(store());
  tree.write('loop', 'nop');
  const copy = tree.copy('loop')!;
  assert.deepEqual([copy.name, tree.words(copy.id), copy.in], ['loop 2.s', 'nop', 'f-loop']);
  assert.equal(tree.refuses('LOOP.s', 'f-loop', copy.id), 'There is one called LOOP.s here already.');
  assert.equal(tree.refuses('loop.s', 'f-loop', 'loop'), null);
});

test('a tree that cannot be read begins again, and one whose folder is gone loses nothing', () => {
  assert.equal(new Tree(store(new Map([['moonforge.tree', '[{"id":"../x"}]']]))).children(null).length, 5);
  const tree = new Tree(store(new Map([['moonforge.tree', JSON.stringify([{ id: 'a', kind: 'assembly', name: 'a.s', in: 'gone' }, { id: 'talk', kind: 'conversation', name: 'Conversation', in: null }])]])));
  assert.deepEqual(names(tree), ['a.s', 'Conversation']);
});
