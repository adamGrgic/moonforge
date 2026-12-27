// The lines of the Projects tree, as moonglass's Outline draws them and its search narrows them, and a project added from the panel's
// head. Pure but for the places and trees it is handed: `projects.tsx` draws it, and the tests read it without a page.

import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import { linesOf } from '../../moonglass/src/core/tree.ts';
import type { Act, Here } from './ask/helper.ts';
import { outputsOf } from './artifacts.ts';
import { BEFORE, beforeLine, cellsOf, doneBefore, isFolded, KEPT_BEFORE, languagesOf } from './before.ts';
import type { Bench } from './bench.ts';
import { filesOf, isCell } from './bench.ts';
import { lineOf, projectLine } from './dropping.ts';
import { newLine, OFFER, offerSaid } from './newlessons.ts';
import { piecesOf } from './notebook.ts';
import type { Level, Progress, Section, Stand } from './page.ts';
import { atLevel, cellStands, indexed, sectionsOf, withSections } from './page.ts';
import type { Part, Places, Project } from './places.ts';
import { judgedOf } from './steps.ts';
import type { Code, Component, Tree } from './tree.ts';
import { isCode } from './tree.ts';

/** What a line that ships says of itself: new since it was last taken, changed both by the person and by a newer version, or no longer
 *  shipped (updates.ts). */
const TAGS: Readonly<Record<string, [string, string]>> = { new: ['new', 'New since you last took it'], update: ['update', 'An update is here, and you changed it too'], gone: ['no longer shipped', 'No longer shipped; what you changed is kept'] };
const tagged = (mark: string | null): Partial<OutlineNode> => (mark && TAGS[mark] ? { tag: TAGS[mark]![0], note: TAGS[mark]![1] } : {});

/** What is known of the lessons as the lines are drawn: those done, and whether a line that folds old lessons away is open (before.ts). */
export interface Known {
  done: ReadonlySet<string>;
  open: (line: string) => boolean;
}

/** Every project of the workspace that is open, with its parts and in each its folders, lessons and files, and under a file its outputs
 *  and what was kept of them. An old lesson that was done, and whose place another took, is drawn at the end of where it stands, in one
 *  line with the others there; where an old one and the one that took its place both have a line, each says its language. A file that is
 *  a cell of no lesson says so (`loose`), and so does a simulation, or an output that was kept and stands by itself: by that the index
 *  beside the page gives it a line. */
export function projectNodes(places: Places, treeOf: (part: Part) => Tree, { done, open }: Known = { done: new Set(), open: () => false }): OutlineNode[] {
  const trees = new Map(places.projects.flatMap((of) => of.parts).map((part) => [part.id, treeOf(part)]));
  const languages = languagesOf([...trees].map(([part, tree]) => ({ part, tree })), done, open);
  const line = (part: string, tree: Tree, one: Component): OutlineNode => {
    const id = lineOf(part, one.id);
    const language = languages.get(id);
    return { id, name: one.name, kind: one.kind === 'artifact' ? (one.type ?? 'picture') : tree.isBook(one) ? 'notebook' : one.kind, ...tagged(tree.markOf(one)), ...(language ? { tag: language } : {}), ...(one.kind === 'folder' && tree.isGone(one) ? { old: true } : {}) };
  };
  const lines = (part: string, tree: Tree, from: string | null): OutlineNode[] => {
    const all = tree.shownIn(from);
    const folded = all.filter((one) => isFolded(tree, part, one, done));
    const here = drawn(part, tree, all.filter((one) => !folded.includes(one)));
    if (!folded.length) return here;
    const note = `${folded.length === 1 ? 'One lesson' : `${folded.length} lessons`} you had done, as you left ${folded.length === 1 ? 'it' : 'them'}, before another took ${folded.length === 1 ? 'its' : 'their'} place`;
    return [...here, { id: beforeLine(part, from), name: KEPT_BEFORE, kind: BEFORE, tag: String(folded.length), note, children: drawn(part, tree, folded) }];
  };
  const drawn = (part: string, tree: Tree, all: readonly Component[]): OutlineNode[] => {
    // The files that stand together are all cells, or none of them is: it is asked once, since the lines are drawn as the page is scrolled.
    const file = all.find(isCode);
    const loose = file && !isCell(tree, file) ? { loose: true } : {};
    return all.map((one) => {
      if (one.kind === 'folder') return { ...line(part, tree, one), children: lines(part, tree, one.id) };
      if (!isCode(one)) return { ...line(part, tree, one), ...(one.kind === 'simulation' || one.kind === 'artifact' ? { loose: true } : {}) };
      return { ...line(part, tree, one), ...loose, children: [...outputsOf(one).map(({ id, name, type }) => ({ id: lineOf(part, id), name, kind: type, small: true })), ...tree.keptOf(one).map((each) => ({ ...line(part, tree, each), small: true }))] };
    });
  };
  // New lessons of a course that stands in a part of their own: one line at the end of that part, until it is answered.
  const offers = (part: string): OutlineNode[] => places.newLessons().filter((one) => one.part.id === part && one.lessons.length).map((one) => ({ id: newLine(part, one.course.id), name: offerSaid(one), kind: OFFER, note: 'Press to see which, and to put them in or leave them' }));
  return places.projects.map((of) => ({
    id: projectLine(of.id),
    name: of.name,
    kind: 'project',
    strong: of.id === places.project.id,
    ...tagged(places.markOf('project', of.id)),
    children: of.parts.map((part) => ({ id: lineOf(part.id), name: part.name, kind: 'part', strong: part.id === places.part.id, ...tagged(places.markOf('part', part.id)), children: [...lines(part.id, trees.get(part.id)!, null), ...offers(part.id)] })),
  }));
}

