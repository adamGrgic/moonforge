import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { Asked, Done, Here, Outcome } from './ask/helper.ts';
import { doAct, told } from './ask/helper.ts';
import { Bench } from './bench.ts';
import { changesOn, moveIn, partsFrom } from './changing.ts';
import { KEPT_IF_ASKED } from './names.ts';
import type { Part } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { noteTalk } from './tree.ts';
import { undoSaid } from './undoing.ts';

/** An install from before Assembly's first lessons were parts of their own: its first part, First steps, holds them, kept so where First
 *  steps gave way to its lessons (`series`), as one somebody added to is. */
const earlier = () => new Map([['moonforge.workspaces', JSON.stringify({ at: 'home', all: [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }], last: 'learning' }], came: ['apart', 'rfspace', 'series'] })]]);
const store = (held: Map<string, string> = earlier()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });

/** A workspace as the app holds it, the agent's acts that change things, and a person who answers each question as `answers` says. */
function changing(answers: { sure?: boolean; change?: boolean } = {}, renames: (() => void)[] = []) {
  const kept = store();
  const places = new Places(kept);
  const bench = new Bench(keptIn(kept, places.part.id), places.part.begins);
  const treeOf = (part: Part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part));
  const asked: { kind: string; title: string; older?: string; newer?: string }[] = [];
  const undone: string[] = [];
  const backs: (() => void)[] = [];
  let tidied = 0;
  const acts = changesOn({
    places,
    treeOf,
    bench,
    ask: {
      sure: async ({ title }) => (asked.push({ kind: 'sure', title }), answers.sure ?? true),
      change: async ({ title, older, newer }) => (asked.push({ kind: 'change', title, older, newer }), answers.change ?? true),
    },
    undone: (name, back) => void (undone.push(name), backs.push(back)),
    renamed: (_, __, back) => void renames.push(back),
    made: () => {},
    tidy: async () => (tidied += 1, null),
  });
  const here: Here = { project: places.part.id, open: true };
  const act = (name: string, given: Record<string, unknown>, at = here): Outcome => {
    try {
      return acts.find((one) => one.name === name)!.run({ act: name, ...given }, at);
    } catch (error) {
      return (error as Error).message;
    }
  };
  /** What came of an act once the person answered. */
  const answered = async (came: Outcome) => (came as Asked).then;
  return { kept, places, bench, treeOf, act, asked, undone, backs, answered, tidied: () => tidied, acts };
}

test('a change to a file is shown to the person as it is and as it would be, and goes in only once they press Put it in', async () => {
  const { act, asked, bench, answered } = changing();
  const was = bench.codeOf('loop');
  const came = act('write', { id: 'loop', code: 'li t0, 3\nli t1, 0' }) as Asked;
  assert.match(came.asked, /The change to loop\.s is shown to them as a change, and goes in when they press Put it in/);
  assert.deepEqual(asked, [{ kind: 'change', title: 'A change to loop.s', older: was, newer: 'li t0, 3\nli t1, 0' }]);
  assert.deepEqual(await answered(came), { done: 'They pressed Put it in.' });
  assert.equal(bench.codeOf('loop'), 'li t0, 3\nli t1, 0');
  assert.equal(bench.steps, 2, 'the open file is run again as the person’s typing is');
});

test('a change the person leaves changes nothing, and the agent is told they left it', async () => {
  const { act, bench, answered } = changing({ change: false });
  const was = bench.codeOf('loop');
  assert.equal(await answered(act('write', { id: 'loop', code: 'li t0, 3' })), 'They left it as it was.');
  assert.equal(bench.codeOf('loop'), was);
});

test('a text the person changed before they pressed is not written over: the agent is told so, and makes it again itself', async () => {
  const { act, bench, places, kept, answered } = changing();
  const came = act('write', { id: 'loop', code: 'li t0, 3' });
  bench.write('loop', `${bench.codeOf('loop')}\n# mine`);
  const mine = bench.codeOf('loop');
  const said = 'loop.s was changed since you read it, so nothing was written. Look at it again, and write from what it says now.';
  assert.equal(await answered(came), said);
  assert.equal(bench.codeOf('loop'), mine);
  assert.deepEqual(bench.draftsOf('loop'), [], 'no draft is made of an agent’s text');
  // The same in a part that is not open.
  const first = places.part;
  places.addPart('2 · More');
  const later = act('write', { id: 'loop', code: 'li t0, 3' }, { project: first.id, open: false });
  treeIn(kept, first).write('loop', 'li t0, 8');
  assert.equal(await answered(later), said);
  assert.equal(treeIn(kept, first).words('loop'), 'li t0, 8');
});

test('a lesson’s words are written the same way, and a notebook’s pieces with them, since a notebook is its lesson', async () => {
  const { act, bench, answered } = changing();
  await answered(act('write', { id: 'l-loop', text: 'A loop goes round.\n\n```asm\nli t0, 1\n```' }));
  assert.equal(bench.codeOf('l-loop'), 'A loop goes round.\n\n```asm\nli t0, 1\n```');
});

test('what cannot be written is said in a sentence, and nobody is asked', () => {
  const { act, asked, bench } = changing();
  assert.match(String(act('write', { id: 'nothing', code: 'x' })), /There is nothing in .* with the id nothing/);
  assert.match(String(act('write', { id: 'f-loop', code: 'x' })), /is a folder: only the code of a file or the words of a lesson are written/);
  assert.match(String(act('write', { id: 'loop' })), /Say the code/);
  assert.equal(act('write', { id: 'loop', code: bench.codeOf('loop') }), 'loop.s says that already.');
  assert.deepEqual(asked, []);
});

