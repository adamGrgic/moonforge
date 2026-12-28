// The page's half of what runs a program in the page (docs/one-download.md, "Where a program runs"). It opens the frame, a page with no origin
// that reaches nothing, has it make a worker for each program, and holds the clock. frame.js is the frame's half and says what the two tell
// each other. What comes from there is words and nothing else: it is looked at for its shape, and is of the run whose number the frame's own
// script put on it.
//
// A language of the page (`PageLanguage`) is given a program's whole text and hands back what its worker runs. One that is turned into
// JavaScript gives that. One with a worker of its own brings that worker's script, and the bytes it begins with. No language is named here.
//
// A browser may end the frame whole, most often for the memory a program took, and tells nobody. So the frame is asked again and again
// while a program runs, which it answers whatever its workers do, and its silence is what says that it is gone.

import type { Came } from '../program.ts';
import { GONE, GONE_TOO, lateSaid, STOPPED } from '../program.ts';
import type { Here } from '../programs.ts';

/** What a worker begins with: its script, a classic one, which is told and says what worker.js does (none: that very one), and the bytes it is
 *  given, by their names. With `starts` in place of a script, the one of those files that is the module starting.js takes in. */
export interface Begins {
  script?: string;
  starts?: string;
  files?: Readonly<Record<string, Uint8Array>>;
}
/** A program made into JavaScript, with what is to be known of what runs it. */
export interface Turned {
  text: string;
  notes: string[];
}
export interface PageLanguage {
  /** What runs it, with its version where it has one, as the line over the output says it. */
  by: string;
  /** What its workers begin with, asked for once. Left out: the frame's own worker, which runs JavaScript. */
  begins?: () => Promise<Begins>;
  /** What the worker runs for a program, or what came of it where there is nothing to run. Left out: the program as it is. */
  runs?: (text: string) => string | Turned | Came | Promise<string | Turned | Came>;
  /** What it stands in for, where it is not the real thing, as the line over the output goes on: `which stands in for …`. */
  stands?: string;
  /** How many seconds its worker may take to be ready, where that is more than most need. */
  readyWithin?: number;
}

/** The frame as it is spoken to. */
export interface Frame {
  post(said: unknown): void;
  /** Takes it away, with all that runs in it. */
  close(): void;
}
/** Opens one: `hears` is given what it says, and `loaded` is called once its page is there, whatever that page is. */
export type OpensFrame = (hears: (said: unknown) => void, loaded: () => void) => Frame;

/** How long a program may run, as long as one on the computer may. */
export const SECONDS = 10;
/** In seconds: how long the frame may take to say it is ready, by itself and once its page is there; a worker, to be ready; and either to
 *  end a program that was stopped, before the frame is taken away. Then how often it is asked whether it is there, and how long it may say
 *  nothing before it counts as gone. */
const WITHIN = { opened: 20, loaded: 2, ready: 20, ended: 0.5, asked: 0.5, silent: 3 };
export type Within = typeof WITHIN & { runs: number };

const NOT_OPENED = 'What runs programs in the page did not open. Open Moonforge again, and where that does not help, build it again with ./moonforge build.';
/** Said of a program that ran beside one that swamped the frame, which was taken away with both. */
const WENT_WITH = 'It ended with another program, which had to be taken away with the frame both ran in.';

/** The frame of a page of a browser's: hidden, and heard only where it is the frame itself that speaks. */
export const frameOn =
  (page: Window, address: string): OpensFrame =>
  (hears, loaded) => {
    const frame = page.document.createElement('iframe');
    // No origin, so that nothing of the app's is its own; where a server sends it, its policy says so too.
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.hidden = true;
    const heard = (event: MessageEvent) => {
      if (event.source !== null && event.source === frame.contentWindow && event.origin === 'null') hears(event.data);
    };
    // Heard before it is opened, so that its first word is not missed.
    page.addEventListener('message', heard);
    frame.addEventListener('load', loaded);
    frame.src = address;
    page.document.body.append(frame);
    return {
      // It has no origin that could be named.
      post: (said) => frame.contentWindow?.postMessage(said, '*'),
      close: () => (page.removeEventListener('message', heard), frame.remove()),
    };
  };

