// The drafts of a file or a lesson, drawn: the line that says one is kept, and the draft beside what is there now, to be put in or thrown
// away. A draft is a text that was refused, for a newer one stood in the same place (bench.ts); it is there until one of the two is done.

import { useState } from 'preact/hooks';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { Dialog, DiffView, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import { UNDO_MS } from './notices.ts';

/** Says at the head of a lesson, or over a cell, that a draft of it is kept, with the way to it; nothing where there is none. */
export function DraftLine({ bench, id }: { bench: Bench; id: string }) {
  const many = bench.draftsOf(id).length;
  if (!many || !bench.tree.get(id)) return null;
  return (
    <div class="mf-update" role="status">
      <p>
        <strong>{many === 1 ? `A draft of ${bench.nameOf(id)} is kept.` : `${many} drafts of ${bench.nameOf(id)} are kept.`}</strong> It met a newer text in the same place, and is not in it.
      </p>
      <div class="ask-row">
        <button type="button" class="mg-control mg-button ghost" onClick={() => bench.look(id)}>
          See it
        </button>
      </div>
    </div>
  );
}

/** The draft that is looked at, the last one first, beside the text there is now. Drawn once in a window, whatever is open in it. */
export function DraftSeen({ app, bench }: { app: MoonGlass; bench: Bench }) {
  useHeard(bench.listen);
  const [back, setBack] = useState(0);
  // Held here, and not by what draws it, so that Earlier and Later keep the way that was chosen.
  const [layout, setLayout] = useState<Parameters<typeof DiffView>[0]['layout']>('side');
  const id = bench.looked;
  const drafts = id === null ? [] : bench.draftsOf(id);
  const at = Math.max(0, drafts.length - 1 - back);
  const draft = drafts[at];
  const name = id === null ? '' : bench.nameOf(id);
  const there = id === null ? '' : bench.codeOf(id);
  const undo = (says: string, run: () => void) => app.toasts.add(says, { ms: UNDO_MS, action: { label: 'Undo', run } });
  const throwAway = () => undo(`The draft of ${name} was thrown away`, bench.throwDraft(id!, draft!));
  const putIn = () => {
    const out = bench.putDraft(id!, draft!, there);
    if (out) undo(`The draft is in ${name}`, out);
  };
  return (
    <Dialog
      open={draft !== undefined}
      onClose={() => (setBack(0), bench.look(null))}
      label={`A draft of ${name}`}
      size="large"
      footer={
        <>
          {drafts.length > 1 && (
            <>
              <span>
                Draft {at + 1} of {drafts.length}
              </span>
              <button type="button" class="mg-control mg-button ghost" disabled={at === 0} onClick={() => setBack(drafts.length - at)}>
                Earlier
              </button>
              <button type="button" class="mg-control mg-button ghost" disabled={at === drafts.length - 1} onClick={() => setBack(drafts.length - 2 - at)}>
                Later
              </button>
            </>
          )}
          <button type="button" class="mg-control mg-button ghost" onClick={throwAway}>
            Throw it away
          </button>
          <button type="button" class="mg-control mg-button" onClick={putIn}>
            Put it in
          </button>
        </>
      }
    >
      {draft !== undefined && (
        <div class="mf-compare">
          <p>Put in, the draft takes the place of the whole text that is there now.</p>
          <DiffView key={`${id}:${at}`} older={there} newer={draft} label={`${name} as it is now, and the draft`} layout={layout} onLayout={setLayout} names={['There now', 'The draft']} head={<strong>{name}</strong>} />
        </div>
      )}
    </Dialog>
  );
}
