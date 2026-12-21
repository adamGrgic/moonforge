// A project is a tree of components: folders, lessons, code, simulations and its conversation. Everything the editor shows is one
// of them, or what one of them comes to as it runs. Pure but for where it is kept: the tree in one place, what is in each component
// beside it under its own id.

import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { Lab } from './labs.ts';
import type { Type } from './artifacts.ts';
import type { Lesson } from './lessons.ts';
import { isNotebook } from './notebook.ts';
import { LABS } from './labs.ts';
import { GPU_1, GPU_2 } from './course/gpu.ts';
import type { Pack } from './course/packs.ts';
import { endingOf, LANGUAGES } from './program.ts';

export type Kind = 'folder' | 'lesson' | Code | 'simulation' | 'artifact' | 'conversation';
/** What is written and run. */
export type Code = 'assembly' | 'shader' | 'recipe' | 'program';
export const CODES: readonly Code[] = ['assembly', 'shader', 'recipe', 'program'];
export interface Component {
  id: string;
  kind: Kind;
  name: string;
  /** The folder it is in; null at the top of the project. */
  in: string | null;
  /** The lab it came with, whose lesson, words for its registers and answer go with whatever is in the folder. */
  lab?: string;
  /** Where a simulation came from: what it was attached to as it was made. Of an artifact, the file it was an output of. */
  from?: string;
  /** Of an artifact: what kind of output was kept. */
  type?: Type;
  /** Of a lesson seen as a notebook: each piece begins anew, and does not go on from the one above. */
  anew?: boolean;
  /** Of a lesson: it was made as a notebook, a thing of its own and not the lesson of the folder it stands in. */
  book?: boolean;
  /** Of a lesson: it came with no file to run, and is a thing of its own too, read in the Lesson as any other is. */
  alone?: boolean;
}

/** What is taken out, whole, so that it can be put back as it was. */
export interface Taken {
  was: readonly Component[];
}

const KEY = 'moonforge.tree';
const KINDS: readonly Kind[] = ['folder', 'lesson', ...CODES, 'simulation', 'artifact', 'conversation'];
/** A lesson that is a thing of its own, and not the lesson of the folder it stands in. */
export const isOwn = (one: Component | null | undefined): boolean => one?.kind === 'lesson' && (one.book === true || one.alone === true);
export const isCode = (one: Component | null | undefined): one is Component & { kind: Code } => (CODES as readonly (string | undefined)[]).includes(one?.kind);

/** What a project begins with: the labs for somebody learning, a part of a course by its id, or nothing but its conversation. */
export type Begins = string;
export const SETS: Record<Begins, readonly Lab[]> = { labs: LABS, gpu1: GPU_1, gpu2: GPU_2, empty: [] };
let ALL: readonly Lab[] = Object.values(SETS).flat();
/** Courses that came as data, before any project is opened: a part by the id of the project it is. */
export function teach(packs: readonly Pack[]): void {
  for (const part of packs.flatMap((one) => one.parts)) SETS[part.id] ??= part.lessons;
  ALL = Object.values(SETS).flat();
}

const ENDS: Partial<Record<Kind, string>> = { assembly: '.s', shader: '.glsl', recipe: '.rf', program: '.py' };
/** A file's name with the ending of its kind, where it has none that is one: a program's says its language. */
const ended = (kind: Kind, name: string): string => (name.toLowerCase().endsWith(ENDS[kind] ?? '') || (kind === 'program' && endingOf(name) in LANGUAGES) ? name : name + (ENDS[kind] ?? ''));

/** A project as it begins: a folder for each lab, and its conversation. A lab's code has the lab's own id. */
const begins = (of: Begins): Component[] => [
  ...(SETS[of] ?? []).flatMap((lab): Component[] => [
    { id: `f-${lab.id}`, kind: 'folder', name: lab.title, in: null, lab: lab.id },
    { id: `l-${lab.id}`, kind: 'lesson', name: 'Lesson', in: `f-${lab.id}`, lab: lab.id },
    { id: lab.id, kind: lab.kind, name: ended(lab.kind, lab.file ?? lab.id), in: `f-${lab.id}`, lab: lab.id },
  ]),
  { id: 'talk', kind: 'conversation', name: 'Conversation', in: null },
];

