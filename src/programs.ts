// Running the programs of a project. A language the page runs itself (`here`) is run there, where nothing can be reached, so nobody is asked,
// and a run of it can be stopped. Any other the app's own server has Mythwright run, behind a wall with no network and held to a time; whoever
// is here is asked once for each such language before anything in it is run on their computer at all, and their yes is kept for the whole
// app. What came of the last run of each file is kept with it.

import type { TransportModel } from '../../moonglass/src/core/transport.ts';
import type { By, Came, Prepared, Read, Stand } from './program.ts';
import { endingOf, LANGUAGES, languageNamed, placeSaid, readOutput, stepsOf, stoodIn, stopSaid } from './program.ts';
import { Playhead } from './playhead.ts';
import type { Shared } from './shared.ts';

export interface Ran {
  busy: boolean;
  came: Came | null;
  read: Read | null;
  /** The code it came of: once another stands there, what is shown is of before. */
  code: string;
  /** Why it was not run. */
  refused: string | null;
}

const time = (ms: number): string => (ms < 1000 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`);

/** Whether anything is seen of what came of a run: what `Outcome` in programview.tsx draws. */
const isSeen = ({ came, read }: Ran): boolean => !!came && !!read && (!!read.words || read.drawings.length > 0 || read.cases.length > 0 || !!came.errors.trim() || !!came.cut);

/** How the last run went, in a line. `isOver`: what came of it stands right under the line, which then says so where that is of the run
 *  before: while another runs, and after one that was refused. */
export function went(ran: Ran, isOver = false): string {
  const { came, refused, busy } = ran;
  const isBefore = isOver && isSeen(ran);
  if (busy) return isBefore ? 'Running… Below is the run before.' : 'Running…';
  if (refused) return isBefore ? `${refused}${/[.!?…]$/.test(refused) ? '' : '.'} Below is the run before.` : refused;
  if (!came) return 'Not run yet.';
  if (came.stage === 'build') return 'It could not be built.';
  if (came.stopped) return `Stopped after ${time(came.ms)}${came.by ? placeSaid(came) : ''}.${stopSaid(came)}`;
  return `${came.exit === 0 ? 'Ran' : 'It broke'} in ${time(came.ms)}${came.built_ms ? `, after ${time(came.built_ms)} of building` : ''}${placeSaid(came)}.`;
}

type Answered = { asks?: string; said?: string; run?: { outcome: Came } };
export interface Runner {
  send: (said: { code: string; language: string; allow: string[] }) => Promise<Answered>;
  /** Whether a language can be run here as it is. */
  ready: (language: string) => Promise<boolean>;
  /** Asks whoever is here, in words, whether it may be done. */
  ask: (what: 'first' | string, said: string) => Promise<boolean>;
}
/** A language the page runs itself: a program's whole text, and what ends it before its time. `ready` is told that one may soon be run. */
export type Here = ((code: string, stop: AbortSignal) => Promise<Came>) & { ready?: () => void };
/** What Mythwright asks before it lets a program use the graphics card. Whatever else it asks is to run one with no wall. */
const CARD = 'gpu';
const NOTHING: Ran = { busy: false, came: null, read: null, code: '', refused: null };
/** Where a yes to a language is kept, for the whole app. One kept under `moonforge.programs` alone, a part's, named no language and is no yes here. */
const mayRun = (language: string): string => `moonforge.programs.${language}`;
/** What is kept of a run. A long one is seen until the app is closed. */
const MOST = 200_000;

export class Programs {
  private held = new Map<string, Ran>();
  private kept!: Shared;
  private file = '';
  private name = '';
  private runs = new Map<string, number>();
  /** What stops each file's run that goes on in the page. */
  private readonly going = new Map<string, AbortController>();
  runner: Runner | null = null;
  /** Languages the page runs itself, where nothing can be reached but what is in it: nobody has to be asked. */
  here: Readonly<Record<string, Here>> = {};
  /** What stands in for a language that cannot be run here, by its ending. */
  stands: Readonly<Record<string, Stand>> = {};
  readonly play: Playhead;
  private readonly tell: () => void;

  constructor(tell: () => void, hears: TransportModel['listen']) {
    this.tell = tell;
    this.play = new Playhead(() => stepsOf(this.of(this.file).read?.drawings ?? []), () => tell(), hears);
  }

  enter(kept: Shared): void {
    // What still runs in the page has nobody to tell any more.
    for (const one of this.going.values()) one.abort();
    this.going.clear();
    this.kept = kept;
    this.held = new Map();
    this.look('');
  }
  /** The file that is looked at, whose pictures are gone through, with its name, which says its language. */
  look(file: string, name = ''): void {
    this.name = name;
    if (file === this.file) return;
    this.file = file;
    this.toEnd();
    this.ready();
  }
  /** Has what runs the file that is looked at made ready, where the page runs it. */
  ready(): void {
    if (this.name) this.hereFor(this.name)?.ready?.();
  }
  /** What runs a file in the page, by its name; null where the computer runs it. */
  private hereFor(name: string): Here | null {
    const { id } = languageNamed(name);
    return Object.hasOwn(this.here, id) ? this.here[id]! : null;
  }
  /** Whether a file of this name is run in the page. */
  isHere = (name: string): boolean => this.hereFor(name) !== null;

  /** Whether a file's program runs in the page now, and so can be stopped. */
  stops = (id: string): boolean => this.going.has(id);
  /** Stops a file's program that runs in the page; with none said, any that does. What it printed is kept. False where none runs. */
  stop(id?: string): boolean {
    const all = id === undefined ? [...this.going.values()] : [this.going.get(id)];
    for (const one of all) one?.abort();
    return all.some(Boolean);
  }
  private toEnd(): void {
    this.play.pause();
    const drawings = this.of(this.file).read?.drawings ?? [];
    // A picture is seen as it ends; a program that says its steps is gone through from the first.
    this.play.at = drawings.some((one) => one.kind === 'steps') ? 0 : stepsOf(drawings);
  }

  of(file: string): Ran {
    const had = this.held.get(file);
    if (had) return had;
    let now = NOTHING;
    try {
      const said = JSON.parse(this.kept.read(`moonforge.ran.${file}`) ?? '') as { code: string; came: Came };
      if (typeof said.came.output === 'string') now = { ...NOTHING, code: said.code, came: said.came, read: readOutput(said.came.output) };
    } catch {
      /* never run */
    }
    this.held.set(file, now);
    return now;
  }
  private set(file: string, now: Ran): void {
    this.held.set(file, now);
    if (file === this.file) this.toEnd();
    this.tell();
  }

  private keep(id: string, code: string, came: Came): void {
    this.set(id, { busy: false, came, read: readOutput(came.output), code, refused: null });
    const line = JSON.stringify({ code, came });
    if (line.length < MOST) this.kept.write(`moonforge.ran.${id}`, line);
  }

  /** Says why a file is not run. What came of it before is still there. */
  refuse(id: string, says: string): null {
    this.set(id, { ...this.of(id), busy: false, refused: says });
    return null;
  }

  /** Runs a file, made ready (`prepared`) where more than its code is sent. Null where nothing came of it. */
  async run({ id, name }: { id: string; name: string }, code: string, { text: whole, said: theirs }: Prepared = { text: code, said: (came) => came }): Promise<Came | null> {
    const { held, kept, runner } = this;
    const turn = (this.runs.get(id) ?? 0) + 1;
    this.runs.set(id, turn);
    const before = this.of(id);
    // Another project is open, or it was run again since: this one has nothing to say any more.
    const over = () => held !== this.held || this.runs.get(id) !== turn;
    const refuse = (says: string): null => {
      if (!over()) this.set(id, { ...before, busy: false, refused: says });
      return null;
    };
    // One of the same file that still runs in the page has nothing to say any more, and is not left to run on.
    this.going.get(id)?.abort();
    this.going.delete(id);
    const ours = this.hereFor(name);
    if (ours) {
      const stop = new AbortController();
      this.going.set(id, stop);
      this.set(id, { ...before, busy: true, refused: null });
      try {
        const came = theirs(await ours(whole, stop.signal).finally(() => this.going.get(id) === stop && this.going.delete(id)));
        if (over()) return null;
        this.keep(id, code, came);
        return came;
      } catch (error) {
        return refuse((error as Error).message);
      }
    }
    if (!runner) return refuse('Programs are run by the app, and this is its page alone.');
    const { id: own, name: called } = languageNamed(name);
    const app = kept.whole ?? kept;
    if (app.read(mayRun(own)) !== 'yes') {
      if (!(await runner.ask('first', `It runs behind a wall: it sees a folder of its own and none of your files, it has no network, and it is stopped after ten seconds. You are asked once for ${called}.`))) return null;
      app.write(mayRun(own), 'yes');
    }
    if (over()) return null;
    this.set(id, { ...before, busy: true, refused: null });
    const allow: string[] = [];
    const stand = this.stands[endingOf(name)];
    try {
      const stood = stand && !(await runner.ready(own)) ? stand : null;
      const sent = { code: stood ? stoodIn(whole, name, stood) : whole, language: stood ? LANGUAGES[stood.as]!.id : own };
      for (;;) {
        const said = await runner.send({ ...sent, allow });
        if (said.asks && !allow.includes(said.asks)) {
          if (!(await runner.ask(said.asks, said.said ?? ''))) return refuse('It was not run.');
          allow.push(said.asks);
          continue;
        }
        const outcome = said.run?.outcome;
        if (!outcome) return refuse('Nothing came of it.');
        // A card is what ran it only where Mythwright says which one did.
        const by: By = { name: stood ? LANGUAGES[stood.as]!.name : called, where: outcome.gpu ? 'card' : 'machine', ...(allow.some((one) => one !== CARD) ? { open: true as const } : {}) };
        const came = theirs({ ...outcome, ...(stood ? { stood: stood.says } : {}), by });
        if (over()) return null;
        this.keep(id, code, came);
        return came;
      }
    } catch (error) {
      return refuse((error as Error).message);
    }
  }
}