test('it is written in the part whose screen the agent was last shown, also once the person has gone on to another', async () => {
  const { act, places, kept, answered } = changing();
  const first = places.part;
  places.addPart('2 · More');
  assert.notEqual(places.part.id, first.id);
  await answered(act('write', { id: 'loop', code: 'li t0, 7' }, { project: first.id, open: false }));
  assert.equal(treeIn(kept, first).words('loop'), 'li t0, 7');
  assert.equal(treeIn(kept, places.part).get('loop'), null);
});

test('a new file is made empty at once, or offered with its code and made when they press Create it; it is not opened', async () => {
  const { act, bench, answered } = changing();
  const open = bench.chosen;
  const empty = act('file', { kind: 'assembly', name: 'sum', in: 'f-loop' }) as Done;
  assert.match(empty.done, /It is sum\.s, id \w+\./);
  assert.equal(bench.tree.children('f-loop').some((one) => one.name === 'sum.s'), true);
  const offered = act('file', { kind: 'program', name: 'count.py', code: 'print(1)' }) as Asked;
  assert.equal(bench.tree.all.some((one) => one.name === 'count.py'), false, 'nothing is made before the press');
  await answered(offered);
  const made = bench.tree.all.find((one) => one.name === 'count.py')!;
  assert.equal(bench.codeOf(made.id), 'print(1)');
  assert.equal(bench.chosen, open);
  assert.match(String(act('file', { kind: 'essay' })), /one of these kinds: assembly, shader, recipe, program/);
  assert.match(String(act('file', { kind: 'shader', in: 'loop' })), /There is no folder with the id loop/);
  assert.match(String(act('file', { kind: 'assembly', name: 'loop.s', in: 'f-loop' })), /There is one called loop\.s here already/);
});

test('a lesson is offered whole, as an attached one is written, and added in the convention when they press Add the lesson', async () => {
  const { act, bench, answered, asked } = changing();
  const came = act('lesson', { text: '# what a register is (draft)\n\nA register holds a number.\n\n```asm start\nli t0, 5\n```\n' }) as Asked;
  assert.match(asked[0]!.title, /^A new lesson, \d+ · What a register is$/);
  const done = (await answered(came)) as Done;
  const folder = bench.tree.children(null).find((one) => one.name.endsWith('What a register is'))!;
  assert.match(folder.name, /^\d+ · What a register is$/);
  assert.match(done.done, /is called ".* · What a register is"/);
  const [lesson, file] = bench.tree.children(folder.id);
  assert.equal(bench.codeOf(lesson!.id), 'A register holds a number.');
  assert.equal(bench.codeOf(file!.id), 'li t0, 5');
});

test('a lesson made a notebook is one, with the blocks that run in it', async () => {
  const { act, bench, answered } = changing();
  await answered(act('lesson', { text: '# Adding up\n\n```asm\nli t0, 1\n```', book: true }));
  const book = bench.tree.all.find((one) => one.kind === 'lesson' && one.name.endsWith('Adding up'))!;
  assert.equal(bench.tree.isBook(book), true);
  assert.equal(bench.codeOf(book.id), '```asm\nli t0, 1\n```');
});

test('a file is copied beside itself at once, and only a file is', () => {
  const { act, bench } = changing();
  const done = act('copy', { id: 'loop' }) as Done;
  const copy = bench.tree.children('f-loop').find((one) => one.name === 'loop 2.s')!;
  assert.match(done.done, new RegExp(`id ${copy.id}`));
  assert.equal(bench.codeOf(copy.id), bench.codeOf('loop'));
  assert.equal(act('copy', { id: 'f-loop' }), 'Only code is copied.');
});

test('renaming asks the person first, puts the name into the convention, and is done only once they press Rename', async () => {
  const { act, asked, bench, places, answered } = changing();
  const came = act('rename', { id: 'f-loop', name: 'adding_up' }) as Asked;
  assert.match(came.asked, /They are asked whether to rename the folder "1 · Add up with a loop" to "1 · Adding up"/);
  assert.equal(bench.tree.get('f-loop')!.name, '1 · Add up with a loop', 'nothing is renamed before they press');
  assert.deepEqual(await answered(came), { done: `"adding_up" is called "1 · Adding up", as names are written here. ${KEPT_IF_ASKED}` });
  assert.equal(bench.tree.get('f-loop')!.name, '1 · Adding up');
  await answered(act('rename', { project: places.project.id, name: 'Machine code' }));
  assert.equal(places.project.name, 'Machine code');
  await answered(act('rename', { workspace: places.workspace.id, name: 'Mine' }));
  assert.equal(places.workspace.name, 'Mine');
  await answered(act('rename', { part: places.part.id, name: 'Basics' }));
  assert.equal(places.part.name, 'Basics');
  assert.equal(asked.length, 4);
  assert.equal(asked.every((one) => one.kind === 'sure'), true);
});

