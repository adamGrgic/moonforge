// The way to the agent from anywhere in the app: whether it is at work, and whether it has answered, are seen on it.

import type { ComponentChildren } from 'preact';
import { useHeard } from '../../../moonglass/src/preact/index.ts';
import type { Helper } from './helper.ts';

export function AskButton({ helper, onOpen, children }: { helper: Helper; onOpen: () => void; children: ComponentChildren }) {
  useHeard(helper.listen);
  const { unread, how, on } = helper;
  const works = on !== null && (how === 'working' || how === 'picking');
  const says = unread ? `, ${unread} new ${unread === 1 ? 'answer' : 'answers'}` : works ? ', at work' : '';
  return (
    <button type="button" class="mg-control mg-button quiet ask-button" aria-label={`Ask${says}`} data-state={unread ? 'new' : works ? 'works' : undefined} onClick={onOpen}>
      {children}
    </button>
  );
}
