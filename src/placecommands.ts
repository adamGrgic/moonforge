// What is done to the places a person keeps work in and to what is in them, by command and by menu: workspaces, projects and their parts,
// and the lessons, files and folders of a part. Each is named as it is made, asked of before it is deleted, and can be undone right
// after; a name is kept as it was typed.

import { askSure, askWords, focusOutlineSearch } from '../../moonglass/src/preact/index.ts';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { firstShownStop } from '../../moonglass/src/core/keyboard.ts';
import type { Bench } from './bench.ts';
import { moveAmong } from './changing.ts';
import { cameSaid, Deleted } from './deleted.ts';
import { showDeleted } from './deletedview.tsx';
import { chosenLines, heldLine, landOn, leaving, lineContext, type LineMenu, menuOf } from './keyboard.ts';
import { howMany, offerSaid, putNew } from './newlessons.ts';
import { askNewLessons } from './newlessonsview.tsx';
import { UNDO_MS } from './notices.ts';
import { pagesOf } from './page.ts';
import type { Part, Places } from './places.ts';
import { hintOf, openPlaces } from './placesmenu.ts';
import { addProject } from './projectlines.ts';
import { LABEL as PROJECTS, ofLine, projectLine, projectOf } from './projects.tsx';
import { applyTidy, offerOnce, tidyNames } from './tidy.ts';
import { askTidy } from './tidyview.tsx';
import type { Component, Kind } from './tree.ts';
import { isCode } from './tree.ts';

export interface PlacesOn {
  app: MoonGlass;
  bench: Bench;
  places: Places;
  kept: Parameters<typeof offerOnce>[0];
  say: (words: string) => void;
  bind: (map: Record<string, string>, context?: string) => void;
  /** What the agent beside the person may do, among which is making a project. */
  acts: () => Parameters<typeof addProject>[0]['acts'];
  /** Whether Tidy names is offered once by itself where there is something to tidy. */
  offerTidy: boolean;
  treeOf: Parameters<typeof tidyNames>[1];
  reveal: (id: string) => void;
  /** Whether the key that is heard is one still held down, which says itself again some thirty times a second. */
  repeats: () => boolean;
  /** Goes to another place, where it was left (tabbing.ts). */
  returning: (go: () => void) => void;
  /** Told once a workspace was gone to by its name. */
  entered: () => void;
}