test('a name the person asked for in so many words is kept by the agent’s rename, of a thing of a part, a part, a project and a workspace', async () => {
  const { act, bench, places, answered } = changing();
  const came = act('rename', { id: 'f-loop', name: 'BeginnerLessons', exact: 'true' }) as Asked;
  assert.match(came.asked, /rename the folder "1 · Add up with a loop" to "BeginnerLessons"/);
  assert.deepEqual(await answered(came), { done: 'They pressed Rename.' }, 'nothing was changed of the name, so nothing more is said of it');
  assert.equal(bench.tree.get('f-loop')!.name, 'BeginnerLessons');
  await answered(act('rename', { part: places.part.id, name: '00 · basics (draft)', exact: true }));
  assert.equal(places.part.name, '00 · basics (draft)');
  await answered(act('rename', { project: places.project.id, name: 'machine_code', exact: 'yes' }));
  assert.equal(places.project.name, 'machine_code');
  await answered(act('rename', { workspace: places.workspace.id, name: 'My Own Things', exact: 'true' }));
  assert.equal(places.workspace.name, 'My Own Things');
});

test('a lesson’s title the person asked for in so many words is kept by the agent’s act', async () => {
  const { act, bench, answered, asked } = changing();
  const done = (await answered(act('lesson', { text: '# BeginnerLessons\n\nA register holds a number.\n\n```asm start\nli t0, 5\n```\n', exact: 'true' }))) as Done;
  assert.equal(asked[0]!.title, 'A new lesson, BeginnerLessons');
  assert.ok(bench.tree.children(null).some((one) => one.name === 'BeginnerLessons'));
  assert.doesNotMatch(done.done, /is called/);
});

test('a rename the person says no to changes nothing, and one that cannot be is said before anybody is asked', async () => {
  const { act, bench, asked, answered } = changing({ sure: false });
  assert.equal(await answered(act('rename', { id: 'loop', name: 'sum.s' })), 'They chose not to.');
  assert.equal(bench.tree.get('loop')!.name, 'loop.s');
  const before = asked.length;
  assert.match(String(act('rename', { id: 'loop' })), /Say the name/);
  assert.match(String(act('rename', { id: 'loop', name: 'Lesson' })), /There is one called Lesson here already/);
  assert.equal(act('rename', { id: 'talk', name: 'Chat' }), 'A part\'s conversation keeps its name.');
  assert.match(String(act('rename', { name: 'X' })), /Say what is renamed/);
  assert.equal(asked.length, before);
});

test('deleting asks the person first, is done once they press Delete, and can be undone after', async () => {
  const { act, asked, bench, undone, answered } = changing();
  const came = act('remove', { id: 'f-loop' }) as Asked;
  assert.equal(asked[0]!.title, 'Delete 1 · Add up with a loop?');
  assert.ok(bench.tree.get('f-loop'), 'nothing is deleted before they press');
  await answered(came);
  assert.equal(bench.tree.get('f-loop'), null);
  assert.deepEqual(undone, ['1 · Add up with a loop']);
});

test('Undo of what the agent deleted leaves what the person made since, also where they left the part and came back', async () => {
  for (const leaves of [false, true]) {
    const { act, places, kept, bench, treeOf, answered, backs } = changing();
    const first = places.part;
    // Of a part that is not open, the tree is read anew each time it is asked for.
    if (leaves) places.addPart('2 · More');
    const was = treeOf(first).children('f-loop').map((one) => one.name);
    await answered(act('remove', { id: 'loop' }, { project: first.id, open: !leaves }));
    const made = treeOf(first).add('assembly', 'mine', 'f-loop', { text: 'nop' });
    backs.at(-1)!();
    assert.deepEqual(treeOf(first).children('f-loop').map((one) => one.name), [...was, 'mine.s']);
    assert.equal(treeIn(kept, first).words(made.id), 'nop');
    assert.equal(bench.tree === treeOf(first), !leaves);
  }
});

test('Undo of a folder made a part leaves what was made since where it was made, and puts the folder back with what it held', () => {
  const { places, treeOf } = changing();
  const first = places.part;
  const inside = () => treeOf(first).children('f-loop').map((one) => one.name);
  const [was, top] = [inside(), treeOf(first).children(null).map((one) => one.name)];
  const back = partsFrom(places, treeOf, first, ['f-loop', 'f-list'], places.project.id);
  if (typeof back === 'string') assert.fail(back);
  assert.equal(treeOf(first).get('f-loop'), null);
  treeOf(first).add('assembly', 'mine', null);
  treeOf(first).rename('f-dots', 'Dots');
  back();
  assert.deepEqual(inside(), was);
  assert.deepEqual(treeOf(first).children(null).map((one) => one.name), [...top.map((one) => (one.startsWith('3 · ') ? 'Dots' : one)), 'mine.s']);
});

/** What is said of an Undo as `does` is done. */
const saidOf = (does: () => void): string[] => {
  const said: string[] = [];
  const stop = undoSaid.add((one) => said.push(one));
  does();
  stop();
  return said;
};
const did = (came: (() => void) | string): (() => void) => (typeof came === 'string' ? assert.fail(came) : came);
/** The first part, with parts made of things of it: the parts, what undoes it, and the names at the top or in a folder of a part. */
function made(ids: readonly string[], place: number | null = null) {
  const on = changing();
  const { places, treeOf, bench, kept } = on;
  const first = places.part;
  // As the page goes to a part.
  let open = first.id;
  places.listen(() => {
    if (places.part.id !== open) bench.enter(keptIn(kept, (open = places.part.id)), places.part.begins);
  });
  const all = () => JSON.stringify([places.workspaces, treeOf(first).listed()]);
  const [was, had] = [all(), new Set(places.project.parts.map((one) => one.id))];
  const back = did(partsFrom(places, treeOf, first, ids, places.project.id, place));
  const parts = places.project.parts.filter((one) => !had.has(one.id));
  const names = (part: Part, into: string | null = null) => treeOf(part).children(into).filter((one) => one.kind !== 'conversation').map((one) => one.name);
  return { ...on, first, back, parts, part: parts[0]!, names, all, was, isThere: (part: Part) => places.partOf(part.id) !== null };
}

