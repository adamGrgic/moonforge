// What a lesson's text cells show besides their words, as a textbook does: a diagram of boxes and arrows, a table a reader may see as a
// chart, a small simulation that plays in place, and a figure kept with the course. Each is a fenced block or an image in the words of a
// cell, and none is counted among the words a learner reads before they act. Pure: how each is read, what the course check holds it
// to, what Ask is told of it, and what is left of the words without them. moonglass lays out and draws the diagram (`layDiagram`,
// `DiagramView`), sees the table as a chart (Prose's `charts`) and plays the simulation (its contract, in a frame of no origin).

import type { Diagram, DiagramEdge, DiagramNode } from '../../moonglass/src/core/diagram.ts';
import { diagramFault, diagramSaid, diagramWidth, layDiagram } from '../../moonglass/src/core/diagram.ts';
import { begin, drawn, modelProblems, paramsOf, stepped } from '../../moonglass/src/core/simulation.ts';
import type { SimModel, SimParam } from '../../moonglass/src/core/simulation.ts';
import { lookOf } from '../../moonglass/src/core/simstage.ts';
import type { Heard } from './contract.ts';
import { refusalOf } from './contract.ts';

/** The fenced blocks a text cell may hold that are drawn, not shown as code. */
export const VISUALS = ['diagram', 'sim'] as const;
export type Visual = (typeof VISUALS)[number];

/** Each visual block of a text cell: its kind and its text, in the order they stand. A simulation to be played with is written `sim gadget`
 *  (docs/decisions/0047), and is one like any other but for its controls. */
