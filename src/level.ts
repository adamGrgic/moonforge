// What a person can do in Moonforge, command by command and menu by menu, beside the act that does it for the agent beside them, or why
// the agent has none. The commands are found where the app adds them; `level.test.ts` fails when one has no line here, or names an act
// there is not, so the two stay level as the app grows. docs/acts.md is this, written out.

import type { Act } from './ask/helper.ts';

/** The act that does it for the agent, with what it is given where that says which; or why there is none. */
export type Level = { act: string; given?: string } | { not: string };
const act = (name: string, given?: string): Level => ({ act: name, ...(given ? { given } : {}) });

const LOOKS: Level = { not: 'How Moonforge looks is the person’s own choice.' };
const LAID: Level = { not: 'How the panels lie is the person’s own; the agent opens what it shows (act=open).' };
const APART: Level = { not: 'Only the person’s own press may put something on the whole screen or open a window of its own.' };
const KEYS: Level = { not: 'A list of the person’s commands and keys: the agent is told its acts instead.' };
const WHERE: Level = { not: 'Which workspace and part is open is the person’s: another takes them away from this conversation. The agent works in any part by its id.' };
/** Downloading is the person's own word, never an agent's (AGENTS.md), and the licence it is fetched under is accepted by them alone. */
const PRESSED: Level = { not: 'Only the person’s own press downloads a pack, accepting its maker’s licence; and only theirs removes what they installed.' };
const FRAME: Level = { not: 'The frame’s own way about its tabs, panes and surfaces; the agent opens what it shows.' };
const BOARD: Level = { not: 'Moonforge shows no board, and these do nothing in it.' };

/** Every command, by its id; one that ends in `.*` stands for all of a family, each made from a list (a panel, a background). */
export const LEVEL: Readonly<Record<string, Level>> = {
  // The Project menu.
  'new.lesson': act('lesson'),
  'new.notebook': act('lesson', 'book=true'),
  'new.assembly': act('file', 'kind=assembly'),
  'new.shader': act('file', 'kind=shader'),
  'new.recipe': act('file', 'kind=recipe'),
  'new.program': act('file', 'kind=program'),
  'new.folder': act('folder'),
  'component.rename': act('rename', 'id=ID'),
  'component.copy': act('copy'),
  'component.remove': act('remove', 'id=ID'),
  'component.move': act('move', 'id=ID into=ID, into=top, to=ID, to=project'),
  // The keys on a line of the Projects tree, which do what stands in that line's menu.
  'line.rename': act('rename', 'id=ID, part=ID, project=ID'),
  'line.remove': act('remove', 'id=ID, part=ID, project=ID'),
  'line.copy': act('copy'),
  'line.notebook': act('open', 'panel=notebook'),
  'line.project.rename': act('rename', 'project=ID'),
  'line.project.remove': act('remove', 'project=ID'),
  'part.new': act('part'),
  'part.rename': act('rename', 'part=ID'),
  'part.remove': act('remove', 'part=ID'),
  'project.new': act('project, rename', 'name=…, then project=ID name=…'),
  'projects.search': { not: 'Searching narrows only what the person sees of the tree, and keeps nothing; the agent is told every project, part and folder by its id.' },
  'project.rename': act('rename', 'project=ID'),
  'project.remove': act('remove', 'project=ID'),
  'project.move': act('move', 'project=ID workspace=ID'),
  'workspace.new': act('workspace'),
  'workspace.rename': act('rename', 'workspace=ID'),
  'workspace.remove': act('remove', 'workspace=ID'),
  'names.tidy': act('tidy'),
  'deleted.list': act('deleted'),
  'places.open': WHERE,
  // The Lesson menu.
  'code.says': act('point', 'line=N says="what it means"'),
  'notebook.open': act('open', 'panel=notebook'),
  'lab.next': act('go', 'to=next'),
  'lab.back': act('go', 'to=back'),
  'lab.check': act('check'),
  'lab.hint': act('hint'),
  'cell.run': act('run'),
  'lab.fresh': act('fresh'),
  // The Run menu.
  'program.run': act('run'),
  'program.stop': act('stop'),
  'pack.install': PRESSED,
  'pack.remove': PRESSED,
  'transport.play': act('play'),
  'transport.step': act('step', 'to=N'),
  'transport.back': act('step', 'to=N'),
  'transport.start': act('step', 'to=0'),
  'transport.faster': act('speed', 'to=faster'),
  'transport.slower': act('speed', 'to=slower'),
  'sim.play': act('sim', 'do=play, do=pause'),
  'sim.step': act('sim', 'do=step'),
  'sim.back': act('sim', 'do=back'),
  'sim.again': act('sim', 'do=again'),
  'sim.faster': act('sim', 'do=faster'),
  'sim.slower': act('sim', 'do=slower'),
  'sim.page': act('sim', 'do=page'),
  'sim.controls': act('sim', 'do=controls'),
  // The View menu and the panels.
  'see.full': APART,
  'see.window': APART,
  'see.browser': APART,
  'tabs.new': act('open'),
  'panel.ask': { not: 'The agent is in that conversation already.' },
  'view.open.ask': { not: 'The agent is in that conversation already.' },
  'panel.*': act('open'),
  'view.open.*': act('open'),
  'ask.open': { not: 'The agent is in that conversation already.' },
  'ask.shown': { not: 'It reads what it is shown already: this lays it out for the person.' },
  'ask.switch': { not: 'Which agent answers is the person’s own choice; an agent does not hand itself over.' },
  'ask.disconnect': { not: 'Which agent answers is the person’s own choice; an agent does not disconnect itself.' },
  'sky.next': LOOKS,
  'sky.*': LOOKS,
  'motion.turn': LOOKS,
  'layout.page': LAID,
  'layout.tab': LAID,
  // A cell's "Begins anew" / "Goes on from above" was a button, not a command, and is gone: how a cell runs is as its course says.
  'layout.index': LAID,
  'dialog.settings': LOOKS,
  'look.*': LOOKS,
  'layout.reset': LAID,
  'palette.open': KEYS,
  'help.shortcuts': KEYS,
  // The frame's own, from moonglass.
  'nav.*': FRAME,
  'tabs.next': FRAME,
  'tabs.previous': FRAME,
  'tabs.close': FRAME,
  'panel.fold': FRAME,
  'panes.*': FRAME,
  'place.*': FRAME,
  'workspace.next': FRAME,
  'peek.*': FRAME,
  'board.*': BOARD,
};

