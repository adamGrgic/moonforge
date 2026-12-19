// What the bench holds and what may be done to it, with no page in it: which lab is open, the code of each as it was left,
// the run of the program, and where in it we are.

import type { CodeProblem } from '../../moonglass/src/core/code.ts';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { TransportModel } from '../../moonglass/src/core/transport.ts';
import type { Answer, AssemblyLab, Lab, ShaderLab } from './labs.ts';
import { LABS } from './labs.ts';
import type { Machine, Program } from './riscv.ts';
import { assemble, runOf } from './riscv.ts';

const isAssembly = (lab: Lab): lab is AssemblyLab => lab.kind === 'assembly';

export class Bench {
  lab: Lab = LABS[0]!;
  /** The assembly lab last open: what its code, registers and chart go on showing beside a shader. */
  assembly: AssemblyLab = LABS.find(isAssembly)!;
  readonly shader: ShaderLab = LABS.find((one): one is ShaderLab => one.kind === 'shader')!;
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
  private kept: Kept;

  constructor(kept: Kept) {
    this.kept = kept;
    this.enter(kept);
  }

  /** Another project: its lab, its code and its run in place of what was there. */
  enter(kept: Kept): void {
    this.kept = kept;
    this.lab = LABS.find((one) => one.id === kept.read('moonforge.lab')) ?? LABS[0]!;
    this.assembly = isAssembly(this.lab) ? this.lab : LABS.find(isAssembly)!;
    this.answer = null;
    this.pointed = null;
    this.shaderProblems = [];
    this.read();
    this.tell();
  }

  listen = (heard: () => void): (() => void) => {
    this.heard.add(heard);
    return () => this.heard.delete(heard);
  };

  tell(): void {
    for (const one of this.heard) one();
  }

  codeOf = (lab: Lab): string => this.kept.read(`moonforge.code.${lab.id}`) ?? lab.start;

  get now(): Machine | null {
    return this.states[this.at] ?? null;
  }

  get before(): Machine | null {
    return this.states[this.at - 1] ?? null;
  }

  get steps(): number {
    return Math.max(0, this.states.length - 1);
  }

  open(lab: Lab): void {
    this.lab = lab;
    this.answer = null;
    this.pointed = null;
    this.kept.write('moonforge.lab', lab.id);
    if (isAssembly(lab) && lab !== this.assembly) {
      this.assembly = lab;
      this.read();
    }
    this.tell();
  }

  /** The lab so many places on or back, held to the first and the last. */
  go(by: number): void {
    const to = LABS[LABS.indexOf(this.lab) + by];
    if (to) this.open(to);
  }

  write(lab: Lab, code: string): void {
    this.kept.write(`moonforge.code.${lab.id}`, code);
    this.answer = null;
    this.pointed = null;
    if (lab === this.assembly) this.read();
    this.tell();
  }

  /** Its code as it came. What was there is handed back, to be put back by whoever asks. */
  fresh(lab: Lab): string {
    const was = this.codeOf(lab);
    this.write(lab, lab.start);
    return was;
  }

  checkProgram(): void {
    const end = this.states.at(-1);
    this.answer = !this.program || !end ? { right: false, says: 'Mend what is marked in the code first, and then it can be run.' } : this.assembly.check(end);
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
    const { program, problems } = assemble(this.codeOf(this.assembly));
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
