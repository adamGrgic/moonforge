// The Graphics panel: which graphics card the machine has and how busy it is, what the page draws with, and what a lesson for the card
// runs on. The card is read by the server, again every few seconds while the panel is in sight and never while it is not.

import { useEffect, useRef, useState } from 'preact/hooks';
import { propertyGrid } from '../../moonglass/src/core/props.ts';
import { openGpuDevice } from '../../moonglass/src/gpu/webgpu.ts';
import { PropertyView, StatTile, useHeard } from '../../moonglass/src/preact/index.ts';
import { call } from './ask/link.ts';
import type { Adapter, Line, Reading } from './graphics.ts';
import { adapterSaid, cardFigures, cardLines, cardsMissing, compilerSaid } from './graphics.ts';
import type { ToolPacks } from './toolpacks.ts';
import { PackLine } from './toolpackview.tsx';

const NOBODY = () => () => {};

/** How often the card is read again while the panel is in sight, and how many readings its little lines keep. */
const AGAIN_MS = 3000;
const KEPT = 40;

/** The adapter, asked of the browser once for every panel, its device let go at once. */
let asked: Promise<Adapter> | null = null;
const adapterNow = (): Promise<Adapter> =>
  (asked ??= openGpuDevice().then((got) => {
    if ('miss' in got) return { miss: got.miss };
    const info = got.opened.adapter.info ?? {};
    got.opened.device.destroy?.();
    return { vendor: info.vendor, architecture: info.architecture, device: info.device, description: info.description, fallback: info.isFallbackAdapter === true };
  }));

const Lines = ({ title, lines }: { title: string; lines: readonly Line[] }) => (
  <PropertyView grid={propertyGrid(title, (grid) => lines.forEach(([label, value]) => grid.read(label, () => value)))} />
);

/** `packs`, where the app's server can fetch one: the press that installs a compiler that is not found, or removes the one installed. */
export function Graphics({ packs = null, failed = () => {} }: { packs?: ToolPacks | null; failed?: (error: Error) => void } = {}) {
  useHeard(packs?.listen ?? NOBODY);
  const [reading, setReading] = useState<Reading | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const [adapter, setAdapter] = useState<Adapter | null>(null);
  const [past, setPast] = useState<Record<string, number[]>>({});
  const here = useRef<HTMLDivElement>(null);

  useEffect(() => void adapterNow().then(setAdapter), []);
  useEffect(() => {
    let gone = false;
    const read = async () => {
      if (gone || document.visibilityState !== 'visible' || (here.current && !here.current.checkVisibility())) return;
      try {
        const now = await call<Reading>('GET', '/graphics');
        if (gone) return;
        setReading(now);
        setRefused(null);
        setPast((was) => Object.fromEntries(now.cards.flatMap((one, at) => (one.busy === null ? [] : [[`${at}`, [...(was[`${at}`] ?? []), one.busy].slice(-KEPT)]]))));
      } catch (error) {
        if (!gone) setRefused((error as Error).message);
      }
    };
    void read();
    const every = setInterval(() => void read(), AGAIN_MS);
    return () => {
      gone = true;
      clearInterval(every);
    };
  }, []);

  const missing = reading && cardsMissing(reading);
  const drawn = adapterSaid(adapter);
  return (
    <div class="mf-see mf-graphics" ref={here}>
      <section aria-label="Graphics card">
        <h3>Graphics card</h3>
        {refused ? (
          <p class="mf-says">Which card this machine has is read by Moonforge’s own server. {refused}</p>
        ) : !reading ? (
          <p class="mf-says">Asking the graphics driver…</p>
        ) : missing ? (
          <p class="mf-says">{missing}</p>
        ) : (
          reading.cards.map((card, at) => (
            <div class="mf-graphics-card" key={`${at}:${card.name}`}>
              <p class="mf-graphics-name">{card.name}</p>
              <div class="mf-graphics-tiles">
                {cardFigures(card).map((one) => (
                  <StatTile key={one.label} {...one} values={one.label === 'Busy' ? past[`${at}`] : undefined} ground="panel" />
                ))}
              </div>
              <Lines title={card.name} lines={cardLines(card)} />
            </div>
          ))
        )}
      </section>
      <section aria-label="What the page draws with">
        <h3>What the page draws with</h3>
        <p class="mf-says">{drawn.line}</p>
        {drawn.lines.length > 0 && <Lines title="WebGPU adapter" lines={drawn.lines} />}
      </section>
      {reading?.compilers.map((one) => {
        const pack = packs?.forLanguage(one.language.toLowerCase()) ?? null;
        return (
          <section aria-label={`${one.language} lessons`} key={one.language}>
            <h3>{one.language} lessons</h3>
            {(one.found || !pack) && <p class="mf-says">{compilerSaid(one)}</p>}
            {/* The pack that brings the compiler, offered where it is not found here, and removed where it was installed. */}
            {pack && (!one.found || pack.state === 'installed') && <PackLine packs={packs!} pack={pack} failed={failed} />}
          </section>
        );
      })}
    </div>
  );
}
