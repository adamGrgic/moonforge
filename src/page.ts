// The lesson as one page, as a wiki's page is laid out: on the left the tree of projects with the open lesson's sections under its line,
// in the middle the notebook, and on the right what the piece in focus comes to (its registers, its picture, its output), all on one
// ground with no tab strips or rims between them. A choice in View; the layout of panels it came from stays one press away. Pure.

import type { Dock, Group } from '../../moonglass/src/core/dock.ts';
import { dock, group, split } from '../../moonglass/src/core/dock.ts';
import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import type { Piece } from './notebook.ts';
import type { Code } from './tree.ts';

/** Kept: `off` where the person chose the panels as they were, anything else the page. */
export const PAGE = 'moonforge.page';
export const isPage = (kept: string | null): boolean => kept !== 'off';

/** The page's own panels: the tree with the lesson's sections, and what the piece in focus comes to. */
export const PAGE_PANELS = [
  { id: 'contents', title: 'Contents', home: 'contents' },
  { id: 'context', title: 'Beside the lesson', home: 'context' },
] as const;

/** A group of the page: no tab strip, on the page's ground. */
const bare = (id: string, tabs: string[]): Group => ({ ...group(id, tabs), strip: false, ground: 'page' });

const LEFT = { firstPx: 300 };
const RIGHT = { secondPx: 400 };

/** How the page lies to begin with: the tree, the notebook and the column beside it. */
export const pageDock = (): Dock => dock(split('whole', 'row', LEFT, bare('contents', ['contents']), split('work', 'row', RIGHT, bare('code', ['notebook']), bare('context', ['context']))));

/** Where a panel opened on the page stands, by the home its panel says: a file by itself among the notebook's tabs, what was made of
 *  one beside them, and Ask in a column of its own at the right, as it is beside the panels. */
export const pagePlaces = (): Dock =>
  dock(
    split(
      'whole',
      'row',
      LEFT,
      split('left', 'column', { ratio: 0.6 }, bare('contents', ['contents']), group('lesson', ['lesson', 'projects'])),
      split(
        'beside',
        'row',
        { secondPx: 380 },
        split(
          'work',
          'row',
          RIGHT,
          split('middle', 'row', { ratio: 0.6 }, bare('code', ['notebook', 'assembly', 'shader', 'recipe', 'program']), split('came', 'column', { ratio: 0.5 }, group('see', ['artifacts', 'canvas', 'picture', 'output', 'time', 'made']), group('more', ['tune', 'sliders', 'graphics']))),
          split('right', 'column', { ratio: 0.6 }, bare('context', ['context']), group('registers', ['registers', 'steps'])),
        ),
        group('ask', ['ask']),
      ),
    ),
  );

/** What the column beside the lesson shows of a kind of piece, each a tab of it; the first is shown where nothing else was chosen. */
export type Beside = 'registers' | 'output' | 'picture' | 'canvas';
const BESIDE: Readonly<Record<Code, readonly Beside[]>> = { assembly: ['registers', 'output'], shader: ['picture'], recipe: ['canvas'], program: ['output'] };
export const NAMES: Readonly<Record<Beside, string>> = { registers: 'Registers and memory', output: 'Output', picture: 'Picture', canvas: 'Picture' };
export const besideOf = (kind: Code | null): readonly Beside[] => (kind ? BESIDE[kind] : []);
/** The tab shown: the one chosen where the piece has it, else its first. */
export const shownOf = (kind: Code | null, chosen: Beside | null): Beside | null => {
  const all = besideOf(kind);
  return chosen && all.includes(chosen) ? chosen : (all[0] ?? null);
};
/** A panel opened by its own key or command is, on the page, a tab of the column beside the lesson where it is one. */
export const besideFor = (panel: string): Beside | null => (panel === 'registers' || panel === 'time' ? 'registers' : panel === 'output' ? 'output' : panel === 'picture' || panel === 'sliders' ? 'picture' : panel === 'canvas' ? 'canvas' : null);

