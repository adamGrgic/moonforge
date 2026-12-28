import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foundIn } from '../../moonglass/src/core/tree.ts';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import { Bench } from './bench.ts';
import { packsOf } from './course/packs.ts';
import { dropIn, lineOf, ofLine, projectLine } from './dropping.ts';
import { makesOn } from './making.ts';
import type { Part } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { askAgain, markRight, RIGHT, rightIn } from './progress.ts';
import { addProject, freeName, frontLine, indexNodes, openedIn, projectNodes, rowOf, shownLines } from './projectlines.ts';
import { ANSWER_AGAIN } from './steps.ts';
import type { Tree } from './tree.ts';
import { isCode, teach } from './tree.ts';

/** A workspace of its own: Compilers with two parts, one with a folder of files, and Proofs beside it. */
function workspace() {
  const held = new Map<string, string>();
  const kept: Kept = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
  const places = new Places(kept);
  places.addWorkspace('Trial');
  const first = places.projects[0]!;
  places.renameProject('Compilers', first.id);
  places.renamePart('1 · Lexing', first.parts[0]!.id);
  const parsing = places.addPart('2 · Parsing', first.id, false);
  places.addProject('Proofs', { go: false, part: '1 · Numbers' });
  const treeOf = (part: Part) => treeIn(kept, part);
  const tree = treeOf(places.projects[0]!.parts[0]!);
  const exercises = tree.add('folder', 'Exercises', null);
  tree.add('assembly', 'loop.s', exercises.id);
  tree.add('program', 'tokens.py', exercises.id);
  tree.add('folder', 'Notes on tokens', null);
  return { places, treeOf, kept, lexing: places.projects[0]!.parts[0]!, parsing };
}

test('a search keeps each line whose name says every word typed, with the lines above it, and nothing else', () => {
  const { places, treeOf } = workspace();
  const nodes = projectNodes(places, treeOf);
  const cases: [string, string[]][] = [
    ['loop', ['Compilers', '  1 · Lexing', '    Exercises', '      loop.s']],
    ['TOKENS', ['Compilers', '  1 · Lexing', '    Exercises', '      tokens.py', '    Notes on tokens']],
    ['notes tokens', ['Compilers', '  1 · Lexing', '    Notes on tokens']],
    ['parsing', ['Compilers', '  2 · Parsing']],
    ['proofs', ['Proofs']],
    ['numbers', ['Proofs', '  1 · Numbers']],
    ['exercises', ['Compilers', '  1 · Lexing', '    Exercises']],
    ['conversation', ['Compilers', '  1 · Lexing', '    Conversation', '  2 · Parsing', '    Conversation', 'Proofs', '  1 · Numbers', '    Conversation']],
    ['nothing here', []],
  ];
  // With nothing open, a search still finds what is inside a folded project, part or folder.
  for (const [typed, shown] of cases) assert.deepEqual(shownLines(nodes, new Set(), typed), shown, `searched for ${typed}`);
});

test('what was found is marked in each name, and a line kept only for what is under it has nothing marked', () => {
  const cases: [string, string, string][] = [
    ['loop.s', 'loop', '[loop].s'],
    ['Notes on tokens', 'tokens notes', '[Notes] on [tokens]'],
    ['Exercises', 'loop', 'Exercises'],
    ['2 · Parsing', 'pars', '2 · [Pars]ing'],
  ];
  for (const [name, typed, marked] of cases) assert.equal(foundIn(name, typed).map(({ text, found }) => (found ? `[${text}]` : text)).join(''), marked);
});

test('the search box emptied shows the tree as it was, with the same branches open, since searching keeps nothing', () => {
  const { places, treeOf, lexing } = workspace();
  const nodes = projectNodes(places, treeOf);
  const open = new Set([projectLine(places.projects[0]!.id), lineOf(lexing.id)]);
  const before = shownLines(nodes, open);
  assert.deepEqual(before, ['Compilers', '  1 · Lexing', '    Conversation', '    Exercises', '    Notes on tokens', '  2 · Parsing', 'Proofs']);
  assert.notDeepEqual(shownLines(nodes, open, 'loop'), before);
  assert.deepEqual([...open], [projectLine(places.projects[0]!.id), lineOf(lexing.id)]);
  assert.deepEqual(shownLines(nodes, open, ''), before);
  assert.deepEqual(shownLines(nodes, open, '   '), before);
});

