// What an agent beside the person is told of Moonforge: what is on the screen, as words, and what it may do here. Pure but for
// what it is handed, so that what the agent reads is held by tests.

import type { Act } from './ask/helper.ts';
import type { Bench } from './bench.ts';
import { LABS } from './labs.ts';
import { explained, MEMORY_FROM, REGISTERS, wordAt } from './riscv.ts';

const numbered = (code: string, marks: ReadonlyMap<number, string>) => code.split('\n').map((line, at) => `${String(at + 1).padStart(2)} ${marks.get(at + 1) ?? ' '} ${line}`).join('\n');
const wrong = (problems: readonly { line: number; says: string }[]) => (problems.length ? `\nMarked as wrong:\n${problems.map((one) => `- line ${one.line}: ${one.says}`).join('\n')}\n` : '');

/** The screen in Markdown: the lab, the lesson, the code with the line that runs next, and every number beside it. */
export function screenOf(bench: Bench, { open, chosen, sliders, where }: { open: readonly string[]; chosen: string; sliders: string; where: string }): string {
  const { lab, assembly, now, before, program } = bench;
  const said = [`# What the person sees in Moonforge\n\n${where}\nLab ${LABS.indexOf(lab) + 1} of ${LABS.length}: **${lab.title}** (\`${lab.id}\`).\nOpen panels: ${open.join(', ') || 'none'}.`];
  if (chosen) said.push(`## What they have selected\n\nA question about "this" is about it.\n\n\`\`\`\n${chosen}\n\`\`\``);
  said.push(`## The lesson they read\n\n${lab.lesson}`);
  if (bench.answer) said.push(`They last pressed Check my answer: ${bench.answer.right ? 'right' : 'not yet'}. It said: ${bench.answer.says}`);
  if (lab.kind === 'shader') {
    said.push(`## Their shader (GLSL; a function \`colour\`, with \`time\`, \`size\` and \`glow\` at hand)\n\n\`\`\`glsl\n${numbered(bench.codeOf(lab), new Map())}\n\`\`\`\n${wrong(bench.shaderProblems)}\nSliders: ${sliders}.`);
    return said.join('\n\n');
  }
  const next = program && now && now.stopped === null ? program.instructions[now.pc / 4]!.line : 0;
  said.push(`## Their code (RISC-V, 32 bits; a simulated processor with memory from 1000 to 1999)\n\n${next ? 'The line marked > runs next.' : 'Nothing runs next.'}\n\n\`\`\`asm\n${numbered(bench.codeOf(assembly), new Map([[next, '>']]))}\n\`\`\`\n${wrong(bench.problems)}`);
  if (!now || !program) {
    said.push('It cannot be run until what is wrong is mended.');
    return said.join('\n\n');
  }
  said.push(`## The run\n\nStep ${bench.at} of ${bench.steps}. ${now.stopped === null ? 'The next step' : 'It has stopped'}: ${explained(program, now)}`);
  const used = new Set(program.instructions.flatMap((one) => [one.rd, one.rs1, one.rs2]));
  said.push(
    `| Register | For | Before the last step | Now |\n|---|---|---|---|\n${REGISTERS.map((name, at) => ({ name, at }))
      .filter(({ name, at }) => at && (used.has(at) || name in assembly.uses))
      .map(({ name, at }) => `| ${name} | ${assembly.uses[name] ?? ''} | ${before?.registers[at] ?? ''} | ${now.registers[at]} |`)
      .join('\n')}`,
  );
  if (program.named.size) {
    const words = Array.from({ length: 12 }, (_, k) => MEMORY_FROM + k * 4).filter((at) => wordAt(now.memory, at) || wordAt(program.data, at));
    said.push(`Memory, four bytes each: ${words.map((at) => `${at}: ${wordAt(now.memory, at)}`).join(', ')}. ${[...program.named].map(([name, at]) => `\`${name}\` is ${at}`).join(', ')}.`);
  }
  return said.join('\n\n');
}

/** The same in a few words, for the person: what it is shown of them. */
export const seenIn = (bench: Bench, chosen: string): string => [bench.lab.title, ...(bench.lab.kind === 'assembly' && bench.program ? [`step ${bench.at} of ${bench.steps}`] : []), ...(chosen ? [`“${chosen.replace(/\s+/g, ' ').trim().slice(0, 24)}${chosen.trim().length > 24 ? '…' : ''}”`] : [])].join(' · ');

export interface Hands {
  open: (panel: string) => void;
  lab: (id: string) => void;
  panels: readonly { id: string; title: string }[];
}

const whole = (given: unknown, least: number, most: number, what: string): number => {
  const n = Number(given);
  if (!Number.isInteger(n) || n < least || n > most) throw new Error(`${what} is a whole number from ${least} to ${most}, and not ${String(given)}.`);
  return n;
};

/** What the agent may do here. None of it changes what the person wrote. */
export const actsOn = (bench: Bench, hands: Hands): Act[] => [
  { name: 'lab', takes: 'id=loop', says: `Opens a lab: ${LABS.map((one) => `${one.id} (${one.title})`).join(', ')}.`, run: ({ id }) => (LABS.some((one) => one.id === id) ? hands.lab(String(id)) : `There is no lab called ${String(id)}. There are ${LABS.map((one) => one.id).join(', ')}.`) },
  {
    name: 'step',
    takes: 'to=9',
    says: 'Takes the run to that step, forward or back: 0 is before the first line.',
    run: ({ to }) => {
      if (!bench.program) return 'The program cannot be run until what is wrong in it is mended.';
      bench.transport.timeline!.seek(whole(to, 0, bench.steps, 'The step'), true);
      hands.open('assembly');
    },
  },
  {
    name: 'point',
    takes: 'line=4 says="the sum grows here"',
    says: 'Marks a line of the code being worked on and writes a few words by it, until they go on. line=0 takes it away.',
    run: ({ line, says }) => {
      const lines = bench.codeOf(bench.lab).split('\n').length;
      const at = whole(line, 0, lines, 'The line');
      bench.point(at ? { line: at, says: String(says ?? '').slice(0, 120) } : null);
      hands.open(bench.lab.kind === 'shader' ? 'shader' : 'assembly');
    },
  },
  { name: 'open', takes: 'panel=time', says: `Opens a panel: ${hands.panels.map((one) => `${one.id} (${one.title})`).join(', ')}.`, run: ({ panel }) => (hands.panels.some((one) => one.id === panel) ? hands.open(String(panel)) : `There is no panel called ${String(panel)}. There are ${hands.panels.map((one) => one.id).join(', ')}.`) },
];
