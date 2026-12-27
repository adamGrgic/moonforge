import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { MoonGlass } from '../../../moonglass/src/core/app.ts';
import type { ProgramLab } from '../labs.ts';
import { Bench } from '../bench.ts';
import type { Shared } from '../shared.ts';
import { lineOf } from '../dropping.ts';
import { keptIn, Places, treeIn } from '../places.ts';
import { answerOf } from '../program.ts';
import { HAD, markDone } from '../progress.ts';
import type { Pack } from '../course/packs.ts';
import { packsOf } from '../course/packs.ts';
import { packed, partOf } from '../../scripts/courses.mjs';
import { screenOf } from '../seen.ts';
import { teach } from '../tree.ts';
import { undoSaid } from '../undoing.ts';
import { broughtOf, CHOSEN, Chosen, WRITING } from './chosen.ts';
import type { HallFile } from './file.ts';
import { CAR, JUDGE, READ, READINGS, ROLES, SORTED, works } from './small.ts';
import { order1Said, placedSaid } from './says.ts';
import { LAST, Shifts } from './shift.ts';
import { lessonFor, nextLesson, Standings, toMeasure } from './stand.ts';

const TEXT = JSON.stringify(CAR);
const HALL = { roles: ROLES, ships: { id: 'car', text: TEXT } };
const store = (held = new Map<string, string>()): Shared => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
const chosenIn = (kept: Shared) => new Chosen(kept, broughtOf(HALL)!);
/** The car factory with something of it another. */
const other = (change: (file: HallFile) => void): string => {
  const file = JSON.parse(TEXT) as HallFile;
  change(file);
  return JSON.stringify(file);
};
const VANS = other((file) => void (file.name = 'A van factory'));

test('what the build carried of a factory is taken where it is right, and where it is not, or is not there, there is none', () => {
  assert.equal(broughtOf(HALL)!.ships.file.name, CAR.name);
  for (const none of [undefined, null, {}, [], { roles: ROLES }, { ...HALL, roles: { roles: 1, orders: 3 } }, { ...HALL, ships: { id: 'car' } }, { ...HALL, ships: { id: 'car', text: '{' } }, { ...HALL, ships: { id: 'car', text: other((file) => void (file.line = [])) } }])
    assert.equal(broughtOf(none), null, JSON.stringify(none)?.slice(0, 40));
});

test('until a factory is chosen the one that ships is what a lesson works on, and nothing is kept for it', () => {
  const held = new Map<string, string>();
  const chosen = chosenIn(store(held));
  assert.deepEqual([chosen.made, chosen.file, chosen.before, chosen.writing], [false, chosen.ships.file, null, null]);
  assert.equal(held.size, 0);
});

test('one press takes the factory that ships, kept by its name alone, so that a newer one reaches whoever took it', () => {
  const held = new Map<string, string>();
  const chosen = chosenIn(store(held));
  let told = 0;
  chosen.listen(() => (told += 1));
  chosen.take();
  assert.deepEqual([chosen.made, chosen.isShipped, told], [true, true, 1]);
  assert.deepEqual(JSON.parse(held.get(CHOSEN)!), { v: 1, now: { ships: 'car' }, before: null });
  const newer = new Chosen(store(held), broughtOf({ ...HALL, ships: { id: 'car', text: VANS } })!);
  assert.deepEqual([newer.made, newer.file.name], [true, 'A van factory']);
  chosen.take();
  assert.equal(JSON.parse(held.get(CHOSEN)!).before, null, 'taken again it is no other one');
});

test('a file with something wrong is refused in sentences and the factory stays as it was; a right one is taken, and the one before can be taken back', () => {
  const chosen = chosenIn(store());
  chosen.take();
  assert.ok(chosen.use('{ "hall": 1').length > 0);
  assert.equal(chosen.file, chosen.ships.file);
  assert.deepEqual(chosen.use(VANS), []);
  assert.deepEqual([chosen.file.name, chosen.isShipped, chosen.before], ['A van factory', false, CAR.name]);
  assert.equal(chosen.file, chosen.file, 'the same file is the same thing until it is another');
  chosen.back();
  assert.deepEqual([chosen.isShipped, chosen.before], [true, 'A van factory']);
  chosen.use(TEXT);
  assert.equal(chosen.isShipped, true, 'the file that ships, used as it is, is the one that ships');
});

