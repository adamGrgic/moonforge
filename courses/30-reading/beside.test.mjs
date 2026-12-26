// The programs of this course beside the JavaScript ones they were turned from (moonforge-150), as each begins and with its answer.
//
//   node --test courses/30-reading/beside.test.mjs
//
// The old ones are read from git, at the last commit that had them. The suite does not run this file: it is for whoever reads the turning.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { partOf } from '../../scripts/courses.mjs';
import { answerOf, joined, readOutput } from '../../src/program.ts';

const OLD = 'c8eff85';
const FILES = ['01-twenty.md', '02-true.md', '03-small.md', '04-alone.md'];
const here = new URL('.', import.meta.url);

const outOf = (program, args, input) => {
  const { error, status, stdout, stderr } = spawnSync(program, args, { cwd: here, input, encoding: 'utf8' });
  assert.equal(error, undefined, `${program} is not here`);
  return { stage: 'run', output: stdout, errors: stderr, exit: status, ms: 0, stopped: null };
};
const run = (lab, code) => outOf(...(lab.file.endsWith('.py') ? ['python3', ['-']] : [process.execPath, ['-']]), code);
const before = (file) => {
  const { output, exit, errors } = outOf('git', ['show', `${OLD}:courses/30-reading/${file}`]);
  assert.equal(exit, 0, errors);
  return output;
};
/** Every judged program of a course, a lesson's first and the steps after it. */
const programsOf = (read) => FILES.flatMap((file) => partOf(read(file), file).part.lessons.flatMap((one) => [one, ...one.steps]));
const olds = programsOf(before);
const news = programsOf((file) => readFileSync(new URL(file, here), 'utf8'));
const named = (id) => news.find((one) => one.id === id);

/** The lines Python writes in another way, old and new: a whole number of a list has its point, and null is None. No other line differs. */
const WRITTEN = {
  'reading2-formula-py': [
    ['i = 1   y1 = 2   ŷ1 = 2.4', 'i = 1   y1 = 2.0   ŷ1 = 2.4'],
    ['i = 4   y4 = 4   ŷ4 = 4.9', 'i = 4   y4 = 4.0   ŷ4 = 4.9'],
  ],
  'reading2-formula-py--s-back': [['Of 9, 3.6, 3.5, 3.8, 3.7 the loop gives 3.65', 'Of 9.0, 3.6, 3.5, 3.8, 3.7 the loop gives 3.65']],
  'reading2-cost-py': [5, 2, 1, 0.1].map((one) => [`Within ${one} thousandths of a second: null`, `Within ${one} thousandths of a second: None`]),
};

test('there are as many programs as there were, each with the old id and its ending', () => {
  assert.equal(news.length, 16);
  assert.deepEqual(news.map((one) => one.id), olds.map((one) => (one.id.includes('--s-') ? one.id.replace('--s-', '-py--s-') : `${one.id}-py`)));
  assert.deepEqual(news.map((one) => one.file), olds.map((one) => one.file.replace(/\.js$/, '.py')));
});

for (const [at, now] of news.entries()) {
  const old = olds[at];
  for (const way of ['start', 'answer'])
    test(`${now.id} prints what the old one did, ${way === 'start' ? 'as it begins' : 'with its answer'}`, () => {
      const [was, is] = [run(old, old[way]), run(now, now[way])];
      assert.deepEqual([was.exit, is.exit], [0, 0], was.errors + is.errors);
      const [one, other] = [readOutput(was.output), readOutput(is.output)];
      const lines = one.words.split('\n').map((line) => WRITTEN[now.id]?.find(([from]) => from === line)?.[1] ?? line);
      assert.deepEqual(other.words.split('\n'), lines);
      assert.deepEqual(other.drawings, one.drawings);
    });
}

/** The one check that says more than it did, and what it said. */
const SAID = new Map([['it reads no number past the last, and none at a place below 0: y₁ is y[0], and yₙ is y[n - 1]', 'it reads no number past the last: yₙ is y[n - 1]']]);
test('each program passes, as it begins, the checks the old one passed, and none that it did not', (t) => {
  for (const [at, now] of news.entries()) {
    const cases = (lab) => readOutput(run(lab, joined(lab.start, lab)).output).cases.map(({ ok, says }) => ({ ok, says: says.replace(/(\. It gave .*|\. Not yet\.)$/, '') }));
    const was = cases(olds[at]);
    const all = cases(now).map(({ ok, says }) => ({ ok, says: SAID.get(says) ?? says }));
    const kept = all.filter(({ says }) => was.some((one) => one.says === says));
    const added = all.filter((one) => !kept.includes(one));
    const passed = (some) => `${some.filter((one) => one.ok).length} of ${some.length}`;
    t.diagnostic(`${now.id}: ${passed(was)} before; ${passed(kept)} of the same now${added.length ? `, and ${passed(added)} added` : ''}`);
    assert.deepEqual(kept, was, now.id);
  }
});

