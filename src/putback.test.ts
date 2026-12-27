// A step that goes on from the one above, put back: it is as it began, with the learner's code there as it is now, by the person's command
// and by the agent's act, in a part that is open and in one that is not. The lesson here is the test's own.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { Act, Asked, Done, Outcome } from './ask/helper.ts';
import { Bench } from './bench.ts';
import { changesOn, takenBack } from './changing.ts';
import type { Taught } from './course/packs.ts';
import { packsOf } from './course/packs.ts';
import { lineOf } from './dropping.ts';
import type { Part } from './places.ts';
import { keptIn, Places, shipped, treeIn } from './places.ts';
import { DONE, doneIn, markDone, RIGHT, unmarkRight } from './progress.ts';
import { backSaid } from './steps.ts';
import type { Component } from './tree.ts';
import { SETS, teach } from './tree.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
const FILES = ['one.py', 'two.py', 'three.py', 'four.py'];
const TESTS = "check('x', 1, 1)";
const START = 'def one():\n    pass';
const MINE = 'def one():\n    return 1  # mine';
const OWN = 'def two():\n    pass';
const TWO = `${MINE}\n\n\ndef two():\n    return one() + 1  # mine too`;
const passed = { right: true, says: 'Every check passed.' };

/** A course of two parts, `<id>a` with a lesson of four steps and `<id>b` with one of one. The second step goes on from the first with code
 *  of its own, the third from the second with none, and the fourth begins anew. The part with the lesson is open, or the other is. */
function course(id: string, open = true, { free = true, presses = true } = {}) {
  const [part, lesson] = [`${id}a`, `${id}a-sum`];
  const steps = [
    { id: `${lesson}--s-two`, file: 'two.py', start: OWN, tests: TESTS, on: true },
    { id: `${lesson}--s-three`, file: 'three.py', start: '', tests: TESTS, on: true },
    { id: `${lesson}--s-four`, file: 'four.py', start: 'four = 0', tests: TESTS },
  ];
  const words = FILES.map((one) => `Words of ${one}.\n\n\`\`\`file\n${one}\n\`\`\``).join('\n\n');
  const packs = packsOf([
    {
      id: `${id}c`,
      name: 'Course',
      parts: [
        { id: part, name: '1 · Steps', lessons: [{ id: lesson, title: '1 · Sum', lesson: words, file: 'one.py', start: START, tests: TESTS, steps }] },
        { id: `${id}b`, name: '2 · Other', lessons: [{ id: `${id}b-other`, title: '1 · Other', lesson: 'Words.', file: 'other.py', start: 'other = 0', tests: TESTS }] },
      ],
    },
  ]);
  for (const one of packs[0]!.parts) SETS[one.id] = one.lessons as Taught[];
  teach([], true);
  const kept = store();
  const places = new Places(kept, packs, { known: true });
  const benchOf = (one: Part) => new Bench(keptIn(kept, one.id), one.begins, { ships: shipped(one) });
  const theirs = places.partOf(part)!;
  places.goTo(open ? part : `${id}b`);
  const bench = benchOf(places.part);
  /** The bench the learner works in the lesson with: the one that is open, or one of the part as it was open before. */
  const learner = open ? bench : benchOf(theirs);
  const [one, two, three, four] = [lesson, ...steps.map((each) => each.id)] as [string, string, string, string];
  learner.open(one);
  const right = (file: string, text: string) => {
    learner.open(file);
    learner.write(file, text);
    learner.said(passed, { file, text });
  };
  const treeOf = (each: Part) => (each.id === places.part.id ? bench.tree : treeIn(kept, each));
  const read = (file: string) => treeOf(theirs).words(file);
  const done = (each: Part, words: Component) => doneIn(kept.read(DONE)).has(lineOf(each.id, words.id));
  const undo: (() => void)[] = [];
  const asked: { title: string; says: string; older: string; newer: string }[] = [];
  const acts: Act[] = changesOn({
    places,
    treeOf,
    bench,
    ask: { sure: async () => presses, change: async (offer) => (asked.push(offer), presses) },
    // As the page undoes it, by whether the part is open (main.tsx).
    wrote: (each, file, was, wrote) => void undo.push(() => void (each.id === places.part.id ? bench.takeBack(file, was, wrote) : takenBack(treeOf(each), file, was, wrote))),
    undone: () => {},
    free: () => free,
    done,
    made: () => {},
    tidy: async () => null,
  });
  /** The agent puts a file back. */
  const fresh = (file: string): Outcome => acts.find((each) => each.name === 'fresh')!.run({ act: 'fresh', id: file }, { project: part, open });
  /** The person does, as the command does. Answers what the notice says of it, and Undo. */
  const command = (file: string): { says: string; undo: () => void } | null => {
    const back = bench.backOf(file, bench.tree, (words) => done(places.part, words));
    if (!back) return null;
    const was = bench.codeOf(file);
    bench.write(file, back.text);
    return { says: backSaid(back), undo: () => void bench.takeBack(file, was, back.text) };
  };
  return { kept, part: theirs, lesson, bench, learner, right, read, fresh, command, undo, asked, one, two, three, four };
}

