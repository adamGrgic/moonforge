import { test } from 'node:test';
import assert from 'node:assert/strict';
import { packsOf, standsOf } from '../src/course/packs.ts';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GIVEN } from '../src/places.ts';
import { namesWrong, packed, partOf, partsIn, standsIn } from './courses.mjs';

test('a course is read from its Markdown, and a lesson of it keeps the code that is only words', () => {
  const { workspace, part } = partOf('workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n```python\nshown\n```\n> **Try it.** Do.\n```python start a_b.py\n# not a title\nx = 1\n```\n```python tests\ncheck("x", x, 2)\n```\n```done\nWell.\n```\n```python answer\nx = 2\n```\n', 'x.md');
  assert.deepEqual([workspace, part.id], [{ id: 'w', name: 'W' }, 'w1']);
  const [one] = part.lessons;
  assert.deepEqual([one.id, one.title, one.file, one.start, one.done, one.answer], ['w1-a-b', '1 · First', 'a_b.py', '# not a title\nx = 1', 'Well.', 'x = 2']);
  assert.match(one.lesson, /```python\nshown\n```/);
  const [pack] = packsOf([{ ...workspace, parts: [part, { id: 'No Id', name: 'x', lessons: [] }] }]);
  assert.deepEqual(pack?.parts.map((each) => [each.id, each.lessons.length]), [['w1', 1]]);
  assert.deepEqual(packsOf({}), []);
});

test('a course that is not whole says which file and what is missing', () => {
  assert.throws(() => partOf('project: a | A\n', 'x.md'), /x\.md: no line "workspace: id \| Name"/);
  assert.throws(() => partOf('workspace: w | W\nproject: w1 | One\n\n# First\nWords.\n', 'x.md'), /has no program/);
  assert.throws(() => partOf('workspace: w | W\nproject: w1 | One\n\n# First\n```python start a.py\nx\n', 'x.md'), /does not end/);
});

