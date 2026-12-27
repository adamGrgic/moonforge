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
    const count = () => {
      for (const [name, text] of held) writeFileSync(join(at, name), text);
      const was = files();
      const said = execFileSync(process.execPath, [join(import.meta.dirname, 'ownparts.mjs'), folder, join(folder, 'index.json')], { encoding: 'utf8' });
      assert.deepEqual(files(), was, 'it writes nothing');
      assert.doesNotMatch(said, /secret/i);
      return said.trim().split('\n');
    };
    const kept2 = ['  kept: ow-b (code of theirs, a file of theirs)', '  kept: ow-d (a run of code of theirs)'];
    const why = 'Kept for: code of theirs (1), a file of theirs (1), a run of code of theirs (1)';
    assert.deepEqual(count(), [`${own.id}: 5 lessons: 1 as they ship, 2 to be brought up, 2 kept, 0 that ship no longer`, '  to be brought up: ow-a, ow-c', ...kept2, '1 part of their own, 5 lessons: 1 as they ship, 2 to be brought up, 2 kept, 0 that ship no longer', why, 'They are brought up as the app next starts.']);
    ships(packsOf(index.courses));
    assert.deepEqual(count(), [`${own.id}: 5 lessons: 3 as they ship, 0 to be brought up, 2 kept, 0 that ship no longer`, ...kept2, '1 part of their own, 5 lessons: 3 as they ship, 0 to be brought up, 2 kept, 0 that ship no longer', why, 'Nothing is left to bring up.']);
    // A lesson that is followed and was mended since is counted before the app starts with it, too.
    index.courses[0].parts[0].lessons[0].lesson += ' More.';
    writeFileSync(join(folder, 'index.json'), JSON.stringify(index));
    assert.equal(count()[1], '  to be brought up: ow-a');
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('a folder that is no folder of data is said so, in a sentence', () => {
  assert.throws(() => execFileSync(process.execPath, [join(import.meta.dirname, 'ownparts.mjs'), import.meta.dirname], { encoding: 'utf8', stdio: 'pipe' }), (error) => error.status === 2 && /There is no folder kept\/ in/.test(error.stderr));
});