test('what is being written is kept, and is no factory until it is used', () => {
  const held = new Map<string, string>();
  const chosen = chosenIn(store(held));
  chosen.take();
  chosen.write('{ "hall": 1');
  assert.deepEqual([chosen.writing, chosen.file], ['{ "hall": 1', chosen.ships.file]);
  assert.equal(chosenIn(store(held)).writing, '{ "hall": 1', 'the next time too');
  chosen.write(chosen.text);
  assert.equal(chosen.writing, null);
  chosen.write(VANS);
  chosen.use(VANS);
  assert.deepEqual([chosen.writing, held.get(WRITING)], [null, '']);
});

test('Undo of the file in use put back gives back what was being written, and where something was written since, that stays and it is said', () => {
  const said: string[] = [];
  const stop = undoSaid.add((one) => said.push(one));
  const chosen = chosenIn(store());
  chosen.write('{ "hall": 1');
  chosen.letGo()();
  assert.deepEqual([chosen.writing, said], ['{ "hall": 1', []]);
  const back = chosen.letGo();
  assert.equal(chosen.writing, null);
  chosen.write('{ "hall": 2');
  back();
  assert.deepEqual([chosen.writing, said], ['{ "hall": 2', ['The factory file stays as it is: you wrote in it since.']]);
  // Used since, what was written then is the factory, and nothing is in the way.
  const again = chosen.letGo();
  chosen.write(VANS);
  chosen.use(VANS);
  again();
  assert.deepEqual([chosen.writing, chosen.text, said.length], ['{ "hall": 2', VANS, 1]);
  stop();
});

test('a file that was right and no longer fits is kept as it was written, and the one that ships stands in its place', () => {
  const held = new Map([[CHOSEN, JSON.stringify({ v: 1, now: { text: '{ "hall": 9 }' }, before: null })]]);
  const chosen = chosenIn(store(held));
  assert.ok(chosen.made && chosen.amiss.length > 0);
  assert.deepEqual([chosen.file, chosen.text], [chosen.ships.file, '{ "hall": 9 }']);
  for (const torn of ['nonsense', '{}', '{"v":2}']) assert.equal(chosenIn(store(new Map([[CHOSEN, torn]]))).made, false, torn);
});

/** The hall as the app puts it together: the lessons of `works`, the shift, and the factory that is chosen. */
function hall() {
  const all = works();
  const chosen = chosenIn(all.kept);
  const fits = () => void (all.on.factory = chosen.file);
  fits();
  const app = { frames: { keepGoing: () => () => {}, invalidate: () => {} } } as unknown as MoonGlass;
  const shifts = new Shifts({ app, kept: all.kept, now: () => (chosen.made ? all.now() : null) });
  chosen.listen(() => (fits(), shifts.look()));
  shifts.see(true);
  return { ...all, chosen, shifts };
}

test('the hall is empty until a factory is chosen, and then its shift is there at once, with no reload', () => {
  const { held, chosen, shifts } = hall();
  assert.deepEqual([shifts.player, shifts.made, held.has(LAST)], [null, null, false]);
  chosen.take();
  assert.ok(shifts.player && shifts.made && shifts.model);
  assert.equal(shifts.now!.file, chosen.file);
});

