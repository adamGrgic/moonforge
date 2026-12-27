// What was deleted can be put back later: after a reload, from another window and a week on (docs/decisions/0042). The course and the parts
// here are the tests' own, and what is deleted goes by the class the page and the agent delete with.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { doAct } from './ask/helper.ts';
import { Bench } from './bench.ts';
import { changesOn, moveIn, partsFrom } from './changing.ts';
import type { Pack, Taught } from './course/packs.ts';
import { packsOf } from './course/packs.ts';
import type { CameBack } from './deleted.ts';
import { cameSaid, DELETED, Deleted, MOST, MOST_BYTES } from './deleted.ts';
import { doIn } from './doing.ts';
import { dropIn, lineOf } from './dropping.ts';
import type { Part } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { DONE, doneIn, markDone, markRight, RIGHT, rightIn } from './progress.ts';
import { projectNodes } from './projectlines.ts';
import type { Shared } from './shared.ts';
import { SETS, teach } from './tree.ts';
import { undoSaid } from './undoing.ts';

/** What is kept, seen by as many windows as are opened on it: each hears what the others write. */
function shelf(held = new Map<string, string>()) {
  const windows: { heard: Set<(key: string, value: string) => void> }[] = [];
  const open = (): Shared => {
    const mine = { heard: new Set<(key: string, value: string) => void>() };
    windows.push(mine);
    return {
      read: (key) => held.get(key) ?? null,
      write: (key, value) => {
        if (held.get(key) === value) return;
        held.set(key, value);
        for (const one of windows) if (one !== mine) for (const heard of one.heard) heard(key, value);
      },
      lasting: true,
      listen: (heard) => (mine.heard.add(heard), () => void mine.heard.delete(heard)),
    };
  };
  return { held, open };
}

/** A course's lessons, one for each letter, each with a file. */
const course = (part: string, letters: string) => [...letters].map((one, at) => ({ id: `${part}-${one}`, title: `${at + 1} · Lesson ${one}`, lesson: `Words of ${one}.\n\n\`\`\`file\n${one}.py\n\`\`\``, file: `${one}.py`, start: `# ${one}`, tests: 'check()' }));
const ships = (part: string, letters = 'abc'): Pack[] => {
  const packs = packsOf([{ id: `${part}c`, name: 'Course', parts: [{ id: part, name: '1 · Numbers', lessons: course(part, letters) }] }]);
  SETS[part] = packs[0]!.parts[0]!.lessons as Taught[];
  teach([], true);
  return packs;
};

/** The app as one window opens it: all is read anew, as after a reload. */
const opened = (kept: Shared, packs: Pack[]) => {
  const places = new Places(kept, packs, { known: true });
  const treeOf = (part: Part) => treeIn(kept, part);
  return { kept, places, treeOf, deleted: new Deleted(places, treeOf) };
};
type On = ReturnType<typeof opened>;
const did = <T,>(came: T | string): T => (typeof came === 'string' ? assert.fail(came) : came);
const back = (on: On, at = 0): CameBack => did(on.deleted.putBack(on.deleted.list()[at]!.id));

