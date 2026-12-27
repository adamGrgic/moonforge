// What the Graphics panel says: the graphics card the machine has, as Moonforge's server read it from the card's driver; what the page
// draws with, as the browser says it; and what a lesson written for the card is run on. Nothing here names a card that was not read,
// nor a company or a tool: the server says which card it is, and which language its compiler is for.

import type { Miss } from '../../moonglass/src/gpu/rungs.ts';
import { missSaid } from '../../moonglass/src/gpu/rungs.ts';

/** One card, as the server read it from its driver. Not every card says how busy it is. */
export interface Card {
  name: string;
  memory_mib: number;
  used_mib: number | null;
  busy: number | null;
  driver: string;
}

/** What the server read: `read` with the cards, or why there are none. */
export interface Reading {
  driver: 'read' | 'none' | 'failed' | 'garbled' | 'slow';
  cards: Card[];
  /** A compiler for a language written for the card, and whether it is on the machine. */
  compilers: { language: string; found: boolean }[];
}

/** What the browser says of the adapter WebGPU gave it, or why it gave none. */
export type Adapter = { vendor?: string; architecture?: string; device?: string; description?: string; fallback?: boolean } | { miss: Omit<Miss, 'rung'> };

/** A line of a panel: what it is, and its value. */
export type Line = readonly [string, string];

/** Memory as people say it: `12.0 GB` of 12282 MiB. */
export const memorySaid = (mib: number): string => (mib >= 1024 ? `${(mib / 1024).toFixed(1)} GB` : `${mib} MB`);

/** Why no card is shown, in one line, or `null` where there are cards to show. */
export function cardsMissing(reading: Reading): string | null {
  if (reading.driver === 'read' && reading.cards.length) return null;
  switch (reading.driver) {
    case 'none':
      return 'No graphics driver is found on this machine that says which card it has.';
    case 'failed':
      return 'The graphics driver is here, but it could not say which card there is.';
    case 'garbled':
      return 'The graphics driver answered in a way this cannot read, so no card is named.';
    case 'slow':
      return 'The graphics driver took too long to answer. It is asked again in a few seconds.';
    default:
      return 'The graphics driver names no card.';
  }
}

/** A card's figures, how busy it is and how much of its memory is in use, each only where its driver said it. */
export function cardFigures(card: Card): { label: string; value: string; unit?: string; sentence?: string }[] {
  return [
    ...(card.busy === null ? [] : [{ label: 'Busy', value: `${card.busy}`, unit: '%' }]),
    ...(card.used_mib === null ? [] : [{ label: 'Memory in use', value: memorySaid(card.used_mib), sentence: `of ${memorySaid(card.memory_mib)}` }]),
  ];
}

/** A card's lines: its memory and its driver's version. */
export const cardLines = (card: Card): Line[] => [
  ['Memory', memorySaid(card.memory_mib)],
  ['Driver', card.driver],
];

/** What the page draws with, in one line, and the adapter's lines where the browser gave any. */
export function adapterSaid(adapter: Adapter | null): { line: string; lines: Line[] } {
  if (!adapter) return { line: 'Asking the browser for WebGPU…', lines: [] };
  if ('miss' in adapter) return { line: `WebGPU is not available: ${missSaid({ ...adapter.miss, rung: 'webgpu' })}. The page draws with WebGL2 or the 2D canvas instead.`, lines: [] };
  const lines: Line[] = [
    ['Vendor', adapter.vendor ?? ''],
    ['Architecture', adapter.architecture ?? ''],
    ['Device', adapter.device ?? ''],
    ['Description', adapter.description ?? ''],
  ].filter((one): one is [string, string] => Boolean(one[1]));
  const software = adapter.fallback ? ' Its adapter is a software one, on the processor.' : '';
  return { line: lines.length ? `WebGPU is available.${software}` : `WebGPU is available, and the browser says nothing of its adapter.${software}`, lines };
}

/** What a lesson in a language written for the card runs on, by whether its compiler is found. */
export const compilerSaid = ({ language, found }: { language: string; found: boolean }): string =>
  found ? `A ${language} compiler is found: ${language} lessons can run on the graphics card.` : `No ${language} compiler: ${language} lessons run on what stands in for the graphics card.`;
