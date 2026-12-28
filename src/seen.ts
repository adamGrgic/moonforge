// What an agent beside the person is told of Moonforge: what is on the screen, as words, and what it may do here. Pure but for
// what it is handed, so that what the agent reads is held by tests.

import { languageNamed } from './program.ts';
import type { Act } from './ask/helper.ts';
import { STANDS_IN } from './lessons.ts';
import { beforeSaid } from './before.ts';
import type { Bench } from './bench.ts';
import { saidOf } from './bench.ts';
import type { Param } from './engine/recipe.ts';
import { artifactsOf, contentOf, csvOf, taken } from './artifacts.ts';
import type { Piece, Ran } from './notebook.ts';
import { bare, cellsOf, goesOn, PAGE_WAY, ranAll } from './notebook.ts';
import { diagramWords, figuresIn, learnIn, simWords, visualsIn, withoutVisuals } from './visuals.ts';
import { asData } from './hall/file.ts';
import { titleOf } from './names.ts';
import { type Dock, groupOf } from '../../moonglass/src/core/dock.ts';
import { isBlank, isPageTab, pagesOf } from './page.ts';
import { aloneIn } from './projectlines.ts';
import { ANSWER_AGAIN } from './steps.ts';
import type { Code, Component } from './tree.ts';
import { labNamed } from './tree.ts';
import { explained, MEMORY_FROM, REGISTERS, wordAt } from './riscv.ts';

const numbered = (code: string, marks: ReadonlyMap<number, string>) => code.split('\n').map((line, at) => `${String(at + 1).padStart(2)} ${marks.get(at + 1) ?? ' '} ${line}`).join('\n');
const wrong = (problems: readonly { line: number; says: string }[]) => (problems.length ? `\nMarked as wrong:\n${problems.map((one) => `- line ${one.line}: ${one.says}`).join('\n')}\n` : '');

/** The project as its tree, each line with the id a component is opened by. */
const treeOf = ({ tree, chosen, lessonAt }: Bench): string => {
  const again = tree.toAnswerAgain;
  const lines = (from: string | null, deep: number): string[] => tree.children(from).flatMap((one) => [`${'  '.repeat(deep)}- ${one.name} (${one.kind}, id ${one.id})${one.id === chosen ? ', open' : ''}${beforeSaid(tree, one, lessonAt)}${again.has(one.id) ? `. ${ANSWER_AGAIN}` : ''}`,...lines(one.id, deep + 1)]);
  return lines(null, 0).join('\n');
};

/** What they look at among the artifacts. A picture cannot be read here; what it was made of can. */
function artifactOf(bench: Bench): string {
  const one = bench.artifact!;
  const content = one.what ? taken(bench, one.what) : contentOf(bench.codeOf(one.id));
  const csv = content && csvOf(content);
  return `## The artifact they look at: ${one.name} (${one.type}, id ${one.id}${one.of && one.of.id !== one.id ? `, of ${one.of.name}` : ''}${one.what ? ', as it is now' : one.type === 'page' ? '' : ', kept from before'})${csv ? `\n\n\`\`\`csv\n${csv.slice(0, 2000)}\`\`\`` : ''}`;
}

/** The diagrams and simulations a text cell draws, each as what it shows: a diagram by its links, a simulation as it says it is; then the
 *  lessons it leans on, by their names, and what the factory's names in braces stand for: the page shows those, and the text has the braces. */
const drawnIn = (words: string, bench: Bench): string[] => {
  const leans = learnIn(words).flatMap((id) => (labNamed(id) ? [`${titleOf(labNamed(id)!.title)} (its lesson's id ${id})`] : []));
  const names = bench.namesIn(words, bench.folder.lesson).map(([brace, name]) => `{${brace}} as ${asData(name)}`);
  return [
    ...visualsIn(words).map(({ kind, text }) => (kind === 'diagram' ? `a diagram: ${diagramWords(text)} Its text: ${text.replace(/\s*\n\s*/g, '; ')}` : `a simulation that plays in place: ${simWords(text)}`)),
    ...(leans.length ? [`the lessons it leans on, as links: ${leans.join('; ')}`] : []),
    ...(names.length ? [`the factory's own names, where the text has braces: ${names.join(', ')}`] : []),
  ];
};

/** What a text cell shows besides its words, each in a line: a diagram's links, a simulation's title, what it shows and what it takes,
 *  a figure's caption, a table it has. */
function shownIn(words: string, bench: Bench): string[] {
  const visuals = drawnIn(words, bench);
  const figures = figuresIn(words).map(({ src, caption }) => `a figure (${src})${caption ? `: ${caption}` : ''}`);
  const tables = (words.match(/^\|.*\|[ \t]*$/gm) ?? []).length ? ['a table, which they may see as a chart'] : [];
  return [...visuals, ...figures, ...tables];
}