test('Undo of a part made leaves a file made in it since, with what was written in it, in the part, and takes back what went into it', () => {
  for (const opened of [false, true]) {
    const { places, treeOf, kept, first, back, part, names, isThere } = made(['f-loop'], 0);
    if (opened) places.goTo(part.id);
    const mine = treeOf(part).add('assembly', 'mine', null, { text: 'nop' });
    const said = saidOf(back);
    assert.deepEqual([isThere(part), names(part), treeIn(kept, part).words(mine.id)], [true, ['mine.s'], 'nop']);
    assert.deepEqual(names(first, 'f-loop'), ['Lesson', 'loop.s', 'countdown.s']);
    assert.deepEqual([treeOf(first).children(null)[0]!.id, said], ['f-loop', ['The part Add up with a loop stays: something was done in it since.']]);
  }
});

test('a part made and undone with nothing done since is gone, and all is as it was, of a folder, of a file and of several', () => {
  for (const ids of [['f-loop'], ['loop'], ['f-list', 'loop', 'f-dots']]) {
    const { back, all, was, parts, isThere } = made(ids, 0);
    assert.notEqual(all(), was);
    assert.deepEqual(saidOf(back), []);
    assert.equal(all(), was);
    assert.equal(parts.some(isThere), false);
  }
});

test('of several made parts at once, the one with something new in it stays, and the others go', () => {
  const { treeOf, first, back, parts, names, isThere } = made(['f-loop', 'f-list', 'dots']);
  const top = ['f-loop', 'f-list', 'f-dots'];
  treeOf(parts[1]!).add('folder', 'Tries', null);
  assert.deepEqual(saidOf(back), ['The part A list in memory stays: something was done in it since.']);
  assert.deepEqual([parts.map(isThere), names(parts[1]!)], [[false, true, false], ['Tries']]);
  assert.deepEqual(treeOf(first).children(null).map((one) => one.id).filter((one) => top.includes(one)), top);
  assert.ok(treeOf(first).children('f-dots').some((one) => one.id === 'dots'));
});

test('a part made of a file goes back into its folder with a free name, where another has its old one since, and nothing is lost', () => {
  const { treeOf, kept, first, back, part, names, isThere } = made(['loop']);
  treeOf(part).write('loop', 'li t0, 9');
  const newer = treeOf(first).add('assembly', 'loop.s', 'f-loop', { text: 'nop' });
  back();
  assert.deepEqual([names(first, 'f-loop').sort(), isThere(part)], [['Lesson', 'countdown.s', 'loop 2.s', 'loop.s'], false]);
  assert.deepEqual([treeOf(first).get('loop')!.name, treeIn(kept, first).words('loop'), treeOf(first).get(newer.id)!.name, treeIn(kept, first).words(newer.id)], ['loop 2.s', 'li t0, 9', 'loop.s', 'nop']);
});

test('a part made stays where it was named since, and where a conversation was begun in it', () => {
  const named = made(['f-loop']);
  named.places.renamePart('My loops', named.part.id);
  assert.deepEqual(saidOf(named.back), ['The part My loops stays: something was done in it since.']);
  assert.equal(named.places.partOf(named.part.id)?.name, 'My loops');
  const talked = made(['f-loop']);
  noteTalk(keptIn(talked.kept, talked.part.id));
  talked.back();
  assert.deepEqual([talked.isThere(talked.part), talked.names(talked.first, 'f-loop')], [true, ['Lesson', 'loop.s', 'countdown.s']]);
});

test('what was deleted from a part made, or moved out of it, still comes back once that is undone too, in either order', () => {
  for (const deletes of [true, false]) for (const makingFirst of [true, false]) {
    const { places, treeOf, back, part, isThere } = made(['f-loop']);
    const other = places.addPart('Other', places.project.id, false);
    const mine = treeOf(part).add('assembly', 'mine', null, { text: 'nop' });
    const taken = deletes ? treeOf(part).remove(mine.id) : null;
    if (typeof taken === 'string') assert.fail(taken);
    const undone = taken ? () => treeOf(part).putBack(taken) : did(moveIn(treeOf, part, mine.id, other, null));
    for (const one of makingFirst ? [back, undone] : [undone, back]) one();
    assert.deepEqual([isThere(part), treeOf(part).get(mine.id)?.name, treeOf(part).words(mine.id)], [true, 'mine.s', 'nop']);
  }
});

test('what went into a part made and was deleted or moved on since is left so, and it is said', () => {
  const { places, treeOf, first, back, part, names } = made(['f-loop']);
  const other = places.addPart('Other', places.project.id, false);
  did(moveIn(treeOf, part, 'loop', other, null));
  assert.deepEqual(saidOf(back), ['loop.s is left as it is: it was moved or deleted since. The part Add up with a loop stays: something was done in it since.']);
  assert.deepEqual([names(first, 'f-loop'), names(other)], [['Lesson', 'countdown.s'], ['loop.s']]);
});

test('where the part it was made from is gone, a part made keeps what it holds, and it is said', () => {
  const { places, back, part, names, first } = made(['f-loop']);
  did(places.removePart(first.id));
  assert.deepEqual(saidOf(back), ['The part First steps is not there any more, so what came from it stays where it is.']);
  assert.deepEqual(names(part), ['Lesson', 'loop.s', 'countdown.s']);
});

