// The Mythwright Moonforge carries (decision 0023): how the build carries it, which program the app starts, and the server starting
// it, against a stand-in program (scripts/standin-engine.mjs) and, where the build carried it, the real one. Each on folders of its
// own and ports the system gives; nothing of another Mythwright on this machine is reached. The server is the one `./moonforge` runs,
// built first (cargo build --offline --release --manifest-path server/Cargo.toml), or the one MOONFORGE_SERVER names.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dataLines } from '../src/hall/data.ts';
import { largest } from '../src/hall/largest.ts';
import { answerOf, prepared, timeSaid } from '../src/program.ts';
import { carriedIn, carry, PROGRAM, tested } from './engine.mjs';

const HERE = fileURLToPath(new URL('..', import.meta.url));
const SERVER = process.env.MOONFORGE_SERVER ?? join(HERE, 'server/target/release/moonforge-server');
const STANDIN = join(HERE, 'scripts/standin-engine.mjs');
const CARRIED = join(HERE, 'dist/mythwright', PROGRAM);
const SCRIPT = join(HERE, 'moonforge');
const HELD = readFileSync(join(HERE, 'server/src/held.sh'), 'utf8');
/** The newest time a source of the server was written, so that a server built before it is not taken for what the sources say. */
const newest = (folder) => readdirSync(folder, { withFileTypes: true }).reduce((most, one) => Math.max(most, one.isDirectory() ? newest(join(folder, one.name)) : statSync(join(folder, one.name)).mtimeMs), 0);
const BUILD = 'cargo build --offline --release --manifest-path server/Cargo.toml';
const noServer = !existsSync(SERVER)
  ? `there is no server at ${SERVER}: build it first, ${BUILD}`
  : !process.env.MOONFORGE_SERVER && statSync(SERVER).mtimeMs < Math.max(newest(join(HERE, 'server/src')), statSync(join(HERE, 'server/Cargo.toml')).mtimeMs)
    ? `the server here is older than its sources; build it first, ${BUILD}`
    : false;

/** A folder of its own for one test, taken away after it, with whatever a test that failed left running in it. */
async function scratch(work) {
  const at = mkdtempSync(join(tmpdir(), 'engine-'));
  try {
    await work(at);
  } finally {
    for (const pid of running(at)) {
      try {
        process.kill(pid, 'SIGKILL');
      } catch {
        // It ended by itself meanwhile.
      }
    }
    rmSync(at, { recursive: true, force: true });
  }
}

/** A Mythwright as an installed copy keeps it: its program (the stand-in, saying `version`), its packages and its revision. */
function installed(folder, version = tested()) {
  mkdirSync(join(folder, 'extensions', 'run-blocks'), { recursive: true });
  mkdirSync(join(folder, 'ui'), { recursive: true });
  writeFileSync(join(folder, 'extensions', 'run-blocks', 'extension.yaml'), 'extension: run-blocks\n');
  writeFileSync(join(folder, 'ui', 'index.html'), '<p>its client');
  writeFileSync(join(folder, 'installed'), 'revision abc1234\n');
  writeFileSync(join(folder, 'factory'), `#!/bin/sh\nSTANDIN_VERSION=${version} exec node '${STANDIN}' "$@"\n`);
  chmodSync(join(folder, 'factory'), 0o755);
  return folder;
}

const lines = (file) => (existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((one) => JSON.parse(one)) : []);

