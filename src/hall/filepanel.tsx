// The factory file, open as text (docs/factory.md, part 6). It is checked as it is written, and what is wrong is said under it; the hall
// stays as it was until the file is right and is used. What is being written is kept until then.

import { useMemo } from 'preact/hooks';
import { CodeView, useHeard } from '../../../moonglass/src/preact/index.ts';
import type { Chosen } from './chosen.ts';
import { hallProblems } from './file.ts';
import { shipsName } from './says.ts';

export interface FileOn {
  chosen: Chosen;
  /** Opens the hall; null in a window of the file alone. */
  hall: (() => void) | null;
  /** Says what was done, with a way to undo it. */
  undo: (says: string, back: () => void) => void;
}

export function FilePanel({ chosen, hall, undo }: FileOn) {
  useHeard(chosen.listen);
  const { writing, made, before } = chosen;
  const text = writing ?? chosen.text;
  const wrong = useMemo(() => hallProblems(text, chosen.roles), [text, chosen.roles]);
  /** One factory in the place of another, which can be taken back. */
  const takes = (says: string, does: () => void) => {
    does();
    if (chosen.before !== null) undo(says, () => chosen.back());
  };
  const putBack = () => {
    const had = writing!;
    chosen.write(chosen.text);
    undo('The file is as it is in use', () => chosen.write(had));
  };
  return (
    <div class="hall-file">
      <CodeView look="page" lang="json" label="The factory file" editable text={text} onChange={(now) => chosen.write(now)} />
      <div class="hall-file-foot mg-quiet-scroll">
        <div role="status">
          {wrong.length > 0 ? (
            <>
              <p class="hall-says is-wrong">{writing === null ? 'This file no longer fits, and the factory that ships stands in its place.' : 'This file cannot be used yet. The hall stays as it was.'}</p>
              <ul class="hall-wrong">
                {wrong.map((one) => (
                  <li key={one}>{one}</li>
                ))}
              </ul>
            </>
          ) : (
            <p class="hall-says">{writing !== null ? 'Nothing is wrong with it. Use this file makes the hall from it.' : made ? 'This is the file the hall is made from. Change it here: it is checked as you write.' : 'This is the factory that ships. Nobody has chosen one yet.'}</p>
          )}
        </div>
        <div class="hall-does">
          {(writing !== null || !made) && (
            <button type="button" class="mg-control mg-button primary" disabled={wrong.length > 0} onClick={() => (takes('The hall is made from your file', () => void chosen.use(text)), hall?.())}>
              Use this file
            </button>
          )}
          {writing !== null && (
            <button type="button" class="mg-control mg-button" onClick={putBack}>
              Put back the one in use
            </button>
          )}
          {writing === null && !chosen.isShipped && (
            <button type="button" class="mg-control mg-button" onClick={() => takes('The hall is the factory that ships', () => chosen.take())}>
              Take {shipsName(chosen)} as it ships
            </button>
          )}
          {writing === null && before !== null && (
            <button type="button" class="mg-control mg-button" onClick={() => takes('The hall is the factory from before', () => chosen.back())}>
              Take back the one before: {before}
            </button>
          )}
          {hall && (
            <button type="button" class="mg-control mg-button quiet" onClick={hall}>
              Go to the hall
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
