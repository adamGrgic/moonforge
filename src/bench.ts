// What the bench shows and what may be done to it, with no page in it: which components of the project are open, the run of the
// assembly among them and of the recipe, and where in each we are.

import type { CodeProblem } from '../../moonglass/src/core/code.ts';
import type { LessonAt, TookPlace } from './before.ts';
import { tookPlaceOf } from './before.ts';
import { bothIn } from './revision.ts';
import type { Shared } from './shared.ts';
import { draftOf, draftsIn, swapped, withDraft } from './shared.ts';
import type { TransportModel } from '../../moonglass/src/core/transport.ts';
import type { Answer, AssemblyLab, Lab } from './labs.ts';
import type { Machine, Program } from './riscv.ts';
import { assemble, REGISTERS, runOf } from './riscv.ts';
import type { Artifact } from './artifacts.ts';
import { artifactsOf } from './artifacts.ts';
import { Kitchen } from './engine/kitchen.ts';
import type { HallFile, Roles } from './hall/file.ts';
import type { Bound, By, Measured } from './hall/measured.ts';
import { boundTo, givenFor, handedOver, measuredOf, standingOf } from './hall/measured.ts';
import { named, namesUsed } from './hall/named.ts';
import { Playhead, whichever } from './playhead.ts';
import type { Folder } from './notebook.ts';
import { piecesOf } from './notebook.ts';
import type { Back, Judged } from './steps.ts';
import { allRight, carried, judgedOf, ownStart, stepAfter, stepBefore, waitingOf } from './steps.ts';
import { hintsOpened, isHints, markRight, noteHints, RIGHT, rightIn } from './progress.ts';
import type { Run } from './runs.ts';
import type { Came } from './program.ts';
import { endingOf, prepared, readOutput } from './program.ts';
import { Programs } from './programs.ts';
import { Runs } from './runs.ts';
import type { Begins, Code, Component } from './tree.ts';
import type { Differs } from './updates.ts';
import { CODES, isCode, isOwn, Tree } from './tree.ts';
import type { Writing } from './writing.ts';
import { lineOf, writingsIn } from './writing.ts';

const WHERE = 'moonforge.where';
/** Whether it is seen by itself, over the file that is worked on: a simulation, or an output that was kept. */
const isAlone = (one: Component): boolean => one.kind === 'simulation' || one.kind === 'artifact';
/** The file that was worked on as `WHERE` was last said; null where it says none. */
function underIn(said: string | null): string | null {
  try {
    const { code } = JSON.parse(said ?? '') as { code?: unknown };
    return typeof code === 'string' ? code : null;
  } catch {
    return null;
  }
}
/** Said under a cell whose code was changed while its Check my answer ran: what it found is of other code, and is thrown away. */
export const CHECK_CHANGED = 'The code was changed while it was checked. Check it again.';
/** Said under a shader whose check ran while another cell was opened: the picture looked at may not be of its code, and is thrown away. */
export const CHECK_LEFT = 'Another cell was opened while this was checked. Check it again.';
/** Said under a cell where what its lesson works on, or what looks at its answer, became another while its check ran. */
export const DATA_CHANGED = 'What this lesson works on was changed while it was checked. Check it again.';
export const TESTS_CHANGED = 'What looks at the answer was changed while it was checked. Check it again.';
const THROWN: readonly string[] = [CHECK_CHANGED, CHECK_LEFT, DATA_CHANGED, TESTS_CHANGED];
/** What an answer is called before what it says. A verdict thrown away judged nothing: it reads as its sentence alone. */
export const verdictOf = (answer: Answer): 'That is it.' | 'Not yet.' | null => (THROWN.includes(answer.says) ? null : answer.right ? 'That is it.' : 'Not yet.');
/** All that an answer says, in a line, for whoever is told it in words. */
export const saidOf = ({ says, besides }: Answer): string => (besides ? `${says} ${besides}` : says);

/** What came of a write, and the text that is there now: what was written, with what was written since in other places where there was
 *  some; or where it was refused, what was there. */
export interface Wrote {
  written: boolean;
  text: string;
}

/** The lesson a part is, where it is one: the one lesson at its top, as Assembly's first lessons are, whose files stand beside it. */
const wholeOf = (tree: Tree): Component | null => {
  const top = tree.children(null).filter((one) => one.kind === 'lesson' && !isOwn(one));
  return top.length === 1 ? top[0]! : null;
};
/** The folder something of a part is in, as it is read as a notebook. */
function folderOf(tree: Tree, one: Component | null): Folder {
  if (isOwn(one)) return { folder: null, lesson: one, files: [] };
  const folder = one ? tree.get(one.in) : null;
  const all = folder ? tree.children(folder.id) : one && one.in === null && wholeOf(tree) ? tree.children(null) : one ? [one] : [];
  return { folder, lesson: all.find((each) => each.kind === 'lesson' && !isOwn(each)) ?? null, files: all.filter(isCode) };
}
/** The files that are cells of a lesson on its page, whether it is open or not. Of two lessons in one folder they are the first one's. */
export const filesOf = (tree: Tree, lesson: Component): Folder['files'] => {
  const folder = folderOf(tree, lesson);
  return folder.lesson?.id === lesson.id ? folder.files : [];
};
/** Whether a file is a cell of a lesson, by the same rule; the files beside it in its folder are if it is. */
export const isCell = (tree: Tree, file: Component): boolean => folderOf(tree, file).lesson !== null;
/** Whether something is the words of a lesson to read, as it ships. One of their own in its folder is not. */
const isToRead = (tree: Tree, one: Component | null): boolean => one?.kind === 'lesson' && one.lab !== undefined && !isOwn(one) && tree.labOf(one)?.kind === 'lesson';
/** What is said where somebody asks to check a lesson to read. */
export const TO_READ = 'This lesson is one to read: there is nothing in it to check.';
/** What the column beside a lesson says where no piece of it is in focus: nothing for one to read, whose gadgets play in it. */
export const besideNone = (bench: Pick<Bench, 'toRead'>): string | null => (bench.toRead ? null : 'Nothing in this lesson runs. What a piece of code comes to is shown here, beside it.');
/** The lab a file is itself, where it is one: a step's own, and not that of the lesson it stands in. */
const labFor = (tree: Tree, file: string): Lab | null => {
  const one = tree.get(file);
  return one?.lab ? tree.labOf(one) : null;
};
/** Whether a step goes on from the one above, as its course says. */
const goesOn = (tree: Tree, file: string): boolean => labFor(tree, file)?.on === true;
/** The steps of a lesson, each a cell with a file of its own that a Check my answer judges, in their order. */
function judgedIn(tree: Tree, { lesson, files }: Folder): Judged[] {
  if (!lesson) return [];
  const pieces = piecesOf(tree.words(lesson.id), files.map(({ id, kind, name }) => ({ id, kind: kind as Code, name, text: tree.words(id) })));
  return judgedOf(pieces, (file) => labFor(tree, file), tree.labOf(lesson));
}
/** What a step that goes on begins as: the learner's own code in the one above, as it is now, with its own after it. */
const begunFrom = (tree: Tree, file: string, above: string): string => carried(tree.words(above), ownStart(labFor(tree, file)?.start ?? '', labFor(tree, above)?.answer));

