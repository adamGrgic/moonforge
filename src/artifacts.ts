// What a file comes to: the picture, the table, the chart or the page that is made of it as it runs. Each is an output of the file, as
// it is now; one that is kept is a component of the project, as it was then. Pure.

import type { Bench } from './bench.ts';
import { MEMORY_FROM, REGISTERS, wordAt } from './riscv.ts';
import type { Component } from './tree.ts';
import { isCode } from './tree.ts';

export type Type = 'picture' | 'table' | 'chart' | 'page';
export const TYPES: readonly Type[] = ['picture', 'table', 'chart', 'page'];
export const TYPE_NAMES: Readonly<Record<Type, string>> = { picture: 'Pictures', table: 'Tables', chart: 'Charts', page: 'Simulations' };

/** Something to see: an output of a file, or one that was kept. */
export interface Artifact {
  /** `file:what` for an output, the component's own id for one that is kept. */
  id: string;
  type: Type;
  name: string;
  /** The file it is of, where that is there still. */
  of: Component | null;
  /** Which output of its file; null for what is kept. */
  what: string | null;
}

const OUTPUTS: Readonly<Record<string, readonly (readonly [string, Type, string])[]>> = {
  recipe: [['picture', 'picture', 'Picture'], ['steps', 'table', 'Steps']],
  shader: [['picture', 'picture', 'Picture']],
  assembly: [['registers', 'table', 'Registers and memory'], ['time', 'chart', 'Over time']],
};

/** The outputs of a file, as it is now; none for what makes none. */
export const outputsOf = (one: Component): Artifact[] =>
  one.kind === 'simulation' ? [{ id: one.id, type: 'page', name: one.name, of: one, what: null }] : (OUTPUTS[one.kind] ?? []).map(([what, type, name]) => ({ id: `${one.id}:${what}`, type, name, of: one, what }));

/** Everything there is to see in a project, file by file in its order, what was kept of each after its outputs. */
export function artifactsOf({ tree }: Pick<Bench, 'tree'>): Artifact[] {
  const kept = (one: Component): Artifact => ({ id: one.id, type: one.type ?? 'picture', name: one.name, of: tree.get(one.from ?? null), what: null });
  const all = tree.listed();
  return all.flatMap((one) => (isCode(one) || one.kind === 'simulation' ? [...outputsOf(one), ...tree.keptOf(one).map(kept)] : one.kind === 'artifact' && tree.shownIn(one.in).includes(one) ? [kept(one)] : []));
}

/** What is in a kept one. */
export type Content =
  | { type: 'picture'; image: string; width: number; height: number }
  | { type: 'table'; columns: { key: string; name: string; numeric?: boolean }[]; rows: Record<string, string | number>[] }
  | { type: 'chart'; title: string; labels: string[]; name: string; values: number[] };

export function contentOf(text: string): Content | null {
  try {
    const said = JSON.parse(text) as Content;
    if (said.type === 'picture') return /^data:image\/(png|webp|jpeg);base64,/.test(said.image) ? said : null;
    if (said.type === 'table') return Array.isArray(said.columns) && Array.isArray(said.rows) ? said : null;
    return said.type === 'chart' && Array.isArray(said.values) && Array.isArray(said.labels) ? said : null;
  } catch {
    return null;
  }
}

/** A table or a chart of the file that is open, as it is at the step that is looked at; null where there is none. A picture is taken from
 *  where it is drawn. */
export function taken(bench: Bench, what: string): Content | null {
  if (what === 'steps') {
    const { done, steps, command } = bench.kitchen;
    return done.length ? { type: 'table', columns: [{ key: 'at', name: 'Step', numeric: true }, { key: 'what', name: 'What it did' }, { key: 'took', name: 'ms', numeric: true }, { key: 'made', name: 'Picture', numeric: true }], rows: done.map((one, at) => ({ at: at + 1, what: command(steps[at]?.id)?.title ?? steps[at]?.id ?? '', took: Number(one.took.toFixed(1)), made: Number(one.made.toFixed(1)) })) } : null;
  }
  const { program, now, uses, states, at, watch } = bench;
  if (!program || !now) return null;
  if (what === 'time') {
    const index = (REGISTERS as readonly string[]).indexOf(watch);
    const seen = states.slice(Math.max(0, at - 400), at + 1);
    return { type: 'chart', title: `${watch}${uses[watch] ? `: ${uses[watch]}` : ''}, after each step`, labels: seen.map((one) => String(one.steps)), name: watch, values: seen.map((one) => one.registers[index]!) };
  }
  if (what !== 'registers') return null;
  const touched = new Set(program.instructions.flatMap((one) => [one.rd, one.rs1, one.rs2]));
  const words = Array.from({ length: Math.ceil(program.filled / 4) }, (_, k) => MEMORY_FROM + k * 4);
  return {
    type: 'table',
    columns: [{ key: 'name', name: 'Where' }, { key: 'for', name: 'What it is for' }, { key: 'value', name: 'Holds', numeric: true }],
    rows: [...REGISTERS.flatMap((name, k) => (k && touched.has(k) ? [{ name, for: uses[name] ?? '', value: now.registers[k]! }] : [])), ...words.map((address) => ({ name: String(address), for: 'memory', value: wordAt(now.memory, address) }))],
  };
}

const cell = (value: string | number) => (/[",\n]/.test(String(value)) ? `"${String(value).replaceAll('"', '""')}"` : String(value));
/** A table or a chart as a file any other program reads. */
export function csvOf(content: Content): string | null {
  if (content.type === 'picture') return null;
  const lines = content.type === 'table' ? [content.columns.map((one) => one.name), ...content.rows.map((row) => content.columns.map((one) => row[one.key] ?? ''))] : [['Step', content.name], ...content.values.map((value, at) => [content.labels[at] ?? '', value])];
  return lines.map((line) => line.map(cell).join(',')).join('\n') + '\n';
}

/** What one is called as it is kept: its file, what it is, and the step it was at. */
export function keptName(bench: Bench, one: Artifact): string {
  const step = one.of?.kind === 'recipe' ? bench.kitchen.play.at : one.of?.kind === 'assembly' ? bench.at : null;
  return `${one.of?.name.replace(/\.[a-z]+$/, '') ?? ''} ${one.name.toLowerCase()}${step === null ? '' : `, step ${step}`}`.trim();
}
