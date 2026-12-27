// Programs for the graphics card of whoever is here, run by the page itself: no picture, only numbers in and numbers out. The program is
// WGSL as it would be anywhere. What a page around it would do is said in lines that begin with //!, so that nothing of it is hidden:
//
//   //! a = 1 2 3 4          what is in a buffer as it begins; also 0..255, 64 * 0, and 64 random (the same each time)
//   //! run main 4 2         runs an entry point with so many groups, across, up and deep
//   //! run step 8 times 50  and again and again; a uniform `round` counts from 0
//   //! show a               prints a buffer; `bars a` and `grid a 16` draw it (so many in a row), `every 5` with them as it goes round
//   //! time                 says how long each run takes
//
// What it answers is what any program here answers, so it is shown the same way.

import type { By, Came } from './program.ts';
import { STOPPED } from './program.ts';

type Loose = any;

export interface Buffer {
  name: string;
  group: number;
  binding: number;
  /** What one number of it is. */
  of: 'f32' | 'u32' | 'i32';
  as: 'storage' | 'read-only-storage' | 'uniform';
  line: number;
}
export interface Run {
  entry: string;
  groups: [number, number, number];
  times: number;
}
export interface Show {
  how: 'show' | 'bars' | 'grid';
  name: string;
  wide: number;
  every: number;
}
export interface Plan {
  buffers: Buffer[];
  fills: Map<string, number[]>;
  runs: Run[];
  shows: Show[];
  timed: boolean;
}
/** Wrong in a line of the program, as a compiler would say it. */
export class Said extends Error {
  constructor(line: number, says: string) {
    super(line ? `line ${line}: ${says}` : says);
  }
}

const MOST = 1 << 22;
/** The same numbers each time, from 0 up to 1, so that two runs can be compared. */
export function chance(count: number): number[] {
  let state = 2463534242;
  return Array.from({ length: count }, () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  });
}

function numbers(text: string, line: number): number[] {
  const out = text.trim().split(/\s*,\s*|\s+(?![*.]|random)(?<![*]\s)/).flatMap((one): number[] => {
    const [, from, to] = /^(-?\d+)\s*\.\.\s*(-?\d+)$/.exec(one) ?? [];
    if (from !== undefined) return Number(to) - Number(from) < MOST ? Array.from({ length: Math.max(0, Number(to) - Number(from) + 1) }, (_, k) => Number(from) + k) : [];
    const [, count, value] = /^(\d+)\s*(?:\*\s*(-?[\d.]+)|random)$/.exec(one) ?? [];
    if (count !== undefined) return Number(count) > MOST ? [] : value === undefined ? chance(Number(count)) : Array.from({ length: Number(count) }, () => Number(value));
    return /^-?[\d.]+(e-?\d+)?$/.test(one) ? [Number(one)] : [NaN];
  });
  if (!out.length || out.some((one) => !Number.isFinite(one))) throw new Said(line, 'the numbers are written as 1 2 3, as 0..255, as 64 * 0 or as 64 random');
  return out;
}

