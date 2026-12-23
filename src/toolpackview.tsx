// A pack where a lesson that needs it is open: what it is, from whom, how large, its maker's licence, and the one press that installs
// it, or how far it has come, or Remove. Its words are `offerOf`'s; nothing is downloaded until the press, and the press asks first.

import { useHeard } from '../../moonglass/src/preact/index.ts';
import type { ToolPack, ToolPacks } from './toolpacks.ts';
import { offerOf } from './toolpacks.ts';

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
