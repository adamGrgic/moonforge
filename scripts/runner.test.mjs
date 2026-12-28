// The frame a program runs in inside the page, as scripts/runner.mjs builds it: its policy, the frame's half with workers that are made up,
// and the worker's half in a worker of Node's, which is given what a browser's has and Node's has not. No browser is asked here.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runInNewContext, Script } from 'node:vm';
import { Worker } from 'node:worker_threads';
import { FILES, MEMORY, MOST_PRINTED, TOO_DEEP, TOO_MUCH } from '../runners/python/python.mjs';
import { STOPPED } from '../src/program.ts';
import { carried } from '../src/runner/carried.ts';
import { PageRunner } from '../src/runner/page.ts';
import { frameText, runnerPage, startingText, workerText } from './runner.mjs';
import { listed, runnerIn } from './runners.mjs';
import { STAND_IN } from './standin-python.mjs';

import { answerOf, isUnknown, joined, placeSaid, speak, wrongLines } from '../src/program.ts';
import { turned } from '../src/runner/turned.ts';
import { standsIn } from './courses.mjs';
import { bring } from './runners.mjs';
import { programs } from './translated.mjs';

// ---- The file ----

const PAGE = runnerPage();
const scriptsIn = (page) => [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((one) => one[1]);

test('the frame is one page with one script, and its policy allows that script by the hash of its text', () => {
  const scripts = scriptsIn(PAGE);
  assert.equal(scripts.length, 1);
  assert.equal(PAGE.match(/<\/script/gi).length, 1, 'nothing in the script ends it early');
  const hash = createHash('sha256').update(scripts[0], 'utf8').digest('base64');
  const policy = /<meta http-equiv="content-security-policy" content="([^"]+)">/.exec(PAGE)[1];
  assert.equal(policy, `default-src 'none'; script-src 'sha256-${hash}' blob: 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'`);
  assert.ok(PAGE.indexOf('<meta http-equiv') < PAGE.indexOf('<script'), 'it stands before the script');
  assert.doesNotMatch(PAGE, /\r|https?:\/\/|\bsrc=/, 'and nothing else is loaded');
});

test('the server sends that policy with what only a server can say, and takes the hash from the file', () => {
  const rust = readFileSync(new URL('../server/src/page.rs', import.meta.url), 'utf8');
  const sent = /"(sandbox allow-scripts; [^"]+)"/.exec(rust)[1].replace('{script}', /format!\("('sha256-\{hash\}'[^"]+)"\)/.exec(rust)[1]);
  const inFile = /content="(default-src[^"]+)"/.exec(PAGE)[1].replace(/sha256-[^']+/, 'sha256-{hash}');
  assert.equal(sent, `sandbox allow-scripts; ${inFile}; frame-ancestors 'self'`);
  assert.match(PAGE.split("'sha256-")[1].split("'")[0], /^[A-Za-z0-9+/=]{44}$/, 'the first hash in the file is the one it looks for');
});