export function planOf(code: string): Plan {
  const plan: Plan = { buffers: [], fills: new Map(), runs: [], shows: [], timed: false };
  const lines = code.split('\n');
  lines.forEach((text, at) => {
    const said = /@group\((\d+)\)\s*@binding\((\d+)\)\s*var\s*<\s*(storage|uniform)\s*(?:,\s*(read|read_write)\s*)?>\s*(\w+)\s*:\s*(.+?);/.exec(text.replace(/\/\/.*$/, ''));
    if (!said) return;
    const [, group, binding, where, how, name, type] = said;
    const of = /\b(f32|u32|i32)\b|vec[234](f|u|i)\b/.exec(type!);
    if (!of) throw new Said(at + 1, `what is in ${name} is numbers: f32, u32 or i32`);
    plan.buffers.push({ name: name!, group: Number(group), binding: Number(binding), of: of[1] ? (of[1] as Buffer['of']) : (`${of[2]}32` as Buffer['of']), as: where === 'uniform' ? 'uniform' : how === 'read_write' ? 'storage' : 'read-only-storage', line: at + 1 });
  });
  const known = (name: string, line: number): string => {
    if (!plan.buffers.some((one) => one.name === name)) throw new Said(line, `there is no buffer called ${name}`);
    return name;
  };
  lines.forEach((text, at) => {
    const said = /^\s*\/\/!\s*(.*?)\s*$/.exec(text)?.[1];
    if (said === undefined) return;
    const fill = /^(\w+)\s*=\s*(.+)$/.exec(said);
    const run = /^run\s+(\w+)((?:\s+\d+){1,3})(?:\s+times\s+(\d+))?$/.exec(said);
    const show = /^(show|bars|grid)\s+(\w+)(?:\s+(\d+))?(?:\s+every\s+(\d+))?$/.exec(said);
    if (fill) plan.fills.set(known(fill[1]!, at + 1), numbers(fill[2]!, at + 1));
    else if (run) {
      const [x = 1, y = 1, z = 1] = run[2]!.trim().split(/\s+/).map(Number);
      if (!new RegExp(`@compute[\\s\\S]{0,200}?\\bfn\\s+${run[1]}\\b`).test(code)) throw new Said(at + 1, `there is no entry point called ${run[1]}: a function with @compute before it`);
      plan.runs.push({ entry: run[1]!, groups: [x, y, z], times: Math.min(5000, Number(run[3] ?? 1)) });
    } else if (show) plan.shows.push({ how: show[1] as Show['how'], name: known(show[2]!, at + 1), wide: Number(show[3] ?? 0), every: Number(show[4] ?? 0) });
    else if (said === 'time') plan.timed = true;
    else throw new Said(at + 1, `after //! stands one of: a = 1 2 3, run main 4, show a, bars a, grid a 16, time`);
  });
  for (const one of plan.buffers) if (!plan.fills.has(one.name) && one.name !== 'round') throw new Said(one.line, `nothing says what is in ${one.name} as it begins: write a line such as //! ${one.name} = 16 * 0`);
  if (!plan.runs.length) throw new Said(0, 'Nothing is run: write a line such as //! run main 4');
  return plan;
}

const short = (n: number): string => (Number.isInteger(n) ? String(n) : String(Number(n.toPrecision(5))));
/** A buffer as a line of output. */
export function shown({ how, name, wide }: Pick<Show, 'how' | 'name' | 'wide'>, values: readonly number[]): string {
  const all = values.map((one) => (Number.isFinite(one) ? Number(one.toPrecision(5)) : 0));
  if (how === 'bars') return `@bars ${name} [${all.slice(0, 512).join(', ')}]`;
  if (how === 'grid') {
    const across = wide || Math.round(Math.sqrt(all.length));
    return `@grid ${name} [${Array.from({ length: Math.min(128, Math.floor(all.length / across)) }, (_, row) => `[${all.slice(row * across, (row + 1) * across).join(', ')}]`).join(', ')}]`;
  }
  return `${name}: ${values.slice(0, 64).map(short).join(' ')}${values.length > 64 ? ` … ${values.length} in all` : ''}`;
}

const KINDS = { f32: Float32Array, u32: Uint32Array, i32: Int32Array } as const;
// By value, so that nothing here needs the browser's own names: storage, copied from and to, uniform, and read by the page.
const [STORAGE, COPY_SRC, COPY_DST, UNIFORM, MAP_READ] = [0x80, 0x04, 0x08, 0x40, 0x01];
const COMPUTE = 0x4;
const SECONDS = 10;

export type Opens = () => Promise<{ device: Loose; name: string }>;

