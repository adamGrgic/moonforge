workspace: gpus | GPUs
project: gpu6 | 8 · Light and depth

# Shadow
Back to pictures, with what you have learned. At the end of part 4 a ray went out from your eye, and found a ball on a floor.

Where is there shadow? Stand at the place the ray has found, and look **towards the sun**. If something is in the way, it is dark here. So send a second ray, with the very same marching.

Begin it a little way off the ground, or it hits the place where it stands.

- The picture is beside the lesson, on the right.

```sim
// A shadow ray marching towards the sun, seen from the side. Each step it asks `world` how near the nearest thing is, and goes that far:
// the circles. Watch it reach the ball and stop, a shadow, or get away to the sky, lit; and with no lift it never leaves the floor.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'sun', kind: 'number', default: 30, range: [15, 80, 1], says: 'How high the sun stands, in degrees' },
          { name: 'lift', kind: 'number', default: 0.02, range: [0, 0.1, 0.01], says: 'How far off the floor the ray begins' },
        ],
        measures: [{ name: 'gone' }, { name: 'nearest' }],
      },
      init(params) {
        const angle = (params.sun * Math.PI) / 180;
        return { from: [-1.6, params.lift], way: [Math.cos(angle), Math.sin(angle)], gone: 0, steps: [], end: null };
      },
      step(state) {
        if (state.end) return state;
        // The world: a floor at height 0, and a ball of radius 0.6 standing on it at x = 0.
        const at = [state.from[0] + state.way[0] * state.gone, state.from[1] + state.way[1] * state.gone];
        const near = Math.min(Math.hypot(at[0], at[1] - 0.6) - 0.6, at[1]);
        const steps = [...state.steps, { at, near }];
        if (near < 0.001) return { ...state, steps, end: 'shadow' };
        if (state.gone > 6 || steps.length > 60) return { ...state, steps, end: 'lit' };
        return { ...state, steps, gone: state.gone + near };
      },
      measures: (state) => ({ gone: state.gone, nearest: state.steps.length ? state.steps.at(-1).near : 0 }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const scale = Math.min(view.width / 4.4, (view.height - 40 - foot) / 2.4);
        const ox = view.width / 2;
        const oy = view.height - 44 - foot;
        const X = (x) => ox + x * scale;
        const Y = (y) => oy - y * scale;
        c.strokeStyle = view.look.line;
        c.beginPath();
        c.moveTo(0, Y(0));
        c.lineTo(view.width, Y(0));
        c.stroke();
        c.fillStyle = view.look.faint;
        c.beginPath();
        c.arc(X(0), Y(0.6), 0.6 * scale, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = view.look.dim;
        for (const one of state.steps) {
          c.beginPath();
          c.arc(X(one.at[0]), Y(one.at[1]), Math.max(0.5, one.near * scale), 0, Math.PI * 2);
          c.stroke();
        }
        c.strokeStyle = view.look.accent;
        c.beginPath();
        c.moveTo(X(state.from[0]), Y(state.from[1]));
        c.lineTo(X(state.from[0] + state.way[0] * state.gone), Y(state.from[1] + state.way[1] * state.gone));
        c.stroke();
        c.fillStyle = view.look.tints.yellow;
        c.beginPath();
        c.arc(X(state.from[0]), Y(state.from[1]), 4, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = state.end === 'shadow' ? (state.gone < 0.01 ? 'It stopped where it began:\nthe floor itself is in the way.' : `It met the ball after ${state.steps.length} steps: in shadow.`) : state.end === 'lit' ? `It got away after ${state.steps.length} steps: lit.` : `Step ${state.steps.length}: ${state.gone.toFixed(2)} along.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 14 - foot + 17 * at));
      },
      says: (state) => (state.end ? `The shadow ray ends: ${state.end}, after ${state.steps.length} steps.` : `${state.steps.length} steps along the shadow ray.`),
    },
  },
  { title: 'A shadow ray marching', steps: 64, rate: 6 },
);
```

**In practice.** Games know the fault that this small step prevents: dark speckles or stripes where a surface shades itself, called shadow acne. Too large a step has a price as well: the shadow comes loose from the thing that throws it.

> **Try it.** Put a second ball into `world`, higher and to the left. Its shadow comes by itself: you need not say a word about it.

```glsl start shadow.glsl
float world(vec3 at) {
  float ball = length(at - vec3(0.0, 0.0, 3.0)) - 1.0;
  return min(ball, at.y + 1.0);
}

float march(vec3 from, vec3 way) {
  float gone = 0.0;
  for (int i = 0; i < 90 && gone < 20.0; i++) gone += world(from + way * gone);
  return gone;
}

vec3 colour(vec2 p) {
  vec3 way = normalize(vec3(p, 1.5));
  float gone = march(vec3(0.0), way);
  if (gone > 20.0) return vec3(0.35, 0.5, 0.7);

  vec3 at = way * gone;
  vec2 e = vec2(0.001, 0.0);
  vec3 up = normalize(vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx)) - world(at));
  vec3 sun = normalize(vec3(cos(time), 1.5, -1.0));

  float light = max(dot(up, sun), 0.0);
  if (march(at + up * 0.01, sun) < 20.0) light = 0.0;      // something is in the way
  return vec3(0.9, 0.6, 0.4) * (light + 0.12);
}
```

## A lamp in a room
The sun is so far off that a ray towards it can go on for ever. A lamp is near. Here one hangs under a ceiling, and the light it gives falls off with the square of how far it is.

The shadow ray is the same as before, and now the floor and the ball are dark all over. Nothing is in front of the lamp: what is the ray finding?

Ask what `march` gives back, and what it should be compared with now.

> **Then.** Mend the shadow, so that the ball throws one on the floor and the rest is lit.

```glsl start lamp.glsl
const vec3 LAMP = vec3(1.2, 1.0, 2.0);

float world(vec3 at) {
  float ball = length(at - vec3(0.0, 0.0, 3.0)) - 1.0;
  return min(ball, min(at.y + 1.0, 1.6 - at.y));            // a floor, and a ceiling
}

float march(vec3 from, vec3 way) {
  float gone = 0.0;
  for (int i = 0; i < 90 && gone < 20.0; i++) gone += world(from + way * gone);
  return gone;
}

vec3 colour(vec2 p) {
  vec3 way = normalize(vec3(p, 1.5));
  float gone = march(vec3(0.0), way);
  if (gone > 20.0) return vec3(0.0);

  vec3 at = way * gone;
  vec2 e = vec2(0.001, 0.0);
  vec3 up = normalize(vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx)) - world(at));
  vec3 to = LAMP - at;                                       // from here to the lamp
  vec3 lamp = normalize(to);

  float light = max(dot(up, lamp), 0.0) * 3.0 / dot(to, to); // less, the further off
  if (march(at + up * 0.01, lamp) < 20.0) light = 0.0;       // something is in the way
  return vec3(1.0, 0.8, 0.55) * (light + 0.08);
}
```
```expect
at -0.15 -0.6 dark: The floor behind the ball, on the side away from the lamp, should be in the ball's shadow.
at 0.55 -0.6 lit: The floor beside the ball should be lit. Is the shadow ray still asked about 20, which is far past the lamp?
at 0.4 0.17 lit: The side of the ball that faces the lamp should be lit. A ray that goes on past the lamp finds the ceiling behind it.
at 0.25 0.85 lit: The ceiling near the lamp should be lit: nothing is between them.
```
```done
The ray only has to reach the lamp. What lies behind it casts no shadow here, and for the sun "behind" was so far off that 20 did.
```
```glsl answer
const vec3 LAMP = vec3(1.2, 1.0, 2.0);

float world(vec3 at) {
  float ball = length(at - vec3(0.0, 0.0, 3.0)) - 1.0;
  return min(ball, min(at.y + 1.0, 1.6 - at.y));            // a floor, and a ceiling
}

float march(vec3 from, vec3 way) {
  float gone = 0.0;
  for (int i = 0; i < 90 && gone < 20.0; i++) gone += world(from + way * gone);
  return gone;
}

vec3 colour(vec2 p) {
  vec3 way = normalize(vec3(p, 1.5));
  float gone = march(vec3(0.0), way);
  if (gone > 20.0) return vec3(0.0);

  vec3 at = way * gone;
  vec2 e = vec2(0.001, 0.0);
  vec3 up = normalize(vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx)) - world(at));
  vec3 to = LAMP - at;                                       // from here to the lamp
  vec3 lamp = normalize(to);

  float light = max(dot(up, lamp), 0.0) * 3.0 / dot(to, to); // less, the further off
  if (march(at + up * 0.01, lamp) < length(to)) light = 0.0;  // something is in the way
  return vec3(1.0, 0.8, 0.55) * (light + 0.08);
}
```

## Two lamps, two shadows
Your mended room is here again. Light adds up: two lamps are two shadow rays, each its own, and the two amounts of light added.

Before you add the second, put what one lamp gives in a function, `lit(at, up, lamp_at)`, so that it can be asked twice. Then hang a blue lamp at (−1.4, 1.2, 4.2), and add what each gives.

Where one lamp is hidden and the other is not, the shadow takes the colour of the lamp that still reaches it. Stage lights do this on purpose.

![A shadow ray to a lamp: from A it reaches the lamp and goes on to the ceiling; from B the ball is in the way](figures/p8-lamp.svg)

> **Then.** Add the blue lamp, of colour (0.35, 0.5, 1.0). Where is it dark, and where is it coloured?

```glsl start lamps.glsl on
```
```expect
at -0.6 -0.4 colour 0.29 0.36 0.64 within 0.12: The floor left of the ball is hidden from the warm lamp, and should be lit blue by the second. Is the blue lamp at (−1.4, 1.2, 4.2)?
at 0.6 -0.6 colour 0.76 0.61 0.42: The floor right of the ball should be lit warm, and not blue: the ball hides it from the blue lamp. Does the blue lamp's light ask its own shadow ray?
at -0.85 -0.85 colour 0.37 0.33 0.35: The floor near you is reached by both lamps, and their light should be added.
at -0.5 0.75 colour 0.52 0.63 1.0 within 0.12: The ceiling near the blue lamp should be lit blue.
```
```done
Two lamps, two shadow rays, and the light added. A third lamp costs a third ray, which is why games ration their lamps.
```
```glsl answer
const vec3 LAMP = vec3(1.2, 1.0, 2.0);
const vec3 BLUE = vec3(-1.4, 1.2, 4.2);

