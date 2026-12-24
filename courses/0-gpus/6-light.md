workspace: gpus | GPUs
project: gpu6 | 8 · Light and depth

# Shadow
Back to pictures, with what you have learned. At the end of part 4 a ray went out from your eye, and found a ball on a floor.

Where is there shadow? Stand at the place the ray has found, and look **towards the sun**. If something is in the way, it is dark here. So send a second ray, with the very same marching.

Begin it a little way off the ground, or it hits the place where it stands.

- The picture is beside the lesson, on the right.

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

# A soft shadow
Real shadows have soft edges, since the sun is no point but a disc. At the edge you see half of it.

To be exact, one would send many rays. Here is a trick that costs nothing: as the ray marches to the sun, `world` tells it at every step **how closely it passes** by things. A near miss, far along the way, means that a part of the sun is hidden.

So keep the least of `near / gone` on the way. `SIZE` says how large the sun is.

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

# Mirrors
What does a mirror show? What a ray finds that goes on from it at the same angle. `reflect(way, up)` turns the ray round, and then you simply march again.

So a picture with mirrors is a **loop**: march, take some colour, turn, march again. After a few times so little light is left that you may stop.

A processor would write this as a function that calls itself. A shader cannot: there is no pile of calls for a million threads. So everything becomes a loop.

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

# How games do it
Rays are the beautiful way. Nearly all games do it the other way round: the world is made of **triangles**, and for each triangle the card asks which dots lie in it.

A dot is inside if it is on the same side of all three edges. `edge(a, b, p)` is above 0 on the one side, and below on the other.

The same three numbers, divided by their sum, say how near the dot is to each corner. With those shares, colours are mixed, and pictures are laid on.

Cards have a part built for this. It does thousands of millions of dots a second.

> **Try it.** Draw a second triangle that shares the edge `b`–`c`. Together they make a square, with no gap between them.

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

# What is in front?
A cube has six sides, and you see at most three. Triangles come in any order. Who says which is in front?

Each dot keeps a second number: **how deep** is what I show? A new triangle may paint over it only if it is nearer. This is the depth buffer, and it needs no sorting at all.

Two more things are in here. A corner far away is drawn nearer to the middle: divide by the depth. And the shares of the corners must be put right for depth as well, or patterns bend.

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

# Light as it really is
Until now the sun shone, and the rest was a trick: `+ 0.12`, so that shadows are not black. In truth light goes **everywhere**. It bounces from a red wall, and the floor beside it turns reddish.

So send a ray, and where it lands let it go on **by chance**, in any direction, and again, until it finds the lamp or the sky. One such path says nearly nothing. The mean of many is the truth. This is path tracing, and films are made with it.

The grain is what is left of chance. Four times as many paths, half the grain.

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
