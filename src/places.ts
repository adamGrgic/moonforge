// Workspaces, the projects in each, and the parts a project is divided into. A part is a place of its own: its code, where in its
// lessons it is and what was asked there are kept apart from every other's. Pure but for where it is kept.

import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { Shared } from './shared.ts';
import type { Group, Pack } from './course/packs.ts';
import type { Begins, Component } from './tree.ts';
import { isCode, isKnownOf, PICTURES, SETS, shippedIds, Tree } from './tree.ts';
import { LABS } from './labs.ts';
import { DOT, numberOf, opens, titleOf } from './names.ts';
import { againOf, askAgain, carryMarks, DONE, doneIn, HAD, LEFT, lessonsKept, markDone, markRight, noteHad, noteLeft, RIGHT, rightIn } from './progress.ts';
import { sameCode } from './samecode.ts';
import { lessonOf } from './steps.ts';
import { wordsIn } from './before.ts';
import { lineOf, ofLine } from './dropping.ts';
import type { Open } from './tabbed.ts';
import { replaced, TABBED, tabsKept, tabsSaid } from './tabbed.ts';
import { carryIn, carrySteps, STEPS_NAMED } from './restepped.ts';
import { readTaken } from './updates.ts';

export interface Part {
  id: string;
  name: string;
  /** What it begins with; the labs where nothing is said. */
  begins?: Begins;
}
export interface Project {
  id: string;
  name: string;
  parts: readonly Part[];
  /** The part last open in it, which is gone back to. */
  last: string;
}
export interface Workspace {
  id: string;
  name: string;
  projects: readonly Project[];
  /** The project last open in it, which is gone back to. */
  last: string;
}

const KEY = 'moonforge.workspaces';
/** The names the projects and parts that ship had when they were last taken, and which came since (docs/decisions/0015). */
const SHIPPED = 'moonforge.shipped';
interface Shipped {
  projects: Record<string, string>;
  parts: Record<string, { name: string; gone?: true }>;
  /** Parts that came since and are not gone to yet. */
  fresh: string[];
}
function readShipped(text: string | null): Shipped | null {
  try {
    const said = JSON.parse(text ?? '') as Shipped;
    if (typeof said.projects !== 'object' || typeof said.parts !== 'object' || !said.projects || !said.parts) return null;
    return { projects: said.projects, parts: said.parts, fresh: Array.isArray(said.fresh) ? said.fresh : [] };
  } catch {
    return null;
  }
}
/** A part that comes with the app or a package: it begins with the lessons of its own id, or it is the first, of the labs. A part of
 *  somebody's own, or any copy of one that ships, has an id of its own, and what ships comes to it only in the lessons that stand in it: to
 *  one in which nothing is theirs (docs/decisions/0040), and to one whose place another took (0039). */
export const shipped = (part: Part): boolean => (part.id === FIRST ? part.begins === undefined || part.begins === 'labs' : part.begins === part.id);
/** How a project or a part that ships stands for a person. */
export type PlaceMark = 'new' | 'update' | 'gone';
/** Where the projects were kept while each was called a workspace, and its parts projects. It is read once, and left as it is. */
const BEFORE = 'moonforge.places';
/** The workspace there is from the first, and the one opened. The courses that come with the app are put into it; those of a package
 *  beside it are each a workspace of their own. */
const HOME = { id: 'home', name: 'AI Fundamentals' };
/** Said among what came, once the first workspace is called AI Fundamentals: before, it was Learning, which is changed once where it
 *  is still so, and never where somebody named it. */
const FUNDAMENTALS = 'fundamentals';
const renamedHome = (all: Workspace[], came: readonly string[] | undefined): Workspace[] =>
  came?.includes(FUNDAMENTALS) || all.some((one) => one.name === HOME.name) ? all : all.map((one) => (one.id === HOME.id && one.name === 'Learning' ? { ...one, name: HOME.name } : one));
/** The part there is from the first: what was made before there were projects is in it. */
export const FIRST = 'first';
/** Where parts of rocketfactory were tried while the app came with it. Its labs are a package of their own now, beside the app, whose
 *  project and workspace have these ids: what somebody made in the one they had is found there. */
const ENGINE: Part = { id: 'rocketfactory', name: 'First steps', begins: 'rocketfactory' };
const ENGINES: Project = { id: 'rocketfactory', name: 'rocketfactory', parts: [ENGINE], last: ENGINE.id };
const ENGINE_SPACE = { id: 'rocketfactory', name: 'rocketfactory' };
/** Said among what came, once that is a project of its own: before, the two stood in one, called Learning. */
const APART = 'apart';
/** Said among what came, once the rocketfactory project is in a workspace of its own: before, it stood in Learning. A course of a
 *  package is said as `in:` and its project's id. */
const OWN_SPACE = 'rfspace';
/** Said among what came once a part still called First steps, and holding only what shipped, has given way to its lessons: each a part of
 *  its own, numbered in the series of its project's parts (docs/decisions/0034). Once, and never where somebody renamed the part or put
 *  anything of theirs in it. */
const ONE_SERIES = 'series';
/** What has come since, each put in once: a part with the project it is of, and the workspace that is in where it is not Learning. Whoever
 *  deleted that project is not given it again. */
const SINCE: readonly { project: { id: string; name: string }; part: Part; in?: { id: string; name: string }; was?: readonly string[] }[] = [
  { project: { id: 'gpus', name: 'GPUs' }, part: { id: 'gpu1', name: '3 · What a GPU is', begins: 'gpu1' } },
  { project: { id: 'gpus', name: 'GPUs' }, part: { id: 'gpu2', name: '4 · Thinking in parallel', begins: 'gpu2' } },
];
type Offered = typeof SINCE;
/** The first lessons, which stood in the first part: each a part of its own that is the lesson, with no folder, Assembly's first and the
 *  two that draw a picture GPUs' first, before what a GPU is (docs/decisions/0024, 0034). Whoever was given the part they stood in is not
 *  given them again: the first part, or GPUs' part of the two, which was called First steps. */
const LESSONS: Offered = [
  ...LABS.filter((lab) => lab.kind === 'assembly').map((lab) => ({ project: { id: 'learning', name: 'Assembly' }, part: { id: lab.id, name: lab.title, begins: lab.id }, was: [FIRST] })),
  ...SETS[PICTURES]!.map((lab) => ({ project: { id: 'gpus', name: 'GPUs' }, part: { id: lab.id, name: lab.title, begins: lab.id }, was: [FIRST, PICTURES] })),
];
/** Said among what came where Assembly began with its first lessons as parts: there, a lesson that comes later is a part too. */
const LESSONS_APART = 'lessons';
/** Said among what came once the marks that older moves left behind were given back (`leftBehind`). */
const MARKS_BACK = 'marks';
/** What came, as `since` reads it: whoever began before the first lessons were parts has them in the first part. */
const held = (came: readonly string[] = []): string[] => (came.includes(LESSONS_APART) ? [...came] : [FIRST, ...came]);
/** Whether somebody was given a part already: it, or any of the parts it was made of, as a course joined to a project as one part was
 *  made of the parts it had while it was a project of its own (docs/decisions/0024). */
const given = ({ part, was = [] }: Offered[number], came: readonly string[]): boolean => came.includes(part.id) || was.some((one) => came.includes(one));
/** What somebody has been given, with what they had before: the parts' ids. */
const cameWith = (offered: Offered, before: readonly string[] = []): string[] => [...new Set([APART, FUNDAMENTALS, ONE_SERIES, ...before, ...movesOf(offered).flatMap(({ mark, into }) => [mark, spaceMark(into.id)]), ...offered.map(({ part }) => part.id)])];
/** Said among what came, once a workspace of its own was given: what is of it goes there once, and never where somebody deleted it. */
const spaceMark = (id: string): string => `space:${id}`;
/** What went with a package that was taken away, and is offered again now: a part that was given and is not here, and that the record of
 *  what ships has let go of. One the person deleted is in that record still, and does not come back (`takeUp`), nor does one they have
 *  in the part it was made of. */
const broughtBack = (offered: Offered, all: readonly Workspace[], came: readonly string[] = [], record: Shipped | null): ReadonlySet<string> => {
  if (!record) return new Set();
  const [here, had] = [new Set(all.flatMap((one) => one.projects).flatMap((one) => one.parts).map((one) => one.id)), held(came)];
  return new Set(offered.filter(({ part: { id }, was = [] }) => came.includes(id) && !record.parts[id] && !here.has(id) && !was.some((one) => had.includes(one))).map(({ part }) => part.id));
};
const ofPacks = (packs: readonly Pack[]): Offered => packs.flatMap(({ id, name, parts, in: space }) => parts.map((part) => ({ project: { id, name }, part: { id: part.id, name: part.name, begins: part.id }, ...(space ? { in: space } : {}), ...(part.was ? { was: part.was } : {}) })));
/** Something put before the first of these that ships after it, or at their end: `order` is the place of each in what ships, -1 for one of
 *  the person's own. */