test('another factory is a new shift, and what was measured on the one before is to be measured again, until that one is taken back', () => {
  const { now, finishes, chosen, shifts } = hall();
  chosen.take();
  finishes(READ, READINGS);
  finishes(JUDGE, SORTED);
  shifts.look();
  const was = shifts.made!;
  assert.deepEqual(toMeasure(now()!), []);
  assert.deepEqual(chosen.use(other((file) => void (file.products[0]!.name = 'Coupe'))), []);
  assert.notEqual(shifts.made!.of, was.of);
  assert.deepEqual(toMeasure(now()!).map((one) => one.step), ['orders.read', 'inspect.judge']);
  assert.deepEqual([now()!.lit, now()!.results], [['orders.read', 'inspect.judge'], {}], 'every lesson done stays done');
  chosen.back();
  assert.deepEqual([toMeasure(now()!), shifts.made!.of], [[], was.of]);
});

test('a factory called something else makes the same data, and nothing is measured again for it', () => {
  const { now, finishes, chosen } = hall();
  chosen.take();
  finishes(JUDGE, SORTED);
  chosen.use(VANS);
  assert.deepEqual(toMeasure(now()!), []);
});

test('from the empty hall through both lessons: an order nobody has read, the lesson that reads it, what became of it, and the next lesson', async () => {
  const { held, kept, now, on, chosen, shifts } = hall();
  assert.equal(shifts.made, null);
  chosen.take();
  const first = order1Said(now()!)!;
  assert.match(first.says[0]!, /^Nobody has read it yet\..+Your first lesson reads it\.$/);
  /** The lesson Continue goes to, checked right on its page with what its check hands over. */
  const learns = async (result: unknown) => {
    const next = nextLesson(now()!)!;
    const bench = new Bench(keptIn(kept, next.part), next.part, { ships: true });
    [bench.factory, bench.roles] = [on.factory, on.roles];
    bench.programs.runner = { ready: async () => true, ask: async () => true, send: async () => ({ run: { outcome: { exit: 0, output: `@ok one\n@result ${JSON.stringify(result)}\n`, errors: '' } } }) } as unknown as NonNullable<Bench['programs']['runner']>;
    bench.open(next.file);
    const lab = bench.lab as ProgramLab;
    const text = bench.codeOf(next.file);
    const came = await bench.runFile({ id: next.file, name: bench.tree.get(next.file)!.name }, true);
    assert.equal(bench.said(answerOf(lab, came!), { file: next.file, text }).right, true);
    markDone(kept, lineOf(next.part, next.lesson));
    shifts.look();
    return placedSaid(now()!, lessonFor(now()!, next.step)!)!.says;
  };
  assert.match(await learns({ ...READINGS, first: { colour: 'Purple' } }), /^Order reading is in place\. Of 400, it read 40/);
  const read = order1Said(now()!)!;
  assert.equal(read.words, first.words);
  assert.match(read.says[0]!, /^In your lesson, your reader read its colour as Purple, where .+ was ordered\.$/);
  assert.equal(nextLesson(now()!)!.step, 'inspect.judge');
  assert.match(await learns(SORTED), /^Fault finding is in place\. On cars it had not seen, it missed 12 of 100/);
  assert.equal(nextLesson(now()!), null);
  assert.deepEqual([shifts.made!.lit, shifts.last?.made.lit], [['orders.read', 'inspect.judge'], ['orders.read']], 'the shift with both is beside the one with the first');
  assert.ok(held.has(LAST));
});

// ——— The package beside the app, and not ———

const course = (id: string, name: string, step: string, data: string) => partOf(`workspace: ${id} | ${name}
in: factoryhall | Factory
project: ${id}1 | 1 · First

# A lesson of ${id}
\`\`\`hall
step: ${step}
data: ${data}
\`\`\`
Words of a {product}.

> **Try it.** Do.

\`\`\`python start ${id}.py
a = 1
\`\`\`
\`\`\`python tests
check('one', lambda: a, 2)
\`\`\`
\`\`\`done
Every {product} is read.
\`\`\`
\`\`\`python answer
a = 2
\`\`\`
`, `${id}.md`);
const PACKAGE = packsOf(packed([course('fread', '1 · Orders', 'orders.read', 'orders plain 300 hard 100'), course('fjudge', '2 · Inspection', 'inspect.judge', 'cars good 300 faulty 100')]));

