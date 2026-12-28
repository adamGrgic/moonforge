// The lines that say what a program is run with belong to the lesson, and all else in it to the learner: through updates, in a part of one's
// own, between two windows, and where an answer is refused. The lessons here are the tests' own, in WGSL and in LLVM's language, and what
// runs them only plays a card and an interpreter, by the same lines.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { partsIn } from '../scripts/courses.mjs';
import { Bench } from './bench.ts';
import { moveIn } from './changing.ts';
import { planOf } from './compute.ts';
import type { Pack, Taught } from './course/packs.ts';
import { packsOf } from './course/packs.ts';
import { digestOf } from './earlier.ts';
import type { ProgramLab } from './labs.ts';
import { keptIn, Places, treeIn } from './places.ts';
import type { Came } from './program.ts';
import { answerOf, speak, STOPPED } from './program.ts';
import { RIGHT, rightIn } from './progress.ts';
import { relined, unlike } from './runlines.ts';
import { quiet, served } from './standin.ts';
import { SETS, teach, Tree } from './tree.ts';

speak('ll', { id: 'llvm-ir', name: 'LLVM', colours: 'ir' });

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
const came = (output: string): Came => ({ stage: 'run', output, errors: '', exit: 0, ms: 1, stopped: null });

/** Twice each number, in WGSL: the lines it is run with, and what is below them. */
const wgsl = (a: string, body = '  b[id.x] = 0;', more = '') => `//! a = ${a}
//! b = 4 * 0
//! run main 1
//! show b
${more}@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> b: array<u32>;
@compute @workgroup_size(4)
fn main(@builtin(global_invocation_id) id: vec3u) {
${body}
}
`;
const DOUBLE = '  b[id.x] = a[id.x] * 2;';
/** How many numbers are above a limit, in LLVM's language. */
const above = (runs: readonly string[], body = '  ret i32 0') => `${runs.map((one) => `; run ${one}\n`).join('')}
define i32 @above(ptr %list, i32 %n, i32 %limit) {
entry:
${body}
}
`;
const COUNTS = '  ; it counts\n  ret i32 %counted';
/** The step before it, which it goes on from. */
const least = (run: string, body = '  ret i32 0') => `; run ${run}\n\ndefine i32 @least(ptr %list, i32 %n) {\nentry:\n${body}\n}\n`;

/** A card that is played: it doubles where the program says so. */
const card = (code: string): Came => {
  const { fills } = planOf(code);
  return came(`b: ${fills.get('a')!.map((one) => (code.includes(DOUBLE) ? one * 2 : 0)).join(' ')}\n`);
};
/** An interpreter that is played, by every line it is run with. */
const interpreter = (code: string): Came =>
  came([...code.matchAll(/^\s*; run (above|least)\(\[(.*?)\], \d+(?:, (\d+))?\)$/gm)].map(([line, name, list, limit]) => {
    const all = list!.split(', ').map(Number);
    const gives = name === 'least' ? (code.includes('%smallest') ? Math.min(...all) : 0) : code.includes(COUNTS) ? all.filter((one) => one > Number(limit)).length : 0;
    return `${line.trim().slice('; run '.length)} = ${gives}\n`;
  }).join(''));

const lab = (id: string, file: string, start: string, expect: string[], more: Partial<ProgramLab> = {}): ProgramLab => ({ kind: 'program', id, title: '1 · A', lesson: 'Words.', file, start, expect, ...more });
const ships = (part: string, ...labs: ProgramLab[]) => {
  SETS[part] = labs;
  teach([], true);
};
/** Whoever has a part open, with what plays the card and the interpreter. */
const benchOf = (kept: Kept, part: string, open: string): Bench => {
  const bench = new Bench(kept, part, { ships: true });
  bench.programs.here = { wgsl: (code) => Promise.resolve(card(code)), 'llvm-ir': (code) => Promise.resolve(interpreter(code)) };
  bench.open(open);
  return bench;
};
const checks = async (bench: Bench) => {
  const { lab: judge, code } = bench;
  const text = bench.codeOf(code!.id);
  return bench.said(answerOf(judge as ProgramLab, (await bench.runProgram(true))!), { file: code!.id, text });
};

