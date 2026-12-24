// `./moonforge do` against the real server, on a data folder of its own and a port the system gives: what it changes is in what is
// kept after, and a page that is open hears each change as it is written. The server is the one `./moonforge` runs, built first
// (cargo build --offline --release --manifest-path server/Cargo.toml), or the one MOONFORGE_SERVER names.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GIVEN, Places, treeIn } from '../src/places.ts';
import { packsOf } from '../src/course/packs.ts';
import { packed, partsIn } from './courses.mjs';

const HERE = fileURLToPath(new URL('..', import.meta.url));
const SERVER = process.env.MOONFORGE_SERVER ?? join(HERE, 'server/target/release/moonforge-server');

/** What a person keeps whose part has three lessons at its top, its conversation, and a folder of nine more, each a folder with a
 *  Lesson and a program.s, as they stood in a person's tree. */
function kept() {
  const held = new Map();
  const at = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
  // A fresh install, given the courses that ship: they are not given again beside what is theirs.
  const places = new Places(at, packsOf(packed(partsIn([join(HERE, 'courses')]), GIVEN)));
  const part = places.addPart('Practice', places.project.id, false);
  const tree = treeIn(at, part);
  const lesson = (title, into = null) => tree.addLesson({ title, text: `# ${title}\n\nWords.`, files: [{ kind: 'assembly', text: 'li t0, 1' }] }, undefined, into);
  for (const title of ['1 · Add up with a loop', '2 · A list in memory', 'Multiply by adding']) lesson(title);
  const folder = tree.add('folder', 'BeginnerLessons', null);
  for (const title of ['00 · Why assembly exists', '01 · Follow a number (revised)', '02 · Choose a path (revised)', '03 · Build a loop (revised)', '04 · Walk through memory (revised)', '05 · Count empty slots (revised)', '06 · Read individual bits (revised)', '07 · Traverse a grid (revised)', '08 · Build a running scoreboard (revised)']) lesson(title, folder.id);
  return { held, part };
}

