// What is seen, on the whole screen: the same box, so that what runs in it goes on. A page somebody else wrote was made for some width
// and knows nothing of this: it is given a size that its words can be read at from a chair, and then as much width as leaves nothing
// of it under the edge of the screen.

import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { FullBox, tooltip, useFullScreen } from '../../moonglass/src/preact/index.ts';
import { widest, zoomFor } from './fit.ts';

/** Lays a page out for the whole screen, and again as that changes; what is handed back puts it as it was. */
function laidOut(box: HTMLElement, frame: HTMLIFrameElement): () => void {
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
    Object.assign(frame.style, { zoom: String(zoom), height: `${room}px`, display: 'block', margin: '0 auto', border: '0' });
    const set = async (wide: number) => {
      frame.style.width = `${wide}px`;
      const { tall, ground } = await ask();
      if (ground && !over) box.style.background = ground;
      return tall;
    };
    const best = await widest(Math.floor(width / zoom), room, set);
    if (!over) frame.style.width = `${best}px`;
    box.dataset.laid = String(best);
  };
  const size = new ResizeObserver(() => void lay());
  size.observe(box);
  return () => {
    over = true;
    size.disconnect();
    frame.style.cssText = was;
    box.style.background = '';
    delete box.dataset.laid;
  };
}

/** Something to see with its way onto the whole screen under it; `said` stands beside that. */
export function Big({ children, said, page = false }: { children: ComponentChildren; said?: ComponentChildren; page?: boolean }) {
  const full = useFullScreen();
  useEffect(() => {
    const box = full.box.current;
    const frame = box?.querySelector('iframe');
    if (full.on && page && box && frame) return laidOut(box, frame);
  }, [full.on]);
  return (
    <div class="big">
      <FullBox full={full} class="big-box">
        {children}
      </FullBox>
      <div class="big-foot">
        <span>{said}</span>
        <button type="button" class="mg-control mg-button quiet big-enter" {...tooltip('Full screen', 'Alt+Enter')} onClick={full.enter}>
          Full screen
        </button>
      </div>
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