float world(vec3 at) {
  float ball = length(at - vec3(0.0, 0.0, 3.0)) - 1.0;
  return min(ball, min(at.y + 1.0, 1.6 - at.y));
}

float march(vec3 from, vec3 way) {
  float gone = 0.0;
  for (int i = 0; i < 90 && gone < 20.0; i++) gone += world(from + way * gone);
  return gone;
}

// How much of a lamp reaches this place: none where something is in the way.
float lit(vec3 at, vec3 up, vec3 lamp_at) {
  vec3 to = lamp_at - at;
  vec3 way = normalize(to);
  if (march(at + up * 0.01, way) < length(to)) return 0.0;
  return max(dot(up, way), 0.0) * 3.0 / dot(to, to);
}

vec3 colour(vec2 p) {
  vec3 way = normalize(vec3(p, 1.5));
  float gone = march(vec3(0.0), way);
  if (gone > 20.0) return vec3(0.0);

  vec3 at = way * gone;
  vec2 e = vec2(0.001, 0.0);
  vec3 up = normalize(vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx)) - world(at));
  vec3 warm = vec3(1.0, 0.8, 0.55) * lit(at, up, LAMP);
  vec3 blue = vec3(0.35, 0.5, 1.0) * lit(at, up, BLUE);
  return warm + blue + vec3(1.0, 0.8, 0.55) * 0.08;
}
```

# A soft shadow
Real shadows have soft edges, since the sun is no point but a disc. At the edge you see half of it.

To be exact, one would send many rays. Here is a trick that costs nothing: as the ray marches to the sun, `world` tells it at every step **how closely it passes** by things. A near miss, far along the way, means that a part of the sun is hidden.

So keep the least of `near / gone` on the way. `SIZE` says how large the sun is.

```sim
// The soft shadow's trick, step by step: as the ray marches towards the sun past a ball, each step sets near / gone / SIZE beside
// the least so far, and the least is how much of the sun is seen. Watch the least fall where the ray passes close, and how SIZE
// makes a near miss count for more.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'miss', kind: 'number', default: 0.1, range: [-0.2, 0.6, 0.02], says: 'How far above the top of the ball the ray would pass' },
          { name: 'size', kind: 'number', default: 0.1, range: [0.02, 0.4, 0.01], says: 'SIZE: how large the sun is' },
        ],
        measures: [{ name: 'least' }, { name: 'share' }],
      },
      init(params) {
        // A ray from the floor at the left, rising past the ball, that comes within 0.6 + miss of the ball's middle: it misses the ball
        // by `miss`, or goes into it where miss is below 0.
        const from = [-2, 0.02];
        const toward = Math.atan2(0.6 - from[1], 0 - from[0]);
        const far = Math.hypot(0 - from[0], 0.6 - from[1]);
        const angle = toward + Math.asin(Math.max(-1, Math.min(1, (0.6 + params.miss) / far)));
        return { from, way: [Math.cos(angle), Math.sin(angle)], gone: 0.02, least: 1, share: 1, size: params.size, steps: [], end: null };
      },
      step(state) {
        if (state.end) return state;
        const at = [state.from[0] + state.way[0] * state.gone, state.from[1] + state.way[1] * state.gone];
        const near = Math.min(Math.hypot(at[0], at[1] - 0.6) - 0.6, at[1] + 0.02);
        if (near < 0.0005) return { ...state, least: 0, share: 0, end: 'hit', steps: [...state.steps, { at, near, share: 0 }] };
        const share = near / state.gone / state.size;
        const least = Math.min(state.least, share);
        const steps = [...state.steps, { at, near, share }];
        if (state.gone > 5 || steps.length > 60) return { ...state, steps, least, share, end: 'away' };
        return { ...state, steps, least, share, gone: state.gone + near };
      },
      measures: (state) => ({ least: state.least, share: Math.min(state.share, 1) }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const scale = Math.min(view.width / 5, (view.height - 60) / 2.2);
        const X = (x) => 24 + (x + 2) * scale;
        const Y = (y) => view.height - 50 - y * scale;
        c.strokeStyle = view.look.line;
        c.beginPath();
        c.moveTo(0, Y(0));
        c.lineTo(view.width, Y(0));
        c.stroke();
        c.fillStyle = view.look.faint;
        c.beginPath();
        c.arc(X(0), Y(0.6), 0.6 * scale, 0, Math.PI * 2);
        c.fill();
        for (const one of state.steps) {
          // Each step's share: bright where it says the sun is seen whole, dark where it says much is hidden.
          c.strokeStyle = one.share <= state.least + 1e-9 ? view.look.tints.orange : view.look.dim;
          c.beginPath();
          c.arc(X(one.at[0]), Y(one.at[1]), Math.max(0.5, one.near * scale), 0, Math.PI * 2);
          c.stroke();
        }
        c.strokeStyle = view.look.accent;
        c.beginPath();
        c.moveTo(X(state.from[0]), Y(state.from[1]));
        c.lineTo(X(state.from[0] + state.way[0] * state.gone), Y(state.from[1] + state.way[1] * state.gone));
        c.stroke();
        // How much of the sun this place sees, as a bar.
        c.fillStyle = view.look.faint;
        c.fillRect(view.width - 40, 16, 20, view.height - 80);
        c.fillStyle = view.look.tints.yellow;
        const seen = Math.max(0, Math.min(1, state.least));
        c.fillRect(view.width - 40, 16 + (1 - seen) * (view.height - 80), 20, seen * (view.height - 80));
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = state.end === 'hit' ? 'It met the ball: none of the sun is seen.' : `Step ${state.steps.length}: this share ${Math.min(state.share, 9).toFixed(2)},\nthe least so far ${Math.min(state.least, 1).toFixed(2)}.`;
        // On a narrow phone it goes in two lines, under the floor.
        const lines = view.width < 332 ? said.split('\n') : [said.replace('\n', ' ')];
        lines.forEach((line, at) => c.fillText(line, 12, view.height - 14 - 17 * (lines.length - 1 - at)));
      },
      says: (state) => `After ${state.steps.length} steps the least share is ${Math.min(state.least, 1).toFixed(2)}.`,
    },
  },
  { title: 'How much of the sun is seen', steps: 64, rate: 6, charts: ['least'] },
);
```

**In practice.** The soft part of a shadow is called the penumbra. In a total eclipse of the sun, people in the moon's penumbra see only a part of the sun covered. Those in the small dark middle see all of it covered.

> **Try it.** Change `SIZE` from 0.1 to 0.02 and 0.4. Where is the shadow sharp, and where is it soft, and why there?

```glsl start soft.glsl
const float SIZE = 0.1;

float world(vec3 at) {
  vec2 ring = vec2(length(at.xy - vec2(0.0, 0.2)) - 0.9, at.z - 3.0);
  return min(length(ring) - 0.25, at.y + 1.0);
}

float seen(vec3 from, vec3 sun) {
  float gone = 0.02, least = 1.0;
  for (int i = 0; i < 80 && gone < 15.0; i++) {
    float near = world(from + sun * gone);
    least = min(least, near / gone / SIZE);
    if (near < 0.0005) return 0.0;
    gone += near;
  }
  return least;
}

vec3 colour(vec2 p) {
  vec3 way = normalize(vec3(p, 1.5));
  float gone = 0.0;
  for (int i = 0; i < 90 && gone < 20.0; i++) gone += world(way * gone);
  if (gone > 20.0) return vec3(0.35, 0.5, 0.7);

  vec3 at = way * gone;
  vec2 e = vec2(0.001, 0.0);
  vec3 up = normalize(vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx)) - world(at));
  vec3 sun = normalize(vec3(cos(time * 0.5), 1.2, -0.8));
  float light = max(dot(up, sun), 0.0) * seen(at + up * 0.01, sun);
  return vec3(0.8, 0.75, 0.6) * (light + 0.12);
}
```

## Is the trick right?
It is cheap, but it is a trick. Here the picture is cut in two by a thin line. Right of it is the soft shadow you have. Left of it is to be the hard one, from `hard`, which says only 1 or 0.

Deep in shadow the two halves agree. Now read `seen` once more: it gives back 0 on a hit, as `hard` would, and otherwise the least of a share that begins at 1. So can the soft side ever be lighter than the hard one?

A real sun as wide as this would also lighten the inside of the hard shadow's edge. The trick only darkens the outside.

> **Then.** Write `hard`: march to the sun as `seen` does, 0 on a hit and 1 if it gets away. Where do the halves differ most?

```glsl start halves.glsl
const float SIZE = 0.1;