/** The lesson that is open, as its page has it: its line and its cells, and the lines unfolded as it is opened, its own among them. */
export interface Opened {
  lesson: string | null;
  under: readonly string[];
  all: readonly Section[];
}
export function openedIn(places: Places, bench: Bench): Opened {
  const { folder, lesson: open, files } = bench.folder;
  if (!open) return { lesson: null, under: [], all: [] };
  const all = sectionsOf(piecesOf(bench.inWords(bench.codeOf(open.id), open, true), files.map(({ id, kind, name }) => ({ id, kind: kind as Code, name, text: bench.codeOf(id) }))), bench.tree.isExample);
  const here = places.part.id;
  // Every folder round it is open, however deep it lies: a course joined as one part holds its own parts as folders of lessons.
  const round: string[] = [];
  for (let at = folder ?? null; at; at = bench.tree.get(at.in) ?? null) round.push(lineOf(here, at.id));
  return { lesson: lineOf(here, open.id), under: [lineOf(here, open.id), lineOf(here), projectLine(places.project.id), ...round], all };
}

/** The simulation or the kept output that a panel of its own shows; null for any other panel, or where it has none. */
export const aloneIn = ({ tree, artifact, simulation }: Bench, panel: string | null): Component | null => (panel === 'made' ? simulation : panel === 'artifacts' && artifact?.what === null ? tree.get(artifact.id) : null);

/** The lesson that is open, by its part and its id, where nothing stands in front of it: none while a program of no lesson is open, nor
 *  with a simulation's panel, a kept output or an empty Artifacts in front. */
export function lessonInFront({ part }: Pick<Places, 'part'>, bench: Bench, panel: string | null): { part: string; lesson: string } | null {
  const { lesson } = bench.folder;
  return !lesson || panel === 'made' || (panel === 'artifacts' && !bench.artifact?.what) ? null : { part: part.id, lesson: lesson.id };
}

/** Where one stands, for the index: the lessons done, the one open, and those that the page's tabs show (tabbing.ts). Where no tab shows
 *  the open one, something else is in front: it is not marked as here, nor is a cell of it as the one being read. */
export function progressOf(done: ReadonlySet<string>, now: string | null, reading: number | null, shown: readonly { part: string; lesson: string }[]): Progress {
  const held = new Set(shown.map((one) => lineOf(one.part, one.lesson)));
  const behind = !!now && !held.has(now);
  return { done, now, reading: behind ? null : reading, held, behind };
}

/** The line of what is in front on the page, `panel` being the one in front among its tabs: the simulation or the kept output that is seen
 *  in a panel of its own, where it has a line, else the lesson that is open, or the file where that is a cell of none. */
export function frontLine({ part }: Pick<Places, 'part'>, bench: Bench, panel: string | null): string | null {
  const { tree, code } = bench;
  const seen = aloneIn(bench, panel);
  if (seen && tree.shownIn(seen.in).some((one) => one.id === seen.id)) return lineOf(part.id, seen.id);
  const one = bench.folder.lesson ?? code;
  return one ? lineOf(part.id, one.id) : null;
}

/** The row something is drawn as: its own line, or the folder or part line a lesson is taken into (`opens`); null where it has none. */
export function rowOf(nodes: readonly OutlineNode[], line: string | null): string | null {
  if (!line) return null;
  for (const one of nodes) {
    if (one.id === line || (one as { opens?: string }).opens === line) return one.id;
    const deeper = one.children ? rowOf(one.children, line) : null;
    if (deeper) return deeper;
  }
  return null;
}

