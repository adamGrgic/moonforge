import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { changesOf } from './weak.mjs';

const fence = (head, body) => `\`\`\`${head}\n${body}\n\`\`\`\n`;
const lesson = (title, file, start, tests, answer) => `# ${title}\n\nWords.\n\n> **Try it.** Write it.\n\n${fence(`python start ${file}`, start)}${fence('python tests', tests)}${fence('python answer', answer)}\n`;
const course = (id, name, ...lessons) => `workspace: ${id} | ${name}\nproject: ${id}1 | 1 · ${name}\n\n${lessons.join('')}`;

const OLD = 'def is_old(age):\n    ...';
const OLD_ANSWER = 'def is_old(age):\n    return age >= 18';
/** Its check never asks for 18 itself, so `>` for `>=` is let through. */
const LETS = lesson('Who may come in', 'lets.py', OLD, "check('a child', lambda: is_old(10), False)\ncheck('a man of 40', lambda: is_old(40), True)", OLD_ANSWER);
const CATCHES = lesson('Who may come in', 'catches.py', OLD, "check('at 17', lambda: is_old(17), False)\ncheck('at 18', lambda: is_old(18), True)", OLD_ANSWER);
/** All that could be changed is in a string, in a remark, or in what it begins with. */
const GIVEN = 'LEAST = 1 + 1\ndef within(n):\n    return n < LEAST and not n < 0';
const NONE = lesson('What is said', 'none.py', `${GIVEN}  # 1 < 2`, "check('it is said', lambda: 'not' in SAID, True)", `${GIVEN}  # 0 < 1 and more\nSAID = f'''0 < 1 and\nnot min(1, 2) + 1'''  # 1 + 1`);

/** What the new way prints of these files, without its last line, which says the time. */
function weakly(files, ...more) {
  const folder = mkdtempSync(join(tmpdir(), 'weak-'));
  try {
    for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text);
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(import.meta.dirname, 'courses.mjs'), 'weak', folder, ...more], { encoding: 'utf8' });
    assert.equal(status, 0, stderr);
    const lines = stdout.trimEnd().split('\n');
    assert.match(lines.pop(), /^It took [\d.]+ s, 2 at a time\.$/);
    return lines.join('\n');
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
const tried = (start, answer, id = 'a-lesson') => changesOf({ id, start, answer });

test('a change that a check lets through is named, with its line before and after, and one that is caught is only counted', () => {
  const said = weakly({ '1.md': course('lets', 'Lets', LETS), '2.md': course('catches', 'Catches', CATCHES) });
  assert.match(said, /^lets1-lets, line 2 of its answer, bound:\n {2}- return age >= 18\n {2}\+ return age > 18\n/);
  assert.doesNotMatch(said, /catches1-catches/);
  assert.match(said, /^lets \| Lets: 1 programs, 3 changes tried, 2 called right$/m);
  assert.match(said, /^catches \| Catches: 1 programs, 3 changes tried, 0 called right$/m);
});

test('what is in a string, in a remark or in the program it begins with is never changed', () => {
  const [, answer] = /python answer\n([\s\S]*?)\n```/.exec(NONE);
  assert.deepEqual(tried(`${GIVEN}  # 1 < 2`, answer).map(({ kind, before }) => [kind, before.slice(0, 4)]), [['left out', 'SAID']], 'the line itself can be left out, and nothing in it is changed');
  assert.match(weakly({ '1.md': course('none', 'None', NONE) }), /^none \| None: 1 programs, 1 changes tried, 0 called right$/m);
});

test('the same run twice gives the same list, and --only takes the lessons whose id has those words', () => {
  const files = { '1.md': course('all', 'All of them', LETS, CATCHES, NONE) };
  const once = weakly(files);
  assert.equal(weakly(files), once);
  assert.match(weakly(files, '--only', 'none'), /^All: 1 programs, 1 changes tried, 0 called right$/m);
});