float world(vec3 at) {
  vec2 ring = vec2(length(at.xy - vec2(0.0, 0.2)) - 0.9, at.z - 3.0);
  return min(length(ring) - 0.25, at.y + 1.0);
}

float seen(vec3 from, vec3 sun) {
  float gone = 0.02, least = 1.0;
  for (int i = 0; i < 80 && gone < 15.0; i++) {
    float near = world(from + sun * gone);
    least = min(least, near / gone / SIZE);
    if (near < 0.0005) return 0.0;
    gone += near;
  }
  return least;
}

// 1 where nothing is in the way of the sun, and else 0.
float hard(vec3 from, vec3 sun) {
  return 1.0;
}

vec3 colour(vec2 p) {
  vec3 way = normalize(vec3(p, 1.5));
  float gone = 0.0;
  for (int i = 0; i < 90 && gone < 20.0; i++) gone += world(way * gone);
  if (gone > 20.0) return vec3(0.35, 0.5, 0.7);

  vec3 at = way * gone;
  vec2 e = vec2(0.001, 0.0);
  vec3 up = normalize(vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx)) - world(at));
  vec3 sun = normalize(vec3(cos(time * 0.5), 1.2, -0.8));
  float shade = p.x < 0.0 ? hard(at + up * 0.01, sun) : seen(at + up * 0.01, sun);
  float light = max(dot(up, sun), 0.0) * shade;
  vec3 line = abs(p.x) < 0.004 ? vec3(0.3) : vec3(0.0);
  return vec3(0.8, 0.75, 0.6) * (light + 0.12) + line;
}
```
```expect
at -0.7 -0.4 dark: Left of the line, the floor under the ring should be in its hard shadow. Does `hard` give 0 where the march meets something?
at -0.4 -0.4 above 0.5: Just outside the hard shadow, the left half should have the full light, as nothing is in the way. Does `hard` give 1 there, and not a share, as `seen` does?
at -0.5 -0.7 lit: The open floor on the left should be lit. Does `hard` give 1 once the march gets away?
```
```done
Outside the hard edge the trick darkens, and inside it nothing lightens. A real wide sun would do both, so the soft shadow here is a little too large.
```

```glsl answer
const float SIZE = 0.1;

float world(vec3 at) {
  vec2 ring = vec2(length(at.xy - vec2(0.0, 0.2)) - 0.9, at.z - 3.0);
  return min(length(ring) - 0.25, at.y + 1.0);
}

float seen(vec3 from, vec3 sun) {
  float gone = 0.02, least = 1.0;
  for (int i = 0; i < 80 && gone < 15.0; i++) {
    float near = world(from + sun * gone);
    least = min(least, near / gone / SIZE);
    if (near < 0.0005) return 0.0;
    gone += near;
  }
  return least;
}

// 1 where nothing is in the way of the sun, and else 0.
float hard(vec3 from, vec3 sun) {
  float gone = 0.02;
  for (int i = 0; i < 80 && gone < 15.0; i++) {
    float near = world(from + sun * gone);
    if (near < 0.0005) return 0.0;
    gone += near;
  }
  return 1.0;
}

vec3 colour(vec2 p) {
  vec3 way = normalize(vec3(p, 1.5));
  float gone = 0.0;
  for (int i = 0; i < 90 && gone < 20.0; i++) gone += world(way * gone);
  if (gone > 20.0) return vec3(0.35, 0.5, 0.7);

  vec3 at = way * gone;
  vec2 e = vec2(0.001, 0.0);
  vec3 up = normalize(vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx)) - world(at));
  vec3 sun = normalize(vec3(cos(time * 0.5), 1.2, -0.8));
  float shade = p.x < 0.0 ? hard(at + up * 0.01, sun) : seen(at + up * 0.01, sun);
  float light = max(dot(up, sun), 0.0) * shade;
  vec3 line = abs(p.x) < 0.004 ? vec3(0.3) : vec3(0.0);
  return vec3(0.8, 0.75, 0.6) * (light + 0.12) + line;
}
```


## Across the edge
Here is one row of the floor, left of the line, crossing the ring's shadow, each way worked out from the same shader. The hard shadow says 0.09 or 0.58, with nothing between. The soft one is never lighter, and is darker for a way outside the hard edge, most of all in the narrow gap between the two parts of the shadow.

| Across the floor | Hard | Soft |
|---:|---:|---:|
| −0.70 | 0.09 | 0.09 |
| −0.65 | 0.09 | 0.09 |
| −0.60 | 0.09 | 0.09 |
| −0.55 | 0.58 | 0.29 |
| −0.50 | 0.58 | 0.42 |
| −0.45 | 0.58 | 0.39 |
| −0.40 | 0.58 | 0.32 |
| −0.35 | 0.58 | 0.27 |
| −0.30 | 0.09 | 0.09 |

# Mirrors
What does a mirror show? What a ray finds that goes on from it at the same angle. `reflect(way, up)` turns the ray round, and then you simply march again.

So a picture with mirrors is a **loop**: march, take some colour, turn, march again. After a few times so little light is left that you may stop.

A processor would write this as a function that calls itself. A shader cannot: there is no pile of calls for a million threads. So everything becomes a loop.

```diagram
title: A picture with mirrors is a loop: each time round, a little colour is taken and less light is left
start(A ray from the eye):::0 --> march[March to what it meets]:::1
march -- nothing: the sky --> sky(Add the sky, and stop):::3
march -- a thing --> take[Take its own colour, as much as light is left]:::2
take --> turn[Turn the ray with reflect, and keep less light]:::2
turn -- again, at most TIMES --> march
```

How much light is left after each time round, for the balls, which mirror 0.85 of it, and for the floor, which mirrors 0.25:

| Times round | Left, from a ball | Left, from the floor |
|---:|---:|---:|
| 0 | 1 | 1 |
| 1 | 0.85 | 0.25 |
| 2 | 0.72 | 0.06 |
| 3 | 0.61 | 0.016 |
| 4 | 0.52 | 0.004 |
| 8 | 0.27 | 0.00002 |

**In practice.** Many games save this work, and look for the mirrored thing in the picture they have already drawn. What lies outside that picture is then missing from the mirror. This is called screen-space reflection.

> **Try it.** Set `TIMES` to 1, then 2, then 8. Look for yourself in the ball in the ball.

```glsl start mirror.glsl
const int TIMES = 4;

float ball(vec3 at, vec3 middle) { return length(at - middle) - 0.7; }

float world(vec3 at) {
  float a = ball(at, vec3(-0.8, -0.3, 3.2)), b = ball(at, vec3(0.8, -0.3 + 0.3 * sin(time), 3.2));
  return min(min(a, b), at.y + 1.0);
}

vec3 colour(vec2 p) {
  vec3 from = vec3(0.0), way = normalize(vec3(p, 1.5)), light = vec3(0.0);
  float left = 1.0;                                  // how much of the light still counts
  for (int bounce = 0; bounce < TIMES; bounce++) {
    float gone = 0.0;
    for (int i = 0; i < 70 && gone < 20.0; i++) gone += world(from + way * gone);
    vec3 sky = mix(vec3(0.75, 0.8, 0.85), vec3(0.15, 0.3, 0.6), max(way.y, 0.0));
    if (gone > 20.0) return light + left * sky;

    vec3 at = from + way * gone;
    vec2 e = vec2(0.001, 0.0);
    vec3 up = normalize(vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx)) - world(at));
    bool floor_ = at.y < -0.99;
    float square = mod(floor(at.x) + floor(at.z), 2.0);
    vec3 own = floor_ ? mix(vec3(0.12), vec3(0.8), square) : vec3(0.02, 0.05, 0.06);
    float mirror = floor_ ? 0.25 : 0.85;

    light += left * (1.0 - mirror) * own;
    left *= mirror;
    from = at + up * 0.01;
    way = reflect(way, up);
  }
  return light;
}
```

## Floors shine when you look along them
Look along a table from low down, and it mirrors the window. From above it does not. Glass, water and paint all do this, and the floor here is to do it too.

Straight on, a floor gives back about a twenty-fifth of the light. As the way you look goes flat along it, that rises to all of it, slowly at first and fast at the end: with the fifth power of `1.0 - straight`.

`straight` is worked out for you: 1 where you look straight at a place, and 0 where you look along it.

How much a floor mirrors, by how straight on it is seen:

| straight | How much it mirrors |
|---:|---:|
| 1 | 0.04 |
| 0.8 | 0.04 |
| 0.6 | 0.05 |
| 0.4 | 0.11 |
| 0.3 | 0.20 |
| 0.2 | 0.35 |
| 0.1 | 0.61 |
| 0.05 | 0.78 |
| 0 | 1 |

> **Then.** Give the floor that mirror in place of 0.25, and compare the near squares with the far ones.

```glsl start shine.glsl
const int TIMES = 4;

float ball(vec3 at, vec3 middle) { return length(at - middle) - 0.7; }

