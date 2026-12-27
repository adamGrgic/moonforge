// Every program of a lesson in CUDA with every chance, several at once: for scripts/c.test.mjs alone. One after the other they take minutes.
//
// Each program with one chance is a thread's work for a while, by the translator and the app's own judge. What a run printed is kept, since
// the test of chance asks for it again.

import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { run } from '../runners/c/node.mjs';
import { answerOf, joined } from '../src/program.ts';
import { programs } from './translated.mjs';

/** One program with one chance: as it begins (`start`) and with its answer, whether it is right, and what the bare program printed. */
function judge(one, chance) {
  // Time enough for a machine that is busy with other things: how long each took is said by the test.
  const how = { chance, file: one.file, seconds: 60 };
  const side = (code) => {
    const whole = joined(code, one), came = run(whole, how), { right, says } = answerOf(one, came);
    return { right, says, stage: came.stage, errors: came.errors, ms: came.ms, printed: whole === code ? came.output : run(code, how).output };
  };
  return { chance, start: side(one.start), answer: side(one.answer) };
}

/** How many threads there are at once, and how many programs each does before a new one takes its place. What a run held is given back only as
 *  its thread ends: threads that did them all went past 8 GB together, and six that did four each held 2.3 GB, beside all the other tests. */
const [THREADS, EACH] = [4, 1];

/** Starts them all, and gives for each program's id a promise of what `judge` says of it with each chance, in their order. */
export function judged(all, chances) {
  const waiting = all.flatMap(({ id }) => chances.map((chance) => ({ id, chance, ...Promise.withResolvers() })));
  const found = new Map(all.map(({ id }) => [id, Promise.all(waiting.filter((one) => one.id === id).map((one) => one.promise))]));
  // One that is not waited for yet may fail first: whoever asks for it is told.
  for (const promise of found.values()) promise.catch(() => {});
  const begin = () => {
    if (!waiting.length) return;
    const worker = new Worker(new URL(import.meta.url), { workerData: { judges: true } });
    let [one, did] = [null, 0];
    const next = () => ((one = did++ < EACH ? waiting.shift() : null) ? worker.postMessage({ id: one.id, chance: one.chance }) : void worker.terminate());
    worker.on('message', ({ came, wrong }) => (wrong ? one.reject(new Error(wrong)) : one.resolve(came), next()));
    worker.on('error', (error) => { for (const each of [one, ...waiting.splice(0)]) each?.reject(error); });
    worker.on('exit', begin);
    next();
  };
  for (let n = 0; n < Math.min(THREADS, availableParallelism()); n++) begin();
  return found;
}

if (!isMainThread && workerData?.judges) {
  const all = programs();
  parentPort.on('message', ({ id, chance }) => {
    try {
      parentPort.postMessage({ came: judge(all.find((one) => one.id === id), chance) });
    } catch (error) {
      parentPort.postMessage({ wrong: `${id}, with chance ${chance}: ${error.stack}` });
    }
  });
}
