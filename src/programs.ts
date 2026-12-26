// Running the programs of a project. The app's own server has Mythwright do it, behind a wall with no network and held to a time, so nothing
// is run in the page; whoever is here is asked once for each language before anything in it is run on their computer at all, and their yes
// is kept for the whole app. What came of the last run of each file is kept with it.

import type { TransportModel } from '../../moonglass/src/core/transport.ts';
import type { Came, Prepared, Read, Stand } from './program.ts';
import { endingOf, LANGUAGES, languageNamed, readOutput, stepsOf, stoodIn } from './program.ts';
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
type Answered = { asks?: string; said?: string; run?: { outcome: Came } };
export interface Runner {
  send: (said: { code: string; language: string; allow: string[] }) => Promise<Answered>;
  /** Whether a language can be run here as it is. */
  ready: (language: string) => Promise<boolean>;
  /** Asks whoever is here, in words, whether it may be done. */
  ask: (what: 'first' | string, said: string) => Promise<boolean>;
}
const NOTHING: Ran = { busy: false, came: null, read: null, code: '', refused: null };
/** Where a yes to a language is kept, for the whole app. One kept under `moonforge.programs` alone, a part's, named no language and is no yes here. */
const mayRun = (language: string): string => `moonforge.programs.${language}`;
/** What is kept of a run. A long one is seen until the app is closed. */
const MOST = 200_000;

export class Programs {
  private held = new Map<string, Ran>();
  private kept!: Shared;
  private file = '';
  private runs = new Map<string, number>();
  runner: Runner | null = null;
  /** Languages the page runs itself, where nothing can be reached but what is in it: nobody has to be asked. */
  here: Readonly<Record<string, (code: string) => Promise<Came>>> = {};
  /** What stands in for a language that cannot be run here, by its ending. */
  stands: Readonly<Record<string, Stand>> = {};
  readonly play: Playhead;
  private readonly tell: () => void;

  constructor(tell: () => void, hears: TransportModel['listen']) {
    this.tell = tell;
    this.play = new Playhead(() => stepsOf(this.of(this.file).read?.drawings ?? []), () => tell(), hears);
  }

  enter(kept: Shared): void {
    this.kept = kept;
    this.held = new Map();
    this.look('');
  }
  /** The file that is looked at, whose pictures are gone through. */
  look(file: string): void {
    if (file === this.file) return;
    this.file = file;
    this.toEnd();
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
    const ours = Object.hasOwn(this.here, languageNamed(name).id) ? this.here[languageNamed(name).id] : undefined;
    if (ours) {
      this.set(id, { ...before, busy: true, refused: null });
      const came = theirs(await ours(whole));
      if (over()) return null;
      this.keep(id, code, came);
      return came;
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
        const came = theirs(stood ? { ...outcome, stood: stood.says } : outcome);
        if (over()) return null;
        this.keep(id, code, came);
        return came;
      }
    } catch (error) {
      return refuse((error as Error).message);
    }
  }
}
