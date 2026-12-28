// Where the lesson and what it comes to do not both fit side by side, as with Ask open in a small window, the second goes under the first
// (app.css, `data-under`). It goes by the room the page has, and not by the window: the index may be folded and Ask drawn wider. A
// container query would ask the same, but its container may hold in what is laid over the window from inside it, as the dialog of a pack is.

/** The least the lesson takes side by side, which is what a line needs to be read well, a table to be seen and a simulation to have room for
 *  its words, and the least what it comes to takes, as app.css has them. */
export const [LESSON_LEAST, OUTPUT_LEAST] = [480, 280];
export const fitsBeside = (room: number): boolean => room >= LESSON_LEAST + OUTPUT_LEAST;

/** How long the room stays as it is before it counts as settled: longer than a frame of Ask's slide, and hardly seen. */
export const SETTLES = 120;

type Page = Pick<HTMLElement, 'hasAttribute' | 'toggleAttribute'> & { style: Pick<CSSStyleDeclaration, 'setProperty' | 'removeProperty'> };
const settled = new WeakMap<Page, { room: number; due?: ReturnType<typeof setTimeout> }>();

/** Lays a page out for the room it has now. Side by side comes at once; going under waits until the room has settled, and a lesson that is
 *  over its output keeps its width until then. So the lesson is at no moment of Ask's slide wider, and so shorter, than before and after
 *  it: the browser would scroll a lesson read near its end back, and leave it there. */
export function laidIn(page: Page, room: number): void {
  // A tab that is not in front has no room, and stays as it was.
  if (!room) return;
  const was = settled.get(page);
  clearTimeout(was?.due);
  const settle = () => {
    settled.set(page, { room });
    page.style.removeProperty('--mf-lesson-most');
    page.toggleAttribute('data-under', !fitsBeside(room));
  };
  if (!was || fitsBeside(room)) return settle();
  if (page.hasAttribute('data-under') && room > was.room) page.style.setProperty('--mf-lesson-most', `${was.room}px`);
  was.due = setTimeout(settle, SETTLES);
}

let rooms: ResizeObserver | null = null;
/** The `ref` of a lesson's page: from when it is drawn until it is gone, it is laid out for the room it has. */
export function byItsRoom(page: HTMLElement | null): void {
  if (!page) return;
  rooms ??= new ResizeObserver((all) => {
    for (const { target, contentRect } of all) {
      if (target.isConnected) laidIn(target as HTMLElement, contentRect.width);
      else rooms!.unobserve(target);
    }
  });
  rooms.observe(page);
}