/** The cells of the lesson that is open, as the notebook draws and runs them: a way a lesson was turned to before decision 0035 is not
 *  applied, as the page does not apply it. */
export function cellsIn(bench: Bench): Piece[] {
  const { lesson, files } = bench.folder;
  return cellsOf(lesson ? bench.codeOf(lesson.id) : '', lesson ? bench.tree.came(lesson.id) : '', files.map(({ id, kind, name }) => ({ id, kind: kind as Code, name, text: bench.codeOf(id) })));
}

/** The notebook as the agent reads it: its pieces in their order, and what came of those it can be told of. */
function notebookOf(bench: Bench, isBehind: boolean): string {
  const rest = PAGE_WAY;
  const pieces = cellsIn(bench);
  const ran = ranAll(pieces, rest);
  const waiting = bench.waiting;
  const lines = pieces.map((one, at) => {
    // A step that waits for the one above is folded on their page: nothing of its code is told.
    if (one.file && waiting.has(one.file)) return `${at + 1}. ${one.kind} (${one.name}), folded: it begins once the step above is right`;
    const came = ran[at];
    const what = came ? (came.wrong ?? (came.problems.length ? `wrong: ${came.problems.map((each) => `line ${each.line}: ${each.says}`).join(' ')}` : came.registers.map((each) => `${each.name} ${each.was} → ${each.now}`).join(', '))) : '';
    // What a text cell shows is told whole, so that the agent can explain it: a diagram as its links, a simulation as it says it is.
    const shown = one.kind === 'words' ? shownIn(one.text, bench) : [];
    return `${at + 1}. ${one.kind === 'words' ? `words: ${withoutVisuals(one.text).replace(/\s+/g, ' ').trim().slice(0, 60)}${shown.map((each) => `\n   - ${each}`).join('')}` : `${one.kind}${one.file ? ` (${one.name})` : ''}, ${goesOn(one, rest) ? 'goes on from above' : 'begins anew'}${what ? `. ${what}` : ''}`}`;
  });
  return `## ${isBehind ? 'It is a notebook, behind what they see now' : 'They see it as a notebook'}\n\nThe lesson from top to bottom, its blocks \`asm\`, \`glsl\` and \`rf\` run where they stand, and the folder's files among them.\n\n${lines.join('\n')}`;
}

/** The lesson as the page draws it, told by the notebook each time it is drawn (`PageFocus.page`): what the agent is told of a run and
 *  what it steps, points at and focuses are this, and not the panels' run, which nobody sees while the page is shown. */
export interface OnPage {
  /** Its cells from top to bottom, as the page runs them (cellsOf), and what came of each piece of assembly. */
  pieces: readonly Piece[];
  ran: readonly (Ran | null)[];
  /** The cell in focus, by its place among them; null where the lesson has no code. */
  focused: number | null;
  /** The step a piece of assembly is stepped to on the page; null where nobody has stepped it since it was written. */
  stepOf: (at: number) => number | null;
  /** The line marked in a cell with a few words, where one is shown. */
  marked: { at: number; line: number; says: string } | null;
  /** Puts a cell in focus and brings it into sight. */
  focus: (at: number) => void;
  /** Takes the run of a piece of assembly on the page to a step. */
  seek: (at: number, to: number) => void;
  /** Marks a line of a cell with a few words, until its code or its step is another; null takes it away. */
  point: (at: number, mark: { line: number; says: string } | null) => void;
}

const KINDS: Readonly<Record<Code, string>> = { assembly: 'assembly', shader: 'a shader', recipe: 'a recipe', program: 'a program' };
/** Where a program of this name runs and what it has there, for the agent that writes one. */
const runsWhere = (bench: Bench, name: string): string => (bench.programs.isHere(name) ? `run in the page, ${bench.programs.standsFor(name) ? `${bench.programs.standsFor(name)}, ` : ''}with only what comes with the language: no network, no files, and nothing of their computer` : 'run on their computer behind a wall, with no network and only what comes with the language');
/** Said of a program that runs, before what the last run gave, so that the one is not read as the other. */
const RUNS_NOW = 'It is running now, and what this run gives is not here yet.';
const ABOUT: Readonly<Record<Exclude<Code, 'program'>, string>> = {
  assembly: 'RISC-V, 32 bits; a simulated processor with memory from 1000 to 1999',
  shader: 'GLSL; a function `colour`, with `time` given, and anything else it draws with, such as a size, a line of its own; `picture(p)` is the colour at p of what the cell above it made, and `pixel` how far one of its pixels is from the next',
  recipe: 'a language of this app’s: rocketfactory’s engine does each line in turn',
};
const FENCED: Readonly<Record<Exclude<Code, 'program'>, string>> = { assembly: 'asm', shader: 'glsl', recipe: 'rf' };
/** What a cell is called where it is spoken of: its file's name, or its kind. */
const cellName = (piece: Piece): string => (piece.file ? `${piece.name} (${piece.kind}, id ${piece.file})` : `a block of ${piece.kind}`);

