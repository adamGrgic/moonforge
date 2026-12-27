// The learner's shader: the few lines they write put into a whole one, what the compiler says of it as lines of theirs, and
// an engine on moonglass's GPU surface that keeps the last good picture while there is a mistake.

import type { CodeProblem } from '../../moonglass/src/core/code.ts';
import { gpuSurface, shader } from '../../moonglass/src/gpu/index.ts';
import type { Device, GpuHandle, Shader, Texture } from '../../moonglass/src/gpu/index.ts';
import type { FrameScheduler } from '../../moonglass/src/core/frames.ts';
import type { Dots } from './labs.ts';

const BEFORE = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 mfOut;
// Only time is given: what else a shader draws with, such as how large a sun is, is a line of its own code.
layout(std140) uniform U { float time; float mfAspect; };
uniform sampler2D input0;
vec2 mfHalf() { return vec2(max(mfAspect, 1.0), 1.0 / min(mfAspect, 1.0)); }
// The engine's picture lies whole in the middle, as large as there is room for.
vec2 mfLies() {
  vec2 of = vec2(textureSize(input0, 0));
  vec2 one = of / min(of.x, of.y);
  vec2 room = mfHalf() / one;
  return one * min(room.x, room.y);
}
vec3 picture(vec2 p) {
  vec2 at = p / mfLies();
  if (max(abs(at.x), abs(at.y)) > 1.0) return vec3(0.0);
  vec4 of = textureLod(input0, vec2(at.x, -at.y) * 0.5 + 0.5, 0.0);
  return of.rgb * of.a;
}
#define pixel (2.0 * mfLies().y / float(textureSize(input0, 0).y))
`;
const AFTER = `
#line 100001
void main() {
  vec2 p = vec2((uv.x * 2.0 - 1.0) * max(mfAspect, 1.0), (1.0 - uv.y * 2.0) / min(mfAspect, 1.0));
  mfOut = vec4(clamp(colour(p), 0.0, 1.0), 1.0);
}`;

/** What a shader was given while the page had sliders for them, at the sliders' first places. A shader that uses one and does not
 *  make it itself is given it still, as a const it cannot change, so that what was written then draws as it did. */
export const ONCE_GIVEN: Readonly<Record<string, number>> = { size: 0.4, glow: 0.6 };
const TYPED = '(?:float|int|bool|[biu]?vec[234]|mat[234])';
/** The lines put before a shader's own code for what it uses of those and does not make: none for a shader that makes its own. */
export function givenFor(code: string): string {
  const own = code.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*$/gm, '');
  return Object.entries(ONCE_GIVEN)
    .filter(([name]) => new RegExp(`(?<![.\\w])${name}\\b`).test(own) && !new RegExp(`\\b${TYPED}\\s+${name}\\b|#define\\s+${name}\\b`).test(own))
    .map(([name, value]) => `const float ${name} = ${value.toFixed(1)};\n`)
    .join('');
}
/** The whole shader a lesson's few lines are put into: what is given, what it is not given and uses, its own code from line 1, and main. */
export const wholeOf = (code: string): string => `${BEFORE}${givenFor(code)}#line 1\n${code}${AFTER}`;

let made = 0;
export const shaderOf = (code: string): Shader => shader({ name: `yours ${(made += 1)}`, inputs: 1, uniforms: 2, glsl: wholeOf(code) });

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
  /** Whether time goes on: it does, unless the person turned animations off. */
  moving: boolean;
}

export class Picture {
  private good: Shader | null = null;
  private asked = 0;
  private time = 0;
  private device: Device | null = null;
  private handle: GpuHandle | null = null;
  /** What `picture` reads: a black dot where there is nothing. */
  private read: ImageData | null = null;
  private texture: Texture | null = null;
  private readonly told: (problems: CodeProblem[], code: string) => void;
  private readonly light: () => Light;
  private code: string;

  /** `told` hears of every code that is tried, whoever had it tried: what is wrong in it, and where nothing is, that it is drawn. */
  constructor(code: string, light: () => Light, told: (problems: CodeProblem[], code: string) => void) {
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
    // Nothing written yet is no mistake: there is nothing to draw.
    if (!code.trim()) {
      this.good = null;
      this.told([], code);
      return;
    }
    const next = shaderOf(code);
    try {
      await device.prepare(next);
      if (asked !== this.asked) return;
      this.good = next;
      this.told([], code);
      this.handle?.invalidate();
    } catch (error) {
      if (asked === this.asked) this.told(mistakes((error as Error).message, code), code);
    }
  }

  /** The picture a shader may read, as the engine made it. */
  reads(one: { width: number; height: number; data: ArrayBuffer } | null): void {
    this.read = one ? new ImageData(new Uint8ClampedArray(one.data), one.width, one.height) : null;
    if (this.read) this.texture?.update(this.read);
    this.again();
  }

  again(): void {
    this.handle?.invalidate();
  }

  /** A small picture of the last good code at its beginning, or at another time, for a check to look at. */
  async dots(time = 0): Promise<Dots | null> {
    const { device, good } = this;
    if (!device || !good) return null;
    const size = 64;
    const target = device.target(size, size);
    try {
      device.pass(good, { into: target, inputs: [this.texture!], uniforms: [time, 1] });
      const { data } = await device.read(target);
      return { size, bright: Float32Array.from({ length: size * size }, (_, at) => (data[at * 4]! + data[at * 4 + 1]! + data[at * 4 + 2]!) / 765), rgb: Float32Array.from({ length: size * size * 3 }, (_, at) => data[Math.floor(at / 3) * 4 + (at % 3)]! / 255) };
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
          this.texture = device.texture(this.read ?? new ImageData(1, 1));
          await this.write(this.code);
          return {
            draw: (width, height, _tier, dt) => {
              if (!this.good) return;
              if (this.light().moving) this.time += dt;
              device.pass(this.good, { into: 'screen', inputs: [this.texture!], uniforms: [this.time, width / height] });
            },
          };
        },
      },
      (handle) => (this.handle = handle),
    );
  }
}