function read(text: string | null, of: Begins): Component[] {
  try {
    const all = (JSON.parse(text ?? '') as Component[]).filter((one) => /^[a-z0-9-]{1,40}$/.test(one.id) && KINDS.includes(one.kind) && typeof one.name === 'string');
    const folders = new Set(all.filter((one) => one.kind === 'folder').map((one) => one.id));
    // One whose folder is not there is at the top, and not lost.
    if (all.some((one) => one.kind === 'conversation')) return all.map((one) => (one.in !== null && !folders.has(one.in) ? { ...one, in: null } : one));
  } catch {
    /* nothing kept yet, or nothing that can be read */
  }
  return begins(of);
}

const fresh = (): string => Array.from(crypto.getRandomValues(new Uint8Array(10)), (one) => (one % 36).toString(36)).join('');

export class Tree {
  private now: readonly Component[];
  private readonly kept: Kept;
  private readonly heard = new Set<() => void>();
  private readonly of: Begins;

  constructor(kept: Kept, of: Begins = 'labs') {
    this.kept = kept;
    this.of = of;
    this.now = read(kept.read(KEY), of);
  }

  /** A lab by its id. One that came with the app and is a course's now is found by the id it had, in the part of that course. */
  private lab(id: string | undefined): Lab | null {
    return ALL.find((lab) => lab.id === id) ?? (SETS[this.of] ?? []).find((lab) => lab.id === `${this.of}-${id}`.slice(0, 38)) ?? null;
  }

  listen = (heard: () => void): (() => void) => {
    this.heard.add(heard);
    return () => this.heard.delete(heard);
  };

  /** What another window made of it. */
  again(): void {
    this.now = read(this.kept.read(KEY), 'empty');
    for (const one of this.heard) one();
  }

  private become(next: readonly Component[]): void {
    this.now = next;
    this.kept.write(KEY, JSON.stringify(next));
    for (const one of this.heard) one();
  }

  get all(): readonly Component[] {
    return this.now;
  }
  get = (id: string | null): Component | null => this.now.find((one) => one.id === id) ?? null;
  children = (id: string | null): Component[] => this.now.filter((one) => one.in === id);
  /** Every component as it is listed, each folder's after it. */
  listed = (from: string | null = null): Component[] => this.children(from).flatMap((one) => [one, ...this.listed(one.id)]);

  /** The lab something is of: its own, or that of the folder it stands in, however deep. */
  labOf(one: Component | null): Lab | null {
    for (let at = one; at; at = this.get(at.in)) if (at.lab) return this.lab(at.lab);
    return null;
  }
  /** The first of these kinds beside something, in the folder it stands in. */
  beside = (one: Component, kinds: readonly Kind[]): Component | null => this.children(one.in).find((each) => kinds.includes(each.kind) && !isOwn(each)) ?? null;

  /** What is in a component: what was written there, else what it came with. */
  words = (id: string): string => this.kept.read(`moonforge.code.${id}`) ?? this.came(id);
  /** What it came with: the lab's code for the lab's own file, a first line for any other. */
  came(id: string): string {
    const one = this.get(id);
    if (one?.kind === 'lesson') return this.lab(one.lab)?.lesson ?? '';
    return this.lab(id)?.start ?? '';
  }
  write(id: string, text: string): void {
    this.kept.write(`moonforge.code.${id}`, text);
  }

  /** A name nothing beside it has: `program.s`, then `program 2.s`. */
  private free(name: string, beside: string | null): string {
    const taken = new Set(this.children(beside).map((one) => one.name.toLowerCase()));
    const [, stem, end] = /^(.*?)(\.[a-z]+)?$/.exec(name)!;
    let free = name;
    for (let n = 2; taken.has(free.toLowerCase()); n += 1) free = `${stem} ${n}${end ?? ''}`;
    return free;
  }
  /** Why a name cannot be given there, in a sentence. */
  refuses = (name: string, beside: string | null, but = ''): string | null =>
    !name.trim() ? 'It needs a name.' : this.children(beside).some((one) => one.id !== but && one.name.toLowerCase() === name.trim().toLowerCase()) ? `There is one called ${name.trim()} here already.` : null;

