// What is seen, on the whole screen: the same box, so that what runs in it goes on. A page somebody else wrote was made for some width
// and knows nothing of this: it is given a size that its words can be read at from a chair, and then as much width as leaves nothing
// of it under the edge of the screen.

import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { FullBox, tooltip, useFullScreen } from '../../moonglass/src/preact/index.ts';
import { widest, zoomFor } from './fit.ts';

/** Lays a page out for the whole screen, and again as that changes; what is handed back puts it as it was. */
function laidOut(box: HTMLElement, frame: HTMLIFrameElement): () => void {
  const whole = box.closest<HTMLElement>('.big-box')!;
  const was = frame.style.cssText;
  let nth = 0;
  let over = false;
  const ask = (): Promise<{ tall: number; ground: string }> =>
    new Promise((done) => {
      const mine = (nth += 1);
      const end = (said: { tall: number; ground: string }) => (clearTimeout(late), removeEventListener('message', heard), done(said));
      const heard = ({ source, data }: MessageEvent) => {
        if (source === frame.contentWindow && data?.moonforge === 'size' && data.nth === mine) end({ tall: Number(data.tall) || 0, ground: String(data.ground) });
      };
      // One that does not answer is let have all there is.
      const late = setTimeout(() => end({ tall: 0, ground: '' }), 400);
      addEventListener('message', heard);
      frame.contentWindow?.postMessage({ moonforge: 'size?', nth: mine }, '*');
    });
  const lay = async () => {
    const { clientWidth: width, clientHeight: height } = box;
    const zoom = zoomFor(width, height);
    const room = Math.floor(height / zoom);
    Object.assign(frame.style, { zoom: String(zoom), height: `${room}px`, display: 'block', margin: '0 auto', border: '0', borderRadius: '0' });
    const set = async (wide: number) => {
      frame.style.width = `${wide}px`;
      const { tall, ground } = await ask();
      // Its own ground is behind it too: where it ends between two dots of the screen, the white of an empty frame would show.
      if (ground && !over) whole.style.background = frame.style.background = ground;
      return tall;
    };
    const best = await widest(Math.floor(width / zoom), room, set);
    if (!over) frame.style.width = `${best}px`;
    if (!over) whole.dataset.laid = String(best);
  };
  const size = new ResizeObserver(() => void lay());
  size.observe(box);
  return () => {
    over = true;
    size.disconnect();
    frame.style.cssText = was;
    whole.style.background = '';
    delete whole.dataset.laid;
  };
}

export interface BigProps {
  children: ComponentChildren;
  /** Under it, at the left: what plays it, or a word of it. */
  said?: ComponentChildren;
  /** Before Full screen, at the right. */
  more?: ComponentChildren;
  /** What is changed in it: beside it where there is room, else under it. */
  side?: ComponentChildren;
  /** A page of somebody else's, which is laid out for the whole screen, with what plays it still under it. */
  page?: boolean;
  /** On the whole screen alone: what is elsewhere in the window when it is small, what plays it and what is changed in it. */
  inFull?: { said?: ComponentChildren; side?: ComponentChildren };
  /** It has all the room, and the rest lies over it: gone while it is quiet, told as somebody comes near, and how tall its foot is. */
  over?: { quiet: boolean; near: () => void; room: (tall: number) => void };
  /** Told as it goes onto the whole screen and off it. */
  onFull?: (full: boolean) => void;
  /** Said over it, where there is something to say. */
  words?: string | null;
}

/** Something to see, with its way onto the whole screen under it. */
export function Big({ children, said, more, side, page = false, inFull, over, onFull, words }: BigProps) {
  const full = useFullScreen();
  const [open, setOpen] = useState(true);
  const own = full.on ? inFull : undefined;
  const beside = own?.side ? open && own.side : side;
  useEffect(() => {
    const box = full.box.current?.querySelector<HTMLElement>('.big-stage');
    const frame = box?.querySelector('iframe');
    if (full.on && page && box && frame) return laidOut(box, frame);
  }, [full.on, over !== undefined]);
  useEffect(() => onFull?.(full.on), [full.on]);
  const foot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!over) return;
    // In the page's own measure: on the whole screen it is drawn larger than it is laid out.
    const its = foot.current!;
    const tell = () => over.room((its.getBoundingClientRect().height + 14) / (Number(full.box.current?.querySelector('iframe')?.style.zoom) || 1));
    const size = new ResizeObserver(tell);
    size.observe(its);
    size.observe(full.box.current!);
    return () => {
      size.disconnect();
      over.room(0);
    };
  }, [over !== undefined, full.on]);
  return (
    <div class="big" data-over={over ? '' : undefined} data-quiet={over?.quiet ? '' : undefined} onPointerMove={over?.near}>
      <FullBox full={full} class="big-box">
        <div class="big-view">
          <div class="big-stage">{children}</div>
          {beside && <div class="big-side">{beside}</div>}
        </div>
        {words && (
          <p class="big-words" role="status">
            {words}
          </p>
        )}
        <div class="big-foot" ref={foot} data-keeps={page || inFull ? '' : undefined}>
          <span>{own ? own.said : said}</span>
          <span class="big-ways">
            {more}
            {own?.side && (
              <button type="button" class="mg-control mg-button quiet" aria-expanded={open} onClick={() => setOpen(!open)}>
                Controls
              </button>
            )}
            <button type="button" class="mg-control mg-button quiet big-enter" {...tooltip('Full screen', 'Alt+Enter')} onClick={full.enter}>
              Full screen
            </button>
            {over && full.on && (
              <button type="button" class="mg-control mg-button quiet" {...tooltip('Exit full screen', 'Esc')} onClick={full.leave}>
                Exit full screen
              </button>
            )}
          </span>
        </div>
      </FullBox>
    </div>
  );
}

/** Puts a widget's picture on the whole screen, by its own button where it has one. */
export function enterBig(view: HTMLElement | null): boolean {
  if (!view) return false;
  const button = view.querySelector<HTMLElement>('.big-enter');
  if (button) button.click();
  else void view.requestFullscreen().catch(() => {});
  return true;
}
