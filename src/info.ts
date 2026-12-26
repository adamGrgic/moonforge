// The app as data: its panels and how they lie to begin with. The frame round them is the kit's: the menus, each panel by
// Alt and its number, the palette, `?`, dark and light, and the layout as the person left it.

import { dock, group, split } from '../../moonglass/src/core/dock.ts';
import type { Dock } from '../../moonglass/src/core/dock.ts';
import type { TemplateInfo } from '../../moonglass/src/core/templates.ts';
import { pageDock } from './page.ts';

const LEFT = { firstPx: 340 };
const left = (under = ['registers']) => split('side', 'column', { ratio: 0.5 }, group('lesson', ['lesson', 'projects']), group('registers', under));
const code = (all = ['assembly', 'shader']) => group('code', all);

export const info: TemplateInfo = {
  id: 'moonforge',
  name: '',
  description: 'A place to write something, run it, see what happened and understand why.',
  words: ['lab', 'assembly', 'shader', 'learning'],
  panels: [
    { id: 'lesson', title: 'Lesson', kind: 'text', home: 'lesson' },
    { id: 'assembly', title: 'Assembly', kind: 'text', home: 'code' },
    { id: 'shader', title: 'Shader', kind: 'text', home: 'code' },
    { id: 'registers', title: 'Registers and memory', kind: 'grid', home: 'registers' },
    { id: 'picture', title: 'Picture', kind: 'canvas', home: 'see' },
    { id: 'time', title: 'Over time', kind: 'chart', home: 'see' },
    { id: 'made', title: 'Made for you', kind: 'canvas', home: 'see' },
    { id: 'ask', title: 'Ask', kind: 'text', home: 'ask' },
    { id: 'projects', title: 'Projects', kind: 'text', home: 'lesson' },
    { id: 'recipe', title: 'Recipe', kind: 'text', home: 'code' },
    { id: 'steps', title: 'Steps', kind: 'grid', home: 'registers' },
    { id: 'canvas', title: 'rocketfactory', kind: 'canvas', home: 'see' },
    { id: 'tune', title: 'This step', kind: 'props', home: 'more' },
    { id: 'notebook', title: 'Notebook', kind: 'text', home: 'code' },
    { id: 'artifacts', title: 'Artifacts', kind: 'canvas', home: 'see' },
    { id: 'program', title: 'Program', kind: 'text', home: 'code' },
    { id: 'output', title: 'Output', kind: 'canvas', home: 'see' },
    { id: 'graphics', title: 'Graphics', kind: 'props', home: 'more' },
    { id: 'markdown', title: 'Lesson file', kind: 'text', home: 'code' },
  ] as TemplateInfo['panels'],
  chrome: { bar: true },
  defaults: { title: 'Moonforge', label: '', viewport: 'beside', tier: 'full', density: 'comfortable' },
  // The lesson as one page (page.ts): the tree with the lesson's sections, the notebook, and the column beside it. The panels as they
  // were, `classic`, are one choice away in View.
  dock: () => pageDock(),
};

/** The panels as they lay before the page: the lesson with the projects behind it, over the registers, and the code with all the rest of
 *  the window, the first lesson's, which is assembly. What a shader needs opens with a shader. */
export const classic = (): Dock => dock(split('whole', 'row', LEFT, left(), code(['assembly'])));

/** Where every panel stands once it is open, those that are closed to begin with in a column of their own on the right. Beside a recipe
 *  that column is as wide as the recipe: what is looked at most is its picture. */
export const places = (picture = false): Dock => dock(split('whole', 'row', LEFT, left(['registers', 'steps']), split('beside', 'row', { secondPx: 400 }, split('work', 'row', { ratio: picture ? 0.5 : 0.614 }, code(['assembly', 'shader', 'recipe', 'program', 'notebook', 'markdown']), split('came', 'column', { ratio: 0.5 }, group('see', ['artifacts', 'canvas', 'picture', 'output', 'time', 'made']), group('more', ['tune', 'graphics']))), group('ask', ['ask']))));
