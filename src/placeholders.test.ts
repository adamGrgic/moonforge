// A newer version of a step's code that only put marked placeholders in the place of lines that stood in unsaid: which lines those are, and
// whether a learner has replaced them already (samecode.ts). And that an agent is told of the mark wherever it reads.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { AskedApp } from './ask/helper.ts';
import { told } from './ask/helper.ts';
import { Bench } from './bench.ts';
import { HOW, STANDS_IN } from './lessons.ts';
import { alreadyReplaced, MARK, placeholdersPut } from './samecode.ts';
import { screenOf } from './seen.ts';

const START = 'def add(a, b):\n    """The sum."""\n    return a\n\n\ndef scale(k, v):\n    return v\n\n\nprint(add([1], [2]))  # one\n';
const MARKED = START.replace('return a', `return [0, 0]  # ${MARK}`).replace('return v', `return [0, 0]  # ${MARK}`);
const at = (code: string, file = 'a.py') => ({ kind: 'program' as const, file, code });

test('the placeholders a newer version put are told with the lines they stand for, where that and comments are all it changed', () => {
  assert.deepEqual(placeholdersPut(at(START), at(MARKED.replace('# one', '# once'))), [
    { line: '    return a', under: '    """The sum."""' },
    { line: '    return v', under: 'def scale(k, v):' },
  ]);
  assert.equal(placeholdersPut(at(START), at(START.replace('return a', `return a  # ${MARK}`)))?.length, 1, 'a mark alone, on a line that stays');
  assert.deepEqual(placeholdersPut(at(MARKED), at(MARKED.replace('# one', '# once'))), [], 'none is new');
  for (const [file, sign] of [['a.js', '//'], ['a.c', '//'], ['a.wgsl', '//'], ['a.go', '//']] as const)
    assert.equal(placeholdersPut(at('x = 1\ny = 2\n', file), at(`x = 1\ny = 0  ${sign} ${MARK}\n`, file))?.length, 1, file);
});

test('where anything else changed, a mark went, or a text only looks like one, no placeholder is told', () => {
  const none: [string, string, string][] = [
    ['another line changed too', START, MARKED.replace('add([1]', 'add([3]')],
    ['a line more', START, `${MARKED}print(1)\n`],
    ['a mark that went, with its line changed', MARKED, START],
    ['the mark in a text over lines', START, START.replace('"""The sum."""', `"""The sum # ${MARK}\n    of two."""`)],
    ['a text that never ends', START, `${MARKED}print('a\n`],
  ];
  for (const [what, was, now] of none) assert.equal(placeholdersPut(at(was), at(now)), null, what);
});

test('a placeholder is replaced already where its line stands no more under the line it stood under', () => {
  const wrote = START.replace('return a', 'return [x + y for x, y in zip(a, b)]');
  const both = wrote.replace('    return v', '    v = [k * one for one in v]\n    return v');
  assert.equal(alreadyReplaced(at(START), at(MARKED), wrote), false, 'one of the two is there still');
  assert.equal(alreadyReplaced(at(START), at(MARKED), both), true, 'the same words at the end of what they wrote are theirs');
  assert.equal(alreadyReplaced(at(START), at(MARKED), `${START}print(3)\n`), false);
  assert.equal(alreadyReplaced(at(START), at(MARKED), both.replace(/return \[x.*/, 'return a  # why?')), false, 'a comment of theirs does not replace it');
  assert.equal(alreadyReplaced(at(START), at(START.replace('# one', '# once')), both), false, 'no placeholder was put');
  const one = 'class A:\n    def neg(self): return self\n';
  assert.equal(alreadyReplaced(at(one), at(`class A:\n    def neg(self): return 0  # ${MARK}\n`), one.replace('A:', 'B:')), false, 'on one line, it is there wherever it stands');
});

test('an agent is told of the mark as it is connected, in every screen of a lesson, and where it is told how to write one', () => {
  const app = { id: 'moonforge', project: () => 'first', role: 'A guide.', screen: () => '', listen: () => () => {}, acts: [] } as AskedApp;
  for (const own of [true, false]) assert.ok(told(app, own).includes(STANDS_IN));
  const held = new Map<string, string>();
  const bench = new Bench({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
  assert.equal(screenOf(bench, { open: [], chosen: '', where: '' }).split(STANDS_IN).length, 2, 'once');
  assert.match(STANDS_IN, /placeholder: replace this line[\s\S]*first sentence[\s\S]*never explain it as part of the lesson[\s\S]*Older cells[\s\S]*return a[\s\S]*In code you write for them\s+to finish/);
  assert.match(readFileSync(new URL('./changing.ts', import.meta.url), 'utf8'), /name: 'file',\n[^\n]*\n[^\n]*ends in "\$\{MARK\}", as a comment, and never hands back/, 'and by the act that makes a program');
  assert.match(HOW, /return \[0, 0\] {2}# placeholder: replace this line[\s\S]*Never hand back what the function was given/);
});
