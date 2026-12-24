// The agent over Ask's input: its dot, then two quiet pickers, the agent by its family's name and the model it runs on, small over the
// input's right end, and "working…" alone at its left end while it is at work, so nothing moves. The agent's opens the agents here that
// are signed in, to switch to, and Disconnect; the model's, the models its program said it offers, the one that runs checked. The one
// shown is the one that runs: chosen, said by its program, or its provider's default chosen for it by the server; none where none is known. It matches ArgoFab's agent line on purpose, as a contract and
// in Moonforge's own code over moonglass's parts: one look for an agent over the input in both.

import { useRef, useState } from 'preact/hooks';
import { askSure, mac, Popover, tooltip, useHeard } from '../../../moonglass/src/preact/index.ts';
import type { Helper } from './helper.ts';
import { runnable } from './helper.ts';
import { familyOf } from './family.ts';
import { modelsOf } from './models.ts';

/** The keys of the agent's picker and of Disconnect, which main.tsx binds to the commands of the same ids. */
export const SWITCH_KEYS = 'alt+shift+enter';
export const DISCONNECT_KEYS = 'alt+shift+backspace';
const said = (keys: string) => keys.split('+').map((one) => (one === 'alt' ? (mac ? '⌥' : 'Alt') : one === 'shift' ? (mac ? '⇧' : 'Shift') : one === 'enter' ? (mac ? '↩' : 'Enter') : one === 'backspace' ? (mac ? '⌫' : 'Backspace') : one)).join(mac ? '' : '+');

/** The name the agent goes by: its program's title, as the programs list says it. */
export const nameOf = (helper: Helper): string => (helper.on ? (helper.programs.find((one) => one.name === helper.on?.program)?.title ?? helper.on.program) : '');

/** Disconnect, asked first: what was said stays. */
export async function disconnect(helper: Helper): Promise<void> {
  const title = nameOf(helper);
  const sure = await askSure({ title: `Disconnect ${title}?`, says: helper.on?.own ? 'It can no longer see this app or answer here. What was said stays. To have it back, connect it again.' : 'It is stopped, and answers nothing more here. What was said stays.', does: 'Disconnect', danger: true, cancel: 'Stay connected' });
  if (sure) await helper.leave();
}

/** Opened by its key, the agent's picker; set by the line as it is drawn. */
let pickAgent: (() => void) | null = null;
/** Switch agent, by its key: the agent's picker opens, where one is shown. */
export function switchAgent(): void {
  pickAgent?.();
}

export function AgentLine({ helper }: { helper: Helper }) {
  useHeard(helper.listen);
  const [open, setOpen] = useState<'agent' | 'models' | null>(null);
  /** A model chosen here since the program last reported one: it is shown till the program reports again. */
  const [since, setSince] = useState<{ reported: string | undefined } | null>(null);
  const name = useRef<HTMLButtonElement>(null);
  const model = useRef<HTMLButtonElement>(null);
  pickAgent = () => setOpen('agent');
  const { on, how } = helper;
  if (!on) return null;
  const title = nameOf(helper);
  const working = how === 'working' || how === 'picking';
  const listening = how === 'listening';
  const state = working ? 'Your agent is working; it reads what you send when it next listens' : listening ? 'Your agent is listening' : 'Inactive: not listening now';
  const { line: running, list: models } = modelsOf(on, !!since && since.reported === on.reported);
  const others = runnable(helper.programs).ready;
  const close = () => setOpen(null);
  return (
    <div class={`agent-line${working ? ' is-working' : listening ? ' is-listening' : ''}`}>
      {working && (
        <span class="agent-line-state is-working" role="status">
          working<span class="agent-line-dots" aria-hidden="true">…</span>
        </span>
      )}
      <span class="agent-line-dot" role="img" aria-label={state} {...tooltip(state)} />
      <button ref={name} type="button" class="agent-line-name" aria-expanded={open === 'agent'} aria-haspopup="menu" aria-label={`${title}: switch to another agent or disconnect`} {...tooltip(`${title}: switch or disconnect`, said(SWITCH_KEYS))} onClick={() => setOpen(open === 'agent' ? null : 'agent')}>
        {familyOf(title)}
        <span class="agent-line-twist" aria-hidden="true">
          ▾
        </span>
      </button>
      {/* The model that runs, as it was chosen, said or picked for it; none where nothing is known of one. */}
      {running && (
        <button ref={model} type="button" class="agent-line-model" aria-expanded={open === 'models'} aria-haspopup="menu" aria-label={`${running}: the models ${title} offers`} {...tooltip(`${title} runs on ${running}`)} onClick={() => setOpen(open === 'models' ? null : 'models')}>
          {running}
          <span class="agent-line-twist" aria-hidden="true">
            ▾
          </span>
        </button>
      )}
      <Popover open={open === 'agent'} anchor={() => name.current} close={close} class="agent-pop" label="Agents" role="menu">
        <p class="agent-pop-head">Agents</p>
        {others.map((one) => (
          <button key={one.name} type="button" role="menuitemradio" aria-checked={one.name === on.program} class="agent-pop-item" onClick={() => (close(), one.name !== on.program && void helper.switchTo(one.name))}>
            <span>{one.title}</span>
            {one.name === on.program && <span aria-hidden="true">✓</span>}
          </button>
        ))}
        {!others.some((one) => one.name === on.program) && (
          <span role="menuitemradio" aria-checked="true" class="agent-pop-item is-model">
            <span>{title}</span>
            <span aria-hidden="true">✓</span>
          </span>
        )}
        <span class="agent-pop-rule" role="separator" />
        <button type="button" role="menuitem" class="agent-pop-item" onClick={() => (close(), void disconnect(helper))}>
          <span>Disconnect</span>
          <kbd>{said(DISCONNECT_KEYS)}</kbd>
        </button>
      </Popover>
      <Popover open={open === 'models'} anchor={() => model.current} close={close} class="agent-pop" label={`The models ${title} offers`} role="menu">
        <p class="agent-pop-head">The models {title} offers</p>
        {models.map((one) => (
          <button key={one.id} type="button" role="menuitemradio" aria-checked={one.chosen} class="agent-pop-item is-offered" disabled={on.own} onClick={() => (close(), !one.chosen && (setSince({ reported: helper.on?.reported }), void helper.chooseModel(one.id)))}>
            <span class="agent-pop-model">
              <span>
                {one.name}
                {one.isDefault && <span class="agent-pop-default"> (default)</span>}
              </span>
              {one.about && <span class="agent-pop-about">{one.about}</span>}
            </span>
            {one.chosen && <span aria-hidden="true">✓</span>}
          </button>
        ))}
        {on.own && <p class="agent-pop-note">An agent of your own chooses its own model.</p>}
        {!models.length && !on.own && <p class="agent-pop-note">{title} runs on {running}, and has said no others it offers.</p>}
      </Popover>
    </div>
  );
}
