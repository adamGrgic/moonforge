// Moonforge, a first look: write something, run it, see what happened, and understand why.
//
//   info.ts    its panels and how they lie       labs.ts    the labs: lesson, code, and what an answer is
//   bench.ts   what it holds and may do          riscv.ts   the simulated processor and its assembler
//   panels.tsx what each panel draws             shader.ts  the live shader       skies.ts  what is behind it all
// This file puts them together: the panels, every command with its key, the menus, and the look.

import type { ComponentType } from 'preact';
import { mountBackdrop } from '../../moonglass/src/backdrop/index.ts';
import { panel as controls } from '../../moonglass/src/core/immediate.ts';
import { firstShownStop, focusLater } from '../../moonglass/src/core/keyboard.ts';
import { keptStore } from '../../moonglass/src/core/kept.ts';
import { transportCommands } from '../../moonglass/src/core/transport.ts';
import type { Template } from '../../moonglass/src/templates/kit.tsx';
import { mountTemplate } from '../../moonglass/src/templates/kit.tsx';
import { Bench } from './bench.ts';
import { info } from './info.ts';
import { LABS } from './labs.ts';
import type { Lab } from './labs.ts';
import { AssemblyCode, Lesson, OverTime, Registers, ShaderCode } from './panels.tsx';
import { Picture } from './shader.ts';
import { SKIES, skyOf, skyScene } from './skies.ts';

const kept = keptStore();
const bench = new Bench(kept);

const sliders = controls('Sliders', (ui) => {
  ui.slider('size', 0, 1, { init: 0.4, step: 0.01 });
  ui.slider('glow', 0, 1, { init: 0.6, step: 0.01 });
  ui.toggle('time goes on', true);
});
let sky = skyOf(kept.read('moonforge.sky'));
/** Told once the backdrop is there: wears the sky chosen. */
let wear = () => {};
const slid = <T,>(label: string, usual: T): T => sliders.state.get(label, usual);

const app: Template = {
  ...info,
  parts(app, _options, { bind, say }) {
    const picture = new Picture(
      bench.codeOf(bench.shader),
      () => ({ size: slid('size', 0.4), glow: slid('glow', 0.6), moving: slid('time goes on', true) && document.documentElement.dataset.motion !== 'calm' }),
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
    panel('time', () => <OverTime bench={bench} />);
    app.views.add({ id: 'sliders', title: 'Sliders', home: 'below', body: { kind: 'immediate', panel: sliders } });
    const tier = () => (document.documentElement.dataset.tier as 'full' | 'reduced' | 'flat') ?? 'full';
    const noPicture = (why: string | null) => void (why && app.toasts.add(`The picture cannot be drawn here. ${why}`, { kind: 'error' }));
    app.views.add({ id: 'picture', title: 'Picture', home: 'see', body: { kind: 'surface', mount: picture.surface(app.frames, tier, noPicture) } });

    /** The panels a lab is done in, brought to the front; where the person put them is left alone. */
    const show = (lab: Lab) => {
      // The code last, which leaves the keyboard there: it is where one goes on.
      for (const id of lab.kind === 'shader' ? ['sliders', 'picture', 'shader'] : ['time', 'registers', 'assembly']) app.openView(id);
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
    LABS.forEach((lab, at) => {
      app.commands.add({ id: `lab.${lab.id}`, name: lab.title, run: () => (bench.open(lab), show(lab)) });
      bind({ [`alt+shift+${at + 1}`]: `lab.${lab.id}` });
    });
    transportCommands(app, bench.transport, 'transport');
    app.commands.add({ id: 'transport.start', name: 'Back to the start', run: () => bench.transport.timeline!.seek(0, true) });
    bind({ 'mod+enter': 'lab.check', 'alt+n': 'lab.next', 'alt+b': 'lab.back', 'alt+shift+r': 'lab.fresh', 'alt+p': 'transport.play', 'alt+.': 'transport.step', 'alt+,': 'transport.back', 'alt+home': 'transport.start', 'alt+=': 'transport.faster', 'alt+-': 'transport.slower' });
    requestAnimationFrame(() => show(bench.lab));
    const choose = (id: typeof sky) => {
      sky = id;
      kept.write('moonforge.sky', id);
      wear();
      say(SKIES.find((one) => one.id === id)!.name);
    };
    for (const { id, name } of SKIES) app.commands.add({ id: `sky.${id}`, name, run: () => choose(id), checked: () => sky === id, paletteOnly: true });
    app.commands.add({ id: 'sky.next', name: 'Next background', run: () => choose(SKIES[(SKIES.findIndex((one) => one.id === sky) + 1) % SKIES.length]!.id) });
    bind({ 'alt+k': 'sky.next' });
    if (!kept.lasting) say('What you write here is gone when the page is closed.');
    return {
      menus: [
        { name: 'Labs', items: [...LABS.map((lab) => `lab.${lab.id}`), '-', 'lab.check', 'lab.fresh'] },
        { name: 'Run', items: ['transport.play', 'transport.step', 'transport.back', 'transport.start', '-', 'transport.faster', 'transport.slower'] },
        { name: 'View', items: ['sky.next', ...SKIES.map((one) => `sky.${one.id}`)] },
      ],
    };
  },
};

const { app: running } = mountTemplate(app, document.getElementById('root')!);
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
