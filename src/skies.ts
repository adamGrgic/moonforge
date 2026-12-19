// The skies behind the bench: backdrop scenes on moonglass's layer, which decides how often one draws, rests it while nobody
// looks and keeps it still with reduced motion. Each is one shader of noise, with no picture in it: moonlight in a clear sky
// over still water, the ground of the moon going by under a low orbit, and clouds seen in water. Each has a night and a day.
// They are drawn at half the size and laid over the window, since nothing in them is sharp.

import type { Pace } from '../../moonglass/src/core/backdrop.ts';
import { CALM_SPEED } from '../../moonglass/src/core/backdrop.ts';
import type { BackdropScene, SceneEngine, SceneSize } from '../../moonglass/src/backdrop/index.ts';
import { shader } from '../../moonglass/src/gpu/index.ts';
import type { Device, Target } from '../../moonglass/src/gpu/index.ts';

const HEAD = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColour;
layout(std140) uniform U { float time; float aspect; float day; float room; };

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
// Words are read over this. By night nothing is brighter than they can stand, but what shines, and that only where there is
// room: no words over it. There it is let shine through the veil that lies over the window.
vec3 kept(vec3 c, float shines) {
  float l = max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.0001);
  vec3 held = c * (l > 0.34 ? (0.34 + (l - 0.34) * 0.26) / l : 1.0);
  return mix(mix(held, c * 2.05, shines * room), c, day);
}
// A grain too fine to see, so that the dark has no bands.
float grain() { return (hash(uv * 911.7) - 0.5) * 0.010; }
// Stars, each a dot of its own brightness; p in window heights.
float stars(vec2 p) {
  vec2 g = p * 46.0, i = floor(g);
  float one = hash(i + 3.7);
  vec2 at = 0.2 + 0.6 * vec2(hash(i + 11.3), hash(i + 27.1));
  return one > 0.86 ? smoothstep(0.075, 0.0, length(fract(g) - at)) * (one - 0.84) * 5.0 : 0.0;
}
`;

const CLOUDS = `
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
  outColour = vec4(c + grain(), 1.0);
}`;

const MOONLIGHT = `
// Where the light comes from, in window heights from the top left corner: a moon over the window, never seen itself.
vec2 moon() { return vec2(aspect * 0.76, -0.20); }

// Everything over the water, at a place in window heights.
vec3 above(vec2 p, float sharp) {
  vec2 from = p - moon();
  float d = length(from * vec2(0.72, 1.0));

  vec3 top = mix(vec3(0.012, 0.018, 0.034), vec3(0.70, 0.765, 0.835), day);
  vec3 low = mix(vec3(0.055, 0.080, 0.125), vec3(0.885, 0.895, 0.905), day);
  vec3 c = mix(top, low, smoothstep(0.0, 0.80, p.y));
  c += stars(p) * sharp * (1.0 - day) * smoothstep(0.74, 0.30, p.y) * smoothstep(0.22, 0.75, d) * 1.1;

  // Its light in the air, falling off over the whole sky.
  vec3 cool = mix(vec3(0.40, 0.48, 0.62), vec3(0.17, 0.16, 0.14), day);
  c += cool * (0.62 * exp(-d * 3.4) + 0.20 * exp(-d * 1.3));

  // No air to speak of, and no cloud: a thin sheet of dust, seen through, thickest low over the horizon and drifting slowly.
  vec2 w = vec2(p.x * 0.75 + time * 0.005, p.y * 2.3 - time * 0.0012);
  float sheet = noise(w) * 0.68 + noise(w * 2.3 + 5.0) * 0.32;
  float settled = exp(-max(0.755 - p.y, 0.0) * 3.2);
  float dust = smoothstep(0.22, 0.85, sheet) * (0.10 + 0.90 * settled);
  vec3 lit = mix(mix(vec3(0.130, 0.148, 0.185), vec3(0.42, 0.45, 0.52), exp(-d * 1.5)), vec3(0.955, 0.950, 0.940), day);
  return mix(c, lit, dust * mix(0.26, 0.40, day));
}

void main() {
  const float HORIZON = 0.755;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec3 c;
  if (uv.y < HORIZON) c = above(p, 1.0);
  else {
    // Water: the sky upside down, pulled about by ripples that grow as they come nearer.
    float near = (uv.y - HORIZON) / (1.0 - HORIZON);
    float deep = 1.0 / (near + 0.05);
    float a = noise(vec2(p.x * deep * 1.5 + time * 0.10, deep * 7.0 + time * 0.55)) - 0.5;
    float b = noise(vec2(p.x * deep * 4.5 - time * 0.16, deep * 19.0 + time * 0.9)) - 0.5;
    float tilt = a * 0.7 + b * 0.5;
    vec2 mirrored = vec2(p.x + tilt * (0.020 + near * 0.085), HORIZON - (uv.y - HORIZON) * 1.75 - abs(tilt) * (0.05 + near * 0.30));
    c = above(mirrored, 0.15) * mix(vec3(0.70, 0.74, 0.80), vec3(0.95, 0.965, 0.98), day);
    // The path of light on it: ripples that happen to lean the right way.
    float path = exp(-pow((p.x - moon().x) / (0.10 + near * 0.26), 2.0));
    c += path * smoothstep(0.10, 0.36, tilt + 0.08) * mix(vec3(0.46, 0.49, 0.56), vec3(0.10), day) * (1.0 - near * 0.45);
  }
  // Mist where the two meet.
  c = mix(c, mix(vec3(0.115, 0.145, 0.200), vec3(0.93, 0.935, 0.94), day), 0.55 * exp(-abs(uv.y - HORIZON) * 26.0));
  outColour = vec4(kept(c, 0.0) + grain(), 1.0);
}`;

const ORBIT = `
const float HORIZON = 0.30;
vec2 earth() { return vec2(aspect * 0.60, 0.135); }
const float EARTH = 0.052;

