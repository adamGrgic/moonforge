// What a drop in the Projects tree does with the lines dropped: things of a part moved into a folder of it, to its top or into another
// part, or made parts of a project where they are dropped between its parts; or why not, in a sentence that says what can be done
// instead. Each is one change, put back whole by what it answers. Pure but for the places and trees it is handed.

import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import type { Places, Part } from './places.ts';
import type { Tree } from './tree.ts';
import { isBeforeLine, KEPT_BEFORE } from './before.ts';
import { movable, moveIn, partsFrom } from './changing.ts';
import { sectionFor, sectionOf } from './page.ts';

/**
 * A line of the tree: a project (`w:…`), a part of one (`p:…`), a component of that (`c:part:component`), or an output of it
 * (`c:part:component:what`). The letters are from when a project was called a workspace, and a part a project: which lines are
 * open is kept by them.
 */
export const lineOf = (part: string, component?: string): string => (component === undefined ? `p:${part}` : `c:${part}:${component}`);
export const projectLine = (project: string): string => `w:${project}`;
/** The project a line is, and null where it is something in one. */
export const projectOf = (line: string | null): string | null => (line?.startsWith('w:') ? line.slice(2) : null);
export const ofLine = (line: string): { part: string; component: string | null; output: string | null } => {
  const [, part = '', component = null, output = null] = line.split(':');
  return { part, component, output };
};

/** What came of a drop: what puts it back and what to say of it where something left its part (empty where it was moved in its own),
 *  or why it was not done. */
export type Dropped = { back: () => void; says: string } | string;

/** The lines drawn under a line, wherever that is among those drawn. */
function drawnUnder(drawn: readonly OutlineNode[], parent: string): readonly OutlineNode[] {
  const find = (all: readonly OutlineNode[]): OutlineNode | null => {
    for (const one of all) {
      const found = one.id === parent ? one : find(one.children ?? []);
      if (found) return found;
    }
    return null;
  };
  return find(drawn)?.children ?? [];
}

/** The thing that follows a place in a folder (null: the top) of a part: that of the first line from the `index`th on, of those drawn there
 *  without the `lines` dropped, that is a thing standing there; null where none is. The plan of a lesson stands for the lesson: its first
 *  line is where the lesson begins, and a place further down in it is after the lesson. */
function following(tree: Tree, part: string, into: string | null, drawn: readonly OutlineNode[], lines: readonly string[], index: number): string | null {
  // The lesson that is open is drawn as its plan alone, whose lines do not name it: it is the one there with no line of its own.
  const open = () => tree.children(into).find((one) => one.kind === 'lesson' && !drawn.some((each) => each.id === lineOf(part, one.id)))?.id ?? null;
  for (const { id } of drawn.filter((one) => !lines.includes(one.id)).slice(index)) {
    const section = sectionOf(id);
    if (section) continue;
    const of = section === null ? id : sectionFor(id);
    const thing = of === null ? open() : ofLine(of).component;
    if (thing !== null && !isBeforeLine(of) && tree.get(thing)?.in === into) return thing;
  }
  return null;
}

/** The lines dropped under `parent` (null: among the projects) at `index` among what is drawn there without them, as the kit's outline
 *  says a move. `drawn` is every line as it is drawn where they were dropped: the full tree and the index beside the page draw different
 *  ones. The things go before the one that follows the place, or last where none does, and what is not drawn keeps its place. */
export function dropIn(places: Places, treeOf: (part: Part) => Tree, lines: readonly string[], parent: string | null, index: number, drawn: readonly OutlineNode[]): Dropped {
  const all = lines.map(ofLine);
  const [first] = all;
  if (!first) return 'Choose something to move first.';
  if (lines.some(isBeforeLine)) return `${KEPT_BEFORE} is only a line that lists old lessons. Open it, and move the lessons in it.`;
  if (isBeforeLine(parent)) return `${KEPT_BEFORE} lists the old lessons you had done, and nothing is put in it. Drop it on a folder or a part.`;
  if (lines.some((one) => projectOf(one) !== null) || all.some((one) => one.component === null))
    return 'Projects and their parts stand in the order they were made, and a part goes into nothing else. To put what a part holds somewhere else, open it and drag its things there.';
  if (all.some((one) => one.output)) return 'An output stays with its file. Keep it, and it is a thing of its own.';
  if (all.some((one) => one.part !== first.part)) return 'Things of one part are moved together: choose those of one part, then move the others after.';
  const from = places.partOf(first.part);
  if (!from) return 'That part is not here any more.';
  const ids = all.map((one) => one.component!);
  const what = ids.length === 1 ? (treeOf(from).get(ids[0]!)?.name ?? 'It') : `${ids.length} things`;
  const project = projectOf(parent);
  if (parent === null) return 'A thing of a part goes into a folder or a part, or between the parts of a project, where it becomes a part of its own.';
  if (project !== null) {
    const owner = places.workspaces.flatMap((one) => one.projects).find((one) => one.id === project);
    if (!owner) return 'That project is not here any more.';
    const back = partsFrom(places, treeOf, from, ids, owner.id, index);
    if (typeof back === 'string') return back;
    return { back, says: `${what} ${ids.length === 1 ? 'is a part' : 'are parts'} of ${owner.name} now` };
  }
  const into = ofLine(parent);
  const to = places.partOf(into.part);
  if (!to) return 'That part is not here any more.';
  const there = treeOf(to);
  if (into.output || (into.component !== null && there.get(into.component)?.kind !== 'folder')) return 'Only a folder holds other things: drop it on a folder or a part, or between the parts of a project.';
  const here = treeOf(from);
  const chosen = movable(here, ids, to.id === from.id ? here : there, into.component);
  if (typeof chosen === 'string') return chosen;
  const next = following(there, to.id, into.component, drawnUnder(drawn, parent), lines, index);
  const backs: (() => void)[] = [];
  const back = () => backs.splice(0).reverse().forEach((one) => one());
  // Each goes right before the one that follows, whose place is another once one from above it was moved.
  for (const one of chosen) {
    const among = treeOf(to).children(into.component).filter((each) => each.id !== one.id);
    const moved = moveIn(treeOf, from, one.id, to, into.component, (next === null ? among.length : among.findIndex((each) => each.id === next)) + 1);
    if (typeof moved === 'string') return (back(), moved);
    backs.push(moved);
  }
  if (to.id === from.id) return { back, says: '' };
  const where = into.component === null ? to.name : `${there.get(into.component)!.name}, in ${to.name}`;
  return { back, says: `${what} ${ids.length === 1 ? 'was' : 'were'} moved to ${where}` };
}
