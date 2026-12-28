// The list of the new lessons to be had in a part of the person's own, by name, with Put them in and Not now (docs/decisions/0041). Closed
// any other way it answers neither, and the line that offers them stays. Drawn in the kit's dialog over the page, and over the
// notices, until it is answered.

import { render } from 'preact';
import { Dialog } from '../../moonglass/src/preact/index.ts';
import { noticesBehind } from './notices.ts';
import type { NewLesson } from './places.ts';

export interface Offered {
  /** What the list is called: the words of the line that was pressed. */
  title: string;
  /** The part they go into. */
  into: string;
  lessons: readonly NewLesson[];
}

function NewLessonsList({ open, offered: { title, into, lessons }, answer }: { open: boolean; offered: Offered; answer: (put: boolean | null) => void }) {
  const one = lessons.length === 1;
  return (
    <Dialog
      open={open}
      look="plain"
      width={480}
      label={title}
      onClose={() => answer(null)}
      footer={
        <>
          <span class="mf-tidy-gap" />
          <button type="button" class="mg-control mg-button" onClick={() => answer(false)}>
            Not now
          </button>
          <button type="button" class="mg-control mg-button primary" data-autofocus onClick={() => answer(true)}>
            {one ? 'Put it in' : 'Put them in'}
          </button>
        </>
      }
    >
      <p class="mg-asked-says">
        {one ? 'It goes' : 'Each goes'} into {into}, after the lesson of its course that comes before it. After Not now {one ? 'it is' : 'they are'} still to be had under New lessons… in the menu of {into}.
      </p>
      <ul class="mf-new-lessons">
        {lessons.map(({ id, title }) => (
          <li key={id}>{title}</li>
        ))}
      </ul>
    </Dialog>
  );
}

/** Asks whether to put these in: true for that, false for Not now, null where it was closed with neither. */
export function askNewLessons(offered: Offered): Promise<boolean | null> {
  return new Promise((done) => {
    const front = noticesBehind(document.documentElement);
    const box = document.createElement('div');
    box.className = 'mg-asked';
    document.body.append(box);
    let over = false;
    const show = (open: boolean) => render(<NewLessonsList open={open} offered={offered} answer={answer} />, box);
    const answer = (put: boolean | null) => {
      if (over) return;
      over = true;
      front();
      show(false);
      done(put);
      // It leaves softly, and is taken away after.
      setTimeout(() => (render(null, box), box.remove()), 600);
    };
    show(true);
  });
}
