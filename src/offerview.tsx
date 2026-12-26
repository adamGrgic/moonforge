// A change the agent offers, shown to the person before it goes in: what there is and what it would be, line by line, with what it
// does on one button and Leave it on the other. Nothing goes in until they press it. Drawn in the kit's dialog over the page.

import { render } from 'preact';
import { useState } from 'preact/hooks';
import { Dialog, DiffView } from '../../moonglass/src/preact/index.ts';

interface Offer {
  title: string;
  says: string;
  older: string;
  newer: string;
  does: string;
}

function Offered({ open, offer, answer }: { open: boolean; offer: Offer; answer: (yes: boolean) => void }) {
  // None until one is chosen: it begins as the kit draws it.
  const [layout, setLayout] = useState<Parameters<typeof DiffView>[0]['layout']>(undefined);
  return (
    <Dialog
      open={open}
      look="plain"
      width={720}
      label={offer.title}
      onClose={() => answer(false)}
      footer={
        <>
          <button type="button" class="mg-control mg-button" onClick={() => answer(false)}>
            Leave it
          </button>
          <button type="button" class="mg-control mg-button primary" data-autofocus onClick={() => answer(true)}>
            {offer.does}
          </button>
        </>
      }
    >
      <p class="mg-asked-says">{offer.says}</p>
      <DiffView older={offer.older} newer={offer.newer} label={offer.title} layout={layout} onLayout={setLayout} names={['Now', 'Offered']} tall="min(52vh, 480px)" />
    </Dialog>
  );
}

/** Shows a change, and answers whether they pressed what it does. */
export function askChange(offer: Offer): Promise<boolean> {
  return new Promise((done) => {
    const box = document.createElement('div');
    box.className = 'mg-asked';
    document.body.append(box);
    let over = false;
    const show = (open: boolean) => render(<Offered open={open} offer={offer} answer={answer} />, box);
    const answer = (yes: boolean) => {
      if (over) return;
      over = true;
      show(false);
      done(yes);
      // It leaves softly, and is taken away after.
      setTimeout(() => (render(null, box), box.remove()), 600);
    };
    show(true);
  });
}
