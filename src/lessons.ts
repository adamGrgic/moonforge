// A lesson as one file of Markdown, as an agent hands it over: its title on the first line, what it says, and the code it begins with in
// a block marked `start`. The block becomes a file beside the lesson, to be run and changed. Pure.

import type { Code } from './tree.ts';

export interface Lesson {
  title: string;
  text: string;
  files: { kind: Code; text: string }[];
}

const LANGS: Readonly<Record<string, Code>> = { asm: 'assembly', assembly: 'assembly', riscv: 'assembly', s: 'assembly', glsl: 'shader', shader: 'shader', rf: 'recipe', recipe: 'recipe' };
const START = /^```([\w-]+)[ \t]+start[ \t]*\n([\s\S]*?)^```[ \t]*$\n?/gm;

export function lessonOf(markdown: string, named: string): Lesson {
  const files: Lesson['files'] = [];
  const left = markdown.replace(/\r\n/g, '\n').replace(START, (whole, lang: string, text: string) => {
    const kind = LANGS[lang.toLowerCase()];
    if (!kind) return whole;
    files.push({ kind, text: text.replace(/\n$/, '') });
    return '';
  });
  const title = /^\s*# +(.+)$/m.exec(left);
  const first = title && !left.slice(0, title.index).trim() ? title : null;
  return { title: (first?.[1] ?? named).trim().slice(0, 80) || 'Lesson', text: (first ? left.slice(first.index + first[0].length) : left).replace(/\n{3,}/g, '\n\n').trim(), files };
}

/** How one is written, for an agent to read. */
export const HOW = `- A lesson: where they ask to be taught something, write one .md file and attach it the same way. They get a button that adds it to
  their project. Its first line is "# " and its title. Then at most 150 words in short plain sentences: what it is, why it is so,
  two or three things to look at, and last "> **Try it.**" with one change to make and what to guess before they make it. The code
  it begins with stands in a block that begins \`\`\`asm start (or glsl start, or rf start): it becomes a file beside the lesson and runs at
  once, so it has to work as it stands.
  It can be read as a notebook too: every other block that begins \`\`\`asm, \`\`\`glsl or \`\`\`rf runs where it stands, with what came of it
  under it. Each goes on from the one above (registers, memory, the picture), and one that begins \`\`\`asm anew does not. Use this to show
  a thing a step at a time. Say in your message only what it is about.`;
