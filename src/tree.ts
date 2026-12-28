// A project is a tree of components: folders, lessons, code, simulations and its conversation. Everything the editor shows is one
// of them, or what one of them comes to as it runs. Pure but for where it is kept: the tree in one place, what is in each component
// beside it under its own id.

import type { Shared } from './shared.ts';
import { draftOf, hearers, linesOf } from './shared.ts';
import type { Earlier } from './earlier.ts';
import { digestOf, shippedAs, stepShippedAs, together } from './earlier.ts';
import { Runs } from './runs.ts';
import type { Lab } from './labs.ts';
import type { Type } from './artifacts.ts';
import type { Lesson } from './lessons.ts';
import { isNotebook, writesCode } from './notebook.ts';
import { LABS } from './labs.ts';
import { GPU_1, GPU_2 } from './course/gpu.ts';
import { OWN_EARLIER } from './course/ownearlier.ts';
import type { Group, Pack } from './course/packs.ts';
import { endingOf, languageNamed, LANGUAGES } from './program.ts';
import { titleOf } from './names.ts';
import { checkable, lessonOf as cellOf } from './steps.ts';
import type { Differs, From, Ships, Taken as Took, Theirs, Turning } from './updates.ts';
import { asEarlier, differs, homeOf, laidOut, lessonOf, merge, piecesOf as piecesAs, putAfter, readTaken, settle, standing, TALK, tookOf, treeOf, turn, upToDate, weighing, withoutUntouched } from './updates.ts';
import { againOf, askAgain, carryMarks, RIGHT, rightIn } from './progress.ts';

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

/** One component with all that is in it, the words of each and the drafts kept beside them (shared.ts), as it goes to another part. */
export interface Carried {
  all: readonly Component[];
  words: readonly (readonly [string, string])[];
  drafts: readonly (readonly [string, string])[];
  /** What each lesson in it that took another's place was before, by its id, where that is known. */
  from?: ReadonlyMap<string, From>;
}

/** Where one stood: which it is, and the folder it was in. */
export type Stood = Pick<Component, 'id' | 'in'>;
/** What `putBack` needs of what was taken out. */
export interface Out {
  /** A folder before what is in it. */
  gone: readonly Component[];
  /** What stood beside each of them, in its order, with them among it: it says where each stood, and nothing else. */
  order: readonly Stood[];
  /** What was taken of the lessons that ship, as these went. */
  took: Pick<Took, 'order' | 'lessons'> | null;
}
/** What was taken out, and where each of it stood, so that it can be put back into the tree as that is by then. */
export interface Taken extends Out {
  /** All there was, in its order, with what had been taken out before and was not back. */
  order: readonly Component[];
  took: Took | null;
}

const KEY = 'moonforge.tree';
/** What was taken of the lessons that ship, kept beside the tree (updates.ts). */
const TAKEN = 'moonforge.taken';
/** The programs of a part of one's own that were given their lines as they shipped, each by its id with the digest of what shipped then
 *  (`reline`). */