/** What a worker said of itself or of its program, once its shape was looked at. */
type Said = { ready: true } | { none: string } | { cut: true } | { broke: string } | { ended: true } | { output: string } | { errors: string } | { over: { exit: number | null; ms: number; broke: string | null } };
const isNumber = (one: unknown): one is number => typeof one === 'number' && Number.isFinite(one);
/** Each is made anew of what was looked at, so that nothing else that came with it goes on. */
function saidIn(data: Record<string, unknown>): Said | null {
  if (data.ready === true) return { ready: true };
  if (data.cut === true) return { cut: true };
  if (data.ended === true) return { ended: true };
  if (typeof data.output === 'string') return { output: data.output };
  if (typeof data.errors === 'string') return { errors: data.errors };
  if (typeof data.none === 'string') return { none: data.none };
  if (typeof data.broke === 'string') return { broke: data.broke };
  const { exit, ms, broke } = (data.over ?? {}) as Record<string, unknown>;
  const isShaped = (exit === null || isNumber(exit)) && isNumber(ms) && (broke === null || typeof broke === 'string');
  return isShaped ? { over: { exit, ms, broke } } : null;
}

interface Opened {
  frame: Frame;
  /** Done once it said it is ready. */
  ready: Promise<void>;
  isReady: () => void;
  /** Its workers, each by its number. */
  workers: Map<number, Held>;
  /** The kinds of worker it was told of. */
  kinds: Map<PageLanguage, Promise<number>>;
  /** What becomes of it where it does not open. */
  fails: (why: Error) => void;
  /** Whoever wants to know that something was heard from it. */
  hearing: Set<() => void>;
}
interface Held {
  n: number;
  of: Opened;
  /** Whether a program runs in it. */
  runs: boolean;
  ready: Promise<void>;
  hears: (said: Said) => void;
  /** The frame it was in is gone, and why, in a sentence. */
  lost: (why: string) => void;
}

export class PageRunner {
  private readonly opens: OpensFrame;
  private readonly within: Within;
  private opened: Opened | null = null;
  /** The number the last worker or kind had. No number is used twice, whichever frame it was in. */
  private last = 0;
  /** The worker kept ready for each language that was looked at or run. */
  private readonly spares = new Map<PageLanguage, Held>();

  constructor(opens: OpensFrame, within: Partial<Within> = {}) {
    this.opens = opens;
    this.within = { ...WITHIN, runs: SECONDS, ...within };
  }

  /** A language as the programs of a project have it: what runs one, and what is told that one may soon be run. */
  language(one: PageLanguage): Here {
    return Object.assign((text: string, stop: AbortSignal) => this.run(one, text, stop), { ready: () => void (this.spares.has(one) || this.spare(one)), stands: one.stands });
  }

  // ---- The frame ----