test('Undo of a move gives a free name where another has the old one since, in the same part and from another, and the newer one keeps its own', () => {
  for (const away of [false, true]) {
    const { places, treeOf } = changing();
    const first = places.part;
    const to = away ? places.addPart('Other', places.project.id, false) : first;
    const back = did(moveIn(treeOf, first, ['loop', 'l-loop'], to, null));
    const newer = treeOf(first).add('assembly', 'LOOP.s', 'f-loop', { text: 'nop' });
    assert.deepEqual(saidOf(back), []);
    const tree = treeOf(first);
    assert.deepEqual([tree.get('loop')?.in, tree.get('loop')?.name, tree.get('l-loop')?.in, tree.get(newer.id)?.name, tree.words(newer.id)], ['f-loop', 'loop 2.s', 'f-loop', 'LOOP.s', 'nop']);
    assert.equal(away && treeOf(to).get('loop') !== null, false);
  }
});

test('Undo of a move goes to the top where the old folder is gone, or was put in what was moved, and says so of what is gone itself', () => {
  for (const away of [false, true]) {
    const { places, treeOf } = changing();
    const first = places.part;
    const to = away ? places.addPart('Other', places.project.id, false) : first;
    const back = did(moveIn(treeOf, first, 'loop', to, null));
    treeOf(first).remove('f-loop');
    back();
    assert.deepEqual([treeOf(first).get('loop')?.in, treeOf(first).get('loop')?.name], [null, 'loop.s']);
    const again = did(moveIn(treeOf, first, 'list', to, null));
    treeOf(to).remove('list');
    assert.deepEqual(saidOf(again), ['list.s is left as it is: it was moved or deleted since.']);
  }
  const { places, treeOf } = changing();
  const tree = treeOf(places.part);
  const inner = tree.add('folder', 'Inner', 'f-loop');
  const back = did(moveIn(treeOf, places.part, inner.id, places.part, null));
  tree.move('f-loop', inner.id, 0);
  back();
  assert.deepEqual([tree.get(inner.id)?.in, tree.get('f-loop')?.in], [null, inner.id]);
});

test('things made, moved, made parts, named, deleted and undone in any order: every file there is stands in one part, with its words and the name it was given by hand', () => {
  for (let round = 1; round <= 150; round += 1) {
    let seed = round;
    const below = (n: number) => ((seed = (seed * 48271) % 2147483647), seed % n);
    const any = <T>(all: readonly T[]): T => all[below(all.length)]!;
    const kept = store(new Map());
    const places = new Places(kept);
    const project = places.addProject('Mine').id;
    const treeOf = (part: Part) => treeIn(kept, part);
    places.addPart('Other', project, false);
    const parts = () => places.workspaces.flatMap((one) => one.projects).find((one) => one.id === project)!.parts;
    const things = () => parts().flatMap((part) => treeOf(part).listed().filter((one) => one.kind !== 'conversation').map((one) => ({ part, one })));
    /** The files there are, by hand named or not, and what undoes each change that was not undone yet. */
    const [files, named, namedParts, undo] = [new Set<string>(), new Map<string, string>(), new Map<string, string>(), [] as (() => void)[]];
    const steps: string[] = [];
    const does: Record<string, () => void> = {
      make: () => {
        const part = any(parts());
        const folders = treeOf(part).all.filter((one) => one.kind === 'folder');
        const into = below(2) && folders.length ? any(folders).id : null;
        if (!below(3)) return void treeOf(part).add('folder', 'Box', into);
        const { id } = treeOf(part).add('assembly', 'same', into);
        treeOf(part).write(id, id);
        files.add(id);
      },
      move: () => {
        const { part, one } = any(things());
        const to = any(parts());
        const folders = treeOf(to).all.filter((each) => each.kind === 'folder');
        const back = moveIn(treeOf, part, one.id, to, below(2) && folders.length ? any(folders).id : null);
        if (typeof back !== 'string') undo.push(back);
      },
      part: () => {
        const { part } = any(things());
        const back = partsFrom(places, treeOf, part, things().filter((each) => each.part === part && !below(3)).map(({ one }) => one.id), project, below(3));
        if (typeof back !== 'string') undo.push(back);
      },
      name: () => {
        const { part, one } = any(things());
        treeOf(part).rename(one.id, `n${steps.length}`);
        named.set(one.id, `n${steps.length}`);
      },
      namePart: () => {
        const part = any(parts());
        places.renamePart(`p${steps.length}`, part.id);
        namedParts.set(part.id, `p${steps.length}`);
      },
      remove: () => {
        const { part, one } = any(things());
        const taken = treeOf(part).remove(one.id);
        if (typeof taken === 'string') assert.fail(taken);
        const gone = taken.gone.map((each) => each.id).filter((id) => files.delete(id));
        undo.push(() => (treeOf(part).putBack(taken), gone.forEach((id) => files.add(id))));
      },
      undo: () => void undo.splice(below(undo.length || 1), 1)[0]?.(),
    };
    for (const first of ['make', 'make', 'make']) does[first]!();
    for (let n = 0; n < 40; n += 1) {
      const step = things().length ? any(['make', 'make', 'move', 'part', 'part', 'name', 'namePart', 'remove', 'undo', 'undo', 'undo']) : 'make';
      steps.push(step);
      does[step]!();
      const where = `round ${round}: ${steps.join(', ')}`;
      const now = things();
      assert.deepEqual(now.filter(({ one }) => one.kind !== 'folder').map(({ one }) => one.id).sort(), [...files].sort(), where);
      for (const { part, one } of now) {
        if (one.kind !== 'folder') assert.equal(treeOf(part).words(one.id), one.id, where);
        if (named.has(one.id)) assert.equal(one.name, named.get(one.id), where);
      }
      for (const [id, name] of namedParts) assert.equal(places.partOf(id)?.name, name, where);
    }
  }
});

