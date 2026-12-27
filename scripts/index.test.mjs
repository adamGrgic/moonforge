// The index beside the page, for every course that ships: with nothing open, and then with each of its lessons open. What it says at its
// end is how many lines it read and their digest, so that a change to how the index is drawn can be held against what was drawn before.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { Bench } from '../src/bench.ts';
import { packsOf, standsOf } from '../src/course/packs.ts';
import { bareBelow } from '../src/page.ts';
import { GIVEN, keptIn, Places, treeIn } from '../src/places.ts';
import { indexNodes, openedIn } from '../src/projectlines.ts';
import { teach } from '../src/tree.ts';
import { packed, partsIn, standsIn } from './courses.mjs';

const courses = join(import.meta.dirname, '..', 'courses');
const FILES = ['assembly', 'shader', 'recipe', 'program'];

test('in the courses that ship every file is a cell of its lesson, and a lesson has the same line and the same cells open as closed', (t) => {
  standsOf(standsIn([courses]));
  const packs = packsOf(packed(partsIn([courses]), GIVEN));
  teach(packs, true);
  const held = new Map();
  const kept = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
  const places = new Places(kept, packs, { known: true });
  const trees = new Map();
  const treeOf = (part) => trees.get(part.id) ?? (trees.set(part.id, treeIn(kept, part)), trees.get(part.id));
  const read = new Map();
  const drawn = (opened) => {
    const progress = { done: new Set(), now: opened.lesson, reading: opened.lesson ? 0 : null, held: new Set() };
    return bareBelow(indexNodes(places, treeOf, { opened, progress, level: 'project', open: () => false, right: () => new Set(), read }));
  };
  const flat = (nodes, deep = 0) => nodes.flatMap((one) => [{ deep, ...one }, ...flat(one.children ?? [], deep + 1)]);
  /** What does not change as a lesson is opened: where each line is, its name and its sign. */
  const shape = (nodes) => flat(nodes).map((one) => `${'  '.repeat(one.deep)}${one.name} (${one.kind})`);
  const digest = createHash('sha256');
  const count = { lessons: 0, lines: 0 };
  const told = (what, nodes) => {
    const lines = flat(nodes).map((one) => JSON.stringify([one.deep, one.id, one.name, one.kind, one.state, one.mark, one.note, one.tag, one.opens]));
    count.lines += lines.length;
    digest.update(`${what}\n${lines.join('\n')}\n`);
  };
  const wrong = [];
  for (const project of places.workspaces.flatMap((one) => one.projects)) {
    places.goTo(project.parts[0].id);
    const closed = drawn({ lesson: null, under: [], all: [] });
    told(project.name, closed);
    wrong.push(...flat(closed).filter((one) => FILES.includes(one.kind) && !one.id.startsWith('section:')).map((one) => `${project.name}: ${one.name} has a line of its own`));
    const was = shape(closed);
    for (const part of project.parts) {
      places.goTo(part.id);
      const bench = new Bench(keptIn(kept, part.id), part.begins, { ships: true });
      for (const lesson of bench.lessons) {
        bench.open(lesson.id);
        const now = drawn(openedIn(places, bench));
        told(lesson.id, now);
        count.lessons += 1;
        const changed = shape(now).findIndex((line, at) => line !== was[at]);
        if (changed >= 0 || shape(now).length !== was.length) wrong.push(`${project.name}, ${lesson.id} open: ${shape(now)[changed] ?? 'fewer lines'}, and closed ${was[changed]}`);
      }
    }
  }
  t.diagnostic(`${count.lessons} lessons opened, ${count.lines} lines read, sha256 ${digest.digest('hex')}`);
  assert.deepEqual(wrong.slice(0, 10), []);
});