/** A section of a lesson, as its line in the tree: the piece it is in, and where in that piece it begins. */
export interface Section {
  name: string;
  piece: number;
  /** The file it is, where it is a piece that is one: its own line in the tree goes, as the section stands for it. */
  file: string | null;
  /** A heading in the piece's words, or its Try it; none for the piece's top. */
  at: { heading: string } | { tryIt: true } | null;
}

const NAMED: Readonly<Record<Code, string>> = { assembly: 'Assembly', shader: 'Shader', recipe: 'Recipe', program: 'Program' };
const plain = (text: string) => text.replace(/[*_`]/g, '').trim();

/** The sections of a lesson, in the order they stand: the words before any heading, each heading, each Try it and each piece of code by
 *  its file's name. Words with no heading that open the lesson are its Introduction. */
export function sectionsOf(pieces: readonly Piece[]): Section[] {
  const all: Section[] = [];
  pieces.forEach((piece, at) => {
    if (piece.kind !== 'words') return void all.push({ name: piece.name || NAMED[piece.kind], piece: at, file: piece.file, at: null });
    const lines = piece.text.split('\n');
    const first = lines.findIndex((line) => line.trim() !== '');
    let opened = false;
    lines.forEach((line, k) => {
      const heading = /^#{1,4}\s+(.+?)\s*#*\s*$/.exec(line);
      if (heading) return void ((opened = true), all.push({ name: plain(heading[1]!), piece: at, file: null, at: { heading: plain(heading[1]!) } }));
      if (/^>\s*\*\*Try it\.?\*\*/i.test(line)) return void ((opened = true), all.push({ name: 'Try it', piece: at, file: null, at: { tryIt: true } }));
      if (k === first && !opened && all.length === 0) all.push({ name: 'Introduction', piece: at, file: null, at: null });
      opened = true;
    });
  });
  return all;
}

const SECTION = 'section:';
export const sectionLine = (at: number): string => `${SECTION}${at}`;
/** The section a line of the tree is, by its number among the lesson's; null for any other line. */
export const sectionOf = (line: string): number | null => (line.startsWith(SECTION) ? Number(line.slice(SECTION.length)) : null);

/** The tree with the lesson's sections in the place of its line, among what stands beside it, and without the lines of the files they
 *  stand for (`fileLine` names a file's line); as it was where that line is not in it. A file's section keeps its kind's sign. */
export function withSections(nodes: readonly OutlineNode[], lesson: string | null, sections: readonly Section[], fileLine: (file: string) => string = (file) => file): OutlineNode[] {
  if (!lesson || !sections.length) return [...nodes];
  const files = new Map(sections.flatMap((one) => (one.file ? [[fileLine(one.file), one.file] as const] : [])));
  const put = (all: readonly OutlineNode[]): OutlineNode[] => {
    const at = all.findIndex((one) => one.id === lesson);
    if (at < 0) return all.map((one) => (one.children ? { ...one, children: put(one.children) } : one));
    const kinds = new Map(all.filter((one) => files.has(one.id)).map((one) => [files.get(one.id)!, one.kind]));
    const under = sections.map((one, k): OutlineNode => ({ id: sectionLine(k), name: one.name, kind: (one.file && kinds.get(one.file)) || 'section' }));
    return [...all.slice(0, at).filter((one) => !files.has(one.id)), ...under, ...all.slice(at + 1).filter((one) => !files.has(one.id))];
  };
  return put(nodes);
}

/** The piece in focus on the page: the one the keyboard last went into, else the lesson's first piece of code. */
export function focusOf(pieces: readonly Piece[], chosen: number | null): number | null {
  if (chosen !== null && pieces[chosen] && pieces[chosen].kind !== 'words') return chosen;
  const first = pieces.findIndex((one) => one.kind !== 'words');
  return first < 0 ? null : first;
}
