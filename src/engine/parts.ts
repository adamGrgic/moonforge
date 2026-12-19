// What the rocketfactory project comes with: a few of the engine's parts as recipes to change, and a shader to try out what it does
// not have yet. Each has a page beside it that says what is seen, in the words a lesson is written in.

import type { RecipeLab, ShaderLab } from '../labs.ts';

const layers: RecipeLab = {
  kind: 'recipe',
  id: 'layers',
  title: 'Layers and blending',
  start: `# Each line is one thing rocketfactory does.
raster.document.open-test-image width=1024 height=768 seed=7
raster.layer.add
paint.brush radius=170 hardness=0.1 colour=#ff7a3c path=260,470;520,330;780,430
raster.layer.blend mode=screen      # try multiply, overlay, difference
raster.layer.opacity opacity=0.8`,
  lesson: `A picture is a pile of **layers**. The engine goes through them from the bottom up and mixes each with what is under it.

How it mixes two is its **blend mode**. \`normal\` covers. \`multiply\` darkens, \`screen\` lightens.

- Step through it. The picture is how it looks after each line, and Steps says how long the line took.
- Put the caret in a line to go to it. What that line takes is under **This step**, as sliders.

> **Try it.** Go to line 5 and change the mode. Which ones leave the dark rings dark?`,
};

const strokes: RecipeLab = {
  kind: 'recipe',
  id: 'strokes',
  title: 'Painting',
  start: `raster.document.open-test-image width=1024 height=768 seed=3
raster.layer.add
paint.brush radius=46 hardness=0.8 colour=#e8eefc path=120,560,0.2;340,250,1;560,520,0.6;880,220,0.1
paint.brush radius=30 hardness=0.3 flow=0.4 colour=#5fb0ff path=160,200;860,600
paint.smudge radius=60 strength=0.8 path=420,300;620,460
paint.eraser radius=26 path=700,120;700,660`,
  lesson: `A brush does not draw a line. It stamps a round dab, moves on a little, and stamps again.

- A **path** is the places it goes through, each \`x,y\`. A third number is how hard it is pressed.
- \`hardness\` is how sharp a dab's edge is. \`flow\` is how much paint one dab leaves.
- \`smudge\` carries along what is already there. \`eraser\` takes paint away.

Every stroke here is on the new layer, so the picture under it is never touched.

> **Try it.** Go to line 3 and **draw on the picture**: the path is written for you. Then move Hardness while you watch.`,
};

const select: RecipeLab = {
  kind: 'recipe',
  id: 'select',
  title: 'Selecting',
  start: `raster.document.open-test-image width=1024 height=768 seed=11
raster.select.marquee x0=180 y0=140 x1=700 y1=620 shape=ellipse
raster.select.marquee x0=520 y0=300 x1=900 y1=560 combine=add
raster.select.feather radius=24
raster.adjust.hue-saturation hue=140 saturation=0.3
raster.select.invert
raster.adjust.levels gamma=0.5`,
  lesson: `A selection says where the next thing may change the picture. It is not yes or no: each pixel is selected **a little, a lot or not at all**.

- \`combine\` says how a new one meets the one there: in its place, added, taken away, or only where both are.
- \`feather\` softens the edge, so that a change fades out instead of stopping.
- An adjustment made while something is selected is a layer with that shape.

> **Try it.** Set the feather on line 4 to 0 and look at the edge of the colour. Then go to line 2 and draw the ellipse yourself.`,
};

const tones: RecipeLab = {
  kind: 'recipe',
  id: 'tones',
  title: 'Light and colour',
  start: `raster.document.open-test-image width=1024 height=768 seed=5
raster.adjust.levels input_black=0.08 input_white=0.85 gamma=1.2
raster.adjust.curves points=0,0;0.25,0.15;0.75,0.88;1,1
raster.adjust.curves channel=b points=0,0.12;1,0.9
raster.adjust.hue-saturation saturation=-0.4`,
  lesson: `None of these changes a pixel of the picture. Each is a layer that says how to see what is under it, so it can be changed at any time.

- **Levels** says what is black, what is white, and where the middle lies.
- **Curves** gives every brightness another: along is what comes in, up is what goes out.
- On one \`channel\` alone, a curve colours the shadows and the lights.

> **Try it.** Line 3 is an S: dark gets darker and light gets lighter. Turn it round, \`0,0;0.25,0.35;0.75,0.65;1,1\`. What is gone from the picture?`,
};

const edges: ShaderLab = {
  kind: 'shader',
  id: 'edges',
  title: 'An effect it does not have',
  start: `// picture(p) is the engine's picture at p, after the step you
// are at. pixel is how far one of its pixels is from the next.
vec3 colour(vec2 p) {
  float by = pixel * (1.0 + size * 6.0);

  vec3 across = picture(p + vec2(by, 0.0)) - picture(p - vec2(by, 0.0));
  vec3 up = picture(p + vec2(0.0, by)) - picture(p - vec2(0.0, by));
  float edge = length(across) + length(up);

  vec3 line = vec3(0.55, 0.8, 1.0) * edge * 2.0;
  return mix(picture(p), line, glow);
}`,
  lesson: `This is where something new is tried before it is built. The shader reads what rocketfactory made, and you say what to do with it.

This one finds **edges**: places where the picture is quickly another colour. It asks for the colour a little to the right and a little to the left, and takes one from the other. Where nothing changes, nothing is left.

- \`picture(p)\` is the colour the engine made at \`p\`.
- **Size** is how far apart it looks. **Glow** goes from the picture to its edges.

> **Try it.** Open another recipe and go to one of its steps: this follows. Then make it yours: blur, sharpen, keep only what is red.

When one is worth keeping, it becomes a command of rocketfactory. Ask an agent to write it up as a card.`,
};

export const PARTS: readonly (RecipeLab | ShaderLab)[] = [layers, strokes, select, tones, edges];