test('a step with code of its own is put back as the learner’s code above with its own after it, as it was when it first opened, and Undo has their text again', () => {
  const { right, read, command, one, two } = course('pa');
  right(one, MINE);
  const began = read(two);
  assert.equal(began, `${MINE}\n\n\n${OWN}`);
  for (const mess of ['a mess', '', `${began}\nmore`]) {
    right(two, mess);
    const back = command(two)!;
    assert.deepEqual([read(two), back.says], [began, 'as it began, with your code from the step above']);
    back.undo();
    assert.equal(read(two), mess, 'word for word');
  }
});

test('a step with no code of its own is put back as the learner’s code above, and is not left empty; so is the third, whose step above goes on too', () => {
  const { right, read, command, one, two, three } = course('pb');
  right(one, MINE);
  right(two, TWO);
  assert.equal(read(three), TWO);
  right(three, 'a mess');
  const back = command(three)!;
  assert.deepEqual([read(three), back.says], [TWO, 'as it began, with your code from the step above']);
  back.undo();
  assert.equal(read(three), 'a mess');
});

test('the code above is taken as it is now, also where it was changed since the step began', () => {
  const { right, read, command, learner, one, two } = course('pc');
  right(one, MINE);
  const now = MINE.replace('1', '2');
  learner.write(one, now);
  command(two)!;
  assert.equal(read(two), `${now}\n\n\n${OWN}`);
  assert.equal(read(one), now, 'and the step above is not touched');
});

test('what is written after a step was put back stays as that is undone', () => {
  const { right, read, command, learner, one, two } = course('pd');
  right(one, MINE);
  learner.write(two, `mine = 0\n${read(two)}`);
  const back = command(two)!;
  learner.write(two, `${read(two)}\nsince = 1`);
  back.undo();
  assert.equal(read(two), `mine = 0\n${MINE}\n\n\n${OWN}\nsince = 1`);
});

test('a first step, a step that begins anew and a file of their own are put back as they came, and Undo has their text again', () => {
  const { right, read, command, bench, one, four } = course('pe');
  right(one, MINE);
  const own = bench.tree.add('program', 'mine.py', bench.tree.get(one)!.in, { text: 'x = 1' }).id;
  for (const [file, came] of [[one, START], [four, 'four = 0'], [own, '']] as const) {
    bench.write(file, 'a mess');
    const back = command(file)!;
    assert.deepEqual([read(file), back.says], [came, 'as it came']);
    back.undo();
    assert.equal(read(file), 'a mess');
  }
});

test('where nothing in the step above is the learner’s, it goes back to what it came with, and nobody is given an answer', () => {
  const { kept, part, right, read, command, learner, lesson, one, two, three } = course('pf');
  // Done, as in a lesson of before its steps came: none of its steps waits.
  markDone(kept, lineOf(part.id, `l-${lesson}`));
  learner.write(three, 'a mess');
  assert.deepEqual([command(three)!.says, read(three)], ['as it came', ''], 'the step above is not begun');
  right(one, MINE);
  for (const nothing of [START, '', '\n']) {
    learner.write(one, nothing);
    learner.write(two, 'a mess');
    assert.deepEqual([command(two)!.says, read(two)], ['as it came', OWN]);
  }
});