/** What is kept, but for the package's own, the hall's and its two parts', the lists of the workspaces and of what shipped, which are read
 *  as workspaces, and the list of the lessons given, which is read as lessons. */
const kept = (held: Map<string, string>) => [...held].filter(([key]) => !/^moonforge\.(hall\.|p\.(fread|fjudge)1\.|workspaces$|shipped$|lessons\.had$)/.test(key)).sort();
/** The lessons that were ever given here. */
const given = (held: Map<string, string>): string[] => JSON.parse(held.get(HAD) ?? '[]');
const spaces = (places: Places) => places.workspaces.map((one) => one.name);

test('with the package a workspace called Factory is beside AI Fundamentals, which is as it was; without it there is none, and no lesson finds a factory', () => {
  teach(PACKAGE, true);
  const without = new Places(store(), [], { known: true });
  assert.deepEqual(spaces(without), ['AI Fundamentals']);
  const beside = new Places(store(), PACKAGE, { known: true });
  assert.deepEqual(spaces(beside), ['AI Fundamentals', 'Factory']);
  assert.deepEqual(beside.workspaces[0], without.workspaces[0]);
  assert.deepEqual([beside.workspace.name, beside.part.id], ['AI Fundamentals', without.part.id], 'and the app opens where it always did');
  assert.deepEqual(beside.workspaces[1]!.projects.map((one) => one.name), ['1 · Orders', '2 · Inspection']);
  const stood = new Standings({ kept: store(), factory: () => CAR, roles: () => ROLES, workspaces: () => without.workspaces, treeOf: (part) => treeIn(store(), part) });
  assert.equal(stood.now(), null);
});

test('an install with work in it is given Factory beside it, and the package taken away leaves everything else as it was', () => {
  const held = new Map<string, string>();
  const first = new Places(store(held), [], { known: true });
  first.addProject('My own', { part: 'Tries' });
  treeIn(store(held), first.part).add('program', 'mine.py', null, { text: 'x = 1' });
  store(held).write('moonforge.p.loop.moonforge.code.loop', 'li t0, 9');
  const before = { all: structuredClone(new Places(store(held), [], { known: true }).workspaces), kept: kept(held), given: given(held) };
  const places = new Places(store(held), PACKAGE, { known: true });
  assert.deepEqual(spaces(places), ['AI Fundamentals', 'Factory']);
  assert.deepEqual(places.workspaces[0], before.all[0]);
  chosenIn(store(held)).take();
  const gone = new Places(store(held), [], { known: true });
  assert.deepEqual(gone.workspaces, before.all);
  assert.deepEqual(kept(held), before.kept);
  assert.deepEqual(given(held), [...before.given, 'fread1-fread', 'fjudge1-fjudge'], 'its two lessons were given, and that is remembered: one taken away is not offered when it is back');
  // Back beside the app, it is there again, and so is the choice.
  assert.deepEqual(spaces(new Places(store(held), PACKAGE, { known: true })), ['AI Fundamentals', 'Factory']);
  assert.equal(chosenIn(store(held)).made, true);
});

