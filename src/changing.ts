// What an agent beside the person may change of what is in a part: the words of a file or a lesson, a new file or lesson, a copy, a
// kept artifact, a recipe's tunings, a name, something deleted, a file put back as it came, an update settled, and Tidy names. Each is
// checked as the person's own command is, and done in the part whose screen the agent was last shown. What it writes is shown to the
// person and goes in when they press; what deletes or renames something, or takes their words away, is asked of them first. Pure but
// for the places, trees and hands it is handed.

import type { Act, Asked, Done, Here, Outcome } from './ask/helper.ts';
import type { Content } from './artifacts.ts';
import { artifactsOf, keptName, taken } from './artifacts.ts';
import type { Bench } from './bench.ts';
import { saying } from './engine/recipe.ts';
import { lessonOf } from './lessons.ts';
import { numberOf, tidied } from './names.ts';
import type { Part, Places } from './places.ts';
import { isLessonLike, lessonNamed, tidyNames } from './tidy.ts';
import type { Code, Component, Tree } from './tree.ts';
import { CODES, isCode } from './tree.ts';

/** What the person is asked: whether they are sure, and whether a change is to go in, which they see first. True for its button. */
export interface Asking {
  sure: (ask: { title: string; says: string; does: string }) => Promise<boolean>;
  change: (offer: { title: string; says: string; older: string; newer: string; does: string }) => Promise<boolean>;
}

export interface Changing {
  places: Places;
  /** The tree of a part: the one that is open as it is drawn, any other as it is kept. */
  treeOf: (part: Part) => Tree;
  bench: Bench;
  ask: Asking;
  /** Told once words went into a file or a lesson, with what was there before, for what follows from it and the way back. */
  wrote?: (part: Part, id: string, was: string) => void;
  /** Says that something was deleted, with the way to have it back. */
  undone: (name: string, back: () => void) => void;
  /** Told once something is made or changed where nothing listens for it, so that it is drawn. */
  made: () => void;
  /** Tidy names, put before the person: how many names they renamed, or null where they left them. */
  tidy: () => Promise<number | null>;
  /** The picture of the artifact that is seen, as it is drawn now, to be kept. */
  picture?: () => Content | null;
}

/** The longest a file or a lesson the agent writes may be. */
const LONGEST = 200_000;
/** The kinds of file it may make, as the person's New menu has them. */
const FIRST: Readonly<Record<Code, string>> = { assembly: 'program.s', shader: 'picture.glsl', recipe: 'recipe.rf', program: 'program.py' };

/** Words it gave: code, a lesson or a name, or why they will not do, in a sentence. A value that read as a number is its words. */
const wordsOf = (given: unknown, what: string): string | { why: string } => {
  if (typeof given !== 'string' && typeof given !== 'number' && typeof given !== 'boolean') return { why: `Say the ${what}: ${what}="…", or in --data.` };
  const words = String(given);
  return words.length > LONGEST ? { why: `The ${what} is at most ${LONGEST.toLocaleString('en-GB')} letters long.` } : words;
};
const yes = (given: unknown): boolean | null => (given === true || given === 'true' || given === 'yes' ? true : given === false || given === 'false' || given === 'no' ? false : null);

/** A name it gave, in the convention: one of a series is numbered by its place in it, where the series is numbered. */
const inSeries = (name: string, series: readonly string[], at: number): string => tidied(name, { at: at + 1, numbered: series.some((one, k) => k !== at && numberOf(one) !== null) || numberOf(name) !== null });
const said = (given: string, name: string): Done | void => (given !== name ? { done: `"${given}" is called "${name}", as names are written here.` } : undefined);