/** Each lesson as it was last read, by its line, with what it was read from: it is read again only where its words or its files changed,
 *  and not as the section being read moves. */
export type LessonsRead = Map<string, { key: string; plan: Section[]; judged: Map<number, string> }>;

export interface Index {
  opened: Opened;
  progress: Progress;
  level: Level;
  /** Whether a line that folds old lessons away is open. */
  open: Known['open'];
  /** The files of a part whose answers were right. */
  right: (part: Part) => ReadonlySet<string>;
  read?: LessonsRead;
}
/** The index beside the page, as it is drawn: the lines of `projectNodes`, every lesson of the open project with its cells and how each
 *  stands (`cellStands`): its steps right or not as kept with its part, the rest by them and the lesson. */
export function indexNodes(places: Places, treeOf: (part: Part) => Tree, { opened, progress, level, open, right, read: last = new Map() }: Index): OutlineNode[] {
  const all = projectNodes(places, treeOf, { done: progress.done, open });
  const others = new Map<string, readonly Section[]>();
  const stands = new Map<string, readonly (Stand | null)[]>();
  const hows = new Map<string, string>();
  for (const part of places.project.parts) {
    const tree = treeOf(part);
    const answered = right(part);
    for (const one of tree.listed().filter((each) => each.kind === 'lesson')) {
      const files = filesOf(tree, one).map((each) => ({ id: each.id, kind: each.kind as Code, name: each.name, text: tree.words(each.id) }));
      const line = lineOf(part.id, one.id);
      const words = tree.words(one.id);
      const key = JSON.stringify([words, files]);
      let read = last.get(line);
      if (read?.key !== key) {
        const pieces = piecesOf(words, files);
        const judged = new Map(judgedOf(pieces, (file) => { const it = tree.get(file); return it?.lab ? tree.labOf(it) : null; }, tree.labOf(one)).map((step) => [step.at, step.file]));
        read = { key, plan: sectionsOf(pieces, tree.isExample), judged };
        last.set(line, read);
      }
      const { plan, judged } = read;
      others.set(line, plan);
      const before = doneBefore(tree, part.id, one, [...judged.values()], progress.done);
      if (before) hows.set(line, before.how);
      stands.set(line, cellStands(cellsOf(plan, judged, answered, before, tree.toAnswerAgain), progress.done.has(line), line === opened.lesson ? progress.reading : null));
    }
  }
  return atLevel(indexed(withSections(all, opened.lesson, opened.all, (file) => lineOf(places.part.id, file), others), { ...progress, cells: (line) => stands.get(line) ?? null, how: (line) => hows.get(line) ?? null }), level, projectLine(places.project.id));
}

/** The names of the lines that show, each stepped in by its depth, for what is open and what is typed in the search: the Outline's own
 *  rule, so what is tested here is what is drawn. */
export const shownLines = (nodes: readonly OutlineNode[], open: ReadonlySet<string>, typed = ''): string[] => linesOf(nodes, open, typed).map((one) => `${'  '.repeat(one.depth)}${one.node.name}`);

/** The first of "Project", "Project 2", "Project 3"… that no project of the workspace is called: a plain name in the convention, with
 *  nothing of its state in it, until the person names it. */
export function freeName(among: readonly { name: string }[], word = 'Project'): string {
  const taken = new Set(among.map((one) => one.name.trim().toLowerCase()));
  for (let at = 1; ; at += 1) {
    const name = at === 1 ? word : `${word} ${at}`;
    if (!taken.has(name.toLowerCase())) return name;
  }
}

export interface Adding {
  places: Places;
  /** The acts the agent has: the project is made by the same one, so what the button does the agent can do. */
  acts: readonly Act[];
  here: Here;
  /** Asks the name of what was made, as Rename does, with what it was called to begin with; null where they kept that. */
  name: (made: Project) => Promise<string | null>;
}

/** Adds a project to the end of the workspace that is open by the `project` act, then asks its name and gives it the name typed, as typed:
 *  the project made, or why none was, in a sentence. */
export async function addProject({ places, acts, here, name }: Adding): Promise<Project | string> {
  const act = acts.find((one) => one.name === 'project');
  if (!act) return 'Projects cannot be added here.';
  const called = freeName(places.projects);
  const came = act.run({ act: 'project', name: called }, here);
  if (typeof came === 'string') return came;
  const made = places.projects.find((one) => one.name === called);
  if (!made) return 'The project was not made.';
  const named = await name(made);
  if (named && named.trim() !== made.name && !places.refuses(named, places.projects, made.id)) places.renameProject(named, made.id);
  return places.projects.find((one) => one.id === made.id) ?? made;
}
