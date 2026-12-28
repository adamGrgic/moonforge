// What the tests of what is kept, and of what the agent does, play the app against, and nothing of the app: its server, as far as what is
// kept, the news of it, the screen the agent is shown and which window does an act (server/src/windows.rs); and a browser's shared
// workers and locks, which run the worker's real file (ask/newsworker.js).

import { readFileSync } from 'node:fs';
import { revisionOf } from './revision.ts';
import type { Shared } from './shared.ts';

export const tick = () => new Promise((then) => setImmediate(then));
/** Until all that was sent is answered and told. */
export const quiet = async () => {
  for (let n = 0; n < 200; n += 1) await tick();
};

type Link = typeof import('./ask/link.ts');
/** A page says who it is by an id its module makes: each window here has a module of its own. */
export const PAGES = (await Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map((n) => import(`./ask/link.ts?window=${n}`)))) as Link[];

// ——— A browser's shared workers, and its locks ———

/** A stream of events, as a test has it in hand. */
export interface Source {
  path: string;
  readyState: number;
  onopen: (() => void) | null;
  onerror: (() => void) | null;
  onmessage: ((said: { data: string }) => void) | null;
  close: () => void;
}
export type Sources = new (path: string) => Source;

/** One end of the way between a window and the worker: what is said comes a little later, in the order it was said, while both are there. */
class Port {
  other: Port | null = null;
  onmessage: ((said: { data: unknown }) => void) | null = null;
  isThere = true;
  postMessage(said: unknown): void {
    const [data, to] = [structuredClone(said), this.other!];
    void tick().then(() => this.isThere && to.isThere && to.onmessage?.({ data }));
  }
}

/** Locks, as far as they are used here: one holds a name, and whoever waits for it is let in once it is free. */
const held = new Set<string>();
const waiting = new Map<string, (() => void)[]>();
function free(name: string): void {
  held.delete(name);
  const all = waiting.get(name) ?? [];
  waiting.delete(name);
  for (const go of all) go();
}
const locksOf = (mine: Set<string>) => ({
  request: (name: string, how: unknown, then?: () => unknown): Promise<unknown> =>
    new Promise((done) => {
      const run = (then ?? how) as () => unknown;
      const go = () => {
        held.add(name);
        mine.add(name);
        void Promise.resolve(run()).then((said) => {
          if (held.has(name)) free(name);
          done(said);
        });
      };
      if (held.has(name)) waiting.set(name, [...(waiting.get(name) ?? []), go]);
      else void tick().then(go);
    }),
});

/** How a worker does: it answers; it says nothing, until it `wakes`; its file is not there; or the browser forbids it. */
export type Works = 'answers' | 'silent' | 'missing' | 'forbidden';
export class Browser {
  works: Works;
  /** The windows' ends of the ways to the worker, in the order they were made. */
  readonly ports: Port[] = [];
  /** How often the worker was begun. */
  starts = 0;
  private readonly sources: Sources;
  private running: { name: string; ports: Port[]; made: Source[]; locks: Set<string>; connects: (port: Port) => void } | null = null;
  private late: (() => void)[] = [];

  constructor(sources: Sources, works: Works = 'answers') {
    this.sources = sources;
    this.works = works;
  }

  /** The window that is opened next is one of this browser's. */
  wear(): void {
    const comes = (name: string) => this.comes(name);
    class SharedWorker {
      port: Port;
      onerror: (() => void) | null = null;
      constructor(_: string, { name }: { name: string }) {
        const { port, isMissing } = comes(name);
        this.port = port;
        if (isMissing) void tick().then(() => this.onerror?.());
      }
    }
    Object.assign(globalThis, { SharedWorker });
    Object.defineProperty(globalThis, 'navigator', { value: { locks: locksOf(new Set()) }, configurable: true, writable: true });
  }

  /** One that said nothing answers whoever came to it. */
  wakes(): void {
    this.works = 'answers';
    for (const go of this.late.splice(0)) go();
  }

  /** The worker ends, as in a crash: its streams with it, and what it had said and not brought. */
  ends(): void {
    const { running } = this;
    if (!running) return;
    this.running = null;
    for (const port of running.ports) port.isThere = false;
    for (const one of running.made) one.close();
    for (const name of running.locks) free(name);
  }

  private comes(name: string): { port: Port; isMissing: boolean } {
    if (this.works === 'forbidden') throw new Error('No worker may be begun here.');
    const [here, there] = [new Port(), new Port()];
    [here.other, there.other] = [there, here];
    this.ports.push(here);
    const connect = () => {
      this.running ??= this.begun(name);
      this.running.ports.push(there);
      this.running.connects(there);
    };
    if (this.works === 'answers') void tick().then(connect);
    if (this.works === 'silent') this.late.push(connect);
    return { port: here, isMissing: this.works === 'missing' };
  }