const inPlace = <T extends { id: string }>(all: readonly T[], one: T, order: (id: string) => number): T[] => {
  const at = all.findIndex((each) => order(each.id) > order(one.id));
  return again(all, one, at < 0 ? all.length : at);
};
/** A part as it is given: one numbered as it ships is numbered by its place among the parts it joins, as where one before it in what
 *  ships, such as GPUs' first lessons, stands in the first part instead. */
const placed = (part: Part, among: readonly Part[]): Part => (numberOf(part.name) ? { ...part, name: `${among.length + 1}${DOT}${titleOf(part.name)}` } : part);
/** The parts that open their project: the first that ships of it, with no number, before one numbered 1 (docs/decisions/0047). Such a part is
 *  given at its place, also to whoever has the others, and is not counted by the numbers of those after it. */
const openingsOf = (offered: Offered): ReadonlySet<string> =>
  new Set([...new Set(offered.map((one) => one.project.id))].flatMap((project) => {
    const parts = offered.filter((one) => one.project.id === project).map((one) => one.part);
    return opens(parts.map((one) => one.name)) ? [parts[0]!.id] : [];
  }));
/** What came and was not given yet, put in: a part goes to the project it is of, wherever that is, and a new project to the workspace it
 *  says, made where it is not there, or else to Learning. What went with its package and is `back` is given again, at its place among
 *  what ships. */
function since(all: readonly Workspace[], offered: Offered, came: readonly string[] = [], back: ReadonlySet<string> = new Set()): Workspace[] {
  let now = [...all];
  const holding = (project: string) => now.find((one) => one.projects.some((each) => each.id === project));
  const partAt = (id: string) => offered.findIndex((one) => one.part.id === id);
  const projectAt = (id: string) => offered.findIndex((one) => one.project.id === id);
  const openings = openingsOf(offered);
  const counted = (parts: readonly Part[]) => parts.filter((one) => !openings.has(one.id));
  /** A part among those of its project: one that is back at its place, with the number of that place, an opening at its place too, and any
   *  other that is new at the end. */
  const joined = (parts: readonly Part[], part: Part): Part[] => {
    if (!back.has(part.id) && !openings.has(part.id)) return [...parts, placed(part, counted(parts))];
    const next = inPlace(parts, part, partAt);
    return next.map((one, at) => (one === part ? placed(part, counted(next.slice(0, at))) : one));
  };
  for (const one of offered) {
    const { project, part, in: space } = one;
    if (!back.has(part.id) && given(one, came)) continue;
    const holder = holding(project.id);
    const siblings = offered.filter((each) => each.project.id === project.id);
    if (holder) now = now.map((one) => (one === holder ? { ...one, projects: one.projects.map((each) => (each.id === project.id ? { ...each, parts: joined(each.parts, part) } : each)) } : one));
    // A project that was deleted is not made again, and one that went with its package is; first lessons that a person has in the first
    // part say nothing of that.
    else if (siblings.some((each) => back.has(each.part.id)) || !siblings.some((each) => given(each, came.filter((one) => one !== FIRST)))) {
      const made: Project = { ...project, parts: [placed(part, [])], last: part.id };
      const into = now.find((one) => one.id === (space ?? HOME).id) ?? (space ? null : now[0]);
      now = into ? now.map((one) => (one === into ? { ...one, projects: back.has(part.id) ? inPlace(one.projects, made, projectAt) : [...one.projects, made] } : one)) : [...now, { ...space!, projects: [made], last: made.id }];
    }
  }
  return now;
}
/** What a lesson had in the part it stood in, which goes with it to the part it is now: the text kept of each of its pieces (its own
 *  words, its code and its steps') and the drafts beside each, their runs, which of them were right or are to be answered again, whether it
 *  was open, and its line among the lessons done. The marks are taken from where they were, as in a person's own move (`carryMarks`); all
 *  else stays behind and is not read again. `open` is false where what is open there stays. */
function carry(kept: Kept, from: string, to: string, pieces: readonly Component[], open = true): void {
  const [here, there] = [keptIn(kept, from), keptIn(kept, to)];
  const ids = new Set(pieces.map((one) => one.id));
  for (const one of pieces)
    for (const key of [`moonforge.code.${one.id}`, `moonforge.draft.${one.id}`, `moonforge.runs.${one.id}`, `moonforge.ran.${one.id}`]) {
      const text = here.read(key);
      if (text !== null) there.write(key, text);
    }
  carryMarks(kept, { store: here, line: (one) => lineOf(from, one) }, { store: there, line: (one) => lineOf(to, one) }, [...ids]);
  // Its folder is not there now: the part is the lesson.
  const last = here.read('moonforge.open')?.replace(/^f-/, 'l-') ?? null;
  if (open && last !== null && ids.has(last)) there.write('moonforge.open', last);
}

/** A mark an older move left behind, and where it is given back: that a lesson is done, by its words, or that a file is right or is to be
 *  answered again. */
export interface GivenBack {
  what: 'done' | 'right' | 'again';
  id: string;
  from: string;
  to: string;
}
/** The marks that name a part which no longer holds what they are of, where exactly one part does and says nothing of it itself. An app
 *  before this took a lesson's words along as a person moved it, and not what was done of it. `others` are parts that may be gone by now,
 *  and `made` says which parts one was made of: what was done in those the app itself carried to it. */
function leftBehind(kept: Shared, parts: readonly Part[], others: readonly string[], made: (part: string) => readonly string[]): GivenBack[] {
  const trees = new Map(parts.map((part) => [part.id, treeIn(kept, part)]));
  const holders = new Map<string, Part[]>();
  for (const part of parts) for (const { id } of trees.get(part.id)!.all) holders.set(id, [...(holders.get(id) ?? []), part]);
  /** The one part that holds something, where that is not the part the mark names. */
  const now = (id: string, from: string): Part | null => {
    const [to, ...more] = holders.get(id) ?? [];
    return to && !more.length && to.id !== from && !made(to.id).includes(from) ? to : null;
  };
  const found = new Map<string, GivenBack>();
  const give = (one: GivenBack) => void (found.has(one.id) || found.set(one.id, one));
  const done = doneIn(kept.read(DONE));
  const lines = [...done].map(ofLine);
  for (const { part, component } of lines) {
    const to = component === null ? null : now(component, part);
    if (to && !done.has(lineOf(to.id, component!))) give({ what: 'done', id: component!, from: part, to: to.id });
  }
  /** Whether a step has other code where it stands than it was moved with, though nothing in its lesson was the person's: newer code came
   *  with an update since, when nothing said there that it had been right. */
  const changed = (id: string, from: string, to: Part): boolean => {
    const [tree, code] = [trees.get(to.id)!, keptIn(kept, from).read(`moonforge.code.${id}`)];
    const one = tree.get(id);
    if (code === null || !isCode(one) || one.lab !== id || lessonOf(id) === id || shipped(to) || !tree.hasTaken(lessonOf(id))) return false;
    return !sameCode({ kind: one.kind, file: one.name, code }, { kind: one.kind, file: one.name, code: tree.came(id) });
  };
  const froms = new Set([...parts.map((one) => one.id), ...lines.map((one) => one.part), ...others]);
  // What is to be answered again is looked for first: it was right before it was that.
  for (const what of ['again', 'right'] as const)
    for (const from of froms) {
      const own = keptIn(kept, from);
      for (const id of what === 'again' ? againOf(own) : rightIn(own.read(RIGHT))) {
        const to = now(id, from);
        if (!to || trees.get(to.id)!.right.has(id) || trees.get(to.id)!.toAnswerAgain.has(id)) continue;
        give({ what: what === 'right' && changed(id, from, to) ? 'again' : what, id, from, to: to.id });
      }
    }
  return [...found.values()];
}

/** A new lesson, as it is offered: its title has no number. */
export interface NewLesson {
  id: string;
  title: string;
}
/** The new lessons of one course that are to be had in a part of the person's own, the one that holds most of it (docs/decisions/0041). */
export interface NewLessons {
  part: Part;
  course: { id: string; name: string };
  /** Those not answered yet, which a line at the end of the part offers. */
  lessons: readonly NewLesson[];
  /** Those they answered Not now to, which the menu of the part still has. */
  left: readonly NewLesson[];
  /** Every lesson of the course in the order it ships them, each with the one whose place it took and the folder it ships in. */
  order: readonly { id: string; was?: string; group?: Group }[];
}
type Lesson = (typeof SETS)[string][number] & { group?: Group };
/** Whether a lesson is among these, by its own id or by that of the one whose place it took: it is that lesson still. */
const isAmong = (all: ReadonlySet<string>, { id, was }: Lesson): boolean => all.has(id) || (was !== undefined && all.has(was));
/** What is made of some things, made again only once one of them is another. */
const madeOf = <T>(): ((from: readonly unknown[], make: () => T) => T) => {
  let last: { from: readonly unknown[]; made: T } | null = null;
  return (from, make) => {
    if (last?.from.length !== from.length || from.some((one, at) => one !== last!.from[at])) last = { from, made: make() };
    return last!.made;
  };
};

