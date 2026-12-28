// An update may change the lines a program is run with and the line that only stands in, both at once. The first are the lesson's and are
// taken (runlines.ts); the second has nothing for whoever replaced it already (samecode.ts). Neither rule may hide the other.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { ProgramLab } from './labs.ts';
import { RIGHT, rightIn } from './progress.ts';
import { SETS, teach, Tree } from './tree.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
const program = (numbers: string, line: string) => `//! a = ${numbers}
//! run main 1
@group(0) @binding(0) var<storage, read_write> a: array<u32>;
fn twice(n: u32) -> u32 {
${line}
}
@compute @workgroup_size(4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  a[id.x] = twice(a[id.x]);
}
`;
const [OLD, MARKED, MINE] = ['  return n;', '  return 0u; // placeholder: replace this line', '  return n * 2u;'];
const lab = (id: string, start: string, more: Partial<ProgramLab> = {}): ProgramLab => ({ kind: 'program', id, title: 'A', lesson: 'Words.', file: 'a.wgsl', start, ...more });

for (const [n, where] of ["a lesson's first program", 'a step'].entries()) {
  const [part, first] = [`rm${n}`, `rm${n}-a`];
  const id = n ? `${first}--s-b` : first;
  const ships = (start: string) => {
    SETS[part] = [n ? lab(first, 'x', { steps: [lab(id, start)] }) : lab(first, start)];
    teach([], true);
  };
  /** What stands in a program after an update, whether an update is said, and whether it is right still. */
  const updated = (was: string, mine: string, now: string) => {
    ships(was);
    const kept = store();
    new Tree(kept, part, true).write(id, mine);
    kept.write(RIGHT, JSON.stringify([id]));
    ships(now);
    const tree = new Tree(kept, part, true);
    const again = new Tree(kept, part, true);
    assert.deepEqual([again.words(id), again.update(first)], [tree.words(id), tree.update(first)], 'and the same at the next start');
    return [tree.words(id), tree.update(first).length, rightIn(kept.read(RIGHT)).has(id)];
  };

  test(`${where}: new lines to be run with are taken, and nothing is said of a placeholder they replaced`, () => {
    assert.deepEqual(updated(program('1 2 3 4', OLD), program('1 2 3 4', MINE), program('5 6 7 8', MARKED)), [program('5 6 7 8', MINE), 0, true]);
  });
  test(`${where}: with the old line still there the new lines are taken, and the newer version is offered`, () => {
    const note = `${OLD}\n  // my note`;
    assert.deepEqual(updated(program('1 2 3 4', OLD), program('1 2 3 4', note), program('5 6 7 8', MARKED)), [program('5 6 7 8', note), 1, true]);
  });
  test(`${where}: lines to be run with that they changed themselves stay, and the update waits`, () => {
    assert.deepEqual(updated(program('1 2 3 4', OLD), program('9 9 9 9', MINE), program('5 6 7 8', MARKED)), [program('9 9 9 9', MINE), 1, true]);
  });
}
