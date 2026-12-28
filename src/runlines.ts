// The lines of a program that say what it is run with, in the languages that write them as comments: `//! a = 1..16` in WGSL, which
// compute.ts reads, and `; run over([3, 9], 2, 5)` in LLVM's language, which its interpreter does (courses/stands/ll.head). What a lesson
// has to print belongs to them, so they are the lesson's, and all else in the program is the learner's: where an update changes them, those
// that still stand as they shipped are changed in the learner's program too (updates.ts, tree.ts), and a refusal says where they are not
// the lesson's (program.ts). No other language here has such lines; one that comes to have them is named in `LINES`, and nowhere else.
//
// The lines that belong together are a run of them with no code between: the first in a program is the lesson's. In a step that goes on
// from the one above (steps.ts, `carried`) the learner's program from there stands first, with that step's own lines. Pure.

interface Lines {
  /** Such a line, as what runs the program reads it, and the name in it that tells it from the others. */
  line: RegExp;
  /** Whether there is code in a line that is none, and how many comments are open after it, where so many were before. */
  code: (line: string, open: number) => [boolean, number];
}
/** WGSL: a comment to the line's end, and one that goes over lines and may hold another. */
function wgsl(line: string, open: number): [boolean, number] {
  let isCode = false;
  for (let at = 0; at < line.length; at += 1) {
    const two = line.slice(at, at + 2);
    if (two === '/*') (open += 1), (at += 1);
    else if (open && two === '*/') (open -= 1), (at += 1);
    else if (!open && two === '//') break;
    else if (!open && /\S/.test(line[at]!)) isCode = true;
  }
  return [isCode, open];
}
/** By the ending of a file's name. */
const LINES: Readonly<Record<string, Lines>> = {
  wgsl: { line: /^\s*\/\/!\s*(\w*)/, code: wgsl },
  ll: { line: /^\s*;\s*run\s+@?([\w.]+)\(.*\)\s*$/, code: (line) => [/^\s*[^;\s]/.test(line), 0] },
};
const linesFor = (ending: string): Lines | null => (Object.hasOwn(LINES, ending) ? LINES[ending]! : null);

/** Lines that belong together: where each stands in the text, from 0, and what it says. */
interface Run {
  at: number[];
  says: string[];
}
function runsIn(text: string, { line, code }: Lines): Run[] {
  const runs: Run[] = [];
  let [open, isOn] = [0, false];
  for (const [at, one] of text.split('\n').entries()) {
    const [isCode, after] = code(one, open);
    open = after;
    if (line.test(one)) {
      if (!isOn) runs.push({ at: [], says: [] });
      isOn = true;
      runs.at(-1)!.at.push(at);
      runs.at(-1)!.says.push(one.trim());
    } else if (isCode) isOn = false;
  }
  return runs;
}
const same = (one: readonly string[], other: readonly string[]): boolean => one.length === other.length && one.every((line, at) => line === other[at]);

/** A text with other lines in the place of those of one run. Only the lines that differ are touched; one more goes right after the one
 *  before it. */
function put(text: string, { at, says }: Run, now: readonly string[]): string {
  let top = 0;
  while (top < says.length && top < now.length && says[top] === now[top]) top += 1;
  let [end, to] = [says.length, now.length];
  while (end > top && to > top && says[end - 1] === now[to - 1]) [end, to] = [end - 1, to - 1];
  const lines: (string | string[])[] = text.split('\n');
  const both = Math.min(end, to);
  for (let k = top; k < end; k += 1) {
    const one = lines[at[k]!] as string;
    lines[at[k]!] = k < both ? `${/^\s*/.exec(one)![0]}${now[k]!}${/\s*$/.exec(one)![0]}` : [];
  }
  if (to > both) {
    const beside = both ? at[both - 1]! : at[0]!;
    const one = lines[beside] as string;
    const more = now.slice(both, to).map((line) => (one.endsWith('\r') ? `${line}\r` : line));
    lines[beside] = both ? [one, ...more] : [...more, one];
  }
  return lines.flat().join('\n');
}
/** A text without the lines of one run. */
const without = (text: string, { at }: Run): string => text.split('\n').filter((_, n) => !at.includes(n)).join('\n');

/** A program as it shipped, and as it ships now. */
export interface Shipped {
  was: string;
  now: string;
}
/** Which run in the learner's program is the one that shipped as `says`: the first, or, in a step that may go on from those above it, the one
 *  that stands where its own part begins, after two empty lines or after the lines of a step above. -1 where they changed it. */
function placeOf(text: string, runs: readonly Run[], says: readonly string[], above: readonly (readonly string[])[]): number {
  if (runs[0] && same(runs[0].says, says)) return 0;
  const found = above.length ? runs.flatMap((one, n) => (n && same(one.says, says) ? [n] : [])) : [];
  if (found.length !== 1) return -1;
  const [n] = found as [number];
  const lines = text.split('\n');
  const [first] = runs[n]!.at as [number];
  const begins = first > 1 && !lines[first - 1]!.trim() && !lines[first - 2]!.trim();
  return begins || above.some((one) => same(one, runs[0]!.says)) ? n : -1;
}