float world(vec3 at) {
  float a = ball(at, vec3(-0.8, -0.3, 3.2)), b = ball(at, vec3(0.8, -0.3 + 0.3 * sin(time), 3.2));
  return min(min(a, b), at.y + 1.0);
}

vec3 colour(vec2 p) {
  vec3 from = vec3(0.0), way = normalize(vec3(p, 1.5)), light = vec3(0.0);
  float left = 1.0;
  for (int bounce = 0; bounce < TIMES; bounce++) {
    float gone = 0.0;
    for (int i = 0; i < 70 && gone < 20.0; i++) gone += world(from + way * gone);
    vec3 sky = mix(vec3(0.75, 0.8, 0.85), vec3(0.15, 0.3, 0.6), max(way.y, 0.0));
    if (gone > 20.0) return light + left * sky;

    vec3 at = from + way * gone;
    vec2 e = vec2(0.001, 0.0);
    vec3 up = normalize(vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx)) - world(at));
    bool floor_ = at.y < -0.99;
    float square = mod(floor(at.x) + floor(at.z), 2.0);
    vec3 own = floor_ ? mix(vec3(0.12), vec3(0.8), square) : vec3(0.02, 0.05, 0.06);
    float straight = max(dot(-way, up), 0.0);           // 1 straight on, 0 along it
    float mirror = floor_ ? 0.25 : 0.85;

    light += left * (1.0 - mirror) * own;
    left *= mirror;
    from = at + up * 0.01;
    way = reflect(way, up);
  }
  return light;
}
```
```expect
at 0.98 -0.3 above 0.33: A dark square far off, seen along the floor, should shine with the sky in it. Does the mirror grow as `straight` goes to 0?
at -0.83 -0.67 below 0.225: A dark square near you, seen more from above, should mirror less than 0.25 did. Is it 0.04 straight on, rising with the fifth power of `1.0 - straight`?
at -0.83 -0.67 above 0.16: A dark square near you should still mirror a little, about a twenty-fifth. Is it `1.0 - straight` that is raised to the fifth power, and not `straight`?
```
```done
Near you the squares are their own colour, and far off they take on the sky. One number gave the floor the look of something polished.
```
```glsl answer
const int TIMES = 4;

float ball(vec3 at, vec3 middle) { return length(at - middle) - 0.7; }

float world(vec3 at) {
  float a = ball(at, vec3(-0.8, -0.3, 3.2)), b = ball(at, vec3(0.8, -0.3 + 0.3 * sin(time), 3.2));
  return min(min(a, b), at.y + 1.0);
}

