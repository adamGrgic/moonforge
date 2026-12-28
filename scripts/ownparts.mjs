// ownparts.mjs <folder of data> [<index.json>]   says how the lessons in each part of somebody's own stand to what ships now: as they ship
//                                                already, older and to be brought up as the app next starts, to be turned then into the
//                                                lesson that took their place (docs/decisions/0039), or kept as they are since something in
//                                                them is theirs, and which kind of thing (docs/decisions/0040); which marks of what was
//                                                done an older move left behind, that are given back as the app next starts; and which
//                                                new lessons of a course are offered then, and in which part (docs/decisions/0041)
//
// The folder is the app's (MOONFORGE_DATA), or a copy of it: what is kept is in its folder kept/, a file for each name. It is read and
// never written, and nothing else is asked, so it may be run while the app is. What ships is this repository's own courses, unless the
// index another build packed is named (node scripts/courses.mjs pack <index.json> courses --apart <the packages>): without the packages
// their lessons are counted among those that ship no longer.
//
// Parts and lessons are named by their ids alone. No text, no name and no file of theirs is ever printed.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { packsOf, standsOf } from '../src/course/packs.ts';
import { GIVEN, Places, shipped, treeIn } from '../src/places.ts';
import { teach } from '../src/tree.ts';
import { packed, partsIn, standsIn } from './courses.mjs';
import { earlierIn } from './earlier.mjs';

/** What each kind of thing of theirs is called where they are counted. */
const KINDS = { words: 'words of theirs', code: 'code of theirs', step: 'code of theirs in a step', name: "a file's name of theirs", file: 'a file of theirs', output: 'an output they kept', run: 'a run of code of theirs', waiting: 'words that wait to be put in', alone: 'a file alone, without its lesson', unknown: 'nothing known of the version it has' };

/** What is kept in a folder of data, by name; null where it is none. */
export function keptFrom(folder) {
  const at = join(folder, 'kept');
  if (!existsSync(at)) return null;
  return new Map(readdirSync(at).filter((name) => name.startsWith('moonforge.')).map((name) => [name, readFileSync(join(at, name), 'utf8')]));
}

/** How the lessons stand in each part of somebody's own that has any: its id, and each lesson with how it stands. `courses` are the packs
 *  that ship. What the app writes as it reads is kept here alone, and let go of. */
export function standingsOf(kept, courses) {
  const now = new Map(kept);
  const store = { read: (key) => now.get(key) ?? null, write: (key, value) => void now.set(key, value), lasting: false };
  const parts = new Places(store, []).workspaces.flatMap((one) => one.projects).flatMap((one) => one.parts).filter((one) => !shipped(one));
  // Each tree is read before what ships is known, for as it knows that it takes it up.
  const trees = parts.map((part) => [part.id, treeIn(store, part)]);
  teach(courses, true);
  // An old lesson another took the place of is turned as the app starts, unless that one stands in a part of theirs already.
  const turns = (tree, lesson) => tree.olds.some(({ old, into }) => old === lesson && !trees.some(([, each]) => each.hasLesson(into)));
  return trees.map(([part, tree]) => ({ part, lessons: tree.standings().map((one) => (one.how === 'gone' && turns(tree, one.lesson) ? { ...one, how: 'turns' } : one)) })).filter((one) => one.lessons.length);
}

/** The marks an older move left behind, each with the part it is given back in as the app next starts: the app is started on what is kept,
 *  held here alone. None once it has started with them. */
export function givenBackOf(kept, courses) {
  const now = new Map(kept);
  teach(courses, true);
  return new Places({ read: (key) => now.get(key) ?? null, write: (key, value) => void now.set(key, value), lasting: false }, courses, { known: true }).givenBack;
}
/** The new lessons that are offered in each part of somebody's own as the app next starts, or that they left there: the app is started on
 *  what is kept, held here alone (docs/decisions/0041). */
