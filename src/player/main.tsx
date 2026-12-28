// What plays a simulation of the contract in its frame (decision 0027): what the page handed `simContract`, checked as the
// kit checks it, played by moonglass's Simulation template, whose transport, parameters and seed are the person's and whose
// messages in Moonforge's word are the app's. One that is refused is not played: the kit's sentences are said here, and to
// the app, which tells the agent.

import { render } from 'preact';
import { dock, group, split } from '../../../moonglass/src/core/dock.ts';
import { applyLight } from '../../../moonglass/src/core/looks.ts';
import { APPEARANCE_SETTING } from '../../../moonglass/src/preact/looks.tsx';
import type { Theme } from '../../../moonglass/src/core/tiers.ts';
import { applyTheme } from '../../../moonglass/src/core/tiers.ts';
import { mountTemplate } from '../../../moonglass/src/templates/kit.tsx';
import { simulation } from '../../../moonglass/src/templates/simulation/index.tsx';
import { WORD } from '../clock.ts';
import type { Heard } from '../contract.ts';
import { refusalOf, refusedMessage } from '../contract.ts';

const heard = (window as unknown as { simContract?: { heard?: Heard } }).simContract?.heard;
const { code, options, problems } = refusalOf(heard);
const root = document.getElementById('root')!;
const look = heard?.look ?? {};
/** Narrower than this, in CSS pixels, the stage is given the whole width. */
const NARROW = 900;

if (problems.length) {
  applyTheme(document.documentElement, (look.theme as Theme | undefined) ?? 'system');
  applyLight(document.documentElement, look.light === true);
  render(
    <div class="refused" role="alert">
      <h1>This simulation does not keep to the contract</h1>
      <ul>
        {problems.map((one) => (
          <li key={one}>{one}</li>
        ))}
      </ul>
      <p>Ask the agent to write it again: it is told the same.</p>
    </div>,
    root,
  );
  const say = () => window.parent !== window && window.parent.postMessage(refusedMessage(problems), '*');
  // Said as it opens, and again to each hello, since the app may have listened only after.
  addEventListener('message', ({ source, data }) => source === window.parent && data?.[WORD] === 'sim' && !('state' in data) && say());
  say();
} else {
  // A gadget's controls are under its frame, drawn by the page round it, and its stage says its measures (docs/decisions/0047). It has no
  // bar, no tab and no head either (app.css), which is said before it is put up: the kit measures the stage's head once, as it is. In a
  // narrow pane the parameters are a tab beside the measures, under the stage, which keeps the room across; wider, the template's own.
  if (heard?.gadget) document.documentElement.dataset.gadget = '';
  const laid = heard?.gadget
    ? dock({ ...group('main', ['stage']), strip: false })
    : innerWidth < NARROW
      ? dock(split('s-mid', 'column', { secondPx: 260 }, group('main', ['stage']), group('below', ['measures', 'parameters'])))
      : null;
  const handle = mountTemplate(simulation, root, {
    options: { title: 'Simulation', at: 0, label: '', ...options, word: WORD, ...(look.theme ? { theme: look.theme } : {}), ...(look.tier ? { tier: look.tier } : {}) },
    keep: false,
    code,
    ...(laid ? { layout: { dock: laid } } : {}),
  });
  // Light or dark as the app is, whatever the system says.
  handle.app.settingValues.set(APPEARANCE_SETTING, look.light ? 'light' : 'dark');
  // It plays as it opens, as any page the agent makes does.
  handle.app.run('sim.play');
}