/** The two kinds of program: how one ships with its first numbers, with others, and with other code too, and what each has to print. */
const KINDS = [
  { file: 'a.wgsl', one: (body?: string) => wgsl('1 2 3 4', body), two: (body?: string) => wgsl('2 3 4 5', body), three: (body?: string) => wgsl('5 6 7 8', body), other: wgsl('2 3 4 5', '  b[id.x] = 1;'), otherOld: wgsl('1 2 3 4', '  b[id.x] = 1;'), half: '  let twice = 2u; // my own', right: DOUBLE, prints: [['b: 2 4 6 8'], ['b: 4 6 8 10'], ['b: 10 12 14 16']], line: '//! a = 1 2 3 4', last: '//! show b', mine: '//! a = 1 2 3 9', extra: '//! bars b' },
  {
    file: 'a.ll',
    one: (body?: string) => above(['above([3, 9], 2, 5)', 'above([1, 2], 2, 5)'], body),
    two: (body?: string) => above(['above([3, 9], 2, 5)', 'above([1, 2], 2, 5)', 'above([5, 8], 2, 5)'], body),
    three: (body?: string) => above(['above([3, 9], 2, 5)', 'above([5, 8], 2, 5)'], body),
    other: above(['above([3, 9], 2, 5)', 'above([1, 2], 2, 5)', 'above([5, 8], 2, 5)'], '  ret i32 1'),
    otherOld: above(['above([3, 9], 2, 5)', 'above([1, 2], 2, 5)'], '  ret i32 1'),
    half: '  %my = add i32 0, 0 ; my own\n  ret i32 %my',
    right: COUNTS,
    prints: [['above([3, 9], 2, 5) = 1', 'above([1, 2], 2, 5) = 0'], ['above([3, 9], 2, 5) = 1', 'above([1, 2], 2, 5) = 0', 'above([5, 8], 2, 5) = 1'], ['above([3, 9], 2, 5) = 1', 'above([5, 8], 2, 5) = 1']],
    line: '; run above([3, 9], 2, 5)',
    last: '; run above([1, 2], 2, 5)',
    mine: '; run above([3, 7], 2, 5)',
    extra: '; run above([7], 1, 5)',
  },
] as const;

