// What a text cell shows besides its words, drawn by moonglass in its place (visuals.ts says how each is read): a diagram laid out by
// `DiagramView`, turned downward where across would be cut off in its column and downward is narrower (`FittedDiagram`), a table its reader may see as a chart
// (Prose's `charts`), a simulation of the contract played in a frame of no origin with the kit's transport and parameters (`PageFrame`,
// in the player of decision 0027), and a figure of the course with its caption.

import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import type { ProseFence, ProseProps } from '../../moonglass/src/preact/index.ts';
import { DiagramView, PageFrame } from '../../moonglass/src/preact/index.ts';
import { refusedHeard } from './contract.ts';
import { asFigures, DIAGRAM_TEXT, drawnIn, idsIn, inked, inkFor, readDiagram, simSays, widthsOf } from './visuals.ts';

/** A lesson that another leans on, by its id: its name, and what opens it; null where no course here has it. */
export type Leans = (lesson: string) => { name: string; open: () => void } | null;

/** The lessons one leans on, a `learn` block of its words, as a line of links by their names. One that no course here has is left out:
 *  there is nothing it could open. */
export function LeansOn({ text, leans }: { text: string; leans: Leans }) {
  const all = idsIn(text).flatMap((id) => leans(id) ?? []);
  if (!all.length) return null;
  return (
    <p class="nb-leans">
      Leans on:{' '}
      {all.map(({ name, open }, at) => (
        <span key={name}>
          {at > 0 && ', '}
          <button type="button" class="mf-step" onClick={open}>
            {name}
          </button>
        </span>
      ))}
    </p>
  );
}

/** What the notebook is given to draw visuals with: the app, the figures of the lesson that is open, and how a page is shown. */
export interface Visuals {
  app: MoonGlass;
  /** The lessons a lesson leans on, by their ids. */
  leans: Leans;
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

let ruler: CanvasRenderingContext2D | null = null;
/** Measures words in the page's own letters at the size given, as the kit's `DiagramView` measures a diagram's. */
const measurer = (size: number, family: string) => (label: string) => {
  ruler ??= document.createElement('canvas').getContext('2d');
  if (!ruler) return { width: label.length * size * 0.55, height: size * 1.3 };
  ruler.font = `${size}px ${family}`;
  return { width: ruler.measureText(label).width, height: size * 1.3 };
};

/**
 * A diagram of a lesson's words, drawn by the kit in its column. One written across that would be cut off there, scrolled
 * sideways, is turned downward where that is narrower (`drawnIn`), and across again as its column widens to hold it. Its column and its words' size
 * are read where it stands, by a line of no height just before it, as the kit reads them. Its code and what Ask is told of it
 * are its text, as written.
 */
function FittedDiagram({ text, app }: { text: string; app: MoonGlass }) {
  const { diagram: read, failed } = useMemo(() => readDiagram(text), [text]);
  const line = useRef<HTMLDivElement>(null);
  const [column, setColumn] = useState(0);
  const [look, setLook] = useState({ size: DIAGRAM_TEXT, family: 'sans-serif' });
  useLayoutEffect(() => {
    const element = line.current;
    if (!element) return;
    const measure = () => {
      const style = getComputedStyle(element);
      const size = DIAGRAM_TEXT * (parseFloat(style.getPropertyValue('--mg-size')) || 1);
      setColumn(element.clientWidth);
      setLook((was) => (was.size === size && was.family === style.fontFamily ? was : { size, family: style.fontFamily }));
    };
    measure();
    const sized = new ResizeObserver(measure);
    sized.observe(element);
    return () => sized.disconnect();
  }, []);
  const widths = useMemo(() => (read ? widthsOf(read, measurer(look.size, look.family)) : null), [read, look]);
  const shown = useMemo(() => (read && widths ? drawnIn(read, widths, column, look.size) : null), [read, widths, column, look.size]);
  return (
    <>
      <div ref={line} aria-hidden="true" style={{ height: 0 }} />
      <DiagramView diagram={shown} failed={failed} source={text} lang="diagram" app={app} />
    </>
  );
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
export function visualProse({ app, figures = {}, leans, show, ink = inkOfPage() }: Visuals, words: string): Pick<ProseProps, 'source' | 'fences' | 'charts' | 'resolveImage'> {
  // An SVG figure is still an image of a data address, its ink the look's put into its words: never markup on the page.
  const image = (src: string): string | null => (figures[src] ? inked(figures[src], ink) : null);
  const diagram: ProseFence = ({ text }) => <FittedDiagram text={text} app={app} />;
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
  const learn: ProseFence = ({ text }) => <LeansOn text={text} leans={leans} />;
  return { source: asFigures(words), fences: { diagram, sim, figure, learn }, charts: true, resolveImage: image };
}
