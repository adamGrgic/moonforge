// Moonforge, a first look: write something, run it, see what happened, and understand why.
//
//   info.ts    its panels and how they lie       labs.ts    the labs: lesson, code, and what an answer is
//   bench.ts   what it holds and may do          riscv.ts   the simulated processor and its assembler
//   settings.tsx what a person chooses once   seen.ts    what an agent is told of it, and may do
//   places.ts  workspaces, and the projects each is divided into
//   ask/       an agent beside the person, for any app: the chat, what it sees, what it does
//   panels.tsx what each panel draws             shader.ts  the live shader       skies.ts  what is behind it all
// This file puts them together: the panels, every command with its key, the menus, and the look.

import type { ComponentType } from 'preact';
import { mountBackdrop } from '../../moonglass/src/backdrop/index.ts';
import { groupOf, move, views as shownIn } from '../../moonglass/src/core/dock.ts';
import { panel as controls } from '../../moonglass/src/core/immediate.ts';
import { firstShownStop, focusLater } from '../../moonglass/src/core/keyboard.ts';
import { keptStore } from '../../moonglass/src/core/kept.ts';
import { transportCommands } from '../../moonglass/src/core/transport.ts';
import type { Template } from '../../moonglass/src/templates/kit.tsx';
import { mountTemplate } from '../../moonglass/src/templates/kit.tsx';
import { askWords, PageFrame, useHeard, WorkspaceSwitcher } from '../../moonglass/src/preact/index.ts';
import { Chat } from './ask/chat.tsx';
import { Helper } from './ask/helper.ts';
import type { Made } from './ask/helper.ts';
import { arrive, call } from './ask/link.ts';
import { Bench } from './bench.ts';
import { homed } from './homes.ts';
import { info, places as homes } from './info.ts';
import { LABS } from './labs.ts';
import type { Lab } from './labs.ts';
import { AssemblyCode, Lesson, OverTime, Projects, Registers, ShaderCode } from './panels.tsx';
import { keptIn, Places } from './places.ts';
import { Picture } from './shader.ts';
import { actsOn, screenOf, seenIn } from './seen.ts';
import { keptMotion, Settings } from './settings.tsx';
import { SKIES, skyOf, skyScene } from './skies.ts';

// What is kept is the app's server's where there is one, the same for every page and window; else this browser's.
const arrived = await arrive();
const kept = arrived.kept ?? keptStore();
const places = new Places(kept);
const bench = new Bench(keptIn(kept, places.project.id));

const sliders = controls('Sliders', (ui) => {
  ui.slider('size', 0, 1, { init: 0.4, step: 0.01 });
  ui.slider('glow', 0, 1, { init: 0.6, step: 0.01 });
  ui.toggle('time goes on', true);
});
let sky = skyOf(kept.read('moonforge.sky'));
/** Told once the backdrop is there: wears the sky chosen. */
let wear = () => {};
const slid = <T,>(label: string, usual: T): T => sliders.state.get(label, usual);

/** Which workspace is open and which project of it, at the top right, and the menu of them all. */
function Where({ places }: { places: Places }) {
  useHeard(places.listen);
  const { workspace, project } = places;
  return (
    <div class="mf-places">
      <WorkspaceSwitcher id={workspace.id} name={`${workspace.name} / ${project.name}`} menu="places" letters={1} />
    </div>
  );
}

/** A page the agent made, in a frame of no origin: it runs, and reaches nothing of the app's. */
function MadeFor({ bench, made }: { bench: Bench; made: () => { one: Made; at: string | null | undefined } | null }) {
  useHeard(bench.listen);
  const now = made();
  if (!now) return <p class="mf-none">Ask for a simulation, and it opens here.</p>;
  if (!now.at) return <p class="mf-none">{now.at === null ? 'That page could not be opened.' : 'Opening…'}</p>;
  return <PageFrame key={now.at} id={now.one.id} src={now.at} label={now.one.name} tallest={4000} fill />;
}