export function visualsIn(words: string): { kind: Visual; text: string; gadget?: true }[] {
  return [...words.matchAll(/^(`{3,})(diagram|sim(?:[ \t]+(gadget))?)[ \t]*\n([\s\S]*?)\n?^\1[ \t]*$/gm)].map(([, , kind, gadget, text]) => ({ kind: (gadget ? 'sim' : kind) as Visual, text: text!, ...(gadget ? { gadget: true as const } : {}) }));
}
/** The words with each `sim gadget` under a name of its own, `gadget`, by which the page draws it: Prose goes by a fence's first word. */
export const asGadgets = (words: string): string => words.replace(/^(`{3,})sim[ \t]+gadget[ \t]*$/gm, '$1gadget');

/** The images a text cell shows from the course's own folder, by the address they are written with: none from elsewhere. */
export function figuresIn(words: string): { src: string; caption: string }[] {
  return [...words.matchAll(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].filter(([, , src]) => isOwnFigure(src!)).map(([, caption, src]) => ({ src: src!, caption: caption! }));
}
/** Whether an image's address is one of the course's own files: a plain path inside its folder, no address of the web or of data. */
export const isOwnFigure = (src: string): boolean => /^[\w./-]+$/.test(src) && !src.startsWith('/') && !src.split('/').includes('..') && /\.(svg|png|jpe?g|gif|webp)$/i.test(src);
/** What kind of picture a figure's file is, by its ending, as a data address says it. */
export const FIGURE_TYPES: Readonly<Record<string, string>> = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
/** The most a figure's file may hold: it is packed with the course. */
export const FIGURE_MOST = 512 * 1024;

/**
 * The ink an SVG figure is drawn in, filled in by the page with the look's words ink as the figure is shown, and again as the look
 * changes. An SVG shown as an image reads nothing of the page, so its `currentColor` would be black on every look: the packer sets
 * its root's `color` to this word, and the page puts the ink in its place (`inked`). It survives the encoding of a data address.
 */
export const FIGURE_INK = 'mf-figure-ink';

/** An SVG figure made ready for any look: its root's `color` is the ink to be filled in, and any colour it set there itself is said,
 *  since the look cannot reach it. Its own `currentColor` everywhere follows the root's. */
export function inkedSvg(svg: string): { svg: string; fixed: string | null } {
  const root = /<svg\b[^>]*>/i.exec(svg);
  if (!root) return { svg, fixed: null };
  let head = root[0];
  let fixed: string | null = null;
  const attribute = /\scolor\s*=\s*(["'])(.*?)\1/i.exec(head);
  if (attribute) {
    fixed = attribute[2]!;
    head = head.replace(attribute[0], '');
  }
  head = head.replace(/\sstyle\s*=\s*(["'])(.*?)\1/i, (_all: string, quote: string, style: string) => {
    const kept = style.replace(/(^|;)\s*color\s*:\s*([^;]*)/i, (_: string, before: string, colour: string) => ((fixed ??= colour.trim()), before));
    const left = kept.trim().replace(/^;\s*|;\s*$/g, '').trim();
    return left ? ` style=${quote}${left}${quote}` : '';
  });
  head = head.replace(/^<svg\b/i, `<svg color="${FIGURE_INK}"`);
  return { svg: svg.slice(0, root.index) + head + svg.slice(root.index + root[0].length), fixed };
}
/** An SVG figure as the data address it is packed as: its words, so that the page can fill its ink in. */
export const svgAddress = (svg: string): string => `data:image/svg+xml,${encodeURIComponent(svg)}`;
/** A figure's address for the look shown: an SVG's ink filled in with the look's words ink; any other picture as it came. */
export const inked = (address: string, ink: string): string => (address.startsWith('data:image/svg+xml,') ? address.replaceAll(FIGURE_INK, encodeURIComponent(ink)) : address);
/** The words ink of each look where the page says none: the kit's own, dark and light. */
export const INK: Readonly<Record<'dark' | 'light', string>> = { dark: '#e7ecfb', light: '#1d2333' };
/** The ink the page draws figures in: its words ink as the look in use says it (`--mg-text`), else the kit's own for light or dark. */
export const inkFor = (read: (name: string) => string, light: boolean): string => read('--mg-text').trim() || INK[light ? 'light' : 'dark'];
/** Whether a packed figure's address is one the app takes: a picture it came with, whole, an SVG as its words. */
export const isFigureAddress = (at: unknown): at is string => typeof at === 'string' && (/^data:image\/(svg\+xml|png|jpeg|gif|webp);base64,/.test(at) || /^data:image\/svg\+xml,[^<>"]*$/.test(at));

/** The lessons one leans on, as each `learn` block of its words has them: an id a line, in the order they stand. The page draws them as a
 *  line of links by the lessons' names. */
export const learnIn = (words: string): string[] => [...words.matchAll(/^(`{3,})learn[ \t]*\n([\s\S]*?)\n?^\1[ \t]*$/gm)].flatMap(([, , text]) => idsIn(text!));
export const idsIn = (text: string): string[] => text.split('\n').map((one) => one.trim()).filter(Boolean);

/** The words of a cell without what it shows: its visual blocks, its links to the lessons it leans on, its tables, its images. These are
 *  not counted among its words. */
export const withoutVisuals = (words: string): string =>
  words
    .replace(/^(`{3,})(diagram|sim(?:[ \t]+gadget)?|learn)[ \t]*\n[\s\S]*?\n?^\1[ \t]*$/gm, '')
    .replace(/^\|.*$/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '');

/** An image alone on its line becomes a figure, its caption under it: a block the notebook draws (`figure`), its address and caption. */
export const asFigures = (words: string): string => words.replace(/^!\[([^\]\n]*)\]\(([^)\s]+)\)[ \t]*$/gm, (_, caption: string, src: string) => `\`\`\`figure\n${src}\n${caption}\n\`\`\``);

/**
 * A diagram's text read into things and links, for the kit to lay out. One line each, as a flowchart is written:
 *
 *     across                       the first line may say `across` (or `down`, the usual)
 *     title: Breadth first         what it is called, said to whoever hears it read
 *     a[Start] --> b[One step]     a thing is an id with words in [ ] (a box), ( ) (round) or { } (a diamond), and :::3 for a hue
 *     b -- then --> c(Two)         a link is -->, -- words -->, or -.-> for a dashed one; a line may run on through several
 *     d[Alone]                     a thing with no link
 *
 * An id with no words of its own anywhere is called by its id. Null with why, where a line cannot be read.
 */
export function readDiagram(text: string): { diagram: Diagram | null; failed: string | null } {
  const lines = text.split('\n').map((one) => one.trim()).filter((one) => one && !one.startsWith('%%'));
  const no = (failed: string) => ({ diagram: null, failed });
  let direction: Diagram['direction'] = 'down';
  if (/^(across|right|flowchart\s+LR|graph\s+LR)$/.test(lines[0] ?? '')) (direction = 'right'), lines.shift();
  else if (/^(down|flowchart\s+(TD|TB)|graph\s+(TD|TB))$/.test(lines[0] ?? '')) lines.shift();
  const nodes = new Map<string, DiagramNode>();
  const edges: DiagramEdge[] = [];
  let name: string | undefined;
  const thing = (said: string): string | null => {
    const one = /^([A-Za-z_][\w]*)(?:\[([^\]]+)\]|\(([^)]+)\)|\{([^}]+)\})?(?::::([0-7]))?$/.exec(said.trim());
    if (!one) return null;
    const [, id, box, round, diamond, tone] = one;
    const was = nodes.get(id!);
    const label = box ?? round ?? diamond;
    nodes.set(id!, {
      id: id!,
      label: label?.trim() ?? was?.label ?? id!,
      shape: round ? 'round' : diamond ? 'diamond' : (was?.shape ?? 'box'),
      ...(tone !== undefined ? { tone: Number(tone) } : was?.tone !== undefined ? { tone: was.tone } : {}),
    });
    return id!;
  };
  for (const line of lines) {
    const title = /^(?:title|accTitle)\s*:\s*(.+)$/.exec(line);
    if (title) {
      name = title[1]!.trim();
      continue;
    }
    const parts = line.split(/\s*(-\.->|-->|--\s+[^-][^>]*?\s+-->)\s*/);
    let from: string | null = null;
    for (let at = 0; at < parts.length; at += 2) {
      const id = thing(parts[at]!);
      if (!id) return no(`The line "${line}" is not a thing or a link: a thing is a name with its words in [ ], ( ) or { }, and a link is -->, -- words --> or -.->.`);
      if (from !== null) {
        const arrow = parts[at - 1]!;
        const said = /^--\s+(.+?)\s+-->$/.exec(arrow)?.[1];
        edges.push({ from, to: id, ...(said ? { label: said } : {}), ...(arrow === '-.->' ? { dashed: true } : {}) });
      }
      from = id;
    }
  }
  if (!nodes.size) return no('The diagram has nothing in it: write a thing, such as a[Start], or a link, such as a --> b.');
  const diagram: Diagram = { ...(name ? { name } : {}), direction, nodes: [...nodes.values()], edges };
  const fault = diagramFault(diagram);
  return fault ? no(fault) : { diagram, failed: null };
}

/** The size a diagram's words are drawn at before the look's `--mg-size`, as the kit's `DiagramView` draws them: it does not export it. */
export const DIAGRAM_TEXT = 13;

/** How wide a diagram written across is, laid out as it is written and turned downward. */
export interface Widths {
  across: number;
  down: number;
}
/** Both widths of a diagram, by the kit with words of the size `measure` gives; 0 for one written downward, which is never turned. */
export function widthsOf(diagram: Diagram, measure: (label: string) => { width: number; height: number }): Widths {
  if (diagram.direction !== 'right') return { across: 0, down: 0 };
  return { across: layDiagram(diagram, measure).width, down: layDiagram({ ...diagram, direction: 'down' }, measure).width };
}

/**
 * The diagram as a column so wide draws it. One written across stays across where the kit draws all of it, made smaller or
 * not (`diagramWidth`). Where across would be cut off, scrolled sideways, it is turned downward if that is narrower; if it is
 * not, it stays across and scrolls. It goes by the column alone, so one width always draws it the same way.
 */
export const drawnIn = (diagram: Diagram, { across, down }: Widths, column: number, text: number): Diagram =>
  diagram.direction === 'right' && down < across && diagramWidth(across, column, text).scrolls ? { ...diagram, direction: 'down' } : diagram;

/** A diagram said in words, for Ask: its name and each link, as the kit says it to whoever hears it read. */
export const diagramWords = (text: string): string => {
  const { diagram, failed } = readDiagram(text);
  return diagram ? diagramSaid(diagram) : `A diagram that cannot be read: ${failed}`;
};

/** What a simulation says it shows: its first comment lines, and its title where it gives one. */
export function simSays(code: string): { title: string | null; says: string } {
  const lines = code.split('\n');
  const first = lines.findIndex((one) => one.trim() !== '');
  const comments: string[] = [];
  for (const line of lines.slice(Math.max(0, first))) {
    const one = /^\s*\/\/\s?(.*)$/.exec(line);
    if (!one) break;
    comments.push(one[1]!.trim());
  }
  const title = /\btitle\s*:\s*(['"`])((?:(?!\1).)+)\1/.exec(code)?.[2] ?? null;
  return { title, says: comments.join(' ').trim() };
}

/** A simulation as Ask is told of it: its title, what it says it shows, and what can be changed in it, read from its text alone. */
export function simWords(code: string): string {
  const { title, says } = simSays(code);
  const params = [...code.matchAll(/\{\s*name\s*:\s*(['"])(\w+)\1[^}]*?\brange\s*:\s*\[([^\]]*)\]/g)].map(([, , name, range]) => `${name} (${range!.split(',').slice(0, 2).map((one) => one.trim()).join(' to ')})`);
  return `${title ?? 'A simulation'}${says ? `: ${says}` : ''}${params.length ? ` It can be changed by ${params.join(', ')}.` : ''}`;
}

/** What a simulation's script hands in, run in its own function with what the page's stub gives it, as the frame runs it. */
export function simHeard(code: string): Heard {
  const heard: Heard = { calls: [], errors: [], look: {} };
  try {
    new Function('simContract', 'drawn', 'window', 'document', 'fetch', `"use strict";\n${code}`)((...given: unknown[]) => void heard.calls.push(given), drawn, undefined, undefined, undefined);
  } catch (error) {
    heard.errors.push(error instanceof Error ? error.message : String(error));
  }
  return heard;
}

/** How many steps the course check plays a simulation for, from its defaults and from each end of each range. */
export const SIM_STEPS = 50;

/**
 * What is wrong with a lesson's simulation, each in a sentence; none where it plays. It hands one model and a stage to `simContract`, as
 * the kit's contract says (`refusalOf`, `modelProblems`); it says what it shows in its first comment lines; its stage is drawn in 2D;
 * each number it takes has a range; and it plays `SIM_STEPS` steps without an error from its defaults and from each end of each range.
 */
export function simProblems(code: string, steps = SIM_STEPS): string[] {
  const problems: string[] = [];
  if (!simSays(code).says) problems.push('It says nothing of what it shows: begin it with a comment line or two, which Ask reads.');
  const { code: handed, options, problems: refused } = refusalOf(simHeard(code));
  if (refused.length) return [...problems, ...refused];
  const model = handed.model as SimModel<unknown>;
  const stage = handed.stage as { kind?: string } | undefined;
  if (stage?.kind !== '2d') problems.push("Its stage is drawn in 2D: hand in a stage of kind '2d' with its draw(c, state, view).");
  const numbers = model.meta.params.filter((one) => one.kind === 'number');
  for (const one of numbers) if (!one.range) problems.push(`${one.name} has no range: say its least and most, so that it is a control with ends.`);
  problems.push(...modelProblems(model, steps));
  if (problems.length) return problems;
  const given = paramsOf(model.meta, (options.params ?? {}) as Record<string, unknown>).params;
  const play = (params: Record<string, unknown>, said: string) => {
    try {
      const run = stepped(model, begin(model, params as never, 1), steps);
      const last = run.history.at(-1) ?? {};
      const wrong = model.meta.measures.find((one) => typeof last[one.name] !== 'number' || !Number.isFinite(last[one.name]!));
      if (wrong) problems.push(`With ${said}, ${wrong.name} is no number after ${steps} steps.`);
    } catch (error) {
      problems.push(`With ${said}, it failed within ${steps} steps: ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  play(given, 'what it begins with');
  // Its stage is drawn too, on a canvas that only listens, at its start and as it stands after the steps: a draw that breaks is said.
  try {
    const draw = (handed.stage as unknown as { draw(c: unknown, state: unknown, view: unknown): void }).draw;
    let state = model.init(given, 1);
    for (let at = 0; at <= steps; at += 1) {
      if (at === 0 || at === steps) draw.call(handed.stage, listening(), state, { width: 640, height: 360, ratio: 1, step: at, look: lookOf(() => '') });
      state = model.step(state);
    }
  } catch (error) {
    problems.push(`Its stage failed as it drew: ${error instanceof Error ? error.message : String(error)}`);
  }
  for (const one of numbers as (SimParam & { range: readonly number[] })[]) for (const end of [one.range[0]!, one.range[1]!]) play({ ...given, [one.name]: end }, `${one.name} at ${end}`);
  return problems;
}

/** A canvas's drawing context that draws nothing and lets anything be asked of it, as a stage asks it: for the course check, in node. */
function listening(): unknown {
  const kept: Record<string | symbol, unknown> = {};
  const quiet: unknown = new Proxy(() => quiet, { get: () => quiet, apply: () => undefined });
  return new Proxy(kept, {
    get: (_, name) => (name in kept ? kept[name] : name === 'measureText' ? (text: string) => ({ width: String(text).length * 7 }) : (name === 'getImageData' || name === 'createImageData') ? () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 }) : () => quiet),
    set: (_, name, value) => ((kept[name] = value), true),
  });
}

/** What is wrong with a diagram, in a sentence; null where the kit can lay it out. */
export const diagramProblem = (text: string): string | null => readDiagram(text).failed;