test('courses come in the order of their numbers, and a folder of stands is read when it is named by itself', () => {
  const at = mkdtempSync(join(tmpdir(), 'courses-'));
  try {
    const part = (folder, file, id) => (mkdirSync(join(at, folder), { recursive: true }), writeFileSync(join(at, folder, file), `workspace: ${id} | ${id}\nproject: ${id}1 | One\n\n# First\n> **Try it.** Do.\n\`\`\`python start ${id}.py\nx = 1\n\`\`\`\n`));
    for (const [folder, id] of [['10-ten', 'ten'], ['2-two', 'two'], ['1-one', 'one']]) part(folder, '01-a.md', id);
    part('1-one', '10-b.md', 'one');
    part('1-one', '2-c.md', 'one');
    mkdirSync(join(at, 'stands'));
    writeFileSync(join(at, 'stands', 'xy.json'), '{"as": "py", "says": "here"}');
    writeFileSync(join(at, 'stands', 'xy.head'), '');
    const folders = ['10-ten', '2-two', '1-one', 'stands'].map((one) => join(at, one));
    assert.deepEqual(partsIn(folders).map(({ workspace }) => workspace.id), ['one', 'one', 'one', 'two', 'ten']);
    assert.deepEqual(Object.keys(standsIn(folders)), ['xy']);
    assert.deepEqual(Object.keys(standsIn([at])), ['xy']);
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
});

test('a course says the workspace it is in where it is one of its own, and the app is given it', () => {
  const { in: space } = partOf('workspace: road | Road\nproject: nv1 | 1 · One\nin: road | Road to it\n\n# First\nin: nothing\n> **Try it.** Do.\n```python start a.py\nx\n```\n', 'x.md');
  assert.deepEqual(space, { id: 'road', name: 'Road to it' });
  assert.equal(partOf('workspace: w | W\nproject: w1 | One\n\n# First\nin: here | Here\n```python start a.py\nx\n```\n', 'x.md').in, undefined, 'a line of the lesson is not its head');
  assert.throws(() => partOf('workspace: w | W\nproject: w1 | One\nin: No Id | x\n\n# First\n```python start a.py\nx\n```\n', 'x.md'), /No Id is no id/);
  const [pack] = packsOf([{ id: 'road', name: 'Road', in: space, parts: [] }, { id: 'w', name: 'W', in: { id: 'Bad Id', name: 'x' }, parts: [] }]);
  assert.deepEqual(pack.in, space);
  assert.equal(packsOf([{ id: 'w', name: 'W', in: { id: 'Bad Id', name: 'x' }, parts: [] }])[0].in, undefined);
});

test('a lesson’s id is its part and the name of its file, and one whose file is renamed says the id it had, which it keeps', () => {
  const head = 'workspace: w | W\nproject: w1 | One\n\n';
  const [was] = partOf(`${head}# First\n> **Try it.** Do.\n\`\`\`python start pairs.py\nx\n\`\`\`\n`, 'x.md').part.lessons;
  const [now] = partOf(`${head}# First, renamed\n> **Try it.** Do.\n\`\`\`python start two_sums.py id=w1-pairs\nx\n\`\`\`\n`, 'x.md').part.lessons;
  assert.deepEqual([was.id, now.id, now.file, 'fixed' in now], ['w1-pairs', 'w1-pairs', 'two_sums.py', false]);
  assert.throws(() => partOf(`${head}# First\n\`\`\`python start a.py id=Not.One\nx\n\`\`\`\n`, 'x.md'), /says id=Not\.One/);
});

test('every name of every course that comes with the app keeps the convention', () => {
  const folders = readdirSync(join(import.meta.dirname, '..', 'courses')).map((one) => join(import.meta.dirname, '..', 'courses', one));
  assert.deepEqual(namesWrong(partsIn(folders), GIVEN), []);
});

test('every closing sentence of every course is one line that is whole when it is drawn, a link allowed and no tag, and no check’s name has code marks, for it is shown as it stands', () => {
  const folders = readdirSync(join(import.meta.dirname, '..', 'courses')).map((one) => join(import.meta.dirname, '..', 'courses', one));
  const lessons = partsIn(folders).flatMap(({ part }) => part.lessons);
  const closing = lessons.filter((one) => one.done !== undefined);
  assert.ok(closing.some((one) => one.done.includes('`')));
  for (const { id, done } of closing) {
    assert.ok(done, `${id} closes with nothing`);
    // A link is drawn as one, and only to an address a page may follow; a tag would be shown as text, so none is written.
    const words = done.replace(/`[^`]+`/g, 'code').replace(/\*\*[^*]+\*\*/g, 'strong').replace(/\[[^\]]+\]\([^)]+\)/g, 'link');
    assert.doesNotMatch(words, /`|\*\*|<[a-z/!]|^([-+*>|]|#+|\d+[.)])\s/i, `${id} has a mark that is not closed, a tag, or begins as a list, a heading or a quote does`);
  }
  for (const { id, tests = '' } of lessons) for (const [, , name] of tests.matchAll(/\bcheck\(\s*f?(['"])((?:\\.|(?!\1).)*)\1/g)) assert.doesNotMatch(name, /`|\*\*\S+\*\*/, `${id}: a check called ${name}`);
});

test('a course that breaks the convention is named, each name with what is wrong with it', () => {
  const lesson = (title) => `# ${title}\n> **Try it.** Do.\n\`\`\`python start ${title.length}.py\nx = 1\n\`\`\`\n`;
  const part = (course, id, name, ...titles) => ({ ...partOf(`workspace: w | ${course}\nproject: ${id} | ${name}\n\n${titles.map(lesson).join('')}`, `${id}.md`) });
  const wrong = namesWrong([
    part('Machine Learning', 'a1', '01 · Lists', 'BeginnerLessons', '3 · Loops', 'Sorting (revised)'),
    part('Machine Learning', 'a2', 'Graphs', 'graphs'),
    part('Machine Learning', 'a3', '4 · Trees', 'Trees'),
  ]);
  assert.deepEqual(wrong, [
    'a1.md: "Machine Learning" has a capital on every word: only its first word and names have one',
    'a1.md: "01 · Lists" is numbered as "01 ·": write it "1 · Lists"',
    'a1.md: "BeginnerLessons" writes "BeginnerLessons" as one word in code style: write it in words, "Beginner lessons"',
    'a1.md: "3 · Loops" has a number of its own: a lesson is numbered by its place in its part, so its title has none',
    'a1.md: "Sorting (revised)" says what state it is in ("(revised)"): that belongs in its history or a note',
    'a2.md: "Graphs" has no number: the parts of a course are numbered, "1 · Title"',
    'a2.md: "graphs" begins with a small letter',
    'a2.md: "Graphs" has no number, and the others beside it have: a series is numbered all through, or not at all',
    'a3.md: "4 · Trees" is numbered 4 and stands 3rd',
  ]);
  assert.deepEqual(namesWrong([part('GPUs', 'gpu3', '3 · Computing', 'Kernels')], { w: ['1 · One', '2 · Two'] }), [], 'a course goes on from the parts the app gives it');
});

test('a course that joins a project is one part of it, after its own and those the app gives it, and its parts are folders in it', () => {
  const lesson = (title, file) => `# ${title}\n> **Try it.** Do.\n\`\`\`python start ${file}.py\nx = 1\n\`\`\`\n`;
  const part = (course, name, id, partName, joins, ...titles) => partOf(`workspace: ${course} | ${name}\nproject: ${id} | ${partName}\n${joins ? `joins: ${joins}\n` : ''}\n${titles.map((one, at) => lesson(one, `${id}${at}`)).join('')}`, `${id}.md`);
  const packs = packed(
    [
      part('prob', 'Probability', 'prob1', '1 · Chance', null, 'Coins'),
      part('info', 'Information theory', 'info1', '1 · Surprise', 'prob | Probability', 'Bits'),
      part('ml', 'Probability for ML', 'ml1', '1 · Drawing', 'prob | Probability', 'Draw', 'Again'),
      part('ml', 'Probability for ML', 'ml2', '2 · Given', 'prob | Probability', 'Hats'),
      part('talk', 'Talking to a model', 'talk1', '1 · In and out', 'ai | Building with AI', 'Words'),
      part('asm', 'Numbers on a machine', 'num1', '1 · Whole numbers', 'learning | Assembly', 'Bits that count'),
    ],
    { learning: ['1 · Add up with a loop', '2 · A list in memory'] },
  );
  assert.deepEqual(packs.map((one) => [one.id, one.name, one.parts.map((each) => [each.id, each.name, each.was])]), [
    ['prob', 'Probability', [['prob1', '1 · Chance', undefined], ['info', '2 · Information theory', ['info1']], ['ml', '3 · Probability for ML', ['ml1', 'ml2']]]],
    ['ai', 'Building with AI', [['talk', '1 · Talking to a model', ['talk1']]]],
    ['learning', 'Assembly', [['asm', '3 · Numbers on a machine', ['num1']]]],
  ]);
  const [, info, ml] = packs[0].parts;
  assert.deepEqual(info.lessons.map((one) => [one.id, one.title, one.group]), [['info1-info10', '1 · Bits', undefined]], 'a course of one part is one part holding its lessons');
  assert.deepEqual(ml.lessons.map((one) => [one.id, one.group?.name]), [['ml1-ml10', '1 · Drawing'], ['ml1-ml11', '1 · Drawing'], ['ml2-ml20', '2 · Given']], 'one of several holds its parts as numbered folders, in their order, with the lessons’ ids as they were');
  assert.equal(packsOf(packs)[0].parts[2].was.join(), 'ml1,ml2');
  assert.equal(packsOf(packs)[0].parts[2].lessons[2].group.id, 'ml2');
  assert.throws(() => packed([part('info', 'Information theory', 'info1', '1 · Surprise', 'prob | Probability', 'Bits'), part('prob', 'Probability', 'prob1', '1 · Chance', null, 'Coins')]), /Information theory joins Probability and comes before it/);
  assert.throws(() => packed([part('prob', 'Probability', 'prob1', '1 · Chance', null, 'Coins'), part('info', 'Information theory', 'info1', '1 · Surprise', 'prob | Chance and more', 'Bits')]), /joins prob as "Chance and more", and it is called Probability/);
  assert.throws(() => packed([part('ml', 'M', 'ml1', '1 · A', 'prob | P', 'A'), part('ml', 'M', 'ml2', '2 · B', 'nn | N', 'B')]), /do not all say the same "joins:"/);
  assert.throws(() => partOf('workspace: w | W\nproject: w1 | 1 · One\nin: x | X\njoins: y | Y\n\n# First\n```python start a.py\nx\n```\n', 'x.md'), /both "in:" and "joins:"/);
});

test('the courses that ship come to fifteen projects of Learning, in their order', () => {
  const packs = packed(partsIn([join(import.meta.dirname, '..', 'courses')]), GIVEN).filter((one) => !one.in);
  assert.deepEqual(packs.map((one) => one.name), ['GPUs', 'Data structures and algorithms', 'System design', 'Machine learning', 'Neural networks', 'Language models', 'Reinforcement learning', 'LLVM', 'CUDA', 'Linear algebra', 'Probability and statistics', 'Calculus and optimisation', 'Assembly', 'Building with AI', 'Running models']);
});

test('every lesson that ships is packed with its words, and the app reads every one of them, those of a joined course too', () => {
  const folder = join(import.meta.dirname, '..', 'courses');
  // The languages a stand teaches the app first, as the app reads them before the courses.
  standsOf(standsIn([folder]));
  const packs = packed(partsIn([folder]), GIVEN);
  const read = packsOf(packs);
  for (const pack of packs)
    for (const part of pack.parts) {
      for (const one of part.lessons) assert.ok(one.lesson.trim().length > 40, `${pack.id}/${part.id}/${one.id} has no words`);
      const got = read.find((each) => each.id === pack.id)?.parts.find((each) => each.id === part.id)?.lessons ?? [];
      assert.equal(got.length, part.lessons.length, `${pack.id}/${part.id}: the app reads ${got.length} of its ${part.lessons.length} lessons`);
    }
});
