// A folder read as a notebook: its lesson from top to bottom, every block of code in it run where it stands, and the folder's files
// among them. It is the lesson's own text and the files themselves, seen another way: what is changed here is changed there. Pure.
//
// In the text a block that runs begins ```asm, ```glsl or ```rf. A block ```file holds a file's name, and stands where that file is
// seen; a file that is named nowhere stands at the end. After any of them `anew` or `on` says whether that piece goes on from the
// ones above, where it is not as the rest of the notebook. One of these shown inside a longer block of code is code, and none of this.

import type { CodeProblem } from '../../moonglass/src/core/code.ts';
import type { Machine, Program } from './riscv.ts';
import { assemble, explained, REGISTERS, runOf, wordAt } from './riscv.ts';
import type { Code, Component } from './tree.ts';

export type Way = 'on' | 'anew';
export interface Piece {
  kind: 'words' | Code;
  text: string;
  /** The file it is, where it is one and not a block of the lesson. */
  file: string | null;
  name: string;
  /** What it says of itself; null where it is as the rest. */
  way: Way | null;
  /** Where it stands in the lesson's text, whole and what is in it; null for a file that is named nowhere. */
  whole: readonly [number, number] | null;
  inside: readonly [number, number] | null;
}

export const LANGS: Readonly<Record<string, Code>> = { asm: 'assembly', glsl: 'shader', rf: 'recipe' };
const WORDS: Readonly<Record<Code, string>> = { assembly: 'asm', shader: 'glsl', recipe: 'rf', program: 'program' };
const FENCE = /^```(asm|glsl|rf|file)(?:[ \t]+(on|anew))?[ \t]*\n((?:(?!```)[^\n]*\n)*)```[ \t]*(?:\n|$)/gm;

/** A line between two text cells that stand in a row. */
export const CELL_LINE = '<!-- cell -->';
const CELL = /^<!-- cell -->[ \t]*$/gm;

/** A block of code in a lesson's words, from its first line to the end of its last: one that is a cell or a file's place, with what it says
 *  (`runs`), or one that only shows code (null). */
interface Block {
  from: number;
  to: number;
  runs: RegExpExecArray | null;
}

const lineEnd = (text: string, at: number): number => (text.indexOf('\n', at) + 1 || text.length + 1) - 1;

/** The signs a line opens or closes a block of code with, and the word after them; null for any other line. */
function fenceOf(line: string): { sign: string; word: string } | null {
  const [, sign, word = ''] = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line.trimEnd()) ?? [];
  return sign && !(sign.startsWith('`') && word.includes('`')) ? { sign, word } : null;
}

/** Where the block that opens at `from` ends; null where it is no block. One still being written has no end yet, and must not take in what
 *  stands below it: so none ends past a line that begins another of the same sign, with a word after it. */
function endOf(text: string, from: number): number | null {
  let at = lineEnd(text, from);
  const open = fenceOf(text.slice(from, at));
  if (!open) return null;
  while (at < text.length) {
    const begins = at + 1;
    at = lineEnd(text, begins);
    const fence = fenceOf(text.slice(begins, at));
    if (fence?.sign.startsWith(open.sign)) return fence.word ? null : at;
  }
  return null;
}

/** Where the blocks of code of a lesson's words are, in their order. What stands inside one is code: no mark in it ends a cell, and no block
 *  in it is a cell or a file's place. Whatever asks what a lesson's words hold asks this. */
function blocksIn(text: string): Block[] {
  const blocks: Block[] = [];
  const [opens, runs] = [/^ {0,3}(?:```|~~~)/gm, new RegExp(FENCE.source, 'my')];
  for (let open = opens.exec(text); open; open = opens.exec(text)) {
    const from = (runs.lastIndex = open.index);
    const cell = runs.exec(text);
    const to = cell ? from + cell[0].length : endOf(text, from);
    if (to !== null) blocks.push({ from, to, runs: cell });
    opens.lastIndex = to ?? lineEnd(text, from);
  }
  return blocks;
}
const within = (blocks: readonly Block[], at: number): boolean => blocks.some(({ from, to }) => from <= at && at < to);

/** A lesson's text as it is read whole, not cell by cell: an empty line for each line that ends a cell, so that the words to either side of
 *  it stay apart. One inside a block of code is a line of that code and stays, and so does every other comment. */
export function unmarked(text: string): string {
  const blocks = blocksIn(text);
  return text.replace(CELL, (mark, at: number) => (within(blocks, at) ? mark : ''));
}

/** Whether a lesson is a notebook: something in it runs where it stands. */
export const isNotebook = (text: string): boolean => blocksIn(text).some((one) => one.runs);
/** Whether code is written in a lesson's own words, not only the files it names: a lesson that ships names where the file of each of its
 *  steps stands, and is a lesson still. Code whose end is not written yet counts too. */
