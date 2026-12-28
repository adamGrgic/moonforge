import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { packed, partOf, partsIn } from './courses.mjs';
import { placeholdersIn, placeholdersOf, unwrittenIn } from './placeholders.mjs';

const MARK = '# placeholder: replace this line';
const HEAD = 'workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n\n> **Try it.** Do.\n\n';
const fence = (way, code) => `\`\`\`python ${way}\n${code}\n\`\`\`\n`;
/** A lesson of one program with its answer, and `before` it a line of its own. */
const lesson = (start, answer, before = '') => partOf(`${HEAD}${before && `${before}\n`}${fence('start a.py', start)}${fence('tests', 'check()')}${fence('answer', answer)}`, 'x.md').part.lessons[0];
const wrongOf = (...given) => placeholdersOf(lesson(...given)).wrong;

test('a function to be written that hands back what it was given is wrong, with the mark or without, and is named with its file', () => {
  const answer = 'def add(a, b):\n    return [x + y for x, y in zip(a, b)]';
  for (const line of ['return a', `return a  ${MARK}`, 'return (b)', 'return a, b', 'return (a, b)'])
    assert.match(wrongOf(`def add(a, b):\n    ${line}`, answer).join('\n'), /^a\.py begins with add handing back what it was given, "return /, line);
  for (const line of [`return [0, 0]  ${MARK}`, `return ()  ${MARK}`, `return Value(0)  ${MARK}`, 'total = 0\n    return a', 'return sorted(a)', 'return a.b', 'return "a"'])
    assert.deepEqual(wrongOf(`def add(a, b):\n    ${line}`, answer), [], line);
});

test('one that is the same in the answer, or is not in it, is nobody’s to write, and is left alone', () => {
  const real = 'def identity(x):\n    return x\n\n\n';
  assert.deepEqual(wrongOf(`${real}def lift(f):\n    return None  ${MARK}`, `${real}def lift(f):\n    return lambda all: [f(one) for one in all]`), []);
  assert.deepEqual(wrongOf(`${real}print(1)`, 'print(2)'), []);
});

test('it is found in a class, on one line, under words of its own and a comment, and with what it is given over several lines', () => {
  const found = (start, answer) => unwrittenIn(start, answer).map(({ name, stands }) => [name, stands]);
  assert.deepEqual(found('class Value:\n    def neg(self):\n        return self\n\n    def data(self):\n        return 1', 'class Value:\n    def neg(self):\n        return self.mul(-1)\n\n    def data(self):\n        return 1'), [['Value.neg', 'given']]);
  assert.deepEqual(found('def f(x): return x', 'def f(x): return x + 1'), [['f', 'given']]);
  assert.deepEqual(found('def f(x):\n    """What it does: return x."""\n    # as it is\n    return x', 'def f(x):\n    return x + 1'), [['f', 'given']]);
  assert.deepEqual(found("def f(x):\n    '''One line,\n    def g(y):\n    and another.'''\n    return x", 'def f(x):\n    return x + 1'), [['f', 'given']]);
  assert.deepEqual(found('def f(\n    x: dict[str, int],\n    *rest,\n    by=lambda a: (a, 1),\n) -> int:\n    return rest', 'def f(x):\n    return 1'), [['f', 'given']]);
  assert.deepEqual(found('def f(x):\n    return [\n        0,  # one\n        0,\n    ]', 'def f(x):\n    return [x]'), [['f', 'fixed']]);
  assert.deepEqual(found('def f(x):\n    def g(y):\n        return y\n    return g', 'def f(x):\n    def g(y):\n        return y + x\n    return g'), [['f.g', 'given']]);
});

test('a fixed value or nothing at all with no mark is counted in one line of warning, and is not wrong', () => {
  const start = ['pass', 'return', 'return 0', "return 'a (b, '", "return {'a': [None, 1e-5]}", "return '0' * 32"].map((line, at) => `def f${at}(x):\n    ${line}`).join('\n\n');
  const one = lesson(start, start.replaceAll(/\n {4}.*/g, '\n    return x + 1'));
  assert.deepEqual(placeholdersOf(one), { wrong: [], unmarked: 6 });
  const { wrong, warned } = placeholdersIn([one, one]);
  assert.deepEqual([wrong.length, warned.length], [0, 1]);
  assert.match(warned[0], /^12 functions that are to be written begin with a fixed value .* end such a line in "# placeholder: replace this line"$/);
  assert.deepEqual(placeholdersIn([lesson(`def f(x):\n    return 0  ${MARK}`, 'def f(x):\n    return x')]), { wrong: [], warned: [] });
});

test('where one placeholder of a cell has the mark, each has', () => {
  const answer = 'def f(x):\n    return x + 1\n\n\ndef g(x):\n    return x + 2';
  assert.match(wrongOf(`def f(x):\n    return 0  ${MARK}\n\n\ndef g(x):\n    return 0`, answer).join('\n'), /^a\.py marks one placeholder and not that of g, "return 0"/);
  assert.deepEqual(wrongOf(`def f(x):\n    return 0  ${MARK}\n\n\ndef g(x):\n    return 0  ${MARK}`, answer), []);
});

test('an exception names a function that is to stand as it is, with the reason, and no reader is shown it', () => {
  const [start, answer] = ['def guard(answer):\n    return answer', 'def guard(answer):\n    return None'];
  const line = '<!-- as it begins: guard, since the leak has to be seen first -->';
  const one = lesson(start, answer, line);
  assert.deepEqual(placeholdersOf(one), { wrong: [], unmarked: 0 });
  assert.equal(one.cells.join('\n'), 'Words.\n\n> **Try it.** Do.');
  const part = partOf(`${HEAD}${line}\n${fence('start a.py', start)}${fence('tests', 'check()')}${fence('answer', answer)}`, 'x.md');
  assert.doesNotMatch(JSON.stringify(packed([part])), /as it begins|the leak/);
});

test('an exception that names no function of its cell, gives no reason, or stands before no program is wrong', () => {
  const [start, answer] = ['def guard(answer):\n    return answer', 'def guard(answer):\n    return None'];
  const said = (line) => wrongOf(start, answer, line);
  assert.match(said('<!-- as it begins: gard, since it leaks -->').join('\n'), /its start has no function of that name[\s\S]*begins with guard handing back/);
  assert.match(said('<!-- as it begins: guard -->').join('\n'), /"as it begins: guard" and not why/);
  assert.match(said('<!-- as it begins guard, since it leaks. -->').join('\n'), /^$/, 'the sign after "begins" may be left out, and the line is still not shown');
  assert.throws(() => partOf(`${HEAD}${fence('start a.py', start)}\nMore words.\n<!-- as it begins: guard, since it leaks -->\n`, 'x.md'), /with no program to be written after it/);
});

test('a step that goes on is asked of its own code alone, and has its own exceptions', () => {
  const cell = (file, on, start, answer, line = '') => `${line}\n${fence(`start ${file}${on}`, start)}${fence('tests', 'check()')}${fence('answer', answer)}`;
  const first = 'def f(x):\n    return x + 1';
  const text = (line) => `${HEAD}${cell('a.py', '', `def f(x):\n    return 0  ${MARK}`, first)}\nMore.\n\n> **Then.** Do.\n${cell('b.py', ' on', 'def g(x):\n    return x', `${first}\n\n\ndef g(x):\n    return f(x)`, line)}`;
  const of = (line) => placeholdersOf(partOf(text(line), 'x.md').part.lessons[0]).wrong;
  assert.match(of('').join('\n'), /^b\.py begins with g handing back/);
  assert.deepEqual(of('\n<!-- as it begins: g, since it is seen to do nothing first -->'), []);
});

test('no lesson of the courses hands a parameter back unsaid', () => {
  const lessons = partsIn([join(import.meta.dirname, '..', 'courses')]).flatMap(({ part }) => part.lessons);
  assert.deepEqual(placeholdersIn(lessons).wrong, []);
});
