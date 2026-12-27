// Python as the page runs it, for the check of the courses in Node (scripts/courses.mjs check --page). Each program gets a worker of its own
// with a stack as small as a browser's, and python.mjs starts Python in it, as it will in the page's frame. This file is both sides: what the
// check calls, and what the worker runs.
//
// It is no wall: a program here could reach the computer, as one that `python3` runs for the check can. It is for lessons of our own.

import { availableParallelism } from 'node:os';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parentPort, Worker, workerData } from 'node:worker_threads';
import { held, runnerIn } from '../../scripts/runners.mjs';
import { serving, STACK } from './python.mjs';

const HERE = fileURLToPath(import.meta.url);
/** How long Python may take to start, on a busy computer, before it counts as one that does not. */
const START_SECONDS = 120;

/** The bytes of Python's four files in a folder, each held to the size and sum runner.toml has of it, as the build holds them
 *  (scripts/runners.mjs), so that no lesson is judged by another Python. Each that is missing or differs is said by its name. `runner` is
 *  what runner.toml says, or a test's own. */
export function filesIn(folder, runner = runnerIn(dirname(HERE))) {
  const { files, wrong } = held(runner, folder);
  if (wrong.length) throw new Error(`Python in the page is not started from ${folder}: ${wrong.join('; ')}. Put the files of ${runner.name} ${runner.version} there, all ${runner.files.length}.`);
  return files;
}

/** Runs programs, each in a new worker, a few at once. `run` gives what came of one as the check has it of any program; `stack` is what Python
 *  is told (null: the 10 MB it comes with), `stackSizeMb` what the worker has, and `seconds` how long a program may take, counted from
 *  where it starts and not from where Python does. It fails only where Python does not start. */
export function pythons(files, { stack = STACK, stackSizeMb = 1, seconds = 10, most = Math.max(2, Math.floor(availableParallelism() / 2)) } = {}) {
  let free = most;
  const waiting = [];
  const turn = () => (free > 0 ? ((free -= 1), Promise.resolve()) : new Promise((go) => waiting.push(go)));
  const over = () => (waiting.length ? waiting.shift()() : (free += 1));
  let says = null;
  /** Runs a program in a worker of its own, and calls `gone` once that worker has ended, so that no more than `most` ever stand at once. */
  const once = (text, gone) =>
    new Promise((done, failed) => {
      const worker = new Worker(HERE, { workerData: { runs: 'python' }, resourceLimits: { stackSizeMb } });
      const came = { stage: 'run', output: '', errors: '', exit: null, ms: 0, stopped: null };
      let [began, clock, settled] = [0, null, false];
      const settle = (how, what) => {
        if (settled) return;
        settled = true;
        clearTimeout(clock);
        // Whatever became of it, it is not used again.
        worker.terminate().then(gone, gone);
        how(what);
      };
      const none = (why) => settle(failed, new Error(`Python did not start: ${why}`));
      const ended = (broke, exit, ms) => settle(done, { ...came, exit, ms, errors: broke ? `${came.errors}${came.errors && !came.errors.endsWith('\n') ? '\n' : ''}${broke}\n` : came.errors });
      const lost = (why) => (began ? ended(`This ended the worker it ran in: ${why}`, 1, performance.now() - began) : none(why));
      worker.on('message', (said) => {
        if (said.ready) {
          says = said.ready;
          clearTimeout(clock);
          clock = setTimeout(() => settle(done, { ...came, ms: performance.now() - began, stopped: `It ran longer than ${seconds} seconds.` }), seconds * 1000);
          began = performance.now();
          worker.postMessage({ text });
        } else if (said.none) none(said.none);
        else if (said.over) ended(said.over.broke, said.over.exit, said.over.ms);
        else if (said.cut) came.cut = true;
        else for (const which of ['output', 'errors']) came[which] += said[which] ?? '';
      });
      worker.on('error', (error) => lost(error.message));
      worker.on('exit', () => lost('it stopped by itself'));
      clock = setTimeout(() => none(`it was not ready after ${START_SECONDS} seconds`), START_SECONDS * 1000);
      worker.postMessage({ files, stack });
    });
  return {
    async run(text) {
      await turn();
      return once(text, over);
    },
    /** Which Python it is, and what it is told of its stack, once one was started. */
    named: () => `Python ${says?.python} of Pyodide ${says?.pyodide}, told of ${stack === null ? 'no stack of its own' : `${stack / 1024} KB of stack`}`,
  };
}

/** Makes this worker look like a browser's to Pyodide, which would else take Node's own way to its files: by their paths, and not the bytes. */
function likeABrowser() {
  globalThis.WorkerGlobalScope = class {
    static [Symbol.hasInstance](one) {
      return one === globalThis;
    }
  };
  globalThis.self = globalThis;
  globalThis.location = new URL('https://page.invalid/worker.mjs');
  Object.defineProperty(globalThis, 'process', { value: undefined, configurable: true, writable: true });
}

if (workerData?.runs === 'python') {
  likeABrowser();
  // Node imports no blob's address, so a script is handed over in an address that holds it.
  const address = (bytes) => `data:text/javascript;base64,${Buffer.from(bytes).toString('base64')}`;
  const serve = serving((said) => parentPort.postMessage(said), { address });
  parentPort.on('message', (told) => {
    // Pyodide writes a page about itself where a program breaks it. What came of the program is said in our own words instead.
    if (told.text !== undefined) console.error = () => {};
    return serve(told);
  });
}