/** The lessons that ship, in the part they stood in, that is a part of its own now: each, which it is by the lab's id. */
export const lessonsIn = (all: readonly Component[]): string[] => [...new Set(all.flatMap((one) => (one.lab ? [lessonOf(one.lab)] : [])))];

/** Each part still called First steps that holds only what shipped, given way to its lessons, each a part of its own in the project it
 *  ships in: at its place there, or before the first part that ships after it. A part that ships, numbered, is numbered again by its
 *  place where it had the number of the place it had; any other name is left as it is. Null where there was none. */
function unfolded(kept: Kept, all: readonly Workspace[], offered: Offered): Workspace[] | null {
  let now = [...all];
  const order = (id: string) => offered.findIndex((one) => one.part.id === id);
  const projects = () => now.flatMap((one) => one.projects);
  const tried = new Set<string>();
  for (;;) {
    const from = projects().find((one) => one.parts.some((each) => !tried.has(each.id) && shipped(each) && titleOf(each.name) === 'First steps'));
    if (!from) break;
    const part = from.parts.find((each) => !tried.has(each.id) && shipped(each) && titleOf(each.name) === 'First steps')!;
    tried.add(part.id);
    const tree = treeIn(kept, part);
    // Anything of theirs in it, a lesson, a file or an output kept, and it stays as it is.
    const ships = shippedIds(part.begins ?? 'labs');
    if (tree.all.some((one) => !ships.has(one.id))) continue;
    // Nor where a lesson's own words were changed from what ship: they are kept to be read where they were written.
    if (tree.all.some((one) => one.kind === 'lesson' && tree.words(one.id) !== tree.came(one.id))) continue;
    const going = lessonsIn(tree.all).map((lab) => ({ lab, to: offered.find((one) => one.part.begins === lab && one.was?.includes(part.id)) }));
    if (!going.length || going.some(({ to }) => !to)) continue;
    // A project that was deleted is not made again, nor a part given twice; and the project it is in keeps a part.
    if (going.some(({ to }) => !projects().some((one) => one.id === to!.project.id)) || going.some(({ to }) => projects().some((one) => one.parts.some((each) => each.id === to!.part.id)))) continue;
    if (from.parts.length === 1 && going.every(({ to }) => to!.project.id !== from.id)) continue;
    const opened = tree.get(keptIn(kept, part.id).read('moonforge.open'))?.lab;
    const open = opened === undefined ? undefined : lessonOf(opened);
    for (const { lab, to } of going) carry(kept, part.id, to!.part.id, tree.all.filter((one) => one.lab !== undefined && lessonOf(one.lab) === lab));
    const before = new Map(projects().map((one) => [one.id, one.parts.map((each) => each.id)]));
    now = now.map((space) => ({
      ...space,
      projects: space.projects.map((project) => {
        const mine = going.filter(({ to }) => to!.project.id === project.id).map(({ lab, to }) => ({ lab, part: to!.part }));
        if (!mine.length && project.id !== from.id) return project;
        let parts = [...project.parts];
        if (project.id === from.id) parts.splice(parts.indexOf(part), 1, ...mine.map((one) => one.part));
        else
          for (const { part: one } of mine) {
            const at = parts.findIndex((each) => order(each.id) > order(one.id));
            parts.splice(at < 0 ? parts.length : at, 0, one);
          }
        const had = before.get(project.id)!;
        parts = parts.map((one, at) => {
          const made = mine.some((each) => each.part === one);
          const was = had.indexOf(one.id);
          const again = made ? numberOf(one.name) !== null : shipped(one) && numberOf(one.name)?.n === was + 1 && was !== at;
          return again ? { ...one, name: `${at + 1}${DOT}${titleOf(one.name)}` } : one;
        });
        const last = project.last === part.id ? (mine.find((one) => one.lab === open) ?? mine[0])?.part.id ?? parts[0]!.id : project.last;
        return { ...project, parts, last };
      }),
    }));
  }
  return tried.size && JSON.stringify(now) !== JSON.stringify(all) ? now : null;
}
/** What is read, with the parts called First steps unfolded, once: written at once, so that what was carried is never carried again over
 *  what was done since. */
function unfolding(kept: Kept, read: All, came: readonly string[] | undefined, offered: Offered): All {
  if (came?.includes(ONE_SERIES)) return read;
  const all = unfolded(kept, read.all, offered);
  if (!all) return read;
  const next = { ...read, all };
  kept.write(KEY, JSON.stringify(next));
  return next;
}

interface All {
  at: string;
  all: Workspace[];
  /** The parts that came with the app and were put in, so that none is put in twice. */
  came?: string[];
}
/** The same, with one part of them all open. */
const goneTo = (now: All, part: string): All => {
  const space = now.all.find((one) => one.projects.some((each) => each.parts.some(({ id }) => id === part)));
  if (!space) return now;
  const projects = space.projects.map((one) => (one.parts.some(({ id }) => id === part) ? { ...one, last: part } : one));
  const project = projects.find((one) => one.parts.some(({ id }) => id === part))!;
  return { ...now, at: space.id, all: now.all.map((one) => (one === space ? { ...one, projects, last: project.id } : one)) };
};
/** A lesson that was done, by the component its words were, and the one that took its place; or one that stands in another part now, and
 *  the part it `left`. */
interface Turned {
  was: string;
  now: Open;
  left?: string;
}
/** The projects of one workspace, and which of them is open. */
interface Projects {
  at: string;
  all: Project[];
}
/** The project the app comes with, Assembly: its first lessons come as its first parts, and courses may join it, numbered after them. */
const FIRSTS: Project = { id: 'learning', name: 'Assembly', parts: [], last: LESSONS[0]!.part.id };
/** The names of the parts the app gives a project itself, by the project's id: the parts of its own course in Markdown, and the course
 *  that joins it, are numbered after them. */
export const GIVEN: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  [...new Set([...LESSONS, ...SINCE].map(({ project }) => project.id))].map((id) => [id, [...LESSONS, ...SINCE].filter(({ project }) => project.id === id).map(({ part }) => part.name)]),
);
const beginsWith = (offered: Offered): All => ({ at: HOME.id, all: since([{ ...HOME, projects: [FIRSTS], last: FIRSTS.id }], offered), came: cameWith(offered, [LESSONS_APART, STEPS_NAMED, MARKS_BACK]) });

interface Move {
  project: string;
  into: { id: string; name: string };
  /** Said among what came once it is done, so that it is done once. */
  mark: string;
}
/** The projects that go to a workspace of their own: rocketfactory, and each course of a package that is one. */
const movesOf = (offered: Offered): Move[] => [
  { project: ENGINES.id, into: ENGINE_SPACE, mark: OWN_SPACE },
  ...offered.flatMap(({ project, in: into }) => (into ? [{ project: project.id, into, mark: `in:${project.id}` }] : [])),
].filter((one, at, all) => all.findIndex((each) => each.project === one.project) === at);

/** Whether what is of a workspace that was never given stands in the workspace of another package: both gave one id, and the first of them
 *  named it. All that was given of it is there, beside what is that one's own. */
function strayed(id: string, all: readonly Workspace[], moves: readonly Move[], came: readonly string[] = []): boolean {
  if (came.includes(spaceMark(id)) || all.some((one) => one.id === id)) return false;
  const given = moves.filter((one) => one.into.id === id && came.includes(one.mark));
  return given.length > 0 && all.some((space) => {
    const has = ({ project }: Move) => space.projects.some((one) => one.id === project);
    return given.every(has) && moves.some((one) => one.into.id === space.id && has(one));
  });
}

/** A project that is in a workspace with others, where it now has one of its own, goes there with all that was made in it: rocketfactory,
 *  a course of a package that was given to Learning before packages were workspaces, and one that was given to another package's
 *  (`strayed`). Once each, and not where it was deleted or somebody has a workspace of that name already. Whoever was in it is in it
 *  still. */
function ownSpace({ at, all, came }: All, moves: readonly Move[]): All {
  let now = { at, all, came };
  for (const { project, into, mark } of moves) {
    if ((came?.includes(mark) && !strayed(into.id, all, moves, came)) || now.all.some((one) => one.id !== into.id && one.name.toLowerCase() === into.name.toLowerCase())) continue;
    const from = now.all.find((one) => one.id !== into.id && one.projects.length > 1 && one.projects.some((each) => each.id === project));
    if (!from) continue;
    const moved = from.projects.find((one) => one.id === project)!;
    const rest = from.projects.filter((one) => one !== moved);
    const left = now.all.map((one) => (one === from ? { ...one, projects: rest, last: one.last === moved.id ? rest[0]!.id : one.last } : one));
    const there = left.find((one) => one.id === into.id);
    const open = now.at === from.id && from.last === moved.id;
    now = {
      at: open ? into.id : now.at,
      all: there ? left.map((one) => (one === there ? { ...one, projects: [...one.projects, moved], last: open ? moved.id : one.last } : one)) : [...left, { ...into, projects: [moved], last: moved.id }],
      came,
    };
  }
  return now;
}

