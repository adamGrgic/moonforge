// Tidy names: the renames that would put a person's names into the convention (src/names.ts), each to be accepted or left. Nothing is
// renamed by itself: what is not accepted stays as it was typed. It is offered once, where there is something to offer. Pure but for
// the places and trees it is handed.

import type { Kept } from '../../moonglass/src/core/kept.ts';
import { faultsOf, nextIn, opens, seriesOf, tidied, titleOf } from './names.ts';
import type { Part, Places } from './places.ts';
import type { Component, Tree } from './tree.ts';
import { isOwn } from './tree.ts';
import { undoSaid } from './undoing.ts';

/** What a rename is of: a workspace, a project or a part by its id, or a component of a part. */
export type Named = { kind: 'workspace' | 'project' | 'part'; id: string } | { kind: 'component'; part: string; id: string };
export interface Rename {
  /** Its own, among the others. */
  key: string;
  of: Named;
  /** Where it stands, from its workspace. */
  where: string;
  was: string;
  now: string;
  /** Whether it is offered by itself: the name is one the person or their agent gave, and it strays also where no number of what ships
   *  is counted. The command lists it either way. */
  offered: boolean;
}

/** Whether something of a part is a lesson of its series: one of its own, or a folder that came with a lab, holds a lesson, or holds
 *  lessons of their own, as a folder of lessons does. */
export const isLessonLike = (tree: Tree, one: Component): boolean =>
  isOwn(one) || (one.kind === 'folder' && (one.lab !== undefined || tree.children(one.id).some((each) => (each.kind === 'lesson' && !isOwn(each)) || isLessonLike(tree, each))));
/** The lessons of the series in one place of a part, at its top or in a folder, in their order. One that ships no longer is in none. */
export const lessonsAt = (tree: Tree, into: string | null): Component[] => tree.children(into).filter((one) => isLessonLike(tree, one) && !tree.isGone(one));

/** What the name of a lesson the agent made is, put at the end of the lessons where it goes. */
export const lessonNamed = (tree: Tree, into: string | null, title: string): string => nextIn(title, lessonsAt(tree, into).map((one) => one.name));

/** Whether a name is one the person or their agent gave: of what they made, or another than it came with, its number aside, for what
 *  ships is numbered by its place. One whose first name is not known any more is taken to have come so. */
const isGiven = (name: string, came: readonly string[] | null): boolean => came === null || (came.length > 0 && !came.some((one) => titleOf(one) === titleOf(name)));
/** Which of a series are offered by themselves: those they named, where the name strays from the series as it is without the numbers of
 *  what ships. `came` is what each came with; null for what they made. */
function offeredIn(all: readonly { name: string; came: readonly string[] | null }[], parts = false): boolean[] {
  if (parts && opens(all.map((one) => one.name))) return [...offeredIn(all.slice(0, 1)), ...offeredIn(all.slice(1))];
  const given = all.map(({ name, came }) => isGiven(name, came));
  const series = seriesOf(all.map(({ name }, n) => (given[n] ? name : titleOf(name))));
  return all.map(({ name }, n) => given[n]! && series[n] !== name);
}

/** Renames of one group of things side by side: none that would give two of them one name. */
function among(all: readonly { of: Named; name: string; now: string; offered: boolean }[], where: string): Rename[] {
  const taken = (one: (typeof all)[number]) => all.some((each) => each !== one && each.now.toLowerCase() === one.now.toLowerCase());
  return all.filter((one) => one.now !== one.name && !taken(one)).map((one) => ({ key: `${one.of.kind}:${'part' in one.of ? `${one.of.part}:` : ''}${one.of.id}`, of: one.of, where, was: one.name, now: one.now, offered: one.offered }));
}

/** Every rename the convention would make of what there is, in the order it stands. */
export function tidyNames(places: Places, treeOf: (part: Part) => Tree): Rename[] {
  const all: Rename[] = [];
  const alone = (kind: 'workspace' | 'project', { id, name }: { id: string; name: string }) => ({ of: { kind, id }, name, now: tidied(name), offered: isGiven(name, places.cameAs(kind, id)) });
  all.push(...among(places.workspaces.map((one) => alone('workspace', one)), ''));
  for (const space of places.workspaces) {
    all.push(...among(space.projects.map((one) => alone('project', one)), tidied(space.name)));
    for (const project of space.projects) {
      const parts = seriesOf(project.parts.map((one) => one.name), true);
      const offered = offeredIn(project.parts.map((one) => ({ name: one.name, came: places.cameAs('part', one.id) })), true);
      const at = `${tidied(space.name)} › ${tidied(project.name)}`;
      all.push(...among(project.parts.map((one, n) => ({ of: { kind: 'part' as const, id: one.id }, name: one.name, now: parts[n]!, offered: offered[n]! })), at));
      for (const [n, part] of project.parts.entries()) {
        const tree = treeOf(part);
        const level = (into: string | null, where: string) => {
          const here = tree.children(into);
          const lessons = lessonsAt(tree, into);
          const series = seriesOf(lessons.map((one) => one.name));
          const offers = offeredIn(lessons.map((one) => ({ name: one.name, came: tree.cameAs(one) })));
          const offered = (one: Component) => (lessons.includes(one) ? offers[lessons.indexOf(one)]! : isGiven(one.name, tree.cameAs(one)));
          // One that ships no longer keeps the name it has, which the lesson that took its place may have too.
          const now = (one: Component) => (tree.isGone(one) ? one.name : lessons.includes(one) ? series[lessons.indexOf(one)]! : tidied(one.name));
          all.push(...among(here.filter((one) => (one.kind === 'folder' || isOwn(one)) && !tree.isGone(one)).map((one) => ({ of: { kind: 'component' as const, part: part.id, id: one.id }, name: one.name, now: now(one), offered: offered(one) })), where));
          for (const folder of here.filter((one) => one.kind === 'folder')) level(folder.id, `${where} › ${now(folder)}`);
        };
        level(null, `${at} › ${parts[n]!}`);
      }
    }
  }
  return all;
}