vec3 colour(vec2 p) {
  vec3 from = vec3(0.0), way = normalize(vec3(p, 1.5)), light = vec3(0.0);
  float left = 1.0;
  for (int bounce = 0; bounce < TIMES; bounce++) {
    float gone = 0.0;
    for (int i = 0; i < 70 && gone < 20.0; i++) gone += world(from + way * gone);
    vec3 sky = mix(vec3(0.75, 0.8, 0.85), vec3(0.15, 0.3, 0.6), max(way.y, 0.0));
    if (gone > 20.0) return light + left * sky;

    vec3 at = from + way * gone;
    vec2 e = vec2(0.001, 0.0);
    vec3 up = normalize(vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx)) - world(at));
    bool floor_ = at.y < -0.99;
    float square = mod(floor(at.x) + floor(at.z), 2.0);
    vec3 own = floor_ ? mix(vec3(0.12), vec3(0.8), square) : vec3(0.02, 0.05, 0.06);
    float straight = max(dot(-way, up), 0.0);           // 1 straight on, 0 along it
    float mirror = floor_ ? 0.04 + 0.96 * pow(1.0 - straight, 5.0) : 0.85;

    light += left * (1.0 - mirror) * own;
    left *= mirror;
    from = at + up * 0.01;
    way = reflect(way, up);
  }
  return light;
}
```

# How games do it
Rays are the beautiful way. Nearly all games do it the other way round: the world is made of **triangles**, and for each triangle the card asks which dots lie in it.

A dot is inside if it is on the same side of all three edges. `edge(a, b, p)` is above 0 on the one side, and below on the other.

The same three numbers, divided by their sum, say how near the dot is to each corner. With those shares, colours are mixed, and pictures are laid on.

Cards have a part built for this. It does thousands of millions of dots a second.

![A dot p in a triangle cuts it in three: each part, against the whole, is the share of the corner opposite it](figures/p8-shares.svg)

**In practice.** A dot may lie exactly on an edge that two triangles share. Painted twice, it would show as a line in glass and other things you see through. A common cure is the top-left rule, which gives it to one triangle only.

> **Try it.** Find the one dot whose three shares are equal, and paint the dots near it white. Where is it, as the triangle turns?

```glsl start triangle.glsl
float edge(vec2 a, vec2 b, vec2 p) {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

vec3 colour(vec2 p) {
  float s = sin(time * 0.4), c_ = cos(time * 0.4);
  mat2 turn = mat2(c_, s, -s, c_);
  vec2 a = turn * vec2(-0.6, -0.6), b = turn * vec2(0.6, -0.6), c = turn * vec2(-0.6, 0.6);

  float to_a = edge(b, c, p), to_b = edge(c, a, p), to_c = edge(a, b, p);
  if (to_a < 0.0 || to_b < 0.0 || to_c < 0.0) return vec3(0.04, 0.05, 0.1);

  float whole = to_a + to_b + to_c;
  vec3 red = vec3(1.0, 0.3, 0.3), green = vec3(0.3, 1.0, 0.4), blue = vec3(0.3, 0.5, 1.0);
  return (to_a * red + to_b * green + to_c * blue) / whole;
}
```
```expect
at -0.2 -0.2 colour 1 1 1: Where the three shares are equal, the dot should be white. That is a third each: the middle of the triangle, a third of the way from each edge.
at -0.45 -0.45 below 0.9: Only the dots near the middle should be white, and not those near the corners. How near to a third must each share be?
at 0.004 -0.283 time 2 colour 1 1 1: After 2 seconds the triangle has turned, and its middle with it. Is the white place worked out from the shares, and not written as one place?
```
```done
The middle is where all three corners pull alike. As the triangle turns it goes with it, since the shares know only the corners.
```
```glsl answer
float edge(vec2 a, vec2 b, vec2 p) {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

vec3 colour(vec2 p) {
  float s = sin(time * 0.4), c_ = cos(time * 0.4);
  mat2 turn = mat2(c_, s, -s, c_);
  vec2 a = turn * vec2(-0.6, -0.6), b = turn * vec2(0.6, -0.6), c = turn * vec2(-0.6, 0.6);

  float to_a = edge(b, c, p), to_b = edge(c, a, p), to_c = edge(a, b, p);
  if (to_a < 0.0 || to_b < 0.0 || to_c < 0.0) return vec3(0.04, 0.05, 0.1);

  float whole = to_a + to_b + to_c;
  vec3 share = vec3(to_a, to_b, to_c) / whole;
  if (length(share - vec3(1.0 / 3.0)) < 0.05) return vec3(1.0);
  vec3 red = vec3(1.0, 0.3, 0.3), green = vec3(0.3, 1.0, 0.4), blue = vec3(0.3, 0.5, 1.0);
  return (to_a * red + to_b * green + to_c * blue) / whole;
}
```

## Which way round
Here a second triangle makes the square whole, with the corner `d`. Only, the square is half there.

`painted` draws one triangle over what was shown before. It is the same test for both. What differs is the order in which their corners are given: the first goes round one way, the second the other. Walk round each on paper and follow the sign of `edge`.

Cards do the same on purpose. The triangles of a closed shape all go round one way, seen from outside. One that goes round the other way is showing you its back, and it is skipped without a dot being painted.

![The same test for two triangles: one whose corners go round one way is painted, one that goes round the other is not](figures/p8-wound.svg)

> **Then.** Before you run it, decide which half will be missing. Then make it show, and leave the first triangle as it is.

```glsl start wound.glsl
float edge(vec2 a, vec2 b, vec2 p) {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

// One triangle over what was shown: its corners mixed red, green and blue.
vec3 painted(vec2 a, vec2 b, vec2 c, vec2 p, vec3 shown) {
  float to_a = edge(b, c, p), to_b = edge(c, a, p), to_c = edge(a, b, p);
  if (to_a < 0.0 || to_b < 0.0 || to_c < 0.0) return shown;
  float whole = to_a + to_b + to_c;
  vec3 red = vec3(1.0, 0.3, 0.3), green = vec3(0.3, 1.0, 0.4), blue = vec3(0.3, 0.5, 1.0);
  return (to_a * red + to_b * green + to_c * blue) / whole;
}

vec3 colour(vec2 p) {
  float s = sin(time * 0.4), c_ = cos(time * 0.4);
  mat2 turn = mat2(c_, s, -s, c_);
  vec2 a = turn * vec2(-0.6, -0.6), b = turn * vec2(0.6, -0.6), c = turn * vec2(-0.6, 0.6);
  vec2 d = turn * vec2(0.6, 0.6);

  vec3 shown = vec3(0.04, 0.05, 0.1);
  shown = painted(a, b, c, p, shown);
  shown = painted(c, d, b, p, shown);          // the other half of the square
  return shown;
}
```
```expect
at 0.4 0.4 above 0.3: The half of the square at the corner `d` should be painted. Which way round do its corners go, and which way does the first triangle's?
at -0.4 -0.4 above 0.3: The first triangle should be left as it was, and still be painted.
at 0.9 0.1 below 0.12: Outside the square nothing should be painted.
at 0.4 0.4 time 3 above 0.3: As the square turns, both halves should stay painted.
```
```done
Turned round, the second triangle shows its front, and the square is whole. A card skips half the triangles of a closed shape this way, unasked.
```
```glsl answer
float edge(vec2 a, vec2 b, vec2 p) {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

// One triangle over what was shown: its corners mixed red, green and blue.
vec3 painted(vec2 a, vec2 b, vec2 c, vec2 p, vec3 shown) {
  float to_a = edge(b, c, p), to_b = edge(c, a, p), to_c = edge(a, b, p);
  if (to_a < 0.0 || to_b < 0.0 || to_c < 0.0) return shown;
  float whole = to_a + to_b + to_c;
  vec3 red = vec3(1.0, 0.3, 0.3), green = vec3(0.3, 1.0, 0.4), blue = vec3(0.3, 0.5, 1.0);
  return (to_a * red + to_b * green + to_c * blue) / whole;
}

vec3 colour(vec2 p) {
  float s = sin(time * 0.4), c_ = cos(time * 0.4);
  mat2 turn = mat2(c_, s, -s, c_);
  vec2 a = turn * vec2(-0.6, -0.6), b = turn * vec2(0.6, -0.6), c = turn * vec2(-0.6, 0.6);
  vec2 d = turn * vec2(0.6, 0.6);

  vec3 shown = vec3(0.04, 0.05, 0.1);
  shown = painted(a, b, c, p, shown);
  shown = painted(b, d, c, p, shown);          // the other half of the square
  return shown;
}
```

## A pattern laid on
The shares can mix more than colours. Give each corner a **place on a pattern**, as if the square were a sheet of paper: (0, 0) at one corner and (1, 1) at the other. Mix those places by the shares, and each dot knows where on the paper it is.

From there, anything can be laid on: here a board of 8 × 8 squares, and in a game, a picture. This is how every wall and face in a game gets its look.

> **Then.** Mix `ua`, `ub` and `uc` by the shares into `uv`. Then give one corner another place, and watch the board stretch.

```glsl start laid.glsl
float edge(vec2 a, vec2 b, vec2 p) {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

// One triangle over what was shown, each corner with its place on the pattern.
vec3 painted(vec2 a, vec2 b, vec2 c, vec2 ua, vec2 ub, vec2 uc, vec2 p, vec3 shown) {
  float to_a = edge(b, c, p), to_b = edge(c, a, p), to_c = edge(a, b, p);
  if (to_a < 0.0 || to_b < 0.0 || to_c < 0.0) return shown;
  vec3 share = vec3(to_a, to_b, to_c) / (to_a + to_b + to_c);
  vec2 uv = ua;                                // where on the pattern this dot is
  float square = mod(floor(uv.x * 8.0) + floor(uv.y * 8.0), 2.0);
  return mix(vec3(0.15, 0.2, 0.4), vec3(1.0, 0.9, 0.7), square);
}

vec3 colour(vec2 p) {
  float s = sin(time * 0.4), c_ = cos(time * 0.4);
  mat2 turn = mat2(c_, s, -s, c_);
  vec2 a = turn * vec2(-0.6, -0.6), b = turn * vec2(0.6, -0.6), c = turn * vec2(-0.6, 0.6);
  vec2 d = turn * vec2(0.6, 0.6);

  vec3 shown = vec3(0.04, 0.05, 0.1);
  shown = painted(a, b, c, vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(0.0, 1.0), p, shown);
  shown = painted(b, d, c, vec2(1.0, 0.0), vec2(1.0, 1.0), vec2(0.0, 1.0), p, shown);
  return shown;
}
```
```expect
at -0.525 -0.525 colour 0.15 0.2 0.4: The square at the corner `a` should be dark, as (0, 0) on the pattern is.
at -0.375 -0.525 colour 1 0.9 0.7: The next square along should be light. Is `uv` mixed from all three corners' places, each by its share?
at -0.525 -0.375 colour 1 0.9 0.7: The square above the corner `a` should be light too. Does `share.y` go with `ub` and `share.z` with `uc`?
at -0.2625 -0.2625 colour 0.15 0.2 0.4: The third square along and up should be dark, as the corner `a` is. Is each corner's place taken by its own share, and none of the shares twice?
at 0.225 0.375 colour 1 0.9 0.7: The board should go on across the second triangle, with no seam. Its corners have their own places, given in `colour`.
at 0.375 0.375 colour 0.15 0.2 0.4: Every square should have its own colour: 8 across and 8 up.
at -0.11 0.2 time 2 colour 1 0.9 0.7: After 2 seconds the square has turned, and the board should turn with it. Is `uv` worked out from the shares, and not from where the dot is on the screen?
```
```done
Each dot found its own place on the paper from the shares alone. A game lays a picture on every face this way.
```
```glsl answer
float edge(vec2 a, vec2 b, vec2 p) {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

// One triangle over what was shown, each corner with its place on the pattern.
vec3 painted(vec2 a, vec2 b, vec2 c, vec2 ua, vec2 ub, vec2 uc, vec2 p, vec3 shown) {
  float to_a = edge(b, c, p), to_b = edge(c, a, p), to_c = edge(a, b, p);
  if (to_a < 0.0 || to_b < 0.0 || to_c < 0.0) return shown;
  vec3 share = vec3(to_a, to_b, to_c) / (to_a + to_b + to_c);
  vec2 uv = share.x * ua + share.y * ub + share.z * uc;   // where on the pattern this dot is
  float square = mod(floor(uv.x * 8.0) + floor(uv.y * 8.0), 2.0);
  return mix(vec3(0.15, 0.2, 0.4), vec3(1.0, 0.9, 0.7), square);
}

vec3 colour(vec2 p) {
  float s = sin(time * 0.4), c_ = cos(time * 0.4);
  mat2 turn = mat2(c_, s, -s, c_);
  vec2 a = turn * vec2(-0.6, -0.6), b = turn * vec2(0.6, -0.6), c = turn * vec2(-0.6, 0.6);
  vec2 d = turn * vec2(0.6, 0.6);

  vec3 shown = vec3(0.04, 0.05, 0.1);
  shown = painted(a, b, c, vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(0.0, 1.0), p, shown);
  shown = painted(b, d, c, vec2(1.0, 0.0), vec2(1.0, 1.0), vec2(0.0, 1.0), p, shown);
  return shown;
}
```
```glsl fails one-share-twice
float edge(vec2 a, vec2 b, vec2 p) {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

vec3 painted(vec2 a, vec2 b, vec2 c, vec2 ua, vec2 ub, vec2 uc, vec2 p, vec3 shown) {
  float to_a = edge(b, c, p), to_b = edge(c, a, p), to_c = edge(a, b, p);
  if (to_a < 0.0 || to_b < 0.0 || to_c < 0.0) return shown;
  vec3 share = vec3(to_a, to_b, to_c) / (to_a + to_b + to_c);
  vec2 uv = share.x * ua + share.x * ub + share.z * uc;
  float square = mod(floor(uv.x * 8.0) + floor(uv.y * 8.0), 2.0);
  return mix(vec3(0.15, 0.2, 0.4), vec3(1.0, 0.9, 0.7), square);
}

vec3 colour(vec2 p) {
  float s = sin(time * 0.4), c_ = cos(time * 0.4);
  mat2 turn = mat2(c_, s, -s, c_);
  vec2 a = turn * vec2(-0.6, -0.6), b = turn * vec2(0.6, -0.6), c = turn * vec2(-0.6, 0.6);
  vec2 d = turn * vec2(0.6, 0.6);

  vec3 shown = vec3(0.04, 0.05, 0.1);
  shown = painted(a, b, c, vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(0.0, 1.0), p, shown);
  shown = painted(b, d, c, vec2(1.0, 0.0), vec2(1.0, 1.0), vec2(0.0, 1.0), p, shown);
  return shown;
}
```

# What is in front?
A cube has six sides, and you see at most three. Triangles come in any order. Who says which is in front?

Each dot keeps a second number: **how deep** is what I show? A new triangle may paint over it only if it is nearer. This is the depth buffer, and it needs no sorting at all.

Two more things are in here. A corner far away is drawn nearer to the middle: divide by the depth. And the shares of the corners must be put right for depth as well, or patterns bend.

```sim
// The depth buffer, seen from the side: shapes at different depths come in any order, and each dot of the row at the bottom keeps
// the nearest it has been given so far. Watch the row come out right whatever the order, and go wrong once the test is off.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'test', kind: 'flag', default: true, says: 'Whether a shape may paint a dot only where it is nearer than what is there' },
          { name: 'shapes', kind: 'number', default: 5, range: [2, 7, 1], says: 'How many shapes come' },
        ],
        measures: [{ name: 'wrong' }, { name: 'drawn' }],
      },
      init(params, seed) {
        let random = seed;
        const take = () => {
          const [one, next] = drawn(random);
          random = next;
          return one;
        };
        const shapes = Array.from({ length: params.shapes }, (_, at) => {
          const from = Math.floor(take() * 28);
          const wide = 8 + Math.floor(take() * 16);
          const near = 0.15 + take() * 0.7;
          const far = Math.min(0.95, Math.max(0.05, near + (take() - 0.5) * 0.5));
          return { from, to: Math.min(40, from + wide), near, far, hue: at };
        });
        return { shapes, at: 0, shown: new Array(40).fill(-1), best: new Array(40).fill(Infinity), test: params.test };
      },
      step(state) {
        if (state.at >= state.shapes.length) return state;
        const one = state.shapes[state.at];
        const shown = [...state.shown];
        const best = [...state.best];
        for (let x = one.from; x < one.to; x += 1) {
          const depth = one.near + ((one.far - one.near) * (x - one.from)) / Math.max(1, one.to - one.from - 1);
          if (!state.test || depth < best[x]) {
            shown[x] = one.hue;
            best[x] = depth;
          }
        }
        return { ...state, at: state.at + 1, shown, best };
      },
      measures(state) {
        // A dot is wrong where what it shows is not the nearest of the shapes drawn so far over it.
        let wrong = 0;
        for (let x = 0; x < 40; x += 1) {
          let nearest = -1;
          let d = Infinity;
          for (const one of state.shapes.slice(0, state.at))
            if (x >= one.from && x < one.to) {
              const depth = one.near + ((one.far - one.near) * (x - one.from)) / Math.max(1, one.to - one.from - 1);
              if (depth < d) (d = depth), (nearest = one.hue);
            }
          if (nearest !== state.shown[x]) wrong += 1;
        }
        return { wrong, drawn: state.at };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const dot = (view.width - 24) / 40;
        const deep = view.height - 90 - foot;
        const Y = (depth) => 16 + (1 - depth) * deep;
        c.font = '12px sans-serif';
        c.fillStyle = view.look.dim;
        c.fillText('far', 4, 24);
        c.fillText('near', 4, 16 + deep);
        state.shapes.forEach((one, at) => {
          c.strokeStyle = view.look.inks[one.hue % view.look.inks.length];
          c.lineWidth = at < state.at ? 4 : 1;
          c.beginPath();
          c.moveTo(12 + one.from * dot, Y(one.near));
          c.lineTo(12 + one.to * dot, Y(one.far));
          c.stroke();
        });
        c.lineWidth = 1;
        state.shown.forEach((hue, x) => {
          c.fillStyle = hue < 0 ? view.look.faint : view.look.inks[hue % view.look.inks.length];
          c.fillRect(12 + x * dot + 1, view.height - 64 - foot, dot - 2, 20);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const left = state.shapes.length - state.at;
        const said = left ? `${state.at} shapes drawn, ${left} to come;\nthe row is what the eye sees.` : 'All drawn: the row is what the eye sees.';
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 16 - foot + 17 * at));
      },
      says: (state) => `${state.at} of ${state.shapes.length} shapes drawn.`,
    },
  },
  { title: 'Nearest wins, in any order', steps: 8, rate: 1, charts: ['wrong'] },
);
```

**In practice.** Depth is kept with only so many digits. Where two surfaces lie almost in the same place, now one wins and now the other, and the picture flickers in patches. This is called z-fighting.

> **Try it.** Take out `depth < best`, and see the far sides paint over the near ones.

```glsl start cube.glsl
float edge(vec2 a, vec2 b, vec2 p) { return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x); }

vec3 turned(vec3 v) {
  float s = sin(time * 0.6), c = cos(time * 0.6);
  v = vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x);
  return vec3(v.x, 0.8 * v.y - 0.6 * v.z, 0.8 * v.z + 0.6 * v.y) + vec3(0.0, 0.0, 3.0);
}