/**
 * The learner's program with the lines as they ship now, where an update changed them and theirs stand as they shipped; every other letter
 * is as it was. `base` is what theirs is weighed against from then on: what it shipped as with those lines, and what ships now where the
 * update changed nothing else. Null where there is nothing to take: the update left the lines as they were, or the learner changed them.
 * `above` are the lesson's programs before it, whose lines stand in it too where it goes on from them.
 */
export function relined(ending: string, { was, now }: Shipped, mine: string, above: readonly Shipped[] = []): { mine: string; base: string } | null {
  const lines = linesFor(ending);
  if (!lines) return null;
  const first = (text: string): Run | undefined => runsIn(text, lines)[0];
  // Shipped once with the answer of the step above before it, and now without, a program's first lines are not the same ones.
  const alike = runsIn(was, lines).length === runsIn(now, lines).length;
  const [had, has] = [first(was), alike ? first(now) : undefined];
  const others = above.map((one) => [first(one.was)?.says, first(one.now)?.says] as const);
  const known = above.length ? [...others.flat().filter((one) => one !== undefined), []] : [];
  const runs = runsIn(mine, lines);
  let [text, base] = [mine, was];
  let own = had ? placeOf(mine, runs, had.says, known) : -1;
  if (had && has && !same(had.says, has.says)) {
    if (own >= 0) text = put(text, runs[own]!, has.says);
    // They may stand there already: written, and not noted, as where the app was closed between the two.
    else own = placeOf(mine, runs, has.says, known);
    if (own >= 0) base = without(was, had) === without(now, has) ? now : put(was, had, has.says);
  }
  // The learner's program from the step above, where it stands in this one: a step with no code of its own is that alone.
  const before = own > 0 ? own : above.length && !was.trim() ? Infinity : 0;
  for (const [old, next] of others) {
    if (!old || !next || same(old, next)) continue;
    const found = runsIn(text, lines).filter((one, n) => n < before && same(one.says, old));
    if (found.length === 1) text = put(text, found[0]!, next);
  }
  return text === mine && base === was ? null : { mine: text, base };
}

/**
 * What a program shipped as before its lines were changed, where only what it ships as `now` and digests of what it ever shipped as are
 * known: the text of now with the lines the learner's program has, where that is one that `shipped`. Null where it is none: the learner
 * changed the lines, or the update changed more than them. `goesOn` where it is a step that may go on from the one above.
 */
export function shippedWith(ending: string, now: string, mine: string, shipped: (text: string) => boolean, goesOn = false): string | null {
  const lines = linesFor(ending);
  const has = lines && runsIn(now, lines)[0];
  if (!has) return null;
  for (const { says } of runsIn(mine, lines).slice(0, goesOn ? undefined : 1)) {
    if (same(says, has.says)) continue;
    const was = put(now, has, says);
    if (shipped(was)) return was;
  }
  return null;
}

/** The lines a program has, as they are compared: how many spaces there are says nothing. */
const said = (text: string, lines: Lines): { at: number; says: string; name: string }[] =>
  runsIn(text, lines).flatMap((run) => run.says.map((says, k) => ({ at: run.at[k]! + 1, says: says.replace(/\s+/g, ' '), name: lines.line.exec(says)![1]! })));
const quoted = (line: string): string => `“${line.length > 90 ? `${line.slice(0, 89)}…` : line}”`;
/** Why a program is not run as its lesson runs it, in a sentence with the line to look at; null where it is. `goesOn` where the learner's
 *  program from the step above stands in it too, whose own lines are nobody's to say. */
export function unlike(ending: string, start: string, code: string, goesOn = false): string | null {
  const lines = linesFor(ending);
  if (!lines) return null;
  const [lesson, theirs] = [said(start, lines), said(code, lines)];
  if (!lesson.length) return null;
  const more = [...theirs];
  const missing = lesson.filter(({ says }) => {
    const at = more.findIndex((one) => one.says === says);
    return at < 0 || !more.splice(at, 1);
  });
  const sentence = (says: string) => `The lines that say what it is run with are not the lesson’s: ${says}.`;
  const [gone] = missing;
  if (gone) {
    const other = more.find((one) => one.name === gone.name) ?? (goesOn || missing.length !== more.length ? undefined : more[0]);
    return sentence(other ? `line ${other.at} is ${quoted(other.says)}, and the lesson has ${quoted(gone.says)}` : `${quoted(gone.says)} is not there`);
  }
  if (more.length && !goesOn) return sentence(`line ${more[0]!.at}, ${quoted(more[0]!.says)}, is not one of them`);
  const kept = theirs.filter((one) => !more.includes(one));
  const moved = kept.find((one, at) => one.says !== lesson[at]!.says);
  return moved ? sentence(`line ${moved.at}, ${quoted(moved.says)}, stands where the lesson has ${quoted(lesson[kept.indexOf(moved)]!.says)}`) : null;
}
