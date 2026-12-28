// Every program of a lesson in CUDA with every chance, several at once: for scripts/c.test.mjs, and for the answers a learner may give, right
// and wrong, of scripts/answers.test.mjs. One after the other they take minutes.
//
// Each program with one chance is a thread's work for a while, by the translator and the app's own judge. What a run printed is kept, since
// the test of chance asks for it again.

import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { run } from '../runners/c/node.mjs';
import { answerOf, joined } from '../src/program.ts';
import { programs } from './translated.mjs';

/** What the judge says of a program that stands for one of a lesson, with one chance. */
function told(one, code, how) {
  const whole = joined(code, one), came = run(whole, how), { right, says } = answerOf(one, came);
  return { whole, came, right, says };
}
// Time enough for a machine that is busy with other things: how long each took is said by the test.
const howOf = (one, chance) => ({ chance, file: one.file, seconds: 60 });

/** One program with one chance: as it begins (`start`) and with its answer, whether it is right, and what the bare program printed. */
function judge(one, chance) {
  const how = howOf(one, chance);
  const side = (code) => {
    const { whole, came, right, says } = told(one, code, how);
    return { right, says, stage: came.stage, errors: came.errors, ms: came.ms, printed: whole === code ? came.output : run(code, how).output };
  };
  return { chance, start: side(one.start), answer: side(one.answer) };
}
/** One answer to a program with each of a few chances; one that never ends, with the first alone. */
function tried(one, code, chances) {
  const each = [];
  for (const chance of chances) {
    const { came, right, says } = told(one, code, { ...howOf(one, chance), seconds: 30 });
    each.push({ chance, right, says, stage: came.stage, errors: came.errors, ms: came.ms });
    if (came.stopped) break;
  }
  return each;
}

/** How many threads there are at once, and how many tasks each does before a new one takes its place. What a run held is given back only as
 *  its thread ends: threads that did them all went past 8 GB together, and six that did four each held 2.3 GB, beside all the other tests. */
const [THREADS, EACH] = [4, 1];

/** Does each of these in a thread, so many at once, and gives a promise of each, in their order. */
function inThreads(tasks, threads) {
  const waiting = tasks.map((task) => ({ task, ...Promise.withResolvers() }));
  const promises = waiting.map((one) => one.promise);
  // One that is not waited for yet may fail first: whoever asks for it is told.
  for (const promise of promises) promise.catch(() => {});
  const begin = () => {
    if (!waiting.length) return;
    const worker = new Worker(new URL(import.meta.url), { workerData: { judges: true } });
    let [one, did] = [null, 0];
    const next = () => ((one = did++ < EACH ? waiting.shift() : null) ? worker.postMessage(one.task) : void worker.terminate());
    worker.on('message', ({ came, wrong }) => (wrong ? one.reject(new Error(wrong)) : one.resolve(came), next()));
    worker.on('error', (error) => { for (const each of [one, ...waiting.splice(0)]) each?.reject(error); });
    worker.on('exit', begin);
    next();
  };
  for (let n = 0; n < Math.min(threads, availableParallelism()); n++) begin();
  return promises;
}

/** Starts them all, and gives for each program's id a promise of what `judge` says of it with each chance, in their order. */
export function judged(all, chances) {
  const each = inThreads(all.flatMap(({ id }) => chances.map((chance) => ({ id, chance }))), THREADS);
  const found = new Map(all.map(({ id }, at) => [id, Promise.all(each.slice(at * chances.length, (at + 1) * chances.length))]));
  for (const promise of found.values()) promise.catch(() => {});
  return found;
}

/** Starts these answers, each the `code` that stands for the program of that `id`, and gives a promise of each: what is said of it with each of
 *  these few chances. The other tests of the lessons are run beside it, so it takes fewer threads. */
export const answered = (answers, chances) => inThreads(answers.map(({ id, code }) => ({ id, code, chances })), THREADS - 1);

if (!isMainThread && workerData?.judges) {
  const all = programs();
  parentPort.on('message', ({ id, chance, code, chances }) => {
    try {
      const one = all.find((each) => each.id === id);
      parentPort.postMessage({ came: code === undefined ? judge(one, chance) : tried(one, code, chances) });
    } catch (error) {
      parentPort.postMessage({ wrong: `${id}, with chance ${chance ?? chances}: ${error.stack}` });
    }
  });
}