const app: Template = {
  ...info,
  parts(app, _options, { bind, say }) {
    const picture = new Picture(
      bench.codeOf(bench.shader),
      () => ({ size: slid('size', 0.4), glow: slid('glow', 0.6), moving: slid('time goes on', true) }),
      (problems) => {
        bench.shaderProblems = problems;
        bench.tell();
      },
    );
    sliders.state.listen(() => picture.again());
    let waiting: ReturnType<typeof setTimeout> | undefined;
    const onCode = (code: string) => {
      bench.write(bench.shader, code);
      clearTimeout(waiting);
      waiting = setTimeout(() => void picture.write(code), 120);
    };

    const home = (id: string) => info.panels.find((one) => one.id === id)!;
    const panel = (id: string, draw: ComponentType) => app.views.add({ id, title: home(id).title, home: home(id).home, body: { kind: 'custom', component: draw } });
    panel('lesson', () => <Lesson app={app} bench={bench} />);
    panel('assembly', () => <AssemblyCode app={app} bench={bench} />);
    panel('shader', () => <ShaderCode bench={bench} onCode={onCode} />);
    panel('registers', () => <Registers bench={bench} />);
    panel('projects', () => <Projects app={app} places={places} kept={kept} />);
    panel('time', () => <OverTime bench={bench} />);
    app.views.add({ id: 'sliders', title: 'Sliders', home: 'below', body: { kind: 'immediate', panel: sliders } });
    const tier = () => (document.documentElement.dataset.tier as 'full' | 'reduced' | 'flat') ?? 'full';
    const noPicture = (why: string | null) => void (why && app.toasts.add(`The picture cannot be drawn here. ${why}`, { kind: 'error' }));
    app.views.add({ id: 'picture', title: 'Picture', home: 'see', body: { kind: 'surface', mount: picture.surface(app.frames, tier, noPicture) } });

    // What the person has selected, so that "what does this mean?" can be asked of it. It stays while they write the question.
    let chosen = '';
    document.addEventListener('selectionchange', () => {
      const at = document.activeElement;
      const typed = at instanceof HTMLTextAreaElement ? (at.closest('.mf-code') ? at.value.slice(at.selectionStart, at.selectionEnd) : null) : null;
      const picked = getSelection();
      const read = picked?.anchorNode?.parentElement?.closest('.mf-lesson, .mf-see') ? picked.toString() : null;
      const now = typed ?? read;
      if (now === null || now.trim() === chosen) return;
      chosen = now.trim().slice(0, 2000);
      bench.tell();
    });
    const slidersSaid = () => `size ${slid('size', 0.4)}, glow ${slid('glow', 0.6)}`;
    const openNow = () => info.panels.filter((one) => shownIn(app.dock.root).includes(one.id)).map((one) => one.title);
    const helper = new Helper({
      id: info.id,
      project: () => places.project.id,
      role: 'You are the guide in Moonforge, an app where somebody who is new to it learns assembly, GPUs, AI and maths by writing code, running it and watching what happens. You sit beside them and look at the same screen.',
      screen: () => screenOf(bench, { open: openNow(), chosen, sliders: slidersSaid(), where: `Workspace ${places.workspace.name}, project ${places.project.name}.` }),
      listen: (changed) => {
        const all = [bench.listen(changed), sliders.state.listen(changed), app.listen(changed)];
        return () => all.forEach((one) => one());
      },
      acts: actsOn(bench, { open: (id) => app.openView(id), lab: (id) => app.run(`lab.${id}`), panels: info.panels.filter((one) => one.id !== 'ask') }),
    });
    let made: { one: Made; at: string | null | undefined } | null = null;
    // Another project: its code, its lab and what was said in it take the place of what was there.
    let open = places.project.id;
    places.listen(() => {
      if (places.project.id !== open) {
        open = places.project.id;
        made = null;
        chosen = '';
        bench.enter(keptIn(kept, open));
        void picture.write(bench.codeOf(bench.shader));
        // The list one was chosen from stays in front.
        show(bench.lab, 'registers');
        helper.entered();
      }
      bench.tell();
    });
    const named = async (title: string, does: string, value: string, among: readonly { id: string; name: string }[], but: string, then: (name: string) => void) => {
      const name = await askWords({ title, label: 'Name', value, does, refuse: (one) => places.refuses(one, among, but) });
      if (name) then(name);
    };
    app.commands.add({ id: 'project.new', name: 'New project…', run: () => void named(`A new project in ${places.workspace.name}`, 'Create', '', places.workspace.projects, '', (name) => places.addProject(name)) });
    app.commands.add({ id: 'project.rename', name: 'Rename this project…', run: () => void named('Rename this project', 'Rename', places.project.name, places.workspace.projects, places.project.id, (name) => places.renameProject(name)) });
    app.commands.add({ id: 'workspace.new', name: 'New workspace…', run: () => void named('A new workspace', 'Create', '', places.workspaces, '', (name) => places.addWorkspace(name)) });
    app.commands.add({ id: 'workspace.rename', name: 'Rename this workspace…', run: () => void named('Rename this workspace', 'Rename', places.workspace.name, places.workspaces, places.workspace.id, (name) => places.renameWorkspace(name)) });
    app.commands.add({ id: 'places.open', name: 'Workspaces and projects', run: () => document.querySelector<HTMLElement>('.mf-places button')?.click() });
    bind({ 'alt+w': 'places.open', 'alt+shift+n': 'project.new', 'alt+shift+m': 'project.rename', 'alt+shift+s': 'workspace.new', 'alt+shift+e': 'workspace.rename' });
    app.menus.add({
      id: 'places',
      title: 'Workspaces and projects',
      items: () => [
        { kind: 'heading', label: 'Workspaces' },
        ...places.workspaces.map(({ id, name }) => ({ id: `w-${id}`, label: name, checked: id === places.workspace.id, run: () => places.go(id) })),
        { id: 'new-workspace', command: 'workspace.new', quiet: true },
        { kind: 'separator' },
        { kind: 'heading', label: `Projects in ${places.workspace.name}` },
        ...places.workspace.projects.map(({ id, name }) => ({ id: `p-${id}`, label: name, checked: id === places.project.id, run: () => places.go(places.workspace.id, id) })),
        { id: 'new-project', command: 'project.new', quiet: true },
        { kind: 'separator' },
        { id: 'rename-project', command: 'project.rename' },
        { id: 'rename-workspace', command: 'workspace.rename' },
      ],
    });
    const put = (kind: Lab['kind']) => (code: string) => {
      const lab = kind === 'shader' ? bench.shader : bench.assembly;
      const was = bench.codeOf(lab);
      const write = (text: string) => (kind === 'shader' ? onCode(text) : bench.write(lab, text));
      if (bench.lab.kind !== kind) app.run(`lab.${lab.id}`);
      write(code);
      app.openView(kind);
      app.toasts.add('The code is in your editor', { action: { label: 'Undo', run: () => write(was) } });
    };
    panel('ask', () => (
      <Chat
        helper={helper}
        places={[
          { langs: ['asm', 'assembly', 'riscv', 'risc-v', 's'], label: 'Put this in Assembly', put: put('assembly') },
          { langs: ['glsl', 'shader'], label: 'Put this in Shader', put: put('shader') },
        ]}
        sees={() => seenIn(bench, chosen)}
        onMade={(one) => {
          const now = { one, at: undefined as string | null | undefined };
          made = now;
          bench.tell();
          app.openView('made');
          void call<{ at: string }>('POST', `/ask/show/${one.id}`).then(({ at }) => (now.at = at), () => (now.at = null)).then(() => bench.tell());
        }}
        none={<p>This is the page alone, with no server behind it, so there is nobody to ask. Open Moonforge from the Start menu, or with <code>./moonforge open</code>.</p>}
        out={<p>This page is not signed in. Open Moonforge from the Start menu, or with <code>./moonforge open</code>.</p>}
      />
    ));
    panel('made', () => <MadeFor bench={bench} made={() => made} />);
    helper.arrived(arrived);

    /** The panels a lab is done in, brought to the front; where the person put them is left alone. */
    let brought: string[] = [];
    const show = (lab: Lab, but = '') => {
      // What another lab brought goes with it; what the person opened stays.
      for (const id of brought) if (!lab.shows.includes(id)) app.closeTab(id);
      brought = lab.shows.filter((id) => brought.includes(id) || !groupOf(app.dock.root, id));
      for (const id of lab.shows) if (id !== but) app.openView(id);
      // Opening a view gives the keyboard to the first thing in it a frame later; here it is the code that is wanted.
      requestAnimationFrame(() => focusLater(() => firstShownStop(document.body, '.mf-code textarea')));
    };
    const go = (by: number) => {
      bench.go(by);
      show(bench.lab);
    };
    const check = async () => {
      if (bench.lab.kind === 'assembly') return bench.checkProgram();
      if (bench.shaderProblems.length) return bench.said({ right: false, says: 'Mend what is marked in the code first.' });
      show(bench.lab);
      const dots = await picture.dots();
      bench.said(dots ? bench.lab.check(dots) : { right: false, says: 'There is no picture yet to look at. Open the Picture panel and try again.' });
    };
    const fresh = () => {
      const { lab } = bench;
      const put = (code: string) => (lab.kind === 'shader' ? onCode(code) : bench.write(lab, code));
      const was = bench.codeOf(lab);
      put(lab.start);
      app.toasts.add('The code is as it came', { action: { label: 'Undo', run: () => put(was) } });
    };

    app.commands.add({ id: 'lab.next', name: 'Next lab', run: () => go(1) });
    app.commands.add({ id: 'lab.back', name: 'Lab before', run: () => go(-1) });
    app.commands.add({ id: 'lab.check', name: 'Check my answer', run: () => void check().catch((error: Error) => app.toasts.add(error.message, { kind: 'error' })) });
    app.commands.add({ id: 'lab.fresh', name: 'Begin this lab again', run: fresh });
    app.commands.add({ id: 'ask.open', name: 'Ask an agent', run: () => app.openView('ask') });
    bind({ 'alt+a': 'ask.open', 'alt+j': 'panel.projects' });
    LABS.forEach((lab, at) => {
      app.commands.add({ id: `lab.${lab.id}`, name: lab.title, run: () => (bench.open(lab), show(lab)) });
      bind({ [`alt+shift+${at + 1}`]: `lab.${lab.id}` });
    });
    transportCommands(app, bench.transport, 'transport');
    app.commands.add({ id: 'transport.start', name: 'Back to the start', run: () => bench.transport.timeline!.seek(0, true) });
    bind({ 'mod+enter': 'lab.check', 'alt+n': 'lab.next', 'alt+b': 'lab.back', 'alt+shift+r': 'lab.fresh', 'alt+p': 'transport.play', 'alt+.': 'transport.step', 'alt+,': 'transport.back', 'alt+home': 'transport.start', 'alt+=': 'transport.faster', 'alt+-': 'transport.slower' });
    // The layout as it was left is left alone, but for a panel that has come since: it is put in its place once, in front.
    const here = keptStore();
    if (here.read('moonforge.layout') !== '2') {
      here.write('moonforge.layout', '2');
      requestAnimationFrame(() => {
        if (groupOf(app.dock.root, 'projects')) return;
        app.openView('projects');
        app.setDock((was) => move(was, 'projects', groupOf(was.root, 'projects')!.id, 'center', 0));
      });
    }

    // However a closed panel is opened again (its key, the Window menu, the palette, the +), it stands where it stood.
    const opens = app.openView.bind(app);
    app.openView = (id) => {
      const place = info.panels.find((one) => one.id === id)?.home;
      if (place) app.setDock((was) => homed(was, id, place, homes()));
      opens(id);
    };
    app.toggleView = (id) => void (groupOf(app.dock.root, id) ? app.closeTab(id) : app.openView(id));

    // A + after the tabs of each group lists every panel there is: one that is closed opens here, one open elsewhere is shown.
    app.menus.add({
      id: 'panels',
      title: 'Panels',
      items: (into) =>
        info.panels.map(({ id, title }) => ({
          id,
          label: title,
          checked: groupOf(app.dock.root, id) !== null,
          run: () => {
            const closed = !groupOf(app.dock.root, id);
            app.openView(id);
            if (closed && into) app.setDock((was) => move(was, id, into, 'center'));
          },
        })),
    });
    app.commands.add({ id: 'tabs.new', name: 'Open a panel', paletteOnly: true, run: () => {
      const plus = document.activeElement?.closest<HTMLElement>('.mg-tabs-new') ?? document.querySelector<HTMLElement>('.mg-tabs-new');
      if (!plus) return;
      const { left, bottom } = plus.getBoundingClientRect();
      app.menus.show('panels', { x: left, y: bottom + 2 }, plus.closest<HTMLElement>('[data-group]')?.dataset.group ?? null, plus.matches(':focus-visible'), { from: plus });
    } });
    const choose = (id: typeof sky) => {
      sky = id;
      kept.write('moonforge.sky', id);
      wear();
      bench.tell();
      say(SKIES.find((one) => one.id === id)!.name);
    };
    for (const { id, name } of SKIES) app.commands.add({ id: `sky.${id}`, name, run: () => choose(id), checked: () => sky === id, paletteOnly: true });
    app.commands.add({ id: 'sky.next', name: 'Next background', run: () => choose(SKIES[(SKIES.findIndex((one) => one.id === sky) + 1) % SKIES.length]!.id) });
    bind({ 'alt+k': 'sky.next' });
    // A picture that moves by itself stops with the animations; its own switch can set it going again.
    const motion = keptMotion(app, kept, (moves) => sliders.state.set('time goes on', moves));
    app.commands.add({ id: 'motion.turn', name: 'Turn animations on or off', run: () => {
      const off = document.documentElement.dataset.motion !== 'calm';
      motion(off ? 'off' : 'on');
      say(off ? 'Animations are off' : 'Animations are on');
    } });
    bind({ 'alt+shift+a': 'motion.turn' });
    app.dialogs.add({ id: 'settings', title: 'Settings', key: 'mod+,', width: 620 });
    app.dialogs.addSection('settings', { id: 'looks', title: 'Settings', body: () => <Settings app={app} bench={bench} sky={() => sky} onMotion={motion} onSky={choose} /> });
    if (!kept.lasting) say('What you write here is gone when the page is closed.');
    return {
      bar: () => (
        <div class="mf-bar">
          <button type="button" class="mg-control mg-button quiet" onClick={() => app.run('ask.open')}>
            Ask
          </button>
          <Where places={places} />
        </div>
      ),
      menus: [
        { name: 'Labs', items: [...LABS.map((lab) => `lab.${lab.id}`), '-', 'lab.check', 'lab.fresh'] },
        { name: 'Run', items: ['transport.play', 'transport.step', 'transport.back', 'transport.start', '-', 'transport.faster', 'transport.slower'] },
        { name: 'View', items: ['dialog.settings', 'motion.turn', '-', 'sky.next', ...SKIES.map((one) => `sky.${one.id}`)] },
      ],
    };
  },
};

