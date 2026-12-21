// For the tests alone: a part of a course with recipes and a shader that reads what they made, as a package beside the app brings
// them (rocketfactory's labs are one). The app comes with none.

import type { RecipeLab, ShaderLab } from '../labs.ts';
import type { Pack } from '../course/packs.ts';
import { teach } from '../tree.ts';

export const RECIPES: readonly (RecipeLab | ShaderLab)[] = [
  {
    kind: 'recipe',
    id: 'tried-layers',
    file: 'layers.rf',
    title: '01 · Layers',
    lesson: 'Layers, mixed.\n\n> **Try it.** Change the mode.',
    start: 'raster.document.open-test-image width=1024 height=768 seed=7\nraster.layer.add\npaint.brush radius=170 hardness=0.1 colour=#ff7a3c path=260,470;520,330\nraster.layer.blend mode=screen\nraster.layer.opacity opacity=0.8',
  },
  {
    kind: 'recipe',
    id: 'tried-select',
    file: 'select.rf',
    title: '02 · Selecting',
    lesson: 'A selection.\n\n> **Try it.** Feather it.',
    start: 'raster.document.open-test-image width=1024 height=768 seed=11\nraster.select.marquee x0=180 y0=140 x1=700 y1=620 shape=ellipse\nraster.select.feather radius=24\nraster.adjust.hue-saturation hue=140 saturation=0.3\nraster.adjust.levels gamma=0.5\nraster.adjust.curves points=0,0;0.25,0.15;0.75,0.88;1,1',
  },
  { kind: 'shader', id: 'tried-edges', file: 'edges.glsl', title: '03 · Edges', lesson: 'Edges.\n\n> **Try it.** Blur it.', start: 'vec3 colour(vec2 p) {\n  return picture(p);\n}' },
];

/** The part `tried`, with them, as the app is given it. */
export const TRIED: Pack = { id: 'tried', name: 'Tried', in: { id: 'tried', name: 'Tried' }, parts: [{ id: 'tried', name: 'First steps', lessons: [...RECIPES] }] };
teach([TRIED]);
