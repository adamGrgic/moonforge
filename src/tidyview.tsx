// The Tidy names list: each rename Moonforge would make of a person's names, with why, to be chosen or left. Nothing is chosen until they
// choose it, and Leave them changes nothing. Drawn in the kit's dialog over the page, and over the notices, until it is answered.

import { render } from 'preact';
import { useState } from 'preact/hooks';
import { Dialog } from '../../moonglass/src/preact/index.ts';
import { noticesBehind } from './notices.ts';
import type { Rename } from './tidy.ts';
import { whyOf } from './tidy.ts';

function Tidy({ open, renames, answer }: { open: boolean; renames: readonly Rename[]; answer: (chosen: Rename[] | null) => void }) {
  const [chosen, choose] = useState<ReadonlySet<string>>(new Set());
  const turn = (key: string) => choose((was) => {
    const now = new Set(was);
    if (!now.delete(key)) now.add(key);
    return now;
  });
  const all = chosen.size === renames.length;
  return (
    <Dialog
      open={open}
      look="plain"
      width={640}
      label="Tidy names"
      onClose={() => answer(null)}
      footer={
        <>
          <button type="button" class="mg-control mg-button quiet" onClick={() => choose(all ? new Set() : new Set(renames.map((one) => one.key)))}>
            {all ? 'Choose none' : 'Choose all'}
          </button>
          <span class="mf-tidy-gap" />
          <button type="button" class="mg-control mg-button" onClick={() => answer(null)}>
            Leave them
          </button>
          <button type="button" class="mg-control mg-button primary" disabled={!chosen.size} onClick={() => answer(renames.filter((one) => chosen.has(one.key)))}>
            {chosen.size ? `Rename ${chosen.size}` : 'Rename'}
          </button>
        </>
      }
    >
      <p class="mg-asked-says">These names are written another way than Moonforge writes names now. Choose the ones to rename: the others stay as they are.</p>
      <ul class="mf-tidy" role="list">
        {renames.map((one) => (
          <li key={one.key}>
            <label>
              <input type="checkbox" checked={chosen.has(one.key)} onChange={() => turn(one.key)} data-autofocus={one === renames[0] ? true : undefined} />
              <span class="mf-tidy-names">
                <span class="mf-tidy-was">{one.was}</span>
                <span class="mf-tidy-to" aria-label="becomes">→</span>
                <span class="mf-tidy-now">{one.now}</span>
              </span>
              <span class="mf-tidy-why">{one.where ? `${one.where}: ` : ''}{whyOf(one)}</span>
            </label>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

/** Asks which of these renames to make: those chosen, or null where none is to be made. */
export function askTidy(renames: readonly Rename[]): Promise<Rename[] | null> {
  return new Promise((done) => {
    const front = noticesBehind(document.documentElement);
    const box = document.createElement('div');
    box.className = 'mg-asked';
    document.body.append(box);
    let over = false;
    const show = (open: boolean) => render(<Tidy open={open} renames={renames} answer={answer} />, box);
    const answer = (chosen: Rename[] | null) => {
      if (over) return;
      over = true;
      front();
      show(false);
      done(chosen?.length ? chosen : null);
      // It leaves softly, and is taken away after.
      setTimeout(() => (render(null, box), box.remove()), 600);
    };
    show(true);
  });
}