/** What has a name, as it is by now: its name, why another cannot be given to it, and how to give it one; null where it is not there any
 *  more. */
function namedNow(places: Places, treeOf: (part: Part) => Tree, of: Named): { name: string; refuses: (to: string) => string | null; rename: (to: string) => void } | null {
  if (of.kind === 'component') {
    const part = places.partOf(of.part);
    const tree = part && treeOf(part);
    const one = tree?.get(of.id);
    return tree && one ? { name: one.name, refuses: (to) => tree.refuses(to, one.in, one.id), rename: (to) => tree.rename(one.id, to) } : null;
  }
  const among = <T extends { id: string; name: string }>(groups: readonly (readonly T[])[], rename: (to: string, id: string) => void) => {
    const all = groups.find((group) => group.some((one) => one.id === of.id));
    return all ? { name: all.find((one) => one.id === of.id)!.name, refuses: (to: string) => places.refuses(to, all, of.id), rename: (to: string) => rename(to, of.id) } : null;
  };
  const spaces = places.workspaces;
  if (of.kind === 'workspace') return among([spaces], (to, id) => places.renameWorkspace(to, id));
  if (of.kind === 'project') return among(spaces.map((one) => one.projects), (to, id) => places.renameProject(to, id));
  return among(spaces.flatMap((one) => one.projects.map((each) => each.parts)), (to, id) => places.renamePart(to, id));
}

/** Gives things their old names back, each asked by itself: only where it still has the name it was given, and where nothing beside it has
 *  the old one by now. The others keep theirs, and it is said why. */
export function namesBack(places: Places, treeOf: (part: Part) => Tree, renames: readonly Pick<Rename, 'of' | 'was' | 'now'>[]): void {
  const find = (of: Named) => namedNow(places, treeOf, of);
  const left: { name: string; why: string }[] = [];
  let going = renames.filter(({ of, now }) => {
    const one = find(of);
    if (one?.name === now.trim()) return true;
    left.push(one ? { name: one.name, why: `${one.name} keeps its name: it was given that one since.` } : { name: now, why: `${now} is not there any more, so its name was not put back.` });
    return false;
  });
  // All go back at once, so that two may each have the name the other has now. One whose old name is taken has the new one again, which may
  // be the old name of another: they are asked until nothing changes.
  for (const { of, was } of going) find(of)!.rename(was);
  for (let asked = -1; asked !== going.length; ) {
    asked = going.length;
    going = going.filter(({ of, was, now }) => {
      const one = find(of)!;
      if (!one.refuses(was)) return true;
      one.rename(now);
      left.push({ name: now, why: `${now} keeps its name: another is called ${was} by now.` });
      return false;
    });
  }
  if (left.length === 1) undoSaid.tell(left[0]!.why);
  else if (left.length) undoSaid.tell(`${left.length} names stay as they are: ${left.map((one) => one.name).join(', ')}. Each was changed since, or its old name is taken by now.`);
}

/** Makes the renames chosen, and answers what puts them back. */
export function applyTidy(places: Places, treeOf: (part: Part) => Tree, chosen: readonly Rename[]): () => void {
  for (const { of, now } of chosen) namedNow(places, treeOf, of)?.rename(now);
  return () => namesBack(places, treeOf, chosen);
}

/** Said once it was offered, so that it is offered once. */
const OFFERED = 'moonforge.names.offered';
/** Whether to offer it now: never before, and with something to offer. It is then said to have been. */
export function offerOnce(kept: Kept, renames: readonly Rename[]): boolean {
  if (kept.read(OFFERED) || !renames.length) return false;
  kept.write(OFFERED, '1');
  return true;
}

/** Why one is offered, in a few words: the first thing wrong with its name, or its place in a series. */
export const whyOf = ({ was, now }: Rename): string => faultsOf(was)[0] ?? (now.replace(/^\d+ · /, '') === was.replace(/^\d+ · /, '') ? 'is numbered by its place among the others' : 'is put into the convention');