vec3 colour(vec2 p) {
  float best = 1e9;
  vec3 shown = vec3(0.04, 0.05, 0.1);
  for (int side = 0; side < 6; side++) {
    float far = side < 3 ? 0.7 : -0.7;
    int axis = side % 3;
    for (int half_ = 0; half_ < 2; half_++) {
      vec3 v[3];
      for (int k = 0; k < 3; k++) {
        vec2 uv = (k == 1) == (half_ == 0) ? vec2(0.7, -0.7) : vec2(-0.7, 0.7);
        if (k == 0) uv = vec2(half_ == 0 ? -0.7 : 0.7);
        vec3 corner = axis == 0 ? vec3(far, uv) : axis == 1 ? vec3(uv.y, far, uv.x) : vec3(uv, far);
        v[k] = turned(corner);
      }
      vec2 a = v[0].xy / v[0].z * 1.8, b = v[1].xy / v[1].z * 1.8, c = v[2].xy / v[2].z * 1.8;
      vec3 in_ = vec3(edge(b, c, p), edge(c, a, p), edge(a, b, p));
      float whole = in_.x + in_.y + in_.z;
      in_ /= whole;
      if (min(in_.x, min(in_.y, in_.z)) < 0.0) continue;

      float depth = 1.0 / dot(in_, 1.0 / vec3(v[0].z, v[1].z, v[2].z));
      if (depth < best) {
        best = depth;
        vec3 tone = vec3(0.5, 0.6, 1.0);
        if (axis == 0) tone = vec3(1.0, 0.5, 0.4);
        if (axis == 1) tone = vec3(0.5, 0.9, 0.6);
        shown = tone * (side < 3 ? 1.0 : 0.6) * (3.8 - depth) * 0.7;
      }
    }
  }
  return shown;
}
```

## Patterns bend
Here each side has a board of 4 × 4 squares, laid on with the shares, as in the lesson before. Watch a side as it turns away from you. Its lines kink where its two triangles meet, and the squares at the far end are too large.

The shares in `in_` were measured on the screen. But the far end of a side is squeezed by the divide by depth, and the shares do not know it.

To put them right, divide each share by the depth of its own corner, and make the three add up to 1 again. The line that works out `depth` does nearly that already: read it once more.

![Equal squares along a side that turns away land on the screen ever closer together: shares taken on the screen spread them evenly](figures/p8-depth.svg)

> **Then.** Put `w` right, and watch the lines go straight.

```glsl start bend.glsl
float edge(vec2 a, vec2 b, vec2 p) { return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x); }

vec3 turned(vec3 v) {
  float s = sin(time * 0.6), c = cos(time * 0.6);
  v = vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x);
  return vec3(v.x, 0.8 * v.y - 0.6 * v.z, 0.8 * v.z + 0.6 * v.y) + vec3(0.0, 0.0, 3.0);
}

vec3 colour(vec2 p) {
  float best = 1e9;
  vec3 shown = vec3(0.04, 0.05, 0.1);
  for (int side = 0; side < 6; side++) {
    float far = side < 3 ? 0.7 : -0.7;
    int axis = side % 3;
    for (int half_ = 0; half_ < 2; half_++) {
      vec3 v[3];
      vec2 place[3];
      for (int k = 0; k < 3; k++) {
        vec2 uv = (k == 1) == (half_ == 0) ? vec2(0.7, -0.7) : vec2(-0.7, 0.7);
        if (k == 0) uv = vec2(half_ == 0 ? -0.7 : 0.7);
        vec3 corner = axis == 0 ? vec3(far, uv) : axis == 1 ? vec3(uv.y, far, uv.x) : vec3(uv, far);
        v[k] = turned(corner);
        place[k] = uv / 1.4 + 0.5;                     // 0 to 1 across the side
      }
      vec2 a = v[0].xy / v[0].z * 1.8, b = v[1].xy / v[1].z * 1.8, c = v[2].xy / v[2].z * 1.8;
      vec3 in_ = vec3(edge(b, c, p), edge(c, a, p), edge(a, b, p));
      float whole = in_.x + in_.y + in_.z;
      in_ /= whole;
      if (min(in_.x, min(in_.y, in_.z)) < 0.0) continue;

      float depth = 1.0 / dot(in_, 1.0 / vec3(v[0].z, v[1].z, v[2].z));
      if (depth < best) {
        best = depth;
        vec3 w = in_;                                  // the shares, as seen on the screen
        vec2 at = w.x * place[0] + w.y * place[1] + w.z * place[2];
        float square = mod(floor(at.x * 4.0) + floor(at.y * 4.0), 2.0);
        vec3 tone = vec3(0.5, 0.6, 1.0);
        if (axis == 0) tone = vec3(1.0, 0.5, 0.4);
        if (axis == 1) tone = vec3(0.5, 0.9, 0.6);
        shown = tone * (0.55 + 0.45 * square) * (3.8 - depth) * 0.7;
      }
    }
  }
  return shown;
}
```
```expect
at 0.078 0.22 above 0.6: This square of the top, which tilts away from you, should be a light one. Is `w` each share divided by its own corner's depth?
at -0.109 0.328 time 1.3 below 0.55: Turned away from you, this square should be a dark one: the far squares are drawn smaller than the near ones, and not the same size on the screen.
at -0.141 0.062 time 1.3 above 0.62: This square should be a light one. Do the three shares, put right, add up to 1 again? `depth` is what makes them.
at -0.266 -0.203 time 1.3 below 0.56: This square should be a dark one, with no kink where the side's two triangles meet.
at 0.109 0.234 time 2.5 above 0.55: This square should be a light one, as the cube goes on turning.
```
```done
Divide by depth, and add up to 1 again: that is what the card does for every face it draws, and why its lines stay straight as they turn.
```
```glsl answer
float edge(vec2 a, vec2 b, vec2 p) { return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x); }

