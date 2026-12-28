// What is lost today where two change the workspaces, or the tree of one part, in the same instant: both lists are kept whole, and the
// last write stands (docs/decisions/0045). Every test here says what is so today, and is no promise: whoever mends it turns them round. It
// is played with two windows, and with the command line's own program (scripts/do.mjs) beside one. The server is played (standin.ts), as
// far as what is kept; the program reaches it over a port of this machine.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Deleted } from './deleted.ts';
import { Places, treeIn } from './places.ts';
import type { Shared } from './shared.ts';
import type { By, Served } from './standin.ts';
import { quiet, served } from './standin.ts';

const DO = fileURLToPath(new URL('../scripts/do.mjs', import.meta.url));
const WAYS: readonly By[] = ['its own stream', 'a worker'];

/** A window as somebody sees it: its places, and the tree of the part both work in, taken up anew as another writes them (main.tsx). */
function seen(kept: Shared) {
  const places = new Places(kept);
  kept.listen!((key) => void (key === 'moonforge.workspaces' && places.again()));
  const part = () => places.projects.flatMap((one) => one.parts).find((one) => one.name === 'Ours')!;
  const tree = () => treeIn(kept, part());
  return {
    places,
    part,
    tree,
    deleted: new Deleted(places, (one) => treeIn(kept, one)),
    projects: () => places.projects.map((one) => one.name),
    files: () => tree().all.filter((one) => one.kind !== 'conversation').map((one) => one.name),
  };
}
type Window = ReturnType<typeof seen>;

/** Two windows that both have a part called Ours, with two files in it. */
async function two(by: By): Promise<{ place: Served; one: Window; other: Window }> {
  const place = served({}, by);
  const one = seen(place.window());
  one.places.addPart('Ours', one.places.project.id);
  for (const name of ['a.py', 'b.py']) one.tree().add('program', name, null, { text: `# ${name}` });
  await quiet();
  const other = seen(place.window());
  await quiet();
  return { place, one, other };
}

test('so it is today: of two projects, and of two files of one part, made in two windows in the same instant one is lost, and only the words of the file are kept still', async () => {
  for (const by of WAYS) {
    const { place, one, other } = await two(by);
    const before = one.projects();
    one.places.addProject('First');
    other.places.addProject('Second');
    const lost = one.tree().add('program', 'first.py', null, { text: '# first' });
    other.tree().add('program', 'second.py', null, { text: '# second' });
    await quiet();
    for (const window of [one, other, seen(place.window())]) {
      assert.deepEqual(window.projects(), [...before, 'Second'], by);
      assert.deepEqual(window.files(), ['a.py', 'b.py', 'second.py'], by);
      assert.deepEqual(window.deleted.list(), [], 'and nothing under Deleted… leads to the other');
    }
    assert.equal(place.kept(`moonforge.p.${one.part().id}.code.${lost.id}`), '# first', by);
  }
});

test('so it is today: a project made in one window is lost where another only goes to another part in the same instant', async () => {
  for (const by of WAYS) {
    const { one, other } = await two(by);
    const before = one.projects();
    one.places.addProject('First');
    other.places.goTo('list');
    await quiet();
    assert.deepEqual([one.projects(), other.projects()], [before, before], by);
  }
});

test('so it is today: of two files deleted in two windows in the same instant one is there again, and Deleted… has the line of the other alone', async () => {
  for (const by of WAYS) {
    const { one, other } = await two(by);
    const [a, b] = one.tree().all.filter((each) => each.kind === 'program');
    const back = one.deleted.remove(one.part(), a!.id) as () => void;
    other.deleted.remove(other.part(), b!.id);
    await quiet();
    for (const window of [one, other]) {
      assert.deepEqual(window.files(), ['a.py'], by);
      assert.deepEqual(window.deleted.list().map((line) => line.name), ['b.py'], by);
    }
    back();
    await quiet();
    assert.deepEqual([one.files(), other.files()], [['a.py'], ['a.py']], 'Undo of the one that is there does nothing');
  }
});

/** The command line's program, run to its end on what the server played last keeps. `meanwhile` is done once it has read what is kept, and
 *  before the first it writes is written. */
async function doing(words: readonly string[], meanwhile: () => void = () => {}): Promise<void> {
  let waits = true;
  const server = createServer(async (asked, answer) => {
    let body = '';
    for await (const some of asked) body += some;
    // It goes without the courses that ship, as where they cannot be read.
    if (!asked.url!.startsWith('/api/kept')) return void answer.writeHead(404).end();
    if (asked.method === 'PUT' && waits) {
      waits = false;
      meanwhile();
      await quiet();
    }
    const said = await fetch(asked.url!, { method: asked.method!, headers: asked.headers as Record<string, string>, body });
    answer.writeHead(said.status).end(JSON.stringify(await said.json()));
  });
  await new Promise<void>((then) => void server.listen(0, '127.0.0.1', then));
  const data = mkdtempSync(join(tmpdir(), 'instant-'));
  try {
    writeFileSync(join(data, 'port'), String((server.address() as AddressInfo).port));
    writeFileSync(join(data, 'secret'), 'none');
    const child = spawn(process.execPath, [DO, '--data', data, ...words], { stdio: ['ignore', 'ignore', 'pipe'] });
    let said = '';
    child.stderr.on('data', (some) => void (said += some));
    assert.equal(await new Promise((then) => void child.on('close', then)), 0, said);
  } finally {
    server.close();
    rmSync(data, { recursive: true, force: true });
  }
  await quiet();
}

test('so it is today: what a window makes after the command line has read what is kept, and before it writes, is lost', async () => {
  for (const by of WAYS) {
    const { one, other } = await two(by);
    const before = one.projects();
    await doing(['project', 'name=Theirs'], () => one.places.addProject('Mine'));
    await doing(['file', `part=${one.part().id}`, 'kind=program', 'name=theirs.py'], () => one.tree().add('program', 'mine.py', null, { text: '# mine' }));
    for (const window of [one, other]) {
      assert.deepEqual(window.projects(), [...before, 'Theirs'], by);
      assert.deepEqual(window.files(), ['a.py', 'b.py', 'theirs.py'], by);
    }
  }
});

test('so it is today: what the command line made is lost where a window writes before it hears of it', async () => {
  for (const by of WAYS) {
    const { place, one, other } = await two(by);
    const before = one.projects();
    place.holds(true);
    await doing(['project', 'name=Theirs']);
    await doing(['file', `part=${one.part().id}`, 'kind=program', 'name=theirs.py']);
    one.places.addProject('Mine');
    one.tree().add('program', 'mine.py', null, { text: '# mine' });
    await quiet();
    place.holds(false);
    await quiet();
    for (const window of [one, other]) {
      assert.deepEqual(window.projects(), [...before, 'Mine'], by);
      assert.deepEqual(window.files(), ['a.py', 'b.py', 'mine.py'], by);
    }
  }
});
