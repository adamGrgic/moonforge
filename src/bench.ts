// What the bench shows and what may be done to it, with no page in it: which components of the project are open, the run of the
// assembly among them, and where in it we are.

import type { CodeProblem } from '../../moonglass/src/core/code.ts';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { TransportModel } from '../../moonglass/src/core/transport.ts';
import type { Answer, AssemblyLab, Lab } from './labs.ts';
import type { Machine, Program } from './riscv.ts';
import { assemble, REGISTERS, runOf } from './riscv.ts';
import type { Component } from './tree.ts';
import { isCode, Tree } from './tree.ts';

export class Bench {
  /** The project that is open: all that is shown is something of it. */
  tree!: Tree;
  /** What was opened last, marked in the tree. */
  chosen: string | null = null;
  /** The code being worked on, the assembly and the shader each shown last, and the lesson beside the one worked on. */
  code: Component | null = null;
  assembly: Component | null = null;
  shader: Component | null = null;
  simulation: Component | null = null;
  program: Program | null = null;
  problems: CodeProblem[] = [];
  shaderProblems: CodeProblem[] = [];
  /** Every state of the run, from its beginning to its end. */
  states: Machine[] = [];
  at = 0;
  answer: Answer | null = null;
  /** A line somebody points at in the code being worked on, with a few words: until the code or the step is another. */
  pointed: { line: number; says: string } | null = null;
  /** Steps a second while it plays. */
  private pace = 2;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly heard = new Set<() => void>();
  private kept!: Kept;
  private unheard = () => {};

  constructor(kept: Kept) {
    this.enter(kept);
  }

  /** Another project: its tree, and what was open in it. */
  enter(kept: Kept): void {
    this.unheard();
    this.kept = kept;
    this.tree = new Tree(kept);
    this.unheard = this.tree.listen(() => this.changed());
    this.code = this.assembly = this.shader = this.simulation = null;
    this.shaderProblems = [];
    // Before there was a tree, the lab that was open was kept, whose code has the same id.
    const was = this.tree.get(kept.read('moonforge.open') ?? kept.read('moonforge.lab'));
    this.put(was && was.kind !== 'folder' ? was : (this.tree.listed().find(isCode) ?? null));
    this.tell();
  }

  /** The tree is another: what was shown and is gone gives way to the next there is. */
  private changed(): void {
    const still = (one: Component | null) => (one ? this.tree.get(one.id) : null);
    const had = this.assembly?.id;
    this.assembly = still(this.assembly) ?? this.tree.listed().find((one) => one.kind === 'assembly') ?? null;
    this.shader = still(this.shader) ?? this.tree.listed().find((one) => one.kind === 'shader') ?? null;
    this.code = still(this.code) ?? this.assembly ?? this.shader;
    this.simulation = still(this.simulation);
    if (!this.tree.get(this.chosen)) this.chosen = this.code?.id ?? null;
    if (had !== this.assembly?.id) this.read();
    this.tell();
  }

  private put(one: Component | null): void {
    this.chosen = one?.id ?? null;
    this.answer = null;
    this.pointed = null;
    // A lesson is opened with the code it is about.
    if (one?.kind === 'simulation') this.simulation = one;
    const code = isCode(one) ? one : one?.kind === 'lesson' ? this.tree.beside(one, ['assembly', 'shader']) : null;
    if (code) this.code = code;
    const now: Component | null = this.code;
    const had = this.assembly?.id;
    const first = (kind: string) => this.tree.listed().find((each) => each.kind === kind) ?? null;
    this.assembly = now?.kind === 'assembly' ? now : (this.assembly ?? first('assembly'));
    this.shader = now?.kind === 'shader' ? now : (this.shader ?? first('shader'));
    this.code ??= this.assembly ?? this.shader;
    if (had !== this.assembly?.id || !this.states.length) this.read();
  }