/** A course of two lessons, each a folder with its words and its two files, and a part of one's own beside it, which `made` fills. */
function beside(made: (at: { places: Places; treeOf: (part: Part) => Tree; own: Part; from: Part; drop: (id: string, parent?: string) => void }) => void) {
  const words = (...files: string[]) => files.map((one) => `Words of ${one}.\n\n\`\`\`file\n${one}\n\`\`\``).join('\n\n');
  const lesson = (id: string, title: string) => ({ id, title, lesson: words(`${id}.py`, `${id} two.py`), file: `${id}.py`, start: `# ${id}`, tests: 'check()', steps: [{ id: `${id}--s-two`, file: `${id} two.py`, kind: 'program', start: '# two', tests: 'check()' }] });
  const packs = packsOf([{ id: 'course', name: 'Course', parts: [{ id: 'ships', name: '1 · Ships', lessons: [lesson('sums', '1 · Sums'), lesson('lists', '2 · Lists')] }] }]);
  teach(packs, true);
  const held = new Map<string, string>();
  const kept: Kept = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
  const places = new Places(kept, packs, { known: true });
  const project = places.ownerOf('ships').id;
  let bench = new Bench(keptIn(kept, 'ships'), 'ships', { ships: true });
  const treeOf = (part: Part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part));
  /** Opens something of a part, as a press on its line does. */
  const open = (part: Part, id: string) => {
    if (part.id !== places.part.id || bench.tree.get(id) === null) {
      places.goTo(part.id);
      bench = new Bench(keptIn(kept, part.id), part.begins, { ships: part.id === 'ships' });
    }
    bench.open(id);
  };
  const from = places.partOf('ships')!;
  open(from, 'l-sums');
  const own = places.addPart('Mine', project, false);
  const drop = (id: string, parent = lineOf(own.id)) => assert.equal(typeof dropIn(places, treeOf, [lineOf(from.id, id)], parent, 0, projectNodes(places, treeOf)), 'object');
  made({ places, treeOf, own, from, drop });
  const nodes = (done: readonly string[] = []) => {
    const now = openedIn(places, bench);
    return indexNodes(places, treeOf, { opened: now, progress: { done: new Set(done), now: now.lesson, reading: now.lesson ? 0 : null, held: new Set() }, level: 'project', open: () => false, right: (part) => rightIn(keptIn(kept, part.id).read(RIGHT)) });
  };
  const flat = (all: readonly OutlineNode[], deep = 0): { deep: number; node: OutlineNode }[] => all.flatMap((node) => [{ deep, node }, ...flat(node.children ?? [], deep + 1)]);
  /** What is drawn of a part, each line stepped in, with its mark: a filled dot where one is or what is done, an empty one, or none. */
  const drawn = (part = own, done: readonly string[] = []) => flat(nodes(done).filter((one) => one.id === lineOf(part.id))).map(({ deep, node }) => `${'  '.repeat(deep)}${node.mark ? `${node.mark} ` : ''}${node.name}`);
  const found = (typed: string) => shownLines(nodes(), new Set(), typed).map((one) => one.trim());
  /** Every file, simulation and output kept by itself there is in a part has one line, and search finds it, with nothing of the part open,
   *  each of `lessons` open, and open again. */
  const holds = (...ids: string[]) => {
    const things = treeOf(own).all.filter((one) => isCode(one) || one.kind === 'simulation' || (one.kind === 'artifact' && treeOf(own).shownIn(one.in).includes(one)));
    const files = things.map((one) => one.name);
    const elsewhere = () => open(from, treeOf(from).all.find((one) => one.kind === 'lesson')?.id ?? treeOf(from).all[0]!.id);
    const seen: string[][] = [];
    const look = (when: string) => {
      const lines = flat(nodes().filter((one) => one.id === lineOf(own.id))).map(({ node }) => node.name);
      for (const file of files) {
        assert.equal(lines.filter((one) => one === file).length, 1, `${file} has one line, ${when}: ${lines.join(', ')}`);
        assert.ok(found(file).includes(file), `a search finds ${file}, ${when}`);
      }
      assert.ok(!lines.includes('Conversation'), 'the conversation has none');
      seen.push(lines);
    };
    elsewhere();
    look('with nothing of the part open');
    for (const id of [...ids, ...ids, ...things.map((one) => one.id)]) {
      open(own, id);
      look(`with ${treeOf(own).get(id)!.name} open`);
    }
    elsewhere();
    look('with nothing of the part open again');
    for (const lines of seen) assert.deepEqual(lines, seen[0], 'the lines are the same, whichever is open');
  };
  /** A simulation the agent made, opened from its message: put in the part that is open and opened there, as `onMade` does (main.tsx). */
  const makes = (part: Part, name: string) => {
    open(part, treeOf(part).all.find((one) => one.kind === 'lesson')!.id);
    const made = bench.tree.add('simulation', name, null, { from: `made-${name}`, text: '<p>It plays.</p>' });
    bench.open(made.id);
    return made;
  };
  /** The page read again from what was kept, in the part that is open. */
  const reload = () => void (bench = new Bench(keptIn(kept, places.part.id), places.part.begins, { ships: places.part.id === 'ships' }));
  /** The row that is lit with this panel in front, by its name. */
  const lit = (panel: string | null) => {
    const row = rowOf(nodes(), frontLine(places, bench, panel));
    return flat(nodes()).find(({ node }) => node.id === row)?.node.name ?? null;
  };
  return { kept, places, treeOf, own, from, open: (id: string) => open(own, id), openIn: open, nodes, drawn, found, holds, makes, reload, lit, bench: () => bench };
}

