// The menu of the app's widgets: called so, with the name of each and no more. moonglass names that menu and its lines itself and
// takes no other words for them; this goes once it does (moonglass-275).

import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import type { Menu } from '../../moonglass/src/templates/kit.tsx';

/** The app's menus, with the kit's Window among them as Widgets when it adds its own after them. */
export function withWidgets(menus: Menu[], panels: readonly { id: string }[]): Menu[] {
  const widgets: Menu = { name: 'Widgets', items: [...panels.map((one) => `panel.${one.id}`), '-', 'layout.reset'] };
  const own = [...menus];
  own.map = <T>(work: (one: Menu, at: number, all: Menu[]) => T): T[] => {
    const made = [...own].map(work);
    made.push = (...more: T[]) => Array.prototype.push.apply(made, more.map((one) => ((one as Menu).name === 'Window' ? widgets : one)));
    return made;
  };
  return own;
}

/** Each widget's line is its name; the check beside it says whether it is shown. */
export function nameWidgets(app: MoonGlass, panels: readonly { id: string; title: string }[]): void {
  for (const { id, title } of panels) {
    const was = app.commands.get(`panel.${id}`);
    if (was) app.commands.add({ ...was, name: title });
  }
}