  private begun(name: string) {
    this.starts += 1;
    const [made, locks]: [Source[], Set<string>] = [[], new Set()];
    const Made = class extends this.sources {
      constructor(path: string) {
        super(path);
        made.push(this);
      }
    };
    const self: { onconnect: ((one: { ports: Port[] }) => void) | null } = { onconnect: null };
    const text = readFileSync(new URL('./ask/newsworker.js', import.meta.url), 'utf8');
    new Function('self', 'navigator', 'EventSource', text)(self, { locks: locksOf(locks) }, Made);
    return { name, ports: [] as Port[], made, locks, connects: (port: Port) => self.onconnect!({ ports: [port] }) };
  }
}

// ——— The app's server ———

/** How a window hears: by a stream of its own; by a worker, each window in a browser of its own, so that the news of one can be broken
 *  alone; or by the worker of the one browser all are open in. */
export type By = 'its own stream' | 'a worker' | 'one worker';

/** Something windows are opened in, and what is kept there. */
export interface Around {
  /** Whether the windows stop hearing of each other's writes: only what goes through the server can be made to. */
  deaf?: (is: boolean) => void;
  window: () => Shared;
  kept: (key: string) => string | undefined;
  /** From now on what is asked is done and its answer is lost on its way, or is answered again. */
  loses: (is: boolean) => void;
}

export interface Served extends Around {
  down: (is: boolean) => void;
  deaf: (is: boolean) => void;
  holds: (is: boolean) => void;
  /** The news of one window, by its number from 0, breaks, or opens: what is written while it is broken that window is never told. With one
   *  worker it is the news of all. */
  breaks: (window: number, is: boolean) => void;
  /** A window that comes in as the page does, by the server alone. Its news opens once `breaks` says so. */
  arrives: () => ReturnType<Link['arrive']>;
  /** From now on what is asked is done at once, and its answer waits until it is let go. */
  slow: (what: 'reads' | 'writes', is: boolean) => void;
  /** Whether reading all that is kept is refused. */
  unread: (is: boolean) => void;
  /** All that was asked, a line each, as `GET /api/kept`. */
  asked: string[];
  /** The connections that are held for news. */
  streams: () => Source[];
  /** Whether a stream is refused, which a browser does not try again; those that are open are given up for good as it begins. */
  refuses: (is: boolean) => void;
  /** Something is written by none of the windows, and told to all that hear. */
  writes: (key: string, value: string) => void;
  /** Something is told by the agent. */
  tells: (said: object) => void;
  /** The agent asks for an act, as `mw emit` does: told to all with the chat, with the window it is for. An `older` server names none. */
  acts: (given: Record<string, unknown>, older?: boolean) => void;
  /** The screens the agent was shown, one after another: the last is what it reads. */
  screens: { page: string; text: string }[];
  /** The browser of the windows, where one worker holds their news. */
  browser: Browser;
}