test('a simulation the agent made has one line in a part that ships, with no mark, and search finds it, whichever lesson is open', () => {
  const at = beside(() => {});
  const lessons = ['l-sums', 'l-lists'].map((id) => lineOf(at.from.id, id));
  const rows = () => at.drawn(at.from).filter((one) => /^ {2}\S/.test(one));
  const made = at.makes(at.from, 'Bouncing ball');
  const looks: [string, () => void, string[]][] = [
    ['as it is opened', () => {}, ['  ● 1 · Sums', '  ○ 2 · Lists', '  Bouncing ball']],
    ['with the other lesson open', () => at.openIn(at.from, 'l-lists'), ['  ○ 1 · Sums', '  ● 2 · Lists', '  Bouncing ball']],
    ['opened again', () => at.openIn(at.from, made.id), ['  ○ 1 · Sums', '  ● 2 · Lists', '  Bouncing ball']],
    ['after a reload', () => (at.openIn(at.from, 'l-sums'), at.reload()), ['  ● 1 · Sums', '  ○ 2 · Lists', '  Bouncing ball']],
  ];
  for (const [when, go, lines] of looks) {
    go();
    assert.deepEqual(rows(), lines, when);
    assert.deepEqual(at.found('bouncing'), ['1 · Ships', 'Bouncing ball'], when);
  }
  // With another part open, it is found still.
  at.open(at.treeOf(at.own).add('program', 'mine.py', null).id);
  assert.deepEqual(rows(), ['  ○ 1 · Sums', '  ○ 2 · Lists', '  Bouncing ball']);
  assert.deepEqual(at.found('bouncing'), ['1 · Ships', 'Bouncing ball']);
  const [part] = at.nodes(lessons).filter((one) => one.id === lineOf(at.from.id));
  assert.equal(part!.state, 'done', 'it keeps no part from being done');
  const line = part!.children!.at(-1)!;
  assert.deepEqual([line.kind, line.mark, line.state, line.children], ['simulation', undefined, undefined, undefined]);
});