export function offeredOf(kept, courses) {
  const now = new Map(kept);
  teach(courses, true);
  return new Places({ read: (key) => now.get(key) ?? null, write: (key, value) => void now.set(key, value), lasting: false }, courses, { known: true }).newLessons();
}
/** That, line by line: each part they are offered in with the lessons of each course, and how many there are. */
export function offeredSaid(all) {
  const ids = (some) => some.map((one) => one.id).join(', ');
  const count = (of) => all.reduce((sum, one) => sum + one[of].length, 0);
  const [asked, left] = [count('lessons'), count('left')];
  return [
    ...all.flatMap(({ part, course, lessons, left }) => [...(lessons.length ? [`${part.id}, new lessons of ${course.id} to be offered: ${ids(lessons)}`] : []), ...(left.length ? [`${part.id}, new lessons of ${course.id} they left: ${ids(left)}`] : [])]),
    asked || left ? `${asked} new ${asked === 1 ? 'lesson is' : 'lessons are'} offered as the app next starts, and ${left} left with Not now. None is put in without a press.` : 'No new lesson is offered.',
  ];
}
const MARKS = { done: 'done', right: 'right', again: 'to be answered again' };
/** That, line by line: each part they are given back in with what they are of, and how many there are. */
export function marksSaid(all) {
  if (!all.length) return ['No mark was left behind by an older move.'];
  const of = (what, some = all) => some.filter((one) => one.what === what);
  return [
    ...[...new Set(all.map((one) => one.to))].map((to) => `${to}, marks to be given back: ${all.filter((one) => one.to === to).map((one) => `${one.id} (${MARKS[one.what]}, from ${one.from})`).join(', ')}`),
    `${all.length} ${all.length === 1 ? 'mark was' : 'marks were'} left behind by an older move: ${of('done').length} of a lesson done, ${of('right').length} of a step right, ${of('again').length} of a step to be answered again. The app gives them back as it next starts.`,
  ];
}

/** How the lessons stand, line by line. */
export function saidOf(all) {
  const lines = [];
  const every = all.flatMap((one) => one.lessons);
  const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
  const counted = (lessons) => {
    const of = (how) => lessons.filter((one) => one.how === how).length;
    return `${many(lessons.length, 'lesson')}: ${of('ships')} as they ship, ${of('older')} to be brought up, ${of('turns')} to be turned, ${of('theirs')} kept, ${of('gone')} that ship no longer`;
  };
  for (const { part, lessons } of all) {
    lines.push(`${part}: ${counted(lessons)}`);
    const older = lessons.filter((one) => one.how === 'older').map((one) => one.lesson);
    if (older.length) lines.push(`  to be brought up: ${older.join(', ')}`);
    const turned = lessons.filter((one) => one.how === 'turns').map((one) => one.lesson);
    if (turned.length) lines.push(`  to be turned: ${turned.join(', ')}`);
    for (const one of lessons.filter((each) => each.how === 'theirs')) lines.push(`  kept: ${one.lesson} (${Object.keys(KINDS).filter((what) => one.theirs.includes(what)).map((what) => KINDS[what]).join(', ')})`);
    const gone = lessons.filter((one) => one.how === 'gone').map((one) => one.lesson);
    if (gone.length) lines.push(`  ship no longer: ${gone.join(', ')}`);
  }
  lines.push(`${many(all.length, 'part')} of their own, ${counted(every)}`);
  const kinds = Object.entries(KINDS).map(([what, says]) => [every.filter((one) => one.theirs.includes(what)).length, says]).filter(([n]) => n);
  if (kinds.length) lines.push(`Kept for: ${kinds.map(([n, says]) => `${says} (${n})`).join(', ')}`);
  const does = [['older', 'brought up'], ['turns', 'turned']].filter(([how]) => every.some((one) => one.how === how)).map(([, what]) => what);
  lines.push(does.length ? `They are ${does.join(' or ')} as the app next starts.` : 'Nothing is left to bring up.');
  return lines;
}

if (process.argv[1]?.endsWith('ownparts.mjs')) {
  const [folder, index] = process.argv.slice(2);
  const kept = folder === undefined ? null : keptFrom(folder);
  if (!kept) {
    console.error(folder === undefined ? 'ownparts.mjs <folder of data> [<index.json>]: say which folder its data is in.' : `There is no folder kept/ in ${folder}: name the folder the app keeps its data in, or a copy of it.`);
    process.exitCode = 2;
  } else {
    const courses = join(import.meta.dirname, '..', 'courses');
    const said = index === undefined ? { courses: packed(partsIn([courses]), GIVEN, earlierIn([courses])), stands: standsIn([courses]) } : JSON.parse(readFileSync(index, 'utf8'));
    // The languages first: a lesson in one nobody knows is left out.
    standsOf(said.stands);
    const packs = packsOf(said.courses);
    for (const line of [...saidOf(standingsOf(kept, packs)), ...marksSaid(givenBackOf(kept, packs)), ...offeredSaid(offeredOf(kept, packs))]) console.log(line);
  }
}
