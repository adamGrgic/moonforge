// The translator in Node, for its tests and for the comparison with a compiler (scripts/translated.mjs). What the page's frame does with the
// text in a worker, this does in a room of its own with nothing in it but what the text may lean on: so a text that leans on more is seen here.
//
// It is no wall, and it is for lessons of our own.
//
// `runApart` does it in a thread of its own, for the check of the courses (scripts/courses.mjs), which runs many at once: what a program held is
// given back only as its thread ends. This file is both sides of that.

import { Script, createContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { parentPort, Worker, workerData } from 'node:worker_threads';
import { translated } from './translator.ts';

/** Runs a program from its words, and says what came of it as the check of the courses has it of any program (src/program.ts, `Came`). */
export function run(code, { chance, file = 'main.cu', seconds = 10 } = {}) {
  const made = translated(code, file);
  const came = { stage: 'run', output: '', errors: '', exit: null, ms: 0, stopped: null };
  if ('says' in made) return { ...came, stage: 'build', errors: `line ${made.line}: error: ${made.says}`, exit: 1, notes: [] };
  const printed = [];
  const room = createContext({ TextEncoder, TextDecoder, performance, print: (text) => void printed.push(text) });
  const began = performance.now();
  const ended = (more) => ({ ...came, output: printed.join(''), ms: performance.now() - began, notes: made.notes, ...more });
  try {
    const { exit, errors } = new Script(`(${made.code})(print${chance === undefined ? '' : `,${chance}`})`).runInContext(room, { timeout: seconds * 1000 });
    return ended({ exit, errors });
  } catch (error) {
    if (error?.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') return ended({ stopped: `It ran longer than ${seconds} seconds.` });
    throw error;
  }
}

/** The same in a thread of its own, which ends with it. */
export const runApart = (code, how = {}) =>
  new Promise((done, failed) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { turned: code, how } });
    worker.once('message', done);
    worker.once('error', failed);
  });
if (workerData?.turned !== undefined) parentPort.postMessage(run(workerData.turned, workerData.how));