test('Undo of the agent’s rename gives the old name back only where nobody named it since and the old name is free', async () => {
  const undo: (() => void)[] = [];
  const on = changing({}, undo);
  const { act, bench, places, answered } = on;
  await answered(act('rename', { id: 'f-loop', name: 'Loops', exact: true }));
  undo[0]!();
  assert.equal(bench.tree.get('f-loop')!.name, '1 · Add up with a loop');
  await answered(act('rename', { id: 'f-loop', name: 'Loops', exact: true }));
  bench.tree.rename('f-loop', 'My loops');
  assert.deepEqual(saidOf(undo[1]!), ['My loops keeps its name: it was given that one since.']);
  assert.equal(bench.tree.get('f-loop')!.name, 'My loops');
  await answered(act('rename', { id: 'loop', name: 'sum.s' }));
  bench.tree.add('assembly', 'loop.s', 'f-loop');
  assert.deepEqual(saidOf(undo[2]!), ['sum.s keeps its name: another is called loop.s by now.']);
  assert.equal(bench.tree.get('loop')!.name, 'sum.s');
  const of = [
    ['part', places.part, () => places.part.name, (name: string) => places.renamePart(name)],
    ['project', places.project, () => places.project.name, (name: string) => places.renameProject(name)],
    ['workspace', places.workspace, () => places.workspace.name, (name: string) => places.renameWorkspace(name)],
  ] as const;
  for (const [kind, { id, name: was }, name, rename] of of) {
    await answered(act('rename', { [kind]: id, name: 'Given', exact: true }));
    undo.at(-1)!();
    assert.equal(name(), was, kind);
    await answered(act('rename', { [kind]: id, name: 'Given', exact: true }));
    rename('Mine');
    assert.deepEqual([saidOf(undo.at(-1)!), name()], [['Mine keeps its name: it was given that one since.'], 'Mine'], kind);
  }
});

test('what is not to be deleted is said, and nobody is asked: the conversation, the last part, project or workspace', () => {
  const { act, asked, places } = changing();
  assert.equal(act('remove', { id: 'talk' }), 'A part has its one conversation, which stays with it.');
  assert.equal(act('remove', { workspace: places.workspace.id }), 'There is always one workspace. Add another first.');
  assert.match(String(act('remove', { project: 'nope' })), /There is no project with the id nope/);
  assert.equal(asked.length, 0);
});

test('a part, a project and a workspace are deleted once the person presses Delete', async () => {
  const { act, places, answered } = changing();
  places.addPart('2 · More', places.project.id, false);
  const more = places.project.parts.at(-1)!;
  await answered(act('remove', { part: more.id }));
  assert.equal(places.project.parts.some((one) => one.id === more.id), false);
  places.addWorkspace('Spare', false);
  const spare = places.workspaces.at(-1)!;
  await answered(act('remove', { workspace: spare.id }));
  assert.equal(places.workspaces.some((one) => one.id === spare.id), false);
});

test('putting a file back as it came shows them what goes, and is done when they press Put it back', async () => {
  const { act, asked, bench, answered } = changing();
  const came = bench.codeOf('loop');
  bench.write('loop', 'li t0, 99');
  await answered(act('fresh', { id: 'loop' }));
  assert.deepEqual(asked[0], { kind: 'change', title: 'Put loop.s back as it came?', older: 'li t0, 99', newer: came });
  assert.equal(bench.codeOf('loop'), came);
  assert.equal(act('fresh', { id: 'loop' }), 'loop.s is as it came already.');
});

test('a value of a recipe’s line is offered, checked as This step checks it, and put in when they press Put it in', async () => {
  const { act, bench, asked, answered } = changing();
  (bench.kitchen as { commands: unknown }).commands = [{ id: 'raster.adjust.levels', title: 'Levels', summary: '', params: [{ name: 'gamma', label: 'Gamma', type: 'scalar', default: 1, min: 0.1, max: 4 }] }];
  const recipe = bench.tree.add('recipe', 'mine', null, { text: 'raster.document.new width=64\nraster.adjust.levels gamma=1' });
  bench.open(recipe.id);
  assert.match(String(act('tune', { line: 9, name: 'gamma', value: 2 })), /The line is a whole number from 1 to 2/);
  assert.equal(act('tune', { line: 1, name: 'width', value: 3 }), 'Line 1 has no command to tune.');
  assert.equal(act('tune', { line: 2, name: 'depth', value: 3 }), 'raster.adjust.levels takes gamma, and not depth.');
  assert.equal(act('tune', { line: 2, name: 'gamma', value: 9 }), 'gamma is a number from 0.1 to 4, and not 9.');
  assert.equal(asked.length, 0);
  await answered(act('tune', { line: 2, name: 'gamma', value: 2.2 }));
  assert.equal(bench.codeOf(recipe.id), 'raster.document.new width=64\nraster.adjust.levels gamma=2.2');
});

