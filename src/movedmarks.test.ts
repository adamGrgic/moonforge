// What was done of a lesson goes with it to another part, by whichever way it is moved: that it is done, which of its steps are right, and
// which are to be answered again. What an app before this left behind as a lesson was moved is given back, once. The lessons and the parts
// here are the tests' own, made with the moves the app makes them with.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { doAct } from './ask/helper.ts';
import { Bench } from './bench.ts';
import { changesOn, moveIn } from './changing.ts';
import type { Pack, Taught } from './course/packs.ts';
import { packsOf } from './course/packs.ts';
import { doIn } from './doing.ts';
import { dropIn, lineOf, projectLine } from './dropping.ts';
import type { Earlier } from './earlier.ts';
import { digestOf } from './earlier.ts';
import type { Part } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { againOf, askAgain, DONE, doneIn, markDone, markRight, RIGHT, rightIn } from './progress.ts';
import { projectNodes } from './projectlines.ts';
import { sharedHere, stepIn } from './shared.ts';
import type { Tree } from './tree.ts';
import { SETS, teach } from './tree.ts';

interface Shelf extends Kept {
  held: Map<string, string>;
}
const store = (held = new Map<string, string>()): Shelf => ({ held, read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
interface Said {
  id: string;
  title: string;
  lesson: string;
  file: string;
  start: string;
  tests: string;
  steps: { id: string; file: string; start: string; tests: string }[];
  ever?: Earlier;
}
/** A course's three lessons as a version of it ships them: a file each, and one for each of `steps`, by its name and its code. */
const py = (part: string, steps: Readonly<Record<string, string>> = { two: 'print(2)' }): Said[] =>
  ['a', 'b', 'c'].map((one, at) => {
    const id = `${part}-${one}`;
    const lesson = ['one', ...Object.keys(steps)].map((file) => `Words of ${file}.\n\n\`\`\`file\n${file}.py\n\`\`\``).join('\n\n');
    return { id, title: `${at + 1} · ${one.toUpperCase()}`, lesson, file: 'one.py', start: `# ${id}`, tests: 'check()', steps: Object.entries(steps).map(([step, start]) => ({ id: `${id}--s-${step}`, file: `${step}.py`, start, tests: 'check()' })) };
  });
const everOf = (all: readonly Said[]): Earlier => ({
  titles: all.map((one) => one.title.replace(/^\d+ · /, '')),
  files: all.map((one) => one.file),
  words: all.map((one) => digestOf(one.lesson)),
  code: all.map((one) => digestOf(one.start)),
  steps: Object.fromEntries(all[0]!.steps.map((step) => [step.id.slice(all[0]!.id.length + 2), all.flatMap((each) => each.steps.filter(({ id }) => id === step.id).map(({ start }) => digestOf(start)))])),
  names: all.flatMap((one) => one.steps.map((step) => step.file)),
});
/** The last of these versions, with what all of them shipped with. */
const last = (...versions: readonly Said[][]): Said[] => versions.at(-1)!.map((one, at) => ({ ...one, ever: everOf(versions.map((each) => each[at]!)) }));
/** A version of one course ships. */
const ships = (part: string, lessons: readonly Said[]): Pack[] => {
  const packs = packsOf([{ id: `${part}c`, name: 'Course', parts: [{ id: part, name: '1 · Part', lessons }] }]);
  SETS[part] = packs[0]!.parts[0]!.lessons as Taught[];
  teach([], true);
  return packs;
};
const starts = (kept: Kept, packs: Pack[]) => new Places(kept, packs, { known: true });
const treesOf = (kept: Kept) => (part: Part): Tree => treeIn(kept, part);
const moves = (did: (() => void) | string): (() => void) => (typeof did === 'string' ? assert.fail(did) : did);

/** What is marked in a part: the lessons done in it, the files that are right and those to be answered again. */
const marked = (kept: Kept, part: string) => {
  const own = keptIn(kept, part);
  return { done: [...doneIn(kept.read(DONE))].filter((line) => line.startsWith(`c:${part}:`)).map((line) => line.split(':')[2]), right: [...rightIn(own.read(RIGHT))], again: [...againOf(own)] };
};
const NONE = { done: [], right: [], again: [] };
/** What somebody did of lesson a in these tests: it is done, its first step is right and its second is to be answered again. */
const didA = (id: string) => ({ done: [`l-${id}-a`], right: [`${id}-a`], again: [`${id}-a--s-two`] });
/** That, marked in a part; `also` are files of other lessons that are right there. */
const doA = (kept: Kept, id: string, part = id, ...also: string[]): void => {
  markDone(kept, lineOf(part, `l-${id}-a`));
  markRight(keptIn(kept, part), `${id}-a`, ...also);
  askAgain(keptIn(kept, part), `${id}-a--s-two`);
};

/** A course that ships and two parts of the person's own beside it, with lesson a done in the part it ships in. */
const begun = (id: string) => {
  const kept = store();
  const packs = ships(id, py(id));
  const places = starts(kept, packs);
  const project = places.ownerOf(id).id;
  const [own, other] = [places.addPart('Mine', project, false), places.addPart('Other', project, false)];
  doA(kept, id, id, `${id}-b`);
  const treeOf = treesOf(kept);
  return { kept, packs, places, project, course: places.partOf(id)!, own, other, treeOf, anew: () => starts(kept, packs) };
};
type Begun = ReturnType<typeof begun>;
const actsOf = ({ places, treeOf, kept }: Begun, undo: (() => void)[]) => {
  const no = () => assert.fail('nothing is asked');
  return changesOn({ places, treeOf, bench: new Bench(keptIn(kept, places.part.id), places.part.begins), ask: { sure: no, change: no }, free: () => true, undone: () => {}, moved: (_, __, back) => void undo.push(back), made: () => {}, tidy: async () => null });
};
const dropped = (came: ReturnType<typeof dropIn>): (() => void) => (typeof came === 'string' ? assert.fail(came) : came.back);

/** Each way a person or their agent moves lesson a out of the part it ships in: the part it is in then, and what undoes it. */
const WAYS: readonly [string, (on: Begun, id: string) => { to: string; back: () => void }][] = [
  ['the agent’s act', (on, id) => {
    const undo: (() => void)[] = [];
    assert.match(doAct(actsOf(on, undo), { act: 'move', id: `f-${id}-a`, to: on.own.id }, { project: id, open: false }).said, /^Done: move\./);
    return { to: on.own.id, back: undo[0]! };
  }],
  ['the agent’s act that makes it a part', (on, id) => {
    const undo: (() => void)[] = [];
    assert.match(doAct(actsOf(on, undo), { act: 'move', id: `f-${id}-a`, to: 'project' }, { project: id, open: false }).said, /^Done: move\./);
    return { to: on.places.ownerOf(id).parts.at(-1)!.id, back: undo[0]! };
  }],
  ['a drop into another part', (on, id) => ({ to: on.own.id, back: dropped(dropIn(on.places, on.treeOf, [lineOf(id, `f-${id}-a`)], lineOf(on.own.id), 0, projectNodes(on.places, on.treeOf))) })],
  ['a drop into a folder of another part', (on, id) => {
    const folder = on.treeOf(on.own).add('folder', 'Later', null);
    return { to: on.own.id, back: dropped(dropIn(on.places, on.treeOf, [lineOf(id, `f-${id}-a`)], lineOf(on.own.id, folder.id), 0, projectNodes(on.places, on.treeOf))) };
  }],
  ['a drop between two parts', (on, id) => {
    const back = dropped(dropIn(on.places, on.treeOf, [lineOf(id, `f-${id}-a`)], projectLine(on.project), 1, projectNodes(on.places, on.treeOf)));
    return { to: on.places.ownerOf(id).parts[1]!.id, back };
  }],
];
for (const [n, [way, move]] of WAYS.entries())
  test(`a done lesson with one of two steps right is so where ${way} moved it, also once all is read anew, and Undo puts it back so`, () => {
    const id = `ma${n}`;
    const on = begun(id);
    const { kept } = on;
    const { to, back } = move(on, id);
    for (const _ of ['as it is moved', 'at the next start']) {
      assert.deepEqual(marked(kept, to), didA(id));
      assert.deepEqual(marked(kept, id), { ...NONE, right: [`${id}-b`] }, 'and what was done of another lesson stays with that');
      on.anew();
    }
    back();
    assert.ok(on.treeOf(on.course).get(`f-${id}-a`));
    assert.deepEqual([marked(kept, id), marked(kept, to)], [{ ...didA(id), right: [`${id}-b`, `${id}-a`] }, NONE]);
  });

test('a done lesson in a folder made a part, with a file made and answered right there since, is done where it ships again after Undo, and the file stays', () => {
  const on = begun('mz');
  const { kept, treeOf, course, project, places } = on;
  const group = treeOf(course).add('folder', 'Group', null);
  treeOf(course).move('f-mz-a', group.id, 0);
  const back = dropped(dropIn(places, treeOf, [lineOf('mz', group.id)], projectLine(project), 1, projectNodes(places, treeOf)));
  const part = places.ownerOf('mz').parts[1]!;
  const mine = treeOf(part).add('assembly', 'mine', null, { text: 'nop' });
  markRight(keptIn(kept, part.id), mine.id);
  back();
  assert.deepEqual([treeOf(course).get('f-mz-a')?.in, treeOf(places.partOf(part.id)!).words(mine.id)], [group.id, 'nop']);
  const { done, right, again } = marked(kept, 'mz');
  assert.deepEqual([{ done, right: right.sort(), again }, marked(kept, part.id)], [{ ...didA('mz'), right: ['mz-a', 'mz-b'] }, { ...NONE, right: [mine.id] }]);
});

test('a done lesson moved by ./moonforge do is done where it went, and what is written back says so', async () => {
  const { kept, own, packs } = begun('mb');
  const came = await doIn(Object.fromEntries(kept.held), packs, true, 'move', ['id=f-mb-a', 'part=mb', `to=${own.id}`]);
  assert.equal(came.refused, false);
  assert.deepEqual(marked(kept, 'mb').done, ['l-mb-a'], 'nothing is kept until it is written back');
  for (const [key, value] of came.writes) kept.write(key, value);
  assert.deepEqual([marked(kept, own.id), marked(kept, 'mb')], [didA('mb'), { ...NONE, right: ['mb-b'] }]);
});

test('from the part it ships in to one’s own, on to another of one’s own and back where it ships, what was done of a lesson is with it at each', () => {
  const { kept, course, own, other, treeOf, anew } = begun('mc');
  for (const [from, to] of [[course, own], [own, other], [other, course]] as const) {
    moves(moveIn(treeOf, from, 'f-mc-a', to, null));
    anew();
    const { done, right, again } = marked(kept, to.id);
    assert.deepEqual([done, right.filter((one) => one !== 'mc-b'), again], Object.values(didA('mc')), `in ${to.name}`);
    assert.deepEqual([marked(kept, from.id).done, marked(kept, from.id).again], [[], []]);
  }
});

test('of a folder of three lessons with one done, that one alone is done where the folder went, and so with two chosen together', () => {
  for (const [id, together] of [['md0', true], ['md1', false]] as const) {
    const { kept, course, own, treeOf } = begun(id);
    const tree = treeOf(course);
    const group = tree.add('folder', 'All three', null);
    if (together) for (const one of ['a', 'b', 'c']) tree.move(`f-${id}-${one}`, group.id, 9);
    const back = moves(moveIn(treeOf, course, together ? group.id : [`f-${id}-b`, `f-${id}-a`], own, null, 1));
    assert.deepEqual({ ...marked(kept, own.id), right: marked(kept, own.id).right.sort() }, { ...didA(id), right: [`${id}-a`, `${id}-b`] });
    assert.deepEqual(marked(kept, id), NONE);
    back();
    assert.deepEqual([marked(kept, own.id), marked(kept, id).done, marked(kept, id).right.sort()], [NONE, [`l-${id}-a`], [`${id}-a`, `${id}-b`]]);
  }
});

test('a lesson that is its part, with no folder, takes what was done of it along, and a file moved without its words does not make it done', () => {
  const kept = store();
  const places = starts(kept, []);
  const [loop, own] = [places.partOf('loop')!, places.addPart('Mine', undefined, false)];
  const treeOf = treesOf(kept);
  const pieces = treeOf(loop).children(null).filter((one) => one.kind !== 'conversation').map((one) => one.id);
  markDone(kept, lineOf('loop', 'l-loop'));
  markRight(keptIn(kept, 'loop'), 'loop');
  const back = moves(moveIn(treeOf, loop, pieces, own, null));
  assert.deepEqual([marked(kept, own.id), marked(kept, 'loop')], [{ done: ['l-loop'], right: ['loop'], again: [] }, NONE]);
  back();
  assert.deepEqual([marked(kept, own.id), marked(kept, 'loop')], [NONE, { done: ['l-loop'], right: ['loop'], again: [] }]);
  moves(moveIn(treeOf, loop, 'loop', own, null));
  assert.deepEqual([marked(kept, own.id), marked(kept, 'loop')], [{ ...NONE, right: ['loop'] }, { ...NONE, done: ['l-loop'] }]);
});

test('what was answered right between a move and its Undo stays right, and a lesson done in between is done', () => {
  const { kept, course, own, treeOf } = begun('me');
  const back = moves(moveIn(treeOf, course, ['f-me-a', 'f-me-b'], own, null));
  markRight(keptIn(kept, own.id), 'me-a--s-two', 'me-b--s-two');
  markDone(kept, lineOf(own.id, 'l-me-b'));
  back();
  assert.deepEqual(marked(kept, own.id), NONE, 'nothing is left where it was for a while');
  const { done, right, again } = marked(kept, 'me');
  assert.deepEqual([done.sort(), right.sort(), again], [['l-me-a', 'l-me-b'], ['me-a', 'me-a--s-two', 'me-b', 'me-b--s-two'], []]);
});

test('a lesson answered right and moved out of the part that is open leaves its answer with it: the lesson that is open then is not taken as right', () => {
  const kept = store();
  const places = starts(kept, []);
  const [own, other] = [places.addPart('Mine', undefined, false), places.addPart('Other', undefined, false)];
  const all = (tree: Tree) => tree.children(null).filter((one) => one.kind !== 'conversation').map((one) => one.id);
  const loop = places.partOf('loop')!;
  moves(moveIn(treesOf(kept), loop, all(treeIn(kept, loop)), own, null));
  const bench = new Bench(keptIn(kept, own.id), own.begins);
  const treeOf = (part: Part) => (part.id === own.id ? bench.tree : treeIn(kept, part));
  const lesson = all(bench.tree);
  // A lesson of the person's own, in which nothing is judged.
  bench.tree.addLesson({ title: 'Notes', text: '# Notes\n\nWords.', files: [{ kind: 'assembly', text: 'li t0, 1' }] });
  bench.open('loop');
  bench.said({ right: true, says: 'Yes.' }, { file: 'loop', text: bench.codeOf('loop') });
  const taken: string[] = [];
  // As the page marks a lesson done (pageindex.ts).
  bench.listen(() => void (bench.answer?.right && bench.lessonRight && bench.lesson && taken.push(bench.lesson.id)));
  moves(moveIn(treeOf, own, lesson, other, null));
  bench.tell();
  assert.notEqual(bench.code?.id, 'loop');
  assert.deepEqual(taken, []);
});

test('its runs stay where they were as a lesson is moved, and a copy of its file begins with no mark', () => {
  const { kept, course, own, treeOf } = begun('mf');
  keptIn(kept, 'mf').write('moonforge.runs.mf-a', '[{"at":1,"code":"# mf-a"}]');
  keptIn(kept, 'mf').write('moonforge.ran.mf-a', '{}');
  moves(moveIn(treeOf, course, 'f-mf-a', own, null));
  assert.deepEqual(['runs', 'ran'].map((one) => [keptIn(kept, own.id).read(`moonforge.${one}.mf-a`), keptIn(kept, 'mf').read(`moonforge.${one}.mf-a`)]), [[null, '[{"at":1,"code":"# mf-a"}]'], [null, '{}']]);
  treeOf(own).copy('mf-a');
  assert.deepEqual(marked(kept, own.id), didA('mf'));
});

test('a lesson brought up to newer code as it comes into a part keeps the step whose comments alone changed, and is to be answered again in the other', () => {
  const kept = store();
  const was = py('mg', { two: 'print(2)  # said', three: 'print(3)' });
  const places = starts(kept, ships('mg', was));
  const project = places.ownerOf('mg').id;
  const [own, other] = [places.addPart('Mine', project, false), places.addPart('Other', project, false)];
  const treeOf = treesOf(kept);
  moves(moveIn(treeOf, places.partOf('mg')!, 'f-mg-a', own, null));
  // As an app before docs/decisions/0040 moved it: it stands there with the texts of that day, and nothing says so.
  keptIn(kept, own.id).write('moonforge.taken', '');
  markDone(kept, lineOf(own.id, 'l-mg-a'));
  markRight(keptIn(kept, own.id), 'mg-a', 'mg-a--s-two', 'mg-a--s-three');
  ships('mg', last(was, py('mg', { two: 'print(2)  # printed', three: 'print(4)' })));
  moves(moveIn(treeOf, own, 'f-mg-a', other, null));
  assert.deepEqual([treeOf(other).words('mg-a--s-two'), treeOf(other).words('mg-a--s-three')], ['print(2)  # printed', 'print(4)']);
  assert.deepEqual(marked(kept, other.id), { done: ['l-mg-a'], right: ['mg-a', 'mg-a--s-two'], again: ['mg-a--s-three'] });
});

test('a step to be answered again is so where it went, though the part it comes to held it as right long before', () => {
  const { kept, course, own, treeOf } = begun('mh');
  markRight(keptIn(kept, own.id), 'mh-a--s-two');
  moves(moveIn(treeOf, course, 'f-mh-a', own, null));
  assert.deepEqual(marked(kept, own.id), didA('mh'));
});

test('a second window has what was done of a lesson where the first moved it, and what it marks meanwhile is not lost', async () => {
  const { kept, course, own, treeOf } = begun('mi');
  const hears: ((key: string, value: string) => void)[] = [];
  /** A window of a browser with no server: it reads the one store, and hears what the others write. */
  const window = (at: number) => {
    const here: Kept = { ...kept, write: (key, value) => (kept.write(key, value), hears.forEach((one, n) => n !== at && queueMicrotask(() => one(key, value)))) };
    return sharedHere(here, stepIn(here, () => undefined), (heard) => void (hears[at] = heard));
  };
  const [one, two] = [window(0), window(1)];
  for (const each of [one, two]) for (const part of ['mi', own.id]) marked(each, part);
  const back = moves(moveIn(treesOf(one), course, 'f-mi-a', own, null));
  markRight(keptIn(two, 'mi'), 'mi-c');
  markDone(two, lineOf('mi', 'l-mi-c'));
  const quiet = async () => {
    for (let n = 0; n < 50; n += 1) await new Promise((then) => setImmediate(then));
  };
  await quiet();
  for (const each of [one, two, kept]) assert.deepEqual([marked(each, own.id), marked(each, 'mi')], [didA('mi'), { done: ['l-mi-c'], right: ['mi-b', 'mi-c'], again: [] }]);
  assert.ok(treeIn(two, own).get('f-mi-a') && !treeOf(course).get('f-mi-a'));
  back();
  await quiet();
  for (const each of [one, two, kept]) assert.deepEqual([marked(each, own.id), marked(each, 'mi').done.sort(), marked(each, 'mi').again], [NONE, ['l-mi-a', 'l-mi-c'], ['mi-a--s-two']]);
});

/** What is kept as an app before this left it: `first` moved lessons, and what was done of them is marked where they were. */
const leftBy = (id: string, first: (on: Begun) => void) => {
  const on = begun(id);
  const { kept } = on;
  const marks = [DONE, `moonforge.p.${id}.right`, `moonforge.p.${id}.again`].map((key) => [key, kept.read(key)!] as const);
  first(on);
  for (const { id: part } of on.places.workspaces.flatMap((one) => one.projects).flatMap((one) => one.parts)) for (const key of ['right', 'again']) if (part !== id) kept.held.delete(`moonforge.p.${part}.${key}`);
  for (const [key, text] of marks) kept.write(key, text);
  const said = JSON.parse(kept.read('moonforge.workspaces')!) as { came: string[] };
  kept.write('moonforge.workspaces', JSON.stringify({ ...said, came: said.came.filter((one) => one !== 'marks') }));
  return on;
};

test('what an older move left behind is given back where the lesson stands, once, and nothing is taken from where it was', () => {
  const { kept, own, places, anew } = leftBy('mj', ({ treeOf, course, own }) => void moves(moveIn(treeOf, course, 'f-mj-a', own, null)));
  const was = marked(kept, 'mj');
  assert.deepEqual(marked(kept, own.id), NONE);
  assert.deepEqual(places.givenBack, []);
  const given = anew().givenBack;
  assert.deepEqual([marked(kept, own.id), marked(kept, 'mj')], [didA('mj'), was]);
  assert.deepEqual(given.map(({ what, id, from, to }) => [what, id, from, to]), [['done', 'l-mj-a', 'mj', own.id], ['again', 'mj-a--s-two', 'mj', own.id], ['right', 'mj-a', 'mj', own.id]]);
  const held = [...kept.held];
  assert.deepEqual([anew().givenBack, [...kept.held]], [[], held], 'the second start writes nothing');
  // One that goes after is not given again.
  kept.write(DONE, '[]');
  anew();
  assert.deepEqual(marked(kept, own.id).done, []);
});

test('a mark left behind is given back in no part where two hold the lesson, where none does, or where the lesson is still there', () => {
  const two = leftBy('mk', ({ kept, treeOf, course, own, other }) => {
    moves(moveIn(treeOf, course, 'f-mk-a', own, null));
    for (const [key, value] of [...kept.held]) if (key.startsWith(`moonforge.p.${own.id}.`)) kept.write(key.replace(own.id, other.id), value);
  });
  const none = leftBy('ml', ({ treeOf, course }) => void treeOf(course).remove('f-ml-a'));
  const still = leftBy('mm', ({ treeOf, course, own }) => void moves(moveIn(treeOf, course, 'f-mm-c', own, null)));
  for (const { kept, own, other, anew } of [two, none, still]) {
    const was = kept.read(DONE);
    assert.deepEqual(anew().givenBack, []);
    assert.deepEqual([marked(kept, own.id), marked(kept, other.id), kept.read(DONE)], [NONE, NONE, was]);
  }
});

test('a mark is given back also from a part that was deleted since, and what the lesson has where it stands is left as it is', () => {
  const { kept, own, anew } = leftBy('mn', ({ places, treeOf, course, own }) => {
    moves(moveIn(treeOf, course, ['f-mn-a', 'f-mn-b'], own, null));
    moves(places.removePart('mn'));
  });
  // Answered right again where it stands: that is newer than what was left behind.
  markRight(keptIn(kept, own.id), 'mn-a--s-two');
  anew();
  assert.deepEqual([marked(kept, own.id).done, marked(kept, own.id).right.sort(), marked(kept, own.id).again], [['l-mn-a'], ['mn-a', 'mn-a--s-two', 'mn-b'], []]);
});

test('a right step left behind whose code changed since where the lesson stands is given back as one to be answered again', () => {
  const was = { two: 'print(2)', three: 'print(3)  # said' };
  const kept = store();
  const places = starts(kept, ships('mo', py('mo', was)));
  const own = places.addPart('Mine', places.ownerOf('mo').id, false);
  // Put back as it came after it was right, so that nothing in the lesson is the learner's as it is moved.
  for (const [step, text] of Object.entries(was)) keptIn(kept, 'mo').write(`moonforge.code.mo-a--s-${step}`, text);
  moves(moveIn(treesOf(kept), places.partOf('mo')!, 'f-mo-a', own, null));
  markRight(keptIn(kept, 'mo'), 'mo-a', 'mo-a--s-two', 'mo-a--s-three');
  const said = JSON.parse(kept.read('moonforge.workspaces')!) as { came: string[] };
  kept.write('moonforge.workspaces', JSON.stringify({ ...said, came: said.came.filter((one) => one !== 'marks') }));
  starts(kept, ships('mo', py('mo', { two: 'print(4)', three: 'print(3)  # printed' })));
  assert.equal(treeIn(kept, own).words('mo-a--s-two'), 'print(4)');
  assert.deepEqual(marked(kept, own.id), { ...NONE, right: ['mo-a', 'mo-a--s-three'], again: ['mo-a--s-two'] });
});

test('where the courses cannot be read no mark is given back yet, and it is once they can', () => {
  const { kept, own, anew } = leftBy('mp', ({ treeOf, course, own }) => void moves(moveIn(treeOf, course, 'f-mp-a', own, null)));
  new Places(kept, []);
  assert.deepEqual(marked(kept, own.id), NONE);
  anew();
  assert.deepEqual(marked(kept, own.id), didA('mp'));
});
