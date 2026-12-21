import { test } from 'node:test';
import assert from 'node:assert/strict';
import { packsOf } from '../src/course/packs.ts';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { partOf, partsIn, standsIn } from './courses.mjs';

test('a course is read from its Markdown, and a lesson of it keeps the code that is only words', () => {
  const { workspace, part } = partOf('workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n```python\nshown\n```\n> **Try it.** Do.\n```python start a_b.py\n# not a title\nx = 1\n```\n```python tests\ncheck("x", x, 2)\n```\n```done\nWell.\n```\n```python answer\nx = 2\n```\n', 'x.md');
  assert.deepEqual([workspace, part.id], [{ id: 'w', name: 'W' }, 'w1']);
  const [one] = part.lessons;
  assert.deepEqual([one.id, one.title, one.file, one.start, one.done, one.answer], ['w1-a-b', '01 · First', 'a_b.py', '# not a title\nx = 1', 'Well.', 'x = 2']);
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