test('a lesson and a simulation in a part of one’s own: both have a line, and the part is not drawn as the lesson alone', () => {
  const at = beside(({ drop }) => drop('f-sums'));
  at.makes(at.own, 'Bouncing ball');
  at.holds('l-sums');
  at.open('l-sums');
  assert.deepEqual(at.drawn(), ['● Mine', '  ● 1 · Sums', '    ● Words of sums.py', '    ○ sums.py', '    ○ Words of sums two.py', '    ○ sums two.py', '  Bouncing ball']);
  // A lesson with no folder round it is its part while it is alone there, and keeps a line of its own once the simulation is beside it.
  const wrote = beside(({ treeOf, own }) => void treeOf(own).addLesson({ title: 'My lesson', text: 'Mine to read.\n\n```asm\nli t0, 1\n```\n', files: [] }));
  const { id } = wrote.treeOf(wrote.own).all.find((one) => one.kind === 'lesson')!;
  const opens = () => (wrote.nodes().find((one) => one.id === lineOf(wrote.own.id)) as { opens?: string }).opens;
  assert.equal(opens(), lineOf(wrote.own.id, id));
  wrote.makes(wrote.own, 'Bouncing ball');
  assert.equal(opens(), undefined, 'a press on the part folds it, and opens no lesson');
  wrote.holds(id);
  assert.deepEqual([opens(), wrote.drawn()], [undefined, ['○ Mine', '  ○ My lesson', '    ○ Mine to read', '    ○ Assembly', '  Bouncing ball']]);
  wrote.open(id);
  assert.deepEqual([opens(), wrote.drawn()], [undefined, ['● Mine', '  ● My lesson', '    ● Mine to read', '    ○ Assembly', '  Bouncing ball']]);
});

test('the line of a simulation is the one lit while it is in front, also after a reload, and the lesson’s once that is in front again', () => {
  const at = beside(({ drop }) => drop('f-sums'));
  const made = at.makes(at.own, 'Bouncing ball');
  assert.deepEqual([at.lit('made'), at.lit('notebook')], ['Bouncing ball', '1 · Sums']);
  at.reload();
  assert.deepEqual([at.lit('made'), at.lit('notebook')], ['Bouncing ball', '1 · Sums']);
  // In Artifacts it is lit as well; an output of a file has no line of its own there, and its file's is lit.
  assert.equal(at.lit('artifacts'), 'Bouncing ball');
  const file = at.bench().tree.add('assembly', 'loop.s', null);
  at.bench().see(`${file.id}:registers`);
  assert.equal(at.lit('artifacts'), 'loop.s');
  // Deleted, it lights nothing.
  at.bench().open(made.id);
  at.bench().tree.remove(made.id);
  assert.notEqual(at.lit('made'), 'Bouncing ball');
});

test('a simulation is renamed, moved into a folder and to another part, and deleted, each put back as it was', () => {
  const at = beside(({ treeOf, own, drop }) => {
    drop('f-sums');
    treeOf(own).add('folder', 'Tries', null);
  });
  const made = at.makes(at.own, 'Bouncing ball');
  const line = lineOf(at.own.id, made.id);
  const tree = () => at.treeOf(at.own);
  const top = () => at.drawn().filter((one) => /^ {2}\S| Bouncing| Falling/.test(one));
  const was = top();
  assert.deepEqual(was, ['  ● 1 · Sums', '  ○ Tries', '  Bouncing ball']);
  tree().rename(made.id, 'Falling ball');
  assert.deepEqual([top().at(-1), at.found('falling'), at.found('bouncing')], ['  Falling ball', ['Mine', 'Falling ball'], []]);
  tree().rename(made.id, 'Bouncing ball');
  for (const [to, lines] of [[lineOf(at.own.id, tree().all.find((one) => one.name === 'Tries')!.id), ['  ● 1 · Sums', '  Tries', '    Bouncing ball']], [lineOf(at.from.id), ['  ● 1 · Sums', '  ○ Tries']]] as const) {
    const moved = dropIn(at.places, at.treeOf, [line], to, 0, at.nodes());
    if (typeof moved === 'string') assert.fail(moved);
    assert.deepEqual(top(), lines);
    assert.ok(at.found('bouncing').includes('Bouncing ball'), 'it is found where it was put');
    moved.back();
    assert.deepEqual(top(), was);
  }
  const taken = tree().remove(made.id);
  if (typeof taken === 'string') assert.fail(taken);
  assert.deepEqual([top(), at.found('bouncing')], [was.slice(0, 2), []]);
  tree().putBack(taken);
  assert.deepEqual(top(), was);
});

