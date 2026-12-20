// The pictures of a notebook's shaders: one graphics device draws them all, each into a picture of its own that the next may read, and
// hands each to its place on the page. A page may have few devices, and a notebook any number of pictures.

import type { CodeProblem } from '../../moonglass/src/core/code.ts';
import type { FrameScheduler } from '../../moonglass/src/core/frames.ts';
import { acquire, shader } from '../../moonglass/src/gpu/index.ts';
import type { Device, Shader, Target, Texture } from '../../moonglass/src/gpu/index.ts';
import type { Light } from './shader.ts';
import { mistakes, shaderOf } from './shader.ts';

export const WIDE = 800;
export const TALL = 500;

export interface Print {
  /** Which piece it is of. */
  at: number;
  code: string;
  /** What `picture(p)` is in it: another print, the engine's picture, or nothing. */
  reads: { print: number } | { width: number; height: number; data: ArrayBuffer } | null;
}

const COPY = shader({ name: 'a print shown', inputs: 1, uniforms: 0, glsl: '#version 300 es\nprecision highp float;\nin vec2 uv;\nout vec4 o;\nuniform sampler2D input0;\nvoid main() { o = texture(input0, uv); }' });
const MOVES = /\btime\b/;

export class Prints {
  private device: Device | null = null;
  private starting: Promise<void> | null = null;
  private readonly canvas = new OffscreenCanvas(WIDE, TALL);
  private prints: readonly Print[] = [];
  /** Each code as it was compiled, or what is wrong with it. */
  private readonly made = new Map<string, Shader | CodeProblem[]>();
  /** The last that was good of each piece, shown while there is a mistake in it. */
  private readonly good = new Map<number, Shader>();
  private readonly targets = new Map<number, Target>();
  private readonly pictures = new Map<ArrayBuffer, Texture>();
  private readonly shown = new Map<number, HTMLCanvasElement>();
  private nothing: Texture | null = null;
  private time = 0;
  private due = false;
  private readonly frames: FrameScheduler;
  private readonly light: () => Light;
  private readonly told: () => void;
  private readonly letGo: (() => void)[];
  /** Told as a frame has been drawn; `owes` says it was not looked at, and asks for another. */
  onDrawn: () => void = () => {};
  owes = false;
  /** Why there are none, where there can be none. */
  none: string | null = null;

  constructor(frames: FrameScheduler, light: () => Light, told: () => void) {
    this.frames = frames;
    this.light = light;
    this.told = told;
    this.letGo = [frames.onFrame((dt) => this.frame(dt)), frames.keepGoing(() => this.moving)];
  }

  private get moving(): boolean {
    return this.shown.size > 0 && this.light().moving && !document.hidden && this.prints.some((one) => MOVES.test(one.code));
  }

  problems = (code: string): CodeProblem[] => {
    const made = this.made.get(code);
    return Array.isArray(made) ? made : [];
  };

  /** Where a piece's picture is on the page. */
  readonly place = (at: number) => (canvas: HTMLCanvasElement | null): void => {
    if (canvas) this.shown.set(at, canvas);
    else this.shown.delete(at);
    this.again();
  };

  again = (): void => {
    this.due = true;
    this.frames.invalidate();
  };

  set(prints: readonly Print[]): void {
    this.prints = prints;
    if (!prints.length) return;
    this.starting ??= acquire(this.canvas, { force: 'webgl2' }).then(
      (device) => {
        this.device = device;
        device.size(WIDE, TALL);
        this.nothing = device.texture(new ImageData(1, 1));
      },
      (error: Error) => {
        this.none = error.message;
        this.told();
      },
    );
    void this.starting.then(() => this.compile());
  }

  private async compile(): Promise<void> {
    const { device } = this;
    if (!device) return;
    for (const { at, code } of this.prints) {
      if (!code.trim()) {
        this.good.delete(at);
        continue;
      }
      if (!this.made.has(code)) {
        const one = shaderOf(code);
        try {
          await device.prepare(one);
          this.made.set(code, one);
        } catch (error) {
          this.made.set(code, mistakes((error as Error).message, code));
        }
        this.told();
      }
      const made = this.made.get(code)!;
      if (!Array.isArray(made)) this.good.set(at, made);
    }
    this.again();
  }

  private textureOf(reads: Print['reads']): Texture {
    if (!reads) return this.nothing!;
    if ('print' in reads) return this.targets.get(reads.print) ?? this.nothing!;
    let one = this.pictures.get(reads.data);
    if (!one) {
      // Those of pictures that are no more are let go as a new one comes.
      const used = new Set(this.prints.map((each) => (each.reads && 'data' in each.reads ? each.reads.data : null)));
      for (const [data, texture] of this.pictures) if (!used.has(data)) (texture.dispose(), this.pictures.delete(data));
      one = this.device!.texture(new ImageData(new Uint8ClampedArray(reads.data), reads.width, reads.height));
      this.pictures.set(reads.data, one);
    }
    return one;
  }

  private frame(dt: number): void {
    const { device } = this;
    if (!device || !(this.due || this.moving)) return;
    this.due = false;
    const { size, glow, moving } = this.light();
    if (moving) this.time += dt;
    for (const { at, reads } of this.prints) {
      const one = this.good.get(at);
      if (!one) continue;
      let target = this.targets.get(at);
      if (!target) this.targets.set(at, (target = device.target(WIDE, TALL)));
      device.pass(one, { into: target, inputs: [this.textureOf(reads)], uniforms: [this.time, WIDE / TALL, size, glow] });
      const to = this.shown.get(at)?.getContext('2d');
      if (!to) continue;
      device.pass(COPY, { into: 'screen', inputs: [target] });
      to.drawImage(this.canvas, 0, 0);
    }
    this.owes = false;
    this.onDrawn();
    if (this.owes) (this.due = true, setTimeout(this.frames.invalidate, 60));
  }

  dispose(): void {
    for (const one of this.letGo) one();
    void this.starting?.then(() => this.device?.dispose());
  }
}
