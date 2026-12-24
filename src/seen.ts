// What an agent beside the person is told of Moonforge: what is on the screen, as words, and what it may do here. Pure but for
// what it is handed, so that what the agent reads is held by tests.

import { languageNamed } from './program.ts';
import type { Act } from './ask/helper.ts';
import type { Bench } from './bench.ts';
import type { Param } from './engine/recipe.ts';
import { artifactsOf, contentOf, csvOf, taken } from './artifacts.ts';
import type { Way } from './notebook.ts';
import { goesOn, piecesOf, ranAll } from './notebook.ts';
import { diagramWords, figuresIn, simWords, visualsIn, withoutVisuals } from './visuals.ts';
import type { Code } from './tree.ts';
import { explained, MEMORY_FROM, REGISTERS, wordAt } from './riscv.ts';

const numbered = (code: string, marks: ReadonlyMap<number, string>) => code.split('\n').map((line, at) => `${String(at + 1).padStart(2)} ${marks.get(at + 1) ?? ' '} ${line}`).join('\n');
const wrong = (problems: readonly { line: number; says: string }[]) => (problems.length ? `\nMarked as wrong:\n${problems.map((one) => `- line ${one.line}: ${one.says}`).join('\n')}\n` : '');

/** The project as its tree, each line with the id a component is opened by. */
const treeOf = ({ tree, chosen }: Bench): string => {
  const lines = (from: string | null, deep: number): string[] => tree.children(from).flatMap((one) => [`${'  '.repeat(deep)}- ${one.name} (${one.kind}, id ${one.id})${one.id === chosen ? ', open' : ''}`, ...lines(one.id, deep + 1)]);
  return lines(null, 0).join('\n');
};

/** What they look at among the artifacts. A picture cannot be read here; what it was made of can. */
function artifactOf(bench: Bench): string {
  const one = bench.artifact!;
  const content = one.what ? taken(bench, one.what) : contentOf(bench.codeOf(one.id));
  const csv = content && csvOf(content);
  return `## The artifact they look at: ${one.name} (${one.type}, id ${one.id}${one.of && one.of.id !== one.id ? `, of ${one.of.name}` : ''}${one.what ? ', as it is now' : one.type === 'page' ? '' : ', kept from before'})${csv ? `\n\n\`\`\`csv\n${csv.slice(0, 2000)}\`\`\`` : ''}`;
}

/** What a text cell shows besides its words, each in a line: a diagram's links, a simulation's title, what it shows and what it takes,
 *  a figure's caption, a table it has. */
function shownIn(words: string): string[] {
  const visuals = visualsIn(words).map(({ kind, text }) => (kind === 'diagram' ? `a diagram: ${diagramWords(text)} Its text: ${text.replace(/\s*\n\s*/g, '; ')}` : `a simulation that plays in place: ${simWords(text)}`));
  const figures = figuresIn(words).map(({ src, caption }) => `a figure (${src})${caption ? `: ${caption}` : ''}`);
  const tables = (words.match(/^\|.*\|[ \t]*$/gm) ?? []).length ? ['a table, which they may see as a chart'] : [];
  return [...visuals, ...figures, ...tables];
}

/** The notebook as the agent reads it: its pieces in their order, and what came of those it can be told of. */
function notebookOf(bench: Bench): string {
  const { lesson, files } = bench.folder;
  const rest: Way = lesson?.anew ? 'anew' : 'on';
  const pieces = piecesOf(lesson ? bench.codeOf(lesson.id) : '', files.map(({ id, kind, name }) => ({ id, kind: kind as Code, name, text: bench.codeOf(id) })));
  const ran = ranAll(pieces, rest);
  const waiting = bench.waiting;
  const lines = pieces.map((one, at) => {
    // A step that waits for the one above is folded on their page: nothing of its code is told.
    if (one.file && waiting.has(one.file)) return `${at + 1}. ${one.kind} (${one.name}), folded: it begins once the step above is right`;
    const came = ran[at];
    const what = came ? (came.wrong ?? (came.problems.length ? `wrong: ${came.problems.map((each) => `line ${each.line}: ${each.says}`).join(' ')}` : came.registers.map((each) => `${each.name} ${each.was} → ${each.now}`).join(', '))) : '';
    // What a text cell shows is told whole, so that the agent can explain it: a diagram as its links, a simulation as it says it is.
    const shown = one.kind === 'words' ? shownIn(one.text) : [];
    return `${at + 1}. ${one.kind === 'words' ? `words: ${withoutVisuals(one.text).replace(/\s+/g, ' ').trim().slice(0, 60)}${shown.map((each) => `\n   - ${each}`).join('')}` : `${one.kind}${one.file ? ` (${one.name})` : ''}, ${goesOn(one, rest) ? 'goes on from above' : 'begins anew'}${what ? `. ${what}` : ''}`}`;
  });
  return `## They see it as a notebook\n\nThe lesson from top to bottom, its blocks \`asm\`, \`glsl\` and \`rf\` run where they stand, and the folder's files among them.\n\n${lines.join('\n')}`;
}

