// The app as data: its panels and how they lie to begin with. The frame round them is the kit's: the menus, each panel by
// Alt and its number, the palette, `?`, dark and light, and the layout as the person left it.

import { dock, group, split } from '../../moonglass/src/core/dock.ts';
import type { TemplateInfo } from '../../moonglass/src/core/templates.ts';

export const info: TemplateInfo = {
  id: 'moonforge',
  name: '',
  description: 'A place to write something, run it, see what happened and understand why.',
  words: ['lab', 'assembly', 'shader', 'learning'],
  panels: [
    { id: 'lesson', title: 'Lesson', kind: 'text', home: 'lesson' },
    { id: 'assembly', title: 'Assembly', kind: 'text', home: 'code' },
    { id: 'shader', title: 'Shader', kind: 'text', home: 'code' },
    { id: 'registers', title: 'Registers and memory', kind: 'grid', home: 'see' },
    { id: 'picture', title: 'Picture', kind: 'canvas', home: 'see' },
    { id: 'time', title: 'Over time', kind: 'chart', home: 'below' },
    { id: 'sliders', title: 'Sliders', kind: 'props', home: 'below' },
  ] as TemplateInfo['panels'],
  chrome: { bar: true },
  defaults: { title: 'Moonforge', label: '', viewport: 'beside', tier: 'full', density: 'comfortable' },
  dock: () =>
    dock(
      split(
        'whole',
        'row',
        { firstPx: 340 },
        group('lesson', ['lesson']),
        split('work', 'row', { ratio: 0.56 }, split('middle', 'column', { ratio: 0.64 }, group('code', ['assembly', 'shader']), group('below', ['time', 'sliders'])), group('see', ['registers', 'picture'])),
      ),
    ),
};