// One crater in a cell, if it has one: a bowl, its raised rim and the dust thrown round it. Its middle keeps off the cell's
// edges, so that no neighbour has to be asked.
float crater(vec2 p) {
  vec2 i = floor(p);
  float one = hash(i + 5.3);
  if (one < 0.38) return 0.0;
  float r = mix(0.07, 0.30, one * one * hash(i + 9.9) + 0.12);
  vec2 at = 0.5 + (0.42 - r) * (2.0 * vec2(hash(i + 1.7), hash(i + 8.2)) - 1.0);
  vec2 off = fract(p) - at;
  float d = length(off) / r * (1.0 + (noise(p * 9.0) - 0.5) * 0.16);
  float bowl = d < 1.0 ? (d * d - 1.0) * 0.85 : 0.0;
  // Nothing is left of it at the edge of its cell, or the next one would begin with a step.
  vec2 in2 = min(fract(p), 1.0 - fract(p));
  return (bowl + 0.36 * exp(-pow((d - 1.0) / 0.20, 2.0))) * r * smoothstep(1.9, 1.2, d) * smoothstep(0.0, 0.07, min(in2.x, in2.y));
}

// How high the ground is; what is too small to be seen from here is left out by fade.
float ground(vec2 p, float fade) {
  float h = (cloud(p * 0.55) - 0.5) * 0.62;
  h += crater(turn * p * 0.50 + 3.0) * 1.15;
  h += crater(p * 1.15 + 17.0) * 0.50 * smoothstep(0.0, 0.35, fade);
  h += crater(turn * turn * p * 2.9 + 31.0) * 0.20 * fade;
  h += crater(turn * p * 7.3 + 47.0) * 0.075 * fade * fade;
  h += (cloud(p * 5.0) - 0.5) * 0.055 * fade;
  return h;
}