for (const [n, kind] of KINDS.entries()) {
  const { file } = kind;
  const [ONE, TWO, THREE] = kind.prints.map((one) => [...one]) as [string[], string[], string[]];

  test(`${file}: a program half written has the new lines after an update of them alone, all else letter for letter, and nothing to settle`, () => {
    const [part, id] = [`ra${n}`, `ra${n}-a`];
    ships(part, lab(id, file, kind.one(), ONE));
    const kept = store();
    const mine = `${kind.one(kind.half)}\n// at the end  \n\n`;
    new Tree(kept, part, true).write(id, mine);
    ships(part, lab(id, file, kind.two(), TWO));
    const tree = new Tree(kept, part, true);
    assert.equal(tree.words(id), `${kind.two(kind.half)}\n// at the end  \n\n`);
    assert.deepEqual([tree.update(id), tree.markOf(tree.get(`f-${id}`)!)], [[], null]);
    // Two updates, one after the other, and one that is passed over.
    ships(part, lab(id, file, kind.three(), THREE));
    assert.equal(new Tree(kept, part, true).words(id), `${kind.three(kind.half)}\n// at the end  \n\n`);
    // Settled, what they put back themselves is theirs.
    new Tree(kept, part, true).write(id, mine);
    assert.equal(new Tree(kept, part, true).words(id), mine);
  });

  test(`${file}: the right answer, saved before the update, is right after it, and keeps its mark`, async () => {
    const [part, id] = [`rb${n}`, `rb${n}-a`];
    ships(part, lab(id, file, kind.one(), ONE));
    const kept = store();
    const first = benchOf(kept, part, id);
    first.write(id, kind.one(kind.right));
    assert.equal((await checks(first)).right, true);
    ships(part, lab(id, file, kind.two(), TWO));
    const bench = benchOf(kept, part, id);
    assert.deepEqual([...rightIn(kept.read(RIGHT))], [id]);
    assert.deepEqual([(await checks(bench)).says, bench.update], ['It does what was asked.', []]);
  });

  test(`${file}: a step has the new lines too, and one whose update waited already, for them alone or for other code with them`, () => {
    const [part, id, step] = [`rc${n}`, `rc${n}-a`, `rc${n}-a--s-b`];
    const lesson = (start: string) => lab(id, `first.${file.slice(2)}`, 'x', ['x'], { steps: [lab(step, file, start, ['x'])] });
    ships(part, lesson(kind.one()));
    const kept = store();
    new Tree(kept, part, true).write(step, kind.one(kind.half));
    const taken = kept.read('moonforge.taken')!;
    ships(part, lesson(kind.two()));
    const now = new Tree(kept, part, true);
    assert.deepEqual([now.words(step), now.update(id)], [kind.two(kind.half), []]);

    // As an app before this left it: the newer version noted, theirs weighed against the older one, and the line that an update is there.
    const waited = (start: string) => {
      const before = JSON.parse(taken) as { lessons: Record<string, { steps: { code: string; was?: string }[] }> };
      Object.assign(before.lessons[id]!.steps[0]!, { code: start, was: kind.one() });
      kept.write('moonforge.taken', JSON.stringify(before));
      kept.write(`moonforge.code.${step}`, kind.one(kind.half));
      ships(part, lesson(start));
      return new Tree(kept, part, true);
    };
    const alone = waited(kind.two());
    assert.deepEqual([alone.words(step), alone.update(id)], [kind.two(kind.half), []]);
    const more = waited(kind.other);
    assert.equal(more.words(step), kind.two(kind.half));
    assert.deepEqual(more.update(id).map((one) => [one.mine, one.theirs]), [[kind.two(kind.half), kind.other]], 'the rest waits');
  });

  test(`${file}: where an update changed other code too the lines are taken and the rest waits, until it is settled either way`, () => {
    const [part, id] = [`rd${n}`, `rd${n}-a`];
    const kept = store();
    const begin = () => {
      kept.write('moonforge.taken', '');
      kept.write(`moonforge.code.${id}`, kind.one(kind.half));
      ships(part, lab(id, file, kind.one(), ONE));
      void new Tree(kept, part, true);
      ships(part, lab(id, file, kind.other, TWO));
      return benchOf(kept, part, id);
    };
    const bench = begin();
    assert.deepEqual(bench.update, [{ field: 'code', mine: kind.two(kind.half), theirs: kind.other }]);
    assert.equal(new Tree(kept, part, true).markOf(bench.tree.get(`f-${id}`)!), 'update', 'also at the next start');
    const back = bench.settleUpdate(true)!;
    assert.deepEqual([bench.codeOf(id), bench.update], [kind.other, []]);
    back();
    assert.deepEqual([bench.codeOf(id), bench.update.length], [kind.two(kind.half), 1], 'Undo puts back what they had, with the update');
    bench.settleUpdate(false);
    assert.deepEqual([new Tree(kept, part, true).words(id), new Tree(kept, part, true).update(id)], [kind.two(kind.half), []]);
    // An update of other code alone waits as it did, and touches nothing.
    ships(part, lab(id, file, kind.one(), ONE));
    kept.write('moonforge.taken', '');
    kept.write(`moonforge.code.${id}`, kind.one(kind.half));
    void new Tree(kept, part, true);
    ships(part, lab(id, file, kind.otherOld, ONE));
    const tree = new Tree(kept, part, true);
    assert.deepEqual([tree.words(id), tree.update(id).length], [kind.one(kind.half), 1]);
  });

  test(`${file}: a line of these that the learner changed, took out or added keeps theirs as it is, the update waits, and a refusal says why`, async () => {
    const id = `re${n}-a`;
    const right = kind.one(kind.right);
    const cases: [string, string, RegExp][] = [
      ['changed', right.replace(kind.line, kind.mine), new RegExp(`line 1 is “${kind.mine.replace(/[[\]().]/g, '\\$&')}”, and the lesson has “`)],
      ['taken out', right.replace(`${kind.last}\n`, ''), /: line 1 is “.*”, and the lesson has “.*”\.$|: “.*” is not there\.$/],
      ['added', `${kind.extra}\n${right}`, /: line [12] is “.*”, and the lesson has “.*”\.$/],
    ];
    for (const [what, mine, why] of cases) {
      ships(`re${n}`, lab(id, file, kind.one(), ONE));
      const kept = store();
      new Tree(kept, `re${n}`, true).write(id, mine);
      ships(`re${n}`, lab(id, file, kind.two(), TWO));
      const bench = benchOf(kept, `re${n}`, id);
      assert.deepEqual([bench.codeOf(id), bench.update.length], [mine, 1], what);
      const answer = await checks(bench);
      assert.equal(answer.right, false, what);
      assert.match(answer.says, /^It should print “.*”, and does not yet\. The lines that say what it is run with are not the lesson’s: /, what);
      assert.match(answer.says, why, what);
    }
    // With no update at all: a number changed to try something, and forgotten.
    ships(`re${n}`, lab(id, file, kind.one(), ONE));
    const bench = benchOf(store(), `re${n}`, id);
    bench.write(id, right.replace(kind.line, kind.mine).replace(kind.right, kind.half));
    assert.ok((await checks(bench)).says.endsWith(`line 1 is “${kind.mine}”, and the lesson has “${kind.line}”.`));
  });

  test(`${file}: what the learner wrote round the lines stays, and a line that looks like one further down is not touched`, () => {
    const [part, id] = [`rf${n}`, `rf${n}-a`];
    ships(part, lab(id, file, kind.one(), ONE));
    const kept = store();
    const comment = file === 'a.ll' ? ';' : '//';
    const theirs = (code: string) => `${comment} my note\n${code.replaceAll('\n', '\r\n')}${kind.line}\n  ${kind.line}  \n`;
    new Tree(kept, part, true).write(id, theirs(kind.one(kind.half)));
    ships(part, lab(id, file, kind.two(), TWO));
    const tree = new Tree(kept, part, true);
    assert.deepEqual([tree.words(id), tree.update(id)], [theirs(kind.two(kind.half)), []]);
  });

  test(`${file}: in a part of one's own a program written in has the new lines where they are known to have shipped, once`, () => {
    const [part, id] = [`rg${n}`, `rg${n}-a`];
    const version = (starts: string[], known = true): Pack[] => {
      const ever = { titles: ['A'], files: [file], words: [digestOf('Words.')], code: starts.map(digestOf), steps: {}, names: [] };
      const packs = packsOf([{ id: `${part}c`, name: 'Course', parts: [{ id: part, name: '1 · Part', lessons: [{ ...lab(id, file, starts.at(-1)!, ONE), ...(known ? { ever } : {}) }] }] }]);
      SETS[part] = packs[0]!.parts[0]!.lessons as Taught[];
      teach([], true);
      return packs;
    };
    /** Somebody who moved the lesson to a part of their own with an app that noted nothing of it, and had written in it. */
    const moved = (mine: string) => {
      const kept = store();
      const places = new Places(kept, version([kind.one()]), { known: true });
      const own = places.addPart('Mine', places.ownerOf(part).id, false);
      const did = moveIn((one) => treeIn(kept, one), places.partOf(part)!, [`f-${id}`], own, null);
      assert.ok(typeof did !== 'string');
      keptIn(kept, own.id).write('moonforge.taken', '');
      treeIn(kept, own).write(id, mine);
      return { tree: () => treeIn(kept, own), starts: (starts: string[], known?: boolean) => void new Places(kept, version(starts, known), { known: true }) };
    };
    const one = moved(kind.one(kind.half));
    one.starts([kind.one(), kind.two()]);
    assert.equal(one.tree().words(id), kind.two(kind.half));
    // Put back by hand, they are theirs, until the lines change again.
    one.tree().write(id, kind.one(kind.half));
    one.starts([kind.one(), kind.two()]);
    assert.equal(one.tree().words(id), kind.one(kind.half));
    // Lines the learner changed, other code changed with them, and a lesson of which nothing is known: all stays.
    const mine = moved(kind.one(kind.half).replace(kind.line, kind.mine));
    mine.starts([kind.one(), kind.two()]);
    assert.equal(mine.tree().words(id), kind.one(kind.half).replace(kind.line, kind.mine));
    const other = moved(kind.one(kind.half));
    other.starts([kind.one(), kind.other]);
    assert.equal(other.tree().words(id), kind.one(kind.half));
    const unknown = moved(kind.one(kind.half));
    unknown.starts([kind.one(), kind.two()], false);
    assert.equal(unknown.tree().words(id), kind.one(kind.half));
  });

  test(`${file}: in a part of one's own a lesson nobody wrote in comes whole to what ships, also from a version before the last one with its lines`, () => {
    const [part, id] = [`rk${n}`, `rk${n}-a`];
    // Three versions: the code below the lines changed first, and then the lines. The new lines in the first are a text that never shipped.
    const [first, second, third] = [`${kind.one().trimEnd()}\n\n${file === 'a.ll' ? ';' : '//'} as it was at first\n`, kind.one(), kind.two()];
    const ever = { titles: ['A'], files: [file], words: [digestOf('Words.')], code: [first, second].map(digestOf), steps: {}, names: [] };
    const version = (lesson: string, start: string): Pack[] => {
      const packs = packsOf([{ id: `${part}c`, name: 'Course', parts: [{ id: part, name: '1 · Part', lessons: [{ ...lab(id, file, start, ONE), lesson, ever }] }] }]);
      SETS[part] = packs[0]!.parts[0]!.lessons as Taught[];
      teach([], true);
      return packs;
    };
    const kept = store();
    const places = new Places(kept, version('Words.', first), { known: true });
    const own = places.addPart('Mine', places.ownerOf(part).id, false);
    assert.ok(typeof moveIn((one) => treeIn(kept, one), places.partOf(part)!, [`f-${id}`], own, null) !== 'string');
    keptIn(kept, own.id).write('moonforge.taken', '');
    new Places(kept, version('Newer words.', third), { known: true });
    const tree = treeIn(kept, own);
    assert.deepEqual([tree.words(`l-${id}`), tree.words(id), tree.update(id)], ['Newer words.', third, []]);
  });

  test(`${file}: an update taken in one window while the other has the program open loses nothing that is typed there`, async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const [part, id] = [`rh${n}`, `rh${n}-a`];
    ships(part, lab(id, file, kind.one(), ONE));
    const around = served();
    const open = new Bench(keptIn(around.window(), part), part, { ships: true });
    open.write(id, kind.one(kind.half));
    await quiet();
    ships(part, lab(id, file, kind.two(), TWO));
    // Typed below the lines as the other window starts with the update, and neither has heard of the other.
    const typed = (code: string) => `${code}// typed meanwhile\n`;
    const next = new Bench(keptIn(around.window(), part), part, { ships: true });
    open.write(id, typed(kind.one(kind.half)));
    await quiet();
    assert.deepEqual([open.codeOf(id), next.codeOf(id)], [typed(kind.two(kind.half)), typed(kind.two(kind.half))]);
    assert.deepEqual([open.draftsOf(id), next.draftsOf(id)], [[], []]);
    await quiet();
  });
}

