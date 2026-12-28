// The one script of runner.html: the frame every program that runs in the page runs in (docs/one-download.md, "Where a program runs"). It
// has no origin, and its policy refuses every connection. It does what the page alone asks, and tells the page what each worker says.
// It is no module: scripts/runner.mjs puts it into the file, with `gathering`, and WORKER and STARTING, the texts of worker.js and starting.js,
// ahead of it.
//
// The page asks, once this said { is: 'ready' }:
//   { keep: k, script, files, starts }   a kind of worker: its script, and the bytes each is given as it begins. With no script it is STARTING
//                                        where `starts` names the one of the files that is to be taken in, and else WORKER
//   { make: n, of: k }                   a worker of that kind, by a number of the page's
//   { run: n, text }                     what that worker runs
//   { end: n }                           ends it, whatever it does
//   { asks: true }                       whether this is here still. It says { is: 'here' } at once, whatever its workers do
// It says, each with the number of the worker it is of, { ready }, { none: why }, { output }, { errors }, { cut }, { over }, { broke: why }
// where the worker itself broke, and { ended }.
//
// A program may be able to say anything a worker says. So what is passed on is made here anew, of the few things a worker may say and in
// their one shape, and the number with it is this script's own: no worker can speak for another, or end one.

/* global gathering, WORKER, STARTING */

const isNumber = (one) => typeof one === 'number' && Number.isFinite(one);
const addressOf = (script) => URL.createObjectURL(new Blob([script], { type: 'text/javascript' }));
/** The app's own address, where this came from a server: the page that holds this is of it. A page opened from a disk has none to name. */
const app = /^https?:$/.test(location.protocol) ? location.origin : null;
const tell = (said) => parent.postMessage(said, app ?? '*');

const [own, starting] = [WORKER, STARTING].map(addressOf);
const kinds = new Map();
const workers = new Map();

function end(n) {
  workers.get(n)?.terminate();
  workers.delete(n);
}
function make(n, { address, files, starts }) {
  let worker;
  try {
    worker = new Worker(address);
  } catch (error) {
    return tell({ of: n, none: String(error?.message ?? error) });
  }
  workers.set(n, worker);
  let [hasBegun, isCut] = [false, false];
  const say = (said) => {
    if (said.cut && isCut) return;
    isCut ||= Boolean(said.cut);
    tell({ ...said, of: n });
  };
  // The same rule once more, for a worker that gathers nothing: each piece goes as it comes, and none past the most that is kept.
  const printed = gathering(say, { first: Infinity });
  worker.onmessage = ({ data }) => {
    if (workers.get(n) !== worker || typeof data !== 'object' || data === null) return;
    if (!hasBegun) {
      if (typeof data.none === 'string') return say({ none: data.none }), end(n);
      if (!data.ready) return;
      hasBegun = true;
      return say({ ready: true });
    }
    for (const which of ['output', 'errors']) if (typeof data[which] === 'string') printed.write(which, data[which]);
    if (data.cut === true) say({ cut: true });
    const { exit, ms, broke } = data.over ?? {};
    if (!(exit === null || isNumber(exit)) || !isNumber(ms) || !(broke === null || typeof broke === 'string')) return;
    say({ over: { exit, ms, broke } });
    end(n);
  };
  worker.onerror = (event) => {
    event.preventDefault();
    if (workers.get(n) !== worker) return;
    const why = String(event.message || 'its script could not be loaded');
    say(hasBegun ? { broke: why } : { none: why });
    end(n);
  };
  worker.postMessage({ files: files ?? {}, starts });
}

addEventListener('message', ({ source, origin, data }) => {
  if (source !== parent || (app && origin !== app) || typeof data !== 'object' || data === null) return;
  const { keep, script, files, starts } = data;
  if (isNumber(keep)) kinds.set(keep, { address: typeof script === 'string' ? addressOf(script) : typeof starts === 'string' ? starting : own, files, starts });
  else if (isNumber(data.make) && kinds.has(data.of) && !workers.has(data.make)) make(data.make, kinds.get(data.of));
  else if (isNumber(data.run) && typeof data.text === 'string') workers.get(data.run)?.postMessage({ text: data.text });
  else if (isNumber(data.end)) {
    end(data.end);
    tell({ of: data.end, ended: true });
  } else if (data.asks === true) tell({ is: 'here' });
});
// Opened by itself there is no page to answer.
if (parent !== self) tell({ is: 'ready' });