test('an output that was kept has a line where it stands by itself, and none while its file is beside it', () => {
  const at = beside(({ drop }) => drop('f-sums'));
  at.open('l-sums');
  const tree = at.treeOf(at.own);
  const file = tree.add('assembly', 'loop.s', null);
  const made = tree.keep(file, 'chart', 'Counting down', '{}');
  const ends = () => at.drawn().filter((one) => /^ {2}\S/.test(one)).slice(1);
  assert.deepEqual(ends(), ['  loop.s']);
  const taken = tree.remove(file.id);
  assert.deepEqual(ends(), ['  Counting down']);
  at.holds('l-sums');
  at.open(made.id);
  assert.deepEqual([at.lit('artifacts'), at.lit('notebook')], ['Counting down', '1 · Sums']);
  const line = at.nodes().find((one) => one.id === lineOf(at.own.id))!.children!.at(-1)!;
  assert.deepEqual([line.kind, line.mark, line.children], ['chart', undefined, undefined]);
  if (typeof taken !== 'string') at.treeOf(at.own).putBack(taken);
  assert.deepEqual(ends(), ['  loop.s']);
});

test('a lesson that ships, moved to a part of one’s own with two programs beside it: each program has a line there, whatever is open', () => {
  const at = beside(({ treeOf, own, drop }) => {
    drop('f-sums');
    const tree = treeOf(own);
    tree.add('program', 'mine.py', null, { text: 'print(1)' });
    tree.add('program', 'other.py', null);
  });
  at.holds('l-sums');
  at.open('l-sums');
  assert.deepEqual(at.drawn(), ['● Mine', '  ● 1 · Sums', '    ● Words of sums.py', '    ○ sums.py', '    ○ Words of sums two.py', '    ○ sums two.py', '  mine.py', '  other.py']);
  // Opening one says which it is: its line names it in its part, and it is what the page shows.
  const line = at.nodes().find((one) => one.id === lineOf(at.own.id))!.children!.find((one) => one.name === 'mine.py')!;
  assert.deepEqual([line.kind, line.mark, line.state, line.children], ['program', undefined, undefined, undefined]);
  at.open(ofLine(line.id).component!);
  assert.equal(at.bench().code?.name, 'mine.py');
});

test('a lesson that ships, made a part of its own, has the programs put beside it as its cells, each listed once', () => {
  let part: Part | undefined;
  const at = beside(({ places, own, drop, treeOf }) => {
    drop('f-sums', projectLine(places.ownerOf(own.id).id));
    part = places.ownerOf(own.id).parts.find((one) => one.id !== own.id && one.id !== 'ships')!;
    treeOf(part).add('program', 'mine.py', null);
  });
  const lines = at.drawn(part);
  assert.deepEqual(lines.filter((one) => one.endsWith('mine.py')), ['  ○ mine.py']);
  assert.equal(at.nodes().find((one) => one.id === lineOf(part!.id))!.children!.length, 5, 'the part is that lesson, with its cells under it');
});