test('a step that goes on has its own new lines, below the learner’s program from the step above, and those of that program where they changed', () => {
  const [part, id, step] = ['ri', 'ri-a', 'ri-a--s-above'];
  const lesson = (run: string, runs: string[]) => lab(id, 'least.ll', least(run), ['x'], { steps: [lab(step, 'above.ll', above(runs), ['x'], { on: true })] });
  const OLD = ['above([3, 9], 2, 5)'];
  const NEW = ['above([3, 9], 2, 5)', 'above([5, 8], 2, 5)'];
  const begun = (run: string, runs: string[], joint = '\n\n\n') => `${least(run, '  ret i32 %smallest').trimEnd()}${joint}${above(runs, '  ret i32 7')}`;
  const kept = store();
  const updated = (mine: string, run: string, runs: string[]) => {
    kept.write('moonforge.taken', '');
    ships(part, lesson('least([3, 9], 2)', OLD));
    new Tree(kept, part, true).write(step, mine);
    ships(part, lesson(run, runs));
    const tree = new Tree(kept, part, true);
    return [tree.words(step), tree.update(id).length];
  };
  assert.deepEqual(updated(begun('least([3, 9], 2)', OLD), 'least([3, 9], 2)', NEW), [begun('least([3, 9], 2)', NEW), 0]);
  assert.deepEqual(updated(begun('least([3, 9], 2)', OLD), 'least([4, 9], 2)', NEW), [begun('least([4, 9], 2)', NEW), 0]);
  assert.deepEqual(updated(begun('least([3, 9], 2)', OLD), 'least([4, 9], 2)', OLD), [begun('least([4, 9], 2)', OLD), 0], 'where the step itself did not change');
  assert.deepEqual(updated(begun('least([1, 1], 2)', OLD), 'least([4, 9], 2)', NEW), [begun('least([1, 1], 2)', NEW), 0], 'the line they changed above is theirs');
  assert.deepEqual(updated(begun('least([1, 1], 2)', OLD, '\n'), 'least([3, 9], 2)', NEW), [begun('least([1, 1], 2)', OLD, '\n'), 1], 'a line further down that may be their own is not touched');
  assert.equal(unlike('ll', above(NEW), begun('least([1, 1], 2)', NEW), true), null, 'what stands above is not held to the lesson');
  assert.match(unlike('ll', above(NEW), begun('least([1, 1], 2)', OLD), true)!, /“; run above\(\[5, 8\], 2, 5\)” is not there/);
});