/** A recipe as the agent reads it: its lines, what each step did, the layers there are now, and everything that may be put in a line. */
function recipeOf({ kitchen, codeOf }: Bench, id: string): string {
  const { steps, done, step, now, commands, none } = kitchen;
  const param = (one: Param) => `${one.name}=${one.of ? one.of.join('|') : one.type === 'scalar' ? `${one.min}…${one.max}` : one.type}`;
  return [
    `## Their recipe (a language of this app's: rocketfactory's engine does each line in turn)\n\n${step ? 'The picture they see is after the line marked >.' : 'Nothing is done yet.'}\n\n\`\`\`rf\n${numbered(codeOf(id), new Map(step ? [[step.line, '>']] : []))}\n\`\`\`\n${wrong(kitchen.problems)}`,
    none ? `The engine is not here: ${none}` : `Step ${kitchen.play.at} of ${done.length}.\n\n| Step | Command | It said | Took, ms | Its picture, ms |\n|---|---|---|---|---|\n${done.map((one, at) => `| ${at + 1} | ${steps[at]?.id} | ${one.said} | ${one.took.toFixed(1)} | ${one.made.toFixed(1)} |`).join('\n')}`,
    ...(now ? [`The picture is ${now.width} by ${now.height}. Its layers, the top one first: ${now.layers.map((one) => `${one.name} (number ${one.id}, ${one.blend}, opacity ${one.opacity}${one.id === now.active ? ', chosen' : ''})`).join('; ')}. ${now.selected ? 'Something is selected.' : 'Nothing is selected.'}`] : []),
    `## What a line may say\n\nA command, then \`name=value\` for whatever is not as usual, with a space between. A stroke (\`paint.…\`) also takes \`path=x,y;x,y\`, with a third number for how hard it is pressed. A # with a space before it begins a remark. Offer changes as a whole recipe in a block marked \`rf\`.\n\n${commands.map((one) => `- \`${[one.id, ...one.params.map(param)].join(' ')}\`: ${one.summary}`).join('\n')}`,
  ].join('\n\n');
}

/** The screen in Markdown: the project, the lesson, the code with the line that runs next, and every number beside it. */
export function screenOf(bench: Bench, { open, chosen, where, projects = '', also = '' }: { open: readonly string[]; chosen: string; where: string; projects?: string; also?: string }): string {
  const { code, assembly, uses, now, before, program } = bench;
  const { lesson } = bench;
  const said = [`# What the person sees in Moonforge\n\n${where}\nThey work on ${code ? `**${code.name}** (\`${code.id}\`)` : 'nothing yet'}.\nOpen panels: ${open.join(', ') || 'none'}.\n\n${treeOf(bench)}`];
  if (projects) said.push(projects);
  if (also) said.push(also);
  if (chosen) said.push(`## What they have selected\n\nA question about "this" is about it.\n\n\`\`\`\n${chosen}\n\`\`\``);
  if (lesson) said.push(`## The lesson beside it: ${bench.tree.titleOf(lesson)}\n\n${bench.codeOf(lesson.id)}`);
  if (open.includes('Notebook')) said.push(notebookOf(bench));
  if (open.includes('Artifacts') && bench.artifact) said.push(artifactOf(bench));
  if (bench.answer) said.push(`The last Check my answer: ${bench.answer.right ? 'right' : 'not yet'}. It said: ${bench.answer.says}`);
  if (!code) return said.join('\n\n');
  if (code.kind === 'shader') {
    said.push(`## Their shader (GLSL; a function \`colour\`, with \`time\` given, and anything else it draws with, such as a size, a line of its own; \`picture(p)\` is the colour at p of what the recipe beside it made, and \`pixel\` how far one of its pixels is from the next)\n\n\`\`\`glsl\n${numbered(bench.codeOf(code.id), new Map())}\n\`\`\`\n${wrong(bench.shaderProblems)}`);
    return said.join('\n\n');
  }
  if (code.kind === 'recipe') return [...said, recipeOf(bench, code.id)].join('\n\n');
  if (code.kind === 'program') {
    const { name, id } = languageNamed(code.name);
    const { came, code: ran } = bench.programs.of(code.id);
    const cut = (text: string) => (text.length > 6000 ? `${text.slice(0, 3000)}\n…\n${text.slice(-3000)}` : text).trimEnd();
    said.push(`## Their program (${name}; run on their computer behind a wall, with no network and only what comes with the language)\n\n\`\`\`${id}\n${numbered(bench.codeOf(code.id), new Map())}\n\`\`\``);
    said.push(came ? `## Its last run${ran === bench.codeOf(code.id) ? '' : ', of the code before they changed it'}\n\n${came.stopped ?? `It ended with ${came.exit} after ${came.ms} ms.`}\n\n\`\`\`\n${cut(came.output)}\n\`\`\`${came.errors.trim() ? `\n\nErrors:\n\n\`\`\`\n${cut(came.errors)}\n\`\`\`` : ''}` : 'They have not run it yet.');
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

/** The pages the agent is shown now, by name and id, as the Ask panel lists them: the lesson open, then its file, each once. */
export const seenPages = (bench: Bench): { name: string; id: string }[] => {
  const pages: { name: string; id: string }[] = [];
  const lesson = bench.lesson;
  if (lesson) pages.push({ name: bench.tree.titleOf(lesson), id: lesson.id });
  if (bench.code && !pages.some((one) => one.id === bench.code!.id)) pages.push({ name: bench.code.name, id: bench.code.id });
  return pages;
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
    says: 'Opens a component of the part that is open, by the id the tree in screen.md gives it; to=next or to=back opens the lesson after or before the one open, as Next lesson does.',
    run: ({ id, to }) => {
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
    says: 'Takes the run to that step, forward or back: 0 is before the first line.',
    run: ({ to }) => {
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
    says: 'Marks a line of the code being worked on and writes a few words by it, until they go on. line=0 takes it away.',
    run: ({ line, says }) => {
      if (!bench.code) return 'There is no code open.';
      const lines = bench.codeOf(bench.code.id).split('\n').length;
      const at = whole(line, 0, lines, 'The line');
      bench.point(at ? { line: at, says: String(says ?? '').slice(0, 120) } : null);
      hands.open(bench.code.kind);
    },
  },
  { name: 'open', takes: 'panel=time', shows: true, says: `Opens a panel: ${hands.panels.map((one) => `${one.id} (${one.title})`).join(', ')}.`, run: ({ panel }) => (hands.panels.some((one) => one.id === panel) ? hands.open(String(panel)) : `There is no panel called ${String(panel)}. There are ${hands.panels.map((one) => one.id).join(', ')}.`) },
];
