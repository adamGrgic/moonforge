// Running the programs of a project. A language the page runs itself (`here`) is run there, where nothing can be reached, so nobody is asked,
// and a run of it can be stopped. Any other the app's own server has Mythwright run, behind a wall with no network and held to a time; whoever
// is here is asked once for each such language before anything in it is run on their computer at all, and their yes is kept for the whole
// app. What came of the last run of each file is kept with it.
//
// Where what the page has for a language only stands in for the real thing, the real thing goes first where it is on this computer. And a program
// that the page does not know all of goes on to the computer where something there can run it. Both ask as any other does, and where the answer
// is no the page's own stands, and nothing more is asked of that language until the app is opened again. A slip that the page can tell to be one,
// such as a misspelled name, goes nowhere and asks nothing (`isUnknown`). Where the computer cannot build such a program either, what the page
// said of it stays: it is most likely a slip that could not be told, and the page says it plainly and with its line.
//
// A language whose stand-in is a program in another that the page runs is run there by it, in the very same way, and stays there: such a
// stand-in says what the language's own tools do not, such as the steps a lesson plays, so it goes first also where those are on the computer.

import type { TransportModel } from '../../moonglass/src/core/transport.ts';
import type { By, Came, Prepared, Read, Stand } from './program.ts';
import { endingOf, inPageOf, isUnknown, LANGUAGES, languageNamed, placeSaid, prepared, readOutput, stepsOf, stoodIn, stopSaid, timeSaid, wrongLines } from './program.ts';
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
/** A language the page runs itself: a program's whole text, and what ends it before its time. `ready` is told that one may soon be run, and
 *  `stands` says what it stands in for, where it is not the real thing, and `stays` that nothing on the computer is to go before it or after. */
