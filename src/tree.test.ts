import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { LABS } from './labs.ts';
import type { Taken } from './tree.ts';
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

/** A part with files at its top and nothing else but its conversation, each named by one letter. `tree` reads it anew each time, as a part
 *  that is not open is read. */
const files = (...letters: string[]) => {
  const kept = store();
  const tree = () => new Tree(kept, 'empty');
  const ids = Object.fromEntries(letters.map((one) => [one, tree().add('assembly', one, null, { text: `# ${one}` }).id]));
  const top = () => names(tree()).filter((one) => one !== 'Conversation').map((one) => (typeof one === 'string' ? one.replace(/\.s$/, '') : one));
  return { tree, ids, top };
};
const out = (tree: Tree, id: string): Taken => {
  const taken = tree.remove(id);
  return typeof taken === 'string' ? assert.fail(taken) : taken;
};
/** Every order of some things. */
const orders = <T,>(all: readonly T[]): T[][] => (all.length ? all.flatMap((one, n) => orders(all.filter((_, k) => k !== n)).map((rest) => [one, ...rest])) : [[]]);

test('what was made since something was deleted is there after Undo, with what was written in it', () => {
  const { tree, ids, top } = files('a', 'b', 'c');
  const taken = out(tree(), ids.a!);
  const made = tree().add('assembly', 'new', null);
  tree().write(made.id, 'li t0, 1');
  tree().putBack(taken);
  assert.deepEqual(top(), ['a', 'b', 'c', 'new']);
  assert.deepEqual([tree().words(made.id), tree().words(ids.a!)], ['li t0, 1', '# a']);
});

test('two that were deleted are both back once both are undone, the older first', () => {
  const { tree, ids, top } = files('a', 'b', 'c');
  const [a, b] = [out(tree(), ids.a!), out(tree(), ids.b!)];
  tree().putBack(a);
  assert.deepEqual(top(), ['a', 'c']);
  tree().putBack(b);
  assert.deepEqual(top(), ['a', 'b', 'c']);
});

test('what was renamed or moved since something was deleted stays so after Undo', () => {
  const { tree, ids, top } = files('a', 'b', 'c');
  const taken = out(tree(), ids.a!);
  tree().rename(ids.b!, 'better.s');
  tree().putBack(taken);
  assert.deepEqual(top(), ['a', 'better', 'c']);
  const again = out(tree(), ids.a!);
  const tries = tree().add('folder', 'Tries', null).id;
  tree().move(tries, null, 0);
  tree().move(ids.b!, tries, 0);
  tree().putBack(again);
  assert.deepEqual(top(), [{ Tries: ['better.s'] }, 'a', 'c']);
});

test('three deleted from one folder in any order, and put back in any order, stand in their old order again', () => {
  for (const gone of orders(['b', 'c', 'd']))
    for (const back of orders(['b', 'c', 'd'])) {
      const { tree, ids, top } = files('a', 'b', 'c', 'd', 'e');
      const was = tree().all;
      const taken = Object.fromEntries(gone.map((one) => [one, out(tree(), ids[one]!)]));
      for (const one of back) tree().putBack(taken[one]!);
      assert.deepEqual(top(), ['a', 'b', 'c', 'd', 'e'], `deleted ${gone.join(', ')}, put back ${back.join(', ')}`);
      assert.deepEqual(tree().all, was);
    }
  // All there was, so that nothing they stood beside is left, and a new one among them.
  for (const gone of orders(['a', 'b', 'c']))
    for (const back of orders(['a', 'b', 'c'])) {
      const { tree, ids, top } = files('a', 'b', 'c');
      const taken = Object.fromEntries(gone.map((one) => [one, out(tree(), ids[one]!)]));
      tree().add('assembly', 'new', null);
      for (const one of back) tree().putBack(taken[one]!);
      assert.deepEqual(top(), ['a', 'b', 'c', 'new'], `deleted ${gone.join(', ')}, put back ${back.join(', ')}`);
    }
});

test('a folder comes back with all that was in it, folders in it too, among what was made since, also where it was moved to stand after them', () => {
  const { tree, ids, top } = files('a', 'b', 'c');
  const folder = tree().add('folder', 'Tries', null).id;
  const inner = tree().add('folder', 'Inner', folder).id;
  tree().move(ids.a!, inner, 0);
  tree().add('assembly', 'deep', inner);
  tree().move(ids.b!, folder, 0);
  // Moved to the end, it is kept after what is in it.
  tree().add('assembly', 'last', null);
  tree().move(folder, null, 9);
  const was = tree().all;
  const taken = out(tree(), folder);
  tree().putBack(taken);
  assert.deepEqual(tree().all, was, 'with nothing made since, it is all as it was');
  const again = out(tree(), folder);
  tree().add('assembly', 'new', null);
  tree().putBack(again);
  assert.deepEqual(top(), ['c', 'last', { Tries: ['b.s', { Inner: ['a.s', 'deep.s'] }] }, 'new']);
});

test('what was in a folder that is gone since comes back at the top, and once the folder is back it holds the rest', () => {
  const { tree, ids, top } = files('a', 'b', 'c');
  const folder = tree().add('folder', 'Tries', null).id;
  for (const one of ['a', 'b']) tree().move(ids[one]!, folder, 9);
  const a = out(tree(), ids.a!);
  const tries = out(tree(), folder);
  tree().putBack(a);
  assert.deepEqual(top(), ['c', 'a']);
  assert.equal(tree().words(ids.a!), '# a');
  tree().putBack(tries);
  assert.deepEqual(top(), ['c', { Tries: ['b.s'] }, 'a']);
});

test('where the folder is back before what was deleted from it, that goes to its old place in it', () => {
  const { tree, ids, top } = files('a', 'b', 'c');
  const folder = tree().add('folder', 'Tries', null).id;
  for (const one of ['a', 'b', 'c']) tree().move(ids[one]!, folder, 9);
  const b = out(tree(), ids.b!);
  const tries = out(tree(), folder);
  tree().putBack(tries);
  tree().putBack(b);
  assert.deepEqual(top(), [{ Tries: ['a.s', 'b.s', 'c.s'] }]);
});

test('where its name was taken since, what comes back has a free one, and the newer one keeps its own', () => {
  const { tree, ids, top } = files('a', 'b');
  const taken = out(tree(), ids.a!);
  const made = tree().add('assembly', 'a', null);
  tree().putBack(taken);
  assert.deepEqual(top(), ['a 2', 'b', 'a']);
  assert.deepEqual([tree().get(made.id)!.name, tree().get(ids.a!)!.name], ['a.s', 'a 2.s']);
});

test('put back twice, or moved since it came back, nothing changes', () => {
  const { tree, ids } = files('a', 'b', 'c');
  const taken = out(tree(), ids.a!);
  tree().putBack(taken);
  tree().move(ids.a!, null, 2);
  tree().rename(ids.a!, 'mine.s');
  const was = tree().all;
  tree().putBack(taken);
  assert.deepEqual(tree().all, was);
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
