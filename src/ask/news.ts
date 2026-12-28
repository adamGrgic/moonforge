// A stream of news from the app's server, as a window hears it: by the one worker all windows of the browser share (newsworker.js,
// decision 0043), so that however many are open they hold one connection for each kind of news, and not one each. A browser allows some six
// to one address, for all its windows together.
//
// It has the few parts of an EventSource that are used here, and stands for one. Where the browser has no such workers, or the worker does
// not start or answer, the window holds a stream of its own, as every window did before. It asks for nothing at intervals: that the worker
// ended is known by a lock it holds for as long as it runs.

export type Line = Pick<MessageEvent<string>, 'data'>;
export interface Stream {
  readonly readyState: number;
  onopen: (() => void) | null;
  onerror: (() => void) | null;
  onmessage: ((line: Line) => void) | null;
}

/** Where the build puts newsworker.js (moonforge). */
export const FILE = '/news.js';
/** One worker for each name: the number is that of the way it talks, so that windows of two versions share one only where it is the same. */
export const NAME = 'moonforge.news.1';
/** How long the worker has to answer before the window holds a stream of its own, in thousandths of a second. It is half of what a page
 *  that opens waits for its news (`NEWS_WITHIN`, link.ts), so that the other half is there for its own. */
export const ANSWERS_WITHIN = 500;
/** How often the worker may end before a window has no more to do with it. */
const MOST_ENDS = 3;

const [CONNECTING, OPEN, CLOSED] = [0, 1, 2];

/** What the worker says; newsworker.js has the words. */
type Told = { is: 'here'; lock: string } | { is: 'open' } | { is: 'lost'; state: number } | { is: 'said'; line: string };

export function newsOf(path: string): Stream {
  if (typeof SharedWorker === 'undefined' || !navigator.locks) return new EventSource(path) as Stream;
  /** The window's own stream, while it has one. */
  let own: EventSource | null = null;
  /** Whether that was ever open, so that something may have been heard by it. */
  let ownOpened = false;
  /** How the worker's stream stands, and whether it was ever open for this window. */
  let state = CONNECTING;
  let wasOpen = false;
  /** The way to the worker that was asked last; none where the window has done with it. */
  let asked: MessagePort | null = null;
  let ends = 0;
  const stream: Stream = {
    get readyState() {
      return own ? own.readyState : state;
    },
    onopen: null,
    onerror: null,
    onmessage: null,
  };
  const hold = () => {
    if (own) return;
    own = new EventSource(path);
    own.onopen = () => {
      ownOpened = true;
      stream.onopen?.();
    };
    own.onerror = () => stream.onerror?.();
    own.onmessage = (line: Line) => stream.onmessage?.(line);
  };
  const lost = (now = CONNECTING) => {
    state = now;
    stream.onerror?.();
  };
  /** Has done with the worker, and holds its own from now on. */
  const leave = (port: MessagePort) => {
    if (asked !== port) return;
    port.postMessage({ gone: true });
    asked = null;
    if (!own && state === OPEN) lost();
    hold();
  };
  const begin = () => {
    let worker: SharedWorker;
    try {
      worker = new SharedWorker(FILE, { name: NAME });
    } catch {
      asked = null;
      return hold();
    }
    const { port } = worker;
    asked = port;
    let isHere = false;
    const late = setTimeout(() => asked === port && hold(), ANSWERS_WITHIN);
    // Its file is not there, or could not be run.
    worker.onerror = () => {
      if (isHere) return;
      clearTimeout(late);
      leave(port);
    };
    const ended = () => {
      if (asked !== port) return;
      if ((ends += 1) >= MOST_ENDS) return leave(port);
      lost();
      begin();
    };
    port.onmessage = ({ data }: MessageEvent<Told>) => {
      if (asked !== port) return;
      if (data.is === 'here') {
        isHere = true;
        clearTimeout(late);
        // Given only once the worker let go of it. Where it cannot be waited for, nobody would notice that the worker ended.
        navigator.locks.request(data.lock, { mode: 'shared' }, ended).catch(() => leave(port));
        const anew = own !== null && ownOpened;
        if (own) {
          // It answered late. The window's own stream is closed first, so that nothing is told twice, and it counts as news that broke:
          // all is read again once the worker's is open.
          own.close();
          own = null;
          lost();
        }
        port.postMessage({ hear: path, anew });
      } else if (data.is === 'open') {
        [state, wasOpen] = [OPEN, true];
        stream.onopen?.();
      } else if (data.is === 'said') stream.onmessage?.({ data: data.line });
      // Refused before it was ever open: a browser may let a window in and not its worker, so the window tries for itself.
      else if (data.state === CLOSED && !wasOpen) leave(port);
      else lost(data.state);
    };
  };
  begin();
  // A window that is closed is told no more. One that is put away, and shown again by the way back, begins anew: it was told nothing.
  globalThis.addEventListener?.('pagehide', () => asked?.postMessage({ gone: true }));
  globalThis.addEventListener?.('pageshow', ({ persisted }: PageTransitionEvent) => {
    if (!persisted || !asked) return;
    if (!own) lost();
    begin();
  });
  return stream;
}
