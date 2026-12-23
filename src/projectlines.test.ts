import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foundIn } from '../../moonglass/src/core/tree.ts';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { lineOf, projectLine } from './dropping.ts';
import { makesOn } from './making.ts';
import type { Part } from './places.ts';
import { Places, treeIn } from './places.ts';
import { addProject, freeName, projectNodes, shownLines } from './projectlines.ts';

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