/** Runs one, on the device it is given, and answers as any program does. `stop` ends it before its time. */
export async function compute(code: string, open: Opens, stop?: AbortSignal): Promise<Came> {
  const came: Came = { stage: 'build', output: '', errors: '', exit: 1, ms: 0, stopped: null };
  let plan: Plan;
  try {
    plan = planOf(code);
  } catch (error) {
    return { ...came, errors: (error as Error).message };
  }
  let opened: Awaited<ReturnType<Opens>>;
  try {
    opened = await open();
  } catch (error) {
    return { ...came, stage: 'run', errors: (error as Error).message };
  }
  const { device, name: gpu } = opened;
  const by: By = { name: gpu, where: 'card' };
  const made: Loose[] = [];
  const out: string[] = [];
  const module = device.createShaderModule({ code });
  const wrong = ((await module.getCompilationInfo()).messages as Loose[]).filter((one) => one.type === 'error');
  if (wrong.length) return { ...came, errors: wrong.map((one) => `line ${one.lineNum}, letter ${one.linePos}: error: ${one.message}`).join('\n') };

  const began = performance.now();
  let late: ReturnType<typeof setTimeout> | undefined;
  const over = new Promise<'late' | 'stopped'>((done) => {
    late = setTimeout(() => done('late'), SECONDS * 1000);
    if (stop?.aborted) done('stopped');
    stop?.addEventListener('abort', () => done('stopped'), { once: true });
  });
  const work = async (): Promise<string | null> => {
    device.pushErrorScope('validation');
    device.pushErrorScope('out-of-memory');
    const buffers = new Map<string, Loose>();
    for (const one of plan.buffers) {
      const data = new KINDS[one.of](plan.fills.get(one.name) ?? [0]);
      const size = Math.max(16, Math.ceil(data.byteLength / 16) * 16);
      const buffer = device.createBuffer({ size, usage: (one.as === 'uniform' ? UNIFORM : STORAGE) | COPY_SRC | COPY_DST });
      made.push(buffer);
      device.queue.writeBuffer(buffer, 0, data);
      buffers.set(one.name, { buffer, bytes: data.byteLength, size });
    }
    const groups = [...new Set(plan.buffers.map((one) => one.group))].sort();
    const layouts = Array.from({ length: (groups.at(-1) ?? -1) + 1 }, (_, group) => device.createBindGroupLayout({ entries: plan.buffers.filter((one) => one.group === group).map((one) => ({ binding: one.binding, visibility: COMPUTE, buffer: { type: one.as } })) }));
    // A list is as long as what is put in it, and no longer: `arrayLength` says so too.
    const bound = layouts.map((layout, group) => device.createBindGroup({ layout, entries: plan.buffers.filter((one) => one.group === group).map((one) => ({ binding: one.binding, resource: { buffer: buffers.get(one.name).buffer, size: one.as === 'uniform' ? buffers.get(one.name).size : Math.max(4, buffers.get(one.name).bytes) } })) }));
    const layout = device.createPipelineLayout({ bindGroupLayouts: layouts });
    const read = async (name: string): Promise<number[]> => {
      const { buffer, bytes, size } = buffers.get(name);
      const to = device.createBuffer({ size, usage: MAP_READ | COPY_DST });
      made.push(to);
      const encoder = device.createCommandEncoder();
      encoder.copyBufferToBuffer(buffer, 0, to, 0, size);
      device.queue.submit([encoder.finish()]);
      await to.mapAsync(MAP_READ);
      const values = [...new KINDS[plan.buffers.find((one) => one.name === name)!.of](to.getMappedRange().slice(0, bytes))];
      to.destroy();
      return values;
    };
    const round = buffers.get('round');
    let at = 0;
    for (const one of plan.runs) {
      const pipeline = await device.createComputePipelineAsync({ layout, compute: { module, entryPoint: one.entry } });
      const pass = () => {
        const encoder = device.createCommandEncoder();
        const pass = encoder.beginComputePass();
        pass.setPipeline(pipeline);
        bound.forEach((group, k) => pass.setBindGroup(k, group));
        pass.dispatchWorkgroups(...one.groups);
        pass.end();
        device.queue.submit([encoder.finish()]);
      };
      const from = performance.now();
      for (let k = 0; k < one.times; k += 1, at += 1) {
        if (round) device.queue.writeBuffer(round.buffer, 0, new Uint32Array([at]));
        pass();
        for (const show of plan.shows) if (show.every && (k + 1) % show.every === 0) out.push(shown(show, await read(show.name)));
      }
      if (plan.timed) {
        await device.queue.onSubmittedWorkDone();
        out.push(`${one.entry}: ${((performance.now() - from) / one.times).toFixed(2)} ms${one.times > 1 ? ' each' : ''}`);
      }
    }
    for (const show of plan.shows) if (!show.every) out.push(shown(show, await read(show.name)));
    for (const scope of [await device.popErrorScope(), await device.popErrorScope()]) if (scope) return scope.message as string;
    return null;
  };
  try {
    const said = await Promise.race([work(), over]);
    const ms = performance.now() - began;
    if (said === 'late' || said === 'stopped') {
      // What still runs there is let go of with the device; the next run opens another.
      device.destroy();
      return { ...came, stage: 'run', exit: null, ms, output: out.join('\n'), stopped: said === 'late' ? `It ran longer than ${SECONDS} seconds.` : STOPPED, gpu, by };
    }
    return { stage: 'run', output: out.join('\n'), errors: said ?? '', exit: said ? 1 : 0, ms, stopped: null, gpu, by };
  } catch (error) {
    return { ...came, stage: 'run', ms: performance.now() - began, output: out.join('\n'), errors: (error as Error).message, gpu, by };
  } finally {
    clearTimeout(late);
    for (const one of made) one.destroy();
  }
}
