// A pack where a lesson that needs it is open: what it is, from whom, how large, its maker's licence, and the one press that installs
// it, or how far it has come, or Remove. Its words are `offerOf`'s; nothing is downloaded until the press, and the press asks first.

import { useState } from 'preact/hooks';
import { Dialog, useHeard } from '../../moonglass/src/preact/index.ts';
import type { ToolPack, ToolPacks } from './toolpacks.ts';
import { askedOf, offerOf } from './toolpacks.ts';

export function PackLine({ packs, pack, failed }: { packs: ToolPacks; pack: ToolPack; failed: (error: Error) => void }) {
  const { says, licence, press, done } = offerOf(pack);
  const go = () => void (press?.does === 'remove' ? packs.remove(pack.id) : packs.install(pack.id)).catch(failed);
  return (
    <div class="mf-pack" data-state={pack.state} role="group" aria-label={pack.title}>
      <p class="mf-pack-says" role="status">
        {says}
      </p>
      {licence && (
        <p class="mf-pack-licence">
          {licence.says}{' '}
          <a href={licence.url} target="_blank" rel="noreferrer noopener">
            {licence.name}
          </a>
        </p>
      )}
      {done !== null && <progress class="mf-pack-done" max={1} value={done} aria-label={says} />}
      {press && (
        <button type="button" class={`mg-control mg-button${press.does === 'install' ? ' primary' : ''}`} onClick={go}>
          {press.label}
        </button>
      )}
    </div>
  );
}

/** The pack a lesson in `language` needs, where there is one and it is not installed: shown over what came of the run. */
export function PackOffer({ packs, language, failed }: { packs: ToolPacks; language: string; failed: (error: Error) => void }) {
  useHeard(packs.listen);
  const pack = packs.forLanguage(language);
  if (!pack || pack.state === 'installed') return null;
  return <PackLine packs={packs} pack={pack} failed={failed} />;
}

/** What a pack's own words say first, as one short line: "… run on the processor here, which stands in for the card." */
const first = (says: string) => (/^[^.]*\./.exec(says)?.[0] ?? says).trim();

/**
 * The pack a cell in `language` needs, as one line at the top of the cell: what it runs on now and, as a quiet button, the offer, which
 * opens a small dialog of what is downloaded, from whom, its maker's licence, and Install. Installing, it says how far it has come;
 * installed, where it runs; failed, what went wrong and its number, with Try again. Nothing where no pack is for it.
 */
export function PackCell({ packs, language, failed }: { packs: ToolPacks; language: string; failed: (error: Error) => void }) {
  useHeard(packs.listen);
  const [asking, setAsking] = useState(false);
  const pack = packs.forLanguage(language);
  if (!pack) return null;
  const { says, licence, press, done } = offerOf(pack);
  const install = () => (setAsking(false), void packs.install(pack.id, true).catch(failed));
  const asked = askedOf(pack);
  const line =
    pack.state === 'installed' ? `${pack.title} is installed: its cells are built and run on your graphics card.`
    : pack.state === 'offered' && !pack.failed ? first(pack.says)
    : says;
  return (
    <div class="nb-pack" data-state={pack.state} role="group" aria-label={pack.title}>
      <span class="nb-pack-says" role="status">
        {line}
      </span>
      {pack.state === 'offered' && press && (
        <button type="button" class="mg-control mg-button quiet nb-pack-offer" onClick={() => (pack.failed ? install() : setAsking(true))}>
          {pack.failed ? 'Try again' : pack.offer}
        </button>
      )}
      {done !== null && <progress class="mf-pack-done" max={1} value={done} aria-label={says} />}
      <Dialog
        open={asking}
        onClose={() => setAsking(false)}
        label={asked.title}
        look="plain"
        size="small"
        footer={
          <>
            <button type="button" class="mg-control mg-button" onClick={() => setAsking(false)}>
              Cancel
            </button>
            <button type="button" class="mg-control mg-button primary" onClick={install}>
              {asked.does}
            </button>
          </>
        }
      >
        <p>
          {pack.what}, version {pack.version}: {(pack.size / 1e6).toFixed(1)} MB from {pack.from}, kept in Moonforge's own folder. Nothing is downloaded until you press {asked.does}.
        </p>
        {licence && (
          <p class="mf-pack-licence">
            {licence.says}{' '}
            <a href={licence.url} target="_blank" rel="noreferrer noopener">
              {licence.name}
            </a>
          </p>
        )}
      </Dialog>
    </div>
  );
}