/** Every menu's lines that do something of their own, beside the commands it lists, by the menu's id and then the line's. */
export const MENUS: Readonly<Record<string, Readonly<Record<string, Level>>>> = {
  places: { 'w-ID': WHERE, 'new-workspace': act('workspace'), 'rename-workspace': act('rename', 'workspace=ID'), 'remove-workspace': act('remove', 'workspace=ID') },
  project: { 'take-name': act('update', 'project=ID take=true'), 'keep-name': act('update', 'project=ID take=false'), rename: act('rename', 'project=ID'), add: act('part, lesson, file, folder, project'), move: act('move', 'project=ID workspace=ID'), remove: act('remove', 'project=ID') },
  part: { 'take-name': act('update', 'part=ID take=true'), 'keep-name': act('update', 'part=ID take=false'), rename: act('rename', 'part=ID'), 'new-lessons': act('offer', 'part=ID take=true, take=false'), add: act('lesson, file, folder, part'), remove: act('remove', 'part=ID') },
  component: { notebook: act('open', 'panel=notebook'), add: act('file, folder', 'in=ID'), open: act('go'), rename: act('rename', 'id=ID'), copy: act('copy'), move: act('move', 'id=ID into=ID, into=top, to=ID, to=project'), remove: act('remove', 'id=ID') },
  commands: { 'COMMAND': act('write', 'the recipe with the line in it') },
  apart: { 'PANEL-full, PANEL-window, PANEL-browser': APART },
  panels: { 'PANEL': act('open') },
  // The menus of the bar, under the gear on the page: each line is one of the commands above, and has its line there.
  gear: { 'gear-MENU': { not: 'A way to the commands, each of which has its own line above.' } },
};

