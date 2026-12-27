import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blocksOf, inShort } from './ask/helper.ts';
import { Bench } from './bench.ts';
import { PAGE_WAY, ranAll } from './notebook.ts';
import type { OnPage } from './seen.ts';
import { actsOn, aheadSaid, besideSaid, cellsIn, sightOf, screenOf, seenIn, seenPages, seenParts, simulationNow } from './seen.ts';
import { activate, dock, group, type Dock, split } from '../../moonglass/src/core/dock.ts';
import { openOnPage, pageDock } from './page.ts';

const bench = () => {
  const held = new Map<string, string>();
  return new Bench({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
};
const about = { open: ['Lesson', 'Assembly'], chosen: '', where: 'Project Assembly, part 1 · Add up with a loop.' };
const hands = (done: string[] = [], page: OnPage | null = null) => ({ open: (id: string) => void done.push(`open ${id}`), go: (id: string) => void done.push(`go ${id}`), panels: [{ id: 'time', title: 'Over time' }], page: () => page });
const act = (on: Bench, name: string, given: Record<string, unknown>, done: string[] = [], page: OnPage | null = null) => {
  try {
    return actsOn(on, hands(done, page)).find((one) => one.name === name)!.run(given, { project: 'first', open: true });
  } catch (error) {
    return (error as Error).message;
  }
};

/** The lesson open as the notebook draws it on the page: its cells as cellsIn reads them, each piece of assembly stepped by itself as
 *  the notebook steps it, and the first cell of code in focus. */
const pageOf = (on: Bench): OnPage => {
  const pieces = cellsIn(on);
  const steps = new Map<number, number>();
  const page: OnPage = {
    pieces,
    ran: ranAll(pieces, PAGE_WAY),
    focused: pieces.findIndex((one) => one.kind !== 'words'),
    stepOf: (at) => steps.get(at) ?? null,
    marked: null,
    focus: (at) => void (page.focused = at),
    seek: (at, to) => void steps.set(at, to),
    point: (at, mark) => void (page.marked = mark && { at, ...mark }),
  };
  return page;
};
/** A lesson of the learner's own with two cells of assembly, the second going on from the first, opened. */
const twoCells = (on: Bench) => {
  const made = on.tree.add('lesson', 'Two', 'f-loop', { text: 'Put 5 in t0.\n\n```asm\nli t0, 5\n```\n\nThen add one.\n\n```asm\naddi t0, t0, 1\n```\n', book: true });
  on.open(made.id);
  return made;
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

test('a program that is a cell of no lesson is named with its id, whichever lesson is open, and act=go opens it', () => {
  const on = bench();
  const mine = on.tree.add('program', 'mine.py', null, { text: 'print(1)' });
  const wrote = on.tree.addLesson({ title: 'My lesson', text: 'Mine to read.', files: [] });
  for (const lesson of ['l-loop', wrote.id]) {
    on.open(lesson);
    for (const page of [null, pageOf(on)]) assert.ok(screenOf(on, { ...about, page }).includes(`- mine.py (program, id ${mine.id})`), `with ${lesson} open`);
  }
  const done: string[] = [];
  act(on, 'go', { id: mine.id }, done);
  assert.deepEqual(done, [`go ${mine.id}`]);
});

test('a simulation the agent made is named with its id in the tree it is told, and act=go opens it', () => {
  const on = bench();
  const made = on.tree.add('simulation', 'Bouncing ball', null, { from: 'made', text: '<p>' });
  on.open('l-loop');
  for (const page of [null, pageOf(on)]) assert.ok(screenOf(on, { ...about, page }).includes(`- Bouncing ball (simulation, id ${made.id})`));
  const done: string[] = [];
  act(on, 'go', { id: made.id }, done);
  assert.deepEqual(done, [`go ${made.id}`]);
});

test('with a program, a simulation, a kept output or nothing in front, the agent is told that, and not that they are at a lesson', () => {
  const on = bench();
  on.open('l-loop');
  const blank = () => true;
  assert.equal(aheadSaid(on, 'notebook', blank), null);
  assert.match(screenOf(on, { ...about, page: pageOf(on) }), /They work on the lesson on one page, with cell[\s\S]*## The lesson on their page: 1 · Add up with a loop/);
  assert.match(screenOf(on, { ...about, ahead: aheadSaid(on, 'blank-1', blank) }), /They work on nothing yet: the tab in front is empty, and no lesson is in sight\.[\s\S]*## The lesson open behind it, which they do not see now: 1 · Add up/);
  assert.equal(aheadSaid(on, 'blank-1', () => false), null, 'a tab opened by + with a lesson in it shows that');
  const made = on.tree.add('simulation', 'Bouncing ball', null, { from: 'made', text: '<p>' });
  on.open(made.id);
  assert.ok(screenOf(on, { ...about, ahead: aheadSaid(on, 'made', blank) }).includes(`They look at the simulation Bouncing ball (id ${made.id}), in a tab of its own: no lesson is in sight.`));
  const output = on.tree.keep(on.code!, 'chart', 'Counting down', '{}');
  on.open(output.id);
  assert.ok(aheadSaid(on, 'artifacts', blank)!.startsWith(`They look at the kept output Counting down (id ${output.id})`));
  const mine = on.tree.add('program', 'mine.py', null, { text: 'print(1)' });
  const folder = on.tree.add('folder', 'Tries', null);
  const other = on.tree.add('program', 'other.py', folder.id, { text: 'print(1)' });
  for (const [file, title] of [[other, 'Tries'], [mine, 'mine.py']] as const) {
    on.open(file.id);
    assert.equal(on.folder.lesson, null);
    const said = screenOf(on, { ...about, page: pageOf(on) });
    assert.match(said, /They work on a page with no lesson open, with cell 1/);
    assert.ok(said.includes(`## On their page, with no lesson open: ${title}`), title);
    assert.ok(!said.includes('The lesson on their page'));
  }
});

/** The page with a panel opened on it, or a tab of it pressed: it is in front. */
const pressed = (was: Dock, view: string): Dock => activate(openOnPage(was, view), view);
/** What Ask lists under its name, by name: with the page, or with the panels chosen in View. */
const listed = (on: Bench, state: Dock, paged = true) => seenPages(on, sightOf(state, paged)).map((one) => one.name);

test('a simulation or a kept output in front heads what Ask lists, the lesson and the file behind it after it; back on the lesson all is as before', () => {
  const on = bench();
  on.open('l-loop');
  const before = listed(on, pageDock());
  assert.ok(before.length === 2 && before.includes('loop.s'));
  // A page that is not written to the contract says nothing of itself, and is named all the same.
  const made = on.tree.add('simulation', 'Bouncing ball', null, { from: 'made', text: '<p>' });
  on.open(made.id);
  const over = pressed(pageDock(), 'made');
  assert.deepEqual(seenPages(on, sightOf(over, true))[0], { name: 'Bouncing ball', id: made.id });
  assert.deepEqual(listed(on, over), ['Bouncing ball', ...before]);
  assert.deepEqual(listed(on, pressed(over, 'notebook')), before, 'the simulation’s tab is there still, behind');
  const output = on.tree.keep(on.tree.get('loop')!, 'chart', 'Counting down', '{}');
  on.open(output.id);
  const kept = pressed(over, 'artifacts');
  assert.deepEqual(listed(on, kept), ['Counting down', ...before]);
  assert.deepEqual(listed(on, pressed(kept, 'notebook')), before);
});

test('of two tabs, one with a lesson and one with a simulation, Ask lists the simulation only while that is the one in front', () => {
  const on = bench();
  on.open('l-loop');
  on.open(on.tree.add('simulation', 'Bouncing ball', null, { text: '<p>' }).id);
  let state = pressed(pressed(pageDock(), 'blank-1'), 'made');
  for (const [view, first] of [['made', true], ['blank-1', false], ['made', true], ['notebook', false]] as const) {
    state = pressed(state, view);
    const names = listed(on, state);
    assert.deepEqual([names[0] === 'Bouncing ball', names.includes('Bouncing ball')], [first, first], view);
  }
});

test('with the panels chosen in View, a simulation beside a program is told with it, and does not push it away', () => {
  const on = bench();
  on.open('l-loop');
  const before = listed(on, pageDock());
  const made = on.tree.add('simulation', 'Bouncing ball', null, { text: '<p>' });
  on.open(made.id);
  const panels = (front: string) => activate(dock(split('whole', 'row', { ratio: 0.5 }, group('code', ['assembly']), group('see', ['output', 'made']))), front);
  assert.deepEqual(listed(on, panels('made'), false), [...before, 'Bouncing ball']);
  assert.deepEqual(listed(on, panels('output'), false), before, 'behind another panel it is not in sight');
  const sight = sightOf(panels('made'), false);
  const said = screenOf(on, { ...about, ahead: aheadSaid(on, sight.front, () => true), beside: besideSaid(on, sight) });
  assert.ok(said.includes(`They work on **loop.s** (\`loop\`). Beside it they see the simulation Bouncing ball (id ${made.id}).`));
  assert.ok(!said.includes('behind it'));
});

test('with a simulation in front, the lesson and the file behind it are told whole, as what they do not see now', () => {
  const on = bench();
  on.open('l-loop');
  const page = pageOf(on);
  on.open(on.tree.add('simulation', 'Bouncing ball', null, { text: '<p>' }).id);
  const ahead = aheadSaid(on, 'made', () => true);
  // The page as it was drawn last is not told as what is in sight, should it be there still.
  for (const drawn of [null, page]) {
    const said = screenOf(on, { ...about, open: ['Notebook', 'Made for you'], ahead, page: drawn });
    assert.match(said, /They look at the simulation Bouncing ball[\s\S]*## The lesson open behind it, which they do not see now: 1 · Add up[\s\S]*## The file open behind it, which they do not see now: loop\.s \(assembly, id loop\)[\s\S]*addi t0, t0, -1/);
    assert.doesNotMatch(said, /They work on|They see it as a notebook|The lesson on their page/);
  }
  assert.doesNotMatch(screenOf(on, { ...about, page }), /behind it|They look at/, 'back on the lesson');
});

test('the simulation that plays is named, and said to be out of sight while something else is in front', () => {
  const on = bench();
  assert.equal(simulationNow(on, sightOf(pageDock(), true)), null);
  const made = on.tree.add('simulation', 'Bouncing ball', null, { text: '<p>' });
  on.open(made.id);
  const over = pressed(pageDock(), 'made');
  assert.deepEqual(simulationNow(on, sightOf(over, true)), { name: 'Bouncing ball', id: made.id, seen: true });
  assert.deepEqual(simulationNow(on, sightOf(pressed(over, 'notebook'), true)), { name: 'Bouncing ball', id: made.id, seen: false });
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

test('the agent is told where a program runs: in the page, or on their computer behind a wall', () => {
  const on = bench();
  on.programs.here = { javascript: () => new Promise(() => {}) };
  on.open(on.tree.add('program', 'one.js', null, { text: 'x' }).id);
  assert.match(screenOf(on, about), /## Their program \(JavaScript; run in the page, with only what comes with the language: no network, no files/);
  on.open(on.tree.add('program', 'one.py', null, { text: 'x' }).id);
  assert.match(screenOf(on, about), /## Their program \(Python; run on their computer behind a wall, with no network/);
});

test('the agent is told that a program is running now, before what the run before it gave, beside the panels and on the page', async () => {
  const came = (output: string) => ({ stage: 'run', output, errors: '', exit: 0, ms: 12, stopped: null });
  const now = 'It is running now, and what this run gives is not here yet.';
  for (const before of [null, 'before', '']) {
    const on = bench();
    const file = on.tree.add('program', 'one.js', null, { text: 'x' });
    on.open(file.id);
    const told = () => {
      const page = pageOf(on);
      assert.ok(page.pieces.some((one) => one.file === file.id), 'its cell is on the page');
      return [screenOf(on, about), screenOf(on, { ...about, page })];
    };
    on.programs.here = { javascript: () => Promise.resolve(came(before ?? '')) };
    if (before !== null) await on.runProgram();
    for (const said of told()) assert.ok(!said.includes('running now'), 'nothing runs yet');

    on.programs.here = { javascript: () => Promise.reject(new Error('It did not open.')) };
    await on.runProgram();
    for (const said of told()) {
      assert.ok(!said.includes('running now'), 'one that was refused does not run');
      assert.match(said, before === null ? /They have not run it yet\./ : /Its last run/);
    }

    on.programs.here = { javascript: () => new Promise(() => {}) };
    void on.runProgram();
    for (const said of told()) {
      assert.equal(said.split(now).length, 2, 'it is said once');
      if (before === null) assert.doesNotMatch(said, /Its last run|have not run it/, 'there was no run before');
      else assert.ok(said.indexOf(now) < said.indexOf('Its last run'), 'and before what the last run gave');
    }
  }
});

test('what it is shown is said to the person in a few words',() => assert.equal(seenIn(bench(), 'bnez t0, loop  # not zero yet? go round again'), 'loop.s · step 0 of 17 · “bnez t0, loop # not zero…”'));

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

test('an assembly cell stepped to 9 on the page is told as step 9, with the registers of step 9', () => {
  const on = bench();
  // The panels' run stands elsewhere, and nobody sees it while the page is shown.
  on.transport.timeline!.seek(3, true);
  const page = pageOf(on);
  assert.equal(page.pieces[page.focused!]?.file, 'loop', 'the cell of loop.s is in focus');
  assert.equal(act(on, 'step', { to: 9 }, [], page), undefined);
  assert.equal(page.stepOf(page.focused!), 9);
  assert.equal(on.at, 3, 'the panels’ run is not moved');
  const said = screenOf(on, { ...about, page });
  assert.match(said, /Step 9 of 17, as the page shows it\. The next step: t0 becomes 3 − 1 = 2\./);
  assert.match(said, /^ 5 > addi t0, t0, -1/m);
  assert.match(said, /\| t1 \| the sum so far \| 9 \| 12 \|/);
  assert.doesNotMatch(said, /Step 3 of 17/);
});

test('step and point open no tab while the cell is on the page', () => {
  const on = bench();
  const page = pageOf(on);
  const done: string[] = [];
  assert.equal(act(on, 'step', { to: 4 }, done, page), undefined);
  assert.equal(act(on, 'point', { line: 4, says: 'the sum grows here' }, done, page), undefined);
  assert.deepEqual(done, [], 'no tab is opened over the lesson');
  assert.deepEqual(page.marked, { at: page.focused, line: 4, says: 'the sum grows here' }, 'the line is marked in the cell');
  assert.equal(on.pointed, null, 'nothing is marked in a tab nobody sees');
  const said = screenOf(on, { ...about, page });
  assert.match(said, /^ 4 \* add {2}t1, t1, t0/m);
  assert.match(said, /^ 6 > bnez t0, loop/m);
  assert.match(said, /The line marked \* is the one you pointed at: the sum grows here/);
  assert.match(String(act(on, 'point', { line: 7 }, done, page)), /from 0 to 6, and not 7/);
  act(on, 'point', { line: 0 }, done, page);
  assert.equal(page.marked, null);
  assert.deepEqual(done, []);
});

test('the screen marks the cell in focus, and go piece=N moves it', () => {
  const on = bench();
  twoCells(on);
  const page = pageOf(on);
  const done: string[] = [];
  let said = screenOf(on, { ...about, page });
  assert.match(said, /### Cell 1: words\n\nPut 5 in t0\./);
  assert.match(said, /### Cell 2: a block of assembly, in focus/);
  assert.match(said, /### Cell 4: a block of assembly\n/);
  assert.equal(said.split('Then add one.').length, 2, 'the lesson’s words are told once');
  assert.deepEqual(act(on, 'go', { piece: 4 }, done, page), { done: 'Cell 4 is in focus: a block, assembly.' });
  said = screenOf(on, { ...about, page });
  assert.match(said, /### Cell 4: a block of assembly, in focus/);
  assert.match(said, /### Cell 2: a block of assembly\n/);
  assert.match(said, /Cell 4 is in focus: Run/);
  assert.match(String(act(on, 'go', { piece: 3 }, done, page)), /Cell 3 is words, and only a cell of code is put in focus\. The cells of code are 2, 4\./);
  assert.match(String(act(on, 'go', { piece: 9 }, done, page)), /from 1 to 4, and not 9/);
  assert.match(String(act(on, 'go', { piece: 2 })), /no page is shown/);
  assert.deepEqual(done, []);
});

test('a lesson turned to begin anew before 0035 is told as the page runs it', () => {
  const on = bench();
  const made = twoCells(on);
  on.tree.goOn(made.id, false);
  assert.equal(on.tree.get(made.id)?.anew, true, 'the way it was turned to is kept');
  const panels = screenOf(on, { ...about, open: ['Notebook'] });
  assert.doesNotMatch(panels, /begins anew/);
  assert.match(panels, /4\. assembly, goes on from above\. t0 5 → 6/);
  const page = pageOf(on);
  act(on, 'go', { piece: 4 }, [], page);
  act(on, 'step', { to: 1 }, [], page);
  const said = screenOf(on, { ...about, page });
  assert.doesNotMatch(said, /begins anew/);
  assert.match(said, /\| t0 \| {2}\| 5 \| 6 \|/);
});
