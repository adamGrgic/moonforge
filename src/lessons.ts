// A lesson as one file of Markdown, as an agent hands it over: its title on the first line, what it says, and the code it begins with in
// a block marked `start`. The block becomes a file beside the lesson, to be run and changed. Pure.

import { endingFor } from './program.ts';
import { MARK } from './samecode.ts';
import type { Code } from './tree.ts';

export interface Lesson {
  title: string;
  text: string;
  files: { kind: Code; text: string; name?: string }[];
  /** Where it is to go, as the agent named it in a line `<!-- in part=ID folder=ID -->`: a part, and a folder of that part or none. */
  at?: { part: string; folder: string | null };
}

const LANGS: Readonly<Record<string, Code>> = { asm: 'assembly', assembly: 'assembly', riscv: 'assembly', s: 'assembly', glsl: 'shader', shader: 'shader', rf: 'recipe', recipe: 'recipe' };
const AT = /^[ \t]*<!--[ \t]*in[ \t]+part=([a-z0-9]+)(?:[ \t]+folder=([a-z0-9-]+))?[ \t]*-->[ \t]*$\n?/m;
const START = /^```([\w+-]+)[ \t]+start[ \t]*\n([\s\S]*?)^```[ \t]*$\n?/gm;

export function lessonOf(markdown: string, named: string): Lesson {
  const files: Lesson['files'] = [];
  const said = markdown.replace(/\r\n/g, '\n');
  const place = AT.exec(said);
  const left = said.replace(AT, '').replace(START, (whole, lang: string, text: string) => {
    const kind = LANGS[lang.toLowerCase()];
    const ending = kind ? null : endingFor(lang);
    if (!kind && !ending) return whole;
    files.push({ ...(kind ? { kind } : { kind: 'program' as const, name: `program.${ending}` }), text: text.replace(/\n$/, '') });
    return '';
  });
  const title = /^\s*# +(.+)$/m.exec(left);
  const first = title && !left.slice(0, title.index).trim() ? title : null;
  return {
    title: (first?.[1] ?? named).trim().slice(0, 80) || 'Lesson',
    text: (first ? left.slice(first.index + first[0].length) : left).replace(/\n{3,}/g, '\n\n').trim(),
    files,
    ...(place ? { at: { part: place[1]!, folder: place[2] ?? null } } : {}),
  };
}

/** What an agent is told of the lines that only stand in, where it is told how it helps and again in every screen it reads: one that was
 *  connected before it was told so reads it there. */
export const STANDS_IN = `A line that ends in "${MARK}" only stands in, so that the program runs until they write their own there. Asked about
it, say that in your first sentence, and never explain it as part of the lesson. Older cells have such lines with no mark: a function
they are asked to write that is only \`return a\`, which hands back what it was given, or only a fixed value or \`pass\`, is one. In code you write for them
to finish, end each such line in the same words, after the language's own sign for a comment, and never hand back what was given.`;

/** How one is written, for an agent to read. */
export const HOW = `- A lesson: where they ask to be taught something, write one .md file and attach it the same way, or give it whole by act=lesson
  text="…". They get a button that adds it to their project. Its first line is "# " and its title. Then at most 150 words in short plain sentences: what it is, why it is so,
  two or three things to look at, and last "> **Try it.**" with one change to make and what to guess before they make it. The code
  it begins with stands in a block that begins \`\`\`asm start (or glsl start, rf start, python start, c start, cpp start, rust start, go start): it
  becomes a file beside the lesson, so it has to work as it stands. A program prints what there is to see, with no network and no library but
  the language's own, within ten seconds. Printed lines of these forms are drawn: \`@line loss 1 0.5\` a point of a line chart,
  \`@dot data/red 1 2\` a point of a scatter, \`@bars list [3, 1, 2] 0 1\` a row of bars with some marked, \`@grid weights [[1, 2], [3, 4]]\`
  a table in colours; several \`@bars\` or \`@grid\` of one name are gone through step by step.
  A function they are to write begins with a line that only stands in, so that the program runs: a fixed value of the right kind, plainly
  no answer, with these words at the line's end, after the language's own sign for a comment: \`return [0, 0]  # ${MARK}\`.
  Every such line in a program has them. Never hand back what the function was given: it reads as a first step. So it is in any code you
  write for them to finish.
  It can be read as a notebook too: every other block that begins \`\`\`asm, \`\`\`glsl or \`\`\`rf runs where it stands, with what came of it
  under it. Each goes on from the one above (registers, memory, the picture), and one that begins \`\`\`asm anew does not. Use this to show
  a thing a step at a time. Say in your message only what it is about.
  A lesson in a language nothing here runs (Lean, say) is words to read: put its code in a plain block (\`\`\`lean), never in one
  marked start. It is shown as it is written, with its code, and nothing runs it. Say so to them, once.
- A course of several lessons: make it a project of its own (act=project), with a part for each stage (act=part) and a folder where
  one helps (act=folder). Read screen.md for their ids, and put a line <!-- in part=ID --> (or <!-- in part=ID folder=ID -->) under each
  lesson's title: its button puts it there and nowhere else. A lesson with no such line goes to the part that is open.
- Names, of a project, a part, a folder or a lesson: plain words in sentence case, a capital only at the start and for names, never
  joined or in code style ("Beginner lessons", not "BeginnerLessons"). The parts of a course and the lessons of a part are numbered
  "1 · Title", from 1 with no zero before it, each by its place: a lab or an exercise among lessons is numbered with them, or goes in a
  part of its own. Nothing of what state a thing is in goes in its name (revised, new, draft): say what changed in your message.
  It is how names are written here, a guide and not a rule. Moonforge puts each name of your own making into this form, and where it
  changed one, it says so. A name they asked for in so many words is theirs: give it with exact=true (act=project, part, folder,
  workspace, lesson or rename) and it is kept as they said it, "BeginnerLessons" too. Where they ask for their names to be tidied,
  Tidy names in the Project menu offers each rename, for them to choose.
- What is theirs you change by an act, and they press for it: act=write puts new code in a file or new words in a lesson, act=tune
  one value of a recipe's line, act=file and act=lesson offer new ones. Each is shown to them as a change, and goes in when they press.
  Renaming (act=rename), deleting (act=remove) and putting a file back as it came (act=fresh) are asked of them first, so do them only
  where they asked for it. Moving something is theirs alone: say they can drag it under Projects.`;
