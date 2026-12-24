import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blocksOf, inShort } from './ask/helper.ts';
import { Bench } from './bench.ts';
import { actsOn, screenOf, seenIn, seenPages, seenParts } from './seen.ts';

const bench = () => {
  const held = new Map<string, string>();
  return new Bench({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
};
const about = { open: ['Lesson', 'Assembly'], chosen: '', where: 'Project Assembly, part 1 · Add up with a loop.' };
const hands = (done: string[] = []) => ({ open: (id: string) => void done.push(`open ${id}`), go: (id: string) => void done.push(`go ${id}`), panels: [{ id: 'time', title: 'Over time' }] });
const act = (on: Bench, name: string, given: Record<string, unknown>, done: string[] = []) => {
  try {
    return actsOn(on, hands(done)).find((one) => one.name === name)!.run(given, { project: 'first', open: true });
  } catch (error) {
    return (error as Error).message;
  }
};

test('the screen says the lab, the step, the line that runs next and every register, as they are', () => {
  const on = bench();
  on.transport.timeline!.seek(9, true);
  const said = screenOf(on, about);
  assert.match(said, /1 · Add up with a loop/);
  assert.match(said, /Step 9 of 17\. The next step: t0 becomes 3 − 1 = 2\./);
  assert.match(said, /^ 5 > addi t0, t0, -1/m);
  assert.match(said, /\| t1 \| the sum so far \| 9 \| 12 \|/);
});

test('it says what is wrong in the code, what is selected and how an answer went', () => {
  const on = bench();
  on.write('loop', 'ad t0, t0, t0');
  on.checkProgram();
  const said = screenOf(on, { ...about, chosen: 'bnez t0, loop' });
  assert.match(said, /line 1: There is no instruction called ad/);
  assert.match(said, /cannot be run until/);
  assert.match(said, /What they have selected[\s\S]*bnez t0, loop/);
  assert.match(said, /Check my answer: not yet/);
});

test('the memory of the list is there, and the shader is its own screen', () => {
  const on = bench();
  on.open('list');
  assert.match(screenOf(on, about), /1000: 10, 1004: 20, 1008: 5, 1012: 7\. `list` is 1000/);
  on.open('dots');
  assert.match(screenOf(on, about), /vec3 colour\(vec2 p\)/);
  assert.doesNotMatch(screenOf(on, about), /Register/);
});

test('what it is shown is said to the person in a few words', () => assert.equal(seenIn(bench(), 'bnez t0, loop  # not zero yet? go round again'), 'loop.s · step 0 of 17 · “bnez t0, loop # not zero…”'));

test('the file it is shown is named apart from the rest of the line, with the id that goes to it, and the step stays beside it', () => {
  const on = bench();
  assert.deepEqual(seenParts(on, ''), { name: 'loop.s', id: on.code!.id, rest: ['step 0 of 17'] });
  assert.equal(on.tree.get(seenParts(on, '').id!)?.name, 'loop.s', 'the id is the one the Projects tree opens it by');
});

test('it goes to a step, opens a component and a panel, and points at a line', () => {
  const on = bench();
  const done: string[] = [];
  assert.equal(act(on, 'step', { to: 9 }, done), undefined);
  assert.equal(on.at, 9);
  act(on, 'go', { id: 'list' }, done);
  act(on, 'open', { panel: 'time' }, done);
  act(on, 'point', { line: 4, says: 'here' }, done);
  assert.deepEqual(on.pointed, { line: 4, says: 'here' });
  assert.deepEqual(done, ['open assembly', 'go list', 'open time', 'open assembly']);
  act(on, 'point', { line: 0 });
  assert.equal(on.pointed, null);
});

test('what cannot be done is said with what can, and changes nothing', () => {
  const on = bench();
  assert.match(String(act(on, 'step', { to: 99 })), /from 0 to 17, and not 99/);
  assert.match(String(act(on, 'go', { id: 'x' })), /nothing in this part with the id x/);
  assert.match(String(act(on, 'go', { id: 'f-loop' })), /is a folder/);
  assert.match(String(act(on, 'open', { panel: 'x' })), /There are time/);
  assert.match(String(act(on, 'point', { line: 'six' })), /whole number/);
  on.write('loop', 'ad t0');
  assert.match(String(act(on, 'step', { to: 1 })), /cannot be run/);
  assert.equal(on.at, 0);
});

test('what was pointed at is let go as the person goes on', () => {
  const on = bench();
  on.point({ line: 2, says: 'x' });
  on.transport.step();
  assert.equal(on.pointed, null);
});

test('the code in an answer is found with its language, whole', () => {
  assert.deepEqual(blocksOf('Try this:\n\n```asm\nli t0, 10\nloop:\n```\n\nand\n```\nplain\n```'), [{ lang: 'asm', code: 'li t0, 10\nloop:' }, { lang: '', code: 'plain' }]);
});

test('the project is there as its tree, with the id each is opened by', () => {
  const on = bench();
  const mine = on.tree.add('assembly', 'mine', 'f-loop');
  on.open(mine.id);
  const said = screenOf(on, about);
  assert.match(said, new RegExp(`- 1 · Add up with a loop \\(folder, id f-loop\\)\\n  - Lesson \\(lesson, id l-loop\\)\\n  - loop\\.s \\(assembly, id loop\\)\\n  - countdown\\.s \\(assembly, id loop--2\\)\\n  - mine\\.s \\(assembly, id ${mine.id}\\), open`));
  assert.match(said, /The lesson beside it: 1 · Add up with a loop/);
});

test('what went wrong is said short, by whose it is, with its number', () => {
  assert.equal(inShort({ code: 2002, says: 'long words' }), 'Service disconnected: error 2002');
  assert.equal(inShort({ code: 3002, says: 'long words' }), 'No answer from the agent: error 3002');
  assert.equal(inShort({ code: 3001, says: 'long words' }), 'Refused: error 3001');
  assert.equal(inShort({ code: null, says: 'A name is needed.' }), 'A name is needed.');
});

test('it goes to the next lesson and the one before, as Next lesson does, and says where there is none', () => {
  const on = bench();
  const done: string[] = [];
  const first = on.lesson?.id;
  assert.equal(act(on, 'go', { to: 'next' }, done), undefined);
  assert.notEqual(on.lesson?.id, first);
  assert.deepEqual(done, [`go ${on.chosen}`]);
  act(on, 'go', { to: 'back' }, done);
  assert.equal(on.lesson?.id, first);
  assert.match(String(act(on, 'go', { to: 'back' })), /There is no lesson before this one/);
  assert.match(String(act(on, 'go', { to: 'up' })), /to=next or to=back/);
});

test('the pages the agent sees are the lesson open and its file, each once, by the ids that go to them', () => {
  const on = bench();
  const pages = seenPages(on);
  assert.ok(pages.length >= 1 && pages.some((one) => one.name === 'loop.s'), 'its file is among them');
  assert.equal(new Set(pages.map((one) => one.id)).size, pages.length, 'none twice');
  for (const one of pages) assert.ok(on.tree.get(one.id) || on.lesson?.id === one.id, `${one.name} goes to what the tree opens`);
});

test('the agent is told what a text cell shows, so that it can explain it: a diagram by its links and text, a simulation as it says it is, a figure and a table', () => {
  const on = bench();
  const words = 'Look first.\n\n```diagram\na[Socks] --> b[Shoes]\n```\n\n```sim\n// The list halves with each look.\nsimContract({ model: {} }, { title: \'Halving\', params: {} })\n// { name: \'size\', kind: \'number\', range: [4, 64] }\n```\n\n![A heap, filled](figures/heap.svg)\n\n| n | cost |\n|---|---|\n| 1 | 2 |\n\n> **Try it.** Do.';
  const made = on.tree.add('lesson', 'Shown', 'f-loop', { text: words, book: true });
  on.open(made.id);
  const said = screenOf(on, { ...about, open: ['Notebook'] });
  assert.match(said, /1\. words: Look first\. > \*\*Try it\.\*\* Do\./);
  assert.match(said, /- a diagram: Diagram: 2 things; Socks to Shoes\. Its text: a\[Socks\] --> b\[Shoes\]/);
  assert.match(said, /- a simulation that plays in place: Halving: The list halves with each look\./);
  assert.match(said, /- a figure \(figures\/heap\.svg\): A heap, filled/);
  assert.match(said, /- a table, which they may see as a chart/);
});
