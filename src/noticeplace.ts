// Where the notices stand, so that none lies over a box somebody writes in: above Ask's box while it is in sight, and else in the corner,
// unless the keyboard is in a box that lies there. The kit draws every notice in one stack, and says how far it is from the right and from
// the bottom of the window by two variables, which are all that is set here. Nothing of the page moves to make room.

export interface Box { left: number; top: number; right: number; bottom: number }
/** How far the stack is from the right and from the bottom of the window. */
export interface Place { right: number; bottom: number }
/** What the place is found from, as it is measured: the window, the stack, all of Ask's box, the box the keyboard is in, and every Run and
 *  Check button. */
export interface Seen {
  window: { width: number; height: number };
  stack: { width: number; height: number };
  ask: Box | null;
  writing: Box | null;
  buttons: readonly Box[];
}

/** How far the stack stays from a box, and at the least from the edges of the window. */
export const CLEAR = 8;
/** Where the kit has it when it is told nothing. */
export const CORNER: Place = { right: 16, bottom: 16 };

const lies = ({ window, stack }: Seen, { right, bottom }: Place): Box => ({ left: window.width - right - stack.width, right: window.width - right, top: window.height - bottom - stack.height, bottom: window.height - bottom });
const isNear = (one: Box, box: Box) => one.left < box.right + CLEAR && one.right > box.left - CLEAR && one.top < box.bottom + CLEAR && one.bottom > box.top - CLEAR;
const hides = (one: Box, button: Box) => one.left <= button.left && one.right >= button.right && one.top <= button.top && one.bottom >= button.bottom;
const boxesOf = ({ ask, writing }: Seen) => [ask, writing].filter((one) => one !== null);

/** Whether the stack would lie over a box at a place, or nearer to it than it may. */
const isOver = (seen: Seen, place: Place) => boxesOf(seen).some((box) => isNear(lies(seen, place), box));
const isInside = (seen: Seen, place: Place) => lies(seen, place).top >= CLEAR && lies(seen, place).left >= Math.min(CLEAR, lies(seen, CORNER).left);

/** Up from the corner, over each box it would lie on and each button it would hide the whole of. */
function above(seen: Seen): Place {
  let place = CORNER;
  for (;;) {
    const at = lies(seen, place);
    const under = boxesOf(seen).find((box) => isNear(at, box)) ?? seen.buttons.find((button) => hides(at, button));
    if (!under) return place;
    // To a whole pixel, and never the nearer one: each round then ends higher than the one before it.
    place = { ...place, bottom: Math.ceil(seen.window.height - under.top) + CLEAR };
  }
}

/** Where the stack stands: the corner, where it lies over no box there; else above the boxes, else beside one, else at the top right. */
export function placed(seen: Seen): Place {
  const top: Place = { ...CORNER, bottom: seen.window.height - seen.stack.height - CORNER.bottom };
  if (!isOver(seen, CORNER)) return isInside(seen, CORNER) ? CORNER : top;
  const beside = boxesOf(seen).map((box) => ({ ...CORNER, right: Math.ceil(seen.window.width - box.left) + CLEAR }));
  const free = (place: Place) => isInside(seen, place) && !isOver(seen, place) && !seen.buttons.some((button) => hides(lies(seen, place), button));
  return [above(seen), ...beside].find(free) ?? top;
}

/** Why it is looked at again: a notice came or went, Ask's box or the window is another, or the keyboard went somewhere. */
export type Why = 'notice' | 'box' | 'keyboard';

/** Has the stack follow what is seen, which is null while there is no notice. It goes with Ask's box and the window at once. For another
 *  notice, or for the keyboard, it moves only from over a box or out of the window's top: so a button of a notice stays under the pointer. */
export function following(look: () => Seen | null, stand: (place: Place) => void): (why: Why) => void {
  let now: Place | null = null;
  let stood: Place | null = null;
  return (why) => {
    const seen = look();
    if (!seen) return void (now = null);
    if (now && why !== 'box' && !isOver(seen, now) && isInside(seen, now)) return;
    now = placed(seen);
    if (stood?.right !== now.right || stood.bottom !== now.bottom) stand((stood = now));
  };
}

/** As much of an element as is in sight: what scrolls or cuts it off leaves out the rest. Null where nothing of it is. */
function inSight(element: Element): Box | null {
  const { left, top, right, bottom } = element.getBoundingClientRect();
  const box = { left: Math.max(left, 0), top: Math.max(top, 0), right: Math.min(right, innerWidth), bottom: Math.min(bottom, innerHeight) };
  // What is fixed, as Ask is on a narrow screen, is cut off by nothing it stands in.
  for (let one = element; one.parentElement && getComputedStyle(one).position !== 'fixed'; ) {
    one = one.parentElement;
    const { overflowX, overflowY } = getComputedStyle(one);
    const around = one.getBoundingClientRect();
    if (overflowX !== 'visible') [box.left, box.right] = [Math.max(box.left, around.left), Math.min(box.right, around.right)];
    if (overflowY !== 'visible') [box.top, box.bottom] = [Math.max(box.top, around.top), Math.min(box.bottom, around.bottom)];
  }
  return box.left < box.right && box.top < box.bottom ? box : null;
}

/** The box the keyboard is in, where something can be written there: all of a piece of code with its head, or the field alone. */
function writtenIn(): Box | null {
  const field = document.activeElement;
  return field?.matches(':read-write') ? inSight(field.closest('.mg-code') ?? field) : null;
}

/** Has the page's notices stand clear, from now on. */
export function noticesStandClear(): void {
  const stacks = document.getElementsByClassName('mg-toasts') as HTMLCollectionOf<HTMLElement>;
  const asks = document.getElementsByClassName('ask-write');
  let stack: HTMLElement | null = null;
  let ask: Element | null = null;
  const look = (): Seen | null =>
    stack?.querySelector('[data-toast]')
      ? {
          window: { width: innerWidth, height: innerHeight },
          stack: { width: stack.offsetWidth, height: stack.offsetHeight },
          ask: ask && inSight(ask),
          writing: writtenIn(),
          buttons: [...document.querySelectorAll('button:is(.mf-run, .mf-check)')].map((one) => one.getBoundingClientRect()),
        }
      : null;
  const tell = following(look, ({ right, bottom }) => {
    document.documentElement.style.setProperty('--mg-toasts-right', `${right}px`);
    document.documentElement.style.setProperty('--mg-toasts-bottom', `${bottom}px`);
  });
  const sizes = new ResizeObserver((all) => tell(all.every(({ target }) => target === stack) ? 'notice' : 'box'));
  // The stack and Ask's box come and go with what is drawn. They are measured before what came is seen, so no notice is seen to jump.
  const find = () => {
    if ((stacks[0] ?? null) === stack && (asks[0] ?? null) === ask) return;
    [stack, ask] = [stacks[0] ?? null, asks[0] ?? null];
    sizes.disconnect();
    // Ask's column is watched too: as it slides, its box is moved and keeps its size.
    for (const one of [stack, ask, ask?.closest('.mg-part')]) if (one) sizes.observe(one);
    tell('box');
  };
  new MutationObserver(find).observe(document.body, { childList: true, subtree: true });
  find();
  addEventListener('resize', () => tell('box'));
  // On a narrow screen Ask rises in, and its box is where it stays only then.
  document.addEventListener('animationend', ({ target }) => void (ask && target instanceof Element && target.contains(ask) && tell('box')));
  // A frame later, as the box the keyboard goes into may be scrolled into sight first.
  document.addEventListener('focusin', () => void requestAnimationFrame(() => tell('keyboard')));
}