/** The server started on folders of its own with the program given as its engine, a page let in, and what it said; stopped after. */
async function served(at, engine, env, work) {
  const [app, data] = [join(at, 'app'), join(at, 'data')];
  mkdirSync(app, { recursive: true });
  writeFileSync(join(app, 'index.html'), '<p>the app');
  const server = spawn(SERVER, ['serve', '--id', 'moonforge', '--title', 'Moonforge', '--app', app, '--data', data, '--port', '0', '--engine', engine], { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let said = '';
  server.stderr.on('data', (one) => (said += one));
  const ended = new Promise((done) => server.on('exit', done));
  let stopping = async () => undefined;
  try {
    await new Promise((up, failed) => {
      server.stdout.on('data', (one) => String(one).includes('serving at') && up());
      server.on('exit', (code) => failed(new Error(`the server ended with ${code}: ${said}`)));
    });
    const port = readFileSync(join(data, 'port'), 'utf8').trim();
    const secret = readFileSync(join(data, 'secret'), 'utf8').trim();
    const link = await (await fetch(`http://127.0.0.1:${port}/api/link`, { method: 'POST', headers: { 'x-secret': secret } })).json();
    const entered = await fetch(`http://127.0.0.1:${port}/api/enter`, { method: 'POST', body: JSON.stringify({ once: link.link.split('#once=')[1] }) });
    const cookie = entered.headers.get('set-cookie').split(';')[0];
    const ask = async (method, path, body) => {
      const got = await fetch(`http://127.0.0.1:${port}/api${path}`, { method, headers: { cookie }, body: body && JSON.stringify(body) });
      return { status: got.status, said: await got.json() };
    };
    const stop = async () => {
      await fetch(`http://127.0.0.1:${port}/api/stop`, { method: 'POST', headers: { 'x-secret': secret } }).catch(() => null);
      await ended;
    };
    stopping = stop;
    await work({ data, ask, stop, said: () => said, server });
  } finally {
    // Stopped as the app is, so that what it started is stopped with it; then ended, however the test went.
    await Promise.race([stopping(), new Promise((done) => setTimeout(done, 5000))]);
    server.kill();
    await ended;
  }
}

/** Ways a program is ended from outside, the one it can do nothing about first. */
const SIGNALS = ['SIGKILL', 'SIGTERM', 'SIGINT', 'SIGHUP', 'SIGQUIT', 'SIGABRT', 'SIGSEGV'];

/** The processes whose command line names this folder, each by its number: a program started for it, and what waits beside it. The
 *  folder is this test's alone, made by mkdtemp, and the test itself is never among them. */
function running(folder) {
  const all = spawnSync('ps', ['-eo', 'pid=,args='], { encoding: 'utf8', maxBuffer: 1 << 26 });
  assert.equal(all.status, 0, 'ps lists what runs');
  return all.stdout.split('\n').filter((one) => one.includes(folder)).map((one) => Number(one.trim().split(' ')[0])).filter((pid) => pid !== process.pid);
}

/** Whether it comes to be so within some seconds. */
async function within(seconds, so) {
  for (const until = Date.now() + seconds * 1000; Date.now() < until; await new Promise((done) => setTimeout(done, 50))) if (so()) return true;
  return so();
}

/** A stand-in for the server alone: a process that starts a program as engine.rs does, by held.sh, and does nothing else. */
async function holding(at, ...program) {
  const file = join(at, 'holder.mjs');
  writeFileSync(file, `import { spawn } from 'node:child_process';
const child = spawn('/bin/sh', ['-c', process.argv[2], 'held', ...process.argv.slice(3)], { stdio: ['pipe', 'pipe', 'inherit'] });
child.stdout.once('data', () => console.log(child.pid));
setInterval(() => undefined, 1000);
`);
  const holder = spawn(process.execPath, [file, HELD, ...program], { stdio: ['ignore', 'pipe', 'inherit'] });
  const pid = await new Promise((up, failed) => {
    holder.stdout.once('data', (one) => up(Number(one)));
    holder.once('exit', () => failed(new Error('it ended before its program was up')));
  });
  return { holder, pid };
}

/** The stand-in run as a Mythwright of the person's own, on a port the system gives, taking only the key they granted. */
async function theirs(at, key) {
  const record = join(at, 'theirs.jsonl');
  const child = spawn(process.execPath, [STANDIN, 'serve', '--listen', '127.0.0.1:0'], { env: { ...process.env, STANDIN_KEY: key, STANDIN_RECORD: record }, stdio: ['ignore', 'pipe', 'ignore'] });
  const url = await new Promise((up) => child.stdout.on('data', (one) => up(/http:\/\/127\.0\.0\.1:\d+/.exec(String(one))[0])));
  return { url, record, child };
}

test('the build carries Mythwright under its own name, with its packages and its revision, and leaves its client', () =>
  scratch(async (at) => {
    const into = join(at, 'carried');
    const done = carry(installed(join(at, 'installed')), into, tested());
    assert.equal(done.done, 'carried');
    assert.match(done.says, new RegExp(`Mythwright ${tested()}, the version it was tested with`));
    assert.ok(statSync(join(into, PROGRAM)).mode & 0o100, 'its program, named for Moonforge, runs');
    assert.equal(readFileSync(join(into, 'extensions/run-blocks/extension.yaml'), 'utf8'), 'extension: run-blocks\n');
    assert.equal(readFileSync(join(into, 'installed'), 'utf8'), 'revision abc1234\n');
    assert.ok(!existsSync(join(into, 'ui')) && !existsSync(join(into, 'factory')), 'nothing it does not run');
    assert.equal(carriedIn(into).version, tested());
    assert.equal(carry(join(at, 'installed'), into, tested()).done, 'same', 'carried again, nothing is done');
  }));

test('the version checked-with.toml names is the one carried, and one of another version does not take its place', () =>
  scratch(async (at) => {
    assert.match(tested(), /^\d+\.\d+\.\d+/, 'checked-with.toml names a version');
    const into = join(at, 'carried');
    carry(installed(join(at, 'tested')), into, tested());
    const newer = carry(installed(join(at, 'newer'), '9.9.9'), into, tested());
    assert.equal(newer.done, 'kept');
    assert.match(newer.says, new RegExp(`keeps the Mythwright it carries, ${tested().replaceAll('.', '\\.')}.*is 9\\.9\\.9`));
    assert.equal(carriedIn(into).version, tested());
    // With none of the tested version carried, another is carried, and that it differs is said.
    const alone = join(at, 'alone');
    const differs = carry(join(at, 'newer'), alone, tested());
    assert.equal(differs.done, 'carried');
    assert.match(differs.says, /carries Mythwright 9\.9\.9, and was tested with .*runs all the same/);
  }));

test('with no Mythwright to carry the build says so and goes on, and keeps what it carries', () =>
  scratch(async (at) => {
    const none = carry(join(at, 'nowhere'), join(at, 'carried'), tested());
    assert.equal(none.done, 'none');
    assert.match(none.says, /error 2001/);
    assert.ok(!existsSync(join(at, 'carried')));
    carry(installed(join(at, 'installed')), join(at, 'carried'), tested());
    assert.match(carry(join(at, 'nowhere'), join(at, 'carried'), tested()).says, /keeps the one it carries/);
    const ran = spawnSync(process.execPath, [join(HERE, 'scripts/engine.mjs'), 'carry', join(at, 'nowhere'), join(at, 'elsewhere')], { encoding: 'utf8' });
    assert.equal(ran.status, 0, 'a build is whole without it');
  }));

test('./moonforge starts the Mythwright it carries, never the one installed on the machine, and MOONFORGE_ENGINE names another', () =>
  scratch(async (at) => {
    const home = join(at, 'home');
    installed(join(home, '.local/lib/mythwright'));
    const env = { PATH: process.env.PATH, HOME: home, MOONFORGE_DATA: join(at, 'data'), MOONFORGE_CARRIED: join(at, 'carried') };
    const engine = (more = {}) => spawnSync('sh', [SCRIPT, 'engine'], { env: { ...env, ...more }, encoding: 'utf8' });
    const missing = engine();
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /the Mythwright it carries is not at .*\/data\/mythwright\/moonforge-engine.*error 2001/);
    assert.doesNotMatch(missing.stderr + missing.stdout, /\.local\/lib/, 'the installed one is not looked for');
    carry(join(home, '.local/lib/mythwright'), join(at, 'carried'), tested());
    const carried = engine();
    assert.equal(carried.status, 0, carried.stderr);
    assert.match(carried.stdout, new RegExp(`Mythwright ${tested()}, the one it carries, at .*/carried/moonforge-engine; tested with ${tested()}`));
    const named = engine({ MOONFORGE_ENGINE: join(at, 'carried', PROGRAM) });
    assert.match(named.stdout, /the one MOONFORGE_ENGINE names/);
  }));

test('the server starts its Mythwright with a data folder, settings and port of its own, and nothing of another Mythwright', { skip: noServer }, () =>
  scratch(async (at) => {
    const record = join(at, 'own.jsonl');
    const theirsSaid = { MW_URL: 'http://127.0.0.1:7700', MW_TOKEN: 'key_of_theirs', MW_DATA_DIR: join(at, 'theirs'), MYTHWRIGHT_PROFILE: 'theirs' };
    await served(at, STANDIN, { ...theirsSaid, HOME: join(at, 'home'), STANDIN_RECORD: record }, async ({ data, ask, stop, said }) => {
      assert.ok(!existsSync(join(data, 'engine')), 'nothing of it is started before a program is run');
      const runs = await ask('GET', '/run');
      assert.equal(runs.status, 200, JSON.stringify(runs.said));
      assert.deepEqual(runs.said, { ready: ['python'] });
      const all = lines(record);
      assert.deepEqual(all[0].args, ['version', '--json'], 'its version is asked before it starts');
      const serve = all.find((one) => one.args?.[0] === 'serve');
      const port = readFileSync(join(data, 'engine/port'), 'utf8').trim();
      assert.equal(serve.args[serve.args.indexOf('--data') + 1], join(data, 'engine/data'));
      assert.equal(serve.args[serve.args.indexOf('--listen') + 1], `127.0.0.1:${port}`);
      assert.notEqual(port, '7700');
      for (const one of all.filter((each) => each.env)) {
        assert.deepEqual(Object.keys(one.env).filter((name) => !['HOME', 'XDG_CONFIG_HOME'].includes(name)), [], `nothing of another Mythwright: ${one.args}`);
        if (one.args[0] !== 'version') assert.equal(one.env.XDG_CONFIG_HOME, join(data, 'engine/settings'), 'its settings are its own');
      }
      assert.ok(all.some((one) => one.asked === 'POST /api/packages' && one.token === 'owner-token'), 'code is turned on there by its owner');
      assert.doesNotMatch(said(), /tested with/, 'the version tested with is nothing to say');
      await stop();
      assert.ok(lines(record).some((one) => one.stopped), 'it is stopped with the app');
    });
  }));

test('the agent started for the person is given the model its line names before its first question, though its list came late', { skip: noServer }, () =>
  scratch(async (at) => {
    const record = join(at, 'own.jsonl');
    await served(at, STANDIN, { STANDIN_AGENT: '1', STANDIN_MODELS_LATE: '1', HOME: join(at, 'home'), STANDIN_RECORD: record }, async ({ ask }) => {
      const connected = await ask('POST', '/ask/connect?in=loop', { program: 'standin' });
      assert.equal(connected.status, 200, JSON.stringify(connected.said));
      // Ask is read as its line is drawn: once while its program's list is empty, and again at once, which does not ask it again.
      await ask('GET', '/ask?in=loop');
      await ask('GET', '/ask?in=loop');
      const listed = () => lines(record).filter((one) => one.asked?.endsWith(' /api/providers/standin/models')).length;
      assert.equal(listed(), 1, 'an empty list is kept a short while, not asked for at every look');
      // Asked again once that while is over, or at once where the person asks: then it has one.
      await ask('POST', '/ask/check?in=loop');
      const seen = await ask('GET', '/ask?in=loop');
      const slots = lines(record).filter((one) => one.slot).map((one) => one.slot.model ?? null);
      // What the turn's program is started with is the slot's model (Mythwright's package passes `--model` from it): so the slot has it.
      assert.equal(slots.at(-1), 'deep', `the slot is given the model the default stands for: ${JSON.stringify(slots)}`);
      assert.equal(seen.said.on?.chosen, 'deep', JSON.stringify(seen.said.on));
      assert.equal(seen.said.on?.default_is, 'deep', 'the page is told which the default stands for');
    });
  }));

test('only a model its program offers can be chosen, it is sent by the slot\'s name alone, and the default clears what was chosen', { skip: noServer }, () =>
  scratch(async (at) => {
    const record = join(at, 'own.jsonl');
    await served(at, STANDIN, { STANDIN_AGENT: '1', HOME: join(at, 'home'), STANDIN_RECORD: record }, async ({ ask }) => {
      assert.equal((await ask('POST', '/ask/connect?in=loop', { program: 'standin' })).status, 200);
      await ask('GET', '/ask?in=loop');
      const refused = await ask('POST', '/ask/model', { model: 'made-up' });
      assert.deepEqual([refused.status, refused.said.code], [400, 1005], JSON.stringify(refused.said));
      const sent = () => lines(record).filter((one) => one.slot).map((one) => one.slot);
      const before = sent().length;
      assert.equal((await ask('POST', '/ask/model', { model: 'swift' })).status, 200);
      assert.deepEqual(sent().slice(before), [{ name: 'guide', model: 'swift' }], 'nothing else of the slot is sent back, so none is widened');
      assert.equal((await ask('GET', '/ask?in=loop')).said.on?.chosen, 'swift');
      assert.equal((await ask('POST', '/ask/model', { model: 'default' })).status, 200);
      assert.equal(sent().at(-1).model, '', 'the default clears it, as "" does there and null does not');
    });
  }));

/** The two stand-in programs side by side, as a test of what changes from one to the other has them. */
const TWO = (at, more = {}) => ({ STANDIN_AGENT: '1', STANDIN_OTHER: '1', HOME: join(at, 'home'), STANDIN_RECORD: join(at, 'own.jsonl'), ...more });
/** What of the model Ask is told. */
const modelTold = ({ said: { on } }) => ({ program: on?.program, model: on?.model, chosen: on?.chosen, reported: on?.reported });

test('another program in place of the one that answers runs on its own default, or its first, and nothing of the old one\'s is shown', { skip: noServer }, () =>
  scratch(async (at) => {
    const ran = { standin: 'maker-deep-5-5-20261101', other: 'other-6-20261201' };
    await served(at, STANDIN, TWO(at, { STANDIN_RAN: JSON.stringify(ran) }), async ({ ask }) => {
      assert.equal((await ask('POST', '/ask/connect?in=first', { program: 'standin', told: 'x' })).status, 200);
      await ask('POST', '/ask/say?in=first', 'Which are you?');
      const { chosen, reported } = modelTold(await ask('GET', '/ask?in=first'));
      assert.deepEqual([chosen, reported], ['deep', ran.standin]);
      const slot = () => lines(join(at, 'own.jsonl')).filter((one) => one.slot).at(-1).slot;

      await ask('POST', '/ask/connect?in=first', { program: 'other', told: 'x' });
      const other = await ask('GET', '/ask?in=first');
      assert.deepEqual(modelTold(other), { program: 'other', model: 'Other 6', chosen: 'other-6', reported: undefined }, 'its own, before it has said anything');
      assert.equal(slot().model, 'other-6', 'and the next question runs on it');
      await ask('POST', '/ask/say?in=first', 'And you?');
      assert.equal(modelTold(await ask('GET', '/ask?in=first')).reported, ran.other, 'what it says it ran on is told, though its list has no such id');

      await ask('POST', '/ask/connect?in=first', { program: 'standin', told: 'x' });
      assert.deepEqual(modelTold(await ask('GET', '/ask?in=first')), { program: 'standin', model: 'Deep', chosen: 'deep', reported: undefined }, 'and back');
    });
  }));

test('a program that says it ran on the very id the one before it said is believed once it has answered', { skip: noServer }, () =>
  scratch(async (at) => {
    const ran = { standin: 'maker-deep-5-5', other: 'maker-deep-5-5' };
    await served(at, STANDIN, TWO(at, { STANDIN_RAN: JSON.stringify(ran) }), async ({ ask }) => {
      await ask('POST', '/ask/connect?in=first', { program: 'standin', told: 'x' });
      await ask('POST', '/ask/say?in=first', 'Which are you?');
      await ask('POST', '/ask/connect?in=first', { program: 'other', told: 'x' });
      assert.equal(modelTold(await ask('GET', '/ask?in=first')).reported, undefined);
      await ask('POST', '/ask/say?in=first', 'And you?');
      assert.equal(modelTold(await ask('GET', '/ask?in=first')).reported, 'maker-deep-5-5');
    });
  }));

test('a copy left with another program\'s model puts itself right as Ask is opened, and one left whole is as it was', { skip: noServer }, async () => {
  const opened = (slot, work) =>
    scratch((at) => served(at, STANDIN, TWO(at, { STANDIN_SLOT: JSON.stringify({ active: true, updated: 5, ...slot }) }), async ({ ask }) => work(modelTold(await ask('GET', '/ask?in=first')), lines(join(at, 'own.jsonl')).filter((one) => one.slot).map((one) => one.slot), ask)));
  await opened({ adapter: 'other', model: 'deep', reported: 'maker-deep-5-5' }, async (told, sent, ask) => {
    assert.deepEqual(told, { program: 'other', model: 'Other 6', chosen: 'other-6', reported: undefined });
    assert.deepEqual(sent, [{ name: 'guide', model: 'other-6' }], 'its slot is given it too, so it is what runs');
    assert.deepEqual(modelTold(await ask('GET', '/ask?in=first')), told, 'and it stays so');
  });
  await opened({ adapter: 'standin', model: 'other-6', reported: 'other-6-20261201' }, (told, sent) => {
    assert.deepEqual(told, { program: 'standin', model: 'Deep', chosen: 'deep', reported: undefined });
    assert.deepEqual(sent, [{ name: 'guide', model: 'deep' }]);
  });
  await opened({ adapter: 'other', model: 'other-6-mini', reported: 'maker-deep-5-5' }, (told, sent) => {
    assert.deepEqual([told.chosen, told.reported, sent], ['other-6-mini', undefined, []], 'one chosen since is kept, and what no answer since bears out is not told');
  });
});

test('a switch asks the program it is to, and no other, and not again on a later one', { skip: noServer }, () =>
  scratch(async (at) => {
    await served(at, STANDIN, TWO(at, { STANDIN_SLOT: JSON.stringify({ active: true, adapter: 'standin', model: 'deep', updated: 5 }) }), async ({ ask }) => {
      const asked = () => lines(join(at, 'own.jsonl')).filter((one) => one.asked?.startsWith('POST /api/providers/')).map((one) => one.asked.split('/')[3]);
      const to = async (program) => assert.equal((await ask('POST', '/ask/connect?in=first', { program, told: 'x' })).said.on?.program, program, 'its answer is all that Ask shows');
      await ask('GET', '/ask?in=first');
      assert.deepEqual(asked(), [], 'none is started while one answers');
      await to('other');
      assert.deepEqual(asked(), ['other']);
      await to('standin');
      await to('other');
      await to('standin');
      assert.deepEqual(asked(), ['other', 'standin'], 'each once');
    });
  }));

test('the programs there are to switch to are asked as the list of them is opened, side by side, and a switch meanwhile waits on its own alone', { skip: noServer }, () =>
  scratch(async (at) => {
    const takes = { standin: 1500, other: 300 };
    await served(at, STANDIN, TWO(at, { STANDIN_TAKES: JSON.stringify(takes), STANDIN_SLOT: JSON.stringify({ active: true, adapter: 'standin', model: 'deep', updated: 5 }) }), async ({ ask }) => {
      await ask('GET', '/ask?in=first');
      const all = ask('POST', '/ask/ahead');
      const began = Date.now();
      assert.equal((await ask('POST', '/ask/connect?in=first', { program: 'other', told: 'x' })).status, 200);
      assert.ok(Date.now() - began < 1200, `it did not wait for the slower: ${Date.now() - began} ms`);
      assert.equal((await all).status, 200);
      assert.equal(lines(join(at, 'own.jsonl')).filter((one) => one.asked === 'POST /api/providers/other/models').length, 1, 'asked once between the two');
    });
  }));

test('a switch that cannot be done leaves the one that answered as it was, and says why', { skip: noServer }, async () => {
  const left = { active: true, adapter: 'standin', model: 'swift', updated: 5 };
  for (const [more, why] of [[{ STANDIN_OUT: 'other' }, /not signed in/], [{ STANDIN_REFUSES: 'other' }, /cannot be held to it/], [{ STANDIN_REFUSES: 'other', working: 7 }, /cannot be held to it/]])
    await scratch(async (at) => {
      const { working, ...env } = more;
      await served(at, STANDIN, TWO(at, { ...env, STANDIN_SLOT: JSON.stringify({ ...left, ...(working && { working }) }) }), async ({ ask }) => {
        await ask('GET', '/ask?in=first');
        const refused = await ask('POST', '/ask/connect?in=first', { program: 'other', told: 'x' });
        assert.ok(refused.status >= 400, String(refused.status));
        assert.match(refused.said.says, why);
        const { program, chosen } = modelTold(await ask('GET', '/ask?in=first'));
        assert.deepEqual([program, chosen], ['standin', 'swift']);
      });
    });
});

test('the words pasted to an agent of the person\'s own say how it waits by the runners beside the page, and name none that no runner names', { skip: noServer }, async () => {
  const ran = (own, runners, work) =>
    scratch(async (at) => {
      mkdirSync(join(at, 'app/runners'), { recursive: true });
      for (const [name, says] of Object.entries(runners)) writeFileSync(join(at, 'app/runners', `${name}.json`), JSON.stringify(says));
      await served(at, STANDIN, { STANDIN_AGENT: '1', ...(own !== null && { STANDIN_OWN: own }) }, ({ ask }) => work(ask));
    });
  const runners = { behind: { id: 'behind', title: 'Behind', waits: 'wait behind.' }, before: { id: 'before', title: 'Before', waits: 'wait in front.' } };
  const nameless = /with none\. If your program wakes you when a command in the background ends, run it in the background\. If it does not, or you are not sure, run it in the foreground/;
  const wake = async (ask) => (await ask('GET', '/ask?in=first')).said.on.wake;
  const invited = async (ask) => (await ask('POST', '/ask/invite?in=first', 'told')).said.lines;
  await ran('Behind 2.1', runners, async (ask) => assert.match(await wake(ask), /with none\. Wait behind\. Run it again each time it ends/));
  await ran('Nobody knows it', runners, async (ask) => assert.match(await wake(ask), nameless));
  await ran(null, runners, async (ask) => assert.match(await invited(ask), /with none\. If you are Before, wait in front\. If you are Behind, wait behind\. Any other program: if your program wakes you/));
  await ran(null, {}, async (ask) => assert.match(await invited(ask), nameless));
});

test('what held.sh starts ends when what started it is killed, by any signal, and what another started goes on', { timeout: 120_000 }, () =>
  scratch(async (at) => {
    const serve = (name) => {
      mkdirSync(join(at, name), { recursive: true });
      return holding(join(at, name), STANDIN, 'serve', '--data', join(at, name, 'data'), '--listen', '127.0.0.1:0');
    };
    const other = await serve('other');
    try {
      for (const signal of SIGNALS) {
        const one = await serve(signal);
        const its = join(at, signal, 'data');
        assert.ok(lines(join(its, 'serving'))[0].pid === one.pid, 'the program is the very process that was started');
        one.holder.kill(signal);
        assert.ok(await within(4, () => !running(its).length), `${signal} leaves neither it nor what waited beside it: ${running(its)}`);
      }
      assert.ok(running(join(at, 'other/data')).includes(other.pid), 'the other goes on');
    } finally {
      other.holder.kill('SIGKILL');
    }
    assert.ok(await within(4, () => !running(at).length), `nothing is left: ${running(at)}`);
  }));

test('what does not end when held.sh asks it to is made to, a few seconds later', { timeout: 120_000 }, () =>
  scratch(async (at) => {
    const deaf = join(at, 'deaf');
    const { holder } = await holding(at, '/bin/sh', '-c', 'trap "" TERM; echo up; while :; do sleep 0.1; done', deaf);
    const asked = performance.now();
    holder.kill('SIGKILL');
    // held.sh counts fifty waits of a tenth of a second, and looks whether it runs between them: on a busy computer that is well over five.
    assert.ok(await within(60, () => !running(deaf).length), `it is gone: ${running(deaf)}`);
    const took = performance.now() - asked;
    assert.ok(took >= 4500, `it is given time to end by itself: ${took}`);
  }));

test('a server that is killed, by any signal, leaves no Mythwright running, and touches none of another Moonforge', { skip: noServer, timeout: 120_000 }, () =>
  scratch(async (at) => {
    const engines = (folder) => running(join(folder, 'data/engine/data'));
    await served(join(at, 'other'), STANDIN, { STANDIN_RECORD: join(at, 'other.jsonl') }, async (other) => {
      assert.equal((await other.ask('GET', '/run')).status, 200);
      for (const signal of SIGNALS) {
        const [folder, record] = [join(at, signal), join(at, `${signal}.jsonl`)];
        await served(folder, STANDIN, { STANDIN_RECORD: record }, async ({ ask, server }) => {
          assert.equal((await ask('GET', '/run')).status, 200);
          const { pid } = lines(record).find((one) => one.args?.[0] === 'serve');
          assert.ok(engines(folder).includes(pid), 'it runs');
          // Rust's runtime takes the first SEGV sent from outside for a stack that overflowed, finds none, and sets it back to what it
          // does by itself: the server goes on, and is ended by the second.
          const ended = () => server.exitCode !== null || server.signalCode !== null;
          for (let sent = 0; sent < 2 && !ended(); sent += 1) {
            server.kill(signal);
            await within(2, ended);
          }
          assert.equal(server.signalCode, signal, `the server was ended by ${signal}`);
          assert.ok(await within(4, () => !engines(folder).length), `${signal} leaves none: ${engines(folder)}`);
          assert.ok(!lines(record).some((one) => one.stopped), 'nobody was there to stop it in order');
        });
      }
      assert.equal((await other.ask('GET', '/run')).status, 200);
      assert.equal(lines(join(at, 'other.jsonl')).filter((one) => one.args?.[0] === 'serve').length, 1, 'the other was never started again');
    });
  }));

test('a Mythwright that an earlier server left in the folder is stopped, and one that ends with this server takes its address', { skip: noServer, timeout: 60_000 }, () =>
  scratch(async (at) => {
    const [data, before] = [join(at, 'data/engine/data'), join(at, 'left.jsonl')];
    // As a server from before decision 0030 left it: nothing waits beside it.
    const left = spawn(process.execPath, [STANDIN, 'serve', '--data', data, '--listen', '127.0.0.1:0'], { env: { ...process.env, STANDIN_RECORD: before }, stdio: ['ignore', 'pipe', 'ignore'] });
    try {
      const port = await new Promise((up) => left.stdout.once('data', (one) => up(/:(\d+)\s*$/.exec(String(one))[1])));
      await served(at, STANDIN, { STANDIN_RECORD: join(at, 'own.jsonl') }, async ({ ask, server }) => {
        const runs = await ask('GET', '/run');
        assert.equal(runs.status, 200, JSON.stringify(runs.said));
        assert.ok(lines(before).some((one) => one.stopped), 'the one left was stopped in order');
        assert.ok(await within(4, () => left.exitCode === 0));
        assert.equal(readFileSync(join(at, 'data/engine/port'), 'utf8').trim(), port, 'the same address');
        assert.ok(running(data).length, 'one of its own runs');
        server.kill('SIGKILL');
        assert.ok(await within(4, () => !running(data).length), `and ends with it: ${running(data)}`);
      });
    } finally {
      left.kill('SIGKILL');
    }
  }));

test('a Mythwright of another version is run all the same, and that it differs is said', { skip: noServer }, () =>
  scratch(async (at) => {
    await served(at, STANDIN, { STANDIN_VERSION: '9.9.9', STANDIN_RECORD: join(at, 'own.jsonl') }, async ({ ask, said }) => {
      assert.equal((await ask('GET', '/run')).status, 200);
      assert.match(said(), new RegExp(`tested with Mythwright ${tested().replaceAll('.', '\\.')}.*is Mythwright 9\\.9\\.9\\. It runs all the same`));
    });
  }));

test('error 2001 says the install is not whole, never to install Mythwright', { skip: noServer }, () =>
  scratch(async (at) => {
    await served(at, join(at, 'mythwright', PROGRAM), {}, async ({ ask }) => {
      const got = await ask('GET', '/run');
      assert.equal(got.status, 409);
      assert.equal(got.said.code, 2001);
      assert.match(got.said.error ?? got.said.message ?? JSON.stringify(got.said), /this install of it is not whole\. Install the app again/);
      assert.doesNotMatch(JSON.stringify(got.said), /Install it,|--engine/);
    });
  }));

test('a Mythwright of the person\'s is used only once they connect it, the one inside is then not started, and nothing is done there as its owner', { skip: noServer }, () =>
  scratch(async (at) => {
    const own = join(at, 'own.jsonl');
    const mine = await theirs(at, 'key_granted');
    try {
      const data = join(at, 'data');
      const connect = (...more) => spawnSync(SERVER, ['connect', '--data', data, ...more], { env: { ...process.env, STANDIN_GRANT: 'key_granted', STANDIN_RECORD: join(at, 'mw.jsonl') }, encoding: 'utf8' });
      assert.match(connect('--id', 'moonforge', '--mw', STANDIN, 'http://192.168.1.2:7700').stderr, /not a Mythwright on this machine/);
      const made = connect('--id', 'moonforge', '--mw', STANDIN, mine.url);
      assert.equal(made.status, 0, made.stderr);
      assert.match(made.stdout, /Connected: .*a key named moonforge/);
      const asked = lines(join(at, 'mw.jsonl'))[0].args;
      assert.deepEqual(asked.slice(0, 2), ['key', 'moonforge']);
      assert.ok(asked.includes('extensions:run-blocks') && asked.at(-1) === mine.url, asked.join(' '));
      assert.equal(readFileSync(join(data, 'connected.key'), 'utf8'), 'key_granted');
      assert.equal(statSync(join(data, 'connected.key')).mode & 0o777, 0o600, 'its key is for the person alone');
      assert.match(readFileSync(join(data, 'connected.toml'), 'utf8'), new RegExp(`^url = "${mine.url}"$`, 'm'));
      await served(at, STANDIN, { STANDIN_RECORD: own }, async ({ ask, stop }) => {
        const got = await ask('GET', '/run');
        assert.equal(got.status, 409);
        assert.equal(got.said.code, 2008);
        assert.match(JSON.stringify(got.said), /Run `mw package add run-blocks` there yourself/);
        assert.deepEqual(lines(own), [], 'the one inside is not started, nor asked its version');
        const there = lines(mine.record).filter((one) => one.asked);
        assert.ok(there.length && there.every((one) => one.token === 'key_granted'), 'only the key granted is used there');
        assert.ok(!there.some((one) => one.asked === 'POST /api/packages' || one.asked === 'POST /api/system/stop'));
        await stop();
        assert.equal(mine.child.exitCode, null, 'theirs goes on as they left it');
      });
      const off = connect('--off');
      assert.match(off.stdout, /used again/);
      assert.ok(!existsSync(join(data, 'connected.toml')) && !existsSync(join(data, 'connected.key')));
    } finally {
      mine.child.kill();
    }
  }));

test('the Mythwright the build carried starts on a folder and port of its own, runs a program behind its wall, and ends with the app', { skip: (noServer || (!existsSync(CARRIED) && `the build has carried no Mythwright to ${CARRIED}`)), timeout: 120_000 }, (t) =>
  scratch(async (at) => {
    // A copy of what was carried, as start() puts it beside the server.
    const inside = join(at, 'mythwright');
    cpSync(join(HERE, 'dist/mythwright'), inside, { recursive: true });
    await served(at, join(inside, PROGRAM), { HOME: join(at, 'home'), MW_URL: 'http://127.0.0.1:7700' }, async ({ data, ask, stop }) => {
      const runs = await ask('GET', '/run');
      assert.equal(runs.status, 200, JSON.stringify(runs.said));
      const port = readFileSync(join(data, 'engine/port'), 'utf8').trim();
      assert.notEqual(port, '7700');
      assert.ok(existsSync(join(data, 'engine/data')), 'its data is in the app\'s folder');
      if (runs.said.ready.includes('python')) {
        const outcomeOf = async (code) => {
          let allow = [];
          for (;;) {
            const ran = await ask('POST', '/run', { code, language: 'python', allow });
            assert.equal(ran.status, 200, JSON.stringify(ran.said).slice(0, 2000));
            if (!ran.said.asks || allow.includes(ran.said.asks)) return ran.said.run.outcome;
            allow = [...allow, ran.said.asks];
          }
        };
        const outcome = await outcomeOf('print(6 * 7)');
        assert.equal(outcome.output.trim(), '42', JSON.stringify(outcome));
        assert.equal(outcome.walled, true, 'it ran behind the wall');
        // A lesson of the factory with both its sets, at the largest they may be, goes through the same way whole (src/hall/data.ts), and
        // an error in the learner's code says the learner's own line, whatever the runner calls the file it runs.
        // The first has the most products, and the second the most bytes (src/hall/data.test.ts measures both with no server).
        for (const file of [largest('plain', 6), largest('wide', 4, true)]) {
          const lines = dataLines(file, { step: 'orders.read', data: 'orders', plain: 1, hard: 399 });
          const lab = { file: 'read.py', tests: 'check("both sets are here", len(HALL["orders"]) + len(_UNSEEN["orders"]), 800)' };
          const [whole, broken] = ['print(len(HALL["orders"]))', 'a = 1\n\nprint(b)'].map((code) => prepared(code, lab, true, lines));
          t.diagnostic(`a program of ${Buffer.byteLength(whole.text)} bytes is sent`);
          const came = whole.said(await outcomeOf(whole.text));
          assert.equal(came.output.trim(), '400\n@checks\n@ok both sets are here\n@checked', JSON.stringify(came).slice(0, 2000));
          assert.match(broken.said(await outcomeOf(broken.text)).errors, /line 3, in <module>/);
        }
        // One that is too slow is told so in our words, and after which check. What runs it says it in its own, which a newer one may change:
        // then this fails, and TIME_OVER in src/program.ts is to know the new ones too.
        const slow = { file: 'slow.py', tests: 'check("the first", lambda: f(1), 1)\ncheck("the second", lambda: f(2), 2)' };
        const { text, said } = prepared('def f(n):\n    while n > 1:\n        pass\n    return n', slow, true);
        const ended = said(await outcomeOf(text));
        const late = timeSaid(ended);
        assert.match(late.stopped, /^It ran longer than [\d.]+ seconds?\.$/, JSON.stringify(ended));
        assert.equal(late.output.trim(), '@checks\n@ok the first', JSON.stringify(ended));
        assert.match(answerOf(slow, late).says, /^It was stopped: it ran longer than [\d.]+ seconds?, after the check “the first”\. /);
        // Run, with no checks after it: what it printed before it was stopped is there, and an error is at the learner's own line.
        const [endless, wrong] = ["print('here')\nwhile True: pass\n", 'a = 1\n\nprint(b)\n'].map((code) => prepared(code, { file: 'endless.py' }, false).there);
        const stopped = timeSaid(endless.said(await outcomeOf(endless.text)));
        assert.match(stopped.stopped, /^It ran longer than [\d.]+ seconds?\.$/, JSON.stringify(stopped));
        assert.equal(stopped.output.trim(), 'here', JSON.stringify(stopped));
        assert.match(wrong.said(await outcomeOf(wrong.text)).errors, /line 3, in <module>/);
      }
      await stop();
      const gone = await fetch(`http://127.0.0.1:${port}/api/me`).then(() => false, () => true);
      assert.ok(gone, 'it ended with the app');
    });
  }));

// The copy beside it is a copy: what is carried after it does not change the one that runs.
test('what start() puts beside the server is the carried copy, and is put again only where it changed', () =>
  scratch(async (at) => {
    const carried = join(at, 'carried');
    carry(installed(join(at, 'installed')), carried, tested());
    const env = { PATH: process.env.PATH, HOME: join(at, 'home'), MOONFORGE_DATA: join(at, 'data'), MOONFORGE_CARRIED: carried };
    // place() is start()'s, run alone: the script's own functions, with nothing started.
    const alone = join(at, 'place.sh');
    writeFileSync(alone, `${readFileSync(SCRIPT, 'utf8').replace(/\ncase \$\{1:-\} in[\s\S]*$/, '\n')}\nplace\n`);
    const placed = () => spawnSync('sh', [alone], { env, encoding: 'utf8' });
    const first = placed();
    assert.equal(first.status, 0, first.stderr);
    const inside = join(at, 'data/mythwright');
    assert.equal(readFileSync(join(inside, 'carried.toml'), 'utf8'), readFileSync(join(carried, 'carried.toml'), 'utf8'));
    const was = statSync(join(inside, PROGRAM)).ino;
    placed();
    assert.equal(statSync(join(inside, PROGRAM)).ino, was, 'the same is not put again');
    writeFileSync(join(at, 'installed/installed'), 'revision def5678\n');
    carry(join(at, 'installed'), carried, tested());
    placed();
    assert.equal(readFileSync(join(inside, 'installed'), 'utf8'), 'revision def5678\n');
  }));