/** How many hints of a file are open and the words of those, which they have read: of one that is not open, only that there is one. Nothing
 *  where it has none. */
function hintsSaid(bench: Bench, file: string): string[] {
  const { open, of } = bench.hintsOf(file);
  return of ? [[`Hints opened: ${open.length} of ${of}.`, ...(open.length ? [open.map((one, at) => `${at + 1}. ${one}`).join('\n')] : [])].join('\n\n')] : [];
}

/** A piece of assembly as it stands on the page: nothing until it is stepped, and then that step, its next line and its registers. */
function standsOnPage(bench: Bench, page: OnPage, at: number): { next: number; said: string } {
  const piece = page.pieces[at]!;
  const ran = page.ran[at];
  if (!ran) return { next: 0, said: '' };
  if (ran.problems.length) return { next: 0, said: `${wrong(ran.problems).trim()}\n\nIt cannot be run until what is wrong is mended.` };
  if (ran.wrong && !ran.states.length) return { next: 0, said: ran.wrong };
  const step = page.stepOf(at);
  const now = step === null ? undefined : ran.states[step];
  if (!ran.program || !now) return { next: 0, said: ran.states.length ? 'It has not been run on the page since it was written: nothing is shown under it, and no line is marked.' : 'There is nothing in it to run.' };
  const before = ran.states[step! - 1];
  const lab = piece.file ? bench.tree.labOf(bench.tree.get(piece.file)) : null;
  const uses: Readonly<Record<string, string>> = lab?.kind === 'assembly' ? lab.uses : {};
  const k =(name: string) => (REGISTERS as readonly string[]).indexOf(name);
  const next = now.stopped === null ? (ran.program.instructions[now.pc / 4]?.line ?? 0) : 0;
  const lines = [
    `Step ${step} of ${ran.states.length - 1}, as the page shows it. ${now.stopped === null ? 'The next step' : 'It has stopped'}: ${explained(ran.program, now)}`,
    ran.registers.length ? `| Register | For | Before this step | Now |\n|---|---|---|---|\n${ran.registers.map(({ name }) => `| ${name} | ${uses[name] ?? ''} | ${before ? before.registers[k(name)] : ''} | ${now.registers[k(name)]} |`).join('\n')}` : 'It writes no register.',
  ];
  if (ran.memory.length) lines.push(`The memory it changes, four bytes each, at this step: ${ran.memory.map(({ address }) => `${address}: ${wordAt(now.memory, address)}`).join(', ')}.${ran.program.named.size ? ` ${[...ran.program.named].map(([name, place]) => `\`${name}\` is ${place}`).join(', ')}.` : ''}`);
  return { next, said: lines.join('\n\n') };
}

/** What the agent is told of a lesson to read (docs/decisions/0047). */
const READ_SAID = 'It is a lesson to read and to play with: it has no code, no exercise and nothing to check. Make no exercise of it unless they ask for one. It is done once they go on from it, by the button at its foot or Next lesson.';

/** The lesson on the page: its cells by number, the one in focus marked, each with its words or code once, and each run as it stands on
 *  the screen. */
