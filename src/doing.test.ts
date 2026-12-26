import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { doIn, doingOn, givenOf, heldOf } from './doing.ts';
import { KEPT_IF_ASKED } from './names.ts';
import type { Part } from './places.ts';
import { Places, treeIn } from './places.ts';
import { applyTidy, tidyNames } from './tidy.ts';

/** An install from before Assembly's first lessons were parts of their own: its first part, First steps, holds them, kept so where First
 *  steps gave way to its lessons (`series`), as one somebody added to is. */
const earlier = () => new Map([['moonforge.workspaces', JSON.stringify({ at: 'home', all: [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }], last: 'learning' }], came: ['apart', 'rfspace', 'series'] })]]);
const store = (held: Map<string, string> = earlier()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
/** The lessons of the folder an agent made before names were held to one convention, as they stood in a person's tree. */
const BEGINNER = ['00 · Why assembly exists', '01 · Follow a number (revised)', '02 · Choose a path (revised)', '03 · Build a loop (revised)', '04 · Walk through memory (revised)', '05 · Count empty slots (revised)', '06 · Read individual bits (revised)', '07 · Traverse a grid (revised)', '08 · Build a running scoreboard (revised)'];

/** What is kept by a person whose part has three lessons at its top, its conversation, and a folder of nine more lessons, each a folder
 *  with a Lesson and a program.s. */
function kept(): { read: Record<string, string>; part: Part } {
  const held = earlier();
  const at = store(held);
  const places = new Places(at);
  const part = places.addPart('Practice', places.project.id, false);
  const tree = treeIn(at, part);
  const lesson = (title: string, into: string | null = null) => tree.addLesson({ title, text: `# ${title}\n\nWords.`, files: [{ kind: 'assembly', text: 'li t0, 1' }] }, undefined, into);
  for (const title of ['1 · Add up with a loop', '2 · A list in memory', 'Multiply by adding']) lesson(title);
  const folder = tree.add('folder', 'BeginnerLessons', null);
  for (const title of BEGINNER) lesson(title, folder.id);
  // What the page writes of every part as it opens, as it has once it has been opened.
  for (const one of places.workspaces.flatMap((each) => each.projects).flatMap((each) => each.parts)) treeIn(at, one);
  return { read: Object.fromEntries(held), part };
}
/** The names at the top of a part and in each folder there, as what is kept says them. */
const namesIn = (read: Record<string, string>, part: Part) => {
  const tree = treeIn(store(new Map(Object.entries(read))), part);
  return tree.children(null).map((one) => (one.kind === 'folder' && tree.children(one.id).some((each) => each.kind === 'folder') ? [one.name, tree.children(one.id).map((each) => each.name)] : one.name));
};
const after = (read: Record<string, string>, writes: [string, string][]) => ({ ...read, ...Object.fromEntries(writes) });

test('tidy makes every rename Tidy names offers, as Choose all and Rename do, and says each', async () => {
  const { read, part } = kept();
  const came = await doIn(read, [], false, 'tidy', []);
  assert.equal(came.refused, false);
  assert.deepEqual(namesIn(after(read, came.writes), part), [
    'Conversation',
    '1 · Add up with a loop',
    '2 · A list in memory',
    '3 · Multiply by adding',
    ['4 · Beginner lessons', ['1 · Why assembly exists', '2 · Follow a number', '3 · Choose a path', '4 · Build a loop', '5 · Walk through memory', '6 · Count empty slots', '7 · Read individual bits', '8 · Traverse a grid', '9 · Build a running scoreboard']],
  ]);
  // The same as the page's Tidy names, every rename chosen.
  const held = new Map(Object.entries(read));
  const places = new Places(store(held));
  const treeOf = (one: Part) => treeIn(store(held), one);
  applyTidy(places, treeOf, tidyNames(places, treeOf));
  assert.deepEqual(namesIn(Object.fromEntries(held), part), namesIn(after(read, came.writes), part));
  assert.match(came.said[0]!, /Practice: "Multiply by adding" is "3 · Multiply by adding" \(only=component:/);
  assert.equal(came.said.at(-1), '11 names were renamed.');
  assert.deepEqual(came.writes.map(([key]) => key), [`moonforge.p.${part.id}.tree`], 'only what changed is written back');
});

test('tidy with only=KEY makes those renames alone, and an unknown key is refused with the keys there are', async () => {
  const { read, part } = kept();
  const key = (await doIn(read, [], false, 'tidy', [], true)).said.find((one) => one.includes('"BeginnerLessons"'))!.match(/only=(\S+)\)/)![1]!;
  const came = await doIn(read, [], false, 'tidy', [`only=${key}`]);
  assert.deepEqual(namesIn(after(read, came.writes), part).at(-1), ['4 · Beginner lessons', BEGINNER]);
  assert.equal(came.said.length, 2);
  const wrong = await doIn(read, [], false, 'tidy', ['only=nothing']);
  assert.equal(wrong.refused, true);
  assert.match(wrong.said[0]!, /^Tidy names offers no rename nothing\. It offers component:/);
});

test('--dry says what would change and writes nothing', async () => {
  const { read } = kept();
  const dry = await doIn(read, [], false, 'tidy', [], true);
  assert.deepEqual(dry.writes, []);
  assert.equal(dry.said[0], '--dry: nothing is written. This is what would change:');
  assert.deepEqual(dry.said.slice(1), (await doIn(read, [], false, 'tidy', [])).said);
});

test('a rename is done at once and put into the convention; one that cannot be is refused in a sentence', async () => {
  const { read, part } = kept();
  const tree = treeIn(store(new Map(Object.entries(read))), part);
  const folder = tree.children(null).find((one) => one.name === 'BeginnerLessons')!;
  const came = await doIn(read, [], false, 'rename', [`part=${part.id}`, `id=${folder.id}`, 'name=Beginner lessons']);
  assert.equal(came.said[0], `"Beginner lessons" is called "4 · Beginner lessons", as names are written here. ${KEPT_IF_ASKED}`);
  assert.equal(namesIn(after(read, came.writes), part).at(-1)![0], '4 · Beginner lessons');
  const none = await doIn(read, [], false, 'rename', [`part=${part.id}`, 'id=nothing', 'name=X']);
  assert.deepEqual([none.refused, none.said, none.writes], [true, ['There is nothing in Practice with the id nothing.'], []]);
});

test('from the command line, a name the person asked for in so many words is kept with exact=true', async () => {
  const { read, part } = kept();
  const tree = treeIn(store(new Map(Object.entries(read))), part);
  const folder = tree.children(null).find((one) => one.name === 'Multiply by adding')!;
  const came = await doIn(read, [], false, 'rename', [`part=${part.id}`, `id=${folder.id}`, 'name=MultiplyByAdding', 'exact=true']);
  assert.equal(came.said[0], 'Multiply by adding is called MultiplyByAdding now.');
  assert.ok(namesIn(after(read, came.writes), part).includes('MultiplyByAdding'), 'not "3 · Multiply by adding"');
});

test('move takes a lesson out of its folder to the top of the part with its Lesson and its program, and a project to another workspace', async () => {
  const { read, part } = kept();
  const tree = treeIn(store(new Map(Object.entries(read))), part);
  const folder = tree.children(null).find((one) => one.name === 'BeginnerLessons')!;
  const first = tree.children(folder.id)[0]!;
  const came = await doIn(read, [], false, 'move', [`part=${part.id}`, `id=${first.id}`, 'into=top']);
  assert.equal(came.said[0], `00 · Why assembly exists is in the top of Practice now.`);
  const moved = treeIn(store(new Map(Object.entries(after(read, came.writes)))), part);
  assert.equal(moved.get(first.id)!.in, null);
  assert.deepEqual(moved.children(first.id).map((one) => one.name), ['Lesson', 'program.s']);
  const mine = heldOf(read);
  const places = new Places(mine);
  places.addWorkspace('Mine', false);
  const space = places.workspaces.at(-1)!;
  const seen = await doIn(Object.fromEntries([...Object.entries(read), ...mine.changed()]), [], false, 'move', ['project=gpus', `workspace=${space.id}`]);
  assert.equal(seen.said[0], 'GPUs is in Mine now.');
  const alone = await doIn(Object.fromEntries([...Object.entries(read), ...mine.changed()]), [], false, 'move', [`project=${space.projects[0]!.id}`, 'workspace=home']);
  assert.match(alone.said[0]!, /^A workspace has at least one project, and First project is the only one in Mine\. Add another there first\./);
});

test('a lesson moved to another part takes its words along', async () => {
  const { read, part } = kept();
  const at = store(new Map(Object.entries(read)));
  const tree = treeIn(at, part);
  const one = tree.children(null).find((each) => each.name === 'Multiply by adding')!;
  const lesson = tree.children(one.id).find((each) => each.kind === 'lesson')!;
  const came = await doIn(read, [], false, 'move', [`part=${part.id}`, `id=${one.id}`, 'to=first', 'into=top']);
  assert.match(came.said[0]!, /^Multiply by adding is in the top of First steps, in First steps, now/);
  const now = store(new Map(Object.entries(after(read, came.writes))));
  const places = new Places(now);
  assert.equal(treeIn(now, places.partOf('first')!).words(lesson.id), '# Multiply by adding\n\nWords.');
  assert.equal(treeIn(now, part).get(one.id), null);
});

test('an agent asked to revise a lesson keeps its name clean: no state is put in a name it gives, and what it writes renames nothing', async () => {
  const { read, part } = kept();
  const tree = treeIn(store(new Map(Object.entries(read))), part);
  const folder = tree.children(null).find((one) => one.name === 'BeginnerLessons')!;
  const loop = tree.children(folder.id)[3]!;
  const renamed = await doIn(read, [], false, 'rename', [`part=${part.id}`, `id=${loop.id}`, 'name=04 · Build a loop (revised)']);
  assert.equal(namesIn(after(read, renamed.writes), part).at(-1)![1]![3], '4 · Build a loop');
  const lesson = treeIn(store(new Map(Object.entries(read))), part).children(loop.id).find((one) => one.kind === 'lesson')!;
  const wrote = await doIn(read, [], false, 'write', [`part=${part.id}`, `id=${lesson.id}`, 'text=# Build a loop\n\nRevised words.']);
  assert.deepEqual(namesIn(after(read, wrote.writes), part), namesIn(read, part), 'its words change, and no name');
  const made = await doIn(read, [], false, 'lesson', [`part=${part.id}`, `in=${folder.id}`, 'text=# Build a loop (revised)\n\nWords.']);
  assert.equal(namesIn(after(read, made.writes), part).at(-1)![1]!.at(-1), '10 · Build a loop');
  for (const came of [renamed, made]) assert.doesNotMatch(came.said.join(' '), /"[^"]*\(revised\)"\.?$/);
});

test('acts lists what it does, tree says every id, and an act it does not do is refused with those it does', async () => {
  const { read, part } = kept();
  const acts = await doIn(read, [], false, 'acts', []);
  for (const name of ['tidy only=KEY', 'rename id=ID', 'move id=ID into=ID', 'project name=', 'part project=ID']) assert.ok(acts.said[0]!.includes(name), name);
  const tree = await doIn(read, [], false, 'tree', []);
  assert.match(tree.said[0]!, new RegExp(`part Practice \\(part=${part.id}\\)`));
  assert.match(tree.said[0]!, /folder BeginnerLessons \(id=[a-z0-9]+\)/);
  const play = await doIn(read, [], false, 'play', []);
  assert.equal(play.refused, true);
  assert.match(play.said[0]!, /^There is no act called play here\. There are workspace, project, part/);
  assert.equal(givenOf(['name']), '"name" is not said as key=value: say it as name="Beginner lessons".');
});

test('the acts are those of the agent in the page, done with nothing asked', () => {
  const doing = doingOn(store(), [], false);
  assert.ok(doing.acts.every(Boolean));
  assert.equal(doing.acts.some((one) => one.shows), false, 'none of them shows something, which is the open page’s');
});
