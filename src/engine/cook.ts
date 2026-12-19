// A recipe carried out by the engine: every step in its turn from nothing, and after each what it said, how long it took, the layers
// there are and the picture as it is then. The worker does it for the page, and a test with no page at all.

import type { Step } from './recipe.ts';

/** What this takes of rocketfactory's `Engine`, as its WebAssembly gives it. */
export interface Engine {
  command(line: string): string;
  stroke_begin(line: string): string;
  stroke_to(samples: Float32Array): string;
  stroke_end(): string;
  state(): string;
  selection_picture(): string;
  make(x: number, y: number, scale: number, width: number, height: number, most: number): number;
  frame(x: number, y: number, scale: number, width: number, height: number): Uint32Array;
  said(): string;
  free(): void;
}

export interface Layer {
  id: number;
  name: string;
  kind: string;
  blend: string;
  opacity: number;
  visible: boolean;
  mask: boolean;
}

export interface Done {
  /** The step's place among them, the first being 0. */
  at: number;
  ok: boolean;
  said: string;
  /** Milliseconds the engine took to do it, and to make the picture of it after. */
  took: number;
  made: number;
  width: number;
  height: number;
  layers: Layer[];
  active: number | null;
  /** The edge of what is selected, as an SVG path in the document's pixels; empty where nothing is. */
  selected: string;
  /** The whole picture, no larger than it is shown: eight bits each of red, green, blue and how solid it is. */
  picture: { width: number; height: number; data: ArrayBuffer } | null;
}

/** Longest side of a picture kept of a step. */
export const SIDE = 1024;

/** A stroke's samples as a hand would give them: six numbers each, at most so far apart, a few milliseconds between. */
export function samplesOf(path: NonNullable<Step['path']>): Float32Array {
  const out: number[] = [];
  let time = 0;
  const put = (x: number, y: number, press: number) => void out.push(x, y, press, 0, 0, (time += 4));
  path.forEach(([x, y, press], at) => {
    const was = path[at - 1];
    if (was) {
      const pieces = Math.min(400, Math.ceil(Math.hypot(x - was[0], y - was[1]) / 6));
      for (let n = 1; n < pieces; n += 1) put(was[0] + ((x - was[0]) * n) / pieces, was[1] + ((y - was[1]) * n) / pieces, was[2] + ((press - was[2]) * n) / pieces);
    }
    put(x, y, press);
  });
  return Float32Array.from(out);
}

const now = () => performance.now();
interface Reply {
  ok: boolean;
  said: string;
}

function carry(engine: Engine, step: Step): Reply {
  const said = (text: string) => JSON.parse(text) as Reply;
  if (!step.path) return said(engine.command(step.words));
  const begun = said(engine.stroke_begin(step.words));
  if (!begun.ok) return begun;
  const laid = said(engine.stroke_to(samplesOf(step.path)));
  const ended = said(engine.stroke_end());
  return laid.ok ? ended : laid;
}

/** Does every step, telling each as it is done; it ends at the first the engine refuses. */
export function cook(engine: Engine, steps: readonly Step[], told: (done: Done) => void): void {
  for (const [at, step] of steps.entries()) {
    const began = now();
    const reply = carry(engine, step);
    const took = now() - began;
    const state = JSON.parse(engine.state()) as { open: boolean; width: number; height: number; layers: Layer[]; active: number | null };
    const { width, height, layers, active } = state;
    let picture: Done['picture'] = null;
    const making = now();
    if (reply.ok && state.open) {
      const scale = Math.max(1, Math.max(width, height) / SIDE);
      const [wide, tall] = [Math.max(1, Math.round(width / scale)), Math.max(1, Math.round(height / scale))];
      while (engine.make(0, 0, scale, wide, tall, 64) > 0);
      const words = engine.frame(0, 0, scale, wide, tall);
      if (words.length) picture = { width: wide, height: tall, data: words.buffer as ArrayBuffer };
      else [reply.ok, reply.said] = [false, engine.said()];
    }
    const made = now() - making;
    const edge = JSON.parse(engine.selection_picture()) as { outline: string } | null;
    told({ at, ok: reply.ok, said: reply.said, took, made, width, height, layers, active, selected: edge?.outline ?? '', picture });
    if (!reply.ok) return;
  }
}