test('two lessons and a program in one part: the program has a line, and so has each lesson', () => {
  const folders = beside(({ treeOf, own, drop }) => {
    drop('f-sums');
    drop('f-lists');
    treeOf(own).add('program', 'mine.py', null);
  });
  folders.holds('l-sums', 'l-lists');
  // The lessons without their folders: on the page neither has the files beside the two as its cells, so each file has a line of its own.
  const bare = beside(({ treeOf, from, drop }) => {
    for (const one of ['sums', 'lists']) {
      treeOf(from).rename(`l-${one}`, `On ${one}`);
      for (const id of [`l-${one}`, one]) drop(id);
    }
  });
  bare.holds('l-sums', 'l-lists');
  bare.open('l-sums');
  assert.deepEqual(bare.drawn().filter((one) => /^ {2}\S/.test(one)).sort(), ['  lists.py', '  sums.py', '  ○ On lists', '  ● On sums']);
});

test('a lesson somebody wrote themselves, with a program beside it: both have a line, and the part is not drawn as the lesson alone', () => {
  for (const book of [false, true]) {
    const at = beside(({ treeOf, own }) => {
      const tree = treeOf(own);
      const text = 'Mine to read.\n\n```asm\nli t0, 1\n```\n';
      if (book) tree.add('lesson', 'My lesson', null, { text, book: true });
      else tree.addLesson({ title: 'My lesson', text, files: [] });
      tree.add('program', 'mine.py', null);
    });
    const id = at.treeOf(at.own).all.find((one) => one.kind === 'lesson')!.id;
    at.holds(id);
    const closed = ['○ Mine', '  ○ My lesson', '    ○ Mine to read', '    ○ Assembly', '  mine.py'];
    assert.deepEqual(at.drawn(), closed);
    at.open(id);
    assert.deepEqual(at.drawn(), ['● Mine', '  ● My lesson', '    ● Mine to read', '    ○ Assembly', '  mine.py']);
    const [part] = at.nodes().filter((one) => one.id === lineOf(at.own.id));
    assert.equal((part as { opens?: string }).opens, undefined, 'a press on the part folds it, and opens no lesson');
    assert.deepEqual([part!.state, part!.children![0]!.state], ['now', ['now', 'open']], 'the lesson’s own line is the one that is open');
    // Done, it is done, and its part with it, whatever stands beside it.
    assert.equal(at.drawn(at.own, [lineOf(at.own.id, id)])[0], '● Mine');
    assert.equal(at.nodes([lineOf(at.own.id, id)]).find((one) => one.id === lineOf(at.own.id))!.state, 'done');
  }
});

test('a notebook somebody put in the folder of a lesson that ships takes none of its files: each is listed once, under the lesson it is a cell of', () => {
  const at = beside(({ treeOf, own, drop }) => {
    drop('f-sums');
    treeOf(own).add('lesson', 'My notes', 'f-sums', { text: 'Notes.\n\n```asm\nli t0, 1\n```\n', book: true });
  });
  const notes = at.treeOf(at.own).all.find((one) => one.name === 'My notes')!.id;
  at.holds('l-sums', notes);
  at.open(notes);
  assert.deepEqual(at.drawn(), ['● Mine', '  ● 1 · Sums', '    ○ Lesson', '      ○ Words of sums.py', '      ○ sums.py', '      ○ Words of sums two.py', '      ○ sums two.py', '    ● My notes', '      ● Notes', '      ○ Assembly']);
});

test('a step to be answered again has its own mark in the index and says why, with its lesson open or closed, until it is right again', () => {
  const at = beside(({ drop }) => drop('f-sums'));
  // The lesson moved is in the part of one's own, and the other is still where it ships.
  for (const [part, lesson] of [[at.own, 'sums'], [at.from, 'lists']] as const) {
    const store = keptIn(at.kept, part.id);
    const cell = () => {
      const all = (nodes: readonly OutlineNode[]): OutlineNode[] => nodes.flatMap((one) => [one, ...all(one.children ?? [])]);
      const { mark, state, note } = all(at.nodes()).find((one) => one.name === `${lesson} two.py`)!;
      return [mark, state, note];
    };
    askAgain(store, `${lesson}--s-two`);
    assert.deepEqual(cell(), ['◐', 'again', ANSWER_AGAIN], `${lesson}, closed`);
    if (part === at.own) {
      at.open(`l-${lesson}`);
      assert.deepEqual(cell(), ['◐', 'again', ANSWER_AGAIN], `${lesson}, open`);
    }
    markRight(store, `${lesson}--s-two`);
    assert.deepEqual(cell().slice(0, 2), ['●', 'done'], `${lesson}, answered right again`);
  }
});