test('a step kept from when it shipped with the answer above it is not given another step’s lines', () => {
  const whole = `${least('least([3, 9], 2)').trimEnd()}\n\n\n${above(['above([3, 9], 2, 5)'])}`;
  assert.equal(relined('ll', { was: whole, now: above(['above([5, 8], 2, 5)']) }, `${whole}; mine\n`, [{ was: 'x', now: 'x' }]), null);
});

test('a refusal says nothing of the lines where they are the lesson’s, where the answer is right, and where it was stopped by hand', () => {
  const judge = lab('x', 'a.wgsl', wgsl('1 2 3 4'), ['b: 2 4 6 8']);
  assert.equal(unlike('wgsl', wgsl('1 2 3 4'), wgsl('1  2 3 4', DOUBLE).replace('//! a', '  //! a')), null, 'how many spaces there are says nothing');
  assert.equal(answerOf(judge, { ...came('b: 2 4 6 8\n'), unlike: 'Why.' }).says, 'It does what was asked.');
  assert.equal(answerOf(judge, { ...came('b: 0\n'), unlike: 'Why.' }).says, 'It should print “b: 2 4 6 8”, and does not yet. Why.');
  assert.doesNotMatch(answerOf(judge, { ...came(''), stopped: STOPPED, unlike: 'Why.' }).says, /Why/);
  assert.match(unlike('wgsl', wgsl('1 2 3 4'), wgsl('1 2 3 4').replace('//! run main 1\n//! show b', '//! show b\n//! run main 1'))!, /line 3, “\/\/! show b”, stands where the lesson has “\/\/! run main 1”/);
  assert.equal(unlike('py', '#! a = 1', '#! a = 2'), null, 'no other language has such lines');
});

