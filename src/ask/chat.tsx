// The chat with the agent beside the person: the kit's messages, its box to write in and its line of what is being done, with
// what is needed before there is an agent. What an answer brings (code, a page) is offered under it.

import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { Composer, Doing, MessageList, Prose, useHeard } from '../../../moonglass/src/preact/index.ts';
import type { Helper, Made } from './helper.ts';
import { blocksOf } from './helper.ts';

/** Where code of a language goes in the app: the button's words, and what pressing it does. */
export interface Place {
  langs: readonly string[];
  label: string;
  put: (code: string) => void;
}

export interface ChatProps {
  helper: Helper;
  places: readonly Place[];
  onMade: (made: Made) => void;
  /** What the agent sees, in a few words. */
  sees: () => string;
  /** Said where the page has no Mythwright behind it, and where nobody is signed in. */
  none: ComponentChildren;
  out: ComponentChildren;
}

export function Chat({ helper, places, onMade, sees, none, out }: ChatProps) {
  useHeard(helper.listen);
  useHeard(helper.app.listen);
  const [looking, setLooking] = useState(false);
  const { standing, programs, on, trouble, busy, steps } = helper;
  if (standing === 'opening') return <p class="ask-says">Opening…</p>;
  if (standing === 'none' || standing === 'out') return <div class="ask-says">{standing === 'none' ? none : out}</div>;
  const here = programs.filter((one) => one.here);
  const title = programs.find((one) => one.name === on)?.title ?? on;
  return (
    <div class="ask">
      <div class="ask-said">
        <MessageList
          source={helper.source}
          label="Questions and answers"
          me={helper.mine}
          empty={on ? 'Ask about anything you see. It already knows which lab you are in and where you are in it.' : ''}
          parts={(message) => {
            const code = message.kind === 'agent' ? blocksOf(message.text).flatMap(({ lang, code }) => places.filter((one) => one.langs.includes(lang)).map((place) => ({ place, code }))) : [];
            const made = helper.madeIn(message.id);
            return code.length || made.length ? (
              <div class="ask-brought">
                {code.map(({ place, code }, at) => (
                  <button key={at} type="button" class="mg-control mg-button" onClick={() => place.put(code)}>
                    {place.label}
                  </button>
                ))}
                {made.map((one) => (
                  <button key={one.id} type="button" class="mg-control mg-button" onClick={() => onMade(one)}>
                    Open “{one.name}”
                  </button>
                ))}
              </div>
            ) : null;
          }}
        />
      </div>
      {on ? (
        <div class="ask-write">
          {steps.length > 0 && <Doing name={<strong>{title}</strong>} steps={steps} label={`What ${title} is doing`} sinceAfter={60_000} />}
          {trouble && (
            <p class="ask-trouble" role="alert">
              {trouble}
            </p>
          )}
          <Composer look="flush" label="Ask" placeholder="Ask about what you see" rows={8} clearAtOnce recall={helper.source.messages().filter((one) => one.author === helper.mine).map((one) => one.text)} onSend={({ text }) => (text.trim() ? helper.send(text.trim()) : false)} />
          <p class="ask-sees">
            <button type="button" class="mg-control mg-button quiet" aria-expanded={looking} onClick={() => setLooking(!looking)}>
              {title} sees: {sees()}
            </button>
            <button type="button" class="mg-control mg-button quiet" onClick={() => void helper.leave()}>
              Disconnect
            </button>
          </p>
          {looking && (
            <div class="ask-screen">
              <Prose source={helper.screen()} compact />
            </div>
          )}
        </div>
      ) : (
        <div class="ask-connect">
          <h3>Connect an agent</h3>
          <p>It sees what you are looking at, answers here, and can write code and simulations for you. It runs on this machine, signed in as you, and is shown this app’s own folder and nothing else of yours.</p>
          {here.map((one) => (
            <button key={one.name} type="button" class="mg-control mg-button" disabled={busy} onClick={() => void helper.connect(one.name)}>
              {one.title}
            </button>
          ))}
          {!here.length && <p>No agent’s program was found on this machine. Install one, sign in to it, and open this again.</p>}
          {busy && <p role="status">Connecting…</p>}
          {trouble && (
            <p class="ask-trouble" role="alert">
              {trouble}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
