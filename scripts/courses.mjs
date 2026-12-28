// courses.mjs pack <index.json> <folder…> [--apart <folder…>]
//                                             makes the courses in these folders into the one file the app reads: those after --apart
//                                             (the packages beside the app) are each a workspace of its own, and the others in Learning
// courses.mjs check <folder…> [--only words]  runs every lesson: as it begins it must run and not be right, and its answer must be
//                                             right. A name that strays from the convention (src/names.ts) is warned of, and fails
//                                             nothing (docs/decisions/0037): a course's, and the app's own lessons' and their parts'
//               [--page <folder>]             runs the lessons in Python, and those Python stands in for, as the page will: by the Python of
//                                             runners/python, whose four files are in that folder, each held to its size and sum in
//                                             runner.toml before any lesson runs, and with a stack as small as a browser's.
//                                             An answer that takes over five seconds there is warned of
//                                             A lesson in CUDA is run by its compiler where that is here, else by its stand-in in C++, and
//                                             where there is no compiler at all as the page runs it (runners/c/node.mjs), which the last
//                                             lines say. An answer that takes over five seconds so is warned of too
//                                             A lesson in WGSL is run by a reader of it (scripts/wgsl.mjs) and not on a card, once with its
//                                             threads first to last and once last to first: an answer is right only where it is both ways.
//                                             What is more than the reader takes is counted as not run, and why is said
// courses.mjs weak <folder…> [--only words] [--most n]
//                                             tries slightly wrong answers of the lessons in Python and in WGSL, six of a program or as many
//                                             as --most says, and says which their checks call right (scripts/weak.mjs): a measure, which
//                                             fails nothing
// courses.mjs earlier <folder>                writes turned/earlier.json in that folder of courses, from git's history and the files as they
//                                             are: every text that each lesson, and each that was turned into another, shipped with
//                                             (scripts/earlier.mjs), and src/course/ownearlier.ts for the app's own lessons. Run from the
//                                             repository's top; both are committed, and pack reads the first. It is not run again as lessons
//                                             change (docs/decisions/0040)
//
// A course is a folder of Markdown files, each a part of it:
//
//   workspace: dsa | Data structures and algorithms
//   project: dsa1 | 1 · What things cost
//   in: road | Road to a job                        the workspace it is in, where that is not the one --apart or Learning gives. Two
//                                                   packages that give one id two names are refused: one id is one workspace
//   joins: prob | Probability and statistics        the project it is one part of, where it is not a project of its own: it is one
//                                                   part there, named after the course and numbered after those before it, and its
//                                                   own parts are numbered folders in it. A project no course of its own makes is
//                                                   made of those that join it (docs/decisions/0024)
//
//   A first part with no number, before "1 · Title", opens the course: it stands first, and is not counted (docs/decisions/0047)
//
//   # The title of a lesson                     in words, with no number: it is numbered "1 · The title of a lesson" in its part
//   <!-- read: la0-what -->        right under the title: a lesson to read, with nothing to write or check, and its id. It has its words
//                                  and what they show. A program, an example, tests, expect, a hint, an answer, done, and a "Try it.",
//                                  "Then." or "Further." are refused in it. Any other lesson needs a program
//   Its words, at most 150, and last "> **Try it.**" with one thing to do.
//   ```python start pairs.py       the program it begins with, and the name of its file; its part and that name are the lesson's id,
//                                  which never changes: a lesson whose file is renamed says the id it had, `start new.py id=dsa1-pairs`
//                                  An id that ends in `-py` is that of a lesson turned into Python: it takes the place of the lesson
//                                  whose id is the same without that ending (`start known.py id=evals1-known-py` takes evals1-known's),
//                                  and is packed with that id as `was`, so that it is done for whoever had done the old one. The ending
//                                  is all a course writes for it. The check refuses it while the old lesson still ships, and where two
//                                  lessons would take one's place
//                                  A function that is to be written begins with a line that only stands in, so that the program runs, and
//                                  says so at its end: `return [0, 0]  # placeholder: replace this line`, in any language after its own sign
//                                  for a comment. The value is a fixed one of the right kind and shape, plainly no answer and no first step
//                                  of one, and never what the function was given. In one cell every such line has the mark, or none. Real
//                                  code has none: a slow way to be made quicker, a fault to be found, a guard that lets all through so that
//                                  the attack is seen. A comment over it says what it does now. (scripts/placeholders.mjs holds this for
//                                  Python: a parameter handed back is wrong, and a fixed value with no mark is counted in a warning)
//   <!-- as it begins: guard, since the leak has to be seen first -->
//                                  a line before the program it is of: this function hands back what it was given, or a fixed value, and is
//                                  to stand so, with the reason. No reader is shown it. One for each such function; it must be there
//   ```python tests                put after it to look at the answer: check('what it says', lambda: f(1), 2)
//   ```expect                      or lines it has to print, in their order; a line `or …` is another way the one before may read.
//                                  For a shader, the places it must show something at: `at 0.3 -0.8 dark: why`, `at 0 0 time 2 lit`,
//                                  `at 0 0 colour 1 0.3 0.3` (src/course/looked.ts). A shader is read here by scripts/glsl.mjs and judged
//                                  by those places, so its steps go `on` as any other
//   ```expect any order             or lines it has to print in any order, as threads do: each exactly as often as it is listed, and other
//                                  lines beside them do no harm. A program may have both, where some of them have an order
//   ```cuda tests                  in C, C++ or CUDA they are put after the program too, and print `@ok what it says` or `@no what is wrong`
//                                  themselves. Where their last line begins `int main() {`, they are put right before the program's own
//                                  `main`, and what follows that `{` is done as it begins: so a check starts a kernel while main runs
//   ```done                        what is said once it is right
//   ```hint                        what helps somebody who is stuck, in at most 40 words: two to four for a program, each a block of its
//                                  own, opened one at a time in this order under Check my answer. The first asks a question that points at
//                                  the idea, and the last still leaves the program to be written. Refused are one alone, more than four, one
//                                  that is empty, one of a program with nothing to check or of an example, and one with a line of an
//                                  `answer` in it. A line counts by its names and numbers, two or more: one that is only a bracket, a word
//                                  of the language such as `return`, a remark, or in the program it begins with does not
//   ```python answer               an answer, which the check runs and the app is never given
//   ```python answer easy-going    another right answer, with a name, and
//   ```python fails hold-all       one that must run and not be right, with a name. There may be several of both, and the app is given none
//
//   ```hall                        for a lesson of the factory (docs/factory.md), in Python: the step it builds, and what it works on, by
//   step: inspect.judge            count. Its programs are given that as `HALL`, and its tests the second set as `_UNSEEN`
//   data: cars good 300 faulty 100 (src/hall/data.ts). The check runs the lesson once with each factory file in hall/, beside the courses/
//   ```                            folder it is in, and holds the step to the roles.json there. Where that says the step `gives` a result,
//                                  the tests of the last cell that is judged end with `_result(bad=100, missed=12, good=300, stopped=31)`,
//                                  which hands it over (src/hall/measured.ts). That cell brings two right answers or more, each of which
//                                  hands over one good result, and where the step sorts, two or more that must fail
//   {product}, {inspect.judge}     in the words, or what is said once it is right, of such a lesson: the factory's own name for it
//                                  (src/hall/named.ts), so that one lesson reads as each factory's. Braces round anything else are
//                                  refused, but in code or backticks, and the words are counted with the names of each factory put in
//
//   More words, at most 150, and last "> **Then.**" or "> **Further.**" (or "> **Try it.**") with one more thing to do.
//   ```python start more.py on     a further step: another program, with its own tests, expect, done and answer after it. `on` says
//                                  it goes on from the step above: it begins as that step's answer, with what is written here after it.
//                                  Without `on` it begins anew. Each step is checked by itself, and the lesson is done once all are right.
//                                  A step's id is the lesson's and its file's name (`<lesson>--s-more`), so a step put in before it moves
//                                  nothing; a step whose file is renamed says the name it had, `start new.py id=more`, and no two are one
//   ```python example walk.py      an example: a program that is run and not judged, with no tests, expect, done, hint or answer. It may stand
//                                  anywhere, first too; the lesson's id stays with its first judged program, and an example must run
//                                  without an error
//   <!-- cell -->                  a line that ends a text cell, so that two stand in a row. Words after the last program are a text
//                                  cell that closes the lesson. Each text cell has at most 150 words; the last one before each judged
//                                  program ends with what it asks
//
// A text cell may show, besides its words, and none of it counted among them (src/visuals.ts):
//   ```diagram                     boxes and arrows, one line each: a[Words] --> b(Round) -- words --> c{Diamond}:::2, -.-> dashed,
//                                  `across` first for a row, `title:` its name. It must be read
//   | Step | Loss |                 a table of numbers, which its reader may see as a chart
//   ```sim                         a simulation in JavaScript to moonglass's contract, simContract({ model, stage }, options): its
//                                  first comment lines say what it shows, each number it takes has a range, and its stage is 2D. It
//                                  must play 50 steps without an error from its defaults and from each end of each range
//   ```sim gadget                  the same, to be played with: a slider or a list of choices for each thing it takes stands right under its
//                                  stage, and it goes on playing as one is moved. Its measures are not shown: its stage says them
//   ![Caption](figures/heap.svg)   a figure, a file in the course's folder (SVG best), its caption under it. It must be there
//   ```learn                       the lessons it leans on, an id a line: drawn as "Leans on: …", each by its name, which opens it. Each
//                                  must be a lesson of the folders checked or of the app
//
// A package may bring a factory too (docs/factory.md): its folder hall/, beside its courses/, has roles.json and the factory file that
// ships, car.json. pack puts the two into the index as `hall`, and nothing where there is none.
//
// stands/<ending>.json and .head (and .foot) beside them say how a language whose own tool is not here is run by another, and what
// language it is where the app does not know it (src/program.ts, Stand). A `page` in the .json, and a .page.foot, say what is otherwise
// where the page runs the language that does it.

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { dirname } from 'node:path';
import { earlierFrom, earlierIn, ownEarlier, versionsIn, writeEarlier, writeOwnEarlier } from './earlier.mjs';
import { dataLines, needIn } from '../src/hall/data.ts';
import { hallProblems, rolesOf } from '../src/hall/file.ts';
import { handedOver, roleStep } from '../src/hall/measured.ts';
import { bracedIn, bracesOf, named as withNames } from '../src/hall/named.ts';
import { eitherWay, runApart as readApart } from './wgsl.mjs';
import { faultsOf, numberOf, opens, seriesFaults } from '../src/names.ts';
import { exceptionIn, placeholdersIn } from './placeholders.mjs';
import { diagramProblem, FIGURE_MOST, FIGURE_TYPES, figuresIn, inkedSvg, learnIn, simProblems, svgAddress, visualsIn, withoutVisuals } from '../src/visuals.ts';

