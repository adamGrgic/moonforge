// The learner's shader: the few lines they write put into a whole one, what the compiler says of it as lines of theirs, and
// an engine on moonglass's GPU surface that keeps the last good picture while there is a mistake.

import type { CodeProblem } from '../../moonglass/src/core/code.ts';
import { gpuSurface, shader } from '../../moonglass/src/gpu/index.ts';
import type { Device, GpuHandle, Shader } from '../../moonglass/src/gpu/index.ts';
import type { FrameScheduler } from '../../moonglass/src/core/frames.ts';
import type { Dots } from './labs.ts';

const BEFORE = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 mfOut;
layout(std140) uniform U { float time; float mfAspect; float size; float glow; };
#line 1
`;
const AFTER = `
#line 100001
void main() {
  vec2 p = vec2((uv.x * 2.0 - 1.0) * max(mfAspect, 1.0), (1.0 - uv.y * 2.0) / min(mfAspect, 1.0));
  mfOut = vec4(clamp(colour(p), 0.0, 1.0), 1.0);
}`;

let made = 0;
export const shaderOf = (code: string): Shader => shader({ name: `yours ${(made += 1)}`, inputs: 0, uniforms: 4, glsl: BEFORE + code + AFTER });

/** What the compiler said, as mistakes on the learner's own lines. */
export function mistakes(said: string, code: string): CodeProblem[] {
  const last = code.trimEnd().split('\n').length;
  const found = new Map<number, CodeProblem>();
  for (const [, at, words] of said.matchAll(/ERROR:\s*\d+:(\d+):\s*([^\n\0]+)/g)) {
    const line = Math.min(Number(at), last);
    if (!found.has(line)) found.set(line, { line, says: plain(words!.trim(), Number(at) > last) });
  }
  return found.size ? [...found.values()] : [{ line: 1, says: said.replace(/\0/g, '').trim() || 'The graphics card refused this, and did not say why.' }];
}

/** The compiler's words said for somebody learning, where they are known; else as they came. */
function plain(words: string, after: boolean): string {
  const named = /'([^']+)'\s*:\s*(.*)/.exec(words);
  if (after && /colour/.test(words)) return 'There has to be a function called colour that takes a vec2 and gives a vec3.';
  if (after) return 'Something is not closed: look for a missing } or ).';
  if (!named) return words;
  const [, what, why] = named;
  if (/undeclared identifier/.test(why!)) return `Nothing is called ${what} here. Is it spelled as it was made?`;
  if (/no matching overloaded function/.test(why!)) return `Nothing called ${what} takes what it was given here. Is it spelled right?`;
  if (/syntax error/.test(why!)) return `Something is missing just before ${what}. Often it is a ; at the end of the line above.`;
  if (/wrong operand types/.test(why!)) return `${what} cannot join these two: a whole number such as 2 has to be written 2.0 here.`;
  if (/cannot convert/.test(why!)) return 'This gives another kind of value than is wanted here. A whole number such as 2 is written 2.0.';
  return `${what}: ${why}`;
}

/** What the picture is drawn with, besides the code. */
export interface Light {
  size: number;
  glow: number;
  /** Whether time goes on. */
  moving: boolean;
}

export class Picture {
  private good: Shader | null = null;
  private asked = 0;
  private time = 0;
  private device: Device | null = null;
  private handle: GpuHandle | null = null;
  private readonly told: (problems: CodeProblem[]) => void;
  private readonly light: () => Light;
  private code: string;

  constructor(code: string, light: () => Light, told: (problems: CodeProblem[]) => void) {
    this.code = code;
    this.light = light;
    this.told = told;
  }

  /** Tries the code: drawn where it is good, and where it is not the last good picture stays and what is wrong is told. */
  async write(code: string): Promise<void> {
    this.code = code;
    const { device } = this;
    if (!device) return;
    const asked = (this.asked += 1);
    const next = shaderOf(code);
    try {
      await device.prepare(next);
      if (asked !== this.asked) return;
      this.good = next;
      this.told([]);
      this.handle?.invalidate();
    } catch (error) {
      if (asked === this.asked) this.told(mistakes((error as Error).message, code));
    }
  }

  again(): void {
    this.handle?.invalidate();
  }

  /** A small picture of the last good code at its beginning, for a check to look at. */
  async dots(): Promise<Dots | null> {
    const { device, good } = this;
    if (!device || !good) return null;
    const size = 64;
    const target = device.target(size, size);
    try {
      device.pass(good, { into: target, uniforms: [0, 1, 0.4, 0] });
      const { data } = await device.read(target);
      return { size, bright: Float32Array.from({ length: size * size }, (_, at) => (data[at * 4]! + data[at * 4 + 1]! + data[at * 4 + 2]!) / 765) };
    } finally {
      target.dispose();
    }
  }

  surface(frames: FrameScheduler, tier: () => 'full' | 'reduced' | 'flat', report: (why: string | null) => void) {
    return gpuSurface(
      {
        frames,
        tier,
        ask: { force: 'webgl2' },
        badge: false,
        leastDetail: 1,
        moving: () => this.light().moving && this.good !== null,
        report: (device, why) => {
          this.device = device;
          report(device ? null : why);
        },
        build: async (device) => {
          this.device = device;
          this.good = null;
          await this.write(this.code);
          return {
            draw: (width, height, _tier, dt) => {
              if (!this.good) return;
              const { size, glow, moving } = this.light();
              if (moving) this.time += dt;
              device.pass(this.good, { into: 'screen', uniforms: [this.time, width / height, size, glow] });
            },
          };
        },
      },
      (handle) => (this.handle = handle),
    );
  }
}