export type Here = ((code: string, stop: AbortSignal) => Promise<Came>) & { ready?: () => void; stands?: string | undefined; stays?: true };
/** What Mythwright asks before it lets a program use the graphics card. Whatever else it asks is to run one with no wall. */
const CARD = 'gpu';
const NOTHING: Ran = { busy: false, came: null, read: null, code: '', refused: null };
/** Where a yes to a language is kept, for the whole app. One kept under `moonforge.programs` alone, a part's, named no language and is no yes here. */
const mayRun = (language: string): string => `moonforge.programs.${language}`;
/** Where the notes on what runs a language are kept once they were said, for the whole app: a list of them, as they were said. */
const NOTED = 'moonforge.noted';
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
  /** The languages the page has a stand-in for that were not to be run on the computer, as whoever is here said, and those that are run there. */
  private readonly declined = new Set<string>();
  private readonly real = new Set<string>();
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
    const own = (id: string): Here | null => (Object.hasOwn(this.here, id) ? this.here[id]! : null);
    const ours = own(languageNamed(name).id);
    const stand = this.stands[endingOf(name)];
    const inPage = !ours && stand ? inPageOf(stand) : null;
    const by = inPage && own(LANGUAGES[inPage.as]!.id);
    if (!inPage || !by) return ours;
    const { says } = inPage;
    return Object.assign(async (code: string, stop: AbortSignal) => ({ ...(await by(stoodIn(code, name, inPage), stop)), stood: says }), { ready: () => by.ready?.(), stands: says, stays: true as const });
  }
  /** Whether a file of this name is run in the page. */
  isHere = (name: string): boolean => this.hereFor(name) !== null && !this.real.has(languageNamed(name).id);
  /** What the page's own stands in for where a file of this name is run by it, in words; null where it is the real thing. */
  standsFor = (name: string): string | null => (this.isHere(name) ? (this.hereFor(name)?.stands ?? null) : null);
  /** The lines of a file that its last run says are wrong, while its code is still what was run. */
  wrongIn(file: string, code: string): { line: number; says: string }[] {
    const { came, busy, code: ran } = this.of(file);
    return came && !busy && ran === code ? wrongLines(came, code) : [];
  }

  private hasYes = (own: string): boolean => (this.kept.whole ?? this.kept).read(mayRun(own)) === 'yes';
  /** Whether programs of a language may be run on this computer: whoever is here is asked once, and their yes is kept. `why` comes first. */
  private async isAllowed(own: string, called: string, why = ''): Promise<boolean> {
    const { runner, kept } = this;
    const app = kept.whole ?? kept;
    if (this.hasYes(own)) return true;
    if (!(await runner!.ask('first', `${why}It runs behind a wall: it sees a folder of its own and none of your files, it has no network, and it is stopped after ten seconds. You are asked once for ${called}.`))) return false;
    app.write(mayRun(own), 'yes');
    return true;
  }
  /** Whether a program in a language the page has something for goes to the computer instead: where one of `by` is there to run it, and
   *  whoever is here says that it may. */
  private async goesThere(own: string, called: string, by: string[], why = ''): Promise<boolean> {
    const { runner } = this;
    if (!runner || this.declined.has(own)) return false;
    const isThere = await Promise.all(by.map((one) => runner.ready(one))).then((all) => all.some(Boolean), () => false);
    if (!isThere) return false;
    if (await this.isAllowed(own, called, why)) return true;
    this.declined.add(own);
    return false;
  }
  /** What came of a run with those of its notes that were never said before, which are said now. */
  private noted({ notes, ...came }: Came, kept: Shared): Came {
    if (!notes) return came;
    const app = kept.whole ?? kept;
    let had: unknown = [];
    try {
      had = JSON.parse(app.read(NOTED) ?? '[]');
    } catch {
      /* it is written anew */
    }
    const said = Array.isArray(had) ? (had as unknown[]) : [];
    const fresh = notes.filter((one) => !said.includes(one));
    if (!fresh.length) return came;
    app.write(NOTED, JSON.stringify([...said, ...fresh]));
    return { ...came, notes: fresh };
  }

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
      if (typeof said.came.output === 'string') now = { ...NOTHING, code: said.code, came: timeSaid(said.came), read: readOutput(said.came.output, said.came.cut) };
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
    this.set(id, { busy: false, came, read: readOutput(came.output, came.cut), code, refused: null });
    const line = JSON.stringify({ code, came });
    if (line.length < MOST) this.kept.write(`moonforge.ran.${id}`, line);
  }

  /** Says why a file is not run. What came of it before is still there. */
  refuse(id: string, says: string): null {
    this.set(id, { ...this.of(id), busy: false, refused: says });
    return null;
  }

  /** Runs a file, made ready (`prepared`) for Run unless it is told otherwise. Null where nothing came of it. */
  async run({ id, name }: { id: string; name: string }, code: string, ready: Prepared = prepared(code, { file: name }, false)): Promise<Came | null> {
    const { text: whole, said: theirs } = ready;
    const { held, kept, runner } = this;
    const turn = (this.runs.get(id) ?? 0) + 1;
    this.runs.set(id, turn);
    // Another project is open, or it was run again since: this one has nothing to say any more.
    const over = () => held !== this.held || this.runs.get(id) !== turn;
    const refuse = (says: string): null => (over() ? null : this.refuse(id, says));
    const { id: own, name: called } = languageNamed(name);
    const stand = this.stands[endingOf(name)];
    // One of the same file that still runs in the page has nothing to say any more, and is not left to run on.
    this.going.get(id)?.abort();
    this.going.delete(id);
    const ours = this.hereFor(name);
    /** What the page said of a program it does not know all of, once that goes on to the computer. */
    let unknown: Came | null = null;
    if (ours) {
      const stop = new AbortController();
      this.going.set(id, stop);
      this.set(id, { ...this.of(id), busy: true, refused: null });
      const ended = () => void (this.going.get(id) === stop && this.going.delete(id));
      const isReal = ours.stands !== undefined && !ours.stays && (await this.goesThere(own, called, [own]));
      if (over()) return null;
      this.real[isReal ? 'add' : 'delete'](own);
      if (isReal && !stop.signal.aborted) ended();
      else {
        try {
          const said = theirs(await ours(whole, stop.signal).finally(ended));
          if (over()) return null;
          const came = this.noted(said, kept);
          this.keep(id, code, came);
          // What the page could not do of it is there to be read while it is asked whether the computer may.
          if (ours.stays || !isUnknown(came) || !(await this.goesThere(own, called, stand ? [own, LANGUAGES[stand.as]!.id] : [own], 'The page does not know a part of this program, and a compiler on this computer may. '))) return came;
          unknown = came;
        } catch (error) {
          return refuse((error as Error).message);
        }
      }
    } else {
      if (!runner) return refuse('Programs are run by the app, and this is its page alone.');
      if (!this.hasYes(own) && !(await this.isAllowed(own, called))) return null;
    }
    if (over() || !runner) return null;
    this.set(id, { ...this.of(id), busy: true, refused: null });
    const allow: string[] = [];
    try {
      const stood = stand && !(await runner.ready(own)) ? stand : null;
      const there = ready.there ?? ready;
      const sent = { code: stood ? stoodIn(whole, name, stood) : there.text, language: stood ? LANGUAGES[stood.as]!.id : own };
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
        const real = (stood ? theirs : there.said)(timeSaid({ ...outcome, ...(stood ? { stood: stood.says } : {}), by }));
        if (over()) return null;
        const came = unknown && real.stage === 'build' && real.exit !== 0 ? unknown : real;
        this.keep(id, code, came);
        return came;
      }
    } catch (error) {
      return refuse((error as Error).message);
    }
  }
}
