// The count of the lessons in parts of somebody's own (scripts/ownparts.mjs), on a folder of data made here with the app's own moves.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { moveIn } from '../src/changing.ts';
import { packsOf } from '../src/course/packs.ts';
import { keptIn, Places, treeIn } from '../src/places.ts';
import { SETS, teach } from '../src/tree.ts';
import { packed, partOf } from './courses.mjs';
import { earlierFrom } from './earlier.mjs';

/** A course of five lessons, as a version of it was written. */
const course = (version) =>
  `workspace: w | W\nproject: ow | 1 · One\n${['a', 'b', 'c', 'd', 'e']
    .map((one) => `\n# Lesson ${one}\nSecret words${one === 'e' ? '' : version}.\n\n> **Try it.** Do.\n\`\`\`python start ${one}.py\n${one} = 1\n\`\`\`\n\`\`\`python tests\ncheck("x", 1, 1)\n\`\`\`\n`)
    .join('')}`;
const [FIRST, SECOND] = [['w/1.md', course(' as they were')], ['w/1.md', course(' as they are')]];

test('each lesson in a part of somebody’s own is counted by how it stands, before the update and after it, with no text or name of theirs and nothing written', () => {
  const folder = mkdtempSync(join(tmpdir(), 'ownparts-'));
  try {
    const held = new Map();
    const kept = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
    const treeOf = (part) => treeIn(kept, part);
    const ships = (packs) => {
      SETS.ow = packs[0].parts[0].lessons;
      teach([], true);
      return new Places(kept, packs, { known: true });
    };
    const places = ships(packsOf(packed([partOf(...FIRST.toReversed())])));
    const own = places.addPart('A secret part', places.ownerOf('ow').id, false);
    assert.equal(typeof moveIn(treeOf, places.partOf('ow'), ['a', 'b', 'c', 'd', 'e'].map((one) => `f-ow-${one}`), own, null), 'function');
    keptIn(kept, own.id).write('moonforge.taken', '');
    treeOf(own).write('ow-b', 'secret = 1');
    treeOf(own).add('program', 'secret.py', 'f-ow-b');
    treeOf(own).rename('f-ow-c', 'A secret name');
    keptIn(kept, own.id).write('moonforge.runs.ow-d', JSON.stringify([{ at: 1, code: 'secret = 2' }]));

    const index = { courses: packed([partOf(...SECOND.toReversed())], {}, earlierFrom([FIRST, SECOND], partOf)) };
    writeFileSync(join(folder, 'index.json'), JSON.stringify(index));
    mkdirSync(join(folder, 'kept'));
    const at = join(folder, 'kept');
    const files = () => readdirSync(at).sort().map((name) => [name, readFileSync(join(at, name), 'utf8')]);
    const says = () => {
      for (const [name, text] of held) writeFileSync(join(at, name), text);
      const was = files();
      const said = execFileSync(process.execPath, [join(import.meta.dirname, 'ownparts.mjs'), folder, join(folder, 'index.json')], { encoding: 'utf8' });
      assert.deepEqual(files(), was, 'it writes nothing');
      assert.doesNotMatch(said, /secret/i);
      return said.trim().split('\n');
    };
    /** What it says of the lessons, and of the marks that an older move left behind. */
    const count = () => says().filter((line) => !/\bmarks?\b|new lesson/.test(line));
    const offered = () => says().filter((line) => /new lesson/.test(line));
    const marks = () => says().filter((line) => /\bmarks?\b/.test(line));
    const kept2 = ['  kept: ow-b (code of theirs, a file of theirs)', '  kept: ow-d (a run of code of theirs)'];
    const why = 'Kept for: code of theirs (1), a file of theirs (1), a run of code of theirs (1)';
    const each = (all) => [`${own.id}: ${all}`, `1 part of their own, ${all}`];
    const [before, beforeAll] = each('5 lessons: 1 as they ship, 2 to be brought up, 0 to be turned, 2 kept, 0 that ship no longer');
    assert.deepEqual(count(), [before, '  to be brought up: ow-a, ow-c', ...kept2, beforeAll, why, 'They are brought up as the app next starts.']);
    // What was done of them where they shipped, as an app before took none of it along; and one of a lesson that stands nowhere.
    assert.deepEqual(marks(), ['No mark was left behind by an older move.']);
    kept.write('moonforge.done', JSON.stringify(['c:ow:l-ow-a', 'c:ow:l-ow-b', 'c:ow:l-gone']));
    kept.write('moonforge.p.ow.right', JSON.stringify(['ow-a']));
    kept.write('moonforge.workspaces', kept.read('moonforge.workspaces').replace(',"marks"', ''));
    assert.deepEqual(marks(), [
      `${own.id}, marks to be given back: l-ow-a (done, from ow), l-ow-b (done, from ow), ow-a (right, from ow)`,
      '3 marks were left behind by an older move: 2 of a lesson done, 1 of a step right, 0 of a step to be answered again. The app gives them back as it next starts.',
    ]);
    ships(packsOf(index.courses));
    assert.deepEqual(marks(), ['No mark was left behind by an older move.'], 'once the app has started with them');
    assert.deepEqual(JSON.parse(kept.read('moonforge.done')).slice(3), ['a', 'b'].map((one) => `c:${own.id}:l-ow-${one}`));
    const [after, afterAll] = each('5 lessons: 3 as they ship, 0 to be brought up, 0 to be turned, 2 kept, 0 that ship no longer');
    assert.deepEqual(count(), [after, ...kept2, afterAll, why, 'Nothing is left to bring up.']);
    // A lesson that is followed and was mended since is counted before the app starts with it, too.
    index.courses[0].parts[0].lessons[0].lesson += ' More.';
    writeFileSync(join(folder, 'index.json'), JSON.stringify(index));
    assert.equal(count()[1], '  to be brought up: ow-a');

    // A lesson that ships since is offered only once the part the course came in is gone, and by its id alone.
    assert.deepEqual(offered(), ['No new lesson is offered.']);
    const were = structuredClone(index.courses);
    index.courses[0].parts[0].lessons.push({ ...structuredClone(index.courses[0].parts[0].lessons[0]), id: 'ow-f', title: '6 · A secret lesson', ever: undefined });
    writeFileSync(join(folder, 'index.json'), JSON.stringify(index));
    assert.deepEqual(offered(), ['No new lesson is offered.'], 'it comes to that part by itself');
    const workspaces = kept.read('moonforge.workspaces');
    assert.equal(typeof new Places(kept, [], {}).removePart('ow'), 'function');
    assert.deepEqual(offered(), [`${own.id}, new lessons of ow to be offered: ow-f`, '1 new lesson is offered as the app next starts, and 0 left with Not now. None is put in without a press.']);
    kept.write('moonforge.lessons.left', JSON.stringify(['ow-f']));
    assert.deepEqual(offered(), [`${own.id}, new lessons of ow they left: ow-f`, '0 new lessons are offered as the app next starts, and 1 left with Not now. None is put in without a press.']);
    kept.write('moonforge.lessons.left', '[]');
    kept.write('moonforge.workspaces', workspaces);
    index.courses = were;

    // One that another took the place of is to be turned, and is not among those that ship no longer, as one that is gone from the course is.
    const { lessons } = index.courses[0].parts[0];
    const [gone] = lessons.splice(2, 1);
    assert.equal(gone.id, 'ow-c');
    Object.assign(lessons.at(-1), { id: 'ow-e-py', was: 'ow-e' });
    writeFileSync(join(folder, 'index.json'), JSON.stringify(index));
    const [turning, turningAll] = each('5 lessons: 0 as they ship, 1 to be brought up, 1 to be turned, 2 kept, 1 that ship no longer');
    const counted = count();
    assert.deepEqual(counted.filter((line) => !line.startsWith('  kept')), [turning, '  to be brought up: ow-a', '  to be turned: ow-e', '  ship no longer: ow-c', turningAll, counted.at(-2), 'They are brought up or turned as the app next starts.']);
    ships(packsOf(index.courses));
    assert.ok(count().every((line) => !/turned: |, [1-9]\d* to be turned/.test(line)), 'once the app has started none is left to turn');
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('a folder that is no folder of data is said so, in a sentence', () => {
  assert.throws(() => execFileSync(process.execPath, [join(import.meta.dirname, 'ownparts.mjs'), import.meta.dirname], { encoding: 'utf8', stdio: 'pipe' }), (error) => error.status === 2 && /There is no folder kept\/ in/.test(error.stderr));
});
