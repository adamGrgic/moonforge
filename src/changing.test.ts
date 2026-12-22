import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { Asked, Done, Here, Outcome } from './ask/helper.ts';
import { doAct } from './ask/helper.ts';
import { Bench } from './bench.ts';
import { changesOn } from './changing.ts';
import type { Part } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });

/** A workspace as the app holds it, the agent's acts that change things, and a person who answers each question as `answers` says. */
function changing(answers: { sure?: boolean; change?: boolean } = {}) {
  const kept = store();
  const places = new Places(kept);
  const bench = new Bench(keptIn(kept, places.part.id), places.part.begins);
  const treeOf = (part: Part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part));
  const asked: { kind: string; title: string; older?: string; newer?: string }[] = [];
  const undone: string[] = [];
  let tidied = 0;
  const acts = changesOn({
    places,
    treeOf,
    bench,
    ask: {
      sure: async ({ title }) => (asked.push({ kind: 'sure', title }), answers.sure ?? true),
      change: async ({ title, older, newer }) => (asked.push({ kind: 'change', title, older, newer }), answers.change ?? true),
    },
    undone: (name, back) => void (undone.push(name), back),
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
  return { kept, places, bench, treeOf, act, asked, undone, answered, tidied: () => tidied, acts };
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
  assert.deepEqual(await answered(came), { done: '"adding_up" is called "1 · Adding up", as names are written here.' });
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