vec3 turned(vec3 v) {
  float s = sin(time * 0.6), c = cos(time * 0.6);
  v = vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x);
  return vec3(v.x, 0.8 * v.y - 0.6 * v.z, 0.8 * v.z + 0.6 * v.y) + vec3(0.0, 0.0, 3.0);
}

vec3 colour(vec2 p) {
  float best = 1e9;
  vec3 shown = vec3(0.04, 0.05, 0.1);
  for (int side = 0; side < 6; side++) {
    float far = side < 3 ? 0.7 : -0.7;
    int axis = side % 3;
    for (int half_ = 0; half_ < 2; half_++) {
      vec3 v[3];
      vec2 place[3];
      for (int k = 0; k < 3; k++) {
        vec2 uv = (k == 1) == (half_ == 0) ? vec2(0.7, -0.7) : vec2(-0.7, 0.7);
        if (k == 0) uv = vec2(half_ == 0 ? -0.7 : 0.7);
        vec3 corner = axis == 0 ? vec3(far, uv) : axis == 1 ? vec3(uv.y, far, uv.x) : vec3(uv, far);
        v[k] = turned(corner);
        place[k] = uv / 1.4 + 0.5;                     // 0 to 1 across the side
      }
      vec2 a = v[0].xy / v[0].z * 1.8, b = v[1].xy / v[1].z * 1.8, c = v[2].xy / v[2].z * 1.8;
      vec3 in_ = vec3(edge(b, c, p), edge(c, a, p), edge(a, b, p));
      float whole = in_.x + in_.y + in_.z;
      in_ /= whole;
      if (min(in_.x, min(in_.y, in_.z)) < 0.0) continue;

      float depth = 1.0 / dot(in_, 1.0 / vec3(v[0].z, v[1].z, v[2].z));
      if (depth < best) {
        best = depth;
        vec3 w = in_ / vec3(v[0].z, v[1].z, v[2].z) * depth;   // put right for depth
        vec2 at = w.x * place[0] + w.y * place[1] + w.z * place[2];
        float square = mod(floor(at.x * 4.0) + floor(at.y * 4.0), 2.0);
        vec3 tone = vec3(0.5, 0.6, 1.0);
        if (axis == 0) tone = vec3(1.0, 0.5, 0.4);
        if (axis == 1) tone = vec3(0.5, 0.9, 0.6);
        shown = tone * (0.55 + 0.45 * square) * (3.8 - depth) * 0.7;
      }
    }
  }
  return shown;
}
```

# Light as it really is
Until now the sun shone, and the rest was a trick: `+ 0.12`, so that shadows are not black. In truth light goes **everywhere**. It bounces from a red wall, and the floor beside it turns reddish.

So send a ray, and where it lands let it go on **by chance**, in any direction, and again, until it finds the lamp or the sky. One such path says nearly nothing. The mean of many is the truth. This is path tracing, and films are made with it.

The grain is what is left of chance. Four times as many paths, half the grain.

One floor dot's grain: the spread of its grey over 64 tries, worked out here from this shader:

| Paths | Grain |
|---:|---:|
| 1 | 0.33 |
| 4 | 0.11 |
| 16 | 0.042 |
| 64 | 0.024 |
| 256 | 0.013 |

**In practice.** To lose the last grain by more paths alone takes very long. So films and games often stop early, and a program smooths out what is left while it tries to keep the edges. That step is called denoising.

> **Try it.** Set `PATHS` to 2, then to 64. Why is there less grain where the sky is bright?

```glsl start paths.glsl
const int PATHS = 16;
float seed;
float chance() { seed = fract(sin(seed * 78.233 + 12.9898) * 43758.5453); return seed; }

float world(vec3 at) {
  float ball = length(at - vec3(0.25, -0.4, 3.0)) - 0.6;
  float wall = at.x + 1.1;
  return min(min(ball, at.y + 1.0), wall);
}

vec3 colour(vec2 p) {
  vec3 sum = vec3(0.0);
  for (int path = 0; path < PATHS; path++) {
    seed = fract(dot(p, vec2(12.17, 47.31)) + float(path) * 0.618);
    vec3 from = vec3(0.0), way = normalize(vec3(p, 1.5)), left = vec3(1.0);
    for (int bounce = 0; bounce < 4; bounce++) {
      float gone = 0.0;
      for (int i = 0; i < 50 && gone < 12.0; i++) gone += world(from + way * gone);
      if (gone >= 12.0) {
        sum += left * mix(vec3(1.0, 0.95, 0.85), vec3(0.5, 0.7, 1.0), max(way.y, 0.0));
        break;
      }

      vec3 at = from + way * gone;
      vec2 e = vec2(0.001, 0.0);
      vec3 near = vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx));
      vec3 up = normalize(near - world(at));
      left *= at.x < -1.08 ? vec3(0.9, 0.2, 0.15) : vec3(0.8);

      float turn = 6.2832 * chance(), high = 2.0 * chance() - 1.0, wide = sqrt(1.0 - high * high);
      way = normalize(up * 1.001 + vec3(wide * cos(turn), wide * sin(turn), high));
      from = at + up * 0.01;
    }
  }
  return sqrt(sum / float(PATHS));
}
```

## Sixty-four paths, and no better
Here `PATHS` is 64, and the grain is as coarse as with one. The picture takes 64 times as long, and gains nothing.

The paths are all there, and each is followed to the end. Ask what makes one path different from another. Everything it does by chance comes from `chance()`, and `chance()` comes from `seed`. Where is `seed` set, and what is in it?

```diagram
across
title: Where a path's chances come from: everything it does by chance follows from the seed it begins with
p[Where the dot is, p]:::0 --> seed(seed):::1
seed --> chance[chance, again and again]:::2
chance --> turns[Every turn of the path]:::3
```

> **Then.** Find the line, and mend it. How many different paths did each dot have before?

```glsl start same.glsl
const int PATHS = 64;
float seed;
float chance() { seed = fract(sin(seed * 78.233 + 12.9898) * 43758.5453); return seed; }

float world(vec3 at) {
  float ball = length(at - vec3(0.25, -0.4, 3.0)) - 0.6;
  float wall = at.x + 1.1;
  return min(min(ball, at.y + 1.0), wall);
}

vec3 colour(vec2 p) {
  vec3 sum = vec3(0.0);
  for (int path = 0; path < PATHS; path++) {
    seed = fract(dot(p, vec2(12.17, 47.31)));
    vec3 from = vec3(0.0), way = normalize(vec3(p, 1.5)), left = vec3(1.0);
    for (int bounce = 0; bounce < 4; bounce++) {
      float gone = 0.0;
      for (int i = 0; i < 50 && gone < 12.0; i++) gone += world(from + way * gone);
      if (gone >= 12.0) {
        sum += left * mix(vec3(1.0, 0.95, 0.85), vec3(0.5, 0.7, 1.0), max(way.y, 0.0));
        break;
      }

      vec3 at = from + way * gone;
      vec2 e = vec2(0.001, 0.0);
      vec3 near = vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx));
      vec3 up = normalize(near - world(at));
      left *= at.x < -1.08 ? vec3(0.9, 0.2, 0.15) : vec3(0.8);

      float turn = 6.2832 * chance(), high = 2.0 * chance() - 1.0, wide = sqrt(1.0 - high * high);
      way = normalize(up * 1.001 + vec3(wide * cos(turn), wide * sin(turn), high));
      from = at + up * 0.01;
    }
  }
  return sqrt(sum / float(PATHS));
}
```
```expect
at -0.5 -0.6 above 0.5: Each dot should be the mean of 64 different paths, and here it is as far off as one path alone. Does each path begin with a seed of its own?
at -0.5 -0.6 below 0.7: Each dot should be the mean of 64 different paths, and here it is as far off as one path alone. Does each path begin with a seed of its own?
at 0 -0.7 above 0.5: Each dot should be the mean of 64 different paths, and here it is as far off as one path alone. Does each path begin with a seed of its own?
at 0 -0.7 below 0.72: Each dot should be the mean of 64 different paths, and here it is as far off as one path alone. Does each path begin with a seed of its own?
at 0.15 -0.25 above 0.5: Each dot should be the mean of 64 different paths, and here it is as far off as one path alone. Does each path begin with a seed of its own?
at 0.15 -0.25 below 0.72: Each dot should be the mean of 64 different paths, and here it is as far off as one path alone. Does each path begin with a seed of its own?
at -0.3 -0.3 above 0.52: Each dot should be the mean of 64 different paths, and here it is as far off as one path alone. Does each path begin with a seed of its own?
at -0.3 -0.3 below 0.75: Each dot should be the mean of 64 different paths, and here it is as far off as one path alone. Does each path begin with a seed of its own?
at 0.3 -0.4 above 0.54: Each dot should be the mean of 64 different paths, and here it is as far off as one path alone. Does each path begin with a seed of its own?
at 0.3 -0.4 below 0.75: Each dot should be the mean of 64 different paths, and here it is as far off as one path alone. Does each path begin with a seed of its own?
```
```done
One seed for every path made 64 copies of one path. Chance on a card is only a sum that scrambles its numbers, and it gives back what it is given.
```
```glsl answer
const int PATHS = 64;
float seed;
float chance() { seed = fract(sin(seed * 78.233 + 12.9898) * 43758.5453); return seed; }