/** The server started on a folder of its own, with the courses that ship packed for it, and what is kept there; stopped by its id. */
async function started(held, work) {
  const at = mkdtempSync(join(tmpdir(), 'do-'));
  const [app, data] = [join(at, 'app'), join(at, 'data')];
  mkdirSync(join(app, 'courses'), { recursive: true });
  mkdirSync(join(data, 'kept'), { recursive: true });
  writeFileSync(join(app, 'index.html'), '<p>the app');
  const packed = spawnSync(process.execPath, [join(HERE, 'scripts/courses.mjs'), 'pack', join(app, 'courses/index.json'), join(HERE, 'courses')], { encoding: 'utf8' });
  assert.equal(packed.status, 0, packed.stderr);
  for (const [name, text] of held) writeFileSync(join(data, 'kept', name), text);
  const server = spawn(SERVER, ['serve', '--id', 'moonforge', '--title', 'Moonforge', '--app', app, '--data', data, '--port', '0', '--engine', join(at, 'no-engine')], { stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    await new Promise((up, failed) => {
      server.stdout.on('data', (said) => String(said).includes('serving at') && up());
      server.on('exit', (code) => failed(new Error(`the server ended with ${code}`)));
    });
    const port = readFileSync(join(data, 'port'), 'utf8').trim();
    const run = (...words) =>
      new Promise((done) => {
        const child = spawn('sh', [join(HERE, 'moonforge'), 'do', ...words], { env: { ...process.env, MOONFORGE_DATA: data, MOONFORGE_SERVER: SERVER }, stdio: ['ignore', 'pipe', 'pipe'] });
        let [out, err] = ['', ''];
        child.stdout.on('data', (one) => (out += one));
        child.stderr.on('data', (one) => (err += one));
        child.on('exit', (status) => done({ status, out, err }));
      });
    await work({ port, data, run });
  } finally {
    server.kill();
    rmSync(at, { recursive: true, force: true });
  }
}

/** A page let in as the app's page is, by a link that works once, following what is kept. */
async function page(port, data) {
  const link = spawnSync(SERVER, ['open', '--data', data], { encoding: 'utf8' }).stdout.trim();
  const entered = await fetch(`http://127.0.0.1:${port}/api/enter`, { method: 'POST', body: JSON.stringify({ once: link.split('#once=')[1] }) });
  const cookie = entered.headers.get('set-cookie').split(';')[0];
  const events = await fetch(`http://127.0.0.1:${port}/api/kept/events`, { headers: { cookie } });
  const heard = [];
  const reader = events.body.getReader();
  let rest = '';
  void (async () => {
    for (;;) {
      const { value, done } = await reader.read().catch(() => ({ done: true }));
      if (done) return;
      rest += new TextDecoder().decode(value);
      for (let at = rest.indexOf('\n\n'); at >= 0; at = rest.indexOf('\n\n')) {
        const line = rest.slice(0, at);
        rest = rest.slice(at + 2);
        if (line.startsWith('data: ')) heard.push(JSON.parse(line.slice(6)));
      }
    }
  })();
  return { cookie, heard, stop: () => reader.cancel() };
}

test('./moonforge do tidy renames through the running server, and a page that is open hears each change', { skip: !existsSync(SERVER) && `there is no server at ${SERVER}: build it first, cargo build --offline --release --manifest-path server/Cargo.toml` }, async () => {
  const { held, part } = kept();
  await started(held, async ({ port, data, run }) => {
    const open = await page(port, data);
    const dry = await run('--dry', 'tidy');
    assert.equal(dry.status, 0, dry.err);
    assert.match(dry.out, /^--dry: nothing is written\./);
    const ran = await run('tidy');
    assert.equal(ran.status, 0, ran.err);
    assert.match(ran.out, /Practice › 4 · Beginner lessons: "08 · Build a running scoreboard \(revised\)" is "9 · Build a running scoreboard"/);
    // Practice too, at the end of Assembly's parts, which ship numbered.
    assert.match(ran.out, /^AI Fundamentals › Assembly: "Practice" is "5 · Practice"/);
    assert.match(ran.out, /12 names were renamed\.\n$/);
    const now = await fetch(`http://127.0.0.1:${port}/api/kept`, { headers: { cookie: open.cookie } }).then((one) => one.json());
    const tree = treeIn({ read: (key) => now[key] ?? null, write: () => {}, lasting: true }, part);
    const names = (from) => tree.children(from).map((one) => one.name);
    const folder = tree.children(null).find((one) => one.kind === 'folder' && tree.children(one.id).some((each) => each.kind === 'folder'));
    assert.deepEqual(names(null), ['Conversation', '1 · Add up with a loop', '2 · A list in memory', '3 · Multiply by adding', '4 · Beginner lessons']);
    assert.deepEqual(names(folder.id), ['1 · Why assembly exists', '2 · Follow a number', '3 · Choose a path', '4 · Build a loop', '5 · Walk through memory', '6 · Count empty slots', '7 · Read individual bits', '8 · Traverse a grid', '9 · Build a running scoreboard']);
    // Heard by the page as it was written, by whom: the dry run wrote nothing.
    for (let tries = 0; !open.heard.some((one) => one.key === `moonforge.p.${part.id}.tree`) && tries < 100; tries += 1) await new Promise((next) => setImmediate(next));
    const tidied = open.heard.filter((one) => one.key === `moonforge.p.${part.id}.tree`);
    assert.equal(tidied.length, 1);
    assert.equal(tidied[0].by, 'command line');
    assert.equal(tidied[0].value, now[`moonforge.p.${part.id}.tree`]);
    const again = await run('tidy');
    assert.equal(again.status, 0, again.err);
    assert.match(again.out, /Every name here is written as Moonforge writes names already\./);
    const refused = await run('rename', 'id=nothing', 'name=X');
    assert.equal(refused.status, 1);
    assert.match(refused.err, /^moonforge: There is nothing in 1 · Add up with a loop with the id nothing\.\n$/);
    open.stop();
  });
});
