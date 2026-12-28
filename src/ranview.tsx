// How what came of a run is kept still and short: the line on how it ran, held to its height while another run goes on (held.ts), and the
// lines a step printed that are as in the step above, folded into one (folded.ts).

import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { foldedOf, foldedSaid } from './folded.ts';
import type { Held } from './held.ts';
import { heldOf } from './held.ts';

/** What the line on how a file ran is given, so that nothing under it moves while the file runs. Called by whoever draws the line, before
 *  anything of it is drawn anew: the line is measured as it stood when the run began. */
export function useHeld(of: string, busy: boolean) {
  const line = useRef<HTMLParagraphElement>(null);
  const held = useRef<Held | null>(null);
  held.current = heldOf(held.current, of, busy, () => (line.current && parseFloat(getComputedStyle(line.current).height)) || null);
  const { height } = held.current;
  return { ref: line, ...(height === null ? {} : { 'data-held': '', style: { height: `${height}px` } }) };
}

/** What a step printed, those of its lines that are as in the step above (`above`) folded into one, which a press opens and closes again. `draw`
 *  draws a text that was printed. */
export function OwnFirst({ text, above, draw }: { text: string; above: string | null; draw: (text: string) => ComponentChildren }) {
  const [open, setOpen] = useState(false);
  const folded = foldedOf(text, above);
  if (!folded) return <>{draw(text)}</>;
  return (
    <>
      <button type="button" class="mg-control mg-button quiet mf-as-above" aria-expanded={open} onClick={() => setOpen(!open)}>
        {foldedSaid(folded)}
      </button>
      {open && draw(folded.same)}
      {draw(folded.rest)}
    </>
  );
}
