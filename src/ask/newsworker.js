// The news of the app's server, held once for all windows of a browser (decision 0043): a browser allows some six connections to one
// address, for all its windows together. This opens a stream when the first window asks for it, and hands on what it says, in the order
// it came. It reads and writes nothing else. src/ask/news.ts is the other end, in each window.
//
// The build copies it as it is to news.js beside the page: it is plain JavaScript, and a file of its own.
//
//   a window says  { hear: path, anew }   it wants that stream; `anew`: it held one of its own until now
//                  { gone: true }         it is closed, or put away
//   it is told     { is: 'here', lock }   first of all; the lock is held for as long as this runs
//                  { is: 'open' }, { is: 'lost', state }, { is: 'said', line }   of the stream it asked for
//
// A change of these words is a change of the worker's name in news.ts: a window of an older Moonforge never talks with a newer worker.

const PATHS = ['/api/kept/events', '/api/ask/events'];

/** Free again only as this ends, which is how the windows notice it. No other worker has its name. */
const LOCK = `moonforge.news ${crypto.randomUUID()}`;
const held = new Promise((then) => {
  void navigator.locks.request(LOCK, () => {
    then();
    return new Promise(() => {});
  });
});

/** The streams by their path: each with the windows that are told of it, and whether it broke and is not back. */
const streams = new Map();

function open(one, path) {
  const source = new EventSource(path);
  [one.source, one.isLost] = [source, false];
  const tell = (said) => {
    if (one.source === source) for (const port of one.hearing) port.postMessage(said);
  };
  source.onopen = () => {
    one.isLost = false;
    tell({ is: 'open' });
  };
  source.onerror = () => {
    one.isLost = true;
    tell({ is: 'lost', state: source.readyState });
  };
  source.onmessage = ({ data }) => tell({ is: 'said', line: data });
}

function hear(port, path, anew) {
  if (!PATHS.includes(path)) return;
  if (!streams.has(path)) streams.set(path, { source: null, hearing: new Set(), isLost: false });
  const one = streams.get(path);
  const others = [...one.hearing];
  // Among those that are told before it is told that the news is open: nothing falls between.
  one.hearing.add(port);
  // One the browser gave up for good is opened anew by whoever comes.
  if (!one.source || one.source.readyState === EventSource.CLOSED) return open(one, path);
  if (anew) {
    // What it heard by its own stream may be on its way here still, and would come to it a second time: a stream that is opened now, after
    // its own was closed, tells of nothing it had.
    one.source.close();
    for (const other of others) other.postMessage({ is: 'lost', state: EventSource.CONNECTING });
    return open(one, path);
  }
  if (one.source.readyState === EventSource.OPEN) port.postMessage({ is: 'open' });
  else if (one.isLost) port.postMessage({ is: 'lost', state: one.source.readyState });
}

self.onconnect = ({ ports: [port] }) => {
  port.onmessage = ({ data }) => {
    if (data.gone) for (const { hearing } of streams.values()) hearing.delete(port);
    else hear(port, data.hear, data.anew);
  };
  void held.then(() => port.postMessage({ is: 'here', lock: LOCK }));
};