  private open(): Opened {
    if (this.opened) return this.opened;
    let [isReady, fails]: [() => void, (why: Error) => void] = [() => {}, () => {}];
    const ready = new Promise<void>((done, failed) => ([isReady, fails] = [done, failed]));
    ready.catch(() => {});
    let clock: ReturnType<typeof setTimeout> | undefined;
    // Its word that it is ready may come before the browser says that its page is there: then nothing is waited for any more.
    let isSettled = false;
    const late = (seconds: number) => {
      clearTimeout(clock);
      if (!isSettled) clock = setTimeout(() => this.takeAway(one, new Error(NOT_OPENED)), seconds * 1000);
    };
    const settled = () => {
      isSettled = true;
      clearTimeout(clock);
    };
    const one: Opened = { frame: { post: () => {}, close: () => {} }, ready, isReady: () => (settled(), isReady()), workers: new Map(), kinds: new Map(), fails: (why) => (settled(), fails(why)), hearing: new Set() };
    this.opened = one;
    late(this.within.opened);
    one.frame = this.opens(
      (said) => this.hears(one, said),
      // Its script has run by then, so that a page with no such script, as where the file is not there, is not waited for long.
      () => late(this.within.loaded),
    );
    return one;
  }
  private hears(one: Opened, data: unknown): void {
    if (one !== this.opened || typeof data !== 'object' || data === null) return;
    for (const each of [...one.hearing]) each();
    const said = data as Record<string, unknown>;
    if (said.is === 'ready') return one.isReady();
    const held = isNumber(said.of) ? one.workers.get(said.of) : undefined;
    const words = held && saidIn(said);
    if (words) held.hears(words);
  }
  /** Asks a frame again and again whether it is there. `gone` is called where nothing at all was heard from it for too long, and `heard` each
   *  time something is. How long is counted in questions and not by the clock, so that a computer that slept is not taken for a frame that is
   *  gone. What it gives back ends the asking. */
  private watch(one: Opened, gone: () => void, heard: () => void = () => {}): () => void {
    const most = Math.ceil(this.within.silent / this.within.asked);
    let unanswered = 0;
    let clock: ReturnType<typeof setTimeout> | undefined;
    const hears = () => ((unanswered = 0), heard());
    const end = () => {
      clearTimeout(clock);
      one.hearing.delete(hears);
    };
    const ask = () => {
      if (unanswered >= most) return end(), gone();
      unanswered += 1;
      clock = setTimeout(ask, this.within.asked * 1000);
      one.frame.post({ asks: true });
    };
    one.hearing.add(hears);
    ask();
    return end;
  }
  /** Whether a frame is there still: true as soon as it says so. */
  private isThere(one: Opened): Promise<boolean> {
    if (one !== this.opened) return Promise.resolve(false);
    return new Promise((done) => {
      const end = this.watch(one, () => done(false), () => (end(), done(true)));
    });
  }
  /** Takes away a frame that the browser ended, and says so of what ran in it. */
  private lose(one: Opened): void {
    const running = [...one.workers.values()].filter(({ runs }) => runs).length;
    this.takeAway(one, null, running > 1 ? GONE_TOO : GONE);
  }
  /** Takes a frame away whole. What ran in it ends, and a new one is opened for the languages that had a worker ready. `says` is why, for what
   *  ran in it. */
  private takeAway(one: Opened, why: Error | null = null, says = why?.message ?? WENT_WITH): void {
    if (one !== this.opened) return;
    this.opened = null;
    one.frame.close();
    const spares = [...this.spares.keys()];
    this.spares.clear();
    if (why) one.fails(why);
    for (const held of [...one.workers.values()]) held.lost(says);
    // One that did not open is tried again as a program is run, and not without end.
    if (!why) for (const language of spares) if (!this.spares.has(language)) this.spare(language);
  }

  // ---- Its workers ----

  /** The number a frame knows a language's workers by, told once to each frame, with the bytes they begin with. */
  private kindOf(one: Opened, language: PageLanguage): Promise<number> {
    let kind = one.kinds.get(language);
    if (!kind) {
      const keep = (this.last += 1);
      kind = Promise.resolve<Begins>(language.begins?.() ?? {}).then(({ script, starts, files }) => (one.frame.post({ keep, script, starts, files }), keep));
      one.kinds.set(language, kind);
      kind.catch(() => one.kinds.delete(language));
    }
    return kind;
  }
  private make(language: PageLanguage): Held {
    const of = this.open();
    const n = (this.last += 1);
    let [isReady, fails]: [() => void, (why: Error) => void] = [() => {}, () => {}];
    const said = new Promise<void>((done, failed) => ([isReady, fails] = [done, failed]));
    const held: Held = {
      n,
      of,
      runs: false,
      ready: said,
      hears: (one) => ('ready' in one ? isReady() : 'none' in one ? fails(new Error(`What runs it in the page could not start: ${one.none}`)) : undefined),
      lost: (why) => fails(new Error(why)),
    };
    of.workers.set(n, held);
    let clock: ReturnType<typeof setTimeout> | undefined;
    held.ready = (async () => {
      await of.ready;
      const kind = await this.kindOf(of, language);
      // One that says nothing for so long may be the frame's doing as well as its own: both are begun anew.
      clock = setTimeout(() => this.takeAway(of, new Error(NOT_OPENED)), (language.readyWithin ?? this.within.ready) * 1000);
      of.frame.post({ make: n, of: kind });
      await said;
    })().finally(() => clearTimeout(clock));
    // Whoever takes it hears why it did not begin; one that is only kept ready is let go of, and made again when it is wanted.
    for (const each of [said, held.ready]) each.catch(() => (of.workers.delete(n), this.spares.get(language) === held && this.spares.delete(language)));
    return held;
  }
  private spare(language: PageLanguage): void {
    this.spares.set(language, this.make(language));
  }
  /** The worker that is ready; the next is begun at once. */
  private take(language: PageLanguage): Held {
    const held = this.spares.get(language) ?? this.make(language);
    this.spare(language);
    return held;
  }
  /** Has the frame end a worker: done once it said so. One that does not answer in time is taken away whole. */
  private end({ n, of }: Held, ended: Promise<void>): Promise<void> {
    of.frame.post({ end: n });
    let clock: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<void>((done) => (clock = setTimeout(done, this.within.ended * 1000))).then(() => this.takeAway(of));
    return Promise.race([ended, late]).finally(() => (clearTimeout(clock), of.workers.delete(n)));
  }

