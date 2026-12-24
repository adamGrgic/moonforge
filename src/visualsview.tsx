// What a text cell shows besides its words, drawn by moonglass in its place (visuals.ts says how each is read): a diagram laid out by
// `DiagramView`, a table its reader may see as a chart (Prose's `charts`), a simulation of the contract played in a frame of no origin
// with the kit's transport and parameters (`PageFrame`, in the player of decision 0027), and a figure of the course with its caption.

import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import type { ProseFence, ProseProps } from '../../moonglass/src/preact/index.ts';
import { DiagramView, PageFrame } from '../../moonglass/src/preact/index.ts';
import { refusedHeard } from './contract.ts';
import { asFigures, inked, inkFor, readDiagram, simSays } from './visuals.ts';

/** What the notebook is given to draw visuals with: the app, the figures of the lesson that is open, and how a page is shown. */
export interface Visuals {
  app: MoonGlass;
  /** The figures the lesson came with, by the address its words give them. */
  figures?: Readonly<Record<string, string>>;
  /** The look's words ink, which an SVG figure is drawn in (`useInk`). */
  ink?: string;
  /** Shows a page in a frame of no origin, as any page the agent makes: the address it is at. */
  show: (html: string) => Promise<string>;
}

/** The look's words ink as the page has it now. */
const inkOfPage = (): string => {
  const html = document.documentElement;
  const style = getComputedStyle(html);
  return inkFor((name) => style.getPropertyValue(name), html.dataset.light === 'true' || html.hasAttribute('data-light'));
};
/** The look's words ink, read again as the look changes (its theme, or light and dark): figures drawn in it follow. */
export function useInk(): string {
  const [ink, setInk] = useState(inkOfPage);
  useEffect(() => {
    const watch = new MutationObserver(() => setInk(inkOfPage()));
    watch.observe(document.documentElement, { attributeFilter: ['data-light', 'data-theme', 'data-tier', 'style', 'class'] });
    return () => watch.disconnect();
  }, []);
  return ink;
}

/** How tall a simulation stands in its cell: room for its stage, its transport and its controls. The template keeps 320 px below the
 *  stage for its measures and parameters, so the stage itself has about 240 px of this. */
const SIM_TALL = 700;

/** A simulation written in a cell, played where it stands: its page made from its script, shown, and any refusal said under it. */
function Sim({ code, show }: { code: string; show: Visuals['show'] }) {
  const { title, says } = simSays(code);
  const [at, setAt] = useState<string | null | 'failed'>(null);
  const [refused, setRefused] = useState<string[]>([]);
  const id = useMemo(() => `sim-${Math.random().toString(36).slice(2, 10)}`, []);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    let gone = false;
    setAt(null);
    show(`<script>\n${code.replace(/<\/(script)/gi, '<\\/$1')}\n</script>`).then(
      (where) => !gone && setAt(where),
      () => !gone && setAt('failed'),
    );
    return () => void (gone = true);
  }, [code]);
  useEffect(() => {
    const heard = (event: MessageEvent) => {
      const frame = box.current?.querySelector('iframe');
      if (!frame || event.source !== frame.contentWindow) return;
      const said = refusedHeard(event.data);
      if (said) setRefused(said);
    };
    addEventListener('message', heard);
    return () => removeEventListener('message', heard);
  }, []);
  const name = title ?? 'A simulation';
  return (
    <figure class="nb-sim" ref={box} aria-label={says ? `${name}: ${says}` : name}>
      {at === 'failed' ? (
        <p class="nb-wrong">This simulation could not be shown.</p>
      ) : at === null ? (
        <p class="mf-none">Opening…</p>
      ) : (
        <div class="nb-sim-frame" style={{ height: `${SIM_TALL}px` }}>
          <PageFrame id={id} src={at} label={name} tallest={SIM_TALL} fill />
        </div>
      )}
      {refused.length > 0 && <p class="nb-wrong">It does not play: {refused.join(' ')}</p>}
      {says && <figcaption>{says}</figcaption>}
    </figure>
  );
}

/** What Prose is handed to draw a text cell with its visuals: the words, with a figure for each image alone on its line, and the
 *  fences, charts and images it draws them by. */
export function visualProse({ app, figures = {}, show, ink = inkOfPage() }: Visuals, words: string): Pick<ProseProps, 'source' | 'fences' | 'charts' | 'resolveImage'> {
  // An SVG figure is still an image of a data address, its ink the look's put into its words: never markup on the page.
  const image = (src: string): string | null => (figures[src] ? inked(figures[src], ink) : null);
  const diagram: ProseFence = ({ text }) => {
    const { diagram: read, failed } = readDiagram(text);
    return <DiagramView diagram={read} failed={failed} source={text} lang="diagram" app={app} />;
  };
  const sim: ProseFence = ({ text }) => <Sim code={text} show={show} />;
  const figure: ProseFence = ({ text }) => {
    const [src = '', ...caption] = text.split('\n');
    const at = image(src.trim());
    const said = caption.join(' ').trim();
    const drawn: ComponentChildren = at ? <img src={at} alt={said} /> : <span class="mg-prose-image-missing" role="img" aria-label={said || 'A figure'}>{said || 'A figure'}</span>;
    return (
      <figure class="nb-figure">
        {drawn}
        {said && <figcaption>{said}</figcaption>}
      </figure>
    );
  };
  return { source: asFigures(words), fences: { diagram, sim, figure }, charts: true, resolveImage: image };
}