test('Tidy names is put before the person, and where there is nothing to tidy the agent is told so', async () => {
  const { act, places, tidied, answered } = changing();
  assert.deepEqual(act('tidy', {}), { done: 'Every name here is written as Moonforge writes names already.' });
  places.addProject('BeginnerLessons', { go: false });
  const said = act('tidy', {}) as Asked;
  assert.match(said.asked, /Tidy names is before them/);
  assert.equal(await answered(said), 'They left their names as they are.');
  assert.equal(tidied(), 1);
});

test('an update both changed is kept as theirs at once, and taken from the newer version only once they press Take theirs', () => {
  const { act } = changing();
  assert.match(String(act('update', {})), /Say take=true/);
  assert.equal(act('update', { take: false }), 'The lesson that is open has no update to settle.');
  assert.equal(act('update', { take: true, part: 'first' }), 'There is no newer name of that part to settle.');
  assert.match(String(act('update', { take: true }, { project: 'other', open: false })), /gone on to another part/);
});

test('an act is done in the project it was last shown, one that shows something only where the person is, and what came of a question follows its answer', async () => {
  const { acts, places } = changing();
  const open = { project: places.part.id, open: true };
  const away = { project: places.part.id, open: false };
  assert.match(doAct(acts, { act: 'keep', id: 'loop:time' }, away).said, /^Not done: They have gone on to another project since, and keep is done only in the one before them/);
  assert.match(doAct(acts, { act: 'copy', id: 'loop' }, away).said, /^Done: copy\. The copy is loop 2\.s/);
  assert.match(doAct(acts, { act: 'nothing' }, open).said, /^Not done: There is nothing here called nothing\. There are write, file/);
  const asked = doAct(acts, { act: 'rename', id: 'loop', name: 'sum.s' }, open);
  assert.match(asked.said, /^Asked: They are asked whether to rename the assembly "loop\.s" to "sum\.s"/);
  assert.equal(await asked.later, 'Done: rename. They pressed Rename.');
});

/** A part as an agent left it, with a folder of nine lessons, each a folder with a Lesson and a program.s; and the agent's acts as the
 *  page makes them, with the setting that has it change things without asking as `free` says, and a person who presses yes. */
function beginner(free: boolean) {
  const kept = store();
  const places = new Places(kept);
  const part = places.addPart('Practice', places.project.id, false);
  const treeOf = (one: Part) => treeIn(kept, one);
  const tree = treeOf(part);
  const folder = tree.add('folder', 'BeginnerLessons', null);
  for (const title of ['00 · Why assembly exists', '01 · Follow a number (revised)', '02 · Choose a path (revised)', '03 · Build a loop (revised)', '04 · Walk through memory (revised)', '05 · Count empty slots (revised)', '06 · Read individual bits (revised)', '07 · Traverse a grid (revised)', '08 · Build a running scoreboard (revised)'])
    tree.addLesson({ title, text: `# ${title}`, files: [{ kind: 'assembly', text: '' }] }, undefined, folder.id);
  const asked: string[] = [];
  const undo: (() => void)[] = [];
  const bench = new Bench(keptIn(kept, places.part.id), places.part.begins);
  const acts = changesOn({
    places,
    treeOf,
    bench,
    free: () => free,
    ask: { sure: async ({ title }) => (asked.push(title), true), change: async ({ title }) => (asked.push(title), true) },
    undone: () => {},
    moved: (_, __, back) => void undo.push(back),
    renamed: (_, __, back) => void undo.push(back),
    made: () => {},
    tidy: async () => null,
  });
  const here = { project: part.id, open: false };
  return { places, part, folder, treeOf, acts, asked, undo, here };
}

test('the connected agent moves the lessons out of a folder to the top of the part and renames them with nothing asked, and each can be undone', async () => {
  const { part, folder, treeOf, acts, asked, undo, here } = beginner(true);
  const lessons = treeOf(part).children(folder.id).slice(1);
  for (const [n, one] of lessons.entries()) {
    assert.equal(doAct(acts, { act: 'move', id: one.id, into: 'top' }, here).said, `Done: move. ${one.name} is in the top of Practice now.`);
    // Numbered by its place at the top, where the folder it came from stands first.
    assert.match(doAct(acts, { act: 'rename', id: one.id, name: one.name.replace(/^\d+/, String(n + 1)) }, here).said, new RegExp(`^Done: rename\\. ".*" is called "${n + 2} · [^"(]+", as names are written here\\. Where the person asked for that name in so many words, rename it with act=rename and exact=true`));
  }
  const tree = treeOf(part);
  assert.deepEqual(tree.children(null).filter((one) => one.kind === 'folder').map((one) => one.name), ['BeginnerLessons', '2 · Follow a number', '3 · Choose a path', '4 · Build a loop', '5 · Walk through memory', '6 · Count empty slots', '7 · Read individual bits', '8 · Traverse a grid', '9 · Build a running scoreboard']);
  assert.deepEqual(tree.children(lessons[0]!.id).map((one) => one.name), ['Lesson', 'program.s'], 'a lesson takes its Lesson and its program along');
  assert.deepEqual(tree.children(folder.id).map((one) => one.name), ['00 · Why assembly exists']);
  assert.deepEqual(asked, [], 'nobody was asked');
  for (const back of undo.reverse()) back();
  assert.deepEqual(treeOf(part).children(folder.id).map((one) => one.name), ['00 · Why assembly exists', ...lessons.map((one) => one.name)], 'undone, each is back as it was');
});

