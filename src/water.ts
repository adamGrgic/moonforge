// The sky seen in still water: a backdrop scene on moonglass's layer, which decides how often it draws, rests it while nobody
// looks and keeps it still with reduced motion. Clouds made of noise drift over a surface that barely moves. It is drawn at
// half the size and laid over the window, since nothing in it is sharp.

import type { Pace } from '../../moonglass/src/core/backdrop.ts';
import { CALM_SPEED } from '../../moonglass/src/core/backdrop.ts';
import type { BackdropScene, SceneEngine, SceneSize } from '../../moonglass/src/backdrop/index.ts';
import { shader } from '../../moonglass/src/gpu/index.ts';
import type { Device, Target } from '../../moonglass/src/gpu/index.ts';

const sky = shader({
  name: 'sky in water',
  inputs: 0,
  uniforms: 4,
  glsl: `#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColour;
layout(std140) uniform U { float time; float aspect; float day; float spare; };

float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
const mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
float cloud(vec2 p) {
  float sum = 0.0, part = 0.5;
  for (int k = 0; k < 5; k++) { sum += part * noise(p); p = turn * p * 2.03 + 7.1; part *= 0.5; }
  return sum;
}

void main() {
  // The water lies flat: the top of the window is far away, the foot of it near.
  float near = uv.y;
  float far = 1.0 / (0.46 + near * 0.50);
  vec2 at = vec2((uv.x - 0.5) * aspect * far, far * 2.4);

  // Long slow swells, and ripples wider than they are deep, stronger close by.
  float swell = noise(vec2(at.x * 1.3, at.y * 3.2 + time * 0.10)) - 0.5;
  float ripple = noise(vec2(at.x * 7.0 + time * 0.05, at.y * 34.0 - time * 0.22)) - 0.5;
  vec2 bent = at + vec2(swell * 0.12 + ripple * 0.030, swell * 0.07 + ripple * 0.055) * (0.35 + near);

  vec2 wind = vec2(time * 0.011, time * 0.004);
  float folds = cloud(bent * 0.9 + wind * 0.6 + 3.0);
  float body = cloud(bent * 1.15 + wind + (folds - 0.5) * 1.5);
  float thick = smoothstep(0.45, 0.70, body);
  float lit = smoothstep(0.35, 0.85, cloud(bent * 1.15 + wind + (folds - 0.5) * 1.5 + vec2(0.10, -0.14)));

  vec3 deep = mix(vec3(0.022, 0.044, 0.084), vec3(0.64, 0.74, 0.84), day);
  vec3 high = mix(vec3(0.050, 0.100, 0.170), vec3(0.80, 0.87, 0.93), day);
  vec3 shade = mix(vec3(0.150, 0.200, 0.300), vec3(0.86, 0.89, 0.93), day);
  vec3 bright = mix(vec3(0.520, 0.520, 0.590), vec3(1.00, 0.985, 0.97), day);
  vec3 blush = mix(vec3(0.130, 0.055, 0.045), vec3(0.05, -0.005, -0.03), day);

  vec3 c = mix(high, deep, smoothstep(0.0, 1.0, near));
  vec3 puff = mix(bright, shade, lit) + blush * (1.0 - lit) * smoothstep(0.75, 0.15, near);
  c = mix(c, puff, thick * mix(0.86, 0.94, day));

  // The surface itself: a thin gleam where a ripple tilts, and the near water darker, as one looks down into it.
  float gleam = smoothstep(0.30, 0.50, ripple + swell * 0.35) * (0.25 + near);
  c += gleam * mix(0.030, 0.035, day);
  c *= mix(1.0, mix(0.80, 0.95, day), smoothstep(0.5, 1.0, near));
  c += (hash(uv * 911.7) - 0.5) * 0.010; // a grain too fine to see, so that the dark has no bands
  outColour = vec4(c, 1.0);
}`,
});

const laid = shader({
  name: 'laid over the window',
  inputs: 1,
  uniforms: 0,
  glsl: `#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColour;
uniform sampler2D input0;
void main() { outColour = texture(input0, uv); }`,
});

export interface WaterOptions {
  /** By day, or by night. */
  day: boolean;
}

export function water(options: WaterOptions): BackdropScene<WaterOptions> {
  return { name: 'water', options, build: (device) => engine(device, options), remake: water };
}

function engine(device: Device, first: WaterOptions): SceneEngine {
  let { day } = first;
  let time = 40;
  let size: SceneSize | null = null;
  let half: Target | null = null;
  return {
    resize(next) {
      size = next;
      half?.dispose();
      half = device.target(Math.max(1, Math.ceil(next.pixelWidth / 2)), Math.max(1, Math.ceil(next.pixelHeight / 2)));
    },
    step(dt, pace) {
      time += dt * pace.speed;
    },
    draw() {
      if (!size || !half) return;
      device.pass(sky, { into: half, uniforms: [time, size.width / Math.max(1, size.height), day ? 1 : 0, 0] });
      device.pass(laid, { into: 'screen', inputs: [half] });
    },
    configure(scene) {
      day = (scene.options as WaterOptions).day;
      return true;
    },
    still: (pace: Pace) => pace.speed <= CALM_SPEED,
    clearInside: () => false,
    stats: () => ({ things: 1 }),
    dispose: () => half?.dispose(),
  };
}