/** The course in a project, and beside it a part of one's own: a folder with a file, a lesson and a folder in it, and a file after it. */
function begun(id: string) {
  const { held, open } = shelf();
  const packs = ships(id);
  const kept = open();
  const on = opened(kept, packs);
  const project = on.places.ownerOf(id).id;
  const own = on.places.addPart('Mine', project, false);
  const other = on.places.addPart('Other', project, false);
  const tree = on.treeOf(own);
  const first = tree.add('assembly', 'first.s', null, { text: 'li a0, 1' });
  const folder = tree.add('folder', 'Sums', null);
  const file = tree.add('program', 'sum.py', folder.id, { text: 'print(3)' });
  const lesson = tree.get(tree.addLesson({ title: 'What a sum is', text: 'A sum is one number.', files: [{ kind: 'assembly', text: 'add a0, a0, a1' }] }, undefined, folder.id).in)!;
  const last = tree.add('shader', 'last.glsl', null, { text: '// last' });
  markDone(kept, lineOf(own.id, tree.children(lesson.id).find((one) => one.kind === 'lesson')!.id));
  markDone(kept, lineOf(id, `l-${id}-b`));
  markRight(keptIn(kept, id), `${id}-b`);
  return { ...on, held, project, own, other, first, folder, file, lesson, last, id, packs, reload: () => opened(open(), packs) };
}
/** All there is, with its words, what is done and what is right. */
const everything = ({ places, treeOf, kept }: On) => JSON.stringify([
  places.workspaces.map((space) => [space.id, space.name, space.projects.map((one) => [one.id, one.name, one.parts.map((part) => [part.id, part.name, treeOf(part).listed(), treeOf(part).listed().map((each) => treeOf(part).words(each.id)), [...rightIn(keptIn(kept, part.id).read(RIGHT))]])])]),
  [...doneIn(kept.read(DONE))],
]);
const names = (on: On, part: Part, from: string | null = null) => on.treeOf(part).children(from).filter((one) => one.kind !== 'conversation').map((one) => one.name);
/** What Undo said of what it left, as it is pressed. */
const saidOf = (undo: () => void): string[] => {
  const said: string[] = [];
  const stop = undoSaid.add((one) => said.push(one));
  undo();
  stop();
  return said;
};

const KINDS: readonly [string, string, (on: ReturnType<typeof begun>) => (() => void) | string][] = [
  ['a file', 'Program', (on) => on.deleted.remove(on.own, on.file.id)],
  ['a lesson of one’s own', 'Lesson', (on) => on.deleted.remove(on.own, on.lesson.id)],
  ['a folder with all in it', 'Folder with', (on) => on.deleted.remove(on.own, on.folder.id)],
  ['a lesson that ships', 'Lesson', (on) => on.deleted.remove(on.places.partOf(on.id)!, `f-${on.id}-b`)],
  ['a part of one’s own', 'Part', (on) => on.deleted.removePlace('part', on.own.id)],
  ['a part that ships', 'Part', (on) => on.deleted.removePlace('part', on.id)],
  ['a project', 'Project with 3 parts', (on) => on.deleted.removePlace('project', on.project)],
  ['a workspace', 'Workspace with', (on) => on.deleted.removePlace('workspace', on.places.workspaces.find((one) => one.projects.some((each) => each.id === on.project))!.id)],
];
for (const [n, [what, kind, remove]] of KINDS.entries())
  test(`${what} deleted, and put back after a reload, is in its place with its words and its done marks`, () => {
    const on = begun(`da${n}`);
    // There is always another project and another workspace, so that each can go.
    const space = on.places.workspaces.find((one) => one.projects.some((each) => each.id === on.project))!;
    if (space.projects.length === 1) (on.places.goWorkspace(space.id), on.places.addProject('Beside', { go: false }));
    if (on.places.workspaces.length === 1) on.places.addWorkspace('Another', false);
    const was = everything(on.reload());
    did(remove(on));
    const now = on.reload();
    assert.notEqual(everything(now), was);
    const list = now.deleted.list();
    assert.equal(list.length, 1, 'one deletion is one line');
    assert.ok(list[0]!.what.startsWith(kind), list[0]!.what);
    assert.equal(list[0]!.waits, null);
    assert.ok(Math.abs(Date.now() - list[0]!.at) < 60_000);
    back(now);
    assert.equal(everything(now), was);
    assert.equal(everything(on.reload()), was, 'and after another reload');
    assert.deepEqual(on.reload().deleted.list(), []);
  });

test('each line says its name, what it is and where it stood, the last deleted first', () => {
  const on = begun('db');
  const [space, project] = [on.places.workspaces.find((one) => one.projects.some((each) => each.id === on.project))!.name, on.places.ownerOf('db').name];
  did(on.deleted.remove(on.own, on.file.id));
  did(on.deleted.remove(on.own, on.folder.id));
  did(on.deleted.removePlace('part', on.other.id));
  assert.deepEqual(on.reload().deleted.list().map(({ name, what, where }) => [name, what, where]), [
    ['Other', 'Part', `${space} / ${project}`],
    ['Sums', 'Folder with 3 things', `${space} / ${project} / Mine`],
    ['sum.py', 'Program', `${space} / ${project} / Mine / Sums`],
  ]);
});

