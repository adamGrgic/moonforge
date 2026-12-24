// The agent over Ask's input, as the kit's AgentLine draws it: its dot, the agent by its family's name and the model it runs on, and
// "working…" while it is at work. What it shows is the helper's: the agents here that are signed in, to switch to, and Disconnect; the
// models its program said it offers, the one that runs checked. The one shown is the one that runs: chosen, said by its program, or its
// provider's default chosen for it by the server; none where none is known.

import { useState } from 'preact/hooks';
import { AgentLine as Line, askSure, mac, useHeard } from '../../../moonglass/src/preact/index.ts';
import type { AgentPicker } from '../../../moonglass/src/preact/index.ts';
import type { Helper } from './helper.ts';
import { runnable } from './helper.ts';
import { familyOf } from './family.ts';
import { modelsOf } from './models.ts';

/** The keys of the agent's picker and of Disconnect, which main.tsx binds to the commands of the same ids. */
export const SWITCH_KEYS = 'alt+shift+enter';
export const DISCONNECT_KEYS = 'alt+shift+backspace';
const keysSaid = (keys: string) => keys.split('+').map((one) => (one === 'alt' ? (mac ? '⌥' : 'Alt') : one === 'shift' ? (mac ? '⇧' : 'Shift') : one === 'enter' ? (mac ? '↩' : 'Enter') : one === 'backspace' ? (mac ? '⌫' : 'Backspace') : one)).join(mac ? '' : '+');

/** The name the agent goes by: its program's title, as the programs list says it. */
export const nameOf = (helper: Helper): string => (helper.on ? (helper.programs.find((one) => one.name === helper.on?.program)?.title ?? helper.on.program) : '');

/** Disconnect, asked first: what was said stays. */
export async function disconnect(helper: Helper): Promise<void> {
  const title = nameOf(helper);
  const sure = await askSure({ title: `Disconnect ${title}?`, says: helper.on?.own ? 'It can no longer see this app or answer here. What was said stays. To have it back, connect it again.' : 'It is stopped, and answers nothing more here. What was said stays.', does: 'Disconnect', danger: true, cancel: 'Stay connected' });
  if (sure) await helper.leave();
}

/** Opened by its key, the agent's picker; given by the line as it is drawn. */
let opener: ((which: AgentPicker) => void) | null = null;
/** Switch agent, by its key: the agent's picker opens, where one is shown. */
export function switchAgent(): void {
  opener?.('agent');
}

export function AgentLine({ helper }: { helper: Helper }) {
  useHeard(helper.listen);
  /** A model chosen here since the program last reported one: it is shown till the program reports again. */
  const [since, setSince] = useState<{ reported: string | undefined } | null>(null);
  const { on, how } = helper;
  if (!on) return null;
  const title = nameOf(helper);
  const state = how === 'working' || how === 'picking' ? 'working' : how === 'listening' ? 'listening' : 'inactive';
  const said = state === 'working' ? 'Your agent is working; it reads what you send when it next listens' : state === 'listening' ? 'Your agent is listening' : 'Inactive: not listening now';
  const { line: running, list: models } = modelsOf(on, !!since && since.reported === on.reported);
  const others = runnable(helper.programs).ready;
  return (
    <Line
      name={familyOf(title)}
      title={title}
      state={state}
      stateSaid={said}
      model={running || null}
      models={models.map((one) => ({ id: one.id, name: one.name, about: one.about, isDefault: one.isDefault, chosen: one.chosen }))}
      modelsNote={on.own ? 'An agent of your own chooses its own model.' : undefined}
      agents={others.map((one) => ({ id: one.name, name: one.title, chosen: one.name === on.program }))}
      onModel={(id) => (setSince({ reported: helper.on?.reported }), void helper.chooseModel(id))}
      onSwitch={(id) => void helper.switchTo(id)}
      onDisconnect={() => void disconnect(helper)}
      switchKeys={keysSaid(SWITCH_KEYS)}
      disconnectKeys={keysSaid(DISCONNECT_KEYS)}
      onOpener={(open) => (opener = open)}
    />
  );
}