/** A file's name as an id is made of it: less its ending, in small letters, digits and dashes. */
const stemOf = (file) => file.replace(/\.[a-z]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** A line that ends a text cell, so that another may follow it. */
const CELL = '<!-- cell -->';
/** The line that says a lesson is one to read, with its id, and a line that asks for something, which such a lesson has none of. */
const READ = /^<!--\s*read:\s*(\S+)\s*-->$/;
const ASKS = /^>?\s*\*\*(?:Try it|Then|Further)\.\*\*/;
const OWN = /^(?:(\S+)[ \t]+(start|example|tests|answer|fails)(?:[ \t]+(?!id=|on$|anew$)(\S+))?(?:[ \t]+(on|anew)(?=$|[ \t]))?(?:[ \t]+id=(\S+))?|(expect any order|expect|done|hint|hall))$/;

export function partOf(text, named) {
  const wrong = (says) => {
    throw new Error(`${named}: ${says}`);
  };
  const head = (word) => {
    const found = /^(\S+)\s*\|\s*(.+)$/.exec(new RegExp(`^${word}:\\s*(.+)$`, 'm').exec(text)?.[1] ?? '') ?? wrong(`no line "${word}: id | Name"`);
    if (!found[2].trim()) wrong(`the line "${word}: ${found[1]} |" gives no name: write one after the bar`);
    return found;
  };
  const [, workspace, workspaceName] = head('workspace');
  const [, project, projectName] = head('project');
  // The words `workspace` and `project` are from before there were three levels (docs/decisions/0012): they say a project and a part.
  const own = /^in:\s*(.+?)\s*\|\s*(.+)$/m.exec(text.split(/^# /m)[0]);
  const joins = /^joins:\s*(.+?)\s*\|\s*(.+)$/m.exec(text.split(/^# /m)[0]);
  for (const id of [workspace, project, ...(own ? [own[1]] : []), ...(joins ? [joins[1]] : [])]) if (!/^[a-z0-9]{1,24}$/.test(id)) wrong(`${id} is no id: small letters and digits`);
  if (own && joins) wrong('says both "in:" and "joins:": a course that joins a project is in that project\'s workspace');
  const lessons = [];
  let now = null;
  let block = null;
  // A lesson is its cells in their order: text, and the programs between them. Words go to the text cell that is open, and a line
  // `<!-- cell -->` ends one, so that two may stand in a row.
  const said = (words) => (now.words += words);
  const close = () => {
    if (now.words.trim()) now.cells.push({ kind: 'words', text: now.words });
    now.words = '';
  };
  for (const line of text.split('\n')) {
    if (block) {
      if (line === block.ends) {
        const { way, lang, file, goes, lines, fixed } = block;
        const body = lines.join('\n');
        const code = now.cells.findLast((one) => one.kind !== 'words');
        if (way === 'words') said(`${block.head}\n${body}\n${line}\n`);
        else if (way === 'start' || way === 'example') {
          close();
          const first = !now.cells.some((one) => one.kind === 'program');
          if (way === 'example') {
            if (goes || fixed) wrong(`"${now.title}" has an example that says ${goes ?? `id=${fixed}`}: an example begins as it is written, and has no id of its own`);
            now.cells.push({ kind: 'example', file, lang, start: body });
          } else {
            if (!first && fixed && !/^[a-z0-9-]{1,22}$/.test(fixed)) wrong(`"${now.title}" says id=${fixed} on a step, and a step's id is small letters, digits and dashes, at most 22`);
            if (first && goes === 'on') wrong(`"${now.title}" begins with a program that goes on: only a step after the first goes on from the one above`);
            now.cells.push({ kind: 'program', file, lang, start: body, ...(goes === 'on' ? { on: true } : {}), ...(fixed ? { fixed } : {}), ...(now.begins ? { begins: now.begins } : {}) });
            delete now.begins;
          }
          const langs = new Set(now.cells.filter((one) => one.kind !== 'words').map((one) => one.lang));
          if (langs.size > 1) wrong(`"${now.title}" has a${way === 'example' ? 'n example' : ' step'} in ${lang}, and begins in ${now.cells.find((one) => one.kind !== 'words').lang}: the programs of a lesson are in one language`);
        } else if (way === 'hall') {
          if (now.hall) wrong(`"${now.title}" has two hall fences: it builds one step`);
          try {
            now.hall = needIn(body);
          } catch (error) {
            wrong(`"${now.title}": ${error.message}`);
          }
        } else if (!code) wrong(`"${now.title}" has ${way} before its program`);
        else if (code.kind === 'example') wrong(`"${now.title}" has ${way} after the example ${code.file}: an example is run and not judged, so it has no ${way}`);
        // A line that begins with `or ` is another way the line before it may read: one of them is printed.
        else if (way === 'expect') code.expect = lines.filter((one) => one.trim()).reduce((all, one) => (/^or /.test(one) && all.length ? [...all.slice(0, -1), `${all.at(-1)}\n${one.slice(3)}`] : [...all, one]), []);
        else if (way === 'expect any order') {
          if (code.file?.endsWith('.glsl')) wrong(`"${now.title}" has an expect any order for a shader, whose expect is the places its picture is looked at`);
          code.anyOrder = lines.filter((one) => one.trim());
          if (!code.anyOrder.length) wrong(`"${now.title}" has an expect any order with no line in it: write each line that has to be printed`);
        } else if (way === 'done') code.done = lines.join(' ').trim();
        else if (way === 'hint') (code.hints ??= []).push(body.trim());
        else if (way === 'fails' || (way === 'answer' && code.answer !== undefined)) {
          if (!file) wrong(`"${now.title}" has ${way === 'fails' ? 'an answer that must fail' : 'a second answer'} with no name: say one after "${way}"`);
          (code[way === 'fails' ? 'fails' : 'others'] ??= []).push({ name: file, code: body });
        } else code[way] = body;
        block = null;
      } else block.lines.push(line);
      continue;
    }
    const fence = /^(`{3,})(.*)$/.exec(line);
    const read = now && READ.exec(line.trim());
    if (read) {
      if (now.read || now.cells.length || now.words.trim()) wrong(`"${now.title}" says read: ${read[1]} after its first words: put the line once, right under the title`);
      now.read = read[1];
    } else if (now?.read && ASKS.test(line)) wrong(`"${now.title}" is a lesson to read, and has "${line.slice(0, 40)}": it asks nothing to be done`);
    else if (fence && now) {
      const own = OWN.exec(fence[2].trim());
      if (own && now.read) wrong(`"${now.title}" is a lesson to read, and has a fence "${fence[2].trim()}": it has no program, and nothing of one. Take that out, or the line "read:"`);
      block = { ends: fence[1], head: line, lines: [], way: own ? (own[2] ?? own[6]) : 'words', lang: own?.[1], file: own?.[3], goes: own?.[4], fixed: own?.[5] };
    } else if (line.startsWith('# ')) {
      if (now) close();
      const heading = line.slice(2).trim();
      lessons.push((now = { title: `${lessons.length + 1} · ${heading}`, heading, words: '', cells: [] }));
    } else if (now && line.trim() === CELL) close();
    else if (now && exceptionIn(line)) (now.begins ??= []).push(exceptionIn(line));
    else if (now) said(`${line}\n`);
  }
  if (block) wrong('a block that does not end');
  if (now) close();
  const tidy = (words) => words.replace(/\n{3,}/g, '\n\n').trim();
  for (const one of lessons) {
    const { cells } = one;
    if (one.begins) wrong(`"${one.title}" says "as it begins: ${one.begins[0].name}" with no program to be written after it: put the line before the cell it is of`);
    if (one.read) {
      if (!/^[a-z0-9-]{1,38}$/.test(one.read)) wrong(`"${one.title}" says read: ${one.read}, and an id is small letters, digits and dashes, at most 38`);
      if (!cells.length) wrong(`"${one.title}" is a lesson to read, and has no words`);
      // Its words are all there is of it (docs/decisions/0047): `start` is empty for what counts a lesson's text, and nothing is packed of it.
      const texts = cells.map((cell) => tidy(cell.text));
      Object.assign(one, { id: one.read, read: true, start: '', steps: [], examples: [], cells: texts, asks: texts.map(() => null), lesson: texts.join(`\n\n${CELL}\n\n`) });
      continue;
    }
    const judged = cells.filter((each) => each.kind === 'program');
    const [first] = judged;
    if (!first?.start || !first.file) wrong(`"${one.title}" has no program that says the name of its file`);
    if (first.fixed !== undefined && !/^[a-z0-9-]{1,38}$/.test(first.fixed)) wrong(`"${one.title}" says id=${first.fixed}, and an id is small letters, digits and dashes, at most 38`);
    // The lesson's id is its first judged program's: an example before it does not move what people wrote.
    one.id = first.fixed ?? `${project}-${first.file.replace(/\.[a-z]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`.slice(0, 38);
    if (one.hall && cells.some((cell) => cell.file && !cell.file.endsWith('.py'))) wrong(`"${one.title}" has a hall fence and a program that is not in Python: what a lesson of the factory works on is given to it as Python`);
    for (const key of ['file', 'lang', 'start', 'begins', 'tests', 'expect', 'anyOrder', 'done', 'hints', 'answer', 'others', 'fails']) if (first[key] !== undefined) one[key] = first[key];
    const files = [];
    for (const each of cells.filter((cell) => cell.kind !== 'words')) {
      if (!each.file) wrong(`"${one.title}" has a${each.kind === 'example' ? 'n example' : ' program'} that does not say the name of its file`);
      if (files.some((name) => name.toLowerCase() === each.file.toLowerCase())) wrong(`"${one.title}" has two programs called ${each.file}: each cell has a file of its own`);
      files.push(each.file);
    }
    one.steps = judged.slice(1).map((step, at) => {
      const n = at + 2;
      const before = cells.slice(cells.indexOf(judged[at]) + 1, cells.indexOf(step));
      if (!before.some((cell) => cell.kind === 'words')) wrong(`"${one.title}" has a step ${n} with no words of its own before it`);
      const above = judged[at];
      if (step.on && !above.answer) wrong(`"${one.title}": step ${n} goes on from the step above, which has no answer to begin from`);
      // A step that goes on begins as the answer of the one above, with its own code after it.
      const start = step.on ? (step.start.trim() ? `${above.answer.trimEnd()}\n\n\n${step.start}` : above.answer) : step.start;
      const { kind: _, lang: __, words: ___, fixed: ____, ...rest } = step;
      // Named after its file, as an example is, so that a step put in before it does not move what was written in it onto another.
      // What the app is given of a step that goes on is its own code alone (`own`): it begins there as what the learner wrote above.
      return { ...rest, id: `${one.id}--s-${step.fixed ?? stemOf(step.file)}`.slice(0, 64), start, ...(step.on ? { own: step.start } : {}) };
    });
    for (const [at, step] of one.steps.entries())
      if (one.steps.findIndex((each) => each.id === step.id) !== at) wrong(`"${one.title}" has two steps whose files give them one id, ${step.id}: rename one, or say id= on it`);
    // An example's id is the lesson's with its file's name, so that what is written in it is kept as it is moved.
    one.examples = cells.filter((cell) => cell.kind === 'example').map(({ file, start }) => ({ id: `${one.id}--e-${stemOf(file)}`.slice(0, 64), file, start }));
    for (const cell of cells) if (cell.kind === 'words') cell.text = tidy(cell.text);
    one.cells = cells.filter((cell) => cell.kind === 'words').map((cell) => cell.text);
    // What each text cell asks: the last before each judged program, since the one above, ends with it: Try it before the first, and
    // Then or Further before each step after it. An example between them is part of what is asked. Any other text cell asks nothing.
    const asking = new Map();
    judged.forEach((step, at) => {
      const from = at === 0 ? 0 : cells.indexOf(judged[at - 1]) + 1;
      const last = cells.slice(from, cells.indexOf(step)).findLast((cell) => cell.kind === 'words');
      if (last) asking.set(last, at === 0 ? 'try' : 'then');
    });
    one.asks = cells.filter((cell) => cell.kind === 'words').map((cell) => asking.get(cell) ?? null);
    // A lesson of its words and one program after them is given its words alone, as it always was; any other is a notebook, the file
    // of each program where it stands, and a line between two text cells in a row.
    const plain = cells.length === 2 && cells[0].kind === 'words' && cells[1] === first;
    one.lesson = plain ? cells[0].text : cells.map((cell, at) => (cell.kind !== 'words' ? `\`\`\`file\n${cell.file}\n\`\`\`` : `${cells[at - 1]?.kind === 'words' ? `${CELL}\n\n` : ''}${cell.text}`)).join('\n\n');
  }
  return { file: named, workspace: { id: workspace, name: workspaceName.trim() }, part: { id: project, name: projectName.trim(), lessons }, ...(own ? { in: { id: own[1], name: own[2].trim() } } : {}), ...(joins ? { joins: { id: joins[1], name: joins[2].trim() } } : {}) };
}

/** Every name of these parts that strays from the convention, each said with the file it is in: a warning, which fails nothing, for the
 *  convention is a guide (docs/decisions/0037). A course's parts are numbered from 1, or from after the parts the app gives it itself
 *  (`given`, by the course's id); its lessons are numbered by their place, so a title has none. */
export function namesAstray(parts, given = {}) {
  const wrong = [];
  const said = (file, name, says) => wrong.push(`${file}: "${name}" ${says}`);
  const seen = new Set();
  for (const { file, workspace, part, in: space, joins } of parts) {
    for (const one of [workspace, ...(space ? [space] : []), ...(joins ? [joins] : [])]) {
      if (seen.has(`${one.id}|${one.name}`)) continue;
      seen.add(`${one.id}|${one.name}`);
      for (const says of faultsOf(one.name)) said(file, one.name, says);
    }
    for (const says of faultsOf(part.name)) said(file, part.name, says);
    // The part that opens a course has none, before one numbered 1 (docs/decisions/0047).
    const opening = !given[workspace.id]?.length && opens(parts.filter((one) => one.workspace.id === workspace.id).map((one) => one.part.name)) && parts.find((one) => one.workspace.id === workspace.id).part === part;
    if (!numberOf(part.name) && !opening) said(file, part.name, 'has no number: the parts of a course are numbered, "1 · Title"');
    for (const { heading } of part.lessons) {
      for (const says of faultsOf(heading)) said(file, heading, says);
      if (numberOf(heading)) said(file, heading, 'has a number of its own: a lesson is numbered by its place in its part, so its title has none');
    }
  }
  const courses = [...new Set(parts.map(({ workspace }) => workspace.id))];
  for (const course of courses) {
    const of = parts.filter(({ workspace }) => workspace.id === course);
    const files = new Map(of.map(({ part, file }) => [part.name, file]));
    for (const { name, says } of seriesFaults(of.map(({ part }) => part.name), (given[course]?.length ?? 0) + 1, true)) said(files.get(name), name, says);
  }
  return wrong;
}

/** The names of the app's own lessons and of the parts they stand in that stray from the convention, each said with the file it is in:
 *  a warning, as a course's are (docs/decisions/0037). `lessons` are series of titles, each with its file; `given` is the part names
 *  of each project, as `GIVEN` has them, which are in `givenIn`. Each list is a series numbered from 1. It says how many it looked at. */
export function ownNamesAstray(lessons, given = {}, givenIn = 'src/places.ts') {
  const astray = [];
  const said = (file, name, says) => astray.push(`${file}: "${name}" ${says}`);
  const all = [...lessons, ...Object.values(given).map((titles) => ({ file: givenIn, titles }))];
  for (const { file, titles } of all) {
    for (const title of titles) for (const says of faultsOf(title)) said(file, title, says);
    for (const { name, says } of seriesFaults(titles)) said(file, name, says);
  }
  return { astray, looked: all.reduce((sum, { titles }) => sum + titles.length, 0) };
}

/** The app's own lessons, as series of titles with the file each is in: the lessons of `LABS`, of `GPU_1` and of `GPU_2`. */
export async function ownLessons() {
  const { LABS } = await import('../src/labs.ts');
  const { GPU_1, GPU_2 } = await import('../src/course/gpu.ts');
  const titles = (labs) => labs.map(({ title }) => title);
  return [
    { file: 'src/labs.ts', titles: titles(LABS) },
    { file: 'src/course/gpu.ts', titles: titles(GPU_1) },
    { file: 'src/course/gpu.ts', titles: titles(GPU_2) },
  ];
}

/** Numbers in names count as numbers: 2-sd comes before 10-cuda. */
const inOrder = (all) => [...all].sort((one, other) => one.localeCompare(other, 'en', { numeric: true }));

/** The files of the courses in these folders, a course after the other in the order of their names. */
const filesIn = (folders) => inOrder(folders.filter((one) => existsSync(one))).flatMap((folder) => inOrder(readdirSync(folder, { recursive: true }).filter((one) => one.endsWith('.md') && basename(one) !== 'README.md')).map((one) => join(folder, one)));
/** Every part in these folders, in that order. */
export function partsIn(folders) {
  return filesIn(folders).map((file) => figured(partOf(readFileSync(file, 'utf8'), file), dirname(file)));
}

/** A part with the figures its lessons show, each read from the course's folder as a picture the app is given whole (a data address);
 *  one that is not there, or is too large, is said where the lesson is checked. An SVG is given as its words, its root's colour the ink
 *  the page fills in for the look shown (`inkedSvg`); one that set a colour of its own there is warned of, and drawn in the look's. */
export function figured(part, folder) {
  for (const one of part.part.lessons) {
    const figures = {};
    const unfound = [];
    const warned = [];
    for (const { src } of figuresIn(one.lesson)) {
      const path = join(folder, src);
      const type = FIGURE_TYPES[src.split('.').at(-1).toLowerCase()];
      if (!existsSync(path)) unfound.push(`its figure ${src} is not in the course's folder`);
      else if (readFileSync(path).length > FIGURE_MOST) unfound.push(`its figure ${src} is larger than ${FIGURE_MOST / 1024} KB: make it smaller, or draw it as SVG`);
      else if (type === 'image/svg+xml') {
        const { svg, fixed } = inkedSvg(readFileSync(path, 'utf8'));
        if (fixed) warned.push(`its figure ${src} sets color="${fixed}" on its root, which no look can reach: it is drawn in the look's ink instead. Leave the root's colour unsaid, and draw in currentColor`);
        figures[src] = svgAddress(svg);
      } else figures[src] = `data:${type};base64,${readFileSync(path).toString('base64')}`;
    }
    if (Object.keys(figures).length) one.figures = figures;
    if (unfound.length) one.unfound = unfound;
    if (warned.length) one.warned = warned;
  }
  return part;
}

/** What stands in for a language, from the folders that say so: a folder's own stands/, or a folder called stands named by itself. */
export function standsIn(folders) {
  const found = {};
  for (const folder of [...new Set(folders.map((one) => (basename(one) === 'stands' ? one : join(one, 'stands'))))].filter((one) => existsSync(one)))
    for (const file of readdirSync(folder).filter((one) => one.endsWith('.json'))) {
      const ending = file.slice(0, -5);
      const said = JSON.parse(readFileSync(join(folder, file), 'utf8'));
      const after = (foot) => (existsSync(join(folder, `${ending}.${foot}`)) ? { after: readFileSync(join(folder, `${ending}.${foot}`), 'utf8') } : {});
      found[ending] = { ...said, before: readFileSync(join(folder, `${ending}.head`), 'utf8'), ...after('foot'), ...(said.page ? { page: { ...said.page, ...after('page.foot') } } : {}) };
    }
  return found;
}

/** The id of the lesson that one turned into Python takes the place of: its own without its ending; undefined for any other. */
const placeOf = (id) => /^(.+)-py$/.exec(id)?.[1];

/** A lesson as the app is given it: no answer, each step after its first with its own program and checks, and the folder it stands in
 *  where its part is one of several joined as one. A step that goes on from the one above is given as such (`on`), with its own code
 *  alone as its start, never the answer above it. */
const program = ({ file, start, tests, expect, anyOrder, done, hints }) => ({ file, start, ...(tests ? { tests } : {}), ...(expect ? { expect } : {}), ...(anyOrder ? { anyOrder } : {}), ...(done ? { done } : {}), ...(hints ? { hints } : {}) });
const handed = ({ id, title, lesson, read, steps = [], examples = [], figures, hall, ...first }, group) => ({ id, title, lesson, ...(read ? { read } : program(first)), ...(hall ? { hall } : {}), ...(steps.length ? { steps: steps.map((step) => ({ id: step.id, ...program(step.on ? { ...step, start: step.own } : step), ...(step.on ? { on: true } : {}) })) } : {}), ...(examples.length ? { examples: examples.map(({ id: own, file, start }) => ({ id: own, file, start })) } : {}), ...(figures ? { figures } : {}), ...(group ? { group } : {}), ...(placeOf(id) ? { was: placeOf(id) } : {}) });

/** The folder of the package a file of a course is in: the one its courses/ is in; null where it is in no folder of that name. */
const packageOf = (file) => {
  let at = dirname(resolve(file));
  while (basename(at) !== 'courses' && dirname(at) !== at) at = dirname(at);
  return basename(at) === 'courses' ? dirname(at) : null;
};
/** Where two packages give one workspace two names, why they cannot be packed, in a sentence; null where none do. The app finds a workspace
 *  by its id, so the second would be put into the first, and its own name would be nowhere. */
function twiceNamed(parts) {
  const first = new Map();
  for (const { file, in: space } of parts) {
    const from = space && packageOf(file);
    if (!from) continue;
    const had = first.get(space.id);
    if (!had) first.set(space.id, { from, name: space.name });
    else if (had.from !== from && had.name !== space.name)
      return `${basename(had.from)} and ${basename(from)} both give the workspace id ${space.id}, the first with the name "${had.name}" and the second with the name "${space.name}". One id is one workspace: give the one that people do not have yet another id, in the line "in: id | Name" of each of its files, or write the same name in both.`;
  }
  return null;
}

/** The courses as the app is given them, each a project with its parts. A course that joins a project is one part of it, after the parts
 *  before it there and those the app gives it itself (`gives`, by the project's id): named after the course, holding its lessons, and
 *  where it has several parts each is a numbered folder of them. That part's id is the course's, and it says the ids of the parts it was
 *  made of (`was`), so that whoever was given those is not given it again, and a part they have of one still finds its lessons. A lesson
 *  is given with what it ever shipped with (`ever`), and one that takes another's place with what that one did (`earlier`), each by its
 *  id in what is handed as `earlier`, where that is known. */
export function packed(parts, gives = {}, earlier = {}) {
  const two = twiceNamed(parts);
  if (two) throw new Error(two);
  const courses = new Map();
  for (const { workspace, part, in: space, joins } of parts) {
    if (!courses.has(workspace.id)) courses.set(workspace.id, { ...workspace, ...(space ? { in: space } : {}), ...(joins ? { joins } : {}), parts: [] });
    const one = courses.get(workspace.id);
    if (one.in?.id !== space?.id) throw new Error(`the parts of ${workspace.name} do not all say the same "in:", the workspace it is in`);
    if (one.joins?.id !== joins?.id) throw new Error(`the parts of ${workspace.name} do not all say the same "joins:", the project it is a part of`);
    one.parts.push(part);
  }
  const all = new Map();
  for (const { joins, parts: own, ...course } of courses.values()) {
    if (!joins) {
      if (all.has(course.id)) throw new Error(`${all.get(course.id).joined} joins ${course.name} and comes before it: put its folder after that one's`);
      all.set(course.id, { ...course, parts: own.map((part) => ({ ...part, lessons: part.lessons.map((one) => handed(one)) })) });
      continue;
    }
    if (courses.has(joins.id) && courses.get(joins.id).joins) throw new Error(`${course.name} joins ${joins.name}, which joins another: a course joins a project that is one of its own`);
    if (!all.has(joins.id)) all.set(joins.id, { ...joins, parts: [] });
    const into = all.get(joins.id);
    if (into.name !== joins.name) throw new Error(`${course.name} joins ${joins.id} as "${joins.name}", and it is called ${into.name}`);
    into.joined ??= course.name;
    const lessons = own.flatMap((part) => part.lessons.map((one) => handed(one, own.length > 1 ? { id: part.id, name: part.name } : undefined)));
    into.parts.push({ id: course.id, name: `${(gives[joins.id]?.length ?? 0) + into.parts.length + 1} · ${course.name}`, was: own.map((part) => part.id), lessons });
  }
  const packs = [...all.values()].map(({ joined: _, ...one }) => one);
  // A lesson turned into Python takes the place of one that ships no longer, and no other takes it.
  const lessons = packs.flatMap((one) => one.parts).flatMap((one) => one.lessons);
  for (const one of lessons) if (earlier[one.id]) one.ever = earlier[one.id];
  for (const turned of lessons.filter((one) => one.was)) {
    const { id, was } = turned;
    if (earlier[was]) turned.earlier = earlier[was];
    if (lessons.some((one) => one.id === was)) throw new Error(`${id} takes the place of ${was}, which still ships: take the old lesson out, or give the new one an id that does not end in -py`);
    if (lessons.filter((one) => one.was === was).length > 1) throw new Error(`two lessons take the place of ${was}, both called ${id}: give one of them another id`);
  }
  const ids = packs.flatMap((one) => one.parts).flatMap((one) => [one.id, ...one.lessons.map((each) => each.id)]);
  const twice = ids.find((one, at) => ids.indexOf(one) !== at);
  if (twice) throw new Error(`two lessons or parts are called ${twice}`);
  return packs;
}

const RUN = { py: ['main.py', null, ['python3', 'main.py']], js: ['main.js', null, ['node', 'main.js']], c: ['main.c', ['gcc', '-O2', '-o', 'main', 'main.c', '-lm'], ['./main']], cpp: ['main.cpp', ['g++', '-O2', '-o', 'main', 'main.cpp'], ['./main']], rs: ['main.rs', ['rustc', '-O', '-o', 'main', 'main.rs'], ['./main']], go: ['main.go', ['go', 'build', '-o', 'main', 'main.go'], ['./main']] };
const SECONDS = 10;
/** The most bytes that are kept of what a program prints, and as many again of its errors: as many as where it is run on the computer. */
const MOST_KEPT = 65_536;
/** Keeps the first of what it is given, up to that very byte, and says whether there was more. */
function keeping() {
  const pieces = [];
  let [room, isCut] = [MOST_KEPT, false];
  return {
    take: (piece) => {
      isCut ||= piece.length > room;
      if (room) pieces.push(piece.subarray(0, room));
      room -= Math.min(room, piece.length);
    },
    text: () => Buffer.concat(pieces).toString('utf8'),
    isCut: () => isCut,
  };
}
const started = ([program, ...args], cwd, seconds) =>
  new Promise((done) => {
    const began = performance.now();
    const child = spawn(program, args, { cwd, timeout: seconds * 1000, killSignal: 'SIGKILL', stdio: ['ignore', 'pipe', 'pipe'] });
    const [output, errors] = [keeping(), keeping()];
    child.stdout.on('data', output.take);
    child.stderr.on('data', errors.take);
    child.on('error', (error) => done({ stage: 'run', output: output.text(), errors: String(error), exit: 127, ms: 0, stopped: null }));
    child.on('close', (exit, signal) =>
      done({ stage: 'run', output: output.text(), errors: errors.text(), exit, ms: performance.now() - began, stopped: signal === 'SIGKILL' ? `It ran longer than ${seconds} seconds.` : null, ...(output.isCut() || errors.isCut() ? { cut: true } : {}) }),
    );
  });

/** Python as the page runs it (runners/python/node.mjs), where --page names the folder of its files. */
let page = null;
/** An answer that takes longer in the page is warned of: half the time there is, for slower computers (docs/one-download.md). */
const SLOW = (SECONDS * 1000) / 2;

let stands = {};
let [stoodIn, inPageOf] = [];
const isFound = (tool) => (process.env.PATH ?? '').split(':').some((one) => one && existsSync(join(one, tool)));
/** Where a card and its compiler are here, they run it; else its stand-in does, which a compiler of C++ builds; and with neither, what runs it
 *  in the page (runners/c), as it does for a learner who has nothing installed. */
if (isFound('nvcc')) RUN.cu = ['main.cu', ['nvcc', '-O2', '-arch=native', '-o', 'main', 'main.cu'], ['./main']];
const isTurned = (ending) => ending === 'cu' && !RUN.cu && !isFound('g++');
/** Builds take their turns, a few at once: a compiler takes much memory, and a build each for every lesson run at once ran past its
 *  time on a busy machine, which is no fault of the lesson's. A build's time is counted from its turn. */
const building = (() => {
  let free = Math.max(2, Math.floor(availableParallelism() / 4));
  const waiting = [];
  return {
    take: () => (free > 0 ? ((free -= 1), Promise.resolve()) : new Promise((go) => waiting.push(go))),
    // The turn is handed straight to whoever waits, so that none is taken twice.
    give: () => (waiting.length ? waiting.shift()() : (free += 1)),
  };
})();
/** What came of each program in WGSL, by its words: the reader does the same each time, so none is run twice. */
const readOnce = new Map();
async function ran(file, code) {
  const ending = /\.([a-z]+)$/.exec(file)?.[1];
  if (ending === 'wgsl') {
    if (!readOnce.has(code)) readOnce.set(code, building.take().then(() => readApart(code, { seconds: SECONDS }).finally(building.give)));
    return readOnce.get(code);
  }
  if (isTurned(ending)) {
    const { runApart } = await import('../runners/c/node.mjs');
    await building.take();
    return runApart(code, { file, seconds: SECONDS }).finally(building.give);
  }
  const stand = RUN[ending] ? null : stands[ending];
  if (stand) return ran(`main.${stand.as}`, stoodIn(code, file, (page && stand.as === 'py' && inPageOf(stand)) || stand));
  if (page && ending === 'py') return page.run(code);
  const how = RUN[ending];
  if (!how) return null;
  const folder = mkdtempSync(join(tmpdir(), 'course-'));
  try {
    writeFileSync(join(folder, how[0]), code);
    if (how[1]) {
      await building.take();
      const built = await started(how[1], folder, 60).finally(building.give);
      if (built.exit !== 0) return { ...built, stage: 'build' };
    }
    return await started(how[2], folder, SECONDS);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** What is wrong with what a lesson's text cells show, each in a sentence: a diagram must be read, a simulation must load and play
 *  50 steps from its defaults and from each end of each range without an error, and a figure's file must be in the course's folder. */
export function visualsWrong(one) {
  const wrong = [...(one.unfound ?? [])];
  const cells = one.cells ?? [one.lesson];
  cells.forEach((cell, at) => {
    const of = cells.length > 1 ? `text cell ${at + 1}` : 'its words';
    const seen = {};
    visualsIn(cell).forEach(({ kind, text }) => {
      seen[kind] = (seen[kind] ?? 0) + 1;
      const which = `${of}, ${kind} ${seen[kind]}`;
      if (kind === 'diagram') {
        const problem = diagramProblem(text);
        if (problem) wrong.push(`${which}: ${problem}`);
      } else for (const problem of simProblems(text)) wrong.push(`${which}: ${problem}`);
    });
  });
  return wrong;
}

/** How many words a text is read by: its marks are none. */
const count = (text) => text.replace(/[`*>#|]/g, ' ').split(/\s+/).filter(Boolean).length;

/** What is wrong with the words of a lesson, each said in a sentence. An "In practice" aside, where a lesson has one, is the textbook's
 *  box beside the lesson: counted on its own, apart from the 150 words a learner reads before they act. Each text cell of a lesson of
 *  several steps is held to them by itself, and each step's words end with the one more thing it asks. */
export function wordsWrong(one) {
  const wrong = [];
  const say = (says) => wrong.push(says);
  const cells = one.cells ?? [one.lesson];
  const asks = one.asks ?? cells.map((_, at) => (at === 0 ? 'try' : 'then'));
  const asides = cells.flatMap((cell) => cell.match(/^\*\*In practice\.\*\* [^\n]+$/gm) ?? []);
  cells.forEach((cell, at) => {
    const of = cells.length > 1 ? `text cell ${at + 1} ` : '';
    // What a cell shows (a diagram, a table, a simulation, a figure) is not among the words it is read by.
    const words = count(asides.reduce((rest, aside) => rest.replace(aside, ''), withoutVisuals(cell)));
    if (words > 150) say(`${of ? `${of}has ` : ''}${words} words, and at most 150 are read`);
    if (asks[at] === 'try' && !/\n\n> \*\*Try it\.\*\* [^\n]+$/.test(cell)) say(`${of}does not end with "> **Try it.**" and one thing to do`);
    if (asks[at] === 'then' && !/(?:^|\n\n)> \*\*(?:Then|Further|Try it)\.\*\* [^\n]+$/.test(cell)) say(`${of}does not end with "> **Then.**", "> **Further.**" or "> **Try it.**" and one more thing to do`);
  });
  if (!one.read && !asks.includes('try')) say('has no words before its first program that end with "> **Try it.**" and one thing to do');
  if (asides.length > 1) say('has more than one "**In practice.**" paragraph');
  for (const aside of asides) if (count(aside) > 62) say(`an "In practice" paragraph of ${count(aside) - 2} words, and at most 60 are read`);
  if (/[\u2014\t]/.test(cells.join('') + [one, ...(one.steps ?? [])].map((each) => each.start + (each.hints ?? []).join('')).join(''))) say('has a long dash or a tab');
  return wrong;
}

/** The most words a hint has, and how many of them a program has where it has any. */
const HINT_WORDS = 40;
const [HINTS_LEAST, HINTS_MOST] = [2, 4];
/** Words of the languages lessons are in, which say nothing of an answer by themselves. */
const OF_LANGUAGE = new Set('return if elif else for while do in not and or is try except catch finally with as pass break continue def class import from const let var auto new end'.split(' '));
/** A text as its names, numbers and signs, so that spaces and backticks make no difference. */
const signsOf = (text) => text.replaceAll('`', ' ').match(/[\p{L}\p{N}_]+|[^\s]/gu) ?? [];
/** The lines of a program that would give a part of it away, each as it is written, without its remark and what ends it: those of two or
 *  more names and numbers. `file` says what begins a remark. */
const tellingIn = (code, file) =>
  code.split('\n').flatMap((line) => {
    const bare = line.replace(file.endsWith('.py') ? /(^|\s)#.*$/ : /\/\/.*$/, '').trim().replace(/^return\b\s*/, '').replace(/[\s:;,{]+$/, '');
    return signsOf(bare).filter((one) => /^[\p{L}\p{N}_]/u.test(one) && !OF_LANGUAGE.has(one)).length < 2 ? [] : [bare];
  });
/** What is wrong with the hints of a lesson's programs, each said in a sentence. */
export function hintsWrong(one) {
  return [one, ...(one.steps ?? [])].flatMap(({ file, start, tests, expect, anyOrder, hints, answer, others = [] }) => {
    if (!hints) return [];
    if (!tests && !expect && !anyOrder) return [`${file} has hints and no tests or expect: a hint stands under Check my answer, and it has none`];
    const wrong = [];
    if (hints.length < HINTS_LEAST) wrong.push(`${file} has one hint alone: write two to four, the first a question that points at the idea`);
    if (hints.length > HINTS_MOST) wrong.push(`${file} has ${hints.length} hints: write two to four`);
    const had = new Set(tellingIn(start, file).map((line) => signsOf(line).join(' ')));
    const lines = [answer ?? '', ...others.map(({ code }) => code)].flatMap((code) => tellingIn(code, file)).filter((line) => !had.has(signsOf(line).join(' ')));
    hints.forEach((hint, at) => {
      const which = `hint ${at + 1} of ${file}`;
      const words = count(hint);
      if (!words) wrong.push(`${which} is empty: write what it says, or take it out`);
      if (words > HINT_WORDS) wrong.push(`${which} has ${words} words, and at most ${HINT_WORDS} are read`);
      // Each name whole: the signs of the line stand in a row among those of the hint.
      const said = ` ${signsOf(hint).join(' ')} `;
      const given = lines.find((line) => said.includes(` ${signsOf(line).join(' ')} `));
      if (given) wrong.push(`${which} has a line of its answer in it, "${given}": say what it does, and leave the line to be written`);
    });
    return wrong;
  });
}

/** What is wrong with a shader of a lesson: one that does not compile, and one whose check is right as it begins, not right with its
 *  answer, or right with one that must fail. Each is drawn only at the dots its check looks at, at each time it asks for. */
export async function shaderWrong(one) {
  const { shaderOf, dotsOf } = await import('./glsl.mjs');
  const { givenFor } = await import('../src/shader.ts');
  const { lookedOf, lookedCheck, dotsWanted } = await import('../src/course/looked.ts');
  const read = (code, what) => {
    try {
      return [shaderOf(givenFor(code) + code), null];
    } catch (error) {
      return [null, `${what} does not compile: ${error.message}`];
    }
  };
  const [start, wrong] = read(one.start, 'it');
  if (wrong) return [wrong];
  const hopes = one.expect?.length;
  if (!hopes) {
    if (one.tests) return ['a shader is checked by an expect of places, and has tests'];
    for (const p of [[0, 0], [0.5, -0.5], [-0.7, 0.6]]) start.colour(p, 0);
    return [];
  }
  if (!one.answer) return ['has checks and no answer to hold them to'];
  let looked;
  try {
    looked = lookedOf(one.expect);
  } catch (error) {
    return [error.message];
  }
  const judge = lookedCheck(looked, one.done);
  const [answer, badly] = read(one.answer, 'its answer');
  if (badly) return [badly];
  const seen = (drawn) => new Map([...dotsWanted(looked)].map(([time, dots]) => [time, dotsOf(drawn, time, dots)]));
  const out = [];
  if (judge(seen(start)).right) out.push('is right as it begins');
  const said = judge(seen(answer));
  if (!said.right) out.push(`its answer is not right: ${said.says}`);
  for (const { name, code } of one.fails ?? []) {
    const [drawn, breaks] = read(code, `"${name}"`);
    if (breaks) out.push(`"${name}" must be drawn and not be right, and it breaks: ${breaks}`);
    else if (judge(seen(drawn)).right) out.push(`"${name}" is right, and must fail`);
  }
  return out;
}

/** The factories a lesson with a `hall` fence is tried in: every factory file in hall/, beside the courses/ folder its own file is in, and
 *  the roles its step is one of. `wrong` says, each in a sentence, why there is none, or what is wrong with one that is there. */
export function factoriesOf(file) {
  let at = dirname(resolve(file));
  while (basename(at) !== 'courses' && dirname(at) !== at) at = dirname(at);
  const not = (why) => ({ roles: null, factories: [], wrong: [`has a hall fence, and was not run: ${why}`] });
  if (basename(at) !== 'courses') return not('it is in no folder called courses, which the folder hall/ with the factory files stands beside');
  const hall = join(dirname(at), 'hall');
  if (!existsSync(hall)) return not('there is no folder hall/ beside its courses/. Put roles.json and a factory file there');
  const names = inOrder(readdirSync(hall).filter((one) => one.endsWith('.json')));
  const files = names.filter((one) => one !== 'roles.json');
  if (files.length === names.length) return not('the folder hall/ beside its courses/ has no roles.json');
  if (!files.length) return not('the folder hall/ beside its courses/ has no factory file, such as car.json');
  const read = (name) => readFileSync(join(hall, name), 'utf8');
  let roles;
  try {
    roles = JSON.parse(read('roles.json'));
  } catch (error) {
    return not(`hall/roles.json is not JSON: ${error.message}`);
  }
  const wrong = [];
  const factories = files.flatMap((name) => {
    const problems = hallProblems(read(name), roles);
    wrong.push(...problems.map((says) => `was not run with ${name}: ${says}`));
    return problems.length ? [] : [{ name, file: JSON.parse(read(name)) }];
  });
  return { roles, factories, wrong };
}

/** The factory that ships, by its id: the file of that name in a package's hall/. Any other factory file there is for the check alone. */
const SHIPS = 'car';
/** What the packages in these folders of courses bring of a factory: the first hall/ beside one that is right, its roles and the factory
 *  that ships as it is written; null where none has one. What is wrong with one is said by `say`, and it is left out: the app is then as it
 *  is without it. */
export function hallIn(folders, say = console.error) {
  let found = null;
  for (const hall of folders.map((one) => join(dirname(resolve(one)), 'hall')).filter((one) => existsSync(one))) {
    if (found) {
      say(`courses: the factory of ${basename(dirname(hall))} is left out: an earlier package has brought one already.`);
      continue;
    }
    const wrong = [];
    let [roles, text] = [null, ''];
    try {
      roles = JSON.parse(readFileSync(join(hall, 'roles.json'), 'utf8'));
      text = readFileSync(join(hall, `${SHIPS}.json`), 'utf8');
      wrong.push(...hallProblems(text, roles).map((says) => `${SHIPS}.json: ${says}`));
    } catch (error) {
      wrong.push(error.code === 'ENOENT' ? `there is no ${basename(error.path)} in it` : `roles.json cannot be read: ${error.message}`);
    }
    if (wrong.length) for (const says of wrong) say(`courses: the factory of ${basename(dirname(hall))} is left out: ${says}`);
    else found = { roles, ships: { id: SHIPS, text } };
  }
  return found;
}

/** What is wrong with the lessons one leans on, its `learn` blocks: `known` says whether a course has a lesson of that id. */
export function leansWrong(one, known) {
  const all = (one.cells ?? [one.lesson]).flatMap(learnIn);
  return all.flatMap((id, at) => {
    if (!/^[a-z0-9-]{1,38}$/.test(id)) return [`its learn fence has the line "${id}", which is no id of a lesson: write one id a line, such as talk1-tokens-py`];
    if (id === one.id) return ['its learn fence names the lesson itself: name the lessons it leans on'];
    if (all.indexOf(id) !== at) return [`its learn fence names ${id} twice: name each lesson once`];
    return known(id) ? [] : [`its learn fence names ${id}, and no course has a lesson of that id`];
  });
}
/** Whether a lesson of an id is there: among these parts, the app's own lessons, or the app's courses, which are read only where they have to
 *  be. One a package leans on is mostly the app's. */
export async function lessonsKnown(parts) {
  const { LABS } = await import('../src/labs.ts');
  const { GPU_1, GPU_2 } = await import('../src/course/gpu.ts');
  const here = new Set([...parts.flatMap(({ part }) => part.lessons), ...LABS, ...GPU_1, ...GPU_2].map((one) => one.id));
  let ours = null;
  return (id) => here.has(id) || (ours ??= new Set(filesIn([join(import.meta.dirname, '..', 'courses')]).flatMap((file) => partOf(readFileSync(file, 'utf8'), file).part.lessons.map((one) => one.id)))).has(id);
}

/** What is wrong with the factory's names in the words of a lesson, by braces, and with its words once the names of each factory are in
 *  them: what fits with one factory may be too long with another. */
export function namesWrong(one, roles, factories) {
  const known = bracesOf(roles);
  const cells = one.cells ?? [one.lesson];
  const refused = (of, words) => bracedIn(words).filter((name) => !known.includes(name)).map((name) => `${of} has {${name}}, which is no name of a factory: braces hold one of ${known.join(', ')}. Code with braces goes in backticks`);
  const wrong = [
    ...(/[{}]/.test(one.title) ? ['its title has braces: a title is the same in every factory, so write it in words'] : []),
    ...cells.flatMap((words, at) => refused(cells.length > 1 ? `text cell ${at + 1}` : 'its words', words)),
    ...[one, ...(one.steps ?? [])].flatMap((each) => [...refused(`what is said once ${each.file} is right`, each.done ?? ''), ...(each.hints ?? []).flatMap((hint, at) => refused(`hint ${at + 1} of ${each.file}`, hint))]),
  ];
  const plain = wordsWrong(one);
  const put = factories.flatMap(({ name, file }) => wordsWrong({ ...one, cells: cells.map((words) => withNames(words, file, roles)) }).filter((says) => !plain.includes(says)).map((says) => `with ${name}: ${says}`));
  return [...wrong, ...put];
}

/** What is wrong with the step a `hall` fence names, by the roles there are; null where nothing is. */
function stepWrong({ step }, roles) {
  const [role, name] = step.split('.');
  const all = rolesOf(roles);
  const steps = all.find(([id]) => id === role)?.[1].steps;
  if (!steps) return `its hall fence names the step ${step}, and roles.json has no role "${role}": the roles are ${all.map(([id]) => id).join(', ')}`;
  return Object.hasOwn(steps, name) ? null : `its hall fence names the step ${step}, and the role "${role}" has no such step: its steps are ${Object.keys(steps).join(', ')}`;
}

/** Whether a program has anything that looks at its answer. */
const isJudged = (one) => !!(one.tests || one.expect || one.anyOrder);
/** The cell a lesson hands its result over from: the last of its programs that is judged; undefined where none is. */
const lastCell = (one) => [one, ...(one.steps ?? [])].findLast(isJudged);
/** What is wrong with the answers of a lesson whose step acts, by the form of result it `gives`: with one right answer there is no trade-off
 *  to see, and a check that sorts must turn away whoever holds everything, and whoever holds nothing. */
function answersWrong(one, gives) {
  const cell = lastCell(one);
  if (!cell) return ['its step acts, and none of its programs has a check to hand a result over'];
  const right = (cell.answer === undefined ? 0 : 1) + (cell.others?.length ?? 0);
  const fails = cell.fails?.length ?? 0;
  return [
    ...(right < 2 ? [`its step acts, and ${cell.file} has ${right || 'no'} right answer${right === 1 ? '' : 's'}: it needs two or more, of different trade-offs. Write another as "python answer easy-going"`] : []),
    ...(gives === 'sorting' && fails < 2 ? [`its step sorts good from bad, and ${cell.file} has ${fails || 'no'} answer${fails === 1 ? '' : 's'} that must fail: it needs two or more, such as "python fails hold-all" and "python fails hold-none"`] : []),
  ];
}

async function check(parts, only) {
  const { answerOf, prepared, readOutput, ...more } = await import('../src/program.ts');
  const { GIVEN } = await import('../src/places.ts');
  ({ stoodIn, inPageOf } = more);
  for (const [ending, { language }] of Object.entries(stands)) if (language) more.speak(ending, language);
  packed(parts, GIVEN);
  const lessons = parts.flatMap(({ part }) => part.lessons).filter((one) => !only || one.id.includes(only));
  const wrong = [];
  // A name that strays from the convention is warned of, as a figure's colour is, and the check still passes.
  // So is a name of the app's own lessons, and of the parts they stand in (src/labs.ts, src/course/gpu.ts, src/places.ts).
  const astray = only ? [] : [...namesAstray(parts, GIVEN), ...ownNamesAstray(await ownLessons(), GIVEN).astray];
  const known = await lessonsKnown(parts);
  for (const one of lessons) for (const says of [...wordsWrong(one), ...hintsWrong(one), ...visualsWrong(one), ...leansWrong(one, known)]) wrong.push(`${one.id}: ${says}`);
  const placeholders = placeholdersIn(lessons);
  wrong.push(...placeholders.wrong);
  // Every program of every lesson is run: its first, and each step after it, by itself. A lesson to read has none.
  const worked = lessons.filter((one) => !one.read);
  const programs = worked.flatMap((one) => [
    { ...one, says: one.id, of: one, cell: one },
    ...(one.steps ?? []).map((step, at) => ({ ...step, says: `${one.id}: step ${at + 2}`, of: one, cell: step })),
    ...(one.examples ?? []).map((example) => ({ ...example, example: true, says: `${one.id}: the example ${example.file}`, of: one })),
  ]);
  // A lesson of the factory is run once in each there is, with what it works on made from that one's file.
  const given = new Map();
  /** The cells that hand a result over, each with the roles that say so. */
  const handing = new Map();
  for (const { file, part } of parts) {
    for (const one of part.lessons.filter((each) => each.hall && lessons.includes(each))) {
      const { roles, factories, wrong: amiss } = factoriesOf(file);
      const step = roles && stepWrong(one.hall, roles);
      const gives = roleStep(roles, one.hall.step)?.gives;
      if (gives) handing.set(lastCell(one), roles);
      for (const says of [...amiss, ...(step ? [step] : []), ...(gives ? answersWrong(one, gives) : []), ...(roles ? namesWrong(one, roles, factories) : [])]) wrong.push(`${one.id}: ${says}`);
      given.set(one, factories.map(({ name, file: made }) => ({ name, lines: dataLines(made, one.hall) })));
    }
  }
  const all = programs.flatMap((one) => (given.has(one.of) ? given.get(one.of).map(({ name, lines }) => ({ ...one, given: lines, says: `${one.says}, with ${name}` })) : [one]));
  /** What came of a program of a lesson: made ready just as the app does it, for Run or for Check, and for the page with --page, else for the
   *  computer, whose own Python is sent a line before the program (`there`). */
  const tried = async (one, code, checked) => {
    const ready = prepared(code, one, checked, one.given ?? null);
    const { text, said } = (page ? null : ready.there) ?? ready;
    const came = await ran(one.file, text);
    return came && said(came);
  };
  let [unrun, slowest, waiting] = [0, [0, ''], 0];
  /** Whether what came is the answer: of a program in WGSL, whether it is in both the ways it was run. */
  const judgedOf = (one, came) => eitherWay((each) => answerOf(one, each), came);
  /** The programs in WGSL that the reader ran, whether the answer of each was right, and why each that it could not run was not. */
  const [byReader, beyond] = [[], []];
  /** Every answer the page's Python ran: which, whether it was right, and how long it took. */
  const paged = [];
  const began = performance.now();
  /** The same of every answer in CUDA that was run as the page runs it, where there is no compiler. */
  const byTurning = [];
  const endingOf = (file) => /\.([a-z]+)$/.exec(file)?.[1];
  const inPage = (file) => page && (/\.py$/.test(file) || stands[endingOf(file)]?.as === 'py');
  const next = async () => {
    while (waiting < all.length) {
      const one = all[waiting++];
      const say = (says) => wrong.push(`${one.says}: ${says}`);
      for (const line of one.start.split('\n')) if (line.length > 100) say(`a line of ${line.length} letters: ${line.slice(0, 50)}…`);
      // A shader is read here as GLSL is (glsl.mjs), and judged by the places its expect names, as the page judges it.
      if (/\.glsl$/.test(one.file)) {
        for (const says of await shaderWrong(one)) say(says);
        continue;
      }
      // What a page runs is played in one (the browser checks), and not here.
      const first = await tried(one, one.start, false);
      if (!first) {
        if (isJudged(one) && !one.answer) say('has checks and no answer to hold them to');
        if (!one.example) unrun += 1;
        continue;
      }
      if (endingOf(one.file) === 'wgsl') {
        // Where its beginning or its answer is more than the reader takes, nothing is said of the lesson but that.
        const why = first.beyond ?? (one.answer && (await tried(one, one.answer, true)).beyond);
        if (why) {
          if (isJudged(one) && !one.answer) say('has checks and no answer to hold them to');
          beyond.push(`${one.says}: ${why}`);
          continue;
        }
        byReader.push({ isJudged: isJudged(one) });
      }
      if (first.ms > slowest[0]) slowest = [first.ms, one.says];
      const hopes = isJudged(one);
      // Where the fault is the lesson, it may break as it begins; an example is shown to be run, and never breaks.
      if (one.example && first.exit !== 0) say(`does not run without an error: ${first.errors.trim().split('\n').at(-1) || `it ended with ${first.exit}`}`);
      else if (!hopes && first.exit !== 0) say(`does not run as it begins: ${first.errors.trim().split('\n').at(-1)}`);
      // Where it was cut, the last line may be half a picture, which is no fault of the lesson's.
      if (first.output.split('\n').slice(0, first.cut ? -1 : undefined).some((line) => /^@(line|dot|bars|grid|step)\b/.test(line) && readOutput(line).words)) say('prints a line for a picture that cannot be read');
      if (!hopes) continue;
      if (!one.answer) {
        say('has checks and no answer to hold them to');
        continue;
      }
      const [before, after] = await Promise.all([tried(one, one.start, true), tried(one, one.answer, true)]);
      if (judgedOf(one, before).right) say('is right as it begins');
      /** Says what is wrong with a right answer, called `which`: that it is not right, or that it hands over no good result where it is to. */
      const held = (which, came) => {
        const said = judgedOf(one, came);
        if (inPage(one.file)) paged.push({ says: `${one.says}: ${which}`, right: said.right, ms: came.ms });
        if (isTurned(endingOf(one.file))) byTurning.push({ says: `${one.says}: ${which}`, right: said.right, ms: came.ms });
        if (!said.right) return say(`${which} is not right: ${said.says}`);
        const over = handing.has(one.cell) && handedOver(readOutput(came.output).results, one.of.hall, handing.get(one.cell));
        for (const says of (over && over.wrong) || []) say(`${which} is right, and hands over no good result: ${says}`);
      };
      held('its answer', after);
      if (after.ms > slowest[0]) slowest = [after.ms, one.says];
      for (const { name, code } of one.others ?? []) held(`its answer "${name}"`, await tried(one, code, true));
      for (const { name, code } of one.fails ?? []) {
        const came = await tried(one, code, true);
        if (judgedOf(one, came).right) say(`"${name}" is right, and must fail`);
        // One that breaks is turned away for that, and shows nothing of what the check lets through.
        else if (came.exit !== 0) say(`"${name}" must run and not be right, and it breaks: ${came.stopped ?? came.errors.trim().split('\n').at(-1)}`);
      }
    }
  };
  // Half the processors: each lesson runs up to two at once.
  await Promise.all(Array.from({ length: Math.max(2, Math.floor(availableParallelism() / 2)) }, next));
  // A warning is said, and is not wrong: the lesson still reads.
  const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;
  const slow = [...paged, ...byTurning].filter(({ ms }) => ms > SLOW).map(({ says, ms }) => `${says} took ${seconds(ms)} in the page, and over ${seconds(SLOW)} is too near the ${SECONDS} s there are: make it do less`);
  for (const one of [...astray, ...slow, ...placeholders.warned, ...lessons.flatMap((each) => (each.warned ?? []).map((says) => `${each.id}: ${says}`))].sort()) console.log(`warning: ${one}`);
  for (const one of wrong.sort()) console.log(`wrong: ${one}`);
  if (byTurning.length) {
    const [most] = [...byTurning].sort((one, other) => other.ms - one.ms);
    console.log(`With no compiler here, CUDA was run as the page runs it: ${byTurning.filter(({ right }) => right).length} of ${byTurning.length} answers right. The slowest: ${most.says} ${seconds(most.ms)}.`);
  }
  if (page) {
    const five = [...paged].sort((one, other) => other.ms - one.ms).slice(0, 5).map(({ says, ms }) => `${says} ${seconds(ms)}`);
    console.log(`In the page, by ${page.named()}: ${paged.filter(({ right }) => right).length} of ${paged.length} answers right, all of it in ${seconds(performance.now() - began)}.${five.length ? ` The slowest: ${five.join(', ')}.` : ''}`);
  }
  for (const one of beyond.sort()) console.log(`not run here: ${one}`);
  if (byReader.length || beyond.length) {
    const judged = byReader.filter((one) => one.isJudged).length;
    console.log(`The WGSL was run by a reader of it (scripts/wgsl.mjs), with its threads first to last and last to first, and not on a card: ${byReader.length} programs, ${judged} of them with an answer to hold.`);
  }
  const steps = programs.filter((one) => one.id !== undefined && !one.example).length - worked.length;
  const examples = programs.filter((one) => one.example).length;
  console.log(`${lessons.length} lessons${steps || examples ? `, with ${[steps && `${steps} steps after their first`, examples && `${examples} examples`].filter(Boolean).join(' and ')},` : ''} in ${parts.length} parts, ${wrong.length} wrong${astray.length ? `, ${astray.length === 1 ? 'one name strays' : `${astray.length} names stray`} from the convention (a warning)` : ''}${unrun ? `, ${unrun} not run: nothing here runs their language` : ''}${beyond.length ? `, ${beyond.length} in WGSL not run: more than its reader takes` : ''}. The slowest: ${slowest[1]}, ${Math.round(slowest[0])} ms.`);
  process.exitCode = wrong.length ? 1 : 0;
}

if (process.argv[1]?.endsWith('courses.mjs')) {
  const [way, ...rest] = process.argv.slice(2);
  if (way === 'pack') {
    const [into, ...all] = rest;
    const at = all.indexOf('--apart');
    const [here, apart] = at < 0 ? [all, []] : [all.slice(0, at), all.slice(at + 1)];
    // A course of a package is a workspace of its own, of its name, unless it says which it is in.
    const parts = [...partsIn(here), ...partsIn(apart).map((one) => ({ in: { ...one.workspace }, ...one }))];
    // A part given by an earlier folder is not given again: a package may still have a course that came into the app since.
    const given = new Set();
    const kept = parts.filter(({ workspace, part }) => {
      if (!given.has(part.id)) return given.add(part.id);
      console.error(`courses: ${part.id} of ${workspace.name} is left out: an earlier folder has it already.`);
      return false;
    });
    const folders = [...here, ...apart];
    const { GIVEN } = await import('../src/places.ts');
    let courses;
    try {
      courses = packed(kept, GIVEN, earlierIn(folders));
    } catch (error) {
      // What was packed before stays as it is.
      console.error(`courses: ${error.message}`);
      process.exit(1);
    }
    mkdirSync(join(into, '..'), { recursive: true });
    // A factory comes with a package alone: without one the index says nothing of it.
    const hall = hallIn(apart);
    writeFileSync(into, JSON.stringify({ courses, stands: standsIn(folders), ...(hall ? { hall } : {}) }));
  } else if (way === 'check') {
    const asked = rest.indexOf('--page');
    const [, from] = asked < 0 ? [] : rest.splice(asked, 2);
    const at = rest.indexOf('--only');
    const folders = at < 0 ? rest : rest.slice(0, at);
    stands = standsIn(folders);
    let ready = true;
    if (asked >= 0) {
      try {
        if (!from) throw new Error('--page needs the folder that holds the four files of the page\'s Python: courses.mjs check --page <folder> <folder…>');
        const { filesIn: pythonIn, pythons } = await import('../runners/python/node.mjs');
        page = pythons(pythonIn(from), { seconds: SECONDS });
        // It is started once before any lesson, so that a Python that does not start is said once, and not of every lesson.
        await page.run('');
      } catch (error) {
        console.error(error.message);
        [ready, process.exitCode] = [false, 2];
      }
    }
    if (ready) await check(partsIn(folders), at < 0 ? '' : rest[at + 1]);
  } else if (way === 'weak') {
    const asked = rest.indexOf('--most');
    const [, most] = asked < 0 ? [] : rest.splice(asked, 2);
    const at = rest.indexOf('--only');
    if (asked >= 0 && !(Number(most) >= 1)) {
      console.error('--most needs how many changes of a program are tried: courses.mjs weak <folder…> --most 20');
      process.exitCode = 2;
    } else await (await import('./weak.mjs')).weak(partsIn(at < 0 ? rest : rest.slice(0, at)), at < 0 ? '' : rest[at + 1], { ran, factoriesOf, ...(most ? { most: Number(most) } : {}) });
  } else if (way === 'earlier' && rest.length === 1) {
    const [folder] = rest;
    const now = partsIn([folder]).flatMap(({ part }) => part.lessons).map((one) => one.id);
    const turned = new Set(now.flatMap((id) => placeOf(id) ?? []));
    const wanted = new Set([...now, ...turned]);
    const unread = [];
    const versions = [...(await versionsIn(folder)), ...filesIn([folder]).map((file) => [file, readFileSync(file, 'utf8')])];
    const all = earlierFrom(versions, partOf, (one) => wanted.has(one.id), (_, why) => unread.push(why));
    // The app's own lessons are in no course's file: theirs are read from its modules, beside its own courses alone.
    const { LABS } = await import('../src/labs.ts');
    const { GPU_1, GPU_2 } = await import('../src/course/gpu.ts');
    const own = resolve(folder) === join(import.meta.dirname, '..', 'courses') ? await ownEarlier(new Set([...LABS, ...GPU_1, ...GPU_2].map((one) => one.id)), (why) => unread.push(why)) : null;
    for (const why of unread) console.log(`left out, for it cannot be read: ${why}`);
    const missing = [...turned].filter((id) => !all[id]);
    for (const id of missing) console.log(`not found: no version of ${id} is in the history, so every text of it will count as the person's`);
    console.log(`${Object.keys(all).length} lessons, ${turned.size} of them turned, in ${writeEarlier(folder, all)}`);
    if (own) console.log(`${Object.keys(own).length} of the app's own lessons, in ${writeOwnEarlier(own)}`);
    process.exitCode = missing.length ? 1 : 0;
  } else {
    console.error('courses.mjs pack <index.json> <folder…>, courses.mjs check <folder…> [--only words] [--page folder], courses.mjs weak <folder…> [--only words] [--most n], or courses.mjs earlier <folder>');
    process.exitCode = 2;
  }
}