test('three deleted, and put back in any order each after a reload, stand in their old order', () => {
  const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const [n, out] of orders.entries()) for (const [m, into] of orders.entries()) {
    const on = begun(`dc${n}${m}`);
    const was = everything(on.reload());
    const three = [on.first, on.folder, on.last];
    for (const at of out) did(on.reload().deleted.remove(on.own, three[at]!.id));
    for (const at of into) {
      const now = on.reload();
      did(now.deleted.putBack(now.deleted.list().find((one) => one.name === three[at]!.name)!.id));
    }
    assert.deepEqual(names(on.reload(), on.own), ['first.s', 'Sums', 'last.glsl'], `${out} then ${into}`);
    assert.equal(everything(on.reload()), was, `${out} then ${into}`);
  }
});

test('where its folder is gone since it goes to the end of its part, and says so', () => {
  const on = begun('dd');
  did(on.deleted.remove(on.own, on.file.id));
  did(on.deleted.remove(on.own, on.folder.id));
  const now = on.reload();
  assert.match(cameSaid(back(now, 1)), /^sum\.py is back in the part Mine of .+\. The folder it was in is gone, so it is at the end of the part$/);
  assert.equal(names(now, on.own).at(-1), 'sum.py');
  assert.equal(now.treeOf(on.own).words(on.file.id), 'print(3)');
  back(now);
  assert.deepEqual(names(now, on.own, on.folder.id), [on.lesson.name], 'and the folder comes back with what went with it');
});

test('where its name was taken since, the newer one keeps it with its words, and this one gets a free one: a file, a part, a project and a workspace', () => {
  const on = begun('de');
  did(on.deleted.remove(on.own, on.first.id));
  const newer = on.treeOf(on.own).add('assembly', 'first.s', null, { text: 'nop' });
  const now = on.reload();
  assert.match(cameSaid(back(now)), /^first 2\.s is back in the part Mine.+It was called first\.s, which is the name of another there now$/);
  const tree = now.treeOf(on.own);
  assert.deepEqual([tree.get(newer.id)?.name, tree.words(newer.id), tree.words(on.first.id)], ['first.s', 'nop', 'li a0, 1']);

  did(now.deleted.removePlace('part', on.other.id));
  const part = now.places.addPart('other', on.project, false);
  assert.equal(back(now).name, 'Other 2');
  assert.equal(now.places.partOf(part.id)?.name, 'other');

  const project = now.places.addProject('Kept', { go: false });
  did(now.deleted.removePlace('project', project.id));
  now.places.addProject('Kept', { go: false });
  assert.equal(back(now).name, 'Kept 2');

  const space = now.places.addWorkspace('Room', false);
  did(now.deleted.removePlace('workspace', space.id));
  now.places.addWorkspace('Room', false);
  assert.equal(back(now).name, 'Room 2');
});

test('where its part was deleted too the line says to put that back first, and once that is back it goes to its old place', () => {
  const on = begun('df');
  const was = everything(on.reload());
  did(on.deleted.remove(on.own, on.file.id));
  did(on.deleted.removePlace('part', on.own.id));
  const now = on.reload();
  const [part, file] = now.deleted.list();
  assert.equal(part!.waits, null);
  assert.equal(file!.waits, 'The part Mine it was in was deleted too: put Mine back first.');
  assert.equal(now.deleted.putBack(file!.id), file!.waits, 'and pressed all the same it changes nothing');
  assert.equal(now.deleted.list().length, 2);
  did(now.deleted.putBack(part!.id));
  assert.equal(now.deleted.list()[0]!.waits, null);
  did(now.deleted.putBack(file!.id));
  assert.equal(everything(now), was);
});