/** What a person may do beside the commands and menus, with nothing but the panel it is in, and the act for each. */
export const BUTTONS: Readonly<Record<string, Level>> = {
  'Typing in a file or a lesson, or in a notebook’s piece': act('write'),
  'Edit, Done and Escape, of the words of a lesson': act('write'),
  'Open as a file, on a lesson': act('open', 'panel=markdown'),
  'See it, Put it in and Throw it away, of a draft kept beside a text': { not: 'A draft is the person’s own words that met a newer text: only they say which stands.' },
  // A shader has no sliders: how large or bright it draws is a line of its own code, which the agent changes by `write` as the person
  // changes it by typing. Whether its time goes on follows Animations, in Settings.
  'A value of This step, for a recipe': act('tune'),
  'A control or a button a simulation names': act('sim', 'set=NAME value=…, press=NAME'),
  'The seed, a parameter, a step back and the timeline of a simulation written to the contract, in its own player': act('sim', 'seed=N, set=NAME value=…, do=back, at=N'),
  'Keep, in Artifacts': act('keep'),
  'Keep mine and Take theirs, of a lesson both changed': act('update', 'take=false, take=true'),
  'Add project, beside the search of the Projects tree': act('project, rename', 'name=…, then project=ID name=…'),
  'Typing in the search of the Projects tree': { not: 'It narrows only what the person sees of the tree, and keeps nothing.' },
  'A line of the Projects tree': act('go'),
  'A line of the Projects tree dragged to another place': act('move', 'id=ID into=ID at=N, to=ID'),
  'Lines of the Projects tree dropped between the parts of a project': act('move', 'id=ID to=project at=N'),
  'Put them in and Not now, of the new lessons a line at the end of a part offers': act('offer', 'part=ID take=true, take=false'),
  'Put back, in the list under Deleted…': act('deleted', 'id=ID'),
  'Put it back, in the notice of what another window deleted': act('deleted', 'id=ID'),
  'An artifact, in Artifacts': act('see'),
  'Install, Try again and Remove of a pack, in Output': PRESSED,
  // The hall (docs/factory.md, part 5), in an app a factory was brought to. The agent's own acts for it are a piece of work of their own.
  'Show in the hall and See the new shift, on a lesson’s page': act('open', 'panel=hall'),
  'Continue, and a step of a machine, in the Hall': act('go', 'id=ID'),
  'Measure again, in the Hall': act('go, check', 'id=ID of each such lesson, then check'),
  'Continue, under order 1 in the Hall': act('go', 'id=ID'),
  'Open as a file, and Go to the hall, of a factory': act('open', 'panel=factory, panel=hall'),
  'Build a car factory, Make another factory, Write it as a file and Keep the one there is, in the Hall': { not: 'The agent has no act that chooses the factory yet: `hall.car` and `hall.set` come with the agent’s part of the factory (docs/factory.md, part 6). A lesson it runs before one is chosen takes the factory that ships, as one the person runs does.' },
  'Typing in the Factory file, and Use this file, Put back the one in use, Take a car factory as it ships and Take back the one before': { not: 'The agent does not write the factory file yet: `hall.check` and `hall.set` come with the agent’s part of the factory (docs/factory.md, part 6).' },
  'A lesson that one leans on, on its page': WHERE,
  'A machine pressed, the shift played, and its seed and what is set by hand, in the Hall': { not: 'The agent has no act for these yet: `hall.show` and playing the shift come with the agent’s part of the factory (docs/factory.md, part 6).' },
};

/** One that ends in `.*` stands for every id that begins as it does. */
export function levelOf(id: string): Level | null {
  if (LEVEL[id]) return LEVEL[id]!;
  const family = Object.keys(LEVEL).filter((one) => one.endsWith('.*') && id.startsWith(one.slice(0, -1))).sort((a, b) => b.length - a.length)[0];
  return family ? LEVEL[family]! : null;
}

/** The acts a line names: one, or several where it says so. */
export const actsNamed = (level: Level): string[] => ('act' in level ? level.act.split(/,\s*/) : []);

/** A command as it is found where it is added: its id, its name and its keys. */
export interface Found {
  id: string;
  name: string;
  keys: readonly string[];
  /** Where it is added: the app's own file, or the kit's. */
  from: string;
}