function pageOf(bench: Bench, page: OnPage): string {
  const { lesson, folder } = bench.folder;
  const { pieces, focused, marked } = page;
  const waiting = bench.waiting;
  const cells = pieces.map((piece, at) => {
    const n = at + 1;
    if (piece.kind === 'words') {
      // Its words are told whole, once; what it draws is told as well, as it is not plain in its text.
      const shown = drawnIn(piece.text, bench);
      return `### Cell ${n}: words\n\n${piece.text}${shown.length ? `\n\nWhat it shows:\n${shown.map((each) => `- ${each}`).join('\n')}` : ''}`;
    }
    const head = `### Cell ${n}: ${cellName(piece)}${at === focused ? ', in focus' : ''}${goesOn(piece, PAGE_WAY) ? '' : ', begins anew'}`;
    const again = piece.file && bench.tree.toAnswerAgain.has(piece.file) ? [`The page says of this step: ${ANSWER_AGAIN}`] : [];
    if (piece.file && waiting.has(piece.file)) return [`${head}, folded`, ...again, 'It begins once the step above is right. Its code is not shown to them yet.'].join('\n\n');
    const stands = piece.kind === 'assembly' ? standsOnPage(bench, page, at) : { next: 0, said: '' };
    const marks = new Map<number, string>([[stands.next, '>']]);
    if (marked?.at === at) marks.set(marked.line, '*');
    const lang = piece.kind === 'program' ? languageNamed(piece.name) : null;
    const about = at === focused ? ` (${lang ? `${lang.name}; ${runsWhere(bench, piece.name)}` : ABOUT[piece.kind as Exclude<Code, 'program'>]})` : '';
    const said = [
      `${head}\n\nIts code${about}.${stands.next ? ' The line marked > runs next.' : ''}${marked?.at === at ? ` The line marked * is the one you pointed at: ${marked.says}` : ''}\n\n\`\`\`${lang ? lang.id : FENCED[piece.kind as Exclude<Code, 'program'>]}\n${numbered(bare(piece.text), marks)}\n\`\`\``,
    ];
    said.push(...again);
    if (stands.said) said.push(stands.said);
    if (piece.kind === 'shader' && piece.file && piece.file === bench.shader?.id) said.push(wrong(bench.shaderProblems).trim());
    if (piece.kind === 'recipe') said.push('The picture under it is after its last line.');
    if (piece.kind === 'program' && piece.file) {
      const { came, code: ran, busy } = bench.programs.of(piece.file);
      const cut = (text: string) => (text.length > 6000 ? `${text.slice(0, 3000)}\n…\n${text.slice(-3000)}` : text).trimEnd();
      if (busy) said.push(RUNS_NOW);
      if (came || !busy) said.push(came ? `Its last run${ran === bench.codeOf(piece.file) ? '' : ', of the code before they changed it'}: ${came.stopped ?? `it ended with ${came.exit} after ${came.ms} ms.`}\n\n\`\`\`\n${cut(came.output)}\n\`\`\`${came.errors.trim() ? `\n\nErrors:\n\n\`\`\`\n${cut(came.errors)}\n\`\`\`` : ''}` : 'They have not run it yet.');
    }
    if (piece.file) said.push(...hintsSaid(bench, piece.file));
    return said.filter(Boolean).join('\n\n');
  });
  const into = bench.toRead ? READ_SAID : focused === null ? `No cell is in focus: ${lesson ? 'the lesson has no code' : 'there is no code here'}.` : `Cell ${focused + 1} is in focus: Run, Check my answer and the keys are about it, and act=step and act=point work in it. act=go piece=N puts another in focus.`;
  const title = lesson ? `${bench.tree.titleOf(lesson)} (id ${lesson.id})` : (folder?.name ?? pieces.find((one) => one.file)?.name ?? 'nothing yet');
  const recipe = pieces.some((one) => one.kind === 'recipe') && !bench.kitchen.none ? [`## What a line of a recipe may say\n\n${commandsOf(bench)}`] : [];
  const anew = pieces.some((one) => one.kind !== 'words' && !goesOn(one, PAGE_WAY)) ? ', but one that begins anew' : '';
  return [`## ${lesson ? 'The lesson on their page' : 'On their page, with no lesson open'}: ${title}\n\nIt is one page, its cells from top to bottom, numbered here as they stand. A cell of code runs when they run it, and goes on from the cells above it${anew}. ${into}`, ...cells, ...recipe].join('\n\n');
}

/** Everything that may be put in a line of a recipe, and how. */
function commandsOf({ kitchen: { commands } }: Bench): string {
  const param = (one: Param) => `${one.name}=${one.of ? one.of.join('|') : one.type === 'scalar' ? `${one.min}…${one.max}` : one.type}`;
  return `A command, then \`name=value\` for whatever is not as usual, with a space between. A stroke (\`paint.…\`) also takes \`path=x,y;x,y\`, with a third number for how hard it is pressed. A # with a space before it begins a remark. Offer changes as a whole recipe in a block marked \`rf\`.\n\n${commands.map((one) => `- \`${[one.id, ...one.params.map(param)].join(' ')}\`: ${one.summary}`).join('\n')}`;
}

/** A recipe as the agent reads it: its lines, what each step did, the layers there are now, and everything that may be put in a line. */
function recipeOf(bench: Bench, id: string): string {
  const { kitchen, codeOf } = bench;
  const { steps, done, step, now, none } = kitchen;
  return [
    `## Their recipe (a language of this app's: rocketfactory's engine does each line in turn)\n\n${step ? 'The picture they see is after the line marked >.' : 'Nothing is done yet.'}\n\n\`\`\`rf\n${numbered(codeOf(id), new Map(step ? [[step.line, '>']] : []))}\n\`\`\`\n${wrong(kitchen.problems)}`,
    none ? `The engine is not here: ${none}` : `Step ${kitchen.play.at} of ${done.length}.\n\n| Step | Command | It said | Took, ms | Its picture, ms |\n|---|---|---|---|---|\n${done.map((one, at) => `| ${at + 1} | ${steps[at]?.id} | ${one.said} | ${one.took.toFixed(1)} | ${one.made.toFixed(1)} |`).join('\n')}`,
    ...(now ? [`The picture is ${now.width} by ${now.height}. Its layers, the top one first: ${now.layers.map((one) => `${one.name} (number ${one.id}, ${one.blend}, opacity ${one.opacity}${one.id === now.active ? ', chosen' : ''})`).join('; ')}. ${now.selected ? 'Something is selected.' : 'Nothing is selected.'}`] : []),
    `## What a line may say\n\n${commandsOf(bench)}`,
  ].join('\n\n');
}