/** An id nobody sees: letters and digits alone, since it names files and a channel. */
const fresh = (): string => Array.from(crypto.getRandomValues(new Uint8Array(10)), (one) => (one % 36).toString(36)).join('');

export const isOne = (one: unknown): one is Part => typeof (one as Part)?.id === 'string' && /^[a-z0-9]{1,24}$/.test((one as Part).id) && typeof (one as Part).name === 'string';
export const isProject = (one: unknown): one is Project => isOne(one) && Array.isArray((one as unknown as Project).parts) && (one as unknown as Project).parts.length > 0 && (one as unknown as Project).parts.every(isOne);

/** The one that held both, as two: the first is what it is of, and rocketfactory goes to its own with all that was made in it. Once, and
 *  only as far as they still are as they came: what somebody has named or moved stays so. */
function apart({ at, all }: Projects): Projects {
  const named = (name: string) => all.some((one) => one.name.toLowerCase() === name.toLowerCase());
  const called = all.map((one) => (one.id === FIRSTS.id && one.name === 'Learning' && !named('Assembly') ? { ...one, name: 'Assembly' } : one));
  const from = called.find((one) => one.parts.some((each) => each.id === ENGINE.id));
  if (!from || from.parts.length === 1 || named(ENGINES.name) || all.some((one) => one.id === ENGINES.id)) return { at, all: called };
  const engine = from.parts.find((one) => one.id === ENGINE.id)!;
  const rest = from.parts.filter((one) => one !== engine);
  const left = from.last === engine.id;
  return {
    at: at === from.id && left ? ENGINES.id : at,
    all: called.flatMap((one) => (one === from ? [{ ...one, parts: rest, last: left ? rest[0]!.id : one.last }, { ...ENGINES, parts: [{ ...engine, name: engine.name === ENGINES.name ? ENGINE.name : engine.name }] }] : [one])),
  };
}

/** What was kept while a project was called a workspace: each is a project of the one workspace now, with its parts as they were. */
function readBefore(kept: Kept, text: string | null, offered: Offered): All | null {
  try {
    const said = JSON.parse(text ?? '') as { at: string; all: { id: string; name: string; projects: Part[]; last: string }[]; came?: string[] };
    const all = said.all.map(({ projects, ...one }) => ({ ...one, parts: projects })).filter(isProject);
    if (!all.length) return null;
    const now = { at: all.some((one) => one.id === said.at) ? said.at : all[0]!.id, all };
    const own = said.came?.includes(APART) ? now : apart(now);
    const spaced = ownSpace({ at: HOME.id, all: [{ ...HOME, projects: own.all, last: own.at }], came: said.came }, movesOf(offered));
    return unfolding(kept, { ...spaced, all: since(spaced.all, offered, held(said.came)), came: cameWith(offered, said.came) }, said.came, offered);
  } catch {
    return null;
  }
}

/** `record` is what shipped when it was last taken, where what ships now is known: what is back since is then given again, and written at
 *  once, so that the record never has what the person has not. */
function read(kept: Kept, offered: Offered, record: Shipped | null = null): All {
  try {
    const said = JSON.parse(kept.read(KEY) ?? '') as All;
    const all = said.all.filter((one) => isOne(one) && Array.isArray(one.projects)).map((one): Workspace => ({ ...one, projects: one.projects.filter(isProject) })).filter((one) => one.projects.length > 0);
    if (all.length) {
      const spaced = ownSpace({ at: all.some((one) => one.id === said.at) ? said.at : all[0]!.id, all: renamedHome(all, said.came), came: said.came }, movesOf(offered));
      const back = broughtBack(offered, spaced.all, said.came, record);
      const now = { ...spaced, all: since(spaced.all, offered, held(said.came), back), came: cameWith(offered, said.came) };
      if (back.size) kept.write(KEY, JSON.stringify(now));
      return unfolding(kept, now, said.came, offered);
    }
  } catch {
    /* nothing kept so yet, or nothing that can be read */
  }
  return readBefore(kept, kept.read(BEFORE), offered) ?? beginsWith(offered);
}

/** A part taken out of wherever it is, with its project where that has no other, and its workspace where that has nothing else and is
 *  not the only one. What was open there gives way to what is beside it. */
function dropped(all: readonly Workspace[], part: string): Workspace[] {
  const spaces = all.map((space) => {
    const projects = space.projects.map((one) => ({ ...one, parts: one.parts.filter((each) => each.id !== part) })).map((one) => ({ ...one, last: one.parts.some((each) => each.id === one.last) ? one.last : (one.parts[0]?.id ?? '') }));
    const left = projects.filter((one) => one.parts.length > 0);
    return { ...space, projects: left, last: left.some((one) => one.id === space.last) ? space.last : (left[0]?.id ?? '') };
  });
  const kept = spaces.filter((one) => one.projects.length > 0);
  return kept.length ? kept : [...all];
}

/** `all` without the one called `id`, and which is open then: the one beside it where it was the open one. */
const without = <T extends { id: string }>(all: readonly T[], id: string, open: string): { rest: T[]; at: string } => {
  const rest = all.filter((one) => one.id !== id);
  return { rest, at: open === id ? rest[Math.max(0, all.findIndex((one) => one.id === id) - 1)]!.id : open };
};
/** One put back among what there is now, at its place. */
const again = <T extends { id: string }>(all: readonly T[], one: T, at: number): T[] => [...all.slice(0, at), one, ...all.slice(at)];

/** What was deleted and may be put back: plain data, which can be written down. `of` is the project a part was of, or the workspace a
 *  project was in. `order` is how all stood that were beside it, by their ids, with what had been deleted before and was not back: a number
 *  would be another place once others are deleted or put back. `open` where it was the open one of them. */
export type Gone = ({ kind: 'part'; one: Part; of: string } | { kind: 'project'; one: Project; of: string } | { kind: 'workspace'; one: Workspace; of: null }) & { order: readonly string[]; open: boolean };
/** Where one goes among those there are: right after the nearest that stood before it, else before the nearest that stood after it, else
 *  last. */
export const placeIn = (ids: readonly string[], id: string, order: readonly string[]): number => {
  const stood = order.indexOf(id);
  const before = order.slice(0, stood).findLast((one) => ids.includes(one));
  if (before !== undefined) return ids.indexOf(before) + 1;
  const after = order.slice(stood + 1).find((one) => ids.includes(one));
  return after === undefined ? ids.length : ids.indexOf(after);
};
/** The one beside `id`, which is gone from among them, by how they stood with it: the same one as where it is deleted here (`without`). */
const besideGone = <T extends { id: string }>(all: readonly T[], id: string, stood: readonly T[]): T => all[Math.max(0, placeIn(all.map((one) => one.id), id, stood.map((one) => one.id)) - 1)]!;
/** The project that is open in a workspace, and the part that is open in a project. */
const projectIn = ({ projects, last }: Workspace): Project => projects.find((one) => one.id === last) ?? projects[0]!;
const openIn = ({ parts, last }: Project): Part => parts.find((one) => one.id === last) ?? parts[0]!;
/** One put back among those there are, in its old order. Where another took its name since, that one keeps it, and this one gets a free one. */
const backAmong = <T extends { id: string; name: string }>(all: readonly T[], one: T, order: readonly string[]): T[] => {
  const names = new Set(all.map((each) => each.name.toLowerCase()));
  let { name } = one;
  for (let n = 2; names.has(name.toLowerCase()); n += 1) name = `${one.name} ${n}`;
  return again(all, name === one.name ? one : { ...one, name }, placeIn(all.map((each) => each.id), one.id, order));
};

export class Places {
  private now: All;
  readonly kept: Shared;
  private readonly heard = new Set<() => void>();

  private readonly offered: Offered;
  private readonly follows: boolean;

  private record: Shipped | null = null;

  /** `packs` are the courses that came as data: each a project, given once. `known` where they could be read: then what ships now is
   *  merged with what the person has, names and lessons both, and what ships no longer is taken out where they never changed it. `follows`
   *  in a window of one panel, which goes wherever another window goes. */
  constructor(kept: Kept, packs: readonly Pack[] = [], { known = false, follows = false }: { known?: boolean; follows?: boolean } = {}) {
    this.kept = kept;
    this.follows = follows;
    this.offered = [...LESSONS, ...SINCE, ...ofPacks(packs)];
    this.now = read(kept, this.offered, known ? readShipped(kept.read(SHIPPED)) : null);
    if (known) this.stepsNamed();
    if (known) this.takeUp();
    if (known) this.marksBack();
    if (known) this.noteGiven();
  }