test('each kind of mistake is made in one place, and the answer is otherwise as it was', () => {
  const made = (line) => new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].flatMap((id) => tried('', line, id)).map(({ kind, after }) => `${kind}: ${after}`));
  const has = (line, ...wanted) => wanted.forEach((one) => assert.ok(made(line).has(one), `${one} is not among ${[...made(line)].join('; ')}`));
  has('x = a <= b', 'bound: x = a < b', 'left out: (left out)');
  has('x += a - 1', 'sign: x -= a - 1', 'sign: x += a + 1', 'number: x += a - 0', 'number: x += a - 2');
  has('x = a and not b', 'logic: x = a or not b', 'not: x = a and b');
  has('x = a not in b', 'not: x = a in b');
  has('x = min(a, key=f)', 'least: x = max(a, key=f)');
  has('x = f(a, g(b, 2), *c)', 'order: x = f(g(b, 2), a, *c)', 'order: x = f(a, g(2, b), *c)');
});

test('what is sure to break or to mean the same is not tried, and no program has more than six changes', () => {
  const kinds = (code) => tried('', code).map(({ kind }) => kind);
  assert.deepEqual(kinds('import os'), []);
  assert.deepEqual(kinds('def f(a, b):\n    """Says 1 < 2."""'), []);
  assert.deepEqual(kinds("x = 'a' + b"), ['left out']);
  assert.ok(!kinds('x = min(a, b)').includes('order'));
  assert.equal(kinds('x = f(1, 2) + 3 < 4 and not 5 - 6 > min(7, 8)').length, 6);
});

const LISTS = '@group(0) @binding(0) var<storage, read_write> out: array<u32, 4>;\n@group(0) @binding(1) var<storage, read_write> two: array<u32, 4>;\n';
test('an answer in WGSL is changed in its own ways, in its //! lines too, and never in a remark or in what it begins with', () => {
  const made = (line) => new Set(['a', 'b', 'c', 'd', 'e', 'f'].flatMap((id) => changesOf({ id, start: LISTS, answer: LISTS + line, file: 'a.wgsl' }, 99)).map(({ kind, after }) => `${kind}: ${after}`));
  const has = (line, ...wanted) => wanted.forEach((one) => assert.ok(made(line).has(one), `${one} is not among ${[...made(line)].join('; ')}`));
  has('if (a < b && c == d) { }', 'bound: if (a <= b && c == d) { }', 'logic: if (a < b || c == d) { }', 'equal: if (a < b && c != d) { }');
  has('out[id.x] = f(a, 4u);', 'seat: out[id.y] = f(a, 4u);', 'name: two[id.x] = f(a, 4u);', 'order: out[id.x] = f(4u, a);', 'number: out[id.x] = f(a, 5u);', 'left out: (left out)');
  has('let x = 0.3 - y;', 'number: let x = 0.45 - y;', 'sign: let x = 0.3 + y;');
  has('atomicMin(&a, b);', 'least: atomicMax(&a, b);');
  has('//! a = 7', 'number: //! a = 8', 'number: //! a = 6');
  assert.deepEqual([...made('// 1 < 2')], []);
  assert.ok(![...made('let x = a;')].some((one) => one.startsWith('left out')), 'nothing runs without a name that is used');
});

test('a change that a check of WGSL lets through is named as one of Python is, and --most says how many are tried', () => {
  const small = (threads) => {
    const start = `//! run main ${threads}\n//! show out\n//! out = 4 * 0\n@group(0) @binding(0) var<storage, read_write> out: array<u32, 4>;\n@compute @workgroup_size(1)\nfn main(@builtin(global_invocation_id) id: vec3u) {\n}`;
    const answer = start.replace(/\}$/, '  if (id.x < 2u) { out[id.x] = 7u; }\n}');
    return `# Small\n\nWords.\n\n> **Try it.** Write it.\n\n${fence('wgsl start small.wgsl', start)}${fence('expect', 'out: 7 7 0 0')}${fence('wgsl answer', answer)}\n`;
  };
  // With two threads there is none that `<=` would let in.
  const said = weakly({ '1.md': course('lets', 'Lets', small(2)), '2.md': course('catches', 'Catches', small(4)) }, '--most', '99');
  assert.match(said, /^lets1-small, line 7 of its answer, bound:\n {2}- if \(id\.x < 2u\).*\n {2}\+ if \(id\.x <= 2u\)/m);
  assert.match(said, /^catches \| Catches: 1 programs, \d+ changes tried, 0 called right$/m);
});