test('with the setting that has it change things without asking turned off, the agent’s move and rename are asked first', async () => {
  const { part, folder, treeOf, acts, asked, here } = beginner(false);
  const one = treeOf(part).children(folder.id)[1]!;
  const moved = doAct(acts, { act: 'move', id: one.id, into: 'top' }, here);
  assert.equal(moved.said, 'Asked: They are asked whether to move 01 · Follow a number (revised) to the top of Practice, and it is done when they press Move.');
  assert.equal(treeOf(part).get(one.id)!.in, folder.id, 'nothing is moved before they press');
  assert.equal(await moved.later, 'Done: move. 01 · Follow a number (revised) is in the top of Practice now.');
  const renamed = doAct(acts, { act: 'rename', id: one.id, name: 'Follow a number' }, here);
  assert.match(renamed.said, /^Asked: They are asked whether to rename the folder/);
  await renamed.later;
  assert.deepEqual(asked, ['Move 01 · Follow a number (revised) to the top of Practice?', 'Rename 01 · Follow a number (revised) to Follow a number?']);
});

test('what the agent is told says it may do whatever the person can, how each act is said, and never that it can only read', () => {
  const { acts } = beginner(true);
  const app = { id: 'moonforge', project: () => 'first', role: 'You are the guide.', screen: () => '', listen: () => () => {}, acts };
  for (const [own, asks] of [[true, false], [false, false], [true, true]] as const) {
    const words = told({ ...app, asks: () => asks }, own);
    assert.doesNotMatch(words, /read[- ]only|only read|cannot change|may not change/i);
    assert.match(words, /Nothing in it is closed to you\./);
    assert.match(words, /act=move id=ID into=ID/);
    assert.match(words, asks ? /deleting, renaming, moving and putting a file back as it came are asked first/ : /What you do is done at once, and they can undo it/);
  }
});

test('several things are moved at once, in the order given, each with all it holds, and one undo puts them all back', () => {
  const { part, folder, treeOf, acts, asked, undo, here } = beginner(true);
  const lessons = treeOf(part).children(folder.id).slice(1);
  const ids = lessons.map((one) => one.id);
  assert.equal(doAct(acts, { act: 'move', id: ids.join(','), into: 'top' }, here).said, `Done: move. 8 things, ${lessons.map((one) => one.name).join(', ')}, are in the top of Practice now.`);
  const tree = treeOf(part);
  assert.deepEqual(tree.children(null).filter((one) => one.kind === 'folder').map((one) => one.id), [folder.id, ...ids], 'in their order');
  assert.ok(lessons.every((one) => tree.children(one.id).map((each) => each.name).join() === 'Lesson,program.s'), 'each with its Lesson and its program');
  assert.deepEqual([asked, undo.length], [[], 1], 'nothing asked, and one undo');
  undo[0]!();
  assert.deepEqual(treeOf(part).children(folder.id).map((one) => one.id).slice(1), ids, 'put back as they stood');
  assert.equal(doAct(acts, { act: 'move', id: `${folder.id},${ids[0]}`, into: ids[1]! }, here).said, 'Not done: A folder cannot be put in itself.');
  assert.match(doAct(acts, { act: 'move', id: `${ids[0]},nothing`, into: 'top' }, here).said, /^Not done: There is nothing in Practice with the id nothing\./);
});

test('things moved to a place stand together there in their order, the first of them the Nth, in the same place and from another part, and one undo puts them back', () => {
  const { places, part, treeOf, acts, undo } = beginner(true);
  const [letters, others] = ['Letters', 'Others'].map((name) => places.addPart(name, places.project.id, false)) as [Part, Part];
  for (const name of ['A', 'B', 'C', 'D', 'E']) treeOf(letters).add('folder', name, null);
  const box = treeOf(others).add('folder', 'Box', null);
  for (const name of ['V', 'W', 'X']) treeOf(others).add('folder', name, box.id);
  const all = () => JSON.stringify([part, letters, others].map((one) => treeOf(one).listed()));
  const names = (of: Part, into: string | null) => treeOf(of).children(into).map((one) => one.name);
  /** What stands where they were moved to, before the undo. */
  const moved = (chosen: readonly string[], at: number, to: Part = letters, into: string | null = null): string[] => {
    const was = all();
    const ids = chosen.map((name) => treeOf(letters).children(null).find((one) => one.name === name)!.id).join(',');
    const { said } = doAct(acts, { act: 'move', id: ids, to: to.id, into: into ?? 'top', at }, { project: letters.id, open: false });
    assert.match(said, /^Done: move\./);
    const now = names(to, into);
    assert.equal(undo.length, 1, 'one undo');
    undo.pop()!();
    assert.equal(all(), was, 'and it puts all of it back');
    return now;
  };
  // The conversation is the first there, and is counted.
  assert.deepEqual([3, 4, 5].map((at) => moved(['A', 'B'], at).slice(1).join('')), ['CABDE', 'CDABE', 'CDEAB']);
  for (const [to, into] of [[letters, null], [others, null], [others, box.id]] as const) {
    for (const chosen of [['A'], ['C'], ['E'], ['A', 'B'], ['B', 'D'], ['D', 'E'], ['E', 'A'], ['A', 'C', 'E']]) {
      const rest = names(to, into).filter((name) => to !== letters || !chosen.includes(name));
      for (let at = 1; at <= rest.length + 1; at += 1) assert.deepEqual(moved(chosen, at, to, into), [...rest.slice(0, at - 1), ...chosen, ...rest.slice(at - 1)], `${chosen.join(' and ')} to at=${at}`);
    }
  }
});
