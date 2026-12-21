import { test } from 'node:test';
import assert from 'node:assert/strict';
import { faultsOf, nextIn, numberOf, seriesFaults, seriesOf, tidied } from './names.ts';
import { LABS } from './labs.ts';
import { GPU_1, GPU_2 } from './course/gpu.ts';

test('a name joined in code style is written in words, a capital only at its start', () => {
  assert.equal(tidied('BeginnerLessons'), 'Beginner lessons');
  assert.equal(tidied('firstSteps'), 'First steps');
  assert.equal(tidied('first_steps'), 'First steps');
  assert.match(faultsOf('BeginnerLessons')[0]!, /one word in code style: write it in words, "Beginner lessons"/);
  assert.deepEqual(faultsOf('BeginnerLessons').length, 1, 'one fault is said once');
  for (const name of ['JavaScript', 'GPUs', 'Intro to JavaScript', 'x86 assembly']) assert.deepEqual(faultsOf(name), [], name);
});

test('a number is written "N · Title", from 1, with no zero before it', () => {
  assert.equal(tidied('00 · Why assembly exists'), '1 · Why assembly exists');
  assert.equal(tidied('08 · Build a running score'), '8 · Build a running score');
  for (const [was, now] of [['1. Lists', '1 · Lists'], ['2 - Proofs', '2 · Proofs'], ['3: Loops', '3 · Loops'], ['Lesson 4: Sorting', '4 · Sorting'], ['Part 2 · Proofs', '2 · Proofs']] as const) assert.equal(tidied(was), now, was);
  assert.match(faultsOf('01 · What things cost')[0]!, /numbered as "01 ·": write it "1 · What things cost"/);
  assert.match(faultsOf('0 · Start')[0]!, /numbered 0: a series is numbered from 1/);
  assert.deepEqual(faultsOf('10 · Further on'), []);
  assert.deepEqual([numberOf('Part 1'), numberOf('3D pictures'), numberOf('1.5 times faster')], [null, null, null], 'a number that is a word of the title is not its place');
});

test('nothing of what state a thing is in stands in its name', () => {
  assert.equal(tidied('00 · Why assembly exists (revised)'), '1 · Why assembly exists');
  for (const [was, now] of [['Proofs [draft]', 'Proofs'], ['Proofs - draft', 'Proofs'], ['Draft: Proofs', 'Proofs'], ['Sorting (new)', 'Sorting'], ['Sorting (v2)', 'Sorting'], ['2 · Sorting (copy)', '2 · Sorting']] as const) assert.equal(tidied(was), now, was);
  assert.match(faultsOf('Sorting (revised)')[0]!, /says what state it is in \("\(revised\)"\): that belongs in its history or a note/);
  assert.deepEqual(faultsOf('A new start'), [], 'a word of the title is no state');
});

test('a name is in sentence case: a capital at its start and for names alone', () => {
  assert.equal(tidied('Data Structures and Algorithms'), 'Data structures and algorithms');
  assert.equal(tidied('Machine Learning'), 'Machine learning');
  assert.equal(tidied('beginner lessons'), 'Beginner lessons');
  assert.match(faultsOf('Machine Learning')[0]!, /capital on every word/);
  for (const name of ['Euler and the Basel problem', 'Gödel, Turing, and what cannot be computed', 'It finds XOR by itself', 'Who should I listen to?', 'Road to NVIDIA', 'CUDA', 'rocketfactory', 'C++ in a weekend'])
    assert.deepEqual(faultsOf(name), [], name);
});

test('a series is numbered all through in the order it stands, or not at all', () => {
  assert.deepEqual(seriesOf(['Add up with a loop', 'A list in memory', '00 · Why assembly exists (revised)', '01 · Registers']), ['1 · Add up with a loop', '2 · A list in memory', '3 · Why assembly exists', '4 · Registers']);
  assert.deepEqual(seriesOf(['Sorting', 'Graphs']), ['Sorting', 'Graphs']);
  assert.deepEqual(seriesFaults(['1 · A', 'B', '4 · C']), [{ name: 'B', says: 'has no number, and the others beside it have: a series is numbered all through, or not at all' }, { name: '4 · C', says: 'is numbered 4 and stands 3rd' }]);
  assert.deepEqual(seriesFaults(['3 · A', '4 · B'], 3), [], 'a course may go on from parts that come before it');
  assert.deepEqual([nextIn('00 · Why', []), nextIn('Why', ['1 · A']), nextIn('Why', ['A']), nextIn('8 · Why', ['A', 'B', 'C'])], ['1 · Why', '2 · Why', 'Why', '4 · Why']);
});

test('every name of a lesson that comes with the app keeps the convention, and its labs are numbered in their part', () => {
  for (const part of [LABS, GPU_1, GPU_2]) {
    for (const one of part) assert.deepEqual(faultsOf(one.title), [], one.title);
    assert.deepEqual(seriesFaults(part.map((one) => one.title)), [], part[0]!.title);
    assert.ok(part.every((one) => numberOf(one.title)), 'each is numbered');
  }
});