export class Bench {
  /** The project that is open: all that is shown is something of it. */
  tree!: Tree;
  /** What was opened last, marked in the tree. */
  chosen: string | null = null;
  /** The code being worked on, and the file of each kind shown last. */
  code: Component | null = null;
  readonly shown: Record<Code, Component | null> = { assembly: null, shader: null, recipe: null, program: null };
  simulation: Component | null = null;
  /** The runs there have been of each file, and the one that is compared with what there is now. */
  runs!: Runs;
  private compared: { file: string; at: number } | null = null;
  private readonly settles: number;
  private settling: ReturnType<typeof setTimeout> | undefined;
  /** The artifact somebody chose to see. */
  private seen: string | null = null;
  /** The output that was chosen last, marked in the tree; null once something else is. */
  chosenOutput: string | null = null;
  program: Program | null = null;
  problems: CodeProblem[] = [];
  shaderProblems: CodeProblem[] = [];
  /** Every state of the run, from its beginning to its end. */
  states: Machine[] = [];
  answer: Answer | null = null;
  /** What checking said last of each file, while it is not written again: each step of a lesson shows its own under it. */
  readonly answers = new Map<string, Answer>();
  /** That a text was refused, in a sentence, until something else is opened or an answer is asked for. */
  refusal: string | null = null;
  /** The file or lesson that text was of. */
  refusalOf: string | null = null;
  /** The file or lesson whose drafts are looked at, beside what is there now. */
  looked: string | null = null;
  /** A line somebody points at in the code being worked on, with a few words: until the code or the step is another. */
  pointed: { line: number; says: string } | null = null;
  private readonly heard = new Set<() => void>();
  private kept!: Shared;
  /** A window of one panel goes wherever the others go; any other hears what was written and stays with the file it has open. */
  private readonly follows: boolean;
  /** The code somebody opened, by itself or with its lesson: `code` may also be one that only took the place of another. */
  private sought: string | null = null;
  /** The file or the lesson of the box that has the keyboard, by its id: said by whoever draws the boxes (main.tsx). */
  writes: () => string | null = () => null;
  /** Told what was open here, or written in, and is gone from this part by another window's doing, before anything takes its place; and what
   *  is to be opened again once it is back. Never of what goes by this window, nor in a window of one panel (lost.ts). */
  onGone: (gone: readonly Component[], at: string | null) => void = () => {};
  /** Told the code of a file another window wrote, for what is not drawn from the bench. */
  onWritten: (id: string, text: string) => void = () => {};
  /** A file run by the person (its ▶ or Ctrl+Enter): what it makes is drawn now, from the code as it is; done once it is drawn. */
  onRun: (id: string) => Promise<void> | void = () => {};
  /** The shaders written since they were last drawn: their picture is the last one run until they are drawn again. */
  readonly stale = new Set<string>();
  /** The shader that was drawn last, and the text it was drawn from: its picture stands while a code that cannot be drawn is tried. */
  private drawn: { id: string; code: string } | null = null;
  /** The shader that is open was tried from this code, whoever had it tried. Where nothing could be drawn of it, the last picture stays. A
   *  picture of this shader is old where its text is another than the one drawn, also where it was written since, or could not be drawn. */
  tried(code: string, problems: readonly CodeProblem[]): void {
    const id = this.shader?.id;
    if (id === undefined) return;
    const isDrawn = !problems.length && code.trim() !== '';
    if (isDrawn) this.drawn = { id, code };
    if (this.drawn?.id !== id) return;
    const now = this.codeOf(id);
    if (now === this.drawn.code && (isDrawn || now !== code)) this.stale.delete(id);
    else this.stale.add(id);
  }
  /** A shader was written, and is not drawn by that: it is changed where its text is another than the one drawn. True where it is back to
   *  that one, by Undo or by hand: its picture is of what is written again, and nothing is wrong in it. */
  shaderWritten(id: string): boolean {
    if (id !== this.shader?.id) return false;
    const isBack = this.drawn?.id === id && this.drawn.code === this.codeOf(id);
    if (isBack !== this.stale.has(id)) return false;
    if (isBack) {
      this.stale.delete(id);
      this.shaderProblems = [];
    } else this.stale.add(id);
    this.tell();
    return isBack;
  }
  private unheard = () => {};
  private asksDone: () => boolean = () => false;
  /** Whether the lesson that is open is among those done, which are kept for the whole app: said by whoever reads them (pageindex.ts). It
   *  is said after a lesson is open, whose steps begin by it then. */
  get isDone(): () => boolean {
    return this.asksDone;
  }
  set isDone(asks: () => boolean) {
    this.asksDone = asks;
    this.beginSteps();
  }
  /** Where a lesson stands that is not in the part that is open: said by whoever has all the parts (main.tsx). */
  lessonAt: LessonAt = () => null;