void main() {
  vec2 p = vec2(uv.x * aspect, uv.y);
  // The horizon of a small world: it curves, and hills stand on it.
  float x = uv.x - 0.5;
  float edge = HORIZON + x * x * 0.16 - 0.022 * cloud(vec2(p.x * 3.0 + time * 0.0016, 4.0)) - 0.006 * noise(vec2(p.x * 21.0 + time * 0.011, 1.0));
  vec3 c;
  float shines = 0.0;
  if (uv.y < edge) {
    shines = smoothstep(1.5, 1.1, length((p - earth()) / EARTH));
    // No air: the sky is black to the very ground, and the stars do not twinkle.
    c = mix(vec3(0.008, 0.010, 0.017), mix(vec3(0.80, 0.83, 0.87), vec3(0.91, 0.92, 0.935), uv.y / HORIZON), day);
    c += stars(p) * (1.0 - day) * 0.85;
    // The Earth, a lit crescent: sea, cloud and the thin blue of its air.
    vec2 e = (p - earth()) / EARTH;
    float d = length(e);
    vec3 air = vec3(0.16, 0.34, 0.62);
    c += air * mix(0.55, 0.0, day) * exp(-max(d - 1.0, 0.0) * 5.5) * smoothstep(-1.2, 0.8, dot(e, vec2(0.80, -0.60)));
    if (d < 1.03) {
      vec3 n = vec3(e, sqrt(max(0.0, 1.0 - d * d)));
      float lit = smoothstep(-0.10, 0.55, dot(n, normalize(vec3(0.80, -0.52, 0.22))));
      float white = smoothstep(0.48, 0.66, cloud(e * vec2(1.7, 3.3) + vec2(time * 0.004, 5.0)));
      vec3 sea = mix(vec3(0.07, 0.19, 0.42), vec3(0.80, 0.85, 0.90), white * 0.85);
      vec3 world = mix(sea * (lit * 0.92 + 0.02), mix(vec3(0.76, 0.81, 0.87), vec3(0.55, 0.69, 0.85), lit * (1.0 - white * 0.7)), day);
      c = mix(c, world, smoothstep(1.03, 0.98, d));
    }
  } else {
    // The ground goes by under us, slowly, lit by a sun low on the left.
    float below = uv.y - edge;
    float deep = 0.36 / (below + 0.026);
    vec2 at = vec2((uv.x - 0.5) * aspect * deep * 1.5, deep * 1.35 + time * 0.020);
    float fade = smoothstep(4.6, 0.9, deep);
    float s = 0.006 + deep * deep * 0.0042;
    float h = ground(at, fade);
    float hx = ground(at + vec2(s, 0.0), fade) - h;
    float hy = ground(at + vec2(0.0, s), fade) - h;
    vec3 n = normalize(vec3(-hx / s, -hy / s, 1.05));
    vec3 sun = normalize(vec3(-0.80, 0.34, 0.40));
    float lit = max(0.0, dot(n, sun));
    // A long shadow's worth of dark behind whatever stands up towards the sun.
    float stands = ground(at + sun.xy * 0.16, fade) - h;
    lit *= 1.0 - 0.70 * smoothstep(0.05, 0.19, stands);
    float dust = 0.82 + (cloud(at * 1.7 + 20.0) - 0.5) * 0.65;
    vec3 night = vec3(0.016, 0.019, 0.027) + lit * dust * vec3(0.50, 0.495, 0.50);
    vec3 noon = mix(vec3(0.765, 0.785, 0.815), vec3(0.985, 0.98, 0.97), clamp(lit * dust * 1.25, 0.0, 1.0));
    c = mix(night, noon, day);
    // Far ground is fainter and nearly even, close by it is darker, as one looks straight down.
    c = mix(c, mix(vec3(0.165, 0.166, 0.176), vec3(0.88, 0.885, 0.895), day), smoothstep(2.2, 8.0, deep) * 0.92);
    c *= mix(1.0, mix(0.70, 0.97, day), smoothstep(0.25, 0.75, below));
    // The horizon's own edge, softened by the width of a dot.
    c = mix(mix(vec3(0.010, 0.012, 0.019), vec3(0.91, 0.92, 0.935), day), c, smoothstep(0.0, 0.0035, below));
  }
  outColour = vec4(kept(c, shines) + grain(), 1.0);
}`;

/** The skies there are, in the order they are offered. */
export const SKIES = [
  // `shines`: where the Earth stands (a share of the width, a share of the height) and how far its
  // brightness reaches, in heights: words nearer than that dim it.
  { id: 'moonlight', name: 'Moonlight', glsl: MOONLIGHT, shines: null },
  { id: 'orbit', name: 'Low orbit', glsl: ORBIT, shines: [0.6, 0.135, 0.08] },
  { id: 'clouds', name: 'Clouds in water', glsl: CLOUDS, shines: null },
] as const;
export type SkyId = (typeof SKIES)[number]['id'];
export const skyOf = (id: string | null): SkyId => SKIES.find((one) => one.id === id)?.id ?? 'moonlight';

const drawn = Object.fromEntries(SKIES.map(({ id, glsl }) => [id, shader({ name: id, inputs: 0, uniforms: 4, glsl: HEAD + glsl })])) as Record<SkyId, ReturnType<typeof shader>>;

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

export interface SkyOptions {
  sky: SkyId;
  /** By day, or by night. */
  day: boolean;
  /** What the words stand on now, as boxes in the window: what shines dims while one of them is over it. */
  words?: () => Iterable<DOMRect>;
}

export function skyScene(options: SkyOptions): BackdropScene<SkyOptions> {
  return { name: options.sky, options, build: (device) => engine(device, options), remake: skyScene };
}

const still = (pace: Pace) => pace.speed <= CALM_SPEED;

function engine(device: Device, first: SkyOptions): SceneEngine {
  let { day } = first;
  let time = 40;
  // How much room what shines has, going softly from none to all; asked twice a second.
  let room = 0;
  let wanted = 0;
  let asked = Infinity;
  const clear = (): number => {
    const { shines } = SKIES.find((one) => one.id === first.sky)!;
    if (!shines || !size || !first.words) return 0;
    const [x, y, r] = [shines[0] * size.width, shines[1] * size.height, shines[2] * size.height];
    for (const box of first.words()) if (box.width && Math.hypot(x - Math.max(box.left, Math.min(x, box.right)), y - Math.max(box.top, Math.min(y, box.bottom))) < r) return 0;
    return 1;
  };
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
      asked += dt;
      if (asked > 0.5) {
        const before = asked;
        asked = 0;
        wanted = clear();
        if (before === Infinity) room = wanted;
      }
      room += (wanted - room) * Math.min(1, dt * 2.5);
    },
    // Drawn once and left so, nothing in it can dim as words come over it: it shines for nobody then.
    draw(pace) {
      if (!size || !half) return;
      device.pass(drawn[first.sky], { into: half, uniforms: [time, size.width / Math.max(1, size.height), day ? 1 : 0, still(pace) ? 0 : room] });
      device.pass(laid, { into: 'screen', inputs: [half] });
    },
    configure(scene) {
      const next = scene.options as SkyOptions;
      if (next.sky !== first.sky) return false;
      ({ day } = next);
      return true;
    },
    still,
    clearInside: () => false,
    stats: () => ({ things: 1 }),
    dispose: () => half?.dispose(),
  };
}