export const changesOn = ({ places, treeOf, bench, ask, wrote, undone, made, tidy, picture }: Changing): Act[] => {
  /** The part it is done in: the one named, else the one whose screen the agent was last shown. */
  const partIn = (given: Readonly<Record<string, unknown>>, here: Here): { part: Part; tree: Tree } | string => {
    const id = String(given.part ?? here.project);
    const part = places.partOf(id);
    return part ? { part, tree: treeOf(part) } : `There is no part with the id ${id}.`;
  };
  /** Whatever is pressed later is done in the part as it is then: the one that is open is drawn, any other is kept. */
  const now = (part: Part): Tree | null => {
    const still = places.partOf(part.id);
    return still ? treeOf(still) : null;
  };
  /** Words put into a file or a lesson, as the person's typing goes in. */
  const put = (part: Part, id: string, text: string): string | void => {
    const tree = now(part);
    if (!tree?.get(id)) return 'It was deleted before they pressed.';
    const was = tree.words(id);
    if (tree === bench.tree) bench.write(id, text);
    else tree.write(id, text);
    wrote?.(part, id, was);
  };
  /** Shown to them as a change, which is done once they press `does`. */
  const offered = (what: string, change: { title: string; says: string; older: string; newer: string; does: string }, done: () => string | void | Done): Asked => ({
    asked: `${what} is shown to them as a change, and goes in when they press ${change.does}.`,
    then: ask.change(change).then((pressed) => (pressed ? (done() ?? { done: `They pressed ${change.does}.` }) : 'They left it as it was.')),
  });
  /** Asked of them first, and done once they press `does`. */
  const asked = (what: string, question: { title: string; says: string; does: string }, done: () => string | void | Done): Asked => ({
    asked: `They are asked whether to ${what}, and it is done when they press ${question.does}.`,
    then: ask.sure(question).then((pressed) => (pressed ? (done() ?? { done: `They pressed ${question.does}.` }) : 'They chose not to.')),
  });
  const where = (part: Part) => `${places.ownerOf(part.id).name}, ${part.name}`;
  const inside = (tree: Tree, given: unknown, part: Part): string | null | { why: string } => {
    if (given === undefined) return null;
    const into = String(given);
    return tree.get(into)?.kind === 'folder' ? into : { why: `There is no folder with the id ${into} in ${part.name}.` };
  };
  /** The name a component is given: a file's as it is, a lesson's or a folder's in the convention, numbered among the lessons beside it. */
  const nameFor = (tree: Tree, one: Component, given: string): string => {
    if (isCode(one) || one.kind === 'simulation' || one.kind === 'artifact') return given.trim();
    if (!isLessonLike(tree, one)) return tidied(given.trim());
    const series = tree.children(one.in).filter((each) => isLessonLike(tree, each));
    return inSeries(given.trim(), series.map((each) => each.name), series.indexOf(one));
  };

  return [
    {
      name: 'write',
      takes: 'id=loop code="…"',
      says: 'Offers new words for a file or a lesson, whole, by the id the tree gives it: the code of assembly, a shader, a recipe or a program, or the Markdown of a lesson (a notebook is its lesson, and its pieces are the blocks in it). They see the change, and it goes in when they press Put it in.',
      run: (given, here): Outcome => {
        const at = partIn(given, here);
        if (typeof at === 'string') return at;
        const { part, tree } = at;
        const one = tree.get(String(given.id));
        if (!one) return `There is nothing in ${part.name} with the id ${String(given.id)}.`;
        if (!isCode(one) && one.kind !== 'lesson') return `${one.name} is a ${one.kind}: only the code of a file or the words of a lesson are written.`;
        const text = wordsOf(given.code ?? given.text, one.kind === 'lesson' ? 'text' : 'code');
        if (typeof text !== 'string') return text.why;
        const older = tree.words(one.id);
        if (older === text) return `${one.name} says that already.`;
        const name = one.kind === 'lesson' ? tree.titleOf(one) : one.name;
        return offered(`The change to ${name}`, { title: `A change to ${name}`, says: `Offered by the agent, for ${where(part)}. It goes in as you see it here, and you can undo it after.`, older, newer: text, does: 'Put it in' }, () => put(part, one.id, text));
      },
    },
    {
      name: 'file',
      takes: 'kind=program name="sum.py" in=ID code="…"',
      says: `Makes a file, of a kind of ${CODES.join(', ')}, at the end of the part, or of a folder by in=ID. A program's name ends with its language (.py, .c, .rs). With code="…" they are shown it, and it is made when they press Create it; with none it is made empty at once. It is not opened.`,
      run: (given, here): Outcome => {
        const at = partIn(given, here);
        if (typeof at === 'string') return at;
        const { part, tree } = at;
        const kind = String(given.kind) as Code;
        if (!CODES.includes(kind)) return `A file is of one of these kinds: ${CODES.join(', ')}, and not ${String(given.kind)}.`;
        const into = inside(tree, given.in, part);
        if (into && typeof into === 'object') return into.why;
        const name = given.name === undefined ? FIRST[kind] : String(given.name).trim();
        const why = tree.refuses(name, into);
        if (why) return why;
        const make = (text: string): Done | string => {
          const there = now(part);
          if (!there) return 'Its part was deleted before they pressed.';
          if (into !== null && there.get(into)?.kind !== 'folder') return 'Its folder was deleted before they pressed.';
          const one = there.add(kind, name, into, { text });
          made();
          return { done: `It is ${one.name}, id ${one.id}.` };
        };
        if (given.code === undefined) return make('');
        const code = wordsOf(given.code, 'code');
        if (typeof code !== 'string') return code.why;
        return offered(`The new file ${name}`, { title: `A new file, ${name}`, says: `Offered by the agent, for ${where(part)}.`, older: '', newer: code, does: 'Create it' }, () => make(code));
      },
    },
    {
      name: 'lesson',
      takes: 'text="# What a loop is\\n…" in=ID',
      says: 'Offers a lesson, written as a lesson you attach is (its "# " title, its words, and the code it begins with in a block marked start), at the end of the part, or of a folder by in=ID; book=true makes it a notebook, whose blocks marked asm, glsl and rf run where they stand. They see it, and it is added when they press Add the lesson. Its name is put into the convention.',
      run: (given, here): Outcome => {
        const text = wordsOf(given.text, 'text');
        if (typeof text !== 'string') return text.why;
        const lesson = lessonOf(text, typeof given.title === 'string' ? given.title : 'Lesson');
        // A line <!-- in part=ID folder=ID --> under its title says where it goes, as it does of one attached.
        const place = { part: given.part ?? lesson.at?.part, in: given.in ?? lesson.at?.folder ?? undefined };
        const at = partIn(place, here);
        if (typeof at === 'string') return at;
        const { part, tree } = at;
        const into = inside(tree, place.in, part);
        if (into && typeof into === 'object') return into.why;
        const book = yes(given.book) === true;
        const title = lessonNamed(tree, into, lesson.title);
        const why = tree.refuses(title, into);
        if (why) return why;
        return offered(`The lesson "${title}"`, { title: `A new ${book ? 'notebook' : 'lesson'}, ${title}`, says: `Offered by the agent, for ${where(part)}.`, older: '', newer: text, does: 'Add the lesson' }, () => {
          const there = now(part);
          if (!there) return 'Its part was deleted before they pressed.';
          const named = lessonNamed(there, into, lesson.title);
          const one = book ? there.add('lesson', named, into, { text: lesson.text, book: true }) : there.addLesson({ ...lesson, title: named }, undefined, into);
          made();
          return { done: `${named !== lesson.title ? `"${lesson.title}" is called "${named}", as names are written here. ` : ''}It is in ${part.name}, and act=go id=${one.id} opens it.` };
        });
      },
    },
    {
      name: 'copy',
      takes: 'id=loop',
      says: 'Copies a file, with what is in it now, beside it, as Copy in the Project menu does. It is not opened.',
      run: (given, here) => {
        const at = partIn(given, here);
        if (typeof at === 'string') return at;
        const one = at.tree.get(String(given.id));
        if (!one) return `There is nothing in ${at.part.name} with the id ${String(given.id)}.`;
        const copy = at.tree.copy(one.id);
        if (!copy) return 'Only code is copied.';
        made();
        return { done: `The copy is ${copy.name}, id ${copy.id}.` };
      },
    },
    {
      name: 'keep',
      takes: 'id=loop:time',
      shows: true,
      says: 'Keeps an output of a file as it is now, beside the file, as Keep in Artifacts does, by the id see takes. A picture is kept as it is drawn: show it first (act=see).',
      run: ({ id }) => {
        const one = artifactsOf(bench).find((each) => each.id === String(id));
        if (!one) return `There is no artifact ${String(id)}. There are ${artifactsOf(bench).map((each) => each.id).join(', ')}.`;
        if (!one.what || !one.of) return `${one.name} is kept already.`;
        const content = one.type === 'picture' ? (bench.artifact?.id === one.id ? (picture?.() ?? null) : null) : taken(bench, one.what);
        if (!content) return one.type === 'picture' ? `Its picture is not drawn now: show it first with act=see id=${one.id}, then keep it.` : 'There is nothing to keep yet.';
        const text = JSON.stringify(content);
        const kept = bench.tree.keep(one.of, one.type, keptName(bench, one), text);
        if (bench.codeOf(kept.id) !== text) {
          bench.tree.remove(kept.id);
          return 'There is no room left here to keep it.';
        }
        return { done: `It is kept as "${kept.name}", id ${kept.id}.` };
      },
    },
    {
      name: 'tune',
      takes: 'line=3 name=opacity value=0.5',
      shows: true,
      says: 'Offers one value of one line of the recipe that is open, as This step sets it: shown to them, and put in when they press Put it in. screen.md lists what each command takes.',
      run: ({ line, name, value }) => {
        const { recipe, kitchen } = bench;
        if (!recipe) return 'There is no recipe open.';
        const text = bench.codeOf(recipe.id);
        const lines = text.split('\n');
        const at = Number(line);
        if (!Number.isInteger(at) || at < 1 || at > lines.length) return `The line is a whole number from 1 to ${lines.length}, and not ${String(line)}.`;
        const command = kitchen.command(lines[at - 1]!.trim().split(/\s+/)[0]);
        if (!command) return `Line ${at} has no command to tune.`;
        const param = command.params.find((one) => one.name === String(name));
        if (!param) return `${command.id} takes ${command.params.map((one) => one.name).join(', ') || 'nothing'}, and not ${String(name)}.`;
        const to = String(value ?? '').trim().replace(/\s+/g, '');
        if (!to) return 'Say the value: value=….';
        if (param.type === 'scalar' && !(Number(to) >= (param.min ?? -Infinity) && Number(to) <= (param.max ?? Infinity))) return `${param.name} is a number from ${param.min} to ${param.max}, and not ${to}.`;
        const newer = saying(text, at, { [param.name]: to });
        if (newer === text) return `Line ${at} says that already.`;
        const part = places.part;
        return offered(`The change to line ${at} of ${recipe.name}`, { title: `A change to ${recipe.name}`, says: `Offered by the agent: ${param.name} of line ${at} becomes ${to}.`, older: text, newer, does: 'Put it in' }, () => put(part, recipe.id, newer));
      },
    },
    {
      name: 'rename',
      takes: 'id=ID name="Loops"',
      says: 'Renames something of the part by its id, or a part, a project or a workspace (part=ID, project=ID, workspace=ID, with no id), as Rename does: they are asked first. A name is put into the convention, a file\'s is not.',
      run: (given, here): Outcome => {
        const to = typeof given.name === 'string' || typeof given.name === 'number' ? String(given.name).trim() : '';
        if (!to) return 'Say the name it is to have: name="…".';
        const rename = (what: string, was: string, name: string, why: string | null, done: () => void) => {
          if (why) return why;
          if (name === was) return `It is called ${was} already.`;
          return asked(`rename ${what} "${was}" to "${name}"`, { title: `Rename ${was} to ${name}?`, says: 'The agent asks to rename it. Nothing else of it changes.', does: 'Rename' }, () => (done(), made(), said(to, name)));
        };
        if (given.id !== undefined) {
          const at = partIn(given, here);
          if (typeof at === 'string') return at;
          const one = at.tree.get(String(given.id));
          if (!one) return `There is nothing in ${at.part.name} with the id ${String(given.id)}.`;
          if (one.kind === 'conversation') return 'A part\'s conversation keeps its name.';
          const name = nameFor(at.tree, one, to);
          return rename(`the ${one.kind}`, one.name, name, at.tree.refuses(name, one.in, one.id), () => now(at.part)?.rename(one.id, name));
        }
        if (given.workspace !== undefined) {
          const one = places.workspaces.find((each) => each.id === String(given.workspace));
          if (!one) return `There is no workspace with the id ${String(given.workspace)}.`;
          const name = tidied(to);
          return rename('the workspace', one.name, name, places.refuses(name, places.workspaces, one.id), () => places.renameWorkspace(name, one.id));
        }
        if (given.project !== undefined) {
          const one = places.projects.find((each) => each.id === String(given.project));
          if (!one) return `There is no project with the id ${String(given.project)} in this workspace.`;
          const name = tidied(to);
          return rename('the project', one.name, name, places.refuses(name, places.projects, one.id), () => places.renameProject(name, one.id));
        }
        if (given.part !== undefined) {
          const part = places.partOf(String(given.part));
          if (!part) return `There is no part with the id ${String(given.part)}.`;
          const parts = places.ownerOf(part.id).parts;
          const name = inSeries(to, parts.map((one) => one.name), parts.findIndex((one) => one.id === part.id));
          return rename('the part', part.name, name, places.refuses(name, parts, part.id), () => places.renamePart(name, part.id));
        }
        return 'Say what is renamed: id=ID, part=ID, project=ID or workspace=ID.';
      },
    },
    {
      name: 'remove',
      takes: 'id=ID',
      says: 'Deletes something of the part by its id, a folder with all in it, or a part, a project or a workspace (part=ID, project=ID, workspace=ID, with no id), as Delete does: they are asked first, and can undo it after.',
      run: (given, here): Outcome => {
        const remove = (name: string, says: string, done: () => (() => void) | string) =>
          asked(`delete ${name}`, { title: `Delete ${name}?`, says: `The agent asks to delete it. ${says}You can undo it right after.`, does: 'Delete' }, () => {
            const back = done();
            if (typeof back === 'string') return back;
            made();
            undone(name, () => (back(), made()));
          });
        const gone = (count: number, what: string) => (count ? `${count === 1 ? `Its ${what} goes` : `Its ${count} ${what}s go`} with it. ` : '');
        if (given.id !== undefined) {
          const at = partIn(given, here);
          if (typeof at === 'string') return at;
          const one = at.tree.get(String(given.id));
          if (!one) return `There is nothing in ${at.part.name} with the id ${String(given.id)}.`;
          if (one.kind === 'conversation' || at.tree.listed(one.id).some((each) => each.kind === 'conversation')) return 'A part has its one conversation, which stays with it.';
          return remove(one.name, gone(at.tree.listed(one.id).length, 'thing'), () => {
            const tree = now(at.part);
            if (!tree) return 'Its part was deleted before they pressed.';
            const was = tree.remove(one.id);
            if (typeof was === 'string') return was;
            return () => tree.putBack(was);
          });
        }
        if (given.workspace !== undefined) {
          const one = places.workspaces.find((each) => each.id === String(given.workspace));
          if (!one) return `There is no workspace with the id ${String(given.workspace)}.`;
          if (places.workspaces.length === 1) return 'There is always one workspace. Add another first.';
          return remove(one.name, gone(one.projects.length, 'project'), () => places.removeWorkspace(one.id));
        }
        if (given.project !== undefined) {
          const one = places.projects.find((each) => each.id === String(given.project));
          if (!one) return `There is no project with the id ${String(given.project)} in this workspace.`;
          if (places.projects.length === 1) return 'A workspace has at least one project. Add another first.';
          return remove(one.name, gone(one.parts.length, 'part'), () => places.removeProject(one.id));
        }
        if (given.part !== undefined) {
          const part = places.partOf(String(given.part));
          if (!part) return `There is no part with the id ${String(given.part)}.`;
          if (places.ownerOf(part.id).parts.length === 1) return 'A project has at least one part. Add another first.';
          return remove(part.name, '', () => places.removePart(part.id));
        }
        return 'Say what is deleted: id=ID, part=ID, project=ID or workspace=ID.';
      },
    },
    {
      name: 'fresh',
      takes: 'id=loop',
      says: 'Puts a file back as it came, as Put this file back as it came does: they see what goes, and it is done when they press Put it back.',
      run: (given, here): Outcome => {
        const at = partIn(given, here);
        if (typeof at === 'string') return at;
        const one = at.tree.get(String(given.id));
        if (!isCode(one)) return `There is no file in ${at.part.name} with the id ${String(given.id)}.`;
        const older = at.tree.words(one.id);
        const came = at.tree.came(one.id);
        if (older === came) return `${one.name} is as it came already.`;
        return offered(`Putting ${one.name} back as it came`, { title: `Put ${one.name} back as it came?`, says: 'The agent asks to put it back as it came. What you wrote in it goes, and you can undo it after.', older, newer: came, does: 'Put it back' }, () => put(at.part, one.id, came));
      },
    },
    {
      name: 'update',
      takes: 'take=true',
      says: 'Settles an update of the lesson that is open where both they and a newer version changed it: take=false keeps theirs at once, take=true takes the newer one once they press Take theirs. With part=ID or project=ID, the same of its name.',
      run: (given, here): Outcome => {
        const take = yes(given.take);
        if (take === null) return 'Say take=true for the newer version, or take=false to keep theirs.';
        if (given.part !== undefined || given.project !== undefined) {
          const kind = given.part !== undefined ? 'part' : 'project';
          const id = String(given.part ?? given.project);
          const theirs = places.renamed(kind, id);
          if (theirs === null) return `There is no newer name of that ${kind} to settle.`;
          const settle = () => void (places.settleName(kind, id, take), made());
          if (!take) return settle();
          return asked(`take the newer name "${theirs}"`, { title: `Take the newer name, ${theirs}?`, says: 'The agent asks to take the name the newer version gives it, in place of the one you gave it.', does: 'Take theirs' }, settle);
        }
        if (!here.open) return 'They have gone on to another part since: an update of a lesson is settled in the one before them.';
        const { lesson } = bench;
        if (!lesson || !bench.update.length) return 'The lesson that is open has no update to settle.';
        const title = bench.tree.titleOf(lesson);
        const settle = () => {
          if (bench.lesson?.id !== lesson.id) return 'They opened another lesson before they pressed.';
          bench.settleUpdate(take);
        };
        if (!take) return settle();
        return asked(`take the newer version of ${title}`, { title: `Take the newer version of ${title}?`, says: 'The agent asks to take what the newer version says, in place of what you changed. What you had is kept as a run to go back to.', does: 'Take theirs' }, settle);
      },
    },
    {
      name: 'tidy',
      takes: '',
      says: 'Puts Tidy names before them: each rename that would put their names into the convention, for them to choose or leave.',
      run: (): Outcome => {
        if (!tidyNames(places, treeOf).length) return { done: 'Every name here is written as Moonforge writes names already.' };
        return {
          asked: 'Tidy names is before them, each rename theirs to choose or leave.',
          then: tidy().then((count) => (count === null ? 'They left their names as they are.' : { done: `They renamed ${count === 1 ? 'one name' : `${count} names`}.` })),
        };
      },
    },
  ];
};