export function placeCommands(on: PlacesOn): { staying: (go: () => void) => void; tidyNow: (only?: readonly string[]) => Promise<number | null>; newLessons: (part: string, course?: string) => Promise<void> } {
  const { app, bench, places, kept, say, bind, treeOf, reveal } = on;
  const deleted = new Deleted(places, treeOf);
  const named = async (title: string, does: string, value: string, among: readonly { id: string; name: string }[], but: string, then: (name: string) => void) => {
    const name = await askWords({ title, label: 'Name', value, does, refuse: (one) => places.refuses(one, among, but) });
    if (name) then(name);
  };
  /** Somewhere else, gone to from Projects: that is still what is looked at. */
  const staying = (go: () => void) => {
    const there = document.getElementById('view-projects')?.checkVisibility();
    on.returning(go);
    if (there) app.openView('projects');
  };
  /** Says what was deleted, with Undo, or why it was not. Deleted from its line in the tree, `keys` gives the keyboard to the line that
   *  took its place, and after Undo to the one that came back. */
  const undone = (name: string, back: (() => void) | string, keys: ReturnType<typeof leaving> | null = null) => {
    if (typeof back === 'string') return void app.toasts.add(back, { kind: 'error' });
    app.toasts.add(`${name} was deleted`, { ms: UNDO_MS, action: { label: 'Undo', run: () => (staying(back), keys?.back()) } });
    keys?.gone();
  };
  const keysFrom = (line: string | null) => (line === null ? null : leaving(line));
  const gone = (count: number, what: string) => `${count === 1 ? `Its ${what} goes` : `Its ${count} ${what}s go`} with it. You can undo it right after.`;
  const sure = (name: string, says: string) => askSure({ title: `Delete ${name}?`, says, does: 'Delete', cancel: 'Keep it', danger: true });
  const doing = (go: () => (() => void) | string): (() => void) | string => {
    let back: (() => void) | string = '';
    staying(() => (back = go()));
    return back;
  };
  const partOf = (id: string) => places.ownerOf(id).parts.find((one) => one.id === id) ?? places.part;
  const renamePart = (id = places.part.id) => void named(`Rename ${partOf(id).name}`, 'Rename', partOf(id).name, places.ownerOf(id).parts, id, (name) => places.renamePart(name, id));
  const removePart = (id = places.part.id, line: string | null = null) => {
    const { name } = partOf(id);
    const keys = keysFrom(line);
    undone(name, doing(() => deleted.removePlace('part', id)), keys);
  };
  // The renames that would put the person's names into the convention, each chosen or left: nothing else renames what they typed.
  /** How many were renamed, or null where none was. */
  const tidyNow = async (only?: readonly string[]): Promise<number | null> => {
    const renames = tidyNames(places, treeOf).filter((one) => !only || only.includes(one.key));
    if (!renames.length) return (say('Every name here is written as Moonforge writes names'), null);
    const chosen = await askTidy(renames);
    if (!chosen) return null;
    const back = applyTidy(places, treeOf, chosen);
    bench.tell();
    app.toasts.add(`${chosen.length === 1 ? 'One name was' : `${chosen.length} names were`} renamed`, { ms: UNDO_MS, action: { label: 'Undo', run: () => (back(), bench.tell()) } });
    return chosen.length;
  };
  app.commands.add({ id: 'names.tidy', name: 'Tidy names…', run: () => void tidyNow() });
  /** Puts one of the list back, and says where it is now, or why it is not back. */
  const putBack = (id: string): string => {
    const came = deleted.putBack(id);
    bench.tell();
    const says = typeof came === 'string' ? came : cameSaid(came);
    app.toasts.add(says, typeof came === 'string' ? { kind: 'error' } : { ms: UNDO_MS });
    return says;
  };
  app.commands.add({ id: 'deleted.list', name: 'Deleted…', run: () => showDeleted(deleted, putBack) });
  // Offered once, where a name the person or their agent gave strays, and for those alone: the command lists all of them.
  if (on.offerTidy) {
    const renames = tidyNames(places, treeOf).filter((one) => one.offered);
    if (offerOnce(kept, renames)) app.toasts.add(`${renames.length === 1 ? 'A name here is' : `${renames.length} names here are`} written another way than Moonforge writes names now`, { ms: 0, action: { label: 'Tidy names…', run: () => void tidyNow(renames.map((one) => one.key)) } });
  }
  /** The first thing to be pressed in what the page has in front. */
  const inFront = () => {
    const view = document.getElementById(`view-${pagesOf(app.dock)?.active ?? 'notebook'}`);
    return view && firstShownStop(view, 'button, a[href], textarea, [tabindex]');
  };
  /** The new lessons of one course that a line of a part offers, or with none named all that are to be had there, those they left too:
   *  listed, and put in or left as the person answers. Closed with neither, nothing changes. */
  const newLessons = async (part: string, course?: string) => {
    const all = places.newLessons().filter((one) => one.part.id === part && (course === undefined || one.course.id === course));
    const lessons = all.flatMap((one) => (course === undefined ? one.order.flatMap(({ id }) => [...one.lessons, ...one.left].filter((each) => each.id === id)) : one.lessons));
    if (!all[0] || !lessons.length) return say('There are no new lessons for this part');
    const into = all[0].part.name;
    const put = await askNewLessons({ title: all.length === 1 ? offerSaid({ lessons, course: all[0].course }) : howMany(lessons.length), into, lessons });
    if (put === null) return;
    // What was pressed goes, the line, the list's button or Undo: where the keyboard was on it, it is on the part then.
    const land = () => landOn(part, inFront);
    const ids = lessons.map((one) => one.id);
    if (put) {
      const came = putNew(places, treeOf, part, ids);
      if (typeof came === 'string') return (app.toasts.add(came, { kind: 'error' }), land());
      app.toasts.add(`${came.lessons.length === 1 ? 'One lesson was' : `${came.lessons.length} lessons were`} put in ${into}`, { ms: UNDO_MS, action: { label: 'Undo', run: () => (came.back(), bench.tell(), land()) } });
    } else {
      // What another window put in while this was open is not left.
      const still = places.newLessons().flatMap((one) => one.lessons.map(({ id }) => id));
      places.settleNew(ids.filter((id) => still.includes(id)), 'left');
    }
    bench.tell();
    land();
  };
  app.commands.add({ id: 'part.new', name: 'New part…', run: () => void named(`A new part of ${places.project.name}`, 'Create', '', places.project.parts, '', (name) => staying(() => places.addPart(name))) });
  app.commands.add({ id: 'part.rename', name: 'Rename this part…', paletteOnly: true, run: () => renamePart() });
  app.commands.add({ id: 'part.remove', name: 'Delete this part', paletteOnly: true, run: () => removePart() });
  const renameProject = ({ id, name: was } = places.project) => void named(`Rename ${was}`, 'Rename', was, places.projects, id, (name) => places.renameProject(name, id));
  /** With all its parts, so it is asked of first. It can be put back for as long as that is offered. */
  const removeProject = async ({ id, name, parts } = places.project, line: string | null = null) => {
    if (places.projects.length > 1 && !(await sure(name, gone(parts.length, 'part')))) return;
    const keys = keysFrom(line);
    undone(name, doing(() => deleted.removePlace('project', id)), keys);
  };
  // Made by the agent's own act at the end of the tree, where the person sees it, and named at once: what they type is kept as typed.
  const lineOfProject = (id: string) => document.querySelector<HTMLElement>(`.mf-projects [data-line="${CSS.escape(projectLine(id))}"]`);
  const newProject = async () => {
    app.openView('projects');
    const made = await addProject({
      places,
      acts: on.acts(),
      here: { project: places.part.id, open: true },
      // Once its line is drawn, it is brought into sight under the question.
      name: async (one) => {
        await new Promise((drawn) => requestAnimationFrame(drawn));
        lineOfProject(one.id)?.scrollIntoView({ block: 'nearest' });
        return askWords({ title: `A new project in ${places.workspace.name}`, label: 'Name', value: one.name, does: 'Name it', refuse: (said) => places.refuses(said, places.projects, one.id) });
      },
    });
    if (typeof made === 'string') return void app.toasts.add(made, { kind: 'error' });
    lineOfProject(made.id)?.focus();
    const back = () => {
      const why = doing(() => places.removeProject(made.id));
      if (typeof why === 'string') app.toasts.add(why, { kind: 'error' });
    };
    app.toasts.add(`${made.name} was added`, { ms: UNDO_MS, action: { label: 'Undo', run: back } });
  };
  app.commands.add({ id: 'project.new', name: 'New project…', run: () => void newProject() });
  app.commands.add({ id: 'projects.search', name: 'Search projects', run: () => void (app.openView('projects'), requestAnimationFrame(() => focusOutlineSearch(PROJECTS))) });
  app.commands.add({ id: 'project.rename', name: 'Rename this project…', run: () => renameProject() });
  // Once a line was deleted the keyboard is on the next, and once a project is asked of, in the question. So a key that is held would go on
  // down the tree, or ask of the project that is open: it does its work once, and again for a press anew. The key is still taken, so that
  // nothing else hears its repeats.
  const once = (run: () => void) => () => (on.repeats() ? undefined : run());
  app.commands.add({ id: 'project.remove', name: 'Delete this project…', run: once(() => void removeProject()) });
  /** With all its parts, to the end of another workspace, by its name: there is Undo after. */
  const moveProject = (of = places.project, to?: string) => {
    const others = places.workspaces.filter((one) => !one.projects.some((each) => each.id === of.id));
    if (!others.length) return say('There is no other workspace to move it to. Make one first.');
    const go = (id: string) => {
      const back = doing(() => places.moveProject(of.id, id));
      if (typeof back === 'string') app.toasts.add(back, { kind: 'error' });
      else app.toasts.add(`${of.name} was moved to ${places.workspaces.find((one) => one.id === id)!.name}`, { ms: UNDO_MS, action: { label: 'Undo', run: () => staying(back) } });
    };
    if (to) return go(to);
    const named = (name: string) => others.find((one) => one.name.toLowerCase() === name.trim().toLowerCase());
    void askWords({ title: `Move ${of.name} to another workspace`, label: 'Workspace', value: others[0]!.name, does: 'Move', says: `One of ${others.map((one) => one.name).join(', ')}.`, refuse: (name) => (named(name) ? null : `There is no other workspace called ${name.trim()}.`) }).then((name) => name && go(named(name)!.id));
  };
  app.commands.add({ id: 'project.move', name: 'Move this project to another workspace…', paletteOnly: true, run: () => moveProject() });
  app.commands.add({ id: 'workspace.new', name: 'New workspace…', run: () => void named('A new workspace', 'Create', '', places.workspaces, '', (name) => staying(() => places.addWorkspace(name))) });
  const renameWorkspace = ({ id, name: was } = places.workspace) => void named(`Rename ${was}`, 'Rename', was, places.workspaces, id, (name) => places.renameWorkspace(name, id));
  const removeWorkspace = async ({ id, name, projects } = places.workspace) => {
    if (places.workspaces.length > 1 && !(await sure(name, gone(projects.length, 'project')))) return;
    undone(name, doing(() => deleted.removePlace('workspace', id)));
  };
  app.commands.add({ id: 'workspace.remove', name: 'Delete this workspace…', paletteOnly: true, run: () => void removeWorkspace() });
  app.commands.add({ id: 'workspace.rename', name: 'Rename this workspace…', run: () => renameWorkspace() });
  /** What has the keyboard: the page itself is nothing to go back to. */
  const held = () => (document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null);
  app.commands.add({ id: 'places.open', name: 'Workspaces', run: () => openPlaces(app.menus, document.querySelectorAll<HTMLElement>('.mf-places button'), held(), innerWidth) });
  bind({ 'alt+w': 'places.open', 'alt+shift+k': 'projects.search', 'alt+shift+n': 'project.new', 'alt+shift+m': 'project.rename', 'alt+shift+delete': 'project.remove', 'alt+shift+t': 'part.new', 'alt+shift+s': 'workspace.new', 'alt+shift+e': 'workspace.rename' });
  /** Where both the person and a newer version renamed a project or a part that ships: which of the two names it keeps. */
  const nameUpdate = (kind: 'part' | 'project', id: string) => {
    const now = places.renamed(kind, id);
    return now === null ? [] : [{ id: 'take-name', label: `Take theirs: ${now}`, run: () => places.settleName(kind, id, true) }, { id: 'keep-name', label: 'Keep my name', run: () => places.settleName(kind, id, false) }, { kind: 'separator' as const }];
  };
  // The projects of the one that is open are in the tree, and here are the workspaces, each with what is in it said under its name.
  app.menus.add({
    id: 'places',
    title: 'Workspaces',
    items: () => [
      ...places.workspaces.map(({ id, name, projects }) => ({ id: `w-${id}`, label: name, ...hintOf({ name, projects }), checked: id === places.workspace.id, run: () => (staying(() => places.goWorkspace(id)), on.entered()) })),
      { kind: 'separator' },
      { id: 'new-workspace', command: 'workspace.new' },
      { id: 'rename-workspace', command: 'workspace.rename' },
      ...(places.workspaces.length > 1 ? [{ id: 'remove-workspace', label: 'Delete this workspace…', danger: true, run: () => void removeWorkspace() }] : []),
    ],
  });
  app.menus.add({
    id: 'project',
    title: 'A project',
    items: (line) => {
      const of = line === null ? places.project : places.projects.find(({ id }) => id === projectOf(line));
      if (!of) return [];
      return [
        ...nameUpdate('project', of.id),
        { id: 'rename', label: 'Rename…', run: () => renameProject(of) },
        { id: 'add', label: 'Add', items: [adding(() => staying(() => places.go(of.id)), 'part.new', 'Part…'), { kind: 'separator' }, ...addIn(() => staying(() => places.go(of.id))), { kind: 'separator' }, adding(() => {}, 'project.new', 'Project…')] },
        ...(places.workspaces.length > 1 ? [{ id: 'move', label: 'Move to', items: places.workspaces.filter((one) => one.id !== places.workspace.id).map(({ id, name }) => ({ id: `to-${id}`, label: name, run: () => moveProject(of, id) })) }] : []),
        { kind: 'separator' },
        { id: 'remove', label: 'Delete…', danger: true, run: () => void removeProject(of, line) },
      ];
    },
  });
  // Something new of the project: it is named, put beside what is open or in the folder asked for, and opened.
  const WHAT: Partial<Record<Kind, [string, string]>> = { folder: ['A new folder', 'Folder'], assembly: ['A new assembly file', 'program.s'], shader: ['A new shader', 'picture.glsl'], recipe: ['A new recipe', 'recipe.rf'], program: ['A new program', 'program.py'] };
  const create = async (kind: Kind, into = bench.tree.get(bench.chosen)?.in ?? null) => {
    const [title, value] = WHAT[kind]!;
    const name = await askWords({ title, label: 'Name', value, does: 'Create', refuse: (one) => bench.tree.refuses(one, into) });
    if (!name) return;
    const made = bench.tree.add(kind, name, into);
    if (kind !== 'folder') reveal(made.id);
  };
  const lesson = async () => {
    const title = await askWords({ title: 'A new lesson', label: 'What is it about?', value: '', does: 'Create', refuse: (one) => bench.tree.refuses(one, null) });
    if (!title) return;
    const made = bench.tree.addLesson({ title, text: '', files: [{ kind: bench.code && isCode(bench.code) ? bench.code.kind : 'assembly', text: '' }] });
    reveal(made.id);
    app.openView('lesson');
  };
  const rename = async (one: Component | null, part = places.part) => {
    if (!one) return say('Choose something under Projects first.');
    const name = await askWords({ title: `Rename ${one.name}`, label: 'Name', value: one.name, does: 'Rename', refuse: (said) => treeOf(part).refuses(said, one.in, one.id) });
    if (name) (treeOf(part).rename(one.id, name), bench.tell());
  };
  const copy = (one: Component | null) => {
    const made = one && bench.tree.copy(one.id);
    if (made) reveal(made.id);
    else say('Only code is copied.');
  };
  const remove = (one: Component | null, part = places.part, line: string | null = null) => {
    if (!one) return say('Choose something under Projects first.');
    const keys = keysFrom(line);
    const back = deleted.remove(part, one.id);
    if (typeof back === 'string') return void app.toasts.add(back, { kind: 'error' });
    bench.tell();
    app.toasts.add(`${one.name} was deleted`, { ms: UNDO_MS, action: { label: 'Undo', run: () => (back(), bench.tell(), keys?.back()) } });
    keys?.gone();
  };
  /** Where things of the open part may go: the top of it, a folder of it that is in none of them, and another part of its project,
   *  each with its name. */
  const placesFor = (ones: readonly Component[]) => {
    const inside = new Set(ones.flatMap((one) => [one.id, ...bench.tree.listed(one.id).map((each) => each.id)]));
    const folders = bench.tree.listed().filter((each) => each.kind === 'folder' && !inside.has(each.id) && !ones.every((one) => one.in === each.id));
    return [
      ...(ones.every((one) => one.in === null) ? [] : [{ id: 'top', name: `The top of ${places.part.name}`, part: places.part, into: null }]),
      ...folders.map((each) => ({ id: each.id, name: each.name, part: places.part, into: each.id })),
      ...places.project.parts.filter((each) => each.id !== places.part.id).map((each) => ({ id: `part-${each.id}`, name: each.name, part: each, into: null })),
    ];
  };
  /** Several are moved together in the order they are drawn, as one change that one Undo puts back. */
  const moveTo = (ones: readonly Component[], to: { name: string; part: Part; into: string | null }) => {
    const back = moveAmong(places, treeOf, places.part, ones.map((one) => one.id), to.part, to.into);
    if (typeof back === 'string') return app.toasts.add(back, { kind: 'error' });
    bench.tell();
    app.toasts.add(`${ones.length === 1 ? ones[0]!.name : `${ones.length} things`} ${ones.length === 1 ? 'was' : 'were'} moved to ${to.name}`, { ms: UNDO_MS, action: { label: 'Undo', run: () => (back(), bench.tell()) } });
  };
  /** What is moved: the things of the open part chosen together where `one` is among them, or `one` alone. */
  const movedWith = (one: Component): Component[] => {
    const all = chosenLines().map(ofLine).filter((each) => each.part === places.part.id && each.component && !each.output).map((each) => bench.tree.get(each.component)!).filter(Boolean);
    return all.length > 1 && all.some((each) => each.id === one.id) ? all : [one];
  };
  const moveThing = async (one: Component | null) => {
    if (!one) return say('Choose something under Projects first.');
    const ones = movedWith(one);
    const all = placesFor(ones);
    if (!all.length) return say('There is nowhere else in this project to move it to.');
    const named = (name: string) => all.find((each) => each.name.toLowerCase() === name.trim().toLowerCase());
    const name = await askWords({ title: `Move ${ones.length === 1 ? one.name : `${ones.length} things`}`, label: 'To', value: all[0]!.name, does: 'Move', says: `A folder, the top of the part or another part: ${all.map((each) => each.name).join(', ')}.`, refuse: (said) => (named(said) ? null : `There is nowhere called ${said.trim()} to move it to.`) });
    if (name) moveTo(ones, named(name)!);
  };
  const chosenNow = () => bench.tree.get(bench.chosen);
  app.commands.add({ id: 'new.assembly', name: 'New assembly file…', run: () => void create('assembly') });
  app.commands.add({ id: 'new.shader', name: 'New shader…', run: () => void create('shader') });
  app.commands.add({ id: 'new.recipe', name: 'New recipe…', run: () => void create('recipe') });
  app.commands.add({ id: 'new.program', name: 'New program…', run: () => void create('program') });
  app.commands.add({ id: 'new.lesson', name: 'New lesson…', run: () => void lesson() });
  app.commands.add({ id: 'new.notebook', name: 'New notebook…', run: () => void (async () => {
    const title = await askWords({ title: 'A new notebook', label: 'What is it about?', value: '', does: 'Create', refuse: (one) => bench.tree.refuses(one, null) });
    if (!title) return;
    const made = bench.tree.add('lesson', title, null, { text: '', book: true });
    bench.open(made.id);
    app.openView('notebook');
  })() });
  app.commands.add({ id: 'notebook.open', name: 'See this as a notebook', run: () => app.openView('notebook') });
  app.commands.add({ id: 'new.folder', name: 'New folder…', run: () => void create('folder') });
  app.commands.add({ id: 'component.rename', name: 'Rename what is open…', run: () => void rename(chosenNow()) });
  app.commands.add({ id: 'component.copy', name: 'Copy what is open', run: () => copy(chosenNow()) });
  app.commands.add({ id: 'component.remove', name: 'Delete what is open', run: () => remove(chosenNow()) });
  app.commands.add({ id: 'component.move', name: 'Move what is open…', paletteOnly: true, run: () => void moveThing(chosenNow()) });
  bind({ 'alt+shift+1': 'new.assembly', 'alt+shift+2': 'new.shader', 'alt+shift+3': 'new.folder', 'alt+shift+4': 'new.recipe', 'alt+shift+x': 'new.program', 'alt+shift+9': 'new.lesson', 'alt+shift+0': 'new.notebook', 'alt+m': 'notebook.open', 'alt+shift+h': 'panel.notebook', 'alt+shift+i': 'panel.artifacts', 'alt+shift+d': 'component.copy' });
  // On a line of the tree a key does what stands in that line's own menu, by running it, and where that has no such line it does nothing:
  // it never falls back to what is open, which may be another. `only` is the one kind of line that a key of a project means something on.
  const onLine = (item: string, several: string, only?: LineMenu) => () => {
    const line = heldLine(document.activeElement);
    if (line === null) return say('Go to a line under Projects by the arrow keys first.');
    if (chosenLines(document.activeElement).length > 1) return say(`${several} Press Escape to let the others go.`);
    const menu = menuOf(line);
    if (!menu || (only && menu !== only)) return;
    for (const one of app.menus.get(menu)!.items(line)) if ('run' in one && one.id === item) return void one.run?.();
  };
  // The sheet of keys is made of these names, so each says what its key does and where. Each has a key, and none is for the palette alone.
  app.commands.add({ id: 'line.rename', name: 'Rename the line the keyboard is on, under Projects…', run: onLine('rename', 'Rename takes one line at a time.') });
  app.commands.add({ id: 'line.remove', name: 'Delete the line the keyboard is on, under Projects', run: once(onLine('remove', 'Delete takes one line at a time.')) });
  app.commands.add({ id: 'line.copy', name: 'Copy the line the keyboard is on, under Projects', run: onLine('copy', 'Copy takes one line at a time.') });
  app.commands.add({ id: 'line.notebook', name: 'See the line the keyboard is on, under Projects, as a notebook', run: onLine('notebook', 'A notebook is of one line at a time.') });
  app.commands.add({ id: 'line.project.rename', name: 'Rename the project the keyboard is on, under Projects…', run: onLine('rename', 'Rename takes one line at a time.', 'project') });
  app.commands.add({ id: 'line.project.remove', name: 'Delete the project the keyboard is on, under Projects…', run: once(onLine('remove', 'Delete takes one line at a time.', 'project')) });
  bind({ 'f2': 'line.rename', 'delete': 'line.remove', 'alt+shift+d': 'line.copy', 'alt+m': 'line.notebook', 'alt+shift+m': 'line.project.rename', 'alt+shift+delete': 'line.project.remove' }, lineContext(app));
  const NEW = { assembly: 'Assembly file…', shader: 'Shader…', recipe: 'Recipe…', program: 'Program…', folder: 'Folder…' } as const;
  const KINDS = ['assembly', 'shader', 'recipe', 'program', 'folder'] as const;
  const newIn = (into?: string | null) => KINDS.map((kind) => ({ id: `new-${kind}`, label: NEW[kind], run: () => void create(kind, into) }));
  /** A line that adds something, where `first` has gone to: a project, or a part of one. */
  const adding = (first: () => void, command: string, label: string) => ({ id: command.replace('.', '-'), label, run: () => (first(), app.commands.get(command)!.run()) });
  const addIn = (first: () => void) => [adding(first, 'new.lesson', 'Lesson…'), adding(first, 'new.notebook', 'Notebook…'), ...KINDS.map((kind) => ({ id: `new-${kind}`, label: NEW[kind], run: () => (first(), void create(kind, null)) }))];
  // A line of another part is of that one: it is gone to first by what shows or makes something there (`there`). What renames or deletes
  // is done where it is (`inPlace`), and what is open stays open.
  const lineMenu = (line: string | null) => {
    const { part, component } = ofLine(line ?? '');
    const of = places.partOf(part);
    return {
      component,
      thing: of && treeOf(of).get(component),
      there: (work: (one: Component | null) => void) => () => (places.goTo(part), work(bench.tree.get(component))),
      inPlace: (work: (one: Component | null, part?: Part) => void) => () => (of ? work(treeOf(of).get(component), of) : work(null)),
    };
  };
  app.menus.add({
    id: 'component',
    title: 'A component',
    items: (line) => {
      const { component, thing, there, inPlace } = lineMenu(line);
      const one = ofLine(line ?? '').part === places.part.id ? bench.tree.get(component) : null;
      const folder = one?.kind === 'folder';
      // As many are moved as the menu says, whatever is chosen by the time it is answered.
      const ones = one ? movedWith(one) : [];
      const to = one ? placesFor(ones) : [];
      return [
        ...(one && (folder || isCode(one) || one.kind === 'lesson') ? [{ id: 'notebook', label: 'See as a notebook', run: there((each) => {
          const first = each?.kind === 'folder' ? bench.tree.children(each.id).find((inside) => inside.kind === 'lesson' || isCode(inside)) : each;
          if (!first) return say('There is nothing in this folder yet.');
          bench.open(first.id);
          app.openView('notebook');
        }) }] : []),
        ...(folder ? [{ id: 'add', label: 'Add', items: newIn(component) }] : [{ id: 'open', label: 'Open', run: there((each) => each && reveal(each.id)) }]),
        { kind: 'separator' },
        { id: 'rename', label: 'Rename…', run: inPlace((each, part) => void rename(each, part)) },
        ...(isCode(one) ? [{ id: 'copy', label: 'Copy', run: there(copy) }] : []),
        ...(to.length ? [{ id: 'move', label: ones.length > 1 ? `Move ${ones.length} to` : 'Move to', items: to.map((each) => ({ id: `to-${each.id}`, label: each.name, run: () => moveTo(ones, each) })) }] : []),
        ...(thing?.kind === 'conversation' ? [] : [{ id: 'remove', label: 'Delete', danger: true, run: inPlace((each, part) => remove(each, part, line)) }]),
      ];
    },
  });
  app.menus.add({
    id: 'part',
    title: 'A part',
    items: (line) => {
      const { there } = lineMenu(line);
      return [
        ...nameUpdate('part', ofLine(line ?? '').part),
        { id: 'rename', label: 'Rename…', run: () => renamePart(ofLine(line ?? '').part) },
        ...(places.newLessons().some((one) => one.part.id === ofLine(line ?? '').part) ? [{ id: 'new-lessons', label: 'New lessons…', run: () => void newLessons(ofLine(line ?? '').part) }] : []),
        { id: 'add', label: 'Add', items: [...addIn(there(() => {})), { kind: 'separator' }, adding(there(() => {}), 'part.new', 'Part…')] },
        { kind: 'separator' },
        { id: 'remove', label: 'Delete', danger: true, run: () => removePart(ofLine(line ?? '').part, line) },
      ];
    },
  });
  return { staying, tidyNow, newLessons };
}