const { app: running } = mountTemplate(app, document.getElementById('root')!);
document.title = info.defaults.title!; // the kit writes the app's few words after it, and this one has none
(window as unknown as { app: typeof running }).app = running; // for the look: it asks which commands no key reaches

// The sky, by day in the light look and by night in the dark one.
const html = document.documentElement;
/** Whatever may have words or lines of its own over the sky. */
const WORDS = '.mf-lesson > *, .mf-see tr, .mf-says, .mf-none, .mg-code-text, .mg-transport, .mg-plot, .mg-control, .mg-tab, .tpl .mg-menu, .mg-surface canvas';
const words = () => [...document.querySelectorAll(WORDS)].filter((one) => one.checkVisibility()).map((one) => {
  // A line of code is as wide as its panel; its words are not.
  const range = document.createRange();
  range.selectNodeContents(one);
  return one.matches('.mg-code-text') ? range.getBoundingClientRect() : one.getBoundingClientRect();
});
const scene = () => skyScene({ sky, day: html.hasAttribute('data-light'), words });
const backdrop = mountBackdrop({ scene: scene(), frames: running.frames, ask: { force: 'webgl2' }, inspect: false });
wear = () => backdrop.scene(scene());
new MutationObserver(wear).observe(html, { attributeFilter: ['data-light', 'data-theme'] });