  /** The courses that ship, each by the part it comes as, with its lessons as they ship now. */
  private get courses(): { part: Part; was: readonly string[]; lessons: readonly Lesson[] }[] {
    return this.offered.map(({ part, was = [] }) => ({ part, was, lessons: SETS[part.begins ?? part.id] ?? [] }));
  }
  private get parts(): Part[] {
    return this.now.all.flatMap((one) => one.projects).flatMap((one) => one.parts);
  }
  /**
   * Writes down which lessons that ship they were given by now: those that stand anywhere, and those a part ever took, also a part that is
   * gone since. By it one that is new is told from one they took away, whatever shipped since the digests were made. The first time, the
   * digests say it too, for what was given before anything was written down; and of a course that neither they nor any part says anything
   * of, all that ships that day counts as given, since nothing could tell which lesson they took away (docs/decisions/0041).
   */
  private noteGiven(): void {
    const [said, left] = [this.kept.read(HAD), lessonsKept(this.kept.read(LEFT))];
    const [first, had] = [said === null, lessonsKept(said)];
    const asked = this.courses.map((one) => ({ ...one, lessons: one.lessons.filter(({ id }) => !had.has(id)) })).filter((one) => one.lessons.length);
    if (!asked.length) return;
    const trees = this.parts.map((part) => treeIn(this.kept, part));
    const given = asked.flatMap(({ part, was, lessons }) => {
      const took = [part.id, ...was].flatMap((id) => readTaken(keptIn(this.kept, id).read('moonforge.taken')) ?? []);
      const isGiven = (id: string) => trees.some((tree) => tree.hasLesson(id) || tree.hasTaken(id)) || took.some((one) => one.lessons[id] !== undefined);
      const nothingSaid = first && !took.length && !lessons.some(isKnownOf);
      return lessons.filter((one) => nothingSaid || (first && isKnownOf(one)) || isAmong(had, one) || isGiven(one.id) || (one.was !== undefined && isGiven(one.was)));
    });
    noteHad(this.kept, given.map((one) => one.id));
    noteLeft(this.kept, asked.flatMap((one) => one.lessons).filter((one) => isAmong(left, one)).map((one) => one.id));
  }
  private readonly notHad = madeOf<{ part: Part; lessons: readonly Lesson[]; fresh: Lesson[] }[]>();
  private readonly toBeHad = madeOf<NewLessons[]>();
  /** The new lessons that are to be had, each course's in the part of the person's own that holds most of its lessons, the first of these
   *  where two hold as many. None of a course whose own part is there, to which they come by themselves, or of which no part of theirs
   *  holds any; and none until what they were given is written down. It is asked as often as the tree is drawn, and the trees are read for
   *  it only while there is something to be had. */
  newLessons(): readonly NewLessons[] {
    const [said, saidLeft] = [this.kept.read(HAD), this.kept.read(LEFT)];
    if (said === null) return [];
    const { parts } = this;
    const asked = this.notHad([said, this.now], () => {
      const had = lessonsKept(said);
      const come = new Set(parts.filter(shipped).flatMap((part) => (SETS[part.begins ?? 'labs'] ?? []).map((one) => one.id)));
      return this.courses.map(({ part, lessons }) => ({ part, lessons, fresh: lessons.filter((one) => !isAmong(had, one) && !come.has(one.id)) })).filter((one) => one.fresh.length);
    });
    if (!asked.length) return [];
    return this.toBeHad([asked, saidLeft, ...parts.map((part) => keptIn(this.kept, part.id).read('moonforge.tree'))], () => {
      const left = lessonsKept(saidLeft);
      const trees = parts.map((part) => ({ part, tree: treeIn(this.kept, part) }));
      const stands = (tree: Tree, { id, was }: Lesson) => tree.hasLesson(id) || (was !== undefined && tree.hasLesson(was));
      const openings = openingsOf(this.offered);
      /** A course's lessons, by which the part that holds it is found. An opening nobody has yet goes with the rest of its project. */
      const besides = (id: string, own: readonly Lesson[]): readonly Lesson[] => {
        const project = openings.has(id) ? this.offered.find((one) => one.part.id === id)!.project.id : null;
        return project === null ? own : this.offered.flatMap((one) => (one.project.id === project ? (SETS[one.part.begins ?? one.part.id] ?? []) : []));
      };
      return asked.flatMap(({ part: course, lessons: own, fresh }): NewLessons[] => {
        const lessons = besides(course.id, own);
        const still = fresh.filter((one) => !trees.some(({ tree }) => stands(tree, one)));
        const holds = trees.filter(({ part }) => !shipped(part)).map(({ part, tree }) => ({ part, count: lessons.filter((one) => stands(tree, one)).length }));
        const most = Math.max(0, ...holds.map((one) => one.count));
        if (!still.length || !most) return [];
        const named = (all: readonly Lesson[]) => all.map(({ id, title }): NewLesson => ({ id, title: titleOf(title) }));
        return [{
          part: holds.find((one) => one.count === most)!.part,
          course: { id: course.id, name: titleOf(course.name) },
          lessons: named(still.filter((one) => !isAmong(left, one))),
          left: named(still.filter((one) => isAmong(left, one))),
          order: lessons.map(({ id, was, group }) => ({ id, ...(was === undefined ? {} : { was }), ...(group ? { group } : {}) })),
        }];
      });
    });
  }
  /** Writes down how new lessons were answered: they were put in (`had`), or left. Answers how to have that as it was. */
  settleNew(lessons: readonly string[], how: 'had' | 'left'): () => void {
    const was = lessonsKept(this.kept.read(LEFT));
    const tell = () => { for (const one of this.heard) one(); };
    if (how === 'had') noteHad(this.kept, lessons);
    noteLeft(this.kept, lessons, how === 'left');
    tell();
    return () => {
      if (how === 'had') noteHad(this.kept, lessons, false);
      noteLeft(this.kept, lessons.filter((one) => !was.has(one)), false);
      noteLeft(this.kept, lessons.filter((one) => was.has(one)));
      tell();
    };
  }

  /** The marks that were given back as this began (scripts/ownparts.mjs counts them). */
  givenBack: readonly GivenBack[] = [];
  /** What was done of lessons, and stayed behind as an app before this moved them to another part, marked where they stand now: once, after
   *  what ships was taken up. Nothing is taken from where it was. */
  private marksBack(): void {
    if (this.now.came?.includes(MARKS_BACK)) return;
    const others = this.offered.flatMap(({ part, was = [] }) => [part.id, ...was]);
    this.givenBack = leftBehind(this.kept, this.now.all.flatMap((one) => one.projects).flatMap((one) => one.parts), others, (part) => this.offered.find((one) => one.part.id === part)?.was ?? []);
    for (const { what, id, to } of this.givenBack) {
      if (what === 'done') markDone(this.kept, lineOf(to, id));
      else (what === 'right' ? markRight : askAgain)(keptIn(this.kept, to), id);
    }
    this.now = { ...this.now, came: [...(this.now.came ?? []), MARKS_BACK] };
    this.kept.write(KEY, JSON.stringify(this.now));
  }

  /** What was kept under the old names of a course's steps, by their place, carried to the names of their files, once: where the
   *  courses could be read, and written at once, so that it is never carried again over what was done since (restepped.ts). */
  private stepsNamed(): void {
    if (this.now.came?.includes(STEPS_NAMED)) return;
    carrySteps(this.kept, this.now.all.flatMap((one) => one.projects).flatMap((one) => one.parts), (part) => keptIn(this.kept, part));
    this.now = { ...this.now, came: [...(this.now.came ?? []), STEPS_NAMED] };
    this.kept.write(KEY, JSON.stringify(this.now));
  }