const LINED = 'moonforge.lined';
const linedIn = (text: string | null): Record<string, unknown> => {
  try {
    const said = JSON.parse(text ?? '') as unknown;
    return typeof said === 'object' && said !== null ? (said as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};
/** Said in a part's own store once something was said in its conversation, which is kept elsewhere. */
const TALKED = 'moonforge.talked';
export const noteTalk = (kept: Shared): void => void (kept.read(TALKED) ?? kept.write(TALKED, '1'));
const KINDS: readonly Kind[] = ['folder', 'lesson', ...CODES, 'simulation', 'artifact', 'conversation'];
/** A lesson that is a thing of its own, and not the lesson of the folder it stands in. */
export const isOwn = (one: Component | null | undefined): boolean => one?.kind === 'lesson' && (one.book === true || one.alone === true);
export const isCode = (one: Component | null | undefined): one is Component & { kind: Code } => (CODES as readonly (string | undefined)[]).includes(one?.kind);

/** What a project begins with: the labs for somebody learning, a part of a course by its id, or nothing but its conversation. */
export type Begins = string;
/** The first lessons that draw a picture, as they stood in one part of GPUs for a day: numbered there by their place, with the ids they
 *  have. They are GPUs' first parts now, each the lesson (docs/decisions/0034); whoever kept that part has it so. */
export const PICTURES = 'pictures';
const ASSEMBLY = LABS.filter((one) => one.kind === 'assembly');
/** The lessons that draw a picture, numbered as GPUs' first parts are. */
const DRAWING = LABS.filter((one) => one.kind === 'shader').map((one, at) => ({ ...one, title: `${at + 1} · ${titleOf(one.title)}` }));
export const SETS: Record<Begins, readonly Lab[]> = {
  labs: LABS,
  gpu1: GPU_1,
  gpu2: GPU_2,
  empty: [],
  ...Object.fromEntries([...ASSEMBLY, ...DRAWING].map((one) => [one.id, [one]])),
  [PICTURES]: DRAWING,
};
/** What a part begins with that is one of the first lessons, by the lab's id, Assembly's and GPUs': the part is that lesson, with no
 *  folder. */
const BARE: ReadonlySet<Begins> = new Set([...ASSEMBLY, ...DRAWING].map((one) => one.id));
/** Every lab there is, each step of one too: a step's file has its own lab, by its id. */
const everyLab = (): readonly Lab[] => Object.values(SETS).flat().flatMap((one) => [one, ...(one.steps ?? [])]);
let ALL: readonly Lab[] = everyLab();
/** The same by their ids, the first of each. */
const byId = (): ReadonlyMap<string, Lab> => new Map([...ALL].reverse().map((one) => [one.id, one]));
let NAMED = byId();
/** The lessons that took another's place, each by the id of that one, where that ships nowhere any more. */
const turnedNow = (): ReadonlyMap<string, string> => {
  const ids = new Set(ALL.map((one) => one.id));
  return new Map(ALL.flatMap((one) => (one.was !== undefined && !ids.has(one.was) ? [[one.was, one.id] as const] : [])));
};
let TURNED = turnedNow();
/** The lab with an id, of a lesson or of a step of one, in whichever part it ships; null where none has it. */
export const labNamed = (id: string): Lab | null => NAMED.get(id) ?? null;
/** Whether the digests name a lesson, or the one whose place it took: it shipped before what each person was given was written down
 *  (docs/decisions/0041). */
export const isKnownOf = ({ id, ever, earlier }: Pick<Lab, 'id' | 'ever' | 'earlier'>): boolean => ever !== undefined || earlier !== undefined || OWN_EARLIER[id] !== undefined;
/** The lesson that ships, in whichever part, in the place of the one with this id; null where that one ships, or none took its place. */
export const turnedInto = (lesson: string | undefined): string | null => (lesson === undefined ? null : (TURNED.get(lesson) ?? null));
/** Whether the courses that ship are known: where they could not be read, nothing is taken as no longer shipped. */
let TAUGHT = false;
/** Courses that came as data, before any project is opened: a part by the id of the project it is. `known` where they were read. */
export function teach(packs: readonly Pack[], known = false): void {
  for (const part of packs.flatMap((one) => one.parts)) {
    SETS[part.id] ??= part.lessons;
    // A course joined to a project as one part: each part it was made of is still found by its id, as it was, for whoever has it so.
    for (const was of part.was ?? []) SETS[was] ??= part.lessons.filter((one) => (one.group?.id ?? part.was![0]) === was).map(({ group: _, ...one }) => one);
  }
  ALL = everyLab();
  NAMED = byId();
  TURNED = turnedNow();
  TAUGHT ||= known;
}

const ENDS: Partial<Record<Kind, string>> = { assembly: '.s', shader: '.glsl', recipe: '.rf', program: '.py' };
/** A file's name with the ending of its kind, where it has none that is one: a program's says its language. */
export const ended = (kind: Kind, name: string): string => (name.toLowerCase().endsWith(ENDS[kind] ?? '') || (kind === 'program' && endingOf(name) in LANGUAGES) ? name : name + (ENDS[kind] ?? ''));

/** The lessons of what a project begins with, as they ship now: what is merged with what a person made of them. */
const shipsOf = (labs: readonly Lab[], bare = false): Ships[] =>
  labs.map((lab) => {
    const group = (lab as { group?: Group }).group;
    const steps = (lab.steps ?? []).map((step) => ({ id: step.id, kind: step.kind, file: ended(step.kind, step.file ?? step.id), code: step.start }));
    return { id: lab.id, kind: lab.kind, title: lab.title, file: ended(lab.kind, lab.file ?? lab.id), words: lab.lesson, code: lab.start, ...(steps.length ? { steps } : {}), ...(group ? { group } : {}), ...(bare ? { bare: true as const } : {}), ...(lab.was ? { was: lab.was } : {}) };
  });
/** One lesson as it ships now, in whichever part; null where none has that id. */
const shipsNow = (lesson: string): Ships | null => {
  const lab = NAMED.get(lesson);
  return lab ? shipsOf([lab])[0]! : null;
};
/** All that a lesson is known to have shipped with: what was made of its history, which `known` says there is, and what ships now. */
const everOf = (now: Ships): { ever: Earlier; known: boolean } => {
  const had = NAMED.get(now.id)?.ever ?? OWN_EARLIER[now.id];
  return { ever: together(had, asEarlier(now.id, now))!, known: had !== undefined };
};
/** A project as it begins: a folder for each lab, each in the folder of its group where it has one, and its conversation. A lab's code has
 *  the lab's own id. */
const begins = (of: Begins): Component[] => [...laidOut(shipsOf(SETS[of] ?? [], BARE.has(of))), TALK];
/** The ids of all that a part begins with as it ships now: whatever else is in it, somebody made or brought. */
export const shippedIds = (of: Begins): ReadonlySet<string> => new Set(begins(of).map((one) => one.id));

/** Whether something that was read is a component. An id is at most 64 long: a step's is its lesson's, at most 38, with `--s-` and its file's
 *  name (`--` and its number, in a lesson that comes with the app itself), and an example's with `--e-` and its file's name. */
export const isComponent = (one: unknown): one is Component => {
  const { id, kind, name } = (one ?? {}) as Partial<Component>;
  return typeof id === 'string' && /^[a-z0-9-]{1,64}$/.test(id) && KINDS.includes(kind!) && typeof name === 'string';
};
/** The tree as it was kept; null where none was, or none that can be read. */
function stored(text: string | null): Component[] | null {
  try {
    const all = (JSON.parse(text ?? '') as unknown[]).filter(isComponent);
    const folders = new Set(all.filter((one) => one.kind === 'folder').map((one) => one.id));
    // One whose folder is not there is at the top, and not lost.
    if (all.some((one) => one.kind === 'conversation')) return all.map((one) => (one.in !== null && !folders.has(one.in) ? { ...one, in: null } : one));
  } catch {
    /* nothing kept yet, or nothing that can be read */
  }
  return null;
}
const read = (text: string | null, of: Begins): Component[] => stored(text) ?? begins(of);
/** How a lesson that ships stands for a person: new since they last took it, both changed it, or it ships no longer. */
export type Mark = 'new' | 'update' | 'gone';
/** How a lesson stands in a part of one's own: as it `ships` now, `older` and to be brought up to that, kept as it is since something in it
 *  is `theirs`, or `gone`, where it ships no longer or in nothing that is here. `theirs` says which kinds of thing. */
export interface Standing {
  lesson: string;
  how: 'ships' | 'older' | 'theirs' | 'gone';
  theirs: readonly Theirs[];
}
/** An old lesson that stands in a part of one's own and is not turned there yet, by its id, with the one that took its place; `whole` where
 *  its words or its folder are there, and not a file of it alone. */
export interface Old {
  old: string;
  into: string;
  whole: boolean;
}
/** An update settled: each text it wrote, by its id, as it was and as it was made; and how to put back the rest of what it changed. */
export interface Settled {
  wrote: [string, string, string][];
  back: () => void;
}

/** What is out of the trees of one store and may be put back, the last one last. What goes after it is told where it stood too, so that
 *  several come back into their old order in whichever order they are put back. */
const OUT = new WeakMap<Shared, readonly Taken[]>();
/** Told of lessons that are out of a part as a newer version passes them over, with what was taken of each until then: the part keeps the
 *  newer record alone, and whoever may put the lesson back needs the older one, by which an update to it is merged (deleted.ts). */
export const passedOver = hearers<[kept: Shared, part: string, took: NonNullable<Out['took']>]>();
/** The part each of these was taken out of. */
const OUT_OF = new WeakMap<Taken, string | undefined>();
/** One that was taken out put among what there is now: in its old folder, or at the top where that is gone; after what stood before it
 *  there, else before what stood after it, else last. */
function placed(all: readonly Component[], one: Component, order: readonly Stood[]): Component[] {
  const into = all.some((each) => each.id === one.in && each.kind === 'folder') ? one.in : null;
  const at = (id: string | undefined) => all.findIndex((each) => each.id === id);
  const beside = (each: Stood) => each.in === one.in && all[at(each.id)]?.in === into;
  const stood = order.findIndex((each) => each.id === one.id);
  const before = order.slice(0, stood);
  const prev = before.findLast(beside);
  const next = prev ? undefined : order.slice(stood + 1).find(beside);
  // Anywhere from the one it comes after to the next one there is its place in the folder: of those, the nearest to where it was in all.
  const from = (prev ? at(prev.id) : all.slice(0, next ? at(next.id) : all.length).findLastIndex((each) => each.in === into)) + 1;
  const to = all.findIndex((each, n) => n >= from && each.in === into);
  const near = at(before.findLast((each) => at(each.id) >= 0)?.id) + 1;
  const place = Math.min(Math.max(near, from), to < 0 ? all.length : to);
  return [...all.slice(0, place), { ...one, in: into }, ...all.slice(place)];
}

const fresh = (): string => Array.from(crypto.getRandomValues(new Uint8Array(10)), (one) => (one % 36).toString(36)).join('');

export class Tree {
  private now: readonly Component[];
  private readonly kept: Shared;
  private readonly heard = new Set<() => void>();
  private readonly of: Begins;
  /** What was taken of the lessons that ship, where the part is one that ships. In somebody's own it is what was turned there and what is
   *  followed there, and null where nothing is (docs/decisions/0039, 0040). */
  private taken: Took | null = null;
  private readonly own: boolean;
  private marked: Map<string, Mark> | null = null;

  /** `ships` where it is a part that comes with the app or a package: what is new of it is merged with what is there (updates.ts). */
  constructor(kept: Shared, of: Begins = 'labs', ships = false) {
    this.kept = kept;
    this.of = of;
    this.own = !ships;
    this.now = read(kept.read(KEY), of);
    if (this.own) this.taken = readTaken(kept.read(TAKEN));
    if (ships || this.taken) this.takeUp();
  }

  /** The lessons as they ship now, in a part of one's own those that are followed there; null where that is not known. */
  private ships(): Ships[] | null {
    if (this.own && this.taken) return TAUGHT ? standing(this.taken, shipsNow) : null;
    const labs = SETS[this.of];
    return labs ? shipsOf(labs, BARE.has(this.of)) : TAUGHT && this.of !== 'empty' ? [] : null;
  }
  /** What ships now, merged with what was taken and what the person has. The first time, what ships is what was taken. */
  private takeUp(): void {
    const ships = this.ships();
    if (!ships) return;
    const taken = readTaken(this.kept.read(TAKEN));
    if (!taken) {
      this.taken = tookOf(ships);
      this.kept.write(TAKEN, JSON.stringify(this.taken));
      return;
    }
    this.mergeWith(taken, ships);
  }
  private mergeWith(taken: Took, ships: readonly Ships[]): void {
    this.taken = taken;
    if (upToDate(taken, ships)) return;
    const had = stored(this.kept.read(KEY));
    const { tree, taken: next, writes, unjudged = [] } = merge(taken, ships, this.layer(had ?? treeOf(taken)), this.of, this.own);
    for (const [id, text] of writes) this.write(id, text);
    // A step whose code changed as it shipped is to be answered again: what was right of it was right of what it was. One that was never
    // right has no mark to lose, and nothing is said of it.
    const { right } = this;
    askAgain(this.kept, ...unjudged.filter((one) => right.has(one)));
    this.taken = next;
    if (JSON.stringify(next) !== JSON.stringify(taken)) {
      const out = taken.order.filter((lesson) => !this.hasLesson(lesson) && JSON.stringify(next.lessons[lesson]) !== JSON.stringify(taken.lessons[lesson]));
      if (out.length && this.kept.part !== undefined) passedOver.tell(this.kept.whole ?? this.kept, this.kept.part, { order: taken.order, lessons: Object.fromEntries(out.map((lesson) => [lesson, taken.lessons[lesson]!])) });
      this.kept.write(TAKEN, JSON.stringify(next));
    }
    this.now = tree;
    if (JSON.stringify(tree) !== JSON.stringify(had ?? begins(this.of))) this.kept.write(KEY, JSON.stringify(tree));
  }
  private layer(tree: readonly Component[] = this.now) {
    return { tree, mine: (id: string) => this.kept.read(`moonforge.code.${id}`) };
  }

  /** The lessons that ship and stand in this part, where it is somebody's own, each as it ships now, in the order they stand. */
  private get lessonsHere(): Ships[] {
    if (!this.own) return [];
    return [...new Set(this.listed().flatMap((one) => (one.lab === undefined ? [] : [cellOf(one.lab)])))].flatMap((lesson) => shipsNow(lesson) ?? []);
  }
  /** What in each of these lessons is theirs, by all it is known to have shipped with: `took` too, where it is followed here. */
  private weighed(ships: readonly Ships[]): { one: Ships; ever: Earlier; theirs: Theirs[]; look: ReturnType<typeof weighing> }[] {
    const look = weighing(ships, this.layer(), this.of);
    return ships.map((one) => {
      const { ever, known } = everOf(one);
      const beside = this.keptBeside(one.id, ever).map((what) => (what === 'run' && !known ? 'unknown' : what));
      return { one, ever, theirs: [...new Set([...look.theirs(one.id, ever, known), ...beside])], look };
    });
  }
  /**
   * Follows the lessons of this part, where it is somebody's own, in which nothing is theirs: each is recorded as it was taken, and is
   * merged from then on with what ships, where it stands. `again` are lessons put here just now, which are weighed as they are now, also
   * where they were followed here before; the others are weighed where they are not followed yet. `from` says what a lesson was before,
   * where it took another's place. One that has something of theirs is not touched, and nothing is said of it (docs/decisions/0040).
   */
  private recorded(again: ReadonlySet<string> = new Set(), from: (lesson: string) => From | undefined = () => undefined): Took | null {
    if (!this.own || !TAUGHT) return null;
    const had = this.taken ?? { order: [], lessons: {}, fresh: [] };
    const ships = this.lessonsHere.filter((one) => again.has(one.id) || (!again.size && !had.lessons[one.id]));
    if (!ships.length) return null;
    const lessons = { ...had.lessons };
    for (const { one, ever, theirs, look } of this.weighed(ships)) {
      const before = lessons[one.id]?.from ?? from(one.id);
      delete lessons[one.id];
      if (!theirs.length) lessons[one.id] = { ...look.asTaken(one.id, ever, again.has(one.id)), ...(before ? { from: before } : {}) };
    }
    const order = [...had.order.filter((one) => lessons[one]), ...ships.map((one) => one.id).filter((one) => lessons[one] && !had.order.includes(one))];
    if (!order.length && !this.taken) return null;
    return { ...had, order, lessons };
  }
  /** Brings the lessons of this part in which nothing is theirs up to what ships now, as the app starts. */
  follow(from?: (lesson: string) => From | undefined): void {
    // A part that was never written reads what it begins with as it ships.
    if (stored(this.kept.read(KEY)) === null) return;
    // Weighed before any line is written: new lines in an older version nobody wrote in make a text that never shipped, which would be theirs.
    const taken = this.recorded(undefined, from);
    if (!taken || JSON.stringify(taken) === JSON.stringify(this.taken)) return this.reline();
    this.taken = taken;
    this.kept.write(TAKEN, JSON.stringify(taken));
    this.mergeWith(taken, standing(taken, shipsNow));
    this.marked = null;
    this.reline();
  }
  /** Gives the programs of the lessons here that are not followed the lines that say what they are run with as they ship now, where theirs
   *  are known to have shipped (updates.ts, `lined`). Once for each version, so that lines the person puts back themselves stay. */
  private reline(): void {
    const ships = TAUGHT ? this.lessonsHere.filter((one) => !this.taken?.lessons[one.id]) : [];
    if (!ships.length) return;
    const look = weighing(ships, this.layer(), this.of);
    const noted = linedIn(this.kept.read(LINED));
    const writes = ships.flatMap((one) => look.lined(one.id, everOf(one).ever)).filter(([id]) => noted[id] !== digestOf(this.came(id)));
    if (!writes.length) return;
    for (const [id, text] of writes) this.write(id, text);
    this.kept.write(LINED, JSON.stringify({ ...noted, ...Object.fromEntries(writes.map(([id]) => [id, digestOf(this.came(id))])) }));
  }
  /** What a lesson that took another's place was before, where it was taken here. */
  fromOf = (lesson: string): From | undefined => this.taken?.lessons[lesson]?.from;
  /** The files of the lessons here that are still named by their place (`--2`), as a course's steps once were, each by the name it has now,
   *  where nothing in the lesson is theirs: by its text, and where two had that one by its file's name. */
  stepsNamed(): Map<string, string> {
    const names = new Map<string, string>();
    const old = (one: Component, now: Ships) => one.lab === one.id && one.id.startsWith(`${now.id}--`) && /^\d+$/.test(one.id.slice(now.id.length + 2)) && !now.steps?.some((step) => step.id === one.id);
    const ships = !this.own || !TAUGHT ? [] : this.lessonsHere.filter((now) => !this.taken?.lessons[now.id] && this.now.some((one) => old(one, now)));
    for (const { one: now, ever, theirs } of this.weighed(ships)) {
      if (theirs.length) continue;
      for (const one of this.now.filter((each) => old(each, now))) {
        const digest = digestOf(this.words(one.id));
        const could = Object.keys(ever.steps).filter((step) => !/^\d+$/.test(step) && ever.steps[step]!.includes(digest)).map((step) => `${now.id}--${step}`);
        const free = could.filter((id) => !this.get(id) && ![...names.values()].includes(id));
        const to = free.find((id) => now.steps?.find((step) => step.id === id)?.file === one.name) ?? free[0];
        if (to !== undefined) names.set(one.id, to);
      }
    }
    return names;
  }
  /** How each lesson that ships, or did, stands in this part, where it is somebody's own: what `follow` would make of it, and no text. */
  standings(): Standing[] {
    if (!this.own) return [];
    const here = new Map(this.weighed(this.lessonsHere).map((each) => [each.one.id, each]));
    const labs = [...new Set(this.listed().flatMap((one) => (one.lab === undefined ? [] : [cellOf(one.lab)])))];
    return labs.map((lesson): Standing => {
      const each = here.get(lesson);
      if (!each) return { lesson, how: 'gone', theirs: [] };
      const took = this.taken?.lessons[lesson];
      // One that is followed is merged a field at a time: of it only what they wrote is theirs.
      const wrote = weighing([each.one], this.layer(), this.of).theirs(lesson, took && together(each.ever, asEarlier(lesson, took))).filter((what) => ['words', 'code', 'step', 'name'].includes(what));
      const theirs = took ? wrote : each.theirs;
      if (theirs.length) return { lesson, how: 'theirs', theirs };
      const taken = { order: [lesson], lessons: { [lesson]: took ?? each.look.asTaken(lesson, each.ever) }, fresh: [] };
      return { lesson, how: upToDate(taken, standing(taken, shipsNow)) ? 'ships' : 'older', theirs };
    });
  }

  /** The old lessons that stand in this part, where it is somebody's own, and are not turned in it yet, in the order they stand. */
  get olds(): Old[] {
    if (!this.own || !TURNED.size) return [];
    const found = new Map<string, Old>();
    for (const one of this.listed()) {
      const into = turnedInto(one.lab);
      if (into === null || this.taken?.lessons[one.lab!]?.gone) continue;
      const whole = one.kind === 'folder' || one.kind === 'lesson';
      const had = found.get(one.lab!);
      if (!had) found.set(one.lab!, { old: one.lab!, into, whole });
      else had.whole ||= whole;
    }
    return [...found.values()];
  }
  /** Turns old lessons where they stand in this part; `carried` are those whose done mark has been carried already. */
  turn(olds: readonly Old[], carried: ReadonlySet<string> = new Set()): void {
    const now = olds.flatMap(({ old, into }) => ((ships) => (ships ? [{ ...ships, was: old }] : []))(shipsNow(into)));
    const look = weighing(now, this.layer(), this.of);
    const all = now.map((into): Turning => {
      const old = into.was;
      // One that was followed here is known by what was taken of it too, also where that is newer than the digests.
      const took = this.taken?.lessons[old];
      const earlier = together(NAMED.get(into.id)?.earlier, took && asEarlier(old, took));
      return { into, earlier, kept: look.theirs(old, earlier).length > 0 || this.keptBeside(old, earlier).length > 0, carried: carried.has(old) };
    });
    if (!all.length) return;
    const { tree, taken, writes } = turn(this.taken ?? { order: [], lessons: {}, fresh: [] }, all, this.layer(), this.of);
    for (const [id, text] of writes) this.write(id, text);
    this.taken = taken;
    this.kept.write(TAKEN, JSON.stringify(taken));
    this.become(tree);
  }
  /** The components of a lesson: its folder, its words, its file and those after it. */
  private piecesOf = (lesson: string): Component[] => this.now.filter((one) => one.lab === lesson || (one.lab === one.id && one.id.startsWith(`${lesson}--`)));
  /** What of theirs a lesson has beside its texts as they are: words that wait to be put in, or a text that was refused; and a run of code
   *  that never shipped, which they put back since and can still go back to. */
  private keptBeside(lesson: string, earlier?: Earlier): Theirs[] {
    const runs = new Runs(this.kept);
    const ours = (one: Component, code: string) => !!earlier && (one.id === lesson ? shippedAs(earlier.code, code) : stepShippedAs(earlier, one.id.slice(lesson.length + 2), code));
    const pieces = this.piecesOf(lesson);
    return [
      ...(pieces.some((one) => linesOf(this.drafts(one.id)).length > 0) ? (['waiting'] as const) : []),
      ...(pieces.some((one) => isCode(one) && runs.of(one.id).some(({ code }) => !ours(one, code))) ? (['run'] as const) : []),
    ];
  }
  /** Whether something of a lesson stands in this part. */
  hasLesson = (lesson: string): boolean => this.piecesOf(lesson).length > 0;
  /** Whether a lesson was taken in this part, also where it was taken out since. */
  hasTaken = (lesson: string): boolean => !!this.taken?.lessons[lesson];
  /** Where a lesson stands in this part: the folder it is in (null: the top), and the place right after it there. Null where it does not. */
  placeAfter(lesson: string): { into: string | null; at: number } | null {
    const pieces = this.piecesOf(lesson);
    const first = pieces.find((one) => one.kind === 'folder') ?? pieces[0];
    return first ? { into: first.in, at: this.children(first.in).findLastIndex((one) => pieces.includes(one)) + 1 } : null;
  }
  /** Puts a lesson that ships in this part, where it is somebody's own, by their press: in a folder (null: the top) at a place among what
   *  is there, under the name given. It is marked new, and followed from then on (docs/decisions/0041). Answers its folder; null where it
   *  does not ship or stands here already. */
  putLesson(lesson: string, name: string, into: string | null, index: number): Component | null {
    const ships = this.own ? shipsNow(lesson) : null;
    if (!ships || this.hasLesson(lesson)) return null;
    const { id, was: _, group: __, ...took } = ships;
    const [folder, ...inside] = piecesAs({ ...took, id, title: this.free(name, into) });
    const had = this.taken ?? { order: [], lessons: {}, fresh: [] };
    const but = (all: readonly string[]) => all.filter((one) => one !== id);
    this.taken = { ...had, order: [...but(had.order), id], lessons: { ...had.lessons, [id]: { ...took, title: name } }, fresh: [...but(had.fresh), id] };
    this.kept.write(TAKEN, JSON.stringify(this.taken));
    const before = this.children(into)[index];
    const at = before ? this.now.indexOf(before) : this.now.length;
    this.become([...this.now.slice(0, at), { ...folder!, in: into }, ...inside, ...this.now.slice(at)]);
    return this.get(folder!.id);
  }
  /** Puts the folder a course's lessons ship in in this part, empty, with the id it ships with: at a place in a folder (null: the top). */
  putGroup(id: string, name: string, into: string | null, index: number): void {
    const before = this.children(into)[index];
    const at = before ? this.now.indexOf(before) : this.now.length;
    this.become([...this.now.slice(0, at), { id, kind: 'folder', name: this.free(name, into), in: into }, ...this.now.slice(at)]);
  }
  /** Takes out what `putLesson` put in, as that is undone: nothing says after it that the lesson was ever here. */
  unputLesson(lesson: string): void {
    const gone = new Set(this.piecesOf(lesson).flatMap((one) => [one.id, ...this.listed(one.id).map((each) => each.id)]));
    if (this.taken?.lessons[lesson]) {
      const { [lesson]: _, ...lessons } = this.taken.lessons;
      const but = (all: readonly string[]) => all.filter((one) => one !== lesson);
      this.taken = { ...this.taken, order: but(this.taken.order), lessons, fresh: but(this.taken.fresh) };
      this.kept.write(TAKEN, JSON.stringify(this.taken));
    }
    this.become(this.now.filter((one) => !gone.has(one.id)));
  }
  /** What giving a lesson of a part that ships up to another part comes to, where nothing in it is theirs: its components, whether it
   *  still waits to hear if the one before it was done, and how to take it out here, once it stands there; it is not given here again.
   *  Null where something in it is theirs, and it stays. */
  givesUp(lesson: string): { pieces: Component[]; waits: boolean; out: () => void } | null {
    const without = () => {
      const ships = this.taken && !this.own ? this.ships() : null;
      return ships && withoutUntouched(this.taken!, ships, this.layer(), this.of, lesson);
    };
    const pieces = this.piecesOf(lesson);
    if (pieces.some((one) => linesOf(this.drafts(one.id)).length > 0) || !without()) return null;
    const isIts = ([, now]: readonly [string, string]) => now === `l-${lesson}`;
    const out = () => {
      const tree = without();
      if (!tree) return;
      const { carry = [], ...taken } = this.taken!;
      const rest = carry.filter((one) => !isIts(one));
      this.taken = { ...taken, fresh: taken.fresh.filter((one) => one !== lesson), ...(rest.length ? { carry: rest } : {}) };
      this.kept.write(TAKEN, JSON.stringify(this.taken));
      this.become(tree);
    };
    return { pieces, waits: this.carrying.some(isIts), out };
  }

  /** The lesson that ships a component is of, where it is one. */
  lessonOf(one: Component | null): string | null {
    const ships = this.taken && this.ships();
    return ships ? lessonOf(this.taken!, ships, one, this.of) : null;
  }
  /** The lesson that ships in the place of the old one something is of, by its id, wherever the old one stands now: one that was moved to
   *  another part is known by its id alone, since that part never had it to say that it ships no longer. Null for any other. */
  intoOf = (one: Component | null): string | null => turnedInto(this.lessonOf(one) ?? one?.lab);
  /** The names something that ships came with, as far as they are known: a lesson's folder, or the folder of a group of them. Null for
   *  what the person or their agent made. */
  cameAs(one: Component): string[] | null {
    const ships = this.ships() ?? [];
    if (one.kind === 'folder' && one.lab !== undefined) {
      const lesson = this.lessonOf(one) ?? one.lab;
      return [this.taken?.lessons[lesson]?.title, ships.find((each) => each.id === lesson)?.title, this.lab(one.lab)?.title].filter((name): name is string => name !== undefined);
    }
    const groups = [...Object.values(this.taken?.lessons ?? {}), ...ships, ...(ALL as readonly { group?: Group }[])].flatMap(({ group }) => (group && homeOf(group) === one.id ? [group.name] : []));
    return groups.length ? groups : null;
  }
  /** The lesson that took the place of one that ships no longer, by its folder; null where none did, or where it was taken out. */
  tookPlaceOf(lesson: string | null): Component | null {
    const now = lesson === null || !this.taken?.lessons[lesson]?.gone ? undefined : this.ships()?.find((one) => one.was === lesson);
    return now ? this.get(`f-${now.id}`) : null;
  }
  /** Whether something is of a lesson that ships no longer, and is kept for what was changed in it. */
  isGone(one: Component | null): boolean {
    if (!this.taken || !one?.lab) return false;
    const { lessons } = this.taken;
    return (lessons[one.lab] ?? lessons[`${this.of}-${one.lab}`.slice(0, 38)])?.gone === true;
  }
  /** The folder of the lesson that took the place of the one a folder is; null where that one ships, or none that is here took it. */
  replacedBy = (one: Component | null): Component | null => (one?.kind === 'folder' && this.isGone(one) ? this.tookPlaceOf(this.lessonOf(one)) : null);
  /** Whether a lesson that ships no longer stands where the person put it themselves, before it was replaced or since. */
  hasMoved(one: Component): boolean {
    const lesson = this.isGone(one) ? this.lessonOf(one) : null;
    return lesson !== null && this.taken!.lessons[lesson]!.moved === true;
  }
  /** Keeps whether they put it where it stands, for the folder of a lesson that ships no longer. */
  private stands(one: Component, moved: boolean): void {
    if (one.kind !== 'folder' || !this.isGone(one) || this.hasMoved(one) === moved) return;
    const lesson = this.lessonOf(one)!;
    const { moved: _, ...took } = this.taken!.lessons[lesson]!;
    this.taken = { ...this.taken!, lessons: { ...this.taken!.lessons, [lesson]: moved ? { ...took, moved: true } : took } };
    this.kept.write(TAKEN, JSON.stringify(this.taken));
  }
  /** What a lesson that took another's place was before: the component that one's words were and, where they were taken, its file and its
   *  steps. Null for any other, and while that one still ships. */
  cameFrom(lesson: string | null): (Pick<From, 'words'> & Partial<From>) | null {
    const was = lesson === null ? undefined : this.ships()?.find((one) => one.id === lesson)?.was;
    if (lesson === null || was === undefined || turnedInto(was) !== lesson) return null;
    return this.taken?.lessons[lesson]?.from ?? { words: `l-${was}` };
  }
  /** The language a lesson's folder is in, by its first file; null where it has none. */
  languageOf(folder: Component): string | null {
    const file = this.children(folder.id).find(isCode);
    return file ? languageNamed(file.name).name : null;
  }
  /** Lessons that took another's place and wait to hear whether that one was done: the component its words were, and the one theirs are. */
  get carrying(): readonly (readonly [string, string])[] {
    return this.taken?.carry ?? [];
  }
  /** Says that it was carried, so that it never is again. */
  carriedOn(): void {
    if (!this.taken?.carry) return;
    const { carry: _, ...taken } = this.taken;
    this.taken = taken;
    this.kept.write(TAKEN, JSON.stringify(taken));
  }
  /** The file of a lesson that ships. */
  fileOf = (lesson: string): Component | null => this.now.find((one) => isCode(one) && this.lessonOf(one) === lesson) ?? null;
  /** What both the person and the newer version changed of a lesson, each as it has it. */
  update(lesson: string | null): Differs[] {
    const ships = this.taken && lesson !== null && this.ships();
    return ships && !upToDate(this.taken!, ships) ? differs(this.taken!, ships, this.layer(), this.of, lesson!, this.own) : [];
  }
  /** Settles what both changed of a lesson: the newer version taken, or theirs kept. Answers each text it wrote, as it was and as it
   *  was made, for the bench to take back one change at a time, and how to put back the rest of what it changed (`unsettle`). */
  settle(lesson: string, take: boolean): Settled {
    const ships = this.taken && this.ships();
    if (!ships) return { wrote: [], back: () => {} };
    const [before, had] = [this.now, this.taken!];
    const { tree, taken, writes } = settle(had, ships, this.layer(), this.of, lesson, take, this.own);
    const wrote = writes.flatMap(([id, text]): [string, string, string][] => {
      const was = this.words(id);
      this.write(id, text);
      return was === text ? [] : [[id, was, text]];
    });
    this.taken = taken;
    this.kept.write(TAKEN, JSON.stringify(taken));
    this.become(tree);
    return { wrote, back: () => this.unsettle(lesson, had, taken, before, tree) };
  }
  /**
   * Puts back what settling an update of one lesson changed but its texts, and nothing else: its name, its file's name and its place,
   * each where it still stands as settling left it; a group's folder settling made, where nothing is in it; and what was taken of this
   * lesson alone, where nothing took it since. What was added, renamed or written since stays as it is.
   */
  private unsettle(lesson: string, had: Took, gave: Took, before: readonly Component[], left: readonly Component[]): void {
    const among = (all: readonly Component[], one: Component) => all.filter((each) => each.in === one.in).findIndex((each) => each.id === one.id);
    for (const was of before) {
      if (this.lessonOf(was) !== lesson) continue;
      const [then, now] = [left.find((one) => one.id === was.id), this.get(was.id)];
      if (!then || !now) continue;
      if ((then.name !== was.name || then.kind !== was.kind) && now.name === then.name && now.kind === then.kind) this.become(this.now.map((one) => (one.id === was.id ? { ...one, name: was.name, kind: was.kind } : one)));
      if ((then.in !== was.in || among(left, then) !== among(before, was)) && now.in === then.in) this.move(was.id, was.in, among(before, was));
    }
    const made = left.filter((one) => one.kind === 'folder' && !before.some((each) => each.id === one.id) && this.get(one.id) && !this.children(one.id).length);
    if (made.length) this.become(this.now.filter((one) => !made.some((each) => each.id === one.id)));
    const taken = this.taken;
    if (taken && had.lessons[lesson] && JSON.stringify(taken.lessons[lesson]) === JSON.stringify(gave.lessons[lesson])) {
      const order = had.order.indexOf(lesson) === gave.order.indexOf(lesson) ? taken.order : putAfter(taken.order, lesson, had.order);
      this.taken = { ...taken, order, lessons: { ...taken.lessons, [lesson]: had.lessons[lesson]! } };
      this.kept.write(TAKEN, JSON.stringify(this.taken));
    }
    this.tell();
  }
  /** How each lesson that ships stands, where it is new, changed by both or no longer shipped: by its folder, or itself where it has none. */
  markOf(one: Component): Mark | null {
    if (!this.taken) return null;
    if (!this.marked) {
      this.marked = new Map();
      const ships = this.ships();
      const same = !ships || upToDate(this.taken, ships);
      for (const id of Object.keys(this.taken.lessons)) {
        const mark: Mark | null = this.taken.lessons[id]!.gone ? 'gone' : this.taken.fresh.includes(id) ? 'new' : !same && this.update(id).length ? 'update' : null;
        if (mark) this.marked.set(id, mark);
      }
      for (const id of this.taken.fresh) if (!this.marked.has(id)) this.marked.set(id, 'new');
    }
    const lesson = this.lessonOf(one);
    return (lesson !== null && (one.kind === 'folder' || one.in === null) && this.marked.get(lesson)) || null;
  }
  /** A lesson that came since is new until it is opened. */
  seen(lesson: string | null): void {
    if (!this.taken || lesson === null || !this.taken.fresh.includes(lesson)) return;
    this.taken = { ...this.taken, fresh: this.taken.fresh.filter((one) => one !== lesson) };
    this.kept.write(TAKEN, JSON.stringify(this.taken));
    // Whoever opened it says so: what is drawn of the tree is drawn again then.
    this.marked = null;
  }
  private tell(): void {
    this.marked = null;
    for (const one of this.heard) one();
  }

  /** A lab by its id. One that came with the app and is a course's now is found by the id it had, in the part of that course. */
  private lab(id: string | undefined): Lab | null {
    return ALL.find((lab) => lab.id === id) ?? (SETS[this.of] ?? []).find((lab) => lab.id === `${this.of}-${id}`.slice(0, 38)) ?? null;
  }

  listen = (heard: () => void): (() => void) => {
    this.heard.add(heard);
    return () => this.heard.delete(heard);
  };

  /** Which of these are not in what another window made of it, before that is taken up (`again`). */
  goneFrom<T extends { id: string }>(all: readonly T[]): T[] {
    const now = read(this.kept.read(KEY), 'empty');
    return all.filter((one) => !now.some(({ id }) => id === one.id));
  }
  /** What another window made of it. */
  again(): void {
    this.now = read(this.kept.read(KEY), 'empty');
    if (this.taken || this.own) this.taken = readTaken(this.kept.read(TAKEN)) ?? this.taken;
    this.tell();
  }

  private become(next: readonly Component[]): void {
    this.now = next;
    this.kept.write(KEY, JSON.stringify(next));
    this.tell();
  }

  get all(): readonly Component[] {
    return this.now;
  }
  get = (id: string | null): Component | null => this.now.find((one) => one.id === id) ?? null;
  children = (id: string | null): Component[] => this.now.filter((one) => one.in === id);
  /** Every component as it is listed, each folder's after it. */
  listed = (from: string | null = null): Component[] => this.children(from).flatMap((one) => [one, ...this.listed(one.id)]);

  /** Whether a file is an example of its lesson: run to be looked at, and never judged. */
  isExample = (id: string | null): boolean => {
    const one = this.get(id);
    return !!one?.lab && one.lab === one.id && this.lab(one.lab)?.example === true;
  };
  /** The lab something is of: its own, or that of the folder it stands in, however deep. */
  labOf(one: Component | null): Lab | null {
    for (let at = one; at; at = this.get(at.in)) if (at.lab) return this.lab(at.lab);
    return null;
  }
  /** The lesson that ships whose last judged cell a file is, by the lesson's id: it is the cell a lesson hands its result over from. Null
   *  for any other file, a copy of that one too. */
  lastCellOf(one: Component | null): string | null {
    const own = one?.lab ? this.lab(one.lab) : null;
    const lesson = own ? this.lab(cellOf(own.id)) : null;
    if (!own || !lesson) return null;
    const last = [lesson, ...(lesson.steps ?? [])].findLast((each) => !each.example && checkable(each));
    return last?.id === own.id ? lesson.id : null;
  }
  /** The first of these kinds beside something, in the folder it stands in. */
  beside = (one: Component, kinds: readonly Kind[]): Component | null => this.children(one.in).find((each) => kinds.includes(each.kind) && !isOwn(each)) ?? null;

  /** What is in a component: what was written there, else what it came with. */
  words = (id: string): string => this.kept.read(`moonforge.code.${id}`) ?? this.came(id);
  /** What it came with: the lab's code for the lab's own file, a first line for any other. Of a lesson that ships no longer and stays where
   *  they put it, what was taken of it. */
  came(id: string): string {
    const one = this.get(id);
    const took = one?.lab === undefined ? undefined : this.taken?.lessons[cellOf(one.lab)];
    if (one?.kind === 'lesson') return this.lab(one.lab)?.lesson ?? took?.words ?? '';
    return this.lab(id)?.start ?? (one?.lab !== id ? undefined : id === cellOf(id) ? took?.code : took?.steps?.find((step) => step.id === id)?.code) ?? '';
  }
  write(id: string, text: string): void {
    this.kept.write(`moonforge.code.${id}`, text, this.words(id));
    this.marked = null;
  }

  /** Writes what was changed in a text of a part that is not open. As where it is open (`Bench.write`), what a file had before its first
   *  change is noted as a run, which says that it was changed, also where it is put back since. */
  change(id: string, text: string): void {
    const runs = new Runs(this.kept);
    const was = this.words(id);
    if (isCode(this.get(id)) && !runs.of(id).length && text !== was) runs.note(id, { code: was });
    this.write(id, text);
  }
  /** The files of this part whose answers were right. */
  get right(): ReadonlySet<string> {
    return rightIn(this.kept.read(RIGHT));
  }
  /** Those that were right until their code changed as it shipped, and are to be answered again. */
  get toAnswerAgain(): ReadonlySet<string> {
    return againOf(this.kept);
  }
  /** What was done of these components goes with them to this part from the one they stood in (progress.ts). `was` and `now` say the line a
   *  lesson has among those done, there and here. */
  takeMarks(from: Tree, ids: readonly string[], was: (lesson: string) => string, now: (lesson: string) => string): void {
    carryMarks(this.kept.whole ?? this.kept, { store: from.kept, line: was }, { store: this.kept, line: now }, ids);
  }

  /** A name nothing beside it has: `program.s`, then `program 2.s`. */
  private free(name: string, beside: string | null): string {
    const taken = new Set(this.children(beside).map((one) => one.name.toLowerCase()));
    const [, stem, end] = /^(.*?)(\.[a-z]+)?$/.exec(name)!;
    let free = name;
    for (let n = 2; taken.has(free.toLowerCase()); n += 1) free = `${stem} ${n}${end ?? ''}`;
    return free;
  }
  /** Why a name cannot be given there, in a sentence; `but` is what is to have it, by its id where it is here. A lesson and the one that
   *  took its place may stand side by side with one name, so that either can be moved beside the other. */
  refuses = (name: string, beside: string | null, but: string | Component = ''): string | null => {
    if (!name.trim()) return 'It needs a name.';
    const own = typeof but === 'string' ? this.get(but) : but;
    const old = !!this.replacedBy(own);
    const taken = this.children(beside).some((one) => one.id !== own?.id && one.name.toLowerCase() === name.trim().toLowerCase() && !!this.replacedBy(one) === old);
    return taken ? `There is one called ${name.trim()} here already.` : null;
  };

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
  /** What a lesson is called: its folder, the lab it is where it is the part's own at its top, or itself where it stands in none. */
  titleOf = (lesson: Component): string => (isOwn(lesson) ? lesson.name : (this.get(lesson.in)?.name ?? (lesson.in === null && lesson.lab ? (this.lab(lesson.lab)?.title ?? this.taken?.lessons[lesson.lab]?.title) : undefined) ?? lesson.name));
  /** Whether a lesson is a notebook: made as one, or with something in it that runs. */
  isBook = (one: Component): boolean => one.kind === 'lesson' && (one.book === true || (one.lab ? writesCode : isNotebook)(this.words(one.id)));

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

  /** Puts something in a folder (null: the top) at a place among what is there without it: nothing, or why not. A lesson that ships no
   *  longer is then where they put it, and stays there; `moved` is false where a move is undone and it had not been moved before. */
  move(id: string, into: string | null, index: number, moved = true): string | void {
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
    this.stands(one, moved);
    this.become([...rest.slice(0, at), { ...one, in: into }, ...rest.slice(at)]);
  }
  /** Moves something back to where it was, as a move is undone: to the top where that folder is gone, or was put in it since; and with a free
   *  name where another there has its own by now. Whether it is here to be moved. */
  moveBack(id: string, into: string | null, index: number, moved: boolean): boolean {
    const one = this.get(id);
    if (!one) return false;
    const to = this.folderOf(into, id);
    if (this.refuses(one.name, to, id)) this.rename(id, this.free(one.name, to));
    return this.move(id, to, index, moved) === undefined;
  }
  /** A folder something goes back into: null, the top, where it is gone, or stands in that thing itself. */
  private folderOf(into: string | null, id: string): string | null {
    if (this.get(into)?.kind !== 'folder') return null;
    for (let at = this.get(into); at; at = this.get(at.in)) if (at.id === id) return null;
    return into;
  }

  /** One with all that is in it, as it is carried to another part: each component, and the words of each that has words. */
  carried(id: string): Carried | null {
    const one = this.get(id);
    if (!one) return null;
    const all = [one, ...this.listed(id)];
    const from = new Map(all.flatMap(({ lab }) => (lab !== undefined && this.fromOf(lab) ? [[lab, this.fromOf(lab)!] as const] : [])));
    return { ...(from.size ? { from } : {}), all, words: all.filter((each) => each.kind !== 'folder' && each.kind !== 'conversation').map((each) => [each.id, this.words(each.id)] as const), drafts: all.map((each) => [each.id, this.drafts(each.id)] as const) };
  }
  private drafts = (id: string): string => this.kept.read(draftOf(`moonforge.code.${id}`)) ?? '';
  /** What was carried from another part, put in a folder (null: the top) at the end, all that is in it with it: nothing, or why not. In a
   *  part of one's own each lesson that ships goes on being followed, where nothing in it is theirs as it comes. `back` where a move is
   *  undone: one that was followed here before is followed as it was, and it goes to the top where its folder is gone, with a free name
   *  where another has its own by now. */
  bring({ all, words, drafts, from }: Carried, into: string | null, back = false): string | void {
    if (!all[0]) return 'There is nothing to bring.';
    let [one] = all as [Component];
    if (back) into = this.folderOf(into, one.id);
    if (into !== null && this.get(into)?.kind !== 'folder') return 'Only a folder holds other things.';
    if (all.some((each) => this.get(each.id))) return 'It is here already.';
    const why = this.refuses(one.name, into, one);
    if (why && !back) return why;
    if (why) one = { ...one, name: this.free(one.name, into) };
    this.stands(one, true);
    for (const [id, text] of words) this.write(id, text);
    for (const [id, said] of drafts) if (said !== this.drafts(id)) this.kept.write(draftOf(`moonforge.code.${id}`), said);
    const was = this.now;
    this.now = [...was, { ...one, in: into }, ...all.slice(1)];
    const lessons = all.flatMap(({ lab }) => (lab === undefined || (back && this.taken?.lessons[cellOf(lab)]) ? [] : [cellOf(lab)]));
    const taken = lessons.length ? this.recorded(new Set(lessons), (lesson) => from?.get(lesson)) : null;
    if (taken && JSON.stringify(taken) !== JSON.stringify(this.taken)) {
      this.taken = taken;
      this.kept.write(TAKEN, JSON.stringify(taken));
    }
    this.become(this.now);
  }

  /** Takes one out, a folder with all that is in it. What was in them is kept, for as long as it may be put back. */
  remove(id: string): Taken | string {
    const one = this.get(id);
    if (!one) return 'That is not here any more.';
    const gone = [one, ...this.listed(id)];
    if (gone.some((each) => each.kind === 'conversation')) return 'A part has its one conversation, which stays with it.';
    const taken: Taken = { gone, order: this.stood(), took: this.taken };
    OUT.set(this.kept.whole ?? this.kept, [...this.out, taken]);
    OUT_OF.set(taken, this.kept.part);
    this.become(this.now.filter((each) => !gone.includes(each)));
    return taken;
  }
  /** What was taken out of any part of this store and was not put back. */
  private get out(): readonly Taken[] {
    return OUT.get(this.kept.whole ?? this.kept) ?? [];
  }
  /** Whether anything is here but its conversation, or something was said in that. */
  get isUsed(): boolean {
    return this.now.some((one) => one.kind !== 'conversation') || this.kept.read(TALKED) !== null;
  }
  /** Whether something was deleted or moved from here and is not back: its own Undo may still put it here. */
  get isMissing(): boolean {
    return this.out.some((taken) => OUT_OF.get(taken) === this.kept.part && taken.gone.some((one) => !this.get(one.id)));
  }
  /** All there is, in its order, with what is out of this part where it would stand. */
  private stood(): readonly Component[] {
    let all = this.now;
    for (const { gone, order } of [...this.out].reverse()) {
      // A store does not say which part it is of: what stood with nothing that is here was taken out of another.
      if (!order.some((one) => one.kind !== 'conversation' && this.get(one.id))) continue;
      for (const one of gone) if (!all.some((each) => each.id === one.id)) all = placed(all, one, order);
    }
    return all;
  }
  /** Puts back what was taken out, and changes nothing else: what was made, renamed or moved since stays as it is, and what is here again
   *  already is left where it is. Where its name was taken since, it comes back with a free one. */
  putBack(taken: Out): void {
    const back = taken.gone.filter((one) => !this.get(one.id));
    if (!back.length) return;
    // It may be put back by what was written down of it, which is another object than the one that was handed out.
    OUT.set(this.kept.whole ?? this.kept, this.out.filter((one) => OUT_OF.get(one) !== this.kept.part || one.gone[0]!.id !== taken.gone[0]!.id));
    this.tookAgain(taken.took, new Set(back.flatMap(({ lab }) => (lab === undefined || this.hasLesson(cellOf(lab)) ? [] : [cellOf(lab)]))));
    for (const one of back) {
      const all = placed(this.now, one, taken.order);
      const into = all.find((each) => each.id === one.id)!.in;
      // In a folder that comes back with it, no name was taken since.
      const name = !back.some((each) => each.id === into) && this.refuses(one.name, into, one) ? this.free(one.name, into) : one.name;
      this.now = all.map((each) => (each.id === one.id ? { ...each, name } : each));
    }
    // Of a lesson that ships no longer nothing else has the texts they never wrote.
    for (const { id, kind } of back) if (kind !== 'folder' && this.isGone(this.get(id)) && this.kept.read(`moonforge.code.${id}`) === null) this.write(id, this.words(id));
    this.become(this.now);
  }
  /** What was taken of these lessons as it was when they went, where they were passed over while they were out (`merge`): an update that
   *  waited to be settled waits still. One that ships no longer would go again by itself: they put it back, so it is kept, as one they
   *  changed is. */
  private tookAgain(had: Out['took'], lessons: ReadonlySet<string>): void {
    const was = this.taken;
    const ships = this.own ? null : this.ships();
    for (const id of lessons) {
      const took = had?.lessons[id];
      if (!had || !took || JSON.stringify(took) === JSON.stringify(this.taken?.lessons[id])) continue;
      const now = this.taken ?? { order: [], lessons: {}, fresh: [] };
      this.taken = { ...now, order: putAfter(now.order, id, had.order), lessons: { ...now.lessons, [id]: ships && !ships.some((one) => one.id === id) ? { ...took, gone: true } : took } };
    }
    if (this.taken !== was) this.kept.write(TAKEN, JSON.stringify(this.taken));
  }
}
