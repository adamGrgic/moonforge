// The lesson as one page, as a wiki's page is laid out: on the left the tree of projects with the open lesson's sections under its line,
// in the middle the notebook, and on the right what the piece in focus comes to (its registers, its picture, its output), all on one
// ground with no tab strips or rims between them. A choice in View; the layout of panels it came from stays one press away. Pure.

import type { Dock, Group } from '../../moonglass/src/core/dock.ts';
import { dock, group, groupOf, groups, open, split, swap, withStrip } from '../../moonglass/src/core/dock.ts';
import { homed } from './homes.ts';
import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import type { Piece } from './notebook.ts';
import type { Code } from './tree.ts';

/** Kept: `off` where the person chose the panels as they were, anything else the page. */
export const PAGE = 'moonforge.page';
export const isPage = (kept: string | null): boolean => kept !== 'off';

/** The page's own panel: the tree with the lesson's sections. The lesson's page, its notebook with the column beside it, is the
 *  notebook's panel, a tab among the page's tabs. */
export const PAGE_PANELS = [{ id: 'contents', title: 'Contents', home: 'contents' }] as const;

/** A group of the page: on the page's ground, and with no tab strip where it is `bare`. */
const flush = (id: string, tabs: string[]): Group => ({ ...group(id, tabs), ground: 'page' });

/** How the page lies to begin with: its tabs at the top of the window, the lesson's the first. Each tab has the tree at its left. */
export const pageDock = (): Dock => dock(flush('code', ['notebook']));

/** Where Ask stands on the page: a column of its own at the right of the tabs, with no tab strip, as it has a head of its own. */
export const pagePlaces = (): Dock => dock(split('whole', 'row', { secondPx: 380 }, flush('code', ['notebook']), { ...group('ask', ['ask']), strip: false }));

/** The group of the page's tabs: the one with the lesson or a blank tab in it, else the first that is not Ask. */
export const pagesOf = (state: Dock): Group | null => groups(state.root).find((one) => one.tabs.some((tab) => tab === 'notebook' || isBlank(tab))) ?? groups(state.root).find((one) => one.id !== 'ask') ?? null;

/** The page with a panel opened on it: Ask beside the tabs with no strip, any other a tab among the page's tabs. */
export function openOnPage(state: Dock, view: string): Dock {
  if (groupOf(state.root, view)) return state;
  if (view === 'ask') {
    const placed = homed(state, 'ask', 'ask', pagePlaces());
    const holder = groupOf(placed.root, 'ask');
    return holder ? withStrip(placed, holder.id, false) : open(placed, 'ask');
  }
  return open(state, view, pagesOf(state)?.id);
}

/** A tab of the page with nothing in it yet, by its number: a lesson opened while it is in front fills it. */
const BLANK = /^blank-(\d+)$/;
export const isBlank = (id: string | null | undefined): boolean => !!id && BLANK.test(id);
/** The next blank tab's id, after every one there is. */
export const nextBlank = (ids: readonly string[]): string => `blank-${Math.max(0, ...ids.map((one) => Number(BLANK.exec(one)?.[1] ?? 0))) + 1}`;
/** The blank tabs kept, read as they were written; none where nothing is. */
export const blanksIn = (kept: string | null): string[] => {
  try {
    const all = JSON.parse(kept ?? '[]') as unknown;
    return Array.isArray(all) ? all.filter((one): one is string => typeof one === 'string' && isBlank(one)) : [];
  } catch {
    return [];
  }
};

/** The page's tabs with `view` in the place of the blank one in front, where one is; as they were where none is. */
export function fillBlank(state: Dock, view: string): Dock {
  const front = groups(state.root).find((one) => isBlank(one.active));
  return front ? swap(state, front.active!, view) : state;
}

/** Whether a tab may be closed: any but the last of the page's tabs, which holds the lesson or a blank one. */
export function closable(state: Dock, view: string): boolean {
  const holder = groupOf(state.root, view);
  if (!holder) return true;
  const pages = holder.tabs.some((one) => one === 'notebook' || isBlank(one));
  return !pages || holder.tabs.length > 1;
}

/** What the column beside the lesson shows of a kind of piece, each a tab of it; the first is shown where nothing else was chosen. */
export type Beside = 'registers' | 'output' | 'picture' | 'canvas';
const BESIDE: Readonly<Record<Code, readonly Beside[]>> = { assembly: ['registers', 'output'], shader: ['picture'], recipe: ['canvas'], program: ['output'] };
export const NAMES: Readonly<Record<Beside, string>> = { registers: 'Registers and memory', output: 'Output', picture: 'Picture', canvas: 'Picture' };
export const besideOf = (kind: Code | null): readonly Beside[] => (kind ? BESIDE[kind] : []);
/** How the column lays out what a kind of piece comes to: as tabs, one in sight at a time, or stacked, each under its heading. */
export type Laid = 'tabs' | 'stacked';
const LAID: Readonly<Record<Code, Laid>> = { assembly: 'stacked', shader: 'tabs', recipe: 'tabs', program: 'tabs' };
export const laidOf = (kind: Code | null): Laid => (kind ? LAID[kind] : 'tabs');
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

/** The tree at one level, as an index of one big page: every project as a line of its own to go down into (`all`), or the lines of
 *  the open project alone, its parts with what is in them. */
export type Level = 'all' | 'project';
export const LEVEL = 'moonforge.level';
export const levelOf = (kept: string | null): Level => (kept === 'all' ? 'all' : 'project');
export function atLevel(nodes: readonly OutlineNode[], level: Level, project: string): OutlineNode[] {
  if (level === 'all') return nodes.map(({ children: _under, ...one }) => one);
  return [...(nodes.find((one) => one.id === project)?.children ?? [])];
}

/** The section being read: the last whose top is above the line the page is read at, or the first where none is yet. */
export function readingAt(tops: readonly (number | null)[], line: number): number | null {
  let at: number | null = null;
  tops.forEach((top, k) => {
    if (top === null) return;
    if (at === null || top <= line) at = k;
  });
  return at;
}