  /** The newer names of what ships, three ways as a lesson is (updates.ts): the one taken, the one now, and theirs. A part that ships no
   *  longer goes where nothing of theirs is in it, and is kept, marked, where something is. The first time, what ships is what was taken. */
  private takeUp(): void {
    const said = readShipped(this.kept.read(SHIPPED));
    const record: Shipped = said ? structuredClone(said) : { projects: {}, parts: {}, fresh: [] };
    const start = JSON.stringify(this.now);
    let all = this.now.all;
    const parts = () => all.flatMap((one) => one.projects).flatMap((one) => one.parts);
    const projects = () => all.flatMap((one) => one.projects);
    const named = (kind: 'part' | 'project', id: string, name: string) =>
      (all = all.map((space) => ({ ...space, projects: space.projects.map((one) => (kind === 'project' ? (one.id === id ? { ...one, name } : one) : { ...one, parts: one.parts.map((each) => (each.id === id ? { ...each, name } : each)) })) })));
    /** The name taken, the one that ships and theirs: answers the name that was taken now. */
    const merged = (kind: 'part' | 'project', id: string, was: string, now: string, mine: string | undefined): string => {
      if (now === was) return was;
      // A number is a place in the person's own series: a newer one alone, as where a part was put in before it, is not taken by itself.
      if (mine === was && titleOf(now) === titleOf(was)) return was;
      if (mine === was) named(kind, id, now);
      return mine === undefined || mine === was || mine === now ? now : was;
    };
    // A part made of one they had, as a first lesson that stood in First steps, is not new to them.
    const before = held(this.now.came);
    for (const { project, part, was: from = [] } of this.offered) {
      const mine = parts().find((one) => one.id === part.id);
      const had = record.parts[part.id];
      if (!had) {
        record.parts[part.id] = { name: part.name };
        if (said && mine && !from.some((one) => before.includes(one))) record.fresh.push(part.id);
      } else record.parts[part.id] = { name: merged('part', part.id, had.name, part.name, mine?.name) };
      const was = record.projects[project.id];
      record.projects[project.id] = was === undefined ? project.name : merged('project', project.id, was, project.name, projects().find((one) => one.id === project.id)?.name);
    }
    this.now = { ...this.now, all };
    // Every part that ships takes up its lessons now, so that what was taken is known of all of them, also of those not opened.
    const first = new Set(parts().filter((part) => shipped(part) && keptIn(this.kept, part.id).read('moonforge.taken') === null));
    const trees = new Map(parts().map((part) => [part, treeIn(this.kept, part)] as const));
    this.followOwn(trees);
    const carried = [...this.turnOwn(trees, first), ...[...trees].flatMap(([part, tree]) => this.stillDone(part.id, tree))];
    if (carried.length) this.openInstead(carried);
    // A part that a course joined to a project was made of still ships, as that part: whoever has it so keeps it as it is.
    const offered = new Set(this.offered.flatMap(({ part, was = [] }) => [part.id, ...was]));
    for (const [id, one] of Object.entries(record.parts)) {
      if (offered.has(id) || one.gone) continue;
      const part = parts().find((each) => each.id === id);
      // One they were given and deleted stays in the record, so that it is not given again as its package is put back.
      if (!part && this.now.came?.includes(id)) continue;
      const tree = part && treeIn(this.kept, part);
      if (part && (tree!.all.some((each) => each.kind !== 'conversation') || keptIn(this.kept, id).read('moonforge.open') !== null)) record.parts[id] = { ...one, gone: true };
      else {
        if (part) this.now = { ...this.now, all: dropped(this.now.all, id) };
        delete record.parts[id];
      }
    }
    record.fresh = record.fresh.filter((one) => record.parts[one]);
    this.record = record;
    if (!this.now.all.some((one) => one.id === this.now.at)) this.now = { ...this.now, at: this.now.all[0]!.id };
    if (JSON.stringify(record) !== JSON.stringify(said)) this.kept.write(SHIPPED, JSON.stringify(record));
    // The first time, what they have is written down as theirs, so that a part that ships no longer is found where it stood.
    if (!said || JSON.stringify(this.now) !== start) this.kept.write(KEY, JSON.stringify(this.now));
  }

  /** Each lesson that ships and stands in a part of the person's own brought up to what ships, where nothing in it is theirs, and followed
   *  from then on (docs/decisions/0040). A step still named by its place there, as it was while a course's steps were, takes its new name
   *  first, with what was run and right of it. */
  private followOwn(trees: Map<Part, Tree>): void {
    const all = [...trees];
    for (const [part, had] of all) {
      if (shipped(part)) continue;
      const names = had.stepsNamed();
      carryIn(keptIn(this.kept, part.id), names);
      const tree = names.size ? treeIn(this.kept, part) : had;
      trees.set(part, tree);
      tree.follow((lesson) => all.map(([, each]) => each.fromOf(lesson)).find((one) => one !== undefined));
    }
  }
  /** Each old lesson that stands in a part of the person's own turned there, whenever the update comes (docs/decisions/0039). The one that
   *  took its place stands once: where the part it ships in has it too, it is taken out there, with its runs and its marks, as long as
   *  nothing in it is theirs; where something is, it stays there, and the old one stays as it is. One they took out themselves is not
   *  given again: `first` are the parts read for the first time, which say nothing of that. Answers those that left a part that ships. */
  private turnOwn(trees: ReadonlyMap<Part, Tree>, first: ReadonlySet<Part>): Turned[] {
    const all = [...trees];
    const left: Turned[] = [];
    for (const [part, tree] of all) {
      const { olds } = tree;
      if (!olds.length) continue;
      const moves: { from: string; lesson: string; given: NonNullable<ReturnType<Tree['givesUp']>> }[] = [];
      const carried = new Set<string>();
      const here = olds.filter(({ old, into, whole }) => {
        const at = all.find(([, each]) => each.hasLesson(into));
        // A file alone is no lesson: the new one stays where the rest of it was.
        if (!at) return !all.some(([each, its]) => !first.has(each) && its.hasTaken(into));
        const given = whole && shipped(at[0]) ? at[1].givesUp(into) : null;
        if (!given) return false;
        if (!given.waits) carried.add(old);
        moves.push({ from: at[0].id, lesson: into, given });
        return true;
      });
      tree.turn(here, carried);
      // One done before it was moved here is one that was done here too, and is kept from before as any other.
      const done = new Set([...doneIn(this.kept.read(DONE))].map((line) => ofLine(line).component));
      markDone(this.kept, ...here.map(({ old }) => `l-${old}`).filter((words) => done.has(words) && tree.get(words)).map((words) => lineOf(part.id, words)));
      // Taken out where it ships only once it stands here, so that it is never in neither.
      for (const { from, lesson, given } of moves) {
        carry(this.kept, from, part.id, given.pieces, false);
        given.out();
        const words = tree.get(`l-${lesson}`);
        if (words) left.push({ was: words.id, now: { part: part.id, lesson: words.id, name: tree.titleOf(words) }, left: from });
      }
    }
    return left;
  }
  /** A lesson that took another's place is done where that one was, wherever the person had put it. Only the lesson's own mark goes with
   *  it: its steps' right answers were of other code. Once, so that what becomes of the mark after it stays so. Answers those that were
   *  done, each with the lesson that took its place. */
  private stillDone(part: string, tree: Tree): Turned[] {
    if (!tree.carrying.length) return [];
    const done = new Set([...doneIn(this.kept.read(DONE))].map((line) => ofLine(line).component));
    const carried = tree.carrying.filter(([was]) => done.has(was));
    markDone(this.kept, ...carried.map(([, now]) => lineOf(part, now)));
    tree.carriedOn();
    return carried.flatMap(([was, lesson]) => {
      const now = tree.get(lesson);
      return now ? [{ was, now: { part, lesson, name: tree.titleOf(now) } }] : [];
    });
  }
  /** Where a lesson that was done is what was open last, in a part or in a tab of the page, the one that took its place is open now. As
   *  the update is taken, and never after it: an old one they open again themselves is open the next time too. */
  private openInstead(carried: readonly Turned[]): void {
    const instead = (part: string, open: string | null): Open | null => {
      if (open === null) return null;
      // By its own names first: where nothing in it was changed, nothing of it is in the tree any more.
      const own = (was: string) => [was, was.replace(/^l-/, 'f-'), was.replace(/^l-/, '')].includes(open) || open.startsWith(`${was.replace(/^l-/, '')}--`);
      const named = carried.find((one) => own(one.was));
      const at = this.partOf(part);
      const tree = at && treeIn(this.kept, at);
      // What was open in a part it was moved out of long since is not what they had open.
      if (named) return named.now.part === part || named.left === part || tree?.get(open) ? named.now : null;
      for (let one = tree?.get(open) ?? null; one; one = tree!.get(one.in)) {
        const words = wordsIn(tree!, one);
        if (words) return carried.find(({ was }) => was === words.id)?.now ?? null;
      }
      return null;
    };
    const here = this.part.id;
    for (const { id } of this.now.all.flatMap((one) => one.projects).flatMap((one) => one.parts)) {
      const own = keptIn(this.kept, id);
      const now = instead(id, own.read('moonforge.open') ?? own.read('moonforge.lab'));
      // One they had moved to another part stays open there, and that part is left only where it is the one that is open.
      if (!now || (now.part !== id && id !== here)) continue;
      keptIn(this.kept, now.part).write('moonforge.open', now.lesson);
      if (now.part !== id) this.now = goneTo(this.now, now.part);
    }
    const { tabs } = tabsKept((key) => this.kept.read(key));
    const next = replaced(tabs, instead);
    if (next !== tabs) this.kept.write(TABBED, tabsSaid(next));
  }