  /** Where in the assembly's run we are, and the recipe with its own. */
  private readonly play = new Playhead(() => this.steps, (sought) => this.moved(sought), (heard) => this.listen(heard));
  readonly kitchen: Kitchen;
  /** The programs of the project, and what came of each. */
  readonly programs = new Programs(() => this.tell(), (heard) => this.listen(heard));
  private cooked: string | null = null;

  /** `ships` where the part is one that comes with the app or a package, whose newer versions are merged with what is there. */
  constructor(kept: Shared, begins?: Begins, { follows = false, kitchen, settles = 1200, ships = false }: { follows?: boolean; kitchen?: () => Worker; settles?: number; ships?: boolean } = {}) {
    this.follows = follows;
    this.settles = settles;
    this.kitchen = new Kitchen(() => this.tell(), (heard) => this.listen(heard), kitchen, () => this.sayWhere());
    this.kitchen.onDone = () => this.settle();
    this.enter(kept, begins, ships);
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
  get source(): Component | null {
    return this.shown.program;
  }
  get at(): number {
    return this.play.at;
  }

  /** Another project: its tree, and what was open in it. */
  enter(kept: Shared, begins?: Begins, ships = false): void {
    this.unheard();
    this.kept = kept;
    clearTimeout(this.settling);
    this.tree = new Tree(kept, begins, ships);
    this.runs = new Runs(kept);
    this.programs.enter(kept);
    this.compared = null;
    this.answers.clear();
    this.checks.clear();
    this.refusal = this.refusalOf = this.looked = null;
    const all = [this.tree.listen(() => this.changed()), kept.listen?.((key, value) => this.came(key, value)), kept.refused?.((key) => this.wasRefused(key.slice('moonforge.code.'.length)))];
    this.unheard = () => all.forEach((one) => one?.());
    this.code = this.simulation = this.sought = null;
    for (const kind of CODES) this.shown[kind] = null;
    this.cooked = null;
    this.shaderProblems = [];
    // Before there was a tree, the lab that was open was kept, whose code has the same id.
    const was = this.tree.get(kept.read('moonforge.open') ?? kept.read('moonforge.lab'));
    // What is seen by itself was opened over a file, which is open behind it still.
    const under = was && isAlone(was) ? this.tree.get(underIn(kept.read(WHERE))) : null;
    if (isCode(under)) this.code = this.shown[under.kind] = under;
    this.put(was && was.kind !== 'folder' ? was : (this.tree.listed().find((one) => isCode(one) || isToRead(this.tree, one)) ?? null));
    this.beginSteps();
    if (this.follows) this.goWhere(kept.read(WHERE));
    this.tell();
  }

  private moved(sought: boolean): void {
    if (sought) {
      this.pointed = null;
      this.sayWhere();
    }
    this.tell();
  }
  /** Where in each run we are, for the other windows, and the file worked on, for the next time: said as the person goes there, and not as
   *  a run begins. */
  private sayWhere(): void {
    this.kept.write(WHERE, JSON.stringify({ assembly: [this.assembly?.id, this.at], recipe: [this.recipe?.id, this.kitchen.play.at], seen: this.seen, code: this.code?.id }));
  }
  private goWhere(said: string | null): void {
    try {
      const { assembly, recipe, seen } = JSON.parse(said ?? '') as { assembly: [string?, number?]; recipe: [string?, number?]; seen?: string | null };
      if (this.follows) this.seen = seen ?? null;
      if (assembly[0] && assembly[0] === this.assembly?.id) {
        this.play.pause();
        this.play.at = Math.max(0, Math.min(this.steps, Number(assembly[1]) || 0));
      }
      if (recipe[0] && recipe[0] === this.recipe?.id) this.kitchen.follow(Number(recipe[1]) || 0);
    } catch {
      /* nothing said yet */
    }
  }

  /** Something of this project that another window wrote. */
  private came(key: string, value: string): void {
    const code = /^moonforge\.code\.(.+)$/.exec(key)?.[1];
    if (code) {
      if (code === this.assembly?.id) {
        const { at } = this;
        this.read();
        this.play.at = Math.min(at, this.steps);
      }
      if (code === this.recipe?.id) this.cook();
      this.onWritten(code, value);
    } else if (key.startsWith('moonforge.runs.')) this.runs.again(key.slice('moonforge.runs.'.length));
    else if (key === 'moonforge.tree' || key === 'moonforge.taken') return this.treeCame();
    else if (key === WHERE) this.goWhere(value);
    else if (key === 'moonforge.open' && this.follows) this.put(this.tree.get(value));
    else if (!key.startsWith('moonforge.draft.') && !isHints(key)) return;
    this.tell();
  }

  /** Another window changed the tree. */
  private treeCame(): void {
    const gone = this.follows ? [] : this.tree.goneFrom(this.opened);
    const written = this.writes();
    if (gone.length) this.onGone(gone, gone.some((one) => one.id === written) ? written : this.chosen);
    this.tree.again();
  }
  /** What somebody has open here: what they write in, what was opened last, its code or the file a simulation was opened over, and the
   *  lesson on whose page that is. What is only the first of its kind is not among them. */
  private get opened(): Component[] {
    const chosen = this.tree.get(this.chosen);
    const code = this.code?.id === this.sought ? this.code : null;
    const seen = chosen && (isCode(chosen) || chosen.kind === 'lesson') ? chosen : code;
    const all = [this.tree.get(this.writes()), chosen, code, seen && folderOf(this.tree, seen).lesson];
    return all.filter((one, at): one is Component => !!one && all.findIndex((each) => each?.id === one.id) === at);
  }

  /** The tree is another: what was shown and is gone gives way to the next there is. */
  private changed(): void {
    const still = (one: Component | null) => (one ? this.tree.get(one.id) : null);
    const had = this.assembly?.id;
    const of = this.code?.id;
    for (const kind of CODES) this.shown[kind] = still(this.shown[kind]) ?? this.first(kind);
    this.code = still(this.code) ?? this.tree.get(CODES.map((kind) => this.shown[kind]?.id).find(Boolean) ?? null);
    // An answer goes with its file: by what is right of one that was moved or deleted, the lesson open now would be marked done.
    if (this.code?.id !== of) this.shows(null);
    this.simulation = still(this.simulation);
    if (!this.tree.get(this.chosen)) this.chosen = this.code?.id ?? null;
    this.programs.look(this.source?.id ?? '', this.source?.name);
    if (had !== this.assembly?.id) this.read();
    this.cook();
    this.tell();
  }

  private first = (kind: Code): Component | null => this.tree.listed().find((each) => each.kind === kind) ?? null;

  private put(one: Component | null): void {
    this.chosen = one?.id ?? null;
    this.chosenOutput = null;
    this.answer = null;
    this.refusal = null;
    this.pointed = null;
    // A lesson is opened with the code it is about.
    if (one?.kind === 'simulation') this.simulation = one;
    if (one?.kind === 'simulation' || one?.kind === 'artifact') this.seen = one.id;
    const code = isCode(one) ? one : one?.kind === 'lesson' && !isOwn(one) ? this.tree.beside(one, CODES) : null;
    const had = this.assembly?.id;
    if (isCode(code)) {
      this.code = code;
      this.shown[code.kind] = code;
    }
    // Over a lesson with no code of its own, the code opened before is not what is looked at any more; behind a simulation it is there.
    if (isCode(code) || one?.kind === 'lesson') this.sought = code?.id ?? null;
    for (const kind of CODES) this.shown[kind] ??= this.first(kind);
    this.code ??= this.assembly ?? this.shader ?? this.recipe ?? this.source;
    // A lesson that came since it was last taken is new until it is opened.
    if (!this.follows) this.tree.seen(this.tree.lessonOf(one) ?? this.tree.lessonOf(this.code));
    this.programs.look(this.source?.id ?? '', this.source?.name);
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
  /** The folder of what is open, as it is read as a notebook. */
  get folder(): Folder {
    const chosen = this.tree.get(this.chosen);
    return folderOf(this.tree, chosen && (isCode(chosen) || chosen.kind === 'lesson') ? chosen : (this.code ?? this.lessons[0] ?? null));
  }
  /** Whether the lesson that is open is one to read, with nothing in it to write or check (docs/decisions/0047). */
  get toRead(): boolean {
    const { lesson } = this.folder;
    return isToRead(this.tree, lesson);
  }
  get lesson(): Component | null {
    const chosen = this.tree.get(this.chosen);
    if (chosen?.kind === 'lesson') return chosen;
    for (let at = this.code; at; at = this.tree.get(at.in)) {
      const one = this.tree.beside(at, ['lesson']);
      if (one && (at.in !== null || one === wholeOf(this.tree))) return one;
    }
    return null;
  }

  /** The artifact that is seen: the one chosen; once another file is worked on, the same kind of output of that, or its first. */
  get artifact(): Artifact | null {
    const all = artifactsOf(this);
    const had = all.find((one) => one.id === this.seen);
    if (had && (!had.what || had.of?.id === this.code?.id)) return had;
    const own = all.filter((one) => one.what && one.of?.id === this.code?.id);
    return own.find((one) => one.type === had?.type) ?? own[0] ?? all[0] ?? null;
  }
  /** Sees one: an output with the file it is of, since what is run is what is open; or one that is kept, with nothing else changed. */
  see(id: string): void {
    const one = artifactsOf(this).find((each) => each.id === id);
    if (!one) return;
    this.open(one.what ? one.of!.id : one.id);
    this.seen = id;
    this.chosenOutput = one.what ? id : null;
    this.sayWhere();
    this.tell();
  }

  /** What a file comes to now, as a run: with its times, where it is the recipe that has just been carried out. */
  private runOfNow(id: string): Omit<Run, 'at'> {
    const code = this.codeOf(id);
    const { kitchen } = this;
    if (id !== this.recipe?.id || !kitchen.doneWith(code) || !kitchen.done.length) return { code };
    return { code, took: kitchen.done.map((one) => Number(one.took.toFixed(2))), ...(kitchen.engine ? { engine: kitchen.engine } : {}) };
  }

  /** Notes the run of the file that is open, once it has been left alone for a moment and where it worked. */
  private settle(): void {
    clearTimeout(this.settling);
    const { code } = this;
    if (!code || this.follows) return;
    this.settling = setTimeout(() => {
      if (this.code?.id !== code.id) return;
      const text = this.codeOf(code.id);
      const before = this.runs.of(code.id);
      if (code.kind === 'recipe') {
        if (!this.kitchen.doneWith(text) || this.kitchen.problems.length) return;
        this.runs.note(code.id, this.runOfNow(code.id));
        // A program is run when somebody says so, and that is what is noted.
      } else if (code.kind === 'program') return;
      else if (code.kind === 'shader' ? this.shaderProblems.length : !this.program) return;
      else this.runs.note(code.id, { code: text });
      if (this.runs.of(code.id) !== before) this.tell();
    }, this.settles);
  }
  /** The run that is compared with what the file that is open comes to now. */
  get earlier(): Run | null {
    return this.compared && this.compared.file === this.code?.id ? (this.runs.of(this.compared.file).find((one) => one.at === this.compared!.at) ?? null) : null;
  }
  compare(at: number | null): void {
    this.compared = at === null || !this.code ? null : { file: this.code.id, at };
    this.tell();
  }

  /** Sees a kept one with the file it is of open, to be looked at beside what that comes to now. */
  beside(id: string): void {
    const one = artifactsOf(this).find((each) => each.id === id);
    if (!one?.of) return;
    this.open(one.of.id);
    this.see(id);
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
    if (isAlone(one)) this.sayWhere();
    this.beginSteps();
    this.tell();
  }

  /** The lessons that Next, Back and "3 of 12" go by: one that ships no longer is passed over. */
  get series(): Component[] {
    return this.lessons.filter((one) => !this.tree.isGone(one));
  }
  /** The lesson so many places on or back from the one that is open; null where there is none. From one that ships no longer it is the
   *  nearest that does, on or back from where the old one stands. */
  onTo(by: number): Component | null {
    const open = this.lesson?.id;
    const all = this.lessons.filter((one) => one.id === open || !this.tree.isGone(one));
    return all[all.findIndex((one) => one.id === open) + by] ?? null;
  }
  /** Opens that one, with its code. */
  go(by: number): void {
    const to = this.onTo(by);
    if (to) this.open((!isOwn(to) && this.tree.beside(to, CODES)?.id) || to.id);
  }

  /**
   * Writes the text of a file or a lesson. `from` is the text it was made from, for whoever held one while others may have written; where
   * none is said, it is the one that is there. Where that is another by now, a person's is put together with it if the two changed
   * different places, and is else refused and kept as a draft. An agent's is refused, and is the agent's to write again.
   */
  write(id: string, code: string, from = this.codeOf(id), by: 'person' | 'agent' = 'person'): Wrote {
    const there = this.codeOf(id);
    if (from !== there && code !== there) {
      const both = by === 'agent' ? null : bothIn(from, code, there);
      if (both === null) {
        if (by === 'person') {
          this.draft(id, code);
          this.wasRefused(id);
        }
        return { written: false, text: there };
      }
      code = both;
    }
    const one = this.tree.get(id);
    // What there was before the first change is the first run there is to go back to.
    if (isCode(one) && !this.runs.of(id).length && code !== this.codeOf(id)) this.runs.note(id, this.runOfNow(id));
    this.tree.write(id, code);
    if (isCode(one)) this.settle();
    this.answer = null;
    this.answers.delete(id);
    this.pointed = null;
    if (id === this.assembly?.id) this.read();
    if (id === this.recipe?.id) this.cook();
    this.tell();
    return { written: true, text: code };
  }
  /** Takes one change out of a text, that from `was` to `wrote`, and leaves what was written since. Where that is in the same place the
   *  two cannot be told apart: nothing is taken out, and what was there before the change is kept as a draft. */
  takeBack(id: string, was: string, wrote: string): Wrote {
    const there = this.codeOf(id);
    const without = bothIn(wrote, was, there);
    if (without !== null) return this.write(id, without);
    this.draft(id, was);
    this.wasRefused(id, 'was changed since in the same place, so Undo took nothing out. The text from before that change is kept beside it.');
    return { written: false, text: there };
  }
  /** The texts of a file or a lesson that were refused, the last one last. */
  draftsOf = (id: string): string[] => draftsIn(this.kept.read(draftOf(`moonforge.code.${id}`)));
  /** The words being written in a lesson that are not in it yet, the last one last. */
  writingsOf = (id: string): Writing[] => writingsIn(this.kept.read(draftOf(`moonforge.code.${id}`)));
  /** Words as they are being written, in the place of what was kept of them before: `was` null for the first of them, `now` null once they
   *  are in the lesson or thrown away. Answers how to put back what was kept, in the part it was kept in. */
  keepWriting = (id: string, was: Writing | null, now: Writing | null): (() => void) => this.redraft(id, was && lineOf(was), now && lineOf(now));
  /** Throws a draft away, and answers how to have it again. */
  throwDraft = (id: string, text: string): (() => void) => this.redraft(id, JSON.stringify(text), null);
  /** One line of the drafts of a text in the place of another; answers how to put the other back. */
  private redraft(id: string, was: string | null, now: string | null): () => void {
    const { kept } = this;
    const key = draftOf(`moonforge.code.${id}`);
    const swap = (one: string | null, other: string | null) => {
      const said = kept.read(key);
      const next = swapped(said, one, other);
      if (next !== (said ?? '')) kept.write(key, next);
      // The last draft gone, nothing more is said of the text, and nothing of it looked at.
      if (kept === this.kept && !draftsIn(next).length) {
        if (this.looked === id) this.looked = null;
        if (this.refusalOf === id) this.refusal = this.refusalOf = null;
      }
      this.tell();
    };
    swap(was, now);
    return () => swap(now, was);
  }
  /** Puts a draft in the place of the text it was compared with, `over`; what was written elsewhere since then is kept as in any write.
   *  Answers how to take it out again, a draft as it was; null where it was refused, and is a draft still. */
  putDraft(id: string, text: string, over: string): (() => void) | null {
    const was = this.codeOf(id);
    const put = this.write(id, text, over);
    if (!put.written) return null;
    this.onWritten(id, put.text);
    const back = this.throwDraft(id, text);
    return () => {
      if (!this.tree.get(id)) return;
      const taken = this.takeBack(id, was, put.text);
      if (!taken.written) return;
      this.onWritten(id, taken.text);
      back();
    };
  }
  /** Looks at the drafts of a file or a lesson; null puts them away. */
  look(id: string | null): void {
    if (id !== null && !this.tree.get(id)) return;
    this.looked = id;
    this.tell();
  }
  /** What a file or a lesson is called where it is spoken of. */
  nameOf(id: string): string {
    const one = this.tree.get(id);
    return one ? (one.kind === 'lesson' ? this.tree.titleOf(one) : one.name) : 'A text';
  }
  private draft(id: string, text: string): void {
    const key = draftOf(`moonforge.code.${id}`);
    this.kept.write(key, withDraft(this.kept.read(key), text));
  }
  private wasRefused(id: string, says = 'was changed elsewhere while you wrote, in the same place. The newer text stands, and yours is kept beside it.'): void {
    this.refusal = `${this.nameOf(id)} ${says}`;
    this.refusalOf = id;
    this.tell();
  }

  /** What both the person and a newer version changed of the lesson that is open, each as it has it. */
  get update(): Differs[] {
    return this.tree.update(this.tree.lessonOf(this.lesson));
  }
  /** Whether the lesson that is open ships no longer, and is kept for what was changed in it, also where it was moved to another part. */
  get gone(): boolean {
    const { lesson } = this;
    return !!lesson && (this.tree.markOf(this.tree.get(lesson.in) ?? lesson) === 'gone' || this.tree.intoOf(lesson) !== null);
  }
  /** The lesson that took the place of the one that is open, where that ships no longer, in whichever part it stands. */
  get tookPlace(): TookPlace | null {
    return this.lesson && tookPlaceOf(this.tree, this.lesson, this.lessonAt);
  }
  /** Settles the update of the lesson that is open: theirs, the newer version, taken, or the person's kept. What each file had, the
   *  lesson's and each step's, is noted as a run first. Answers Undo, which takes out what settling changed of this lesson and nothing
   *  else: each text it wrote goes back as one change (`takeBack`), so that what was typed since stays, and the update is there again. */
  settleUpdate(take: boolean): (() => void) | null {
    const lesson = this.tree.lessonOf(this.lesson);
    if (lesson === null) return null;
    const file = this.tree.fileOf(lesson);
    const wrote: [string, string, string][] = [];
    for (const one of take ? this.update : []) {
      const id = one.field === 'code' ? (one.step ?? file?.id) : undefined;
      const was = id && this.codeOf(id);
      if (id && was !== one.theirs && this.write(id, one.theirs).written) wrote.push([id, was!, one.theirs]);
    }
    const settled = this.tree.settle(lesson, take);
    wrote.push(...settled.wrote);
    // What is not drawn from the bench, a shader's picture, is told, as of any text that was put in.
    for (const [id] of wrote) this.onWritten(id, this.codeOf(id));
    this.answer = null;
    this.tell();
    return () => {
      settled.back();
      for (const [id, was, made] of [...wrote].reverse()) if (this.tree.get(id) && this.takeBack(id, was, made).written) this.onWritten(id, this.codeOf(id));
      this.answer = null;
      if (this.assembly) this.read();
      if (this.recipe) this.cook();
      this.tell();
    };
  }

  checkProgram(): void {
    const end = this.states.at(-1);
    const { lab } = this;
    this.noted(!this.program || !end ? { right: false, says: 'Mend what is marked in the code first, and then it can be run.' } : lab?.kind === 'assembly' ? lab.check(end) : null);
    this.tell();
  }

  /** The factory whose cars and orders a lesson works on, where one is here (docs/factory.md). */
  factory: HallFile | null = null;
  /** The roles of that factory: which steps act, and so hand a result over. */
  roles: Roles | null = null;
  /** Told as a lesson of the factory is run: whoever runs one before they chose a factory works on the one that ships, and has it. */
  onHall: () => void = () => {};
  /** Whether what is open is a lesson of the factory, whose words may use its names. */
  private isOfHall(one: Component | null): boolean {
    const lab = this.tree.labOf(one);
    return lab?.kind === 'program' && !!lab.hall;
  }
  /** The words of a lesson as they are shown: with the factory's own names where it says them by braces. What is written stays as it is.
   *  `plain`, for a line that is no Markdown. */
  inWords(text: string, lesson = this.lesson, plain = false): string {
    return this.factory && this.roles && this.isOfHall(lesson) ? named(text, this.factory, this.roles, plain) : text;
  }
  /** The names the words of a lesson use by braces, each with what it stands for here. */
  namesIn(text: string, lesson = this.lesson): [string, string][] {
    return this.factory && this.roles && this.isOfHall(lesson) ? namesUsed(text, this.factory, this.roles) : [];
  }
  /** The checks that ended and are not said yet, by their file: what each was of as it began, who asked for it, and what it handed over. */
  private readonly checks = new Map<string, { of: Bound; by: By; printed: string[] }>();
  private by: By = 'person';
  /** Does something as the agent: a check that begins in it, before it answers, is one the agent asked for. */
  asAgent<T>(does: () => T): T {
    const was = this.by;
    this.by = 'agent';
    try {
      return does();
    } finally {
      this.by = was;
    }
  }
  /** Runs the program that is open, and answers what came of it; `checked` with what looks at its lesson's answer after it. */
  async runProgram(checked = false): Promise<Came | null> {
    const { source } = this;
    if (!source) return null;
    const { runs } = this;
    const code = this.codeOf(source.id);
    const came = await this.runFile(source, checked);
    if (came && came.exit === 0) runs.note(source.id, { code });
    return came;
  }
  /** Stops the program that is open, or, where that does not run, whichever runs in the page. Why not, in a sentence, where none does: one
   *  on the computer ends there by itself. */
  stopProgram(): string | null {
    const { source, programs } = this;
    if ((source && programs.stop(source.id)) || programs.stop()) return null;
    return source && programs.of(source.id).busy ? 'It runs on this computer, where it is stopped after ten seconds: only a program that runs in the page can be stopped before.' : 'No program is running.';
  }
  /** Runs a program's file, whichever is open, with what its lesson works on before it. */
  async runFile({ id, name }: { id: string; name: string }, checked = false): Promise<Came | null> {
    const code = this.codeOf(id);
    const lab = this.tree.labOf(this.tree.get(id));
    if (lab?.kind !== 'program') return this.programs.run({ id, name }, code);
    if (lab.hall && endingOf(name) === 'py' && !this.factory) return this.programs.refuse(id, 'This lesson works on what a factory makes, and there is no factory here yet.');
    if (lab.hall) this.onHall();
    const given = givenFor(this.factory, name, lab.hall);
    const began = checked ? { of: boundTo(code, lab, given), by: this.by } : null;
    this.checks.delete(id);
    const came = await this.programs.run({ id, name }, code, prepared(code, lab, checked, given));
    if (came && began) this.checks.set(id, { ...began, printed: readOutput(came.output).results });
    return came;
  }
  /** Why a check that began on this is of something else now; null where it is not. */
  private changedSince(file: string, was: Bound): string | null {
    const one = this.tree.get(file);
    const lab = this.tree.labOf(one);
    if (!one || lab?.kind !== 'program') return TESTS_CHANGED;
    const now = boundTo(this.codeOf(file), lab, givenFor(this.factory, one.name, lab.hall));
    return now.code !== was.code ? CHECK_CHANGED : now.data !== was.data ? DATA_CHANGED : now.check !== was.check ? TESTS_CHANGED : null;
  }
  /** Keeps what a right answer measured, where its file is the last cell of a lesson whose step acts. Where it handed over no good result it
   *  is as right, and says why nothing is kept. */
  private measured(answer: Answer, file: string, { of, by, printed }: { of: Bound; by: By; printed: string[] }): Answer {
    const one = this.tree.get(file);
    const lab = this.tree.labOf(one);
    const lesson = this.tree.lastCellOf(one);
    if (lesson === null || lab?.kind !== 'program' || !lab.hall) return answer;
    const over = handedOver(printed, lab.hall, this.roles);
    if (!over) return answer;
    const key = measuredOf(lesson);
    if ('wrong' in over) {
      // What the very same code, data and check were measured at before no longer holds either: they are to be measured again.
      if (standingOf(this.kept.read(key), of).is === 'good') this.kept.write(key, '');
      return { ...answer, besides: `What it measured is not kept for the hall. ${over.wrong[0]}` };
    }
    const kept: Measured = { v: 1, step: lab.hall.step, by, at: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), result: over.result, of };
    this.kept.write(key, JSON.stringify(kept));
    return answer;
  }

  /** The line of the program that was done last at the step that is looked at, where it was gone through step by step. */
  get stepped(): { line: number; says: string } | null {
    const { source } = this;
    const ran = source && this.programs.of(source.id);
    if (!ran?.read || ran.busy || ran.code !== this.codeOf(source!.id)) return null;
    const steps = ran.read.drawings.find((one) => one.kind === 'steps');
    return steps?.kind === 'steps' ? (steps.frames[Math.min(this.programs.play.at, steps.frames.length - 1)] ?? null) : null;
  }

  point(at: { line: number; says: string } | null): void {
    this.pointed = at;
    this.tell();
  }

  /** What a check found, of `of`, the file and the text it began on. It is that file's, whichever cell is open by then; where its text
   *  is another, or what a program works on or is judged by, or `open` and another cell was opened, nothing of it is kept and that cell says
   *  why. What is said is answered, for the agent. */
  said(answer: Answer, of?: { file: string; text: string; open?: boolean } | null): Answer {
    const check = of ? this.checks.get(of.file) : undefined;
    if (of) this.checks.delete(of.file);
    // What is said once it is right is the lesson's own words, with the factory's names as in the rest of them.
    const says = of && answer.right ? this.inWords(answer.says, this.tree.get(of.file)) : answer.says;
    if (says !== answer.says) answer = { ...answer, says };
    const thrown = !of ? null : this.codeOf(of.file) !== of.text ? CHECK_CHANGED : of.open && this.code?.id !== of.file ? CHECK_LEFT : check ? this.changedSince(of.file, check.of) : null;
    if (of && thrown) {
      answer = { right: false, says: thrown };
      this.answers.set(of.file, answer);
      if (this.code?.id === of.file) this.shows(answer);
    } else {
      if (of && check && answer.right) answer = this.measured(answer, of.file, check);
      this.noted(answer, of ? this.tree.get(of.file) : this.code);
    }
    this.tell();
    return answer;
  }
  /** The answer of the cell that is open, which is said where a text that was refused was. */
  private shows(answer: Answer | null): void {
    this.refusal = null;
    this.answer = answer;
  }
  /** An answer, of the code being worked on or of `code`: kept for its file, and its file kept as right where it is. A step right lets the step
   *  after it that goes on from it begin, as the learner's own code here with its own after it, where nothing is written there yet. */
  private noted(answer: Answer | null, code = this.code): void {
    if (code?.id === this.code?.id) this.shows(answer);
    if (!code || !answer) return;
    this.answers.set(code.id, answer);
    if (!answer.right) return;
    markRight(this.kept, code.id);
    const next = stepAfter(this.judged, code.id);
    if (next && goesOn(this.tree, next.file) && this.unwritten(next.file)) this.beginStep(next.file, code.id);
  }
  /** Begins a step as the learner's own code in the one above, with its own after it. */
  private beginStep(file: string, above: string): void {
    this.tree.write(file, begunFrom(this.tree, file, above));
  }
  /**
   * What a file of a part is put back to, whichever part is open: `tree` is that part's, and `done` says whether a lesson of it is done. A
   * step that goes on from the one above is what it begins as, with the learner's code there as it is now. Where nothing there is theirs,
   * and for any other file, it is what it came with. Null for a step that is folded and waits, which is left as it is.
   */
  backOf(id: string, tree: Tree, done: (lesson: Component) => boolean): Back | null {
    const folder = folderOf(tree, tree.get(id));
    const above = goesOn(tree, id) ? stepBefore(judgedIn(tree, folder), id)?.file : undefined;
    const came = { text: tree.came(id), above: false };
    if (above === undefined) return came;
    if (!tree.right.has(above) && !done(folder.lesson!)) return null;
    const theirs = tree.words(above);
    return theirs.trim() && theirs !== tree.came(above) ? { text: begunFrom(tree, id, above), above: true } : came;
  }
  /** Whether nobody wrote in a file: nothing is kept of it, or only what it came with, as a lesson moved to another part has it. Whoever
   *  changed it, also back to that or to nothing, left what was there before among its runs (`write`). */
  private unwritten(file: string): boolean {
    const text = this.kept.read(`moonforge.code.${file}`);
    return text === null || (text === this.tree.came(file) && !this.runs.of(file).length);
  }
  /** Begins the steps of the lesson that is open that go on from the one above and that nobody wrote in, where that one was right before
   *  they could be begun, as before the step came with an update. In a lesson that is done each begins where something of theirs is above. */
  private beginSteps(): void {
    if (this.follows) return;
    const steps = this.judged;
    const right = rightIn(this.kept.read(RIGHT));
    const begun = steps.flatMap(({ file }) => {
      const above = stepBefore(steps, file)?.file;
      if (above === undefined || !goesOn(this.tree, file) || !this.unwritten(file)) return [];
      if (!right.has(above) && (this.unwritten(above) || !this.isDone())) return [];
      this.beginStep(file, above);
      return [file];
    });
    if (!begun.length) return;
    if (this.assembly && begun.includes(this.assembly.id)) this.read();
    if (this.recipe && begun.includes(this.recipe.id)) this.cook();
    this.tell();
  }
  /** The steps of the lesson that is open that go on from the step above and wait for it to be right: folded on the page, their code
   *  neither shown nor told to the agent. In a lesson that is done none waits, also where a step of it is not answered as it is now. */
  get waiting(): Set<string> {
    if (this.isDone()) return new Set();
    return waitingOf(this.judged, (file) => goesOn(this.tree, file), rightIn(this.kept.read(RIGHT)));
  }

  /** What the step above printed when it was last run, for a step that goes on from it: its lines are printed again by this one. Null for any
   *  other file, and where the step above was not run. */
  printedAbove(file: string): string | null {
    const { tree } = this;
    if (!goesOn(tree, file)) return null;
    const above = stepBefore(judgedIn(tree, folderOf(tree, tree.get(file))), file)?.file;
    return above === undefined ? null : (this.programs.of(above).read?.words ?? null);
  }

  /** The steps of the lesson that is open, each a cell with a file of its own that a Check my answer judges, in their order. */
  get judged(): Judged[] {
    return judgedIn(this.tree, this.folder);
  }
  /** The hints of a step that are open, in their order, and how many it has: the words of the others are given to nobody. None for a file
   *  that no Check my answer judges, and for a step that is folded and waits for the one above. */
  hintsOf(file: string): { open: string[]; of: number } {
    const { tree } = this;
    const folder = folderOf(tree, tree.get(file));
    const lab = labFor(tree, file) ?? tree.labOf(folder.lesson);
    if (!lab?.hints || !judgedIn(tree, folder).some((step) => step.file === file) || this.waiting.has(file)) return { open: [], of: 0 };
    return { open: lab.hints.slice(0, hintsOpened(this.kept, file)).map((one) => this.inWords(one, folder.lesson)), of: lab.hints.length };
  }
  /** Opens the next hint of a step, and keeps it open; null where none is left. `back` closes it again, or says why it does not: where the one
   *  after it was opened since, both stay. */
  showHint(file: string): { n: number; of: number; words: string; back: () => string | null } | null {
    const { open, of } = this.hintsOf(file);
    if (open.length >= of) return null;
    const { kept } = this;
    const n = open.length + 1;
    noteHints(kept, file, n);
    this.tell();
    const back = (): string | null => {
      const now = hintsOpened(kept, file);
      if (now > n) return 'The hint after it was opened since, so both stay open.';
      if (now < n) return null;
      noteHints(kept, file, n - 1);
      this.tell();
      return null;
    };
    return { n, of, words: this.hintsOf(file).open.at(-1)!, back };
  }
  /** Whether every step of the lesson that is open has been answered right, each at some time: then the lesson is done. */
  get lessonRight(): boolean {
    return allRight(this.judged, rightIn(this.kept.read(RIGHT)));
  }

  private read(): void {
    this.play.pause();
    const { program, problems } = assemble(this.assembly ? this.codeOf(this.assembly.id) : '');
    this.program = program;
    this.problems = problems;
    this.states = program ? runOf(program) : [];
    this.play.at = 0;
  }

  /** The run of a notebook's piece that has the keyboard, which the keys drive while it has it. */
  keyed: TransportModel | null = null;
  /** The assembly's run as moonglass's play bar drives it, and the recipe's; and for the keys, that of the code worked on. */
  readonly transport: TransportModel = this.play.transport;
  readonly run: TransportModel = whichever(() => this.keyed ?? (this.code?.kind === 'recipe' ? this.kitchen.play : this.code?.kind === 'program' ? this.programs.play : this.play).transport);
}