/** The panels in sight that may show something by itself, a simulation or a kept output: the one in front among the page's tabs, over the
 *  lesson, null with the panels chosen in View; and those beside it, or among those panels, each in front where it stands. */
export interface InSight {
  front: string | null;
  beside: readonly string[];
}
export function sightOf(state: Dock, paged: boolean): InSight {
  const front = paged ? (pagesOf(state)?.active ?? null) : null;
  return { front, beside: ['made', 'artifacts'].filter((one) => one !== front && groupOf(state.root, one)?.active === one) };
}
/** Whether the lesson that is open is in sight, with its checks and its hints: a tab of the page that shows one is in front, or the Lesson
 *  panel is. `blank` says whether a tab opened by + holds none yet. With the panels chosen in View it is not asked: they lie as the person
 *  laid them. */
export function lessonInSight(state: Dock, paged: boolean, blank: (tab: string) => boolean): boolean {
  if (!paged) return true;
  const front = pagesOf(state)?.active ?? null;
  return (isPageTab(front) && !(isBlank(front) && blank(front!))) || groupOf(state.root, 'lesson')?.active === 'lesson';
}
/** What the panels beside show by themselves (`aloneIn`, as the index's own line of what is in front goes by), each once. */
const alongside = (bench: Bench, { front, beside }: InSight): Component[] => {
  const ahead = aloneIn(bench, front)?.id;
  return beside.map((one) => aloneIn(bench, one)).filter((one, at, all): one is Component => !!one && one.id !== ahead && all.findIndex((each) => each?.id === one.id) === at);
};
const aloneNamed = (one: Component): string => `the ${one.kind === 'simulation' ? 'simulation' : 'kept output'} ${one.name} (id ${one.id})`;

/** What is in front on the page where that is no lesson and no code, `panel` being the one in front among its tabs: a simulation, a kept
 *  output, or nothing, as in a tab opened by + that holds no lesson yet (`blank`). Null for anything else. */
export function aheadSaid(bench: Bench, panel: string | null, blank: (tab: string) => boolean): string | null {
  const one = aloneIn(bench, panel);
  if (one) return `They look at ${aloneNamed(one)}, in a tab of its own: no lesson is in sight`;
  return (panel && isBlank(panel) && blank(panel)) || panel === 'made' || (panel === 'artifacts' && !bench.artifact) ? 'They work on nothing yet: the tab in front is empty, and no lesson is in sight' : null;
}
/** A simulation or a kept output in sight beside what they work on; empty where there is none. */
export const besideSaid = (bench: Bench, sight: InSight): string => {
  const all = alongside(bench, sight);
  return all.length ? `Beside it they see ${all.map(aloneNamed).join(' and ')}.` : '';
};
/** The simulation that is open, which is the one that plays, and whether it is in sight; null where none is. */
export function simulationNow(bench: Bench, sight: InSight): { name: string; id: string; seen: boolean } | null {
  const one = bench.simulation;
  return one && { name: one.name, id: one.id, seen: [sight.front, ...sight.beside].some((panel) => aloneIn(bench, panel)?.id === one.id) };
}

/** The screen in Markdown: the project, the lesson, the code with the line that runs next, and every number beside it. `page` is the
 *  lesson as the page draws it, where it is drawn: the screen then tells it, and nothing of the panels' run. `ahead` is what is in front of
 *  the lesson instead (`aheadSaid`): the lesson and the file are then told as what is open behind it. `beside` is what is seen with them
 *  (`besideSaid`). */