test('a thing whose part, project and workspace were deleted one after the other names the one that can be put back now', () => {
  const on = begun('dg');
  const space = on.places.workspaces.find((one) => one.projects.some((each) => each.id === on.project))!;
  if (space.projects.length === 1) (on.places.goWorkspace(space.id), on.places.addProject('Beside', { go: false }));
  on.places.addWorkspace('Another', false);
  const project = on.places.ownerOf('dg').name;
  did(on.deleted.remove(on.own, on.file.id));
  did(on.deleted.removePlace('part', on.own.id));
  did(on.deleted.removePlace('project', on.project));
  did(on.deleted.removePlace('workspace', space.id));
  const now = on.reload();
  const waits = () => now.deleted.list().map((one) => one.waits?.replace(/^.*: /, '') ?? null);
  assert.deepEqual(waits(), [null, ...Array(3).fill(`put ${space.name} back first.`)]);
  back(now);
  assert.deepEqual(waits(), [null, ...Array(2).fill(`put ${project} back first.`)]);
  back(now);
  assert.deepEqual(waits(), [null, 'put Mine back first.']);
  back(now);
  back(now);
  assert.equal(now.treeOf(on.own).words(on.file.id), 'print(3)');
});

test('Undo of a part whose project was deleted since says why it is not back, and it can be put back from the list after', () => {
  const on = begun('dh');
  on.places.goWorkspace(on.places.workspaces.find((one) => one.projects.some((each) => each.id === on.project))!.id);
  on.places.addProject('Beside', { go: false });
  const undo = did(on.deleted.removePlace('part', on.own.id));
  const project = on.places.ownerOf('dh').name;
  did(on.deleted.removePlace('project', on.project));
  assert.deepEqual(saidOf(undo), [`Mine is not back. The project ${project} it was in was deleted too: put ${project} back first. Both are under Deleted… in the Project menu.`]);
  back(on);
  back(on);
  assert.deepEqual(names(on, on.places.partOf(on.own.id)!), ['first.s', 'Sums', 'last.glsl']);
});

test('of fifty-one deleted the oldest is not in the list, and its words are where they were', () => {
  const on = begun('di');
  const tree = on.treeOf(on.other);
  const made = Array.from({ length: MOST + 1 }, (_, n) => tree.add('assembly', `f${n}.s`, null, { text: `# ${n}` }));
  for (const one of made) did(on.deleted.remove(on.other, one.id));
  const now = on.reload();
  assert.deepEqual(now.deleted.list().map((one) => one.name), made.slice(1).reverse().map((one) => one.name));
  assert.equal(keptIn(now.kept, on.other.id).read(`moonforge.code.${made[0]!.id}`), '# 0');
});

test('a list over its size loses the oldest until it fits, and the newest stays however large it is', () => {
  const on = begun('dj');
  const large = (name: string, things: number) => {
    const tree = on.treeOf(on.other);
    const folder = tree.add('folder', name, null);
    // Written as a tree is kept, since making so many one by one is slow.
    const key = `moonforge.p.${on.other.id}.tree`;
    const all = JSON.parse(on.held.get(key) ?? assert.fail(`nothing is kept under ${key}`)) as unknown[];
    on.held.set(key, JSON.stringify([...all, ...Array.from({ length: things }, (_, n) => ({ id: `${folder.id}-${n}`, kind: 'assembly', name: `a file of some length ${n}.s`, in: folder.id }))]));
    did(on.deleted.remove(on.other, folder.id));
  };
  const size = () => new TextEncoder().encode(on.held.get(DELETED)!).length;
  for (const name of ['One', 'Two', 'Three', 'Four']) large(name, 1000);
  const left = on.reload().deleted.list().map((one) => one.name);
  assert.ok(left.length < 4 && left.length > 0, left.join());
  assert.deepEqual(left, ['Four', 'Three', 'Two', 'One'].slice(0, left.length));
  assert.ok(size() <= MOST_BYTES + 4096, `${size()} bytes`);
  large('Whole', 5000);
  assert.ok(size() > MOST_BYTES);
  assert.deepEqual(on.reload().deleted.list().map((one) => one.name), ['Whole']);
  const now = on.reload();
  back(now);
  assert.equal(now.treeOf(on.other).children(null).some((one) => one.name === 'Whole'), true);
});