test('a step that is folded and waits for the one above is left as it is, by the command and by the act', () => {
  const { kept, part, right, read, command, fresh, bench, undo, one, two } = course('pg');
  right(one, MINE);
  right(two, 'a mess');
  // What shipped of the step above changed since, so that it is to be answered again.
  unmarkRight(keptIn(kept, part.id), one);
  assert.ok(bench.waiting.has(two));
  assert.equal(command(two), null);
  assert.equal(fresh(two), 'two.py waits for the step above to be right, and is left as it is until then.');
  assert.deepEqual([read(two), undo.length], ['a mess', 0]);
});

for (const open of [true, false]) {
  const where = open ? 'the part that is open' : 'a part that is not open';
  const id = open ? 'po' : 'pn';

  test(`the agent’s act puts a step of ${where} back as it began, with the code above as it is now, and Undo has their text again`, () => {
    const { right, read, fresh, undo, learner, one, two, three } = course(`${id}1`, open);
    right(one, MINE);
    right(two, TWO);
    learner.write(three, 'a mess');
    assert.deepEqual(fresh(three), { done: 'Putting three.py back as it began, with their code from the step above, is in, and they can undo it.' });
    assert.equal(read(three), TWO);
    undo.pop()!();
    assert.equal(read(three), 'a mess');
    learner.write(one, `${MINE}\n# changed`);
    assert.ok((fresh(two) as Done).done);
    assert.equal(read(two), `${MINE}\n# changed\n\n\n${OWN}`);
    assert.equal(fresh(two), 'two.py is as it began, with their code from the step above already.');
    undo.pop()!();
    assert.equal(read(two), TWO);
  });

  test(`the agent’s act puts any other file of ${where} back as it came, and Undo has their text again`, () => {
    const { right, read, fresh, undo, one, four } = course(`${id}2`, open);
    right(one, MINE);
    right(four, 'a mess');
    for (const [file, name, mine, came] of [[one, 'one.py', MINE, START], [four, 'four.py', 'a mess', 'four = 0']] as const) {
      assert.deepEqual(fresh(file), { done: `Putting ${name} back as it came is in, and they can undo it.` });
      assert.equal(read(file), came);
      undo.pop()!();
      assert.equal(read(file), mine);
    }
  });

  test(`where the agent asks first in ${where}, the person is shown the text they will get, and gets it once they press`, async () => {
    const { right, read, fresh, undo, asked, one, two } = course(`${id}3`, open, { free: false });
    right(one, MINE);
    right(two, 'a mess');
    const came = fresh(two) as Asked;
    const text = `${MINE}\n\n\n${OWN}`;
    assert.deepEqual(asked, [{ title: 'Put two.py back as it began?', says: 'The agent asks to put it back as it began, with your code from the step above. What you wrote in it goes, and you can undo it after.', older: 'a mess', newer: text, does: 'Put it back' }]);
    assert.equal(read(two), 'a mess', 'nothing before they press');
    assert.deepEqual(await came.then, { done: 'They pressed Put it back.' });
    assert.equal(read(two), text);
    undo.pop()!();
    assert.equal(read(two), 'a mess');
  });
}

test('a step put back as it came in a part that is not open is not begun over again as the part is opened, and what was there is among its runs', () => {
  const { kept, part, read, fresh, undo, one, two } = course('ph', false);
  // Right with nothing of theirs above, and no run noted of the step: written by the agent in a part that was not open.
  keptIn(kept, part.id).write(RIGHT, JSON.stringify([one]));
  treeIn(kept, part).write(two, 'a mess');
  assert.ok((fresh(two) as Done).done);
  const bench = new Bench(keptIn(kept, part.id), part.begins, { ships: true });
  bench.open(one);
  assert.deepEqual([read(two), bench.runs.of(two).map((each) => each.code)], [OWN, ['a mess']]);
  undo.pop()!();
  assert.equal(read(two), 'a mess');
});

test('Undo in a part that is not open takes nothing out where the same place was written since, and says so to whoever asked', () => {
  const { kept, part, right, read, fresh, one, two } = course('pi', false);
  right(one, MINE);
  right(two, 'a mess');
  fresh(two);
  const wrote = read(two);
  treeIn(kept, part).write(two, 'all new');
  assert.equal(takenBack(treeIn(kept, part), two, 'a mess', wrote), false);
  assert.equal(read(two), 'all new');
});
