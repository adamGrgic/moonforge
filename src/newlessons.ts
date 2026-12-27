// New lessons of a course that stands in a part of the person's own (docs/decisions/0041): the line that offers them at the end of that
// part, what the agent is told of them, and putting them in at a press. Which they are, and in which part, is read by `newLessons`
// (places.ts). Pure but for the places and trees it is handed.

import { DOT, numberOf, titleOf } from './names.ts';
import type { NewLesson, NewLessons, Part, Places } from './places.ts';
import { lessonsAt } from './tidy.ts';
import type { Component, Tree } from './tree.ts';
import { homeOf } from './updates.ts';

/** The kind of the line among the lines of the tree. */
export const OFFER = 'offer';
/** The line of one course's new lessons in a part: no component, so nothing is done to it but to press it. */
export const newLine = (part: string, course: string): string => `${OFFER}:${part}:${course}`;
export const isNewLine = (line: string | null): boolean => !!line?.startsWith(`${OFFER}:`);
/** The part and the course such a line is of. */
export const ofNewLine = (line: string): { part: string; course: string } => {
  const [, part = '', course = ''] = line.split(':');
  return { part, course };
};

export const howMany = (count: number): string => `${count} new ${count === 1 ? 'lesson' : 'lessons'}`;
/** What the line says. */
export const offerSaid = ({ lessons, course }: Pick<NewLessons, 'lessons' | 'course'>): string => `${howMany(lessons.length)} in ${course.name}`;

interface Place {
  into: string | null;
  at: number;
}
/** What was changed beside the lessons put in, for Undo: names that were numbered on, and folders that were made. */
interface Changed {
  renamed: { id: string; was: string; now: string }[];
  made: string[];
}

/** Whether something has the name it shipped with, its number aside. */
const isAsShipped = (tree: Tree, one: Component): boolean => !!tree.cameAs(one)?.some((name) => titleOf(name) === titleOf(one.name));

/** Puts something in by `put`, handed its name: numbered on from what stands before it where the lessons there are numbered. Those after
 *  it are numbered on as far as two would have one number, and never one whose name the person gave. */
function putNumbered(tree: Tree, { into, at }: Place, title: string, changed: Changed, put: (name: string) => void): void {
  const [all, series] = [tree.children(into), lessonsAt(tree, into)];
  if (!series.some((one) => numberOf(one.name))) return put(title);
  const before = series.filter((one) => all.indexOf(one) < at);
  let n = (numberOf(before.at(-1)?.name ?? '')?.n ?? before.length) + 1;
  put(`${n}${DOT}${title}`);
  for (const one of series.slice(before.length)) {
    if (numberOf(one.name)?.n !== n || !isAsShipped(tree, one)) return;
    n += 1;
    const now = `${n}${DOT}${titleOf(one.name)}`;
    changed.renamed.push({ id: one.id, was: one.name, now });
    tree.rename(one.id, now);
  }
}

/** Where a lesson of a course goes in a part: after the nearest one before it in the course that stands there, with the old one kept beside
 *  that; else last where the course stands. Where that one stands in the folder it ships in, and this one ships in another, it goes into
 *  its own, made right after that folder where it is not there. */
function placeFor(tree: Tree, order: NewLessons['order'], id: string, changed: Changed): Place {
  const at = order.findIndex((one) => one.id === id);
  const { group } = order[at]!;
  const standing = (all: NewLessons['order']) => {
    for (const { id, was, group } of all) {
      const [now, old] = [tree.placeAfter(id), was === undefined ? null : tree.placeAfter(was)];
      const place = now && old && old.into === now.into && old.at > now.at ? old : (now ?? old);
      if (place) return { place, group };
    }
    return null;
  };
  const before = standing(order.slice(0, at).reverse());
  const near = before ?? standing(order.slice(at + 1));
  const into = near?.place.into ?? null;
  const home = homeOf(group);
  if (group && home !== null && into !== null && into !== home && into === homeOf(near!.group)) {
    if (!tree.get(home)) {
      const beside = tree.get(into)!;
      const all = tree.children(beside.in);
      const place = { into: beside.in, at: before ? all.indexOf(beside) + 1 : all.length };
      putNumbered(tree, place, numberOf(beside.name) ? titleOf(group.name) : group.name, changed, (name) => tree.putGroup(home, name, place.into, place.at));
      changed.made.push(home);
    }
    return { into: home, at: before ? 0 : tree.children(home).length };
  }
  return before?.place ?? { into, at: tree.children(into).length };
}

/** What came of putting lessons in: those that were, and what takes them out again and has them offered as they were. */
export interface PutIn {
  lessons: readonly NewLesson[];
  back: () => void;
}
/** Puts the new lessons that are to be had in a part into it, `only` those with these ids where some are named; or says why none was. */
export function putNew(places: Places, treeOf: (part: Part) => Tree, part: string, only?: readonly string[]): PutIn | string {
  const all = places.newLessons().filter((one) => one.part.id === part);
  const to = places.partOf(part);
  if (!to || !all.length) return `There are no new lessons for ${to ? to.name : 'that part'}.`;
  const tree = treeOf(to);
  const put: NewLesson[] = [];
  const changed: Changed = { renamed: [], made: [] };
  for (const { lessons, left, order } of all)
    for (const { id } of order) {
      const one = [...lessons, ...left].find((each) => each.id === id && (!only || only.includes(id)));
      // One that another window put in just now stands there already.
      if (!one || tree.hasLesson(id)) continue;
      const place = placeFor(tree, order, id, changed);
      // A lesson in a folder made for it is the first of a series of its own.
      const title = changed.made.includes(place.into ?? '') && !tree.children(place.into).length ? `1${DOT}${one.title}` : one.title;
      putNumbered(tree, place, title, changed, (name) => void tree.putLesson(id, name, place.into, place.at));
      if (tree.hasLesson(id)) put.push(one);
    }
  if (!put.length) return `They are in ${to.name} already, or are not to be had any more.`;
  const unsettled = places.settleNew(put.map((one) => one.id), 'had');
  return {
    lessons: put,
    back: () => {
      const still = places.partOf(part);
      if (still) {
        const now = treeOf(still);
        for (const one of [...put].reverse()) now.unputLesson(one.id);
        // What they put in a folder since keeps it, and a name they changed since is theirs.
        for (const id of [...changed.made].reverse()) if (now.get(id) && !now.children(id).length) now.remove(id);
        for (const one of [...changed.renamed].reverse()) if (now.get(one.id)?.name === one.now) now.rename(one.id, one.was);
      }
      unsettled();
    },
  };
}

/** What the agent is told of a part, after its name: what is offered there, and what was left. Nothing where there is neither. */
export function newSaid(places: Places, part: Part): string {
  const named = (all: readonly NewLesson[]) => all.map((one) => one.title).join(', ');
  return places
    .newLessons()
    .filter((one) => one.part.id === part.id)
    .map((one) => {
      const offered = one.lessons.length ? `; ${offerSaid(one)} ${one.lessons.length === 1 ? 'is' : 'are'} offered there: ${named(one.lessons)} (act=offer part=${part.id})` : '';
      const left = one.left.length ? `; they chose Not now for ${howMany(one.left.length)} in ${one.course.name}: ${named(one.left)} (act=offer part=${part.id} puts them in where they ask for them, and only then)` : '';
      return offered + left;
    })
    .join('');
}
