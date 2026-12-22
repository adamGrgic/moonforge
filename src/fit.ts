// How a page somebody else wrote is given the whole screen: how much larger, and how wide, so that all of it is seen.

import { clocked } from './clock.ts';

/** The window a page is laid out for on the whole screen: smaller than the screen is, so that all in it is larger. */
const FOR = { width: 1200, height: 700 };
const LEAST = 360;

/** Put into a page as it is shown: asked, it says how tall it is as it lies now, and what is behind it. */
const ANSWERS = `<script>addEventListener('message',(e)=>{if(e.source!==parent||!e.data||e.data.moonforge!=='size?')return;const r=document.documentElement,g=(one)=>one?getComputedStyle(one).backgroundColor:'';const of=[g(document.body),g(r)].find((c)=>c&&!/, 0\\)$|transparent/.test(c));parent.postMessage({moonforge:'size',nth:e.data.nth,tall:Math.max(r.scrollHeight,document.body?document.body.scrollHeight:0),ground:of||''},'*')})</script>`;
export const answering = (html: string): string => clocked(html) + ANSWERS;

/** How much larger a page is drawn on a screen of this size. */
export const zoomFor = (width: number, height: number): number => Math.max(1, Math.min(2.5, Math.round(Math.min(width / FOR.width, height / FOR.height) * 20) / 20));

/** The widest a page may be with all of it seen: `tall` says how tall it is at a width. The whole width where nothing less is of use. */
export async function widest(most: number, room: number, tall: (width: number) => Promise<number>): Promise<number> {
  const fits = async (width: number) => (await tall(width)) <= room + 1;
  if (most <= LEAST || (await fits(most))) return most;
  let [low, high] = [LEAST, most];
  if (!(await fits(low))) return most;
  while (high - low > 8) {
    const mid = Math.round((low + high) / 2);
    if (await fits(mid)) low = mid;
    else high = mid;
  }
  return low;
}