test('the lines are found in every lesson of the courses that is run by them, and they are those that what runs it reads', () => {
  const reads = { wgsl: /^\s*\/\/!/, ll: /^\s*;\s*run\s+@?[\w.]+\(.*\)\s*$/ };
  assert.match(readFileSync(new URL('../courses/stands/ll.head', import.meta.url), 'utf8'), /re\.match\(r'\\s\*;\\s\*run\\s\+@\?\(\[\\w\.\]\+\)\\\(\(\.\*\)\\\)\\s\*\$', whole\)/, 'as the interpreter of LLVM’s language reads them');
  const all = (partsIn(['courses/0-gpus', 'courses/7-llvm']) as { part: { lessons: { file: string; start: string; steps: { file: string; start: string; own?: string }[] }[] } }[]).flatMap(({ part }) => part.lessons.flatMap((one) => [one, ...one.steps.map((step) => ({ ...step, start: step.own ?? step.start }))]));
  let found = 0;
  for (const { file, start } of all) {
    const ending = file.split('.').at(-1) as keyof typeof reads;
    if (!reads[ending]) continue;
    const at = start.split('\n').findIndex((line) => reads[ending].test(line));
    assert.ok(at >= 0, `${file} says what it is run with`);
    // One of its lines another, as an update has it: it is taken, and nothing else is left.
    const now = start.split('\n').map((line, n) => (n === at ? `${line.replace(/\)?$/, '')} 1${ending === 'll' ? ')' : ''}` : line)).join('\n');
    assert.deepEqual(relined(ending, { was: start, now }, `${start}mine`), { mine: `${now}mine`, base: now }, file);
    found += 1;
  }
  assert.ok(found > 50, `${found}`);
});
