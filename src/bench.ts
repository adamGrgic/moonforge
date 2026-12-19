// What the bench shows and what may be done to it, with no page in it: which components of the project are open, the run of the
// assembly among them and of the recipe, and where in each we are.

import type { CodeProblem } from '../../moonglass/src/core/code.ts';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { TransportModel } from '../../moonglass/src/core/transport.ts';
import type { Answer, AssemblyLab, Lab } from './labs.ts';
import type { Machine, Program } from './riscv.ts';
import { assemble, REGISTERS, runOf } from './riscv.ts';
import { Kitchen } from './engine/kitchen.ts';
import { Playhead, whichever } from './playhead.ts';
import type { Begins, Code, Component } from './tree.ts';
import { CODES, isCode, Tree } from './tree.ts';

export class Bench {
  /** The project that is open: all that is shown is something of it. */
  tree!: Tree;
  /** What was opened last, marked in the tree. */
  chosen: string | null = null;
  /** The code being worked on, and the file of each kind shown last. */
  code: Component | null = null;
  readonly shown: Record<Code, Component | null> = { assembly: null, shader: null, recipe: null };
  simulation: Component | null = null;
  program: Program | null = null;
  problems: CodeProblem[] = [];
  shaderProblems: CodeProblem[] = [];
  /** Every state of the run, from its beginning to its end. */
  states: Machine[] = [];
  answer: Answer | null = null;
  /** A line somebody points at in the code being worked on, with a few words: until the code or the step is another. */
  pointed: { line: number; says: string } | null = null;
  private readonly heard = new Set<() => void>();
  private kept!: Kept;
  private unheard = () => {};

  /** Where in the assembly's run we are, and the recipe with its own. */
  private readonly play = new Playhead(() => this.steps, (sought) => (sought && (this.pointed = null), this.tell()), (heard) => this.listen(heard));
  readonly kitchen: Kitchen;
  private cooked: string | null = null;

  constructor(kept: Kept, begins?: Begins, kitchen?: () => Worker) {
    this.kitchen = new Kitchen(() => this.tell(), (heard) => this.listen(heard), kitchen);
    this.enter(kept, begins);
  }

  get assembly(): Component | null {
    return this.shown.assembly;
  }
  get shader(): Component | null {
    return this.shown.shader;
  }
  get recipe(): Component | null {
    return this.shown.recipe;
  }
  get at(): number {
    return this.play.at;
  }

  /** Another project: its tree, and what was open in it. */
  enter(kept: Kept, begins?: Begins): void {
    this.unheard();
    this.kept = kept;
    this.tree = new Tree(kept, begins);
    this.unheard = this.tree.listen(() => this.changed());
    this.code = this.simulation = null;
    for (const kind of CODES) this.shown[kind] = null;
    this.cooked = null;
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
    for (const kind of CODES) this.shown[kind] = still(this.shown[kind]) ?? this.first(kind);
    this.code = still(this.code) ?? this.tree.get(CODES.map((kind) => this.shown[kind]?.id).find(Boolean) ?? null);
    this.simulation = still(this.simulation);
    if (!this.tree.get(this.chosen)) this.chosen = this.code?.id ?? null;
    if (had !== this.assembly?.id) this.read();
    this.cook();
    this.tell();
  }

  private first = (kind: Code): Component | null => this.tree.listed().find((each) => each.kind === kind) ?? null;

  private put(one: Component | null): void {
    this.chosen = one?.id ?? null;
    this.answer = null;
    this.pointed = null;
    // A lesson is opened with the code it is about.
    if (one?.kind === 'simulation') this.simulation = one;
    const code = isCode(one) ? one : one?.kind === 'lesson' ? this.tree.beside(one, CODES) : null;
    const had = this.assembly?.id;
    if (isCode(code)) {
      this.code = code;
      this.shown[code.kind] = code;
    }
    for (const kind of CODES) this.shown[kind] ??= this.first(kind);
    this.code ??= this.assembly ?? this.shader ?? this.recipe;
    if (had !== this.assembly?.id || !this.states.length) this.read();
    this.cook();
  }

  /** The recipe is carried out as it is now, also for a shader that reads its picture. */
  private cook(): void {
    if (!this.recipe) return;
    this.kitchen.cook(this.codeOf(this.recipe.id), this.recipe.id !== this.cooked);
    this.cooked = this.recipe.id;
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
    if (to) this.open(this.tree.beside(to, CODES)?.id ?? to.id);
  }

  write(id: string, code: string): void {
    this.tree.write(id, code);
    this.answer = null;
    this.pointed = null;
    if (id === this.assembly?.id) this.read();
    if (id === this.recipe?.id) this.cook();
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
    this.play.pause();
    const { program, problems } = assemble(this.assembly ? this.codeOf(this.assembly.id) : '');
    this.program = program;
    this.problems = problems;
    this.states = program ? runOf(program) : [];
    this.play.at = 0;
  }

  /** The assembly's run as moonglass's play bar drives it, and the recipe's; and for the keys, that of the code worked on. */
  readonly transport: TransportModel = this.play.transport;
  readonly run: TransportModel = whichever(() => (this.code?.kind === 'recipe' ? this.kitchen.play : this.play).transport);
}
