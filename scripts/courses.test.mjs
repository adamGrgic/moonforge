import { test } from 'node:test';
import assert from 'node:assert/strict';
import { packsOf } from '../src/course/packs.ts';
import { partOf } from './courses.mjs';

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