test('a program in a folder with no lesson has a line in it, and neither says that something there is not started', () => {
  const at = beside(({ treeOf, own, drop }) => {
    drop('f-sums');
    const tree = treeOf(own);
    const folder = tree.add('folder', 'Tries', null);
    tree.add('program', 'mine.py', folder.id);
    tree.add('shader', 'dots.glsl', folder.id);
  });
  at.holds('l-sums');
  assert.deepEqual(at.drawn().slice(-3), ['  Tries', '    mine.py', '    dots.glsl']);
  assert.equal(at.nodes([lineOf(at.own.id, 'l-sums')]).find((one) => one.id === lineOf(at.own.id))!.state, 'done', 'the part is done once its one lesson is');
});

test('a lesson whose words are not written yet has its one file as its cell, and a file’s outputs and what was kept of it have no line', () => {
  const at = beside(({ treeOf, own }) => {
    const tree = treeOf(own);
    const folder = tree.add('folder', 'Begun', null);
    const file = tree.add('program', 'mine.py', folder.id);
    tree.lessonFor(folder, file);
    const loose = tree.add('assembly', 'loop.s', null);
    tree.keep(loose, 'picture', 'A picture', 'data:');
  });
  at.holds(at.treeOf(at.own).all.find((one) => one.kind === 'lesson')!.id);
  assert.deepEqual(at.drawn(), ['○ Mine', '  ○ Begun', '    ○ mine.py', '  loop.s']);
});

test('a project is called Project, then Project 2 and on, by the first name no project of the workspace has', () => {
  assert.equal(freeName([]), 'Project');
  assert.equal(freeName([{ name: 'Compilers' }]), 'Project');
  assert.equal(freeName([{ name: 'project' }, { name: 'Project 3' }]), 'Project 2');
  assert.equal(freeName([{ name: 'Project' }, { name: 'Project 2' }]), 'Project 3');
});

test('Add project makes one at the end of the workspace by the agent’s act, offers its name at once, and keeps the name typed', async () => {
  const { places, treeOf } = workspace();
  const acts = makesOn({ places, treeOf, made: () => {} });
  const offered: string[] = [];
  const made = await addProject({ places, acts, here: { project: places.part.id, open: true }, name: (one) => (offered.push(one.name), Promise.resolve('Type theory')) });
  assert.equal(typeof made, 'object');
  assert.deepEqual(offered, ['Project']);
  assert.deepEqual(places.projects.map((one) => one.name), ['Compilers', 'Proofs', 'Type theory']);
  assert.deepEqual(places.projects[2]!.parts.map((one) => one.name), ['Part 1']);
  // It is not gone to: the part that was open is open still.
  assert.equal(places.project.name, 'Compilers');
});

test('Add project left unnamed keeps the name it was given, and a second is called Project 2', async () => {
  const { places, treeOf } = workspace();
  const acts = makesOn({ places, treeOf, made: () => {} });
  const here = { project: places.part.id, open: true };
  await addProject({ places, acts, here, name: () => Promise.resolve(null) });
  await addProject({ places, acts, here, name: () => Promise.resolve('Project 2') });
  assert.deepEqual(places.projects.map((one) => one.name), ['Compilers', 'Proofs', 'Project', 'Project 2']);
});

test('Add project with no act to make one says so, and makes nothing', async () => {
  const { places } = workspace();
  const said = await addProject({ places, acts: [], here: { project: places.part.id, open: true }, name: () => Promise.resolve('Never') });
  assert.equal(said, 'Projects cannot be added here.');
  assert.deepEqual(places.projects.map((one) => one.name), ['Compilers', 'Proofs']);
});
