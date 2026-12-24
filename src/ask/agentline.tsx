// The agent over Ask's input: its dot, its name and the model it runs on, as it said them (never guessed), small and quiet over the
// input's right end, and "working…" alone at its left end while it is at work, so the name never moves. The name opens a small popover
// with Switch agent… and Disconnect; the model, the list of models it said it offers. It matches ArgoFab's agent line on purpose, as a
// contract and in Moonforge's own code over moonglass's parts: one look for an agent over the input in both.

import { useRef, useState } from 'preact/hooks';
import { askSure, mac, Popover, tooltip, useHeard } from '../../../moonglass/src/preact/index.ts';
import type { Helper } from './helper.ts';

/** The keys of the name's two lines, which main.tsx binds to the commands of the same ids. */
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

/** Switch agent: this one goes, and the ways to connect another are offered in its place. What was said stays. */
export async function switchAgent(helper: Helper): Promise<void> {
  const title = nameOf(helper);
  const sure = await askSure({ title: `Switch from ${title}?`, says: 'It is disconnected, and the ways to connect another agent are shown. What was said stays.', does: 'Switch agent', cancel: 'Keep it' });
  if (sure) await helper.leave();
}

export function AgentLine({ helper }: { helper: Helper }) {
  useHeard(helper.listen);
  const [open, setOpen] = useState<'agent' | 'models' | null>(null);
  const name = useRef<HTMLButtonElement>(null);
  const model = useRef<HTMLButtonElement>(null);
  const { on, how } = helper;
  if (!on) return null;
  const title = nameOf(helper);
  const working = how === 'working' || how === 'picking';
  const listening = how === 'listening';
  const state = working ? 'Your agent is working; it reads what you send when it next listens' : listening ? 'Your agent is listening' : 'Inactive: not listening now';
  const models = on.models ?? [];
  const close = () => setOpen(null);
  return (
    <div class={`agent-line${working ? ' is-working' : listening ? ' is-listening' : ''}`}>
      {working && (
        <span class="agent-line-state is-working" role="status">
          working<span class="agent-line-dots" aria-hidden="true">…</span>
        </span>
      )}
      <span class="agent-line-dot" role="img" aria-label={state} {...tooltip(state)} />
      <button ref={name} type="button" class="agent-line-name" aria-expanded={open === 'agent'} aria-haspopup="menu" {...tooltip(`${title}: switch or disconnect`)} onClick={() => setOpen(open === 'agent' ? null : 'agent')}>
        {title}
      </button>
      {on.model && (
        <button ref={model} type="button" class="agent-line-model" aria-expanded={open === 'models'} aria-haspopup="menu" aria-label={`${on.model}: the models ${title} offers`} onClick={() => setOpen(open === 'models' ? null : 'models')}>
          {on.model}
          {models.length > 0 && (
            <span class="agent-line-twist" aria-hidden="true">
              ▾
            </span>
          )}
        </button>
      )}
      <Popover open={open === 'agent'} anchor={() => name.current} close={close} class="agent-pop" label={title} role="menu">
        <p class="agent-pop-head">
          {title}
          {on.model && <span> {on.model}</span>}
        </p>
        <button type="button" role="menuitem" class="agent-pop-item" onClick={() => (close(), void switchAgent(helper))}>
          <span>Switch agent…</span>
          <kbd>{said(SWITCH_KEYS)}</kbd>
        </button>
        <button type="button" role="menuitem" class="agent-pop-item" onClick={() => (close(), void disconnect(helper))}>
          <span>Disconnect</span>
          <kbd>{said(DISCONNECT_KEYS)}</kbd>
        </button>
      </Popover>
      <Popover open={open === 'models'} anchor={() => model.current} close={close} class="agent-pop" label={`The models ${title} offers`} role="menu">
        <p class="agent-pop-head">The models {title} offers</p>
        {models.length ? (
          models.map((one) => (
            <span key={one} role="menuitemradio" aria-checked={one === on.model} class="agent-pop-item is-model">
              <span>{one}</span>
              {one === on.model && <span aria-hidden="true">✓</span>}
            </span>
          ))
        ) : (
          <p class="agent-pop-note">{title} said only the model it runs on.</p>
        )}
      </Popover>
    </div>
  );
}
