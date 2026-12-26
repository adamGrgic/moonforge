// What is kept from before: the lessons that ship no longer, as the index and the agent are told of them. One that was done, and whose
// place another took, goes out of the way, into one folded line at the end of where it stands. That is how it is drawn, and nothing in the
// tree is moved. What was done in it is said of the lesson that took its place. Pure: it reads the tree and the lessons done.

import { lineOf, ofLine } from './dropping.ts';
import type { Cell, Section } from './page.ts';
import { languageNamed } from './program.ts';
import type { Component, Tree } from './tree.ts';
import { isOwn, turnedInto } from './tree.ts';

/** What the folded line is called, and its kind among the lines of the tree. */
export const KEPT_BEFORE = 'Kept from before';
export const BEFORE = 'before';
/** The folded line of a part, or of a folder of lessons in it: no component, so nothing is done to it but to fold it. */
export const beforeLine = (part: string, folder: string | null): string => `${BEFORE}:${part}:${folder ?? ''}`;
export const isBeforeLine = (line: string | null): boolean => !!line?.startsWith(`${BEFORE}:`);

/** The lesson of a folder: its words, which its line in the index is. */
export const wordsIn = (tree: Tree, folder: Component): Component | null => tree.children(folder.id).find((one) => one.kind === 'lesson' && !isOwn(one)) ?? null;

/** Whether a lesson's folder is drawn in the folded line: it ships no longer, another took its place, it was done, and the person never
 *  put it where it stands themselves. */
export function isFolded(tree: Tree, part: string, one: Component, done: ReadonlySet<string>): boolean {
  if (!tree.replacedBy(one) || tree.hasMoved(one)) return false;
  const words = wordsIn(tree, one);
  return !!words && done.has(lineOf(part, words.id));
}
/** The folded line a lesson is drawn in; null where it has a line of its own. */
export function foldOf(tree: Tree, part: string, lesson: Component | null, done: ReadonlySet<string>): string | null {
  const folder = lesson && tree.get(lesson.in);
  return folder && isFolded(tree, part, folder, done) ? beforeLine(part, folder.in) : null;
}

/** The language each lesson says as a tag, by its line: an old one and the one that took its place, where both have a line. `trees` are
 *  the parts drawn, `open` whether a folded line is open. */
export function languagesOf(trees: readonly { part: string; tree: Tree }[], done: ReadonlySet<string>, open: (line: string) => boolean): Map<string, string> {
  const folders = trees.flatMap(({ part, tree }) => tree.all.filter((one) => one.kind === 'folder' && one.lab !== undefined).map((one) => ({ part, tree, one })));
  const now = new Map(folders.map((each) => [each.one.id, each]));
  const said = new Map<string, string>();
  for (const { part, tree, one } of folders) {
    // One they moved to another part is known by its id alone: that part never had it to say that it ships no longer.
    const into = turnedInto(tree.lessonOf(one) ?? one.lab);
    const led = into === null ? undefined : now.get(`f-${into}`);
    if (!led || (isFolded(tree, part, one, done) && !open(beforeLine(part, one.in)))) continue;
    for (const each of [{ part, tree, one }, led]) {
      const language = each.tree.languageOf(each.one);
      if (language) said.set(lineOf(each.part, each.one.id), language);
    }
  }
  return said;
}

/** What was done of a lesson in the one whose place it took: how it is said, and whether a step of it was. */
export interface DoneBefore {
  how: string;
  step: (file: string) => boolean;
}
/** That of a lesson of a part, by its words, whose done mark was carried to it; null for any other. `judged` are its steps' files. Where
 *  it has more steps than the old one had, only those the old one had, by their names, are said to be done: nobody did the others. */
export function doneBefore(tree: Tree, part: string, lesson: Component, judged: readonly string[], done: ReadonlySet<string>): DoneBefore | null {
  if (!done.has(lineOf(part, lesson.id))) return null;
  const id = tree.lessonOf(lesson);
  const from = tree.cameFrom(id);
  if (!from || ![...done].some((line) => ofLine(line).component === from.words)) return null;
  const { file, steps } = from;
  const [was] = steps ?? [];
  // A tree that never saw the old lesson cannot say how many steps it had: it was done whole.
  const step = (one: string) => !steps || judged.length <= steps.length || steps.includes(`${was}${one.slice(id!.length)}`);
  return { how: file ? `Done in the ${languageNamed(file).name} lesson` : 'Done in the lesson it took the place of', step };
}

/** The cells of a lesson as its index marks them: each step by whether its answer was right, or was in the lesson before it. */
export const cellsOf = (plan: readonly Section[], judged: ReadonlyMap<number, string>, right: ReadonlySet<string>, before: DoneBefore | null): Cell[] =>
  plan.map((cell): Cell => {
    if (cell.kind === 'words') return { kind: 'words' };
    if (cell.example) return { kind: 'example' };
    const file = judged.get(cell.piece);
    if (file === undefined) return { kind: 'code' };
    return { kind: 'judged', right: right.has(file), ...(!right.has(file) && before?.step(file) ? { before: true as const } : {}) };
  });

/** What the agent is told of a line that is a lesson no longer shipped, after its name; nothing for any other. */
export function beforeSaid(tree: Tree, one: Component): string {
  if (one.kind !== 'folder' || !tree.isGone(one)) return '';
  const now = tree.replacedBy(one);
  return now ? `, kept from before: its ${tree.languageOf(now) ?? 'newer'} lesson, id ${now.id}, took its place` : ', kept from before: it is no longer shipped';
}