/** The commands a source adds by `commands.add({ id: …, name: … })`, a template's `${…}` as `*`. */
export function commandsIn(source: string, from: string): Found[] {
  const keys = keysIn(source);
  return [...source.matchAll(/commands\.add\(\{\s*id:\s*(['`])([^'`]+)\1,\s*name(?::\s*(?:(['`])([^'`]*)\3|([\w.]+)))?/g)].map((one) => {
    const id = one[2]!.replace(/\$\{[^}]*\}/g, '*');
    return { id, name: one[4] ?? one[5] ?? '', keys: keys.get(id) ?? [], from };
  });
}

/** The keys each command is bound to by `bind({ 'alt+r': 'program.run' })` and by a map of keys written as such. */
export function keysIn(source: string): Map<string, string[]> {
  const keys = new Map<string, string[]>();
  for (const map of source.matchAll(/(?:bind\(|_KEYS = )\{([^}]*)\}/g))
    for (const [, key, id] of map[1]!.matchAll(/'([^']+)':\s*'([^']+)'/g)) keys.set(id!, [...(keys.get(id!) ?? []), key!]);
  return keys;
}

/** The commands the menu bar lists, `{ name: 'Run', items: ['program.run', '-', …] }`, beside those the menus add themselves. */
export const menuBarIn = (source: string): string[] => [...source.matchAll(/\{\s*name:\s*'[^']+',\s*items:\s*\[([^\]]*)\]/g)].flatMap((one) => [...one[1]!.matchAll(/'([\w.-]+\.[\w.-]+)'/g)].map((each) => each[1]!));

/** The ids of the menus a source adds by `menus.add({ id: … })`. */
export const menusIn = (source: string): string[] => [...source.matchAll(/menus\.add\(\{\s*id:\s*'([^']+)'/g)].map((one) => one[1]!);
/** The ids of the tab lines a source adds by `tabLines.add({ id: … })`: lines a menu of a panel's tab has. */
export const tabLinesIn = (source: string): string[] => [...source.matchAll(/tabLines\.add\(\{\s*id:\s*'([^']+)'/g)].map((one) => one[1]!);

/** What is wrong of the two: a command or a menu with no line here, and a line that names an act there is not. */
export function unlevel(found: readonly Found[], menus: readonly string[], acts: readonly Act[]): string[] {
  const names = new Set(acts.map((one) => one.name));
  const wrong: string[] = [];
  for (const one of found) {
    const level = levelOf(one.id);
    if (!level) wrong.push(`The command ${one.id} (${one.name}) has no act, nor says why the agent has none: give it one in src/level.ts.`);
  }
  for (const id of menus) if (!MENUS[id]) wrong.push(`The menu ${id} has no line in MENUS of src/level.ts.`);
  const all = [...Object.entries(LEVEL), ...Object.values(MENUS).flatMap((one) => Object.entries(one)), ...Object.entries(BUTTONS)];
  for (const [id, level] of all) for (const name of actsNamed(level)) if (!names.has(name)) wrong.push(`${id} is done by act=${name}, and there is no such act.`);
  return wrong;
}

const said = (level: Level | null): string => (!level ? '(none)' : 'act' in level ? actsNamed(level).map((one) => `\`${one}\``).join(', ') + (level.given ? ` (${level.given})` : '') : `none: ${level.not}`);
const cell = (text: string) => text.replace(/\|/g, '\\|').replace(/\n/g, ' ');

/** Everything a person can do, beside the agent's act for it, and the acts, as docs/acts.md has it. */
export function levelDoc(found: readonly Found[], acts: readonly Act[]): string {
  const rows = found.map((one) => `| \`${one.id}\` | ${cell(one.name)} | ${one.keys.map((key) => `\`${key}\``).join(' ') || ''} | ${cell(said(levelOf(one.id)))} |`);
  const menus = Object.entries(MENUS).flatMap(([menu, lines]) => Object.entries(lines).map(([line, level]) => `| ${menu} | ${cell(line)} | ${cell(said(level))} |`));
  const buttons = Object.entries(BUTTONS).map(([what, level]) => `| ${cell(what)} | ${cell(said(level))} |`);
  const listed = acts.map((one) => `| \`${one.name}\` | ${one.takes ? `\`${cell(one.takes)}\`` : ''} | ${cell(one.says)} |`);
  return `# What a person can do in Moonforge, and the agent's act for it

Written by \`WRITE_ACTS=1 node --test src/level.test.ts\` from the commands the app adds, \`src/level.ts\` and the acts. Its test fails
where a command has no act and says no reason, so the agent beside the person can do whatever they can.

What the agent does is done at once, and the person can undo it. Where they turned off *The agent changes things without asking* in
Settings, a change it writes is shown to them and goes in when they press, and deleting, renaming, moving and putting a file back as
it came are asked of them first. An act is done in the part whose screen the agent was last shown; one that shows something is done
only in the part before them. \`./moonforge do\` does the same acts from the command line (docs/decisions/0021).

## Commands

| Command | What it says | Keys | The agent's act |
|---|---|---|---|
${rows.join('\n')}

## Menus

| Menu | Line | The agent's act |
|---|---|---|
${menus.join('\n')}

## In the panels

| What the person does | The agent's act |
|---|---|
${buttons.join('\n')}

## The acts

Each is said by \`mw emit\` of the app's act topic, as the agent is told: \`act=NAME\` and what it takes.

| Act | Takes | What it does |
|---|---|---|
${listed.join('\n')}
`;
}
