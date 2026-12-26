// The lines of the Projects tree, as moonglass's Outline draws them and its search narrows them, and a project added from the panel's
// head. Pure but for the places and trees it is handed: `projects.tsx` draws it, and the tests read it without a page.

import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import { linesOf } from '../../moonglass/src/core/tree.ts';
import type { Act, Here } from './ask/helper.ts';
import { outputsOf } from './artifacts.ts';
import { BEFORE, beforeLine, isFolded, KEPT_BEFORE, languagesOf } from './before.ts';
import { lineOf, projectLine } from './dropping.ts';
import type { Part, Places, Project } from './places.ts';
import type { Component, Tree } from './tree.ts';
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
 *  line with the others there; where an old one and the one that took its place both have a line, each says its language. */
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
  const drawn = (part: string, tree: Tree, all: readonly Component[]): OutlineNode[] =>
    all.map((one) => {
      if (one.kind === 'folder') return { ...line(part, tree, one), children: lines(part, tree, one.id) };
      if (!isCode(one)) return line(part, tree, one);
      return { ...line(part, tree, one), children: [...outputsOf(one).map(({ id, name, type }) => ({ id: lineOf(part, id), name, kind: type, small: true })), ...tree.keptOf(one).map((each) => ({ ...line(part, tree, each), small: true }))] };
    });
  return places.projects.map((of) => ({
    id: projectLine(of.id),
    name: of.name,
    kind: 'project',
    strong: of.id === places.project.id,
    ...tagged(places.markOf('project', of.id)),
    children: of.parts.map((part) => ({ id: lineOf(part.id), name: part.name, kind: 'part', strong: part.id === places.part.id, ...tagged(places.markOf('part', part.id)), children: lines(part.id, trees.get(part.id)!, null) })),
  }));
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