test('Undo in the notice takes the line away, and pressed after the list put it back it changes nothing', () => {
  const on = begun('dk');
  const was = everything(on.reload());
  did(on.deleted.remove(on.own, on.folder.id))();
  assert.deepEqual([on.deleted.list(), everything(on)], [[], was]);

  const undo = did(on.deleted.remove(on.own, on.folder.id));
  back(on);
  // Moved on since to another part: it is not doubled.
  did(moveIn(on.treeOf, on.own, on.folder.id, on.other, null));
  const then = everything(on);
  undo();
  assert.equal(everything(on), then);
});

test('put back in one window it leaves the list of the other, and pressed there too nothing happens twice', () => {
  const on = begun('dl');
  const other = on.reload();
  let heard = 0;
  const stop = other.deleted.listen(() => (heard += 1));
  did(on.deleted.remove(on.own, on.file.id));
  assert.equal(other.deleted.list().length, 1);
  assert.ok(heard > 0, 'the other window hears of it');
  const { id } = other.deleted.list()[0]!;
  heard = 0;
  back(on);
  assert.ok(heard > 0);
  assert.deepEqual(other.deleted.list(), []);
  const was = everything(on.reload());
  assert.equal(typeof other.deleted.putBack(id), 'string');
  assert.equal(everything(on.reload()), was);
  stop();
  heard = 0;
  did(on.deleted.remove(on.own, on.file.id));
  assert.equal(heard, 0);
});

test('what the app takes out by itself is not in the list: things moved to another part or made parts, each undone too, and a part taken back', () => {
  const on = begun('dm');
  const undo = did(moveIn(on.treeOf, on.own, [on.folder.id, on.last.id], on.other, null));
  assert.deepEqual(on.deleted.list(), []);
  undo();
  const parts = did(partsFrom(on.places, on.treeOf, on.own, [on.folder.id, on.first.id], on.project));
  assert.deepEqual(on.deleted.list(), []);
  parts();
  assert.deepEqual(on.reload().deleted.list(), []);
  assert.equal(on.held.has(DELETED), false);
});

test('a lesson that ships, deleted and put back, is offered no second time as a new one', () => {
  const on = begun('dn');
  did(moveIn(on.treeOf, on.places.partOf('dn')!, ['f-dn-a', 'f-dn-b', 'f-dn-c'], on.own, null));
  did(on.deleted.remove(on.own, 'f-dn-b'));
  assert.deepEqual(on.reload().places.newLessons(), []);
  const now = on.reload();
  back(now);
  assert.deepEqual(on.reload().places.newLessons(), []);
  assert.deepEqual(now.treeOf(on.own).all.filter((one) => one.lab === 'dn-b').map((one) => one.id).length, on.treeOf(on.own).all.filter((one) => one.lab === 'dn-a').length);
});

test('a lesson that ships, put back once a newer version of it came, is brought up to that version, and one that was changed keeps its words', () => {
  const on = begun('dp');
  on.treeOf(on.places.partOf('dp')!).change('dp-c', '# mine');
  for (const one of ['b', 'c']) did(on.deleted.remove(on.places.partOf('dp')!, `f-dp-${one}`));
  const next = packsOf([{ id: 'dpc', name: 'Course', parts: [{ id: 'dp', name: '1 · Numbers', lessons: course('dp', 'abc').map((one) => ({ ...one, start: `${one.start} mended` })) }] }]);
  SETS.dp = next[0]!.parts[0]!.lessons as Taught[];
  teach([], true);
  const { open } = shelf(on.held);
  const now = opened(open(), next);
  assert.equal(now.treeOf(now.places.partOf('dp')!).words('dp-a'), '# a mended');
  back(now);
  back(now);
  const then = opened(open(), next);
  const tree = then.treeOf(then.places.partOf('dp')!);
  assert.deepEqual([tree.words('dp-b'), tree.words('dp-c')], ['# b mended', '# mine']);
});

