// The page's side of the engine: the recipe that is open, what came of each of its steps, and which step is looked at. One run at a
// time, and the newest words after it: however fast they change, what is seen is never older than the run before.

import type { CodeProblem } from '../../../moonglass/src/core/code.ts';
import { Playhead } from '../playhead.ts';
import type { Done } from './cook.ts';
import type { Command, Step } from './recipe.ts';
import { stepsOf } from './recipe.ts';
import type { FromWorker, ToWorker } from './worker.ts';

export class Kitchen {
  /** What the engine can do; empty until it is here. */
  commands: readonly Command[] = [];
  /** Why there is no engine, where there is none. */
  none: string | null = null;
  /** Which build of the engine this is, as its commit; null until it is known. */
  engine: string | null = null;
  /** Told as a recipe has been carried out. */
  onDone: () => void = () => {};
  steps: readonly Step[] = [];
  problems: readonly CodeProblem[] = [];
  /** What came of the steps, as many as were done. */
  done: readonly Done[] = [];
  private coming: Done[] = [];
  private text: string | null = null;
  private waits = false;
  private toEnd = true;
  private toLine = 0;
  private toStep: number | null = null;
  private running: { run: number; steps: readonly Step[]; problems: readonly CodeProblem[] } | null = null;
  private runs = 0;
  private worker: Worker | null = null;
  private readonly tell: () => void;
  private readonly start: () => Worker;
  readonly play: Playhead;

  /** `moved` is told each step the person goes to. */
  constructor(tell: () => void, listen: (heard: () => void) => () => void, start = () => new Worker(new URL('engine/worker.js', document.baseURI), { type: 'module' }), moved: () => void = () => {}) {
    this.tell = tell;
    this.start = start;
    this.play = new Playhead(() => this.done.length, (sought) => (sought && moved(), tell()), listen);
  }

  /** The step whose picture is seen, and what came of it; null before the first. */
  get step(): Step | null {
    return this.steps[this.play.at - 1] ?? null;
  }
  get now(): Done | null {
    return this.done[this.play.at - 1] ?? null;
  }
  command = (id: string | undefined): Command | null => this.commands.find((one) => one.id === id) ?? null;

  /** The engine is started the first time there is something for it to do. */
  private up(): Worker | null {
    if (this.worker || this.none) return this.worker;
    try {
      this.worker = this.start();
      this.worker.onmessage = (event: MessageEvent<FromWorker>) => this.heard(event.data);
      this.worker.onerror = () => this.gone('rocketfactory’s engine did not start');
    } catch (error) {
      this.gone((error as Error).message);
    }
    return this.worker;
  }
  private gone(why: string): void {
    this.none = why;
    this.worker = null;
    this.running = null;
    this.tell();
  }

  /** Carries out these words, or the newest of them once the run before is over. `another`: a recipe just opened is seen at its end. */
  cook(text: string, another = false): void {
    if (another) this.toEnd = true;
    if (text === this.text && !this.none) return;
    this.text = text;
    if (this.running) {
      this.waits = true;
      return;
    }
    this.waits = false;
    const { steps, problems } = stepsOf(text);
    const worker = this.up();
    // With a line that cannot be read, what is above it is done all the same.
    const wrong = problems[0]?.line ?? Infinity;
    this.running = { run: (this.runs += 1), steps: steps.filter((one) => one.line < wrong), problems };
    this.coming = [];
    if (worker) worker.postMessage({ run: this.running.run, steps: this.running.steps } satisfies ToWorker);
    else {
      this.running = null;
      [this.steps, this.problems, this.done] = [steps, problems, []];
    }
  }

  private heard(said: FromWorker): void {
    if ('commands' in said) [this.commands, this.engine] = [said.commands, said.engine];
    else if ('none' in said) return this.gone(said.none);
    else if (said.run !== this.running?.run) return;
    else if ('done' in said) return void this.coming.push(said.done);
    else this.over(said.stopped);
    this.tell();
  }

  private over(stopped?: string): void {
    const { steps, problems } = this.running!;
    this.running = null;
    const all = this.coming;
    const failed = all.find((one) => !one.ok);
    // Where it is to be looked at was said of the newest words: while those still wait, this run is of others and leaves it to them.
    const newest = !this.waits;
    const atEnd = (newest && this.toEnd) || this.play.at >= this.done.length;
    this.steps = steps;
    this.done = all.filter((one) => one.ok);
    const bad = stopped ? { at: all.length, said: `The engine stopped in the middle of this: ${stopped}` } : failed;
    this.problems = bad && steps[bad.at] ? [{ line: steps[bad.at]!.line, says: bad.said }, ...problems] : problems;
    if (stopped) {
      this.worker?.terminate();
      this.worker = null;
    }
    const toStep = newest ? this.toStep : null;
    const toLine = newest ? this.toLine : 0;
    this.play.at = toStep !== null ? Math.min(toStep, this.done.length) : toLine ? this.until(toLine) : atEnd ? this.done.length : Math.min(this.play.at, this.done.length);
    if (newest) [this.toEnd, this.toLine, this.toStep] = [false, 0, null];
    if (this.waits) {
      const text = this.text!;
      this.text = null;
      this.cook(text);
    } else this.onDone();
  }

  /** Lets the engine go. */
  close(): void {
    this.worker?.terminate();
    this.worker = null;
    this.running = null;
  }

  /** Whether what is here is what came of this text. */
  doneWith = (text: string): boolean => this.text === text && !this.running;

  /** How many steps are done by a line. */
  private until = (line: number): number => this.steps.filter((one, at) => one.line <= line && at < this.done.length).length;

  /** The next words it is given are looked at as they are after this line. */
  goTo(line: number): void {
    this.toLine = line;
  }

  /** Goes to a step another window is at, once it is done here too. */
  follow(step: number): void {
    if (this.running) this.toStep = step;
    else {
      this.play.pause();
      this.play.at = Math.min(step, this.done.length);
    }
  }

  /** Looks at the step a line of the recipe is, or at the last before it. */
  lookAt(line: number): void {
    const to = this.until(line);
    if (to === this.play.at) return;
    this.play.pause();
    this.play.seek(to);
  }
}