float world(vec3 at) {
  float ball = length(at - vec3(0.25, -0.4, 3.0)) - 0.6;
  float wall = at.x + 1.1;
  return min(min(ball, at.y + 1.0), wall);
}

vec3 colour(vec2 p) {
  vec3 sum = vec3(0.0);
  for (int path = 0; path < PATHS; path++) {
    seed = fract(dot(p, vec2(12.17, 47.31)) + float(path) * 0.618);
    vec3 from = vec3(0.0), way = normalize(vec3(p, 1.5)), left = vec3(1.0);
    for (int bounce = 0; bounce < 4; bounce++) {
      float gone = 0.0;
      for (int i = 0; i < 50 && gone < 12.0; i++) gone += world(from + way * gone);
      if (gone >= 12.0) {
        sum += left * mix(vec3(1.0, 0.95, 0.85), vec3(0.5, 0.7, 1.0), max(way.y, 0.0));
        break;
      }

      vec3 at = from + way * gone;
      vec2 e = vec2(0.001, 0.0);
      vec3 near = vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx));
      vec3 up = normalize(near - world(at));
      left *= at.x < -1.08 ? vec3(0.9, 0.2, 0.15) : vec3(0.8);

      float turn = 6.2832 * chance(), high = 2.0 * chance() - 1.0, wide = sqrt(1.0 - high * high);
      way = normalize(up * 1.001 + vec3(wide * cos(turn), wide * sin(turn), high));
      from = at + up * 0.01;
    }
  }
  return sqrt(sum / float(PATHS));
}
```

## A lamp of its own
In a film, light comes from lamps, not only from the sky. A lamp is only a thing that gives light: where a path finds it, it adds that light and ends.

Here the ball is to be the lamp, and the sky is turned down to almost nothing. `GLOW` is how much light the ball gives.

Now most paths never find the lamp, which is small, and those that do add a great deal. Expect far more grain than with the wide bright sky.

```sim
// Twelve dots of the same grey wall, each the mean of its own paths. A path finds the light with some chance, and brings back as much
// as makes every dot's true grey the same. Watch the dots draw together as paths are added, the grain, and how slowly they do when
// the light is small and hard to find.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'chance', kind: 'number', default: 0.5, range: [0.02, 0.9, 0.02], says: 'The chance that one path finds the light' }],
        measures: [{ name: 'grain' }, { name: 'paths' }],
      },
      init(params, seed) {
        return { random: seed, paths: 0, sums: new Array(12).fill(0), chance: params.chance };
      },
      step(state) {
        let random = state.random;
        const sums = state.sums.map((sum) => {
          const [one, next] = drawn(random);
          random = next;
          return sum + (one < state.chance ? 1 / state.chance : 0);
        });
        return { ...state, random, sums, paths: state.paths + 1 };
      },
      measures(state) {
        if (!state.paths) return { grain: 0, paths: 0 };
        const means = state.sums.map((sum) => sum / state.paths);
        const mean = means.reduce((a, b) => a + b, 0) / means.length;
        return { grain: Math.sqrt(means.reduce((a, b) => a + (b - mean) ** 2, 0) / means.length), paths: state.paths };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone each of the two lines under the picture goes in two, and the picture leaves room for all four.
        const foot = view.width < 400 ? 17 : 0;
        const wide = (view.width - 24) / 12;
        const top = 24;
        const tall = view.height - 90 - 2 * foot;
        state.sums.forEach((sum, at) => {
          // Shown as a grey, the true one in the middle: a mean of 2 is white, and 0 black.
          const mean = state.paths ? sum / state.paths : 0;
          const level = Math.round(255 * Math.max(0, Math.min(1, mean / 2)));
          c.fillStyle = `rgb(${level}, ${level}, ${level})`;
          c.fillRect(12 + at * wide + 2, top, wide - 4, tall);
        });
        c.strokeStyle = view.look.line;
        c.strokeRect(12, top, view.width - 24, tall);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const means = state.sums.map((sum) => (state.paths ? sum / state.paths : 0));
        const mean = means.reduce((a, b) => a + b, 0) / means.length;
        const grain = Math.sqrt(means.reduce((a, b) => a + (b - mean) ** 2, 0) / means.length);
        const said = `${state.paths} paths for each dot;\nthe dots differ by about ${grain.toFixed(2)}.`;
        const rule = 'Four times the paths, half the grain.\nThe true grey is 1.';
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 40 - 2 * foot + 17 * at));
        c.fillStyle = view.look.dim;
        (foot ? rule.split('\n') : [rule.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 18 - foot + 17 * at));
      },
      says: (state) => `${state.paths} paths for each dot.`,
    },
  },
  { title: 'Grain, and how paths take it away', steps: 256, rate: 16, charts: ['grain'] },
);
```

> **Then.** Where a path reaches the ball, add `left * GLOW` and end it. How many paths does the room need now before it looks smooth?

```glsl start glow.glsl
const int PATHS = 16;
const vec3 GLOW = vec3(6.0, 4.5, 3.0);
const float SKY = 0.03;
float seed;
float chance() { seed = fract(sin(seed * 78.233 + 12.9898) * 43758.5453); return seed; }

float world(vec3 at) {
  float ball = length(at - vec3(0.25, -0.4, 3.0)) - 0.6;
  float wall = at.x + 1.1;
  return min(min(ball, at.y + 1.0), wall);
}

vec3 colour(vec2 p) {
  vec3 sum = vec3(0.0);
  for (int path = 0; path < PATHS; path++) {
    seed = fract(dot(p, vec2(12.17, 47.31)) + float(path) * 0.618);
    vec3 from = vec3(0.0), way = normalize(vec3(p, 1.5)), left = vec3(1.0);
    for (int bounce = 0; bounce < 4; bounce++) {
      float gone = 0.0;
      for (int i = 0; i < 50 && gone < 12.0; i++) gone += world(from + way * gone);
      if (gone >= 12.0) {
        sum += left * SKY;
        break;
      }

      vec3 at = from + way * gone;
      bool lamp = length(at - vec3(0.25, -0.4, 3.0)) < 0.62;    // on the ball
      vec2 e = vec2(0.001, 0.0);
      vec3 near = vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx));
      vec3 up = normalize(near - world(at));
      left *= at.x < -1.08 ? vec3(0.9, 0.2, 0.15) : vec3(0.8);

      float turn = 6.2832 * chance(), high = 2.0 * chance() - 1.0, wide = sqrt(1.0 - high * high);
      way = normalize(up * 1.001 + vec3(wide * cos(turn), wide * sin(turn), high));
      from = at + up * 0.01;
    }
  }
  return sqrt(sum / float(PATHS));
}
```
```expect
at 0.125 -0.2 colour 1 1 1 within 0.05: Looked at straight, the ball should shine: a path that reaches it at once adds all of `GLOW`.
at 0.3 -0.6 above 0.8: The floor beside the ball should be lit by it, since many of its paths reach the ball after one bounce.
at -0.7 -0.2 above 0.3: The far wall should be lit a little, by the few paths that find the ball.
at -0.7 -0.2 below 0.85: The far wall should be dimmer than the floor beside the ball. Is what a path adds the lamp's light times `left`, what is left of it after the bounces?
```
```done
The ball lights the room, and the floor beside it most. With so small a lamp most paths find nothing, and that is the grain you see.
```
```glsl answer
const int PATHS = 16;
const vec3 GLOW = vec3(6.0, 4.5, 3.0);
const float SKY = 0.03;
float seed;
float chance() { seed = fract(sin(seed * 78.233 + 12.9898) * 43758.5453); return seed; }

float world(vec3 at) {
  float ball = length(at - vec3(0.25, -0.4, 3.0)) - 0.6;
  float wall = at.x + 1.1;
  return min(min(ball, at.y + 1.0), wall);
}

vec3 colour(vec2 p) {
  vec3 sum = vec3(0.0);
  for (int path = 0; path < PATHS; path++) {
    seed = fract(dot(p, vec2(12.17, 47.31)) + float(path) * 0.618);
    vec3 from = vec3(0.0), way = normalize(vec3(p, 1.5)), left = vec3(1.0);
    for (int bounce = 0; bounce < 4; bounce++) {
      float gone = 0.0;
      for (int i = 0; i < 50 && gone < 12.0; i++) gone += world(from + way * gone);
      if (gone >= 12.0) {
        sum += left * SKY;
        break;
      }

      vec3 at = from + way * gone;
      bool lamp = length(at - vec3(0.25, -0.4, 3.0)) < 0.62;    // on the ball
      if (lamp) {
        sum += left * GLOW;
        break;
      }
      vec2 e = vec2(0.001, 0.0);
      vec3 near = vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx));
      vec3 up = normalize(near - world(at));
      left *= at.x < -1.08 ? vec3(0.9, 0.2, 0.15) : vec3(0.8);

      float turn = 6.2832 * chance(), high = 2.0 * chance() - 1.0, wide = sqrt(1.0 - high * high);
      way = normalize(up * 1.001 + vec3(wide * cos(turn), wide * sin(turn), high));
      from = at + up * 0.01;
    }
  }
  return sqrt(sum / float(PATHS));
}
```