  /** How a project or a part that ships stands: new since it was last taken, renamed by both, or no longer shipped. */
  markOf(kind: 'part' | 'project', id: string): PlaceMark | null {
    if (!this.record) return null;
    if (kind === 'part' && this.record.parts[id]?.gone) return 'gone';
    if (this.renamed(kind, id)) return 'update';
    return kind === 'part' && this.record.fresh.includes(id) ? 'new' : null;
  }
  /** The name a project or a part ships with now, where both the person and the newer version renamed it. */
  renamed(kind: 'part' | 'project', id: string): string | null {
    const record = this.record;
    const was = kind === 'part' ? record?.parts[id]?.name : record?.projects[id];
    const offer = this.offered.find((one) => (kind === 'part' ? one.part.id : one.project.id) === id);
    const now = kind === 'part' ? offer?.part.name : offer?.project.name;
    const mine = kind === 'part' ? this.partOf(id)?.name : this.now.all.flatMap((one) => one.projects).find((one) => one.id === id)?.name;
    return was !== undefined && now !== undefined && mine !== undefined && now !== was && mine !== was && mine !== now ? now : null;
  }
  /** The names a workspace, a project or a part that ships came with, as far as they are known: null for one the person or their agent
   *  made. */
  cameAs(kind: 'workspace' | 'project' | 'part', id: string): string[] | null {
    const known = (...names: (string | undefined)[]) => names.filter((name): name is string => name !== undefined);
    const offers = (are: (one: Offered[number]) => { id: string; name: string } | undefined) => this.offered.map(are).filter((one) => one?.id === id).map((one) => one!.name);
    if (kind === 'part') {
      const part = this.partOf(id);
      return part && shipped(part) ? known(this.record?.parts[id]?.name, id === FIRST || id === ENGINE.id ? ENGINE.name : undefined, ...offers((one) => one.part)) : null;
    }
    const names =
      kind === 'project'
        ? known(this.record?.projects[id], ...[FIRSTS, ENGINES].filter((one) => one.id === id).map((one) => one.name), id === FIRSTS.id ? 'Learning' : undefined, ...offers((one) => one.project))
        : known(...[HOME, ENGINE_SPACE].filter((one) => one.id === id).map((one) => one.name), id === HOME.id ? 'Learning' : undefined, ...offers((one) => one.in));
    return names.length ? names : null;
  }
  /** Settles a name both changed: the one it ships with taken, or theirs kept. */
  settleName(kind: 'part' | 'project', id: string, take: boolean): void {
    const now = this.renamed(kind, id);
    if (now === null || !this.record) return;
    this.record = kind === 'part' ? { ...this.record, parts: { ...this.record.parts, [id]: { name: now } } } : { ...this.record, projects: { ...this.record.projects, [id]: now } };
    this.kept.write(SHIPPED, JSON.stringify(this.record));
    if (take) (kind === 'part' ? this.renamePart(now, id) : this.renameProject(now, id));
    else for (const one of this.heard) one();
  }
  /** A part that came since is new until it is gone to. */
  seen(part: string): void {
    if (!this.record?.fresh.includes(part)) return;
    this.record = { ...this.record, fresh: this.record.fresh.filter((one) => one !== part) };
    this.kept.write(SHIPPED, JSON.stringify(this.record));
  }

  listen = (heard: () => void): (() => void) => {
    this.heard.add(heard);
    return () => this.heard.delete(heard);
  };

  get workspaces(): readonly Workspace[] {
    return this.now.all;
  }
  get workspace(): Workspace {
    return this.now.all.find((one) => one.id === this.now.at)!;
  }
  /** The projects of the workspace that is open. */
  get projects(): readonly Project[] {
    return this.workspace.projects;
  }
  get project(): Project {
    return projectIn(this.workspace);
  }
  get part(): Part {
    return openIn(this.project);
  }

  /** What another window made of it: all of that is taken up, but which part is open, which is each whole window's own (docs/decisions/0007).
   *  Only a window of one panel goes along. Nothing is written by it, or two windows in two parts would answer each other for ever. */
  again(): void {
    const now = read(this.kept, this.offered);
    const gone = this.follows ? null : this.goneIn(now);
    // Told while this window is still where it was, so that the keyboard is out of the part before another takes its place.
    if (gone) this.onGone(this.part, gone.name);
    this.now = this.follows ? now : goneTo(now, this.stillOpen(now));
    if (this.record) this.record = readShipped(this.kept.read(SHIPPED)) ?? this.record;
    for (const one of this.heard) one();
  }

  /** Told that the part that is open here is gone by another window's doing, and what went with it by its name: the part, or the project or
   *  the workspace it was in. Never of what this window deletes itself, nor in a window of one panel (lost.ts). */
  onGone: (part: Part, name: string) => void = () => {};
  /** What went of where this window is, in what another made of it: the largest there is, or null where its part is still somewhere. */
  private goneIn({ all }: All): { name: string } | null {
    const { workspace, project, part } = this;
    const projects = all.flatMap((one) => one.projects);
    if (projects.some((one) => one.parts.some(({ id }) => id === part.id))) return null;
    if (projects.some((one) => one.id === project.id)) return part;
    return all.some((one) => one.id === workspace.id) ? project : workspace;
  }

  /** The part that is open here, by its id, in what another window made of it: this one wherever it is now, and where it was deleted the
   *  one beside it, or what was left open in the project or the workspace beside its own where that went too. */
  private stillOpen({ all }: All): string {
    const { workspace, project, part } = this;
    const projects = all.flatMap((one) => one.projects);
    if (projects.some((one) => one.parts.some(({ id }) => id === part.id))) return part.id;
    const its = projects.find((one) => one.id === project.id);
    if (its) return besideGone(its.parts, part.id, project.parts).id;
    const space = all.find((one) => one.id === workspace.id);
    if (space) return openIn(besideGone(space.projects, project.id, workspace.projects)).id;
    return openIn(projectIn(besideGone(all, workspace.id, this.now.all))).id;
  }

  /** What this window writes says where it is, as everything else: so a window opened later, and a reload, begin where somebody last went
   *  or changed something, whichever window that was in. */
  private become(next: All): void {
    this.now = next;
    this.kept.write(KEY, JSON.stringify(next));
    for (const one of this.heard) one();
  }
  private changed(id: string, change: (one: Workspace) => Workspace, at = this.now.at): void {
    this.become({ ...this.now, at, all: this.now.all.map((one) => (one.id === id ? change(one) : one)) });
  }
  private changedProject(id: string, change: (one: Project) => Project): void {
    this.changed(this.holderOf(id).id, (one) => ({ ...one, projects: one.projects.map((each) => (each.id === id ? change(each) : each)) }));
  }

  /** The project a part is of. */
  ownerOf(part: string): Project {
    return this.now.all.flatMap((one) => one.projects).find((one) => one.parts.some((each) => each.id === part)) ?? this.project;
  }
  /** The workspace a project is in. */
  private holderOf(project: string): Workspace {
    return this.now.all.find((one) => one.projects.some((each) => each.id === project)) ?? this.workspace;
  }

  /** Goes to a workspace, where it was left. */
  goWorkspace(id: string): void {
    if (this.now.all.some((one) => one.id === id)) this.become({ ...this.now, at: id });
  }
  /** Goes to a project, where it was left, or to one of its parts. */
  go(project: string, part?: string): void {
    const holder = this.now.all.find((one) => one.projects.some((each) => each.id === project));
    const to = holder?.projects.find((one) => one.id === project);
    if (!holder || !to || (part !== undefined && !to.parts.some((one) => one.id === part))) return;
    this.changed(holder.id, (one) => ({ ...one, last: project, projects: one.projects.map((each) => (each.id === project ? { ...each, last: part ?? each.last } : each)) }), holder.id);
  }
  /** Goes to a part, whichever project it is of. */
  goTo(part: string): void {
    this.go(this.ownerOf(part).id, part);
  }

  /** A part, empty, at the end of a project or the `at`th place among its parts from 0, which is gone to unless `go` is false. */
  addPart(name: string, project = this.project.id, go = true, at: number | null = null): Part {
    const made: Part = { id: fresh(), name: name.trim(), begins: 'empty' };
    this.changedProject(project, (one) => ({ ...one, parts: at === null ? [...one.parts, made] : again(one.parts, made, Math.max(0, Math.min(at, one.parts.length))), last: go ? made.id : one.last }));
    return made;
  }
  /** A project begins with one part, since there is always one open. */
  private static begun(name: string, part = 'Part 1'): Project {
    const first: Part = { id: fresh(), name: part.trim(), begins: 'empty' };
    return { id: fresh(), name: name.trim(), parts: [first], last: first.id };
  }
  /** A project, at the end of the workspace that is open, which is gone to unless `go` is false; its one part is called `part`. */
  addProject(name: string, { go = true, part = 'Part 1' }: { go?: boolean; part?: string } = {}): Project {
    const made = Places.begun(name, part);
    this.changed(this.now.at, (one) => ({ ...one, projects: [...one.projects, made], last: go ? made.id : one.last }));
    return made;
  }
  /** A part by its id, of any project of any workspace. */
  partOf = (id: string): Part | null => this.now.all.flatMap((one) => one.projects).flatMap((one) => one.parts).find((one) => one.id === id) ?? null;
  /** A workspace begins with one project. It is opened, unless `go` is false. */
  addWorkspace(name: string, go = true): Workspace {
    const first = Places.begun('First project');
    const made: Workspace = { id: fresh(), name: name.trim(), projects: [first], last: first.id };
    this.become({ ...this.now, at: go ? made.id : this.now.at, all: [...this.now.all, made] });
    return made;
  }