/** A mistake, put into the answer, and the words of the check that must refuse it. */
const MISTAKES = [
  ['reading1-abstract-py', "points = 6.9", "points = '6.9'", 'points: wanted as a number'],
  ['reading1-figure-py', 'return [score - floor for score in scores]', 'return [(score - floor) // 1 for score in scores]', 'from 70'],
  ['reading1-figure-py', 'return [score - floor for score in scores]', 'for at in range(len(scores)):\n        scores[at] -= floor\n    return scores', 'the scores stay as they were'],
  ['reading1-cross-py', '>', '>=', 'level is not above'],
  ['reading1-cross-py', 'return None', 'return sizes[-1]', 'never above'],
  ['reading1-table-py', 'other != name', 'other is not name', 'names are compared with =='],
  ['reading1-table-py', ' if other != name', '', 'the best of the others on Birds'],
  ['reading2-baseline-py', 'return max(ours) - max(theirs)', 'ours.sort()\n    return ours[-1] - max(theirs)', 'the scores of Lantern stay'],
  ['reading2-baseline-py', 'return max(ours) - max(theirs)', 'theirs.sort()\n    return max(ours) - theirs[-1]', 'and so do those of Plain'],
  ['reading2-runs-py', '/ len', '// len', 'a mean that is no round number'],
  ['reading2-runs-py--s-pairs', 'if one > other', 'if one >= other', 'a level pair counts for neither'],
  ['reading2-formula-py', 'y[i] - y_hat[i]', 'y[i - 1] - y_hat[i - 1]', 'it reads no number past the last'],
  ['reading2-formula-py', 'total / n', 'total // n', 'the six parcels'],
  ['reading2-formula-py', 'range(n)', 'range(1, n)', 'the first pair'],
  ['reading2-formula-py', 'range(n)', 'range(n - 1)', 'the last pair'],
  ['reading2-shown-py', 'return sorted(numbers, reverse=True)[:k]', 'numbers.sort(reverse=True)\n    return numbers[:k]', 'the list it was given stays'],
  ['reading2-cost-py', 'best = None\n', 'best = None\n    methods.sort(key=lambda one: -one["score"])\n', 'and so does the list of the four'],
  ['reading2-cost-py', "one['time'] <= deadline", "one['time'] < deadline", 'a time equal to the deadline'],
  ['reading3-claim-py', '(first + second) / 2 > 0', '(first + second) // 2 > 0', 'two looks above 0'],
  ['reading3-claim-py', 'return (first + second) / 2 > 0', 'return 1 if (first + second) / 2 > 0 else 0', 'lantern answers True or False'],
  ['reading3-claim-py', 'first = clip(thing', "thing['looks'][0] = first = clip(thing", 'the looks stay as they were'],
  ['reading3-away-py', '        first = clip(first)', "        thing['looks'][0] = first = clip(first)", 'the looks stay as they were'],
  ['reading3-away-py', 'return (first + second) / 2 > 0', 'return int((first + second) / 2 > 0)', 'lantern answers True or False'],
  ['reading3-away-py--s-seeds', ') / len(differences)', ') // len(differences)', 'the clipping over twenty seeds'],
  ['reading3-away-py--s-seeds', 'difference < 0', 'difference <= 0', 'level is not behind'],
  ['reading3-wild-py', 'roll < 0.1', 'roll <= 0.1', 'a roll of 0.1 or more'],
  ['reading4-second-py', 'honest = round(mean, 2)', "honest = '-0.1'", 'the gap: wanted as a number'],
];
for (const [id, right, wrong, words] of MISTAKES)
  test(`${id} refuses "${wrong.replace(/\s+/g, ' ')}": ${words}`, () => {
    const lab = named(id);
    assert.ok(lab.answer.includes(right), 'the mistake is put somewhere');
    const came = run(lab, joined(lab.answer.replaceAll(right, wrong), lab));
    assert.equal(came.exit, 0, came.errors);
    const refused = readOutput(came.output).cases.filter((one) => !one.ok).map((one) => one.says);
    assert.ok(refused.some((says) => says.startsWith(words)), `refused: ${refused.join(' | ') || 'nothing'}`);
    assert.ok(refused.every((says) => !says.includes('TypeError')), refused.join(' | '));
  });

test('a function with no return is told what it gave, wherever the program gets as far as its checks', () => {
  const nothing = { 'reading1-cross-py': 'def first_ahead(sizes, ours, theirs):', 'reading2-runs-py--s-pairs': 'def ahead(ours, theirs):', 'reading2-cost-py': 'def pick(methods, deadline):', 'reading3-claim-py': 'def lantern(thing):', 'reading3-away-py': 'def lantern(thing, parts):' };
  for (const [id, head] of Object.entries(nothing)) {
    const lab = named(id);
    const says = answerOf(lab, run(lab, joined(lab.answer.replace(head, `${head}\n    return None`), lab))).says;
    assert.match(says, /It gave None/, id);
  }
});

test('in "The abstract in one sentence" each blank is told what is wrong with it, and none is told the answer', () => {
  const lab = named('reading1-abstract-py');
  const told = (method, baseline, points, tasks) => {
    const code = lab.start.replace("method = '?'", `method = ${method}`).replace("baseline = '?'", `baseline = ${baseline}`).replace('points = 0', `points = ${points}`).replace('tasks = 0', `tasks = ${tasks}`);
    return readOutput(run(lab, joined(code, lab)).output).cases.map((one) => `${one.ok ? 'ok' : 'no'} ${one.says}`);
  };
  assert.deepEqual(told("'Plain'", "'Lantern'", "'6.9'", '0'), [
    'no method: the name of what is new. Not yet.',
    'no baseline: the name of what it is measured beside. Not yet.',
    'no points: wanted as a number, so with no quotes round it. Not yet.',
    'no tasks: on how many tasks it was tried. Not yet.',
  ]);
  assert.deepEqual(told("'?'", "'Plain'", '5000', "'3'"), ['no method: the name of what is new. Not yet.', 'ok baseline: the name of what it is measured beside', 'no points: by how much it is better. Not yet.', 'no tasks: wanted as a number, so with no quotes round it. Not yet.']);
  assert.deepEqual(told("'Lantern'", "'Plain'", '6.9', '3').map((one) => one.slice(0, 3)), ['ok ', 'ok ', 'ok ', 'ok ']);
  assert.deepEqual(lab.start.split('\n').filter((line) => line.startsWith('#') && line.length > 80), [], 'no comment of the start is cut off at the right of its cell');
});