  // ---- A program ----

  private async run(language: PageLanguage, text: string, stop: AbortSignal): Promise<Came> {
    const came: Came = { stage: 'run', output: '', errors: '', exit: null, ms: 0, stopped: null, by: { name: language.by, where: 'page' }, ...(language.stands ? { stood: language.stands } : {}) };
    const made = (await language.runs?.(text)) ?? text;
    if (typeof made !== 'string' && 'stage' in made) return { ...made, by: came.by, ...(came.stood ? { stood: came.stood } : {}) };
    const runs = typeof made === 'string' ? made : made.text;
    if (typeof made !== 'string' && made.notes.length) came.notes = made.notes;
    if (stop.aborted) return { ...came, stopped: STOPPED };
    let held = this.take(language);
    // The browser may have ended the frame while nothing ran in it. Another is opened then, before the program is handed to nobody.
    const begun = (async () => {
      await held.ready;
      if (await this.isThere(held.of)) return;
      this.lose(held.of);
      held = this.take(language);
      await held.ready;
    })();
    let isEnded = () => {};
    const ended = new Promise<void>((done) => (isEnded = done));
    const stopped = new Promise<'stopped'>((done) => stop.addEventListener('abort', () => done('stopped'), { once: true }));
    // It may be stopped while what runs it is still beginning.
    if ((await Promise.race([begun, stopped])) === 'stopped') {
      // It is ended once it has begun: told before, the frame might not be there to hear it.
      void begun.then(
        () => {
          held.hears = (said) => void ('ended' in said && isEnded());
          void this.end(held, ended);
        },
        () => {},
      );
      return { ...came, stopped: STOPPED };
    }
    return new Promise<Came>((done) => {
      const began = performance.now();
      const mine = () => performance.now() - began;
      let isOver = false;
      const over = (more: Partial<Came>) => {
        if (isOver) return;
        isOver = true;
        clearTimeout(clock);
        unwatch();
        held.of.workers.delete(held.n);
        done({ ...came, ...more });
      };
      const withWords = (broke: string | null) => (broke ? `${came.errors}${came.errors && !came.errors.endsWith('\n') ? '\n' : ''}${broke}\n` : came.errors);
      held.hears = (said) => {
        if ('output' in said) came.output += said.output;
        else if ('errors' in said) came.errors += said.errors;
        else if ('cut' in said) came.cut = true;
        else if ('over' in said) over({ exit: said.over.broke ? 1 : said.over.exit, ms: Math.max(0, Math.min(said.over.ms, mine())), errors: withWords(said.over.broke) });
        else if ('broke' in said) over({ exit: 1, ms: mine(), errors: withWords(`This ended what ran it: ${said.broke}`) });
        else if ('ended' in said) isEnded();
      };
      held.lost = (why) => (isEnded(), over({ ms: mine(), stopped: why }));
      // What was printed before is on its way still, and comes before the word that it is ended. One that ends by itself meanwhile has ended.
      // `silent` is why where the frame does not answer that either, and is taken away.
      const ends = (why: string, silent = why) => {
        const ms = mine();
        // The frame may be taken away for this one: it was stopped, whatever becomes of the frame.
        held.lost = () => (isEnded(), over({ ms, stopped: silent }));
        void this.end(held, ended).then(() => over({ ms, stopped: why }));
      };
      const clock = setTimeout(() => ends(lateSaid(this.within.runs), lateSaid(this.within.runs, true)), this.within.runs * 1000);
      void stopped.then(() => isOver || ends(STOPPED));
      const unwatch = this.watch(held.of, () => this.lose(held.of));
      held.runs = true;
      held.of.frame.post({ run: held.n, text: runs });
    });
  }
}