test('beside a package whose workspace has the id factory, which people have already, Factory is another, and the hall is in it', () => {
  const FACTORY = { id: 'factory', name: 'Computing, seen in a factory' };
  const belts: Pack[] = [{ ...FACTORY, in: FACTORY, parts: [{ id: 'fbelt1', name: '1 · Belts', lessons: [] }] }];
  teach([...belts, ...PACKAGE], true);
  /** The workspace of each lesson that builds a step of the hall. */
  const hallIn = (places: Places) => {
    const now = new Standings({ kept: store(), factory: () => CAR, roles: () => ROLES, workspaces: () => places.workspaces, treeOf: (part) => treeIn(store(), part) }).now()!;
    return now.lessons.map(({ part }) => places.workspaces.find((one) => one.projects.some((each) => each.parts.some(({ id }) => id === part)))!.name);
  };
  const held = new Map<string, string>();
  const first = new Places(store(held), belts, { known: true });
  first.goTo('fbelt1');
  const before = structuredClone(first.workspaces);
  const places = new Places(store(held), [...belts, ...PACKAGE], { known: true });
  assert.deepEqual(spaces(places), ['AI Fundamentals', FACTORY.name, 'Factory']);
  assert.deepEqual([places.workspaces.slice(0, 2), places.workspace.name], [before, FACTORY.name], 'what they have is as it was, and open');
  assert.deepEqual(hallIn(places), ['Factory', 'Factory']);
  // Whoever opened the app while both packages gave that id has the hall's projects in the other's workspace, until this one says its own.
  const mixed = new Map<string, string>();
  new Places(store(mixed), [...belts, ...PACKAGE.map((one) => ({ ...one, in: { id: 'factory', name: 'Factory' } }))], { known: true }).goTo('fread1');
  const parted = new Places(store(mixed), [...belts, ...PACKAGE], { known: true });
  assert.deepEqual([spaces(parted), parted.workspaces[1]], [spaces(places), { ...before[1]!, last: FACTORY.id }]);
  assert.deepEqual([hallIn(parted), parted.workspace.name, parted.part.id], [['Factory', 'Factory'], 'Factory', 'fread1']);
});

test('a lesson run before a factory was chosen works on the one that ships, and that is then chosen', async () => {
  teach(PACKAGE, true);
  const own = store();
  const chosen = chosenIn(own);
  const bench = new Bench(own, 'fread1', { ships: true });
  [bench.factory, bench.roles] = [chosen.file, chosen.roles];
  bench.onHall = () => void (chosen.made || chosen.take());
  const sent: string[] = [];
  bench.programs.runner = { ready: async () => true, ask: async () => true, send: async (said: { code: string }) => (sent.push(said.code), { stage: 'run', output: '', errors: '', exit: 0, ms: 1, stopped: null }) } as unknown as NonNullable<Bench['programs']['runner']>;
  const file = bench.tree.listed().find((one) => one.kind === 'program')!;
  assert.equal(chosen.made, false, 'opened, it is only read');
  await bench.runFile({ id: file.id, name: file.name });
  assert.equal(chosen.made, true);
  assert.match(sent[0] ?? '', /HALL/);
});

test('the words of a lesson, and what is said once it is right, have the factory’s own names, and what is written keeps its braces', () => {
  teach(PACKAGE, true);
  const bench = new Bench(store(), 'fread1', { ships: true });
  const lesson = bench.tree.listed().find((one) => one.kind === 'lesson')!;
  const file = bench.tree.listed().find((one) => one.kind === 'program')!;
  const words = bench.codeOf(lesson.id);
  assert.match(words, /Words of a \{product\}\./);
  assert.equal(bench.inWords(words, lesson), words, 'with no factory they are as they were written');
  [bench.factory, bench.roles] = [CAR, ROLES];
  assert.match(bench.inWords(words, lesson), /Words of a car\./);
  const { done } = bench.tree.labOf(file) as ProgramLab;
  assert.equal(bench.said({ right: true, says: done!, markdown: true }, { file: file.id, text: bench.codeOf(file.id) }).says, 'Every car is read.');
  assert.deepEqual(bench.namesIn(words, lesson), [['product', 'car']]);
  // The agent reads the words as they are written, and what the page shows in the place of each.
  const seen = screenOf(bench, { open: ['Notebook'], chosen: '', where: 'Factory.' });
  assert.match(seen, /Words of a \{product\}\./);
  assert.match(seen, /the factory's own names, where the text has braces: \{product\} as "car"/);
  const plain = new Bench(store(), 'loop', { ships: true });
  [plain.factory, plain.roles] = [CAR, ROLES];
  assert.equal(plain.inWords('A {product}.'), 'A {product}.', 'a lesson of nothing in the factory is left alone');
});