export function screenOf(bench: Bench, { open, chosen, where, projects = '', also = '', page: drawn = null, ahead = null, beside = '' }: { open: readonly string[]; chosen: string; where: string; projects?: string; also?: string; page?: OnPage | null; ahead?: string | null; beside?: string }): string {
  const { code, assembly, uses, now, before, program } = bench;
  const { lesson } = bench;
  const page = ahead ? null : drawn;
  const inFocus = page && page.focused !== null ? page.pieces[page.focused] : null;
  const working = page ? `${bench.folder.lesson ? 'the lesson on one page' : 'a page with no lesson open'}, ${inFocus ? `with cell ${page.focused! + 1}, ${cellName(inFocus)}, in focus` : 'which has no code'}` : code ? `**${code.name}** (\`${code.id}\`)` : 'nothing yet';
  const said = [`# What the person sees in Moonforge\n\n${where}\n${ahead ?? `They work on ${working}`}.${beside && ` ${beside}`}\nOpen panels: ${open.join(', ') || 'none'}.\n\n${treeOf(bench)}`];
  if (projects) said.push(projects);
  if (also) said.push(also);
  if (chosen) said.push(`## What they have selected\n\nA question about "this" is about it.\n\n\`\`\`\n${chosen}\n\`\`\``);
  if (lesson || code) said.push(STANDS_IN);
  if (page) {
    // The lesson is told once, as its cells, with each run as it stands on the page.
    said.push(pageOf(bench, page));
    if (open.includes('Artifacts') && bench.artifact) said.push(artifactOf(bench));
    if (bench.answer && !bench.toRead) said.push(`The last Check my answer: ${bench.answer.right ? 'right' : 'not yet'}. It said: ${saidOf(bench.answer)}`);
    return said.join('\n\n');
  }
  if (lesson) said.push(`## ${ahead ? 'The lesson open behind it, which they do not see now' : 'The lesson beside it'}: ${bench.tree.titleOf(lesson)}\n\n${bench.toRead ? `${READ_SAID}\n\n` : ''}${bench.codeOf(lesson.id)}`);
  if (open.includes('Notebook')) said.push(notebookOf(bench, !!ahead));
  if (open.includes('Artifacts') && bench.artifact) said.push(artifactOf(bench));
  if (bench.answer && !bench.toRead) said.push(`The last Check my answer: ${bench.answer.right ? 'right' : 'not yet'}. It said: ${saidOf(bench.answer)}`);
  if (!code) return said.join('\n\n');
  if (ahead) said.push(`## The file open behind it, which they do not see now: ${code.name} (${code.kind}, id ${code.id})`);
  said.push(...hintsSaid(bench, code.id));
  if (code.kind === 'shader') {
    said.push(`## Their shader (GLSL; a function \`colour\`, with \`time\` given, and anything else it draws with, such as a size, a line of its own; \`picture(p)\` is the colour at p of what the recipe beside it made, and \`pixel\` how far one of its pixels is from the next)\n\n\`\`\`glsl\n${numbered(bench.codeOf(code.id), new Map())}\n\`\`\`\n${wrong(bench.shaderProblems)}`);
    return said.join('\n\n');
  }
  if (code.kind === 'recipe') return [...said, recipeOf(bench, code.id)].join('\n\n');
  if (code.kind === 'program') {
    const { name, id } = languageNamed(code.name);
    const { came, code: ran, busy } = bench.programs.of(code.id);
    const cut = (text: string) => (text.length > 6000 ? `${text.slice(0, 3000)}\n…\n${text.slice(-3000)}` : text).trimEnd();
    said.push(`## Their program (${name}; ${runsWhere(bench, code.name)})\n\n\`\`\`${id}\n${numbered(bench.codeOf(code.id), new Map())}\n\`\`\``);
    if (busy) said.push(RUNS_NOW);
    if (came || !busy) said.push(came ? `## Its last run${ran === bench.codeOf(code.id) ? '' : ', of the code before they changed it'}\n\n${came.stopped ?? `It ended with ${came.exit} after ${came.ms} ms.`}\n\n\`\`\`\n${cut(came.output)}\n\`\`\`${came.errors.trim() ? `\n\nErrors:\n\n\`\`\`\n${cut(came.errors)}\n\`\`\`` : ''}` : 'They have not run it yet.');
    return said.join('\n\n');
  }
  const next = program && now && now.stopped === null ? program.instructions[now.pc / 4]!.line : 0;
  said.push(`## Their code (RISC-V, 32 bits; a simulated processor with memory from 1000 to 1999)\n\n${next ? 'The line marked > runs next.' : 'Nothing runs next.'}\n\n\`\`\`asm\n${numbered(bench.codeOf((assembly ?? code).id), new Map([[next, '>']]))}\n\`\`\`\n${wrong(bench.problems)}`);
  if (!now || !program) {
    said.push('It cannot be run until what is wrong is mended.');
    return said.join('\n\n');
  }
  said.push(`## The run\n\nStep ${bench.at} of ${bench.steps}. ${now.stopped === null ? 'The next step' : 'It has stopped'}: ${explained(program, now)}`);
  const used = new Set(program.instructions.flatMap((one) => [one.rd, one.rs1, one.rs2]));
  said.push(
    `| Register | For | Before the last step | Now |\n|---|---|---|---|\n${REGISTERS.map((name, at) => ({ name, at }))
      .filter(({ at }) => at && used.has(at))
      .map(({ name, at }) => `| ${name} | ${uses[name] ?? ''} | ${before?.registers[at] ?? ''} | ${now.registers[at]} |`)
      .join('\n')}`,
  );
  if (program.named.size) {
    const words = Array.from({ length: 12 }, (_, k) => MEMORY_FROM + k * 4).filter((at) => wordAt(now.memory, at) || wordAt(program.data, at));
    said.push(`Memory, four bytes each: ${words.map((at) => `${at}: ${wordAt(now.memory, at)}`).join(', ')}. ${[...program.named].map(([name, at]) => `\`${name}\` is ${at}`).join(', ')}.`);
  }
  return said.join('\n\n');
}

/** The same in a few words, for the person: what it is shown of them. */
/** What it is shown, in a few words: the file or lesson it names, which the person is taken to by pressing it, and the rest of the line. */
export const seenParts = (bench: Bench, chosen: string): { name: string | null; id: string | null; rest: string[] } => ({
  name: bench.code?.name ?? null,
  id: bench.code?.id ?? null,
  rest: [...(bench.code?.kind === 'assembly' && bench.program ? [`step ${bench.at} of ${bench.steps}`] : bench.code?.kind === 'recipe' ? [`step ${bench.kitchen.play.at} of ${bench.kitchen.done.length}`] : []), ...(chosen ? [`“${chosen.replace(/\s+/g, ' ').trim().slice(0, 24)}${chosen.trim().length > 24 ? '…' : ''}”`] : [])],
});

/** The pages the agent is shown now, by name and id, as the Ask panel lists them: a simulation or a kept output in front of the lesson, the
 *  lesson open, its file, then such a one in sight beside them, each once. */
export const seenPages = (bench: Bench, sight: InSight = { front: null, beside: [] }): { name: string; id: string }[] => {
  const { lesson, code } = bench;
  const all = [aloneIn(bench, sight.front), lesson && { name: bench.tree.titleOf(lesson), id: lesson.id }, code, ...alongside(bench, sight)];
  return all.flatMap((one, at) => (one && all.findIndex((each) => each?.id === one.id) === at ? [{ name: one.name, id: one.id }] : []));
};

export const seenIn = (bench: Bench, chosen: string): string => {
  const { name, rest } = seenParts(bench, chosen);
  return [name ?? 'nothing yet', ...rest].join(' · ');
};

export interface Hands {
  open: (panel: string) => void;
  /** Opens a component of the project. */
  go: (id: string) => void;
  panels: readonly { id: string; title: string }[];
  /** The lesson as the page draws it, where it is drawn; none with the panels chosen in View. */
  page?: () => OnPage | null;
}

/** The cell in focus on the page, where it is one of code that is shown to them; else a sentence that says why there is none. */
function cellInFocus(bench: Bench, page: OnPage): { at: number; piece: Piece } | string {
  const at = page.focused;
  if (at === null) return 'The lesson on their page has no cell of code.';
  const piece = page.pieces[at]!;
  if (piece.file && bench.waiting.has(piece.file)) return `Cell ${at + 1}, in focus, begins once the step above it is right, and its code is not shown to them yet.`;
  return { at, piece };
}

const whole = (given: unknown, least: number, most: number, what: string): number => {
  const n = Number(given);
  if (!Number.isInteger(n) || n < least || n > most) throw new Error(`${what} is a whole number from ${least} to ${most}, and not ${String(given)}.`);
  return n;
};

/** What the agent may show here. None of it changes what the person wrote. */
export const actsOn = (bench: Bench, hands: Hands): Act[] => [
  {
    name: 'go',
    takes: 'id=loop',
    shows: true,
    says: 'Opens a component of the part that is open, by the id the tree in screen.md gives it; to=next or to=back opens the lesson after or before the one open, as Next lesson does; piece=N puts cell N of the lesson on their page in focus, by the number screen.md gives it.',
    run: ({ id, to, piece }) => {
      if (piece !== undefined) {
        const page = hands.page?.();
        if (!page) return 'piece=N is a cell of the lesson on their page, and no page is shown: they chose the panels in View. Open a file by its id instead (act=go id=…).';
        const code = page.pieces.flatMap((one, at) => (one.kind === 'words' ? [] : [at + 1]));
        if (!code.length) return 'The lesson on their page has no cell of code to put in focus.';
        const n = whole(piece, 1, page.pieces.length, 'The cell');
        const one = page.pieces[n - 1]!;
        if (one.kind === 'words') return `Cell ${n} is words, and only a cell of code is put in focus. The cells of code are ${code.join(', ')}.`;
        page.focus(n - 1);
        return { done: `Cell ${n} is in focus: ${one.file ? one.name : 'a block'}, ${KINDS[one.kind]}.` };
      }
      if (to !== undefined) {
        if (to !== 'next' && to !== 'back') return `It goes to=next or to=back, and not ${String(to)}.`;
        const was = bench.lesson?.id;
        bench.go(to === 'next' ? 1 : -1);
        if (bench.lesson?.id === was) return `There is no lesson ${to === 'next' ? 'after' : 'before'} this one.`;
        return void (bench.chosen && hands.go(bench.chosen));
      }
      const one = bench.tree.get(String(id));
      if (!one) return `There is nothing in this part with the id ${String(id)}.`;
      if (one.kind === 'folder') return `${one.name} is a folder. Open something in it.`;
      hands.go(one.id);
    },
  },
  { name: 'see', takes: 'id=loop:time', shows: true, says: 'Shows an artifact: an output of a file, by the file\'s id and registers, time, steps or picture; or one that was kept, by its own id.', run: ({ id }) => { const one = artifactsOf(bench).find((each) => each.id === String(id)); if (!one) return `There is no artifact ${String(id)}. There are ${artifactsOf(bench).map((each) => each.id).join(', ')}.`; bench.see(one.id); hands.open('artifacts'); } },
  {
    name: 'step',
    takes: 'to=9',
    shows: true,
    says: 'Takes the run to that step, forward or back: 0 is before the first line. On their page it is the run of the cell in focus, where they see it.',
    run: ({ to }) => {
      const page = hands.page?.();
      if (page) {
        // On the page the cell in focus is stepped where it stands, and no tab is opened over the lesson.
        const cell = cellInFocus(bench, page);
        if (typeof cell === 'string') return cell;
        const ran = page.ran[cell.at];
        if (cell.piece.kind !== 'assembly' || !ran) return `Cell ${cell.at + 1}, in focus, is ${KINDS[cell.piece.kind as Code]}, and only assembly is stepped on their page. Put a cell of assembly in focus first (act=go piece=N).`;
        if (!ran.states.length) return ran.problems.length || ran.wrong ? 'It cannot be run until what is wrong in it is mended.' : 'There is nothing in it to run yet.';
        return void page.seek(cell.at, whole(to, 0, ran.states.length - 1, 'The step'));
      }
      const run = bench.run.timeline!;
      if (!run.to()) return 'It cannot be run until what is wrong in it is mended.';
      run.seek(whole(to, 0, run.to(), 'The step'), true);
      hands.open(bench.code?.kind === 'recipe' ? 'recipe' : 'assembly');
    },
  },
  {
    name: 'point',
    takes: 'line=4 says="the sum grows here"',
    shows: true,
    says: 'Marks a line of the code being worked on and writes a few words by it, until they go on. line=0 takes it away. On their page it is a line of the cell in focus, marked where it stands.',
    run: ({ line, says }) => {
      const page = hands.page?.();
      if (page) {
        const cell = cellInFocus(bench, page);
        if (typeof cell === 'string') return cell;
        const at = whole(line, 0, bare(cell.piece.text).split('\n').length, 'The line');
        return void page.point(cell.at, at ? { line: at, says: String(says ?? '').slice(0, 120) } : null);
      }
      if (!bench.code) return 'There is no code open.';
      const lines = bench.codeOf(bench.code.id).split('\n').length;
      const at = whole(line, 0, lines, 'The line');
      bench.point(at ? { line: at, says: String(says ?? '').slice(0, 120) } : null);
      hands.open(bench.code.kind);
    },
  },
  { name: 'open', takes: 'panel=time', shows: true, says: `Opens a panel: ${hands.panels.map((one) => `${one.id} (${one.title})`).join(', ')}.`, run: ({ panel }) => (hands.panels.some((one) => one.id === panel) ? hands.open(String(panel)) : `There is no panel called ${String(panel)}. There are ${hands.panels.map((one) => one.id).join(', ')}.`) },
];
