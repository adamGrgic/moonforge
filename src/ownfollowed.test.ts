// A lesson that ships is brought up to what ships in a part of the person's own too, where nothing in it is theirs, and is followed there
// from then on (docs/decisions/0040). The lessons and the parts here are the tests' own, made with the moves the app makes them with.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { moveIn, partsFrom } from './changing.ts';
import type { Pack, Taught } from './course/packs.ts';
import { packsOf } from './course/packs.ts';
import { lineOf } from './dropping.ts';
import type { Earlier } from './earlier.ts';
import { digestOf } from './earlier.ts';
import { LABS } from './labs.ts';
import type { Part } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { againOf, DONE, doneIn, markDone, markRight, RIGHT, rightIn } from './progress.ts';
import type { Tree } from './tree.ts';
import { SETS, teach } from './tree.ts';

interface Shelf extends Kept {
  held: Map<string, string>;
}
const store = (held = new Map<string, string>()): Shelf => ({ held, read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
interface Step {
  id: string;
  file: string;
  start: string;
  tests: string;
}
interface Said {
  id: string;
  title: string;
  lesson: string;
  file: string;
  start: string;
  tests: string;
  steps: Step[];
  was?: string;
  earlier?: Earlier;
  ever?: Earlier;
}
const LETTERS = ['a', 'b', 'c'];
/** The words of a lesson, which give each of its files its place. */
const words = (files: readonly string[], version: string) => files.map((one) => `Words of ${one}${version}.\n\n\`\`\`file\n${one}\n\`\`\``).join('\n\n');
/** A course's three lessons as a version of it ships them: a file each, and one for each of `steps`. */
const py = (part: string, version = '', steps: readonly string[] = ['two']): Said[] =>
  LETTERS.map((one, at) => {
    const id = `${part}-${one}`;
    return { id, title: `${at + 1} · ${one.toUpperCase()}`, lesson: words(['one.py', ...steps.map((step) => `${step}.py`)], version), file: 'one.py', start: `# ${id}${version}`, tests: 'check()', steps: steps.map((step) => ({ id: `${id}--s-${step}`, file: `${step}.py`, start: `# ${step} of ${id}${version}`, tests: 'check()' })) };
  });
/** All that these versions of one lesson shipped with, as the packer has it from the history. */
const everOf = (all: readonly Said[]): Earlier => ({
  titles: all.map((one) => one.title.replace(/^\d+ · /, '')),
  files: all.map((one) => one.file),
  words: all.map((one) => digestOf(one.lesson)),
  code: all.map((one) => digestOf(one.start)),
  steps: Object.fromEntries(all.flatMap((one) => one.steps.map((step) => [step.id.slice(one.id.length + 2), all.flatMap((each) => each.steps.filter(({ id }) => id === step.id).map(({ start }) => digestOf(start)))]))),
  names: all.flatMap((one) => one.steps.map((step) => step.file)),
});
/** The last of these versions, with what all of them shipped with. */
const last = (...versions: readonly Said[][]): Said[] => versions.at(-1)!.map((one, at) => ({ ...one, ever: everOf(versions.map((each) => each[at]!)) }));
/** A version of one course ships, and the app starts with it. */
const ships = (part: string, lessons: readonly Said[]): Pack[] => {
  const packs = packsOf([{ id: `${part}c`, name: 'Course', parts: [{ id: part, name: '1 · Part', lessons }] }]);
  SETS[part] = packs[0]!.parts[0]!.lessons as Taught[];
  teach([], true);
  return packs;
};
const starts = (kept: Kept, packs: Pack[]) => new Places(kept, packs, { known: true });
const treesOf = (kept: Kept) => (part: Part): Tree => treeIn(kept, part);
const folders = (tree: Tree, from: string | null = null): string[] => tree.children(from).filter((one) => one.kind === 'folder').map((one) => one.id);
const top = (tree: Tree): string[] => tree.children(null).filter((one) => one.kind !== 'conversation').map((one) => one.id);
const inside = (tree: Tree, folder: string): string[] => tree.children(folder).map((one) => one.id);
const f = (part: string, ...lessons: string[]) => lessons.map((one) => `f-${part}-${one}`);
const moves = (did: (() => void) | string): (() => void) => (typeof did === 'string' ? assert.fail(did) : did);
/** The lessons in a part as an app before this moved them there: it wrote down nothing of what was taken of them. */
const movedBefore = (kept: Kept, part: Part) => keptIn(kept, part.id).write('moonforge.taken', '');
/** All that is kept of a lesson in a part: each text, run and draft, and its lines in the tree. */
const written = (kept: Shelf, part: Part, lesson: string) => [[...kept.held].filter(([key]) => key.startsWith(`moonforge.p.${part.id}.`) && key.includes(`.${lesson}`)), treeIn(kept, part).all.filter((one) => one.id.includes(lesson) || one.in === `f-${lesson}`)];
/** What a lesson reads as: its words, its code, and each step's by its file's name. */
const reads = (tree: Tree, lesson: string) => [tree.words(`l-${lesson}`), tree.words(lesson), ...tree.all.filter((one) => one.id.startsWith(`${lesson}--`)).map((one) => `${one.name}: ${tree.words(one.id)}`)];
/** The same of a lesson as it ships. */
const said = (one: Said) => [one.lesson, one.start, ...one.steps.map((step) => `${step.file}: ${step.start}`)];

/** Somebody who moved all three lessons of a course to a part of their own, in the order c, a, b, and then did `first`. `since` says that
 *  they moved them with this app, and not with one before it. */
const mine = (part: string, first: (on: { kept: Shelf; places: Places; own: Part; tree: () => Tree }) => void = () => {}, { since = false, version = py(part) } = {}) => {
  const kept = store();
  const places = starts(kept, ships(part, version));
  const own = places.addPart('Mine', places.ownerOf(part).id, false);
  moves(moveIn(treesOf(kept), places.partOf(part)!, f(part, 'c', 'a', 'b'), own, null));
  const tree = () => treeIn(kept, own);
  if (!since) movedBefore(kept, own);
  first({ kept, places, own, tree });
  /** The app starts with the last of these versions, which came one after another from the one they moved. */
  const update = (...versions: Said[][]) => starts(kept, ships(part, last(version, ...versions)));
  return { kept, places, own, tree, update };
};

for (const since of [false, true]) {
  const [n, when] = since ? ['1', 'with this app'] : ['0', 'with an app before it'];
  test(`lessons nobody touched, moved ${when}, are brought up to what ships where they stand, in the order they were put`, () => {
    const { kept, own, tree, update } = mine(`fa${n}`, undefined, { since });
    const now = py(`fa${n}`, ' two');
    update(now);
    assert.deepEqual(folders(tree()), f(`fa${n}`, 'c', 'a', 'b'));
    for (const one of now) assert.deepEqual(reads(tree(), one.id), said(one));
    assert.deepEqual(tree().all.map((one) => tree().markOf(one)).filter(Boolean), [], 'nothing is marked');
    const bench = new Bench(keptIn(kept, own.id), own.begins);
    bench.open(`fa${n}-a`);
    assert.deepEqual([bench.codeOf(`fa${n}-a`), bench.judged.map((one) => one.file)], [now[0]!.start, [`fa${n}-a`, `fa${n}-a--s-two`]]);
  });

  test(`the second start writes nothing, moved ${when}, also beside a lesson that is kept`, () => {
    const { kept, tree, update } = mine(`fb${n}`, ({ tree }) => tree().write(`fb${n}-b`, 'mine = 1'), { since });
    update(py(`fb${n}`, ' two'));
    const was = [...kept.held];
    const packs = ships(`fb${n}`, last(py(`fb${n}`), py(`fb${n}`, ' two')));
    starts({ ...kept, write: (key) => assert.fail(`it wrote ${key}`) }, packs);
    assert.deepEqual([...kept.held], was);
    assert.equal(tree().words(`fb${n}-b`), 'mine = 1');
  });

  test(`steps that came are put in and steps that went are taken out, moved ${when}`, () => {
    const id = `fc${n}`;
    const { tree, update } = mine(id, undefined, { since, version: py(id, '', ['two', 'three']) });
    const now = py(id, ' new', ['new', 'three', 'four']);
    update(now);
    for (const one of now) assert.deepEqual([...reads(tree(), one.id)].sort(), [...said(one)].sort());
    assert.ok(!tree().get(`${id}-a--s-two`));
    assert.deepEqual(inside(tree(), `f-${id}-a`).slice(0, 2), [`l-${id}-a`, `${id}-a`]);
  });

  test(`a step they took out of a lesson stays out, moved ${when}, and one that came since is put in`, () => {
    const id = `fd${n}`;
    const { tree, update } = mine(id, ({ tree }) => void tree().remove(`${id}-a--s-two`), { since });
    const now = py(id, ' new', ['two', 'three']);
    update(now);
    assert.deepEqual(inside(tree(), `f-${id}-a`), [`l-${id}-a`, `${id}-a`, `${id}-a--s-three`]);
    assert.equal(tree().words(`${id}-a`), now[0]!.start);
  });

  test(`a name they gave stays, moved ${when}, and where only its number is another the new title is taken with their number`, () => {
    const id = `fe${n}`;
    const { tree, update } = mine(
      id,
      ({ tree }) => {
        tree().rename(`f-${id}-c`, 'What I call it');
        tree().rename(`f-${id}-a`, '7 · A');
      },
      { since },
    );
    const now = py(id, ' two').map((one) => ({ ...one, title: `${one.title} in short` }));
    update(now);
    const names = () => folders(tree()).map((one) => tree().get(one)!.name);
    assert.equal(tree().words(`${id}-c`), now[2]!.start, 'a name alone does not keep a lesson as it was');
    // Of one that was followed before the title changed, both changed the name: theirs stays, and the update says so, as where it ships.
    assert.deepEqual(names(), ['What I call it', '7 · A in short', '2 · B in short']);
    assert.deepEqual(tree().update(`${id}-c`).map((one) => one.field), since ? ['title'] : []);
  });

  test(`a done mark stays, moved ${when}, and a step whose code changed is to be answered again, and no other`, () => {
    const id = `ff${n}`;
    const version = py(id, '', ['two', 'three']);
    const { kept, own, update } = mine(
      id,
      ({ kept, own }) => {
        markDone(kept, lineOf(own.id, `l-${id}-a`));
        markRight(keptIn(kept, own.id), `${id}-a`, `${id}-a--s-two`, `${id}-a--s-three`);
      },
      { since, version },
    );
    update(version.map((one) => ({ ...one, steps: one.steps.map((step, at) => (at ? step : { ...step, start: 'asks = "more"' })) })));
    assert.deepEqual([...doneIn(kept.read(DONE))], [lineOf(own.id, `l-${id}-a`)]);
    assert.deepEqual([...rightIn(keptIn(kept, own.id).read(RIGHT))], [`${id}-a`, `${id}-a--s-three`]);
    assert.deepEqual([...againOf(keptIn(kept, own.id))], [`${id}-a--s-two`], 'and why is said');
  });

  test(`a step in a part of their own keeps its mark by the same rule as where it ships, moved ${when}`, () => {
    const reads = 'ASK = """Read it.\n# Rules\n"""\nfor n in [3]:\n    # what it says\n    print(ASK, n)  # said\n';
    const cases: [what: string, now: string, stays: boolean, tests?: string][] = [
      ['another comment', reads.replace('# said', '# printed'), true],
      ['a comment more', `# First of all.\n${reads}`, true],
      ['an empty line more', reads.replace('for n', '\nfor n'), true],
      ['only the checks', reads, true, 'check(4)'],
      ['another number', reads.replace('[3]', '[4]'), false],
      ['another name', reads.replace('ASK = ', 'TOLD = ').replace('print(ASK', 'print(TOLD'), false],
      ['another indent', reads.replace('    print', 'print'), false],
      ['a # line between three quotes', reads.replace('# Rules', '# The rules'), false],
    ];
    for (const [at, [what, now, stays, tests = 'check()']] of cases.entries()) {
      const id = `fg${n}${at}`;
      const version = (start: string, check: string, words = '') => py(id, words).map((one) => ({ ...one, steps: one.steps.map((step) => ({ ...step, start, tests: check })) }));
      const step = `${id}-a--s-two`;
      const { kept, own, tree, update } = mine(id, ({ kept, own }) => markRight(keptIn(kept, own.id), step), { since, version: version(reads, 'check()') });
      const next = version(now, tests, ' newer');
      update(next);
      assert.deepEqual([tree().right.has(step), tree().toAnswerAgain.has(step), tree().words(step)], [stays, !stays, now], what);
      markRight(keptIn(kept, own.id), step);
      update(next);
      assert.deepEqual([tree().right.has(step), [...tree().toAnswerAgain]], [true, []], `${what}, answered right again`);
    }
  });
}

/** What of theirs keeps a lesson letter for letter as it is, each done to the lesson `a`, and what it is called where they are counted. */
const THEIRS: readonly [string, string, (on: { kept: Shelf; own: Part; tree: () => Tree; id: string }) => void][] = [
  ['words of theirs', 'words', ({ tree, id }) => tree().write(`l-${id}`, 'Mine, with ü and a space at the end. \n')],
  ['code of theirs', 'code', ({ tree, id }) => tree().write(id, 'mine = 1')],
  ['code of theirs in a step', 'step', ({ tree, id }) => tree().write(`${id}--s-two`, 'mine = 2')],
  ['a file of theirs', 'file', ({ tree, id }) => void tree().add('program', 'notes.py', `f-${id}`)],
  ['an output they kept', 'output', ({ tree, id }) => void tree().keep(tree().get(id)!, 'table', 'Kept', '{}')],
  ['an output they kept of a step', 'output', ({ tree, id }) => void tree().keep(tree().get(`${id}--s-two`)!, 'table', 'Kept', '{}')],
  ['a run of code of theirs', 'run', ({ kept, own, id }) => keptIn(kept, own.id).write(`moonforge.runs.${id}`, JSON.stringify([{ at: 1, code: 'tried = 1' }]))],
  ['words that wait to be put in', 'waiting', ({ kept, own, id }) => keptIn(kept, own.id).write(`moonforge.draft.${id}--s-two`, JSON.stringify('waits = 1'))],
  ['a name of theirs for its file', 'name', ({ tree, id }) => tree().rename(id, 'mine.py')],
  ['a name of theirs for a step’s file', 'name', ({ tree, id }) => tree().rename(`${id}--s-two`, 'mine.py')],
];
for (const [n, [what, kind, put]] of THEIRS.entries())
  test(`a lesson with ${what} stays letter for letter, with nothing offered or marked, and those beside it are brought up`, () => {
    const id = `ga${n}`;
    let had: unknown;
    const { kept, own, tree, update } = mine(id, (on) => {
      put({ ...on, id: `${id}-a` });
      had = written(on.kept, on.own, `${id}-a`);
    });
    const now = py(id, ' two', ['two', 'three']);
    for (const _ of ['the first start', 'the second']) {
      update(now);
      assert.deepEqual(written(kept, own, `${id}-a`), had);
      for (const one of now.slice(1)) assert.deepEqual(reads(tree(), one.id), said(one));
      assert.deepEqual([tree().update(`${id}-a`), tree().all.map((one) => tree().markOf(one)).filter(Boolean)], [[], []]);
      assert.deepEqual(tree().standings(), [{ lesson: `${id}-c`, how: 'ships', theirs: [] }, { lesson: `${id}-a`, how: 'theirs', theirs: [kind] }, { lesson: `${id}-b`, how: 'ships', theirs: [] }]);
    }
  });

test('a lesson with something of theirs as they move it is not followed there, and stays as they brought it', () => {
  const kept = store();
  const first = py('gb');
  const places = starts(kept, ships('gb', first));
  treeIn(kept, places.partOf('gb')!).write('gb-a', 'mine = 1');
  const own = places.addPart('Mine', places.ownerOf('gb').id, false);
  moves(moveIn(treesOf(kept), places.partOf('gb')!, f('gb', 'a', 'b'), own, null));
  const had = written(kept, own, 'gb-a');
  const now = py('gb', ' two');
  starts(kept, ships('gb', last(first, now)));
  assert.deepEqual(written(kept, own, 'gb-a'), had, 'its words too, though those are not theirs');
  assert.deepEqual(reads(treeIn(kept, own), 'gb-b'), said(now[1]!));
});

test('a lesson moved with this app is followed by what was taken of it, with no digests of any version', () => {
  const { tree, kept } = mine('gc', undefined, { since: true });
  for (const version of [' two', ' three', ' four']) {
    const now = py('gc', version);
    starts(kept, ships('gc', now));
    for (const one of now) assert.deepEqual(reads(tree(), one.id), said(one), version);
  }
});

test('a lesson moved two versions ago, and one with the texts of several versions that shipped, are both brought up', () => {
  const [first, second, third] = [py('gd', ' one'), py('gd', ' two'), py('gd', ' three')];
  const { tree, update } = mine('gd', ({ tree }) => tree().write('gd-b', second[1]!.start), { version: first });
  update(second, third);
  for (const one of third) assert.deepEqual(reads(tree(), one.id), said(one));
});

test('where nothing says what a lesson ever shipped with, only one that is as it ships now is followed, and any other is kept', () => {
  const { kept, tree } = mine('ge', ({ tree }) => tree().write('ge-b', '# ge-b two'));
  const now = py('ge', ' two');
  // The lesson c did not change.
  const packs = ships('ge', [now[0]!, now[1]!, py('ge')[2]!]);
  starts(kept, packs);
  assert.deepEqual(reads(tree(), 'ge-a'), said(py('ge')[0]!));
  assert.deepEqual(tree().standings().map(({ how, theirs }) => [how, theirs]), [['ships', []], ['theirs', ['unknown']], ['theirs', ['unknown']]]);
  starts(kept, ships('ge', py('ge', ' three')));
  assert.deepEqual(reads(tree(), 'ge-c'), said(py('ge', ' three')[2]!), 'known since then');
  assert.deepEqual(reads(tree(), 'ge-a'), said(py('ge')[0]!));
});

test('a lesson that is its part is brought up with no folder, and so is a folder of lessons made a part', () => {
  for (const since of [false, true]) {
    const id = since ? 'gf1' : 'gf0';
    const kept = store();
    const places = starts(kept, ships(id, py(id)));
    const course = places.partOf(id)!;
    const group = treeIn(kept, course).add('folder', 'A group', null);
    treeIn(kept, course).move(`f-${id}-b`, group.id, 0);
    moves(partsFrom(places, treesOf(kept), course, [group.id, `f-${id}-a`], places.ownerOf(id).id));
    const [ofGroup, ofOne] = places.ownerOf(id).parts.slice(-2) as [Part, Part];
    if (!since) for (const part of [ofGroup, ofOne]) movedBefore(kept, part);
    const now = py(id, ' two', ['two', 'three']);
    const packs = ships(id, last(py(id), now));
    starts(kept, packs);
    assert.deepEqual(top(treeIn(kept, ofOne)), [`l-${id}-a`, `${id}-a`, `${id}-a--s-two`, `${id}-a--s-three`]);
    assert.deepEqual(reads(treeIn(kept, ofOne), `${id}-a`), said(now[0]!));
    assert.deepEqual(top(treeIn(kept, ofGroup)), [`f-${id}-b`]);
    assert.deepEqual(reads(treeIn(kept, ofGroup), `${id}-b`), said(now[1]!));
    const was = [...kept.held];
    starts(kept, packs);
    assert.deepEqual([...kept.held], was);
  }
});

test('once followed it is merged as where it ships: what only they changed stays, what only the update changed is taken, and both is said', () => {
  const { tree, update } = mine('gg');
  const [first, second] = [py('gg'), py('gg', ' two')];
  update(second);
  tree().write('gg-a', 'mine = 1');
  // The words are newer alone, and then the code too.
  const third = second.map((one) => ({ ...one, lesson: `${one.lesson}\n\nMore.` }));
  update(second, third);
  assert.deepEqual([tree().words('gg-a'), tree().words('l-gg-a'), tree().update('gg-a')], ['mine = 1', third[0]!.lesson, []]);
  update(second, third, third.map((one) => ({ ...one, start: `${one.start}!` })));
  assert.deepEqual(tree().update('gg-a').map(({ field, mine, theirs }) => [field, mine, theirs]), [['code', 'mine = 1', `${first[0]!.start} two!`]]);
  assert.equal(tree().markOf(tree().get('f-gg-a')!), 'update');
});

test('a line that stood in unsaid is replaced there by one that says so: what was right stays right, and who had written there is told of no update', () => {
  const stood = 'def add(a, b):\n    return a\n\n\nprint(add(1, 2))\n';
  const says = stood.replace('return a\n', 'return 0  # placeholder: replace this line\n');
  const wrote = stood.replace('return a\n', 'return a + b\n');
  const begun = (code: string) => py('gx').map((one) => ({ ...one, start: code, steps: one.steps.map((step) => ({ ...step, start: code })) }));
  const files = ['gx-a', 'gx-a--s-two', 'gx-b', 'gx-b--s-two'];
  const { kept, own, tree, update } = mine('gx', undefined, { version: begun(stood) });
  update(begun(stood));
  for (const id of files.slice(0, 2)) tree().write(id, wrote);
  markRight(keptIn(kept, own.id), ...files);
  update(begun(stood), begun(says));
  assert.deepEqual(files.map((id) => tree().words(id)), [wrote, wrote, says, says], 'what they wrote stays, and a cell never written in has the new line');
  assert.deepEqual([[...rightIn(keptIn(kept, own.id).read(RIGHT))], [...againOf(keptIn(kept, own.id))]], [files, []]);
  assert.deepEqual([tree().update('gx-a'), tree().markOf(tree().get('f-gx-a')!)], [[], null]);
});

test('a lesson they deleted does not come back, none is added to a part of theirs, and one that ships no longer stays there', () => {
  for (const since of [false, true]) {
    const id = since ? 'gh1' : 'gh0';
    const { kept, tree, update } = mine(id, ({ tree }) => void tree().remove(`f-${id}-a`), { since });
    const [now, more] = [py(id, ' two'), { ...py(`${id}x`)[0]!, title: '4 · New' }];
    update(now);
    assert.deepEqual(folders(tree()), f(id, 'c', 'b'));
    starts(kept, ships(id, [now[0]!, now[1]!, more]));
    assert.deepEqual(folders(tree()), f(id, 'c', 'b'), 'neither the one deleted nor a new one');
    assert.deepEqual(reads(tree(), `${id}-c`), said(now[2]!), 'the one that ships no longer is there, with what was last taken of it');
    // Also a step that came by an update, whose text was never written down there.
    starts(kept, ships(id, py(id, ' three', ['two', 'three'])));
    starts(kept, ships(id, [more]));
    assert.deepEqual(reads(tree(), `${id}-b`), said(py(id, ' three', ['two', 'three'])[1]!));
  }
});

test('two copies of a lesson, in two parts of their own, are each brought up where they stand', () => {
  const { kept, places, own, tree, update } = mine('gi');
  const other = places.addPart('Other', places.ownerOf('gi').id, false);
  // As a copy of the part would have them: the app itself moves a lesson, and makes no second one.
  for (const [key, value] of [...kept.held]) if (key.startsWith(`moonforge.p.${own.id}.`)) kept.write(key.replace(own.id, other.id), value);
  const now = py('gi', ' two');
  update(now);
  for (const one of now) for (const at of [tree(), treeIn(kept, other)]) assert.deepEqual(reads(at, one.id), said(one));
});

test('a move undone leaves the lesson where it came from as it was, and moved again it is followed again', () => {
  const { kept, places, own, tree, update } = mine('gj', undefined, { since: true });
  const other = places.addPart('Other', places.ownerOf('gj').id, false);
  tree().write('gj-b', 'mine = 1');
  const [all, taken] = [tree().listed(), keptIn(kept, own.id).read('moonforge.taken')];
  const back = moves(moveIn(treesOf(kept), own, f('gj', 'a', 'b'), other, null));
  assert.deepEqual(folders(treeIn(kept, other)), f('gj', 'a', 'b'));
  back();
  assert.deepEqual([tree().listed(), keptIn(kept, own.id).read('moonforge.taken'), top(treeIn(kept, other))], [all, taken, []]);
  moves(moveIn(treesOf(kept), own, f('gj', 'a', 'b'), other, null));
  const now = py('gj', ' two');
  update(now);
  assert.deepEqual(reads(treeIn(kept, other), 'gj-a'), said(now[0]!));
  assert.deepEqual(reads(treeIn(kept, other), 'gj-b'), [py('gj')[1]!.lesson, 'mine = 1', 'two.py: # two of gj-b'], 'one with something of theirs as it is moved stays whole from then on');
});

test('another window has the lesson as it was brought up, and what was taken of it', () => {
  const { kept, own, update } = mine('gk');
  const window = treeIn(kept, own);
  const now = py('gk', ' two', ['two', 'three']);
  update(now);
  window.again();
  for (const one of now) assert.deepEqual(reads(window, one.id), said(one));
  assert.deepEqual(window.standings().map(({ how }) => how), ['ships', 'ships', 'ships']);
});

test('a step still named by its place there takes the name of its file, and what was run and right of it goes along', () => {
  const { kept, own, tree, update } = mine('gl', ({ kept, own }) => {
    const part = keptIn(kept, own.id);
    for (const one of ['a', 'b']) {
      part.write('moonforge.tree', part.read('moonforge.tree')!.replaceAll(`gl-${one}--s-two`, `gl-${one}--2`));
      part.write(`moonforge.code.gl-${one}--2`, part.read(`moonforge.code.gl-${one}--s-two`)!);
      markRight(part, `gl-${one}--2`);
    }
    part.write('moonforge.runs.gl-a--2', JSON.stringify([{ at: 1, code: '# two of gl-a' }]));
    treeIn(kept, own).write('gl-b', 'mine = 1');
  });
  const now = py('gl').map((one) => ({ ...one, lesson: `${one.lesson}\n\nMore.` }));
  update(now);
  assert.deepEqual(reads(tree(), 'gl-a'), said(now[0]!));
  assert.deepEqual(inside(tree(), 'f-gl-a'), ['l-gl-a', 'gl-a', 'gl-a--s-two']);
  assert.deepEqual(inside(tree(), 'f-gl-b'), ['l-gl-b', 'gl-b', 'gl-b--2'], 'one that is kept is as it was, that name too');
  assert.deepEqual([[...rightIn(keptIn(kept, own.id).read(RIGHT))], keptIn(kept, own.id).read('moonforge.runs.gl-a--s-two')], [['gl-a--s-two', 'gl-b--2'], '[{"at":1,"code":"# two of gl-a"}]']);
});

test('a lesson of the app itself is brought up in a part of their own too, by what its history says of it', () => {
  const kept = store();
  const places = starts(kept, []);
  const own = places.addPart('Mine', undefined, false);
  const from = places.partOf('loop')!;
  moves(moveIn(treesOf(kept), from, treeIn(kept, from).children(null).filter((one) => one.kind !== 'conversation').map((one) => one.id), own, null));
  movedBefore(kept, own);
  // Its first version had one program, whose code was the same as now, and words of its own, of which only the digest is here.
  const loop = LABS.find((one) => one.id === 'loop')!;
  starts(kept, []);
  assert.deepEqual(treeIn(kept, own).standings(), [{ lesson: 'loop', how: 'ships', theirs: [] }]);
  treeIn(kept, own).write('l-loop', `${loop.lesson} Mine.`);
  movedBefore(kept, own);
  assert.deepEqual(treeIn(kept, own).standings(), [{ lesson: 'loop', how: 'theirs', theirs: ['words'] }]);
});

/** The three lessons with a step that goes on from the first and adds nothing. An app before this left such a step out, though the words
 *  name its file: `without` is what it had. */
const goingOn = (part: string) => {
  const now = py(part).map((one) => ({ ...one, steps: one.steps.map((step) => ({ ...step, start: '', on: true })) }));
  return { now, without: now.map((one) => ({ ...one, steps: [] })) };
};

for (const since of [false, true])
  test(`a step the app once left out comes into a lesson with nothing of theirs, moved ${since ? 'with this app' : 'with an app before it'}, and into no other`, () => {
    const id = since ? 'gp1' : 'gp0';
    const { now, without } = goingOn(id);
    const { kept, tree } = mine(id, ({ tree }) => tree().write(`${id}-b`, 'mine = 1'), { since: false, version: without });
    if (since) starts(kept, ships(id, last(without)));
    const packs = ships(id, last(now));
    starts(kept, packs);
    for (const one of ['a', 'c']) assert.deepEqual(inside(tree(), `f-${id}-${one}`), [`l-${id}-${one}`, `${id}-${one}`, `${id}-${one}--s-two`]);
    // Followed before the step came, it is merged as where it ships; weighed first now, with code of theirs, it is left alone.
    assert.deepEqual(inside(tree(), `f-${id}-b`), [`l-${id}-b`, `${id}-b`]);
    assert.equal(tree().words(`${id}-b`), 'mine = 1');
    const was = [...kept.held];
    starts(kept, packs);
    assert.deepEqual([...kept.held], was, 'the second start writes nothing');
    // Taken out by them after it came, it stays out.
    tree().remove(`${id}-a--s-two`);
    starts(kept, packs);
    assert.ok(!tree().get(`${id}-a--s-two`));
  });

test('a step that adds nothing, taken out in the part before the lesson is weighed there, stays out where something was written in it', () => {
  const { now } = goingOn('gq');
  const { tree, kept } = mine('gq', ({ tree }) => {
    tree().write('gq-a--s-two', 'mine = 2');
    tree().remove('gq-a--s-two');
  }, { version: now });
  starts(kept, ships('gq', last(now)));
  assert.deepEqual(inside(tree(), 'f-gq-a'), ['l-gq-a', 'gq-a']);
});

test('a lesson with a step that adds nothing is made a part of its own whole, and one moved without that step stays without it', () => {
  const { now } = goingOn('gs');
  const kept = store();
  const packs = ships('gs', last(now));
  const places = starts(kept, packs);
  const course = places.partOf('gs')!;
  treeIn(kept, course).remove('gs-b--s-two');
  moves(partsFrom(places, treesOf(kept), course, f('gs', 'a', 'b'), places.ownerOf('gs').id));
  const own = places.ownerOf('gs').parts.slice(-2) as [Part, Part];
  for (const _ of ['as it is moved', 'at the next start']) {
    assert.deepEqual(own.map((part) => top(treeIn(kept, part))), [['l-gs-a', 'gs-a', 'gs-a--s-two'], ['l-gs-b', 'gs-b']]);
    starts(kept, packs);
  }
});

test('a lesson moved before its first step was right begins the next step as the learner’s code, where it was moved to', () => {
  for (const [n, start] of ['', '# more'].entries()) {
    const id = `gr${n}`;
    const version = goingOn(id).now.map((one) => ({ ...one, steps: one.steps.map((step) => ({ ...step, start })) }));
    const { kept, own } = mine(id, undefined, { since: true, version });
    const bench = new Bench(keptIn(kept, own.id), own.begins);
    bench.open(`${id}-a`);
    assert.deepEqual([keptIn(kept, own.id).read(`moonforge.code.${id}-a--s-two`), [...bench.waiting]], [start, [`${id}-a--s-two`]], 'its text was written down as it was moved');
    bench.write(`${id}-a`, 'mine = 1');
    bench.said({ right: true, says: 'Yes.' }, { file: `${id}-a`, text: 'mine = 1' });
    assert.equal(bench.codeOf(`${id}-a--s-two`), start ? `mine = 1\n\n\n${start}` : 'mine = 1');
  }
});

test('a file alone, without its lesson, is no lesson and stays as it is', () => {
  const kept = store();
  const places = starts(kept, ships('gm', py('gm')));
  const own = places.addPart('Mine', places.ownerOf('gm').id, false);
  moves(moveIn(treesOf(kept), places.partOf('gm')!, 'gm-a', own, null));
  starts(kept, ships('gm', last(py('gm'), py('gm', ' two'))));
  assert.deepEqual([treeIn(kept, own).words('gm-a'), treeIn(kept, own).standings()], ['# gm-a', [{ lesson: 'gm-a', how: 'theirs', theirs: ['alone'] }]]);
});

test('a lesson that is followed is turned where it stands, also where its texts are newer than the digests, and kept where they changed it', () => {
  const js = (version: string) => py('gn', version).map((one) => ({ ...one, file: 'one.js', lesson: one.lesson.replaceAll('one.py', 'one.js') }));
  const { kept, own, tree } = mine('gn', undefined, { since: true, version: js('') });
  // An update that no digest knows of, with a step that came with it.
  const newer = js(' newer').map((one) => ({ ...one, steps: [...one.steps, { id: `${one.id}--s-more`, file: 'more.js', start: '// more', tests: 'check()' }] }));
  starts(kept, ships('gn', newer));
  tree().write('gn-b', 'let mine = 1;');
  const turned = py('gn').map((one, at) => ({ ...one, id: `${one.id}-py`, was: one.id, steps: [], earlier: everOf([js('')[at]!]) }));
  for (const _ of ['the first start', 'the second']) {
    starts(kept, ships('gn', turned));
    assert.deepEqual(folders(tree()), f('gn', 'c-py', 'a-py', 'b-py', 'b'));
    assert.deepEqual([...reads(tree(), 'gn-b')].sort(), [newer[1]!.lesson, 'let mine = 1;', ...newer[1]!.steps.map((step) => `${step.file}: ${step.start}`)].sort(), 'what they never wrote in it is there still');
  }
  const taken = JSON.parse(keptIn(kept, own.id).read('moonforge.taken')!) as { order: string[]; lessons: object };
  assert.deepEqual([taken.order, Object.keys(taken.lessons).sort()], [['gn-c-py', 'gn-a-py', 'gn-b-py'], ['gn-a-py', 'gn-b', 'gn-b-py', 'gn-c-py']], 'nothing is left of those nobody touched');
});

test('where the courses cannot be read nothing is brought up, and nothing is lost', () => {
  const { kept, tree } = mine('go');
  const was = [...kept.held].filter(([key]) => key.startsWith('moonforge.p.'));
  ships('go', last(py('go'), py('go', ' two')));
  new Places(kept, []);
  assert.equal(tree().words('go-a'), '# go-a');
  assert.deepEqual([...kept.held].filter(([key]) => key.startsWith('moonforge.p.')), was);
});