test('the list has no words of a lesson until a newer version passes it over while it is out, and then what is needed to merge that: an update waits still, and one no longer shipped has its words', () => {
  const on = begun('dv');
  const course1 = on.places.partOf('dv')!;
  on.treeOf(course1).change('dv-b', '# mine');
  for (const one of ['b', 'c']) did(on.deleted.remove(course1, `f-dv-${one}`));
  assert.equal(/Words of|# c/.test(on.held.get(DELETED)!), false);
  const lessons = course('dv', 'ab').map((one) => ({ ...one, start: `${one.start} mended` }));
  const next = packsOf([{ id: 'dvc', name: 'Course', parts: [{ id: 'dv', name: '1 · Numbers', lessons }] }]);
  SETS.dv = next[0]!.parts[0]!.lessons as Taught[];
  teach([], true);
  const { open } = shelf(on.held);
  const tree = (one: On) => one.treeOf(one.places.partOf('dv')!);
  // The app is opened twice before anything is put back: what was taken first is what is kept.
  for (const _ of [1, 2]) tree(opened(open(), next)).words('dv-a');
  assert.ok(/# c/.test(on.held.get(DELETED)!));
  const now = opened(open(), next);
  back(now);
  back(now);
  const then = tree(opened(open(), next));
  assert.deepEqual([then.words('dv-b'), then.update('dv-b')], ['# mine', [{ field: 'code', mine: '# mine', theirs: '# b mended' }]]);
  // Nobody had changed the other one: they put it back, so it stays as one no longer shipped that is theirs, and does not go by itself.
  for (const each of [tree(now), then, tree(opened(open(), next))]) {
    assert.deepEqual([each.words('dv-c'), each.words('l-dv-c').startsWith('Words of c.'), each.isGone(each.get('f-dv-c'))], ['# c', true, true]);
  }
});

test('a list that cannot be read is empty, and what is deleted after it is in it', () => {
  for (const [n, text] of ['{', 'null', '[]', '{"v":1}', '{"v":1,"all":[{"id":3},null,"x"],"back":[]}', '{"v":1,"all":[{"id":"a","at":1,"where":[],"beside":["b"],"kind":"thing","part":"p","gone":[]}],"back":[]}'].entries()) {
    const on = begun(`dq${n}`);
    on.held.set(DELETED, text);
    const now = on.reload();
    assert.deepEqual(now.deleted.list(), [], text);
    did(now.deleted.remove(on.own, on.file.id));
    assert.equal(on.reload().deleted.list().length, 1, text);
    back(now);
    assert.equal(now.treeOf(on.own).words(on.file.id), 'print(3)');
  }
});

test('a list a newer version wrote is empty here and is left as it is, and Undo in the notice still puts back', () => {
  const on = begun('dr');
  const newer = '{"v":2,"all":[{"id":"later"}],"back":[]}';
  on.held.set(DELETED, newer);
  const was = everything(on);
  assert.deepEqual([on.deleted.list(), on.deleted.isNewer], [[], true]);
  const undo = did(on.deleted.remove(on.own, on.folder.id));
  assert.notEqual(everything(on), was);
  undo();
  assert.deepEqual([everything(on), on.held.get(DELETED)], [was, newer]);
});

const actsOf = (on: On, undo: (() => void)[], cameBack?: (says: string) => void) => {
  const no = () => assert.fail('nothing is asked');
  return changesOn({ places: on.places, treeOf: on.treeOf, bench: new Bench(keptIn(on.kept, on.places.part.id), on.places.part.begins), ask: { sure: no, change: no }, free: () => true, undone: (_, back) => void undo.push(back), moved: (_, __, back) => void undo.push(back), made: () => {}, tidy: async () => null, ...(cameBack && { cameBack }) });
};

test('the agent’s deletions are in the list, and it lists them and puts one back by its id', () => {
  const on = begun('ds');
  const acts = actsOf(on, []);
  const act = (given: Record<string, string>) => doAct(acts, given, { project: on.own.id, open: false }).said;
  assert.match(act({ act: 'deleted' }), /Nothing was deleted yet\./);
  act({ act: 'remove', id: on.file.id });
  act({ act: 'remove', part: on.other.id });
  const [part, file] = on.deleted.list();
  assert.match(act({ act: 'deleted' }), new RegExp(`Other \\(id=${part!.id}\\): Part, in .+\\nsum\\.py \\(id=${file!.id}\\): Program, in .+ / Mine / Sums, deleted \\d{4}-`));
  assert.match(act({ act: 'deleted', id: file!.id }), /^Done: deleted\. sum\.py is back in Sums, in the part Mine of /);
  assert.deepEqual([on.treeOf(on.own).words(on.file.id), on.deleted.list().map((one) => one.name)], ['print(3)', ['Other']]);
  assert.match(act({ act: 'deleted', id: file!.id }), /^Not done: Nothing that was deleted has the id/);
});

test('what the agent puts back is told in a notice, since the person did not press for it', () => {
  const on = begun('dv');
  const told: string[] = [];
  const act = (given: Record<string, string>) => doAct(actsOf(on, [], (says) => void told.push(says)), given, { project: on.own.id, open: false }).said;
  act({ act: 'remove', id: on.file.id });
  act({ act: 'deleted' });
  assert.deepEqual(told, [], 'listing them tells nothing');
  act({ act: 'deleted', id: on.deleted.list()[0]!.id });
  assert.equal(told.length, 1);
  assert.match(told[0]!, /^sum\.py is back in Sums, in the part Mine of /);
  assert.match(readFileSync(new URL('./main.tsx', import.meta.url), 'utf8'), /cameBack: \(says\) => app\.toasts\.add\(`The agent put something back: \$\{says\}`/);
});

test('./moonforge do deletes and puts back in two goes, as the agent does', async () => {
  const on = begun('dt');
  const go = async (act: string, ...words: string[]) => {
    const came = await doIn(Object.fromEntries(on.held), on.packs, true, act, words);
    assert.equal(came.refused, false, came.said.join('\n'));
    for (const [key, value] of came.writes) on.held.set(key, value);
    return came.said.join('\n');
  };
  await go('remove', `part=${on.own.id}`, `id=${on.file.id}`);
  assert.equal(on.reload().treeOf(on.own).get(on.file.id), null);
  const id = /\(id=([a-z0-9]+)\)/.exec(await go('deleted'))![1]!;
  assert.match(await go('deleted', `id=${id}`), /sum\.py is back in Sums/);
  assert.equal(on.reload().treeOf(on.own).words(on.file.id), 'print(3)');
});

const MOVES: readonly [string, (on: ReturnType<typeof begun>) => () => void][] = [
  ['the agent’s act', (on) => {
    const undo: (() => void)[] = [];
    assert.match(doAct(actsOf(on, undo), { act: 'move', id: on.file.id, to: on.other.id }, { project: on.own.id, open: false }).said, /^Done: move\./);
    return undo[0]!;
  }],
  ['a drop', (on) => {
    const came = dropIn(on.places, on.treeOf, [lineOf(on.own.id, on.file.id)], lineOf(on.other.id), 0, projectNodes(on.places, on.treeOf));
    return typeof came === 'string' ? assert.fail(came) : came.back;
  }],
];
for (const [n, [way, move]] of MOVES.entries())
  test(`Undo of a move by ${way} leaves the thing where it is once the part it came from was deleted, and says so`, () => {
    const on = begun(`du${n}`);
    markRight(keptIn(on.kept, on.own.id), on.file.id);
    const undo = move(on);
    did(on.deleted.removePlace('part', on.own.id));
    assert.deepEqual(saidOf(undo), ['The part Mine is not there any more, so what came from it stays where it is.']);
    const stays = () => {
      const tree = on.treeOf(on.other);
      return [tree.get(on.file.id)?.name, tree.words(on.file.id), rightIn(keptIn(on.kept, on.other.id).read(RIGHT)).has(on.file.id)];
    };
    assert.deepEqual(stays(), ['sum.py', 'print(3)', true]);
    back(on);
    assert.equal(on.treeOf(on.own).get(on.file.id), null, 'the part is back without it');
    assert.deepEqual(stays(), ['sum.py', 'print(3)', true]);
  });