/** The app's server, as far as what is kept: a write is compared and done in one turn, and told to every page in that order. */
export function served(begun: Record<string, string> = {}, by: By = 'its own stream', works: Works = 'answers'): Served {
  const files = new Map(Object.entries(begun));
  const asked: string[] = [];
  const slowed: Record<'reads' | 'writes', (() => void)[] | null> = { reads: null, writes: null };
  const letGo = (what: 'reads' | 'writes') => slowed[what] && new Promise<void>((then) => void slowed[what]!.push(then));
  let unread = false;
  const streams: (Source & { owner: number })[] = [];
  const broken = new Set<number>();
  let refuses = false;
  let down = false;
  let loses = false;
  /** Whether what is written is told to nobody; and what waits to be told, where it is told late. */
  let deaf = false;
  let waits: (() => void)[] | null = null;
  const hearing = (path: string) => streams.filter((one) => one.readyState === 1 && one.path === path);
  /** The streams of one window, or of all in one browser. Where it does not open by itself, `breaks` opens it. */
  const sourcesOf = (owner: number, opens: boolean): Sources =>
    class {
      static CONNECTING = 0;
      static OPEN = 1;
      static CLOSED = 2;
      owner = owner;
      path: string;
      readyState = broken.has(owner) ? 0 : 1;
      onopen: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onmessage: ((said: { data: string }) => void) | null = null;
      constructor(path: string) {
        this.path = path;
        streams.push(this);
        if (refuses) this.readyState = 0;
        const isRefused = refuses;
        void tick().then(() => {
          if (isRefused && this.readyState !== 2) ((this.readyState = 2), this.onerror?.());
          else if (opens && this.readyState === 1) this.onopen?.();
        });
      }
      close() {
        this.readyState = 2;
      }
    };
  const all = new Browser(sourcesOf(0, true), works);
  let windows = 0;
  /** The next window: what its browser has, and the module it is. */
  const next = (opens: boolean): Link => {
    const n = windows;
    windows += 1;
    const sources = by === 'one worker' ? sourcesOf(0, true) : sourcesOf(n, opens && by === 'a worker');
    Object.assign(globalThis, { EventSource: sources });
    if (by === 'one worker') all.wear();
    else if (by === 'a worker') new Browser(sources).wear();
    else Reflect.deleteProperty(globalThis, 'SharedWorker');
    return PAGES[n]!;
  };
  const tell = (data: string) => {
    // One whose news is broken as it is written is not told of it, nor one whose news breaks before it comes.
    const now = hearing('/api/kept/events');
    const tells = () => now.forEach((one) => one.readyState === 1 && one.onmessage?.({ data }));
    if (waits) waits.push(tells);
    else if (!deaf) void tick().then(tells);
  };
  const tells = (said: object) => hearing('/api/ask/events').forEach((one) => one.onmessage?.({ data: JSON.stringify(said) }));
  /** The windows, as the server knows them (server/src/windows.rs): whose screen it shows, and which does what the agent asks. */
  const screens: { page: string; text: string }[] = [];
  const now = { project: '', by: '', whole: '', acts: new Map<string, string | null>() };
  const ofChat = (path: string, page: string, isPanel: boolean, yields: boolean, body: string): object => {
    const [what, project = ''] = path.slice('/api/ask'.length).split('?in=');
    if (what === '/screen') {
      if (yields && now.by && now.by !== page) return { shown: false };
      Object.assign(now, { project, by: page, whole: isPanel ? now.whole : page });
      screens.push({ page, text: body });
    } else if (what === '/act') {
      const had = now.acts.get(body);
      if (had !== null) return { yours: had === page };
      now.acts.set(body, page);
      now.whole = isPanel ? '' : page;
      return { yours: true };
    } else if (!what) return { on: { program: 'standin', own: false, state: 'listening' }, programs: [], messages: [], room: 'ask' };
    return {};
  };
  globalThis.fetch = (async (path: string, { method, headers, body }: { method: string; headers: Record<string, string>; body: string }) => {
    asked.push(`${method} ${path}`);
    await tick();
    if (down) throw new Error('no answer');
    if (path.startsWith('/api/ask')) {
      const [said, isLost] = [ofChat(path, headers['x-page']!, 'x-panel' in headers, 'x-yields' in headers, body), loses];
      await tick();
      if (isLost) throw new Error('no answer');
      return { ok: true, status: 200, json: async () => said };
    }
    if (path === '/api/app') return { ok: true, status: 200, json: async () => ({ in: true }) };
    if (method === 'GET') {
      const [now, refused] = [Object.fromEntries(files), unread];
      await letGo('reads');
      await tick();
      return refused ? { ok: false, status: 409, json: async () => ({ code: 1007, says: 'It could not be read.' }) } : { ok: true, status: 200, json: async () => now };
    }
    const key = path.slice('/api/kept/'.length);
    const there = files.get(key);
    const from = headers['x-from'];
    let answer: object = { written: true };
    if (from !== undefined && there !== undefined && revisionOf(there) !== from) answer = { written: false, there };
    else {
      files.set(key, body);
      tell(JSON.stringify({ key, value: body, by: headers['x-page'] }));
    }
    const lost = loses;
    await letGo('writes');
    await tick();
    if (lost) throw new Error('no answer');
    return { ok: true, status: 200, json: async () => answer };
  }) as unknown as typeof fetch;
  return {
    window: () => next(true).keptThere(Object.fromEntries(files)),
    kept: (key) => files.get(key),
    loses: (is) => void (loses = is),
    deaf: (is) => void (deaf = is),
    holds: (is) => {
      const told = waits ?? [];
      waits = is ? told : null;
      if (!is) for (const one of told) one();
    },
    down: (is) => {
      down = is;
      if (!is) for (const one of streams) if (one.readyState === 1) one.onopen?.();
    },
    breaks: (window, is) => {
      if (is) broken.add(window);
      else broken.delete(window);
      for (const one of streams) {
        if (one.owner !== window || one.readyState === 2) continue;
        one.readyState = is ? 0 : 1;
        if (is) one.onerror?.();
        else one.onopen?.();
      }
    },
    arrives: () => {
      Object.assign(globalThis, { location: { protocol: 'http:', hash: '' } });
      const coming = next(false).arrive();
      Reflect.deleteProperty(globalThis, 'location');
      return coming;
    },
    slow: (what, is) => {
      const waited = slowed[what] ?? [];
      slowed[what] = is ? waited : null;
      if (!is) for (const then of waited) then();
    },
    unread: (is) => void (unread = is),
    asked,
    streams: () => streams.filter((one) => one.readyState !== 2),
    refuses: (is) => {
      refuses = is;
      if (is) for (const one of streams) if (one.readyState !== 2) ((one.readyState = 2), one.onerror?.());
    },
    writes: (key, value) => {
      files.set(key, value);
      tell(JSON.stringify({ key, value, by: 'another' }));
    },
    tells,
    acts: (given, older = false) => {
      const id = `act-${now.acts.size}`;
      if (!older) now.acts.set(id, null);
      tells({ kind: 'act', in: now.project, given, ...(older ? {} : { id, page: now.whole }) });
    },
    screens,
    browser: all,
  };
}