export function writesCode(text: string): boolean {
  const shown = blocksIn(text).filter((one) => !one.runs);
  return [...text.matchAll(/^```(asm|glsl|rf)(?:[ \t]+(on|anew))?[ \t]*\n/gm)].some((one) => !within(shown, one.index));
}

/** The names of the files a lesson's words give a place to, in their order. */
export const filesNamed = (text: string): string[] => blocksIn(text).flatMap(({ runs }) => (runs?.[1] === 'file' ? [runs[3]!.trim()] : []));

export interface File {
  id: string;
  kind: Code;
  name: string;
  text: string;
}

export function piecesOf(text: string, files: readonly File[]): Piece[] {
  const pieces: Piece[] = [];
  const seen = new Set<string>();
  const blocks = blocksIn(text);
  // Words between two pieces of code are a text cell, or several where a line `<!-- cell -->` stands between them.
  const words = (from: number, to: number) => {
    const ends = [...text.slice(from, to).matchAll(CELL)].map((one) => [from + one.index, from + one.index + one[0].length] as const).filter(([at]) => !within(blocks, at));
    let at = from;
    for (const [begins, after] of [...ends, [to, to] as const]) {
      const said = text.slice(at, begins);
      if (said.trim()) pieces.push({ kind: 'words', text: said.trim(), file: null, name: '', way: null, whole: [at, begins], inside: [at, begins] });
      at = after;
    }
  };
  let after = 0;
  for (const { from, runs } of blocks) {
    if (!runs) continue;
    const [whole, lang, way = null, body] = runs as unknown as [string, string, Way | undefined, string];
    const begins = from + whole.indexOf('\n') + 1;
    words(after, from);
    after = from + whole.length;
    const place = { way: way as Way | null, whole: [from, after] as const, inside: [begins, begins + body.length] as const };
    if (lang !== 'file') pieces.push({ kind: LANGS[lang]!, text: body.replace(/\n$/, ''), file: null, name: '', ...place });
    else {
      const file = files.find((one) => one.name.toLowerCase() === body.trim().toLowerCase() && !seen.has(one.id));
      if (file) pieces.push({ kind: file.kind, text: file.text, file: file.id, name: file.name, ...place });
      else pieces.push({ kind: 'words', text: `*There is no file called ${body.trim() || 'that'} in this folder.*`, file: null, name: '', ...place });
      if (file) seen.add(file.id);
    }
  }
  words(after, text.length);
  for (const { id, kind, name, text } of files) if (!seen.has(id)) pieces.push({ kind, text, file: id, name, way: null, whole: null, inside: null });
  return pieces;
}

/** A lesson's cells as the page runs them (decision 0035): each goes on from the cells above it, but a file whose lesson, as it came,
 *  says it begins anew. A way turned here before, on a file or on the whole lesson, is kept and let go of quietly. `came` is the lesson's
 *  text as it came. */
export function cellsOf(text: string, came: string, files: readonly File[]): Piece[] {
  const ways = new Map<string, Way | null>(piecesOf(came, files).flatMap((one) => (one.file ? [[one.file, one.way] as const] : [])));
  return piecesOf(text, files).map((one) => (one.file && ways.has(one.file) ? { ...one, way: ways.get(one.file) ?? null } : one));
}
/** How the cells of a page go on from each other where they say nothing of it. */
export const PAGE_WAY: Way = 'on';

const cut = (text: string, [from, to]: readonly [number, number], into: string) => text.slice(0, from) + into + text.slice(to);
/** A block ends at a line that begins with three of these, so none in it may. */
const held = (body: string) => body.replace(/^```/gm, ' ```');

/** The lesson's text with other words, or other code, in one of its pieces. */
export function written(text: string, piece: Piece, body: string): string {
  if (!piece.inside) return text;
  if (piece.kind !== 'words') return cut(text, piece.inside, body ? `${held(body)}\n` : '');
  const was = text.slice(...piece.inside);
  // What is round the words stays, so that they do not run into what they stand beside.
  return cut(text, piece.inside, (/^\s*/.exec(was)?.[0] ?? '') + body.trim() + (/\s*$/.exec(was)?.[0] ?? ''));
}

const blockOf = (head: string, body: string) => `\`\`\`${head}\n${body ? `${body}\n` : ''}\`\`\`\n`;
/** Puts something in on lines of its own, with an empty one to either side. */
function among(text: string, at: number, into: string): string {
  const [before, after] = [text.slice(0, at).trimEnd(), text.slice(at).trimStart()];
  return [before, into.trim(), after].filter(Boolean).join('\n\n') + '\n';
}

/** The text with a place in it for every file down to a piece, which keeps the order they are seen in as something is put below. */
function settled(text: string, pieces: readonly Piece[], at: number): string {
  return pieces.slice(0, at + 1).reduce((now, one) => (one.whole ? now : among(now, now.length, blockOf('file', one.name))), text);
}

/** Says of a piece whether it goes on from those above; null for as the rest. A file gets its place in the text by it. */
export function going(text: string, pieces: readonly Piece[], index: number, way: Way | null): string {
  const piece = pieces[index]!;
  if (piece.kind === 'words') return text;
  if (!piece.whole) text = settled(text, pieces, index - 1);
  const head = `${piece.file ? 'file' : WORDS[piece.kind]}${way ? ` ${way}` : ''}`;
  const block = blockOf(head, piece.file ? piece.name : held(piece.text));
  return piece.whole ? cut(text, piece.whole, block) : among(text, text.length, block);
}

/** The text with a code piece written in another of the notebook's languages: its words and how it goes on kept. A file's piece
 *  has its language by its name, and is left as it is. */
export function retyped(text: string, piece: Piece, kind: Exclude<Code, 'program'>): string {
  if (piece.kind === 'words' || piece.file || !piece.whole || piece.kind === kind) return text;
  const head = `${WORDS[kind]}${piece.way ? ` ${piece.way}` : ''}`;
  return cut(text, piece.whole, blockOf(head, held(piece.text)));
}

/** The text with something new after a piece (−1: before them all). */
export function putAfter(text: string, pieces: readonly Piece[], after: number, kind: 'words' | Code, body: string): string {
  const piece = pieces[after];
  if (piece && !piece.whole) text = settled(text, pieces, after);
  // Words beside words are a text cell of their own: a line stands between them.
  const apart = (one: Piece | undefined) => (kind === 'words' && one?.kind === 'words' && one.whole ? CELL_LINE : '');
  const put = kind === 'words' ? [apart(piece), body.trim(), apart(pieces[after + 1])].filter(Boolean).join('\n\n') : blockOf(WORDS[kind], held(body));
  return among(text, piece ? (piece.whole?.[1] ?? text.length) : 0, put);
}

/** What can be added between a notebook's pieces: words always, and each kind of code written in it that stands in it as text.
 *  A program is a file of the lesson, not written in the notebook, so it is not offered here; nor is a kind the notebook does
 *  not use, which only one notebook in a hundred wants. An empty one offers every kind it can hold. */
export function addable(pieces: readonly Piece[]): readonly ('words' | Exclude<Code, 'program'>)[] {
  const all = ['assembly', 'shader', 'recipe'] as const;
  const used = all.filter((kind) => pieces.some((piece) => piece.kind === kind));
  return ['words', ...(pieces.length === 0 ? all : used)];
}

/** The text without a piece. A file only loses its place, and is at the end then. */
export const without = (text: string, piece: Piece): string => (piece.whole ? among(text.slice(0, piece.whole[0]), piece.whole[0], text.slice(piece.whole[1])).replace(/^\n+/, '') : text);

/** Whether a piece goes on from those above it. */
export const goesOn = (piece: Piece, rest: Way): boolean => (piece.way ?? rest) === 'on';

/** What came of a piece of assembly. */
export interface Ran {
  kind: 'assembly';
  problems: CodeProblem[];
  /** The registers it wrote, each before and after; and what it left in memory that was not so before. */
  registers: { name: string; was: number; now: number }[];
  memory: { address: number; was: number; now: number }[];
  steps: number;
  /** Why it did not end as it should, or could not begin. */
  wrong: string | null;
  /** What it is run as, and the machine after each step from where it began; none where it could not be run. */
  program: Program | null;
  states: readonly Machine[];
  /** What it began from: its own code and that of each piece it goes on from. Where it was stepped to holds while this does. */
  source: string;
}

/** Whether a run has a bar to play it: where it has a step to take, more than one state. The bar under the cell and the words
 *  beside it both ask this, so that the words never name a ▶ that is not there. */
export const hasRunBar = (ran: Ran | null): boolean => !!ran && ran.states.length > 1;

/** Runs the assembly of a notebook, each piece from where the one above it ended, or from nothing. */
export function ranAll(pieces: readonly Piece[], rest: Way): (Ran | null)[] {
  let before: { program: Program; end: Machine } | 'broken' | null = null;
  let above = '';
  return pieces.map((piece) => {
    if (piece.kind !== 'assembly') return null;
    const from = goesOn(piece, rest) ? before : null;
    // One with nothing in it changes nothing of what goes on from it, which stays at the step it was at.
    above = !goesOn(piece, rest) ? piece.text : piece.text.trim() ? `${above}\n\u0000${piece.text}` : above;
    const none = { kind: 'assembly' as const, registers: [], memory: [], steps: 0, program: null, states: [], source: above };
    if (from === 'broken') return { ...none, problems: [], wrong: 'This goes on from the cell above, which has to be mended first.' };
    const { program, problems } = assemble(piece.text, from);
    if (!program) {
      before = 'broken';
      return { ...none, problems, wrong: null };
    }
    // A piece that says nothing to be run, its data alone or nothing yet, leaves everything as it was.
    if (!program.instructions.length) {
      before = { program, end: { ...(from?.end ?? runOf(program)[0]!), memory: program.data } };
      return { ...none, problems, wrong: null, program };
    }
    const states = runOf(program, from);
    const [first, end] = [states[0]!, states.at(-1)!];
    before = end.failed ? 'broken' : { program, end };
    const wrote = new Set(program.instructions.map((one) => one.rd));
    const registers = REGISTERS.map((name, at) => ({ name, was: first.registers[at]!, now: end.registers[at]! })).filter((_, at) => at !== 0 && wrote.has(at));
    const word = (memory: Uint8Array, at: number) => new DataView(memory.buffer, memory.byteOffset).getInt32(at, true);
    const memory = Array.from({ length: end.memory.length / 4 }, (_, at) => ({ address: 1000 + at * 4, was: word(first.memory, at * 4), now: word(end.memory, at * 4) })).filter((one) => one.was !== one.now);
    return { kind: 'assembly', problems, registers, memory, steps: end.steps, wrong: end.failed ? end.stopped : null, program, states, source: above };
  });
}

/** A piece of assembly at one step of its run: the line that runs next, what that line does, and each register the piece writes
 *  and place in memory its run changes, as it stands then. `was` is what it held before that step, where the step changed it. */
export interface Standing {
  line: number | null;
  says: string;
  registers: { name: string; now: number; was: number | null }[];
  memory: { address: number; now: number; was: number | null }[];
}
export function standingAt(ran: Ran, at: number): Standing | null {
  const { program, states } = ran;
  const now = states[at];
  if (!program || !now) return null;
  const before = states[at - 1] ?? null;
  const changed = (now: number, was: number | undefined) => ({ now, was: was !== undefined && was !== now ? was : null });
  return {
    line: now.stopped === null ? (program.instructions[now.pc / 4]?.line ?? null) : null,
    says: explained(program, now),
    registers: ran.registers.map(({ name }) => {
      const k = (REGISTERS as readonly string[]).indexOf(name);
      return { name, ...changed(now.registers[k]!, before?.registers[k]) };
    }),
    memory: ran.memory.map(({ address }) => ({ address, ...changed(wordAt(now.memory, address), before ? wordAt(before.memory, address) : undefined) })),
  };
}

/** The recipes that go on from each other as one, since the engine does a recipe whole: its text, and at which line each piece begins. */
export interface Chain {
  text: string;
  pieces: { at: number; from: number; lines: number }[];
}
export function chainsOf(pieces: readonly Piece[], rest: Way): Chain[] {
  const chains: Chain[] = [];
  pieces.forEach((piece, at) => {
    if (piece.kind !== 'recipe') return;
    const lines = piece.text.split('\n').length;
    const last = goesOn(piece, rest) ? chains.at(-1) : undefined;
    if (!last) return void chains.push({ text: piece.text, pieces: [{ at, from: 0, lines }] });
    last.pieces.push({ at, from: last.text.split('\n').length, lines });
    last.text += `\n${piece.text}`;
  });
  return chains;
}

/** Which piece's picture a shader reads: the nearest above it that has one, where it goes on; null for none. */
export function readsFrom(pieces: readonly Piece[], at: number, rest: Way): number | null {
  if (!goesOn(pieces[at]!, rest)) return null;
  for (let k = at - 1; k >= 0; k -= 1) if (pieces[k]!.kind === 'recipe' || pieces[k]!.kind === 'shader') return k;
  return null;
}

/** The folder something is read as a notebook in, with its lesson and its files: that of the thing itself, or the thing alone. */
export interface Folder {
  folder: Component | null;
  lesson: Component | null;
  files: Component[];
}

/** The empty lines a code cell keeps under its last, as an editor leaves room past the end: the kit's box draws them (`roomBelow`), as
 *  lines of the box and never of its code. */
export const ROOM = 3;
/** A cell's code as its box is given it, its room put under it by the box: no empty lines at its end. */
export const bare = (code: string): string => code.replace(/\n+$/, '');
/** The code a box's text is, as it is kept, run and checked: its empty lines at the end left out, and the newline the code ended
 *  with, where it had one, kept. */
export const keptOf = (body: string, was: string): string => body.replace(/\n+$/, '') + (was.endsWith('\n') ? '\n' : '');