  // Each is taken out with all that is in it, which is kept, so that it can be put back among what was done since: how to, or why not.

  /** What was deleted here and is not back, the last one last. */
  gone: readonly Gone[] = [];
  /** How all stand that are beside one another, by their ids, with those that are deleted where they would stand. */
  private stood(all: readonly { id: string }[], kind: Gone['kind'], of: string | null): string[] {
    const ids = all.map((one) => one.id);
    for (const one of [...this.gone].reverse()) if (one.kind === kind && one.of === of && !ids.includes(one.one.id)) ids.splice(placeIn(ids, one.one.id, one.order), 0, one.one.id);
    return ids;
  }
  private left(gone: Gone): () => void {
    this.gone = [...this.gone, gone];
    return () => this.putBack(gone);
  }
  /** Puts back what was deleted, and changes nothing else: in its old order among those that are there, with a free name where another took
   *  its own since, and open where it was the open one. What is here again already stays as it is, and where the project or workspace it was in is gone, nothing is put back. */
  putBack(gone: Gone): void {
    const { one, of, order, open } = gone;
    const isIn = (all: readonly { id: string }[], id: string | null) => all.some((each) => each.id === id);
    const projects = this.now.all.flatMap((each) => each.projects);
    if (gone.kind === 'part' ? !isIn(projects, of) : gone.kind === 'project' && !isIn(this.now.all, of)) return;
    const isHere = isIn(gone.kind === 'part' ? projects.find((each) => each.id === of)!.parts : gone.kind === 'project' ? projects : this.now.all, one.id);
    this.gone = this.gone.filter((each) => each.kind !== gone.kind || each.one.id !== one.id);
    if (isHere) return;
    if (gone.kind === 'part') this.changedProject(gone.of, (each) => ({ ...each, parts: backAmong(each.parts, gone.one, order), last: open ? one.id : each.last }));
    else if (gone.kind === 'project') this.changed(gone.of, (each) => ({ ...each, projects: backAmong(each.projects, gone.one, order), last: open ? one.id : each.last }));
    else this.become({ ...this.now, at: open ? one.id : this.now.at, all: backAmong(this.now.all, gone.one, order) });
  }

  removePart(id = this.part.id): (() => void) | string {
    const project = this.ownerOf(id);
    const at = project.parts.findIndex((one) => one.id === id);
    if (at < 0) return 'That part is not here any more.';
    if (project.parts.length === 1) return 'A project has at least one part. Add another first.';
    const was = project.parts[at]!;
    const open = project.parts.find((one) => one.id === project.last)?.id ?? project.parts[0]!.id;
    const order = this.stood(project.parts, 'part', project.id);
    this.changedProject(project.id, (one) => {
      const { rest, at: last } = without(one.parts, id, open);
      return { ...one, parts: rest, last };
    });
    return this.left({ kind: 'part', one: was, of: project.id, order, open: open === id });
  }

  removeProject(id = this.project.id): (() => void) | string {
    const holder = this.holderOf(id);
    const at = holder.projects.findIndex((one) => one.id === id);
    if (at < 0) return 'That project is not here any more.';
    if (holder.projects.length === 1) return 'A workspace has at least one project. Add another first.';
    const was = holder.projects[at]!;
    const open = holder.projects.find((one) => one.id === holder.last)?.id ?? holder.projects[0]!.id;
    const order = this.stood(holder.projects, 'project', holder.id);
    this.changed(holder.id, (one) => {
      const { rest, at: last } = without(one.projects, id, open);
      return { ...one, projects: rest, last };
    });
    return this.left({ kind: 'project', one: was, of: holder.id, order, open: open === id });
  }

  removeWorkspace(id = this.now.at): (() => void) | string {
    const { now } = this;
    const at = now.all.findIndex((one) => one.id === id);
    if (at < 0) return 'That workspace is not here any more.';
    if (now.all.length === 1) return 'There is always one workspace. Add another first.';
    const order = this.stood(now.all, 'workspace', null);
    const { rest, at: open } = without(now.all, id, now.at);
    this.become({ ...now, at: open, all: rest });
    return this.left({ kind: 'workspace', one: now.all[at]!, of: null, order, open: now.at === id });
  }

  /** A project, with all that was made in it, to the end of another workspace. Whoever was in it is in it still. What puts it back where
   *  it stood, or why it cannot go, in a sentence. */
  moveProject(id: string, to: string): (() => void) | string {
    const from = this.now.all.find((one) => one.projects.some((each) => each.id === id));
    const into = this.now.all.find((one) => one.id === to);
    if (!from) return 'That project is not here any more.';
    if (!into) return 'That workspace is not here any more.';
    const moved = from.projects.find((one) => one.id === id)!;
    if (from === into) return `${moved.name} is in ${into.name} already.`;
    if (from.projects.length === 1) return `A workspace has at least one project, and ${moved.name} is the only one in ${from.name}. Add another there first.`;
    if (this.refuses(moved.name, into.projects)) return `There is a project called ${moved.name} in ${into.name} already. Rename one of the two first.`;
    const at = from.projects.indexOf(moved);
    this.placed(id, into.id, into.projects.length);
    return () => {
      if (this.now.all.some((one) => one.id === from.id) && this.now.all.some((one) => one.id !== from.id && one.projects.some((each) => each.id === id))) this.placed(id, from.id, at);
    };
  }
  /** A project put in a workspace at a place among its projects. Whoever was in it is in it still; where they were not, the workspace it
   *  left goes back to the one beside it. */
  private placed(id: string, to: string, index: number): void {
    const from = this.holderOf(id);
    const moved = from.projects.find((one) => one.id === id)!;
    const inIt = this.now.at === from.id && from.last === id;
    const { rest, at: last } = without(from.projects, id, from.last);
    this.become({
      ...this.now,
      at: inIt ? to : this.now.at,
      all: this.now.all.map((one) => (one === from ? { ...one, projects: rest, last } : one.id === to ? { ...one, projects: again(one.projects, moved, Math.min(index, one.projects.length)), last: inIt ? id : one.last } : one)),
    });
  }

  renamePart(name: string, id = this.part.id): void {
    this.changedProject(this.ownerOf(id).id, (one) => ({ ...one, parts: one.parts.map((each) => (each.id === id ? { ...each, name: name.trim() } : each)) }));
  }
  renameProject(name: string, id = this.project.id): void {
    this.changedProject(id, (one) => ({ ...one, name: name.trim() }));
  }
  renameWorkspace(name: string, id = this.now.at): void {
    this.changed(id, (one) => ({ ...one, name: name.trim() }));
  }

  /** Why a name cannot be given, in a sentence: another beside it has it. */
  refuses = (name: string, among: readonly { id: string; name: string }[], but = ''): string | null => (among.some((one) => one.id !== but && one.name.toLowerCase() === name.trim().toLowerCase()) ? `There is one called ${name.trim()} already.` : null);
}

/** What is kept, as one part sees it: the same names, each its own. */
export const keptIn = (kept: Shared, part: string): Shared => {
  const own = `moonforge.p.${part}.`;
  const at = (key: string) => (part === FIRST ? key : key.replace(/^moonforge\./, own));
  return {
    read: (key) => kept.read(at(key)),
    write: (key, value, from) => kept.write(at(key), value, from),
    lasting: kept.lasting,
    whole: kept.whole ?? kept,
    part,
    listen: (heard) =>
      kept.listen?.((key, value) => {
        if (part === FIRST ? !key.startsWith('moonforge.p.') : key.startsWith(own)) heard(part === FIRST ? key : `moonforge.${key.slice(own.length)}`, value);
      }) ?? (() => {}),
    refused: (told) =>
      kept.refused?.((key) => {
        if (part === FIRST ? !key.startsWith('moonforge.p.') : key.startsWith(own)) told(part === FIRST ? key : `moonforge.${key.slice(own.length)}`);
      }) ?? (() => {}),
  };
};

/** The tree of any part, also of one that is not open. */
export const treeIn = (kept: Shared, part: Part): Tree => new Tree(keptIn(kept, part.id), part.begins, shipped(part));