  /** Adds one, in a folder or at the top, and answers it. A file's name is given its ending where it has none. */
  add(kind: Kind, name: string, into: string | null, more: { from?: string; text?: string; book?: boolean; alone?: boolean } = {}): Component {
    const whole = name.trim() || { folder: 'Folder', assembly: 'program', shader: 'picture', recipe: 'recipe' }[kind as string] || kind;
    const made: Component = { id: fresh(), kind, name: this.free(ended(kind, whole), into), in: into, ...(more.from ? { from: more.from } : {}), ...(more.book ? { book: true } : {}), ...(more.alone ? { alone: true } : {}) };
    if (more.text !== undefined) this.write(made.id, more.text);
    this.become([...this.now, made]);
    return made;
  }
  /** Keeps an output of a file as it is now, beside the file it is of. */
  keep(of: Component, type: Type, name: string, content: string): Component {
    const made: Component = { id: fresh(), kind: 'artifact', name: this.free(name, of.in), in: of.in, from: of.id, type };
    this.write(made.id, content);
    this.become([...this.now, made]);
    return made;
  }
  /** What was kept of a file and stands beside it still. */
  keptOf = (of: Component): Component[] => this.children(of.in).filter((one) => one.kind === 'artifact' && one.from === of.id);
  /** What is listed in a folder: all in it but what is listed under the file it was kept of. */
  shownIn = (id: string | null): Component[] => this.children(id).filter((one, _, all) => !(one.kind === 'artifact' && all.some((each) => each.id === one.from)));

  /** A lesson as a folder of its own, with the files it begins with beside it; one with no file is a line of its own, which opens it.
   *  It is put at the top, or in the folder `into`. What is to be opened of it is answered. */
  addLesson({ title, text, files }: Lesson, from?: string, into: string | null = null): Component {
    if (!files.length) return this.add('lesson', title, into, { text, alone: true, ...(from ? { from } : {}) });
    const folder = this.add('folder', title, into, from ? { from } : {});
    const lesson = this.add('lesson', 'Lesson', folder.id, { text });
    const made = files.map((one) => this.add(one.kind, one.name ?? '', folder.id, { text: one.text }));
    return made[0] ?? lesson;
  }
  /** What a lesson is called: its folder, or itself where it stands in none. */
  titleOf = (lesson: Component): string => (isOwn(lesson) ? lesson.name : (this.get(lesson.in)?.name ?? lesson.name));
  /** Whether a lesson is a notebook: made as one, or with something in it that runs. */
  isBook = (one: Component): boolean => one.kind === 'lesson' && (one.book === true || isNotebook(this.words(one.id)));

  /** How the pieces of a lesson go on from each other, seen as a notebook. */
  goOn(id: string, on: boolean): void {
    this.become(this.now.map((one) => (one.id === id ? { ...one, anew: !on } : one)));
  }
  /** The lesson of a folder, made where it has none; one of a file that stands in no folder is made with a folder round both. */
  lessonFor(folder: Component | null, file: Component | null): Component {
    let into = folder;
    if (!into && file) {
      into = this.add('folder', file.name.replace(/\.[a-z]+$/, ''), null);
      this.move(file.id, into.id, 0);
    }
    const had = into && this.children(into.id).find((one) => one.kind === 'lesson' && !isOwn(one));
    return had || this.add('lesson', 'Lesson', into?.id ?? null, { text: '' });
  }

  rename(id: string, name: string): void {
    this.become(this.now.map((one) => (one.id === id ? { ...one, name: name.trim() } : one)));
  }
  /** Another of a file, with what is in it now. */
  copy(id: string): Component | null {
    const one = this.get(id);
    if (!isCode(one)) return null;
    const made = this.add(one.kind, one.name, one.in, { text: this.words(id) });
    return made;
  }

  /** Puts something in a folder (null: the top) at a place among what is there without it: nothing, or why not. */
  move(id: string, into: string | null, index: number): string | void {
    const one = this.get(id);
    if (!one) return 'That is not here any more.';
    if (into !== null && this.get(into)?.kind !== 'folder') return 'Only a folder holds other things.';
    for (let at = this.get(into); at; at = this.get(at.in)) if (at.id === id) return 'A folder cannot be put in itself.';
    const why = this.refuses(one.name, into, id);
    if (why) return why;
    const rest = this.now.filter((each) => each.id !== id);
    const among = rest.filter((each) => each.in === into);
    const before = among[index];
    const at = before ? rest.indexOf(before) : rest.length;
    this.become([...rest.slice(0, at), { ...one, in: into }, ...rest.slice(at)]);
  }

  /** Takes one out, a folder with all that is in it. What was in them is kept, for as long as it may be put back. */
  remove(id: string): Taken | string {
    const one = this.get(id);
    if (!one) return 'That is not here any more.';
    const gone = new Set([id, ...this.listed(id).map((each) => each.id)]);
    if (this.now.some((each) => gone.has(each.id) && each.kind === 'conversation')) return 'A part has its one conversation, which stays with it.';
    const was = this.now;
    this.become(this.now.filter((each) => !gone.has(each.id)));
    return { was };
  }
  putBack({ was }: Taken): void {
    this.become(was);
  }
}