  /** The lab of the code being worked on, where it has one: its lesson, and what an answer is. */
  get lab(): Lab | null {
    return this.tree.labOf(this.code);
  }
  /** What the registers of the assembly are for, where its lab says, and the one drawn over time. */
  get uses(): AssemblyLab['uses'] {
    const lab = this.tree.labOf(this.assembly);
    return lab?.kind === 'assembly' ? lab.uses : {};
  }
  get watch(): string {
    const lab = this.tree.labOf(this.assembly);
    if (lab?.kind === 'assembly') return lab.watch;
    // Else the one the program writes last before it ends, which is mostly what it was for.
    const last = this.program?.instructions.findLast((one) => one.rd);
    return REGISTERS[last?.rd ?? 5]!;
  }
  /** The lessons of the project in their order, and which is beside what is open. */
  get lessons(): Component[] {
    return this.tree.listed().filter((one) => one.kind === 'lesson');
  }
  get lesson(): Component | null {
    const chosen = this.tree.get(this.chosen);
    if (chosen?.kind === 'lesson') return chosen;
    for (let at = this.code; at; at = this.tree.get(at.in)) {
      const one = this.tree.beside(at, ['lesson']);
      if (one && at.in !== null) return one;
    }
    return null;
  }

  listen = (heard: () => void): (() => void) => {
    this.heard.add(heard);
    return () => this.heard.delete(heard);
  };

  tell(): void {
    for (const one of this.heard) one();
  }

  codeOf = (id: string): string => this.tree.words(id);

  get now(): Machine | null {
    return this.states[this.at] ?? null;
  }

  get before(): Machine | null {
    return this.states[this.at - 1] ?? null;
  }

  get steps(): number {
    return Math.max(0, this.states.length - 1);
  }

  /** Opens something of the project; what is not there changes nothing. A folder is no thing to look at. */
  open(id: string): void {
    const one = this.tree.get(id);
    if (!one || one.kind === 'folder') return;
    this.kept.write('moonforge.open', id);
    this.put(one);
    this.tell();
  }

  /** The lesson so many places on or back, with its code, held to the first and the last. */
  go(by: number): void {
    const all = this.lessons;
    const to = all[all.findIndex((one) => one.id === this.lesson?.id) + by];
    if (to) this.open(this.tree.beside(to, ['assembly', 'shader'])?.id ?? to.id);
  }

  write(id: string, code: string): void {
    this.tree.write(id, code);
    this.answer = null;
    this.pointed = null;
    if (id === this.assembly?.id) this.read();
    this.tell();
  }

  checkProgram(): void {
    const end = this.states.at(-1);
    const { lab } = this;
    this.answer = !this.program || !end ? { right: false, says: 'Mend what is marked in the code first, and then it can be run.' } : lab?.kind === 'assembly' ? lab.check(end) : null;
    this.tell();
  }

  point(at: { line: number; says: string } | null): void {
    this.pointed = at;
    this.tell();
  }

  said(answer: Answer): void {
    this.answer = answer;
    this.tell();
  }

  private read(): void {
    this.pause();
    const { program, problems } = assemble(this.assembly ? this.codeOf(this.assembly.id) : '');
    this.program = program;
    this.problems = problems;
    this.states = program ? runOf(program) : [];
    this.at = 0;
  }

  private seek(at: number): void {
    this.at = Math.max(0, Math.min(this.steps, Math.round(at)));
    this.pointed = null;
    this.tell();
  }

  private pause(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private tick = (): void => {
    this.timer = this.at + 1 < this.steps ? setTimeout(this.tick, 1000 / this.pace) : null;
    this.seek(this.at + 1);
  };

  /** The run as moonglass's play bar and its keys drive it. */
  readonly transport: TransportModel = {
    playing: () => this.timer !== null,
    play: (on) => {
      this.pause();
      if (on && this.steps) {
        if (this.at >= this.steps) this.at = 0;
        this.timer = setTimeout(this.tick, 1000 / this.pace);
      }
      this.tell();
    },
    step: () => {
      this.pause();
      this.seek(this.at + 1);
    },
    back: () => {
      this.pause();
      this.seek(this.at - 1);
    },
    speeds: [1, 4, 16],
    speed: () => this.pace / 2,
    setSpeed: (speed) => {
      this.pace = speed * 2;
      this.tell();
    },
    timeline: {
      from: () => 0,
      to: () => this.steps,
      at: () => this.at,
      step: 1,
      label: (at) => `Step ${Math.round(at)} of ${this.steps}`,
      seek: (at) => {
        this.pause();
        this.seek(at);
      },
    },
    listen: this.listen,
  };
}