test('the build puts the frame beside the page, for the app and for the page alone', () => {
  const build = readFileSync(new URL('../moonforge', import.meta.url), 'utf8');
  assert.match(build, /scripts\/runner\.mjs" "\$here\/dist\/runner\.html"\n\s+cp "\$here\/dist\/runner\.html" "\$data\/app\/runner\.html"/);
});

// ---- The frame's half ----

const APP = 'http://127.0.0.1:7710';
/** The frame's script run with a page and workers that are made up: what it told the page, and the workers it made. */
function framed({ at = APP } = {}) {
  const told = [];
  const workers = [];
  const page = { postMessage: (said, to) => told.push([JSON.parse(JSON.stringify(said)), to]) };
  let hears;
  class Made {
    constructor(address) {
      Object.assign(this, { address, given: [], isEnded: false });
      workers.push(this);
    }
    postMessage(said) {
      this.given.push(said);
    }
    terminate() {
      this.isEnded = true;
    }
    says(data) {
      this.onmessage({ data });
    }
  }
  const self = { parent: page, location: new URL(at), Worker: Made, Blob, URL: { createObjectURL: (blob) => `blob:null/${blob.size}` }, addEventListener: (_, heard) => (hears = heard) };
  self.self = self;
  runInNewContext(frameText(), self);
  const from = new URL(at).protocol === 'file:' ? 'null' : new URL(at).origin;
  const ask = (data, { source = page, origin = from } = {}) => hears({ source, origin, data });
  return { told, workers, ask, says: () => told.map(([said]) => said) };
}
/** One with a worker that has begun, number 7. */
function begun() {
  const all = framed();
  all.ask({ keep: 1 });
  all.ask({ make: 7, of: 1 });
  all.workers[0].says({ ready: { anything: 1 } });
  all.told.length = 0;
  return all;
}

test('the frame says it is ready once it listens, to the page of its own address alone', () => {
  const { told } = framed();
  assert.deepEqual(told, [[{ is: 'ready' }, APP]]);
  assert.deepEqual(framed({ at: 'file:///moonforge/runner.html' }).told, [[{ is: 'ready' }, '*']], 'opened from a disk there is no address to name');
});

test('the frame makes a worker of a kind it was told of, hands it its bytes, and passes on that it is ready', () => {
  const { workers, ask, says } = framed();
  const files = { 'a.wasm': new Uint8Array([1, 2]) };
  ask({ keep: 1, script: 'onmessage = null', files });
  ask({ keep: 2 });
  ask({ make: 3, of: 1 });
  ask({ make: 4, of: 2 });
  ask({ make: 5, of: 9 });
  assert.deepEqual(workers.map((one) => one.address), ['blob:null/16', `blob:null/${Buffer.byteLength(workerText())}`], 'one with no script is the frame’s own, and of a kind nobody told of there is none');
  assert.equal(workers[0].given[0].files, files);
  workers[1].says({ ready: true });
  workers[0].says({ none: 'no memory' });
  assert.deepEqual(says().slice(1), [{ ready: true, of: 4 }, { none: 'no memory', of: 3 }]);
  assert.deepEqual(workers.map((one) => one.isEnded), [true, false]);
});

test('a kind that names what starts it has the worker that takes that in, which is told the name', () => {
  const { workers, ask } = framed();
  const files = { 'begins.mjs': new Uint8Array([1]) };
  ask({ keep: 1, starts: 'begins.mjs', files });
  ask({ make: 2, of: 1 });
  assert.equal(workers[0].address, `blob:null/${Buffer.byteLength(startingText())}`);
  assert.deepEqual([workers[0].given[0].files, workers[0].given[0].starts], [files, 'begins.mjs']);
});

test('asked whether it is there the frame says so at once, whatever its workers do', () => {
  const { ask, says } = begun();
  ask({ run: 7, text: 'for (;;);' });
  ask({ asks: true });
  ask({ asks: 'yes' });
  assert.deepEqual(says(), [{ is: 'here' }]);
});

test('what does not come from the page that holds the frame is let go, and so is what has no shape', () => {
  const { workers, ask, told } = begun();
  ask({ run: 7, text: 'x' }, { source: {} });
  ask({ end: 7 }, { origin: 'https://example.com' });
  for (const one of [null, 'end', 7, [], {}, { run: 7 }, { run: '7', text: 'x' }, { end: '7' }, { make: 7, of: 1 }]) ask(one);
  assert.deepEqual([workers.length, workers[0].given.length, workers[0].isEnded, told.length], [1, 1, false, 0]);
  ask({ run: 7, text: 'x' });
  assert.equal(workers[0].given[1].text, 'x');
});

test('a worker speaks for its own run alone, whatever number it names, and only in words', () => {
  const { workers, ask, says } = begun();
  ask({ make: 8, of: 1 });
  workers[1].says({ ready: true });
  workers[0].says({ output: 'mine\n', of: 8, end: 8, ended: true, is: 'ready', ready: true, none: 'x', broke: 'x', make: 9 });
  assert.deepEqual(says().slice(1), [{ output: 'mine\n', of: 7 }]);
  assert.equal(workers[1].isEnded, false);
  for (const one of [null, 'over', { output: { html: '<b>' } }, { errors: ['x'] }, { cut: 'yes' }, { over: true }, { over: { exit: 0 } }, { over: { exit: 'x', ms: 1, broke: null } }, { over: { exit: 0, ms: NaN, broke: null } }]) workers[0].says(one);
  assert.equal(says().length, 2, 'none of these is passed on');
});

test('a run that is over is over: its worker is ended, and says nothing after it', () => {
  const { workers, says } = begun();
  workers[0].says({ over: { exit: 0, ms: 3, broke: null, of: 8 } });
  workers[0].says({ output: 'late' });
  assert.deepEqual(says(), [{ over: { exit: 0, ms: 3, broke: null }, of: 7 }]);
  assert.equal(workers[0].isEnded, true);
});

test('a worker that gathers nothing is cut all the same, and that is said once', () => {
  const { workers, says } = begun();
  const lump = 'x'.repeat(400_000);
  for (let n = 0; n < 5; n += 1) workers[0].says({ output: lump });
  workers[0].says({ cut: true });
  assert.equal(says().map((one) => one.output ?? '').join('').length, MOST_PRINTED);
  assert.equal(says().filter((one) => one.cut).length, 1);
});

test('told to end one, the frame ends it whatever it does, and says so; one that breaks by itself is said to have', () => {
  const { workers, ask, says } = begun();
  ask({ end: 7 });
  ask({ end: 99 });
  assert.equal(workers[0].isEnded, true);
  assert.deepEqual(says(), [{ of: 7, ended: true }, { of: 99, ended: true }]);
  const other = begun();
  other.workers[0].onerror({ preventDefault() {}, message: 'out of memory' });
  assert.deepEqual(other.says(), [{ broke: 'out of memory', of: 7 }]);
});

// ---- The worker's half ----

/** What Chromium puts ahead of why a script it loads into a worker cannot be read. */
const LOADED = "Failed to execute 'importScripts' on 'WorkerGlobalScope': ";
/** What a worker of a browser's has and one of Node's has not, and none of what Node's has besides: here an address holds its script. */
const LIKE_A_BROWSER = `
  const LOADED = ${JSON.stringify(LOADED)};
  const { parentPort } = require('node:worker_threads');
  const { runInThisContext } = require('node:vm');
  const own = process;
  globalThis.self = globalThis;
  const heard = { message: [], error: [], unhandledrejection: [] };
  self.addEventListener = (what, does) => void heard[what].push(does);
  self.postMessage = (said) => parentPort.postMessage(said);
  self.close = () => {};
  const texts = new Map();
  URL.createObjectURL = (blob) => blob.at;
  self.Blob = class { constructor([of]) { const text = typeof of === 'string' ? of : new TextDecoder().decode(of); this.at = 'data:text/javascript,' + encodeURIComponent(text); texts.set(this.at, text); } };
  // A script that cannot be read is told of as Chromium tells it, with how it was loaded ahead of why.
  self.importScripts = (at) => {
    try {
      runInThisContext(texts.get(at), { filename: at });
    } catch (error) {
      if (error?.name === 'SyntaxError') error.message = LOADED + error.message;
      throw error;
    }
  };
  self.fetch = () => new Promise((_, failed) => setImmediateOfNode(() => failed(new TypeError('Failed to fetch'))));
  const setImmediateOfNode = setImmediate;
  const event = (more) => ({ preventDefault() {}, ...more });
  own.on('uncaughtException', (error) => {
    const line = /^data:[^\\n]*?:(\\d+)\\n/.exec(error?.stack ?? '')?.[1];
    // Node puts the place and the line itself ahead of what was thrown, which a browser does not.
    if (line) error.stack = error.stack.replace(/^data:[^]*?\\n\\n/, '');
    heard.error.forEach((one) => one(event({ error, message: 'Uncaught ' + error, lineno: Number(line ?? 0) })));
  });
  own.on('unhandledRejection', (reason) => heard.unhandledrejection.forEach((one) => one(event({ reason }))));
  parentPort.on('message', (data) => heard.message.forEach((one) => one({ data })));
  for (const name of ['process', 'Buffer', 'setImmediate', 'clearImmediate', 'global', 'require', 'module', 'exports', '__dirname', '__filename']) delete globalThis[name];
`;
/** What came of a program in the frame's own worker; ended by us after `within` where it does not end by itself, and `afterCut` after it said
 *  that what it prints is cut. */
const ran = (text, { within = 60_000, afterCut = within, browser = LIKE_A_BROWSER } = {}) =>
  new Promise((done, failed) => {
    const worker = new Worker(`${browser}\n${workerText()}`, { eval: true });
    const came = { output: '', errors: '', messages: 0, cut: 0, over: null };
    const end = () => (clearTimeout(clock), worker.terminate().then(() => done(came)));
    let clock = setTimeout(end, within);
    worker.on('error', failed);
    worker.on('message', (said) => {
      if (said.ready) return worker.postMessage({ text });
      came.messages += 1;
      came.output += said.output ?? '';
      came.errors += said.errors ?? '';
      came.cut += said.cut ? 1 : 0;
      if (said.cut) (clearTimeout(clock), (clock = setTimeout(end, afterCut)));
      if (said.over) end(((came.over = said.over), undefined));
    });
    worker.postMessage({ files: {} });
  });

test('a JavaScript program runs, prints and is over, and how long it took is said', async () => {
  const began = performance.now();
  const { output, errors, over } = await ran('let sum = 0;\nfor (let n = 1; n <= 4; n += 1) sum += n;\nconsole.log("sum", sum);\nconsole.error("to errors");');
  assert.deepEqual([output, errors, over.exit, over.broke], ['sum 10\n', 'to errors\n', 0, null]);
  assert.ok(over.ms >= 0 && over.ms < performance.now() - began);
});

test('it runs as a script does: a name never declared is made, and a comment last does not matter', async () => {
  const { output, over } = await ran('total = 2;\nconsole.log(total); // the end');
  assert.deepEqual([output, over.exit], ['2\n', 0]);
});

test('values are printed as whoever learnt it from a book expects', async () => {
  const lines = [
    ['[1, "a", [2]], { a: 1, "b c": null }', "[ 1, 'a', [ 2 ] ] { a: 1, 'b c': null }"],
    ['[], {}, -0, 10n, undefined, true', '[] {} -0 10n undefined true'],
    ['new Map([["k", 1]]), new Set([1, 2])', "Map(1) { 'k' => 1 } Set(2) { 1, 2 }"],
    ['function f() {}, class A {}, () => 1', '[Function: f] [class A] [Function (anonymous)]'],
    ['new (class Point { x = 1 })()', 'Point { x: 1 }'],
    ['{ a: { b: { c: { d: 1 } } } }', '{ a: { b: { c: [Object] } } }'],
    ['new Uint8Array(3), new Date(0)', 'Uint8Array(3) [ 0, 0, 0 ] 1970-01-01T00:00:00.000Z'],
    ['"%s is %d%%", "x", 5, "more"', 'x is 5% more'],
    ['new TypeError("no"), [new Error("in")]', 'TypeError: no [ [Error: in] ]'],
    ['"it\'s", ["it\'s"]', 'it\'s [ "it\'s" ]'],
    ['cycle', '{ self: [Circular] }'],
  ];
  const { output, errors } = await ran(`const cycle = {}; cycle.self = cycle;\n${lines.map(([code]) => `console.log(${code});`).join('\n')}`);
  assert.equal(errors, '');
  assert.deepEqual(output.trimEnd().split('\n'), lines.map(([, said]) => said));
});

test('a long list is laid out on several lines, and the longest is cut', async () => {
  const { output } = await ran('console.log(Array.from({ length: 150 }, (_, n) => n));');
  assert.ok(output.startsWith('[\n  0, 1, 2,') && output.endsWith('... 50 more items\n]\n'), output);
  assert.ok(output.split('\n').every((line) => line.length <= 76));
});

test('a program that breaks says why last, after the lines it broke in', async () => {
  const { output, errors, over } = await ran('console.log("before");\nfunction f() {\n  missing();\n}\nf();\nconsole.log("after");');
  assert.deepEqual([output, errors, over.exit], ['before\n', 'line 5\nline 3, in f\nReferenceError: missing is not defined\n', 1]);
  assert.match((await ran('throw "words"')).errors, /Uncaught 'words'\n$/);
});

test('one that cannot be read says so, with its line', async () => {
  const { errors, over } = await ran('console.log(1);\nlet a = ;\n');
  assert.deepEqual([errors, over.exit], ["line 2\nSyntaxError: Unexpected token ';'\n", 1]);
});

test('what only Node has is not there, and the error says that this runs in the page', async () => {
  for (const name of ['require', 'process', 'Buffer', '__dirname']) {
    const { errors, over } = await ran(`const a = 1;\n${name}('fs');`);
    assert.equal(over.exit, 1, name);
    assert.match(errors, new RegExp(`^line 2\\nReferenceError: ${name} is not defined\\nThere is no ${name} here: this runs in the page, where there is no Node`), name);
  }
  assert.equal((await ran('console.log(typeof process, typeof module, typeof postMessage)')).output, 'undefined undefined undefined\n', 'and a program that looks first finds none');
});

test('what waits is waited for: timers, and promises, and one that nobody caught breaks it', async () => {
  const later = await ran('setTimeout(() => console.log("later"), 30);\nlet n = 0;\nconst each = setInterval(() => { n += 1; console.log(n); if (n === 2) clearInterval(each); }, 5);\nPromise.resolve("soon").then(console.log);');
  // On a busy computer the 30 ms may be over before the second of the 5 ms: each is waited for, in whichever order they come.
  assert.ok(['soon\n1\n2\nlater\n', 'soon\n1\nlater\n2\n', 'soon\nlater\n1\n2\n'].includes(later.output), later.output);
  assert.equal(later.over.exit, 0);
  const broke = await ran('Promise.reject(new Error("nobody"));\nsetTimeout(() => console.log("never"), 200);');
  assert.deepEqual([broke.output, broke.over.exit], ['', 1]);
  assert.match(broke.errors, /Error: nobody\n$/);
  assert.match((await ran('setTimeout(() => { throw new Error("in a timer"); });')).errors, /line 1\nError: in a timer\n$/);
});

test('a program that asks a network hears that it was refused before it is over', async () => {
  const caught = await ran('fetch("/api/kept").then(() => console.log("got it"), (why) => console.log(String(why)));');
  assert.deepEqual([caught.output, caught.over.exit], ['TypeError: Failed to fetch\n', 0]);
  assert.equal((await ran('fetch("/api/kept");')).over.exit, 1, 'and one that does not look breaks');
});

/** What Chromium says of a script loaded into a worker, whole, and what the program does where it is run as it should be. */
const AT_THE_TOP = [
  ['const one = await Promise.resolve(41);\nconsole.log(one + 1);', "Failed to execute 'importScripts' on 'WorkerGlobalScope': await is only valid in async functions and the top level bodies of modules", '42\n'],
  ['import * as one from "data:text/javascript,export default 41";\nconsole.log(one.default + 1);', "Failed to execute 'importScripts' on 'WorkerGlobalScope': Cannot use import statement outside a module", '42\n'],
  ['export const one = 41;\nconsole.log(one + 1);', "Failed to execute 'importScripts' on 'WorkerGlobalScope': Unexpected token 'export'", '42\n'],
];
/** What the engine says of a script that cannot be read, which is Chromium's own, with what Chromium puts ahead of it. */
const saidOf = (text) => {
  try {
    new Script(text);
  } catch (error) {
    return LOADED + error.message;
  }
  return null;
};
const SAYS_WHY_ALONE = LIKE_A_BROWSER.replace(JSON.stringify(LOADED), '""');

test('a program with await, import or export at its top runs as a module, however the browser says that it is one', async () => {
  assert.notEqual(SAYS_WHY_ALONE, LIKE_A_BROWSER);
  for (const [text, says, printed] of AT_THE_TOP) {
    assert.equal(saidOf(text), says);
    for (const browser of [LIKE_A_BROWSER, SAYS_WHY_ALONE]) {
      const { output, errors, over } = await ran(text, { browser });
      assert.deepEqual([output, errors, over?.exit], [printed, '', 0], says);
    }
  }
});

test('one that cannot be read is told why in the language’s words alone, with nothing of how it was loaded', async () => {
  const text = 'let b = 1;\nlet a = ;';
  assert.equal(saidOf(text), "Failed to execute 'importScripts' on 'WorkerGlobalScope': Unexpected token ';'");
  for (const browser of [LIKE_A_BROWSER, SAYS_WHY_ALONE]) assert.equal((await ran(text, { browser })).errors, "line 2\nSyntaxError: Unexpected token ';'\n");
});

test('prints without end are gathered and cut, and that is said once', async () => {
  const { output, messages, cut } = await ran('for (;;) console.log("again and again");', { afterCut: 500 });
  assert.ok(output.length <= MOST_PRINTED && output.length > MOST_PRINTED - 32_768, String(output.length));
  assert.equal(cut, 1);
  assert.ok(messages < 1100, `${messages} messages`);
});

// ---- All three together, but for the browser ----

/** What the page was told, and a wait until it was told something of a kind, however busy the computer is. */
function telling() {
  const all = [];
  const until = async (is) => {
    for (const end = performance.now() + 60_000; !all.some(is); await new Promise((done) => setTimeout(done, 5))) assert.ok(performance.now() < end, 'the page was never told of it');
  };
  // The next worker is always begun ahead. One that is taken away before it is ready is waited for by its limit, and the file with it.
  const settled = () => until(() => all.filter(({ made }) => made).length === all.filter(({ ready }) => ready).length);
  return { told: (said) => void all.push(said), until, settled };
}
/** A frame of the frame's own script, whose workers are Node's: what the page's half opens where there is no browser. */
function openedInNode(workers, browser = LIKE_A_BROWSER, told = () => {}) {
  return (hears, loaded) => {
    const texts = [];
    class Real {
      constructor(address) {
        this.worker = new Worker(`${browser}\n${texts[address]}`, { eval: true });
        workers.add(this.worker);
        told({ made: true });
        this.worker.on('message', (data) => this.onmessage({ data }));
        this.worker.on('error', (error) => this.onerror({ preventDefault() {}, message: error.message }));
      }
      postMessage(said) {
        this.worker.postMessage(said);
      }
      terminate() {
        workers.delete(this.worker);
        void this.worker.terminate();
      }
    }
    let heard;
    let isOpen = true;
    const page = { postMessage: (said) => setImmediate(() => isOpen && (hears(structuredClone(said)), told(said))) };
    const self = { parent: page, location: new URL(APP), Worker: Real, Blob: class { constructor([text]) { this.text = text; } }, URL: { createObjectURL: ({ text }) => texts.push(text) - 1 }, addEventListener: (_, does) => (heard = does) };
    self.self = self;
    runInNewContext(frameText(), self);
    setImmediate(loaded);
    return { post: (said) => setImmediate(() => heard({ source: page, origin: APP, data: structuredClone(said) })), close: () => ((isOpen = false), workers.forEach((one) => one.terminate())) };
  };
}

test('a loop that never ends is stopped within a second of the press and of its time, with what it printed, and the next runs at once', async () => {
  const workers = new Set();
  const { told, until, settled } = telling();
  // A second is what it takes on a computer with nothing else to do: a busy one is given ten.
  const [SOON, runs] = [10_000, 2];
  const language = (within) => new PageRunner(openedInNode(workers, LIKE_A_BROWSER, told), { ready: 60, ...within }).language({ by: 'JavaScript' });
  try {
    const stop = new AbortController();
    const going = language({ runs: 60 })('console.log("before");\nwhile (true) {}', stop.signal);
    await until(({ output }) => output);
    const pressed = performance.now();
    stop.abort();
    const came = await going;
    assert.ok(performance.now() - pressed < SOON);
    assert.deepEqual([came.output, came.stopped], ['before\n', STOPPED]);
    const run = language({ runs });
    const late = await run('for (;;) console.log("again");', new AbortController().signal);
    assert.ok(late.ms >= runs * 1000 - 5 && late.ms < runs * 1000 + SOON && late.stopped === `It ran longer than ${runs} seconds.`, `${late.stopped} ${late.ms}`);
    assert.deepEqual([late.cut, late.output.length <= MOST_PRINTED, /^(again\n)+/.test(late.output)], [true, true, true]);
    const next = await run('console.log("next");', new AbortController().signal);
    assert.deepEqual([next.output, next.exit, next.stopped], ['next\n', 0, null]);
    await settled();
  } finally {
    await Promise.all([...workers].map((one) => one.terminate()));
  }
});

/** Node's own Response, which a runner is handed its files by, needs the Buffer that a browser has not. */
const WITH_BUFFER = LIKE_A_BROWSER.replace("'Buffer', ", '');
/** The app's folder as the build makes it with a runner's files, here the stand-in's: what the page fetches from it, by its address. */
function built() {
  const python = runnerIn(new URL('../runners/python', import.meta.url).pathname);
  const files = { ...STAND_IN, [python.starts]: readFileSync(new URL('../runners/python/python.mjs', import.meta.url), 'utf8') };
  const about = { ...python, files: FILES.map((name) => ({ name, size: Buffer.byteLength(STAND_IN[name]) })) };
  const all = { './runners.json': JSON.stringify({ runners: [listed(about)] }), ...Object.fromEntries(Object.entries(files).map(([name, text]) => [`./runners/python/${name}`, text])) };
  return (at) => Promise.resolve(new Response(all[at] ?? '', { status: at in all ? 200 : 404 }));
}

test('a runner the build brought is taken in by the frame and runs its programs, each in a worker of its own, by the list alone', async () => {
  const workers = new Set();
  const { python } = await carried(built());
  const { told, until, settled } = telling();
  const run = new PageRunner(openedInNode(workers, WITH_BUFFER, told), { runs: 60 }).language({ ...python, readyWithin: 60 });
  const never = () => new AbortController().signal;
  try {
    const began = performance.now();
    const { ms, ...came } = await run('print("one"); warn("two"); print(told[2]);', never());
    assert.deepEqual(came, { stage: 'run', output: 'one\n49152\n', errors: 'two\n', exit: 0, stopped: null, by: { name: 'Python 3.14.2', where: 'page' } });
    assert.ok(ms < performance.now() - began);
    assert.equal((await run('print(typeof postMessage, typeof close); print(typeof self.postMessage);', never())).output, 'undefined\nundefined\n', 'a program cannot speak past what it prints');
    // Prints without end are gathered by the runner itself, as those of the frame's own worker are.
    const stop = new AbortController();
    const going = run('for (;;) print("again");', stop.signal);
    await until(({ cut }) => cut);
    const pressed = performance.now();
    stop.abort();
    const endless = await going;
    assert.ok(performance.now() - pressed < 10_000);
    assert.deepEqual([endless.stopped, endless.cut, endless.output.length <= MOST_PRINTED], [STOPPED, true, true]);
    // Memory without end is refused at the most there is, and told in words; so is what goes too deep. The next runs after each.
    const took = await run(`print("before"); const one = new WebAssembly.Memory({ initial: 1 }); for (;;) one.grow(${MEMORY / 65536 / 8});`, never());
    assert.deepEqual([took.output, took.errors, took.exit, took.stopped], ['before\n', `${TOO_MUCH}\n`, 1, null]);
    assert.equal((await run('const down = () => 1 + down(); down();', never())).errors, `${TOO_DEEP}\n`);
    assert.equal((await run('print("next")', never())).output, 'next\n');
    await settled();
  } finally {
    await Promise.all([...workers].map((one) => one.terminate()));
  }
});

test('a runner that does not begin says why, and so does a build whose files are not what they were', async () => {
  const workers = new Set();
  try {
    const other = built();
    const { python } = await carried((at) => (at.endsWith('python_stdlib.zip') ? Promise.resolve(new Response('of python_stdlib.zap')) : other(at)));
    const run = new PageRunner(openedInNode(workers, WITH_BUFFER)).language({ ...python, readyWithin: 5 });
    await assert.rejects(run('print(1)', new AbortController().signal), /^Error: What runs it in the page could not start: it was given another python_stdlib\.zip$/);
  } finally {
    await Promise.all([...workers].map((one) => one.terminate()));
  }
});

test('a program finds none of the worker’s own names, and may take any for itself', async () => {
  const { output, errors } = await ran('console.log(typeof gathering, typeof printed, typeof WORKER, typeof say);\nconst wait = 1, end = 2, shown = 3, name = 4;\nlet say = wait + end + shown + name;\nconsole.log(say);');
  assert.deepEqual([output, errors], ['', 'line 1\nReferenceError: Cannot access \'say\' before initialization\n']);
  assert.equal((await ran('console.log(typeof gathering, typeof printed, typeof WORKER);\nconst say = 1, end = 2, name = 4;\nconsole.log(say + end + name);')).output, 'undefined undefined undefined\n7\n');
});

// ---- A program that was turned into JavaScript, with what the build brings for it ----

/** The languages the build brings a translator for, out of an app's folder made as the build makes it, and what takes that away. */
async function brought() {
  const at = mkdtempSync(join(tmpdir(), 'turned-'));
  const [ROOT, app] = [join(import.meta.dirname, '..'), join(at, 'app')];
  bring(join(ROOT, 'runners'), join(at, 'kept'), app);
  for (const [ending, { language }] of Object.entries(standsIn([join(ROOT, 'courses/stands')]))) if (language) speak(ending, language);
  const all = await turned((one) => Promise.resolve(new Response(readFileSync(join(app, one)))), (one) => import(pathToFileURL(join(app, one)).href));
  return { all, done: () => rmSync(at, { recursive: true, force: true }) };
}
const CUDA = (body, before = '') => `#include <cuda_runtime.h>\n#include <cstdio>\n${before}\nint main() {\n${body}\n}`;
const never = () => new AbortController().signal;

test('a CUDA program runs in the page: one that is right, one refused with its line, one that breaks as it runs, and one that never ends and is stopped', async () => {
  const workers = new Set();
  const { all, done } = await brought();
  const { told, until, settled } = telling();
  const run = new PageRunner(openedInNode(workers, LIKE_A_BROWSER, told), { runs: 60, ready: 60 }).language(all.cuda);
  try {
    // What it prints stands as it is: no line is put after it, and a % in it is one.
    const right = await run(CUDA('printf("100%% "); printf("%d", 7);'), never());
    assert.deepEqual([right.output, right.errors, right.exit, right.stopped, right.stage], ['100% 7', '', 0, null, 'run']);
    assert.deepEqual([placeSaid(right), right.notes], [', in the page, which stands in for a graphics card', undefined]);
    const kernel = await run(CUDA('int *a; cudaMalloc(&a, 4); k<<<4, 64>>>(a);\nprintf("done\\n");', '__global__ void k(int *a) { a[0]++; }'), never());
    assert.deepEqual([kernel.output, kernel.exit, kernel.notes?.length], ['done\n', 0, 1]);

    const slip = CUDA('int x = 1;\nprintf("%d", y);');
    const refused = await run(slip, never());
    assert.deepEqual([refused.stage, refused.output, refused.exit, refused.by.where, isUnknown(refused)], ['build', '', 1, 'page', false]);
    assert.deepEqual(wrongLines(refused, slip).map(({ line }) => line), [6]);
    assert.match(refused.errors, /^line 6: error: “y” is not known here/);
    const more = await run(CUDA('switch (1) { default: printf("one"); }'), never());
    assert.deepEqual([more.stage, isUnknown(more)], ['build', true], 'what the page does not know may go on to the computer');

    const broke = await run(CUDA('printf("before\\n");\nint *a; cudaMalloc(&a, 4);\nprintf("%d", a[0]);'), never());
    assert.deepEqual([broke.stage, broke.output, broke.exit === 0, broke.stopped, isUnknown(broke)], ['run', 'before\n', false, null, false]);
    assert.ok(broke.errors.trim().length > 10, broke.errors);

    const stop = new AbortController();
    const going = run(CUDA('printf("endless\\n");\nfor (;;) { }'), stop.signal);
    await until(({ output }) => output === 'endless\n');
    const pressed = performance.now();
    stop.abort();
    const endless = await going;
    assert.ok(performance.now() - pressed < 10_000);
    assert.deepEqual([endless.output, endless.stopped], ['endless\n', STOPPED]);
    assert.equal((await run(CUDA('printf("next\\n");'), never())).output, 'next\n');
    await settled();
  } finally {
    await Promise.all([...workers].map((one) => one.terminate()));
    done();
  }
});

test('all 17 CUDA lessons run in the page, each program right with its answer and not as it begins, and within its ten seconds', async (t) => {
  const workers = new Set();
  const { all, done } = await brought();
  const run = new PageRunner(openedInNode(workers), { ready: 10 }).language(all.cuda);
  const lessons = programs();
  let slowest = [0, ''];
  try {
    assert.equal(new Set(lessons.map((one) => one.lesson)).size, 17);
    for (const one of lessons) {
      const [begins, answer] = [await run(joined(one.start, one), never()), await run(joined(one.answer, one), never())];
      assert.equal(begins.stage, 'run', `${one.id}: ${begins.errors}`);
      assert.equal(answerOf(one, begins).right, false, `${one.id} is right as it begins`);
      const said = answerOf(one, answer);
      assert.ok(said.right, `${one.id}: ${said.says} ${answer.errors}`);
      assert.equal(placeSaid(answer), ', in the page, which stands in for a graphics card');
      if (answer.ms > slowest[0]) slowest = [answer.ms, one.id];
    }
    t.diagnostic(`the slowest: ${slowest[1]}, ${Math.round(slowest[0])} ms`);
  } finally {
    await Promise.all([...workers].map((one) => one.terminate()));
    done();
  }
});

test('what runs a turned program is under no name a JavaScript program would meet', async () => {
  assert.equal((await ran('console.log(typeof print, Object.keys(self).filter((one) => /turned/.test(one)).length);')).output, 'undefined 0\n');
});
