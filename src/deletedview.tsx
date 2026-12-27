// The list of what was deleted, the last first: what each is, where it stood and when it went, with Put back (docs/decisions/0042). It
// stays open after a press, since several things are often wanted back, and says in itself what came of it. Drawn in the kit's dialog over
// the page until it is closed, and over the notices too, which would lie on its buttons.

import { render } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Dialog } from '../../moonglass/src/preact/index.ts';
import type { Deleted } from './deleted.ts';
import { NEWER, NOTHING } from './deleted.ts';
import { noticesBehind } from './notices.ts';

/** When it went: the time alone for what was deleted today, else the day too. */
const clock = (at: number) => {
  const [then, now] = [new Date(at), new Date()];
  const time = { hour: '2-digit', minute: '2-digit' } as const;
  if (then.toDateString() === now.toDateString()) return `today, ${then.toLocaleString([], time)}`;
  return then.toLocaleString([], { day: 'numeric', month: 'short', ...(then.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }), ...time });
};

function DeletedList({ open, deleted, putBack, close }: { open: boolean; deleted: Deleted; putBack: (id: string) => string; close: () => void }) {
  const [, again] = useState(0);
  const [said, say] = useState('');
  useEffect(() => deleted.listen(() => again((n) => n + 1)), [deleted]);
  const all = deleted.list();
  const first = all.find((one) => !one.waits);
  const list = useRef<HTMLUListElement>(null);
  const closing = useRef<HTMLButtonElement>(null);
  // The button that was pressed goes with its line: the keyboard goes to the one that takes its place, or to Close after the last.
  const pressed = useRef<number | null>(null);
  const buttons = () => [...(list.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])') ?? [])];
  useLayoutEffect(() => {
    if (pressed.current === null) return;
    const now = buttons();
    (now[Math.min(pressed.current, now.length - 1)] ?? closing.current)?.focus();
    pressed.current = null;
  });
  const press = (id: string, button: HTMLButtonElement) => {
    const at = buttons().indexOf(button);
    const came = putBack(id);
    pressed.current = at;
    say(came);
    again((n) => n + 1);
  };
  return (
    <Dialog
      open={open}
      look="plain"
      width={640}
      label="Deleted"
      onClose={close}
      footer={
        <>
          <span class="mf-deleted-said" role="status">
            {said}
          </span>
          <button type="button" class="mg-control mg-button" ref={closing} data-autofocus={first ? undefined : true} onClick={close}>
            Close
          </button>
        </>
      }
    >
      {all.length ? (
        <>
          <p class="mg-asked-says">The last things that were deleted, the newest first. Each goes back where it was, with its words, and nothing made since is changed.</p>
          <ul class="mf-deleted" role="list" ref={list}>
            {all.map((one) => (
              <li key={one.id}>
                <span class="mf-deleted-name">{one.name}</span>
                <button type="button" class="mg-control mg-button" aria-label={`Put back ${one.name}`} aria-describedby={`deleted-${one.id}`} disabled={!!one.waits} data-autofocus={one === first ? true : undefined} onClick={({ currentTarget }) => press(one.id, currentTarget)}>
                  Put back
                </button>
                <span class="mf-deleted-where" id={`deleted-${one.id}`}>
                  {[one.what, one.where, clock(one.at)].filter(Boolean).join(' · ')}
                  {one.waits && <span class="mf-deleted-waits">{one.waits}</span>}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p class="mg-asked-says">{deleted.isNewer ? NEWER : said ? 'Nothing else is left to put back.' : NOTHING}</p>
      )}
    </Dialog>
  );
}

let isOpen = false;
/** Shows the list until it is closed. `putBack` puts one back by its id, and answers what came of it in a sentence. */
export function showDeleted(deleted: Deleted, putBack: (id: string) => string): void {
  if (isOpen) return;
  isOpen = true;
  const front = noticesBehind(document.documentElement);
  const box = document.createElement('div');
  box.className = 'mg-asked';
  document.body.append(box);
  const show = (open: boolean) => render(<DeletedList open={open} deleted={deleted} putBack={putBack} close={close} />, box);
  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    front();
    show(false);
    // It leaves softly, and is taken away after.
    setTimeout(() => (render(null, box), box.remove()), 600);
  };
  show(true);
}
