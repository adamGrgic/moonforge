// Words being written in a lesson, before Done puts them there: each is kept as it is typed, a line among the drafts beside the lesson
// (shared.ts), so that it is there after another lesson, another tab or a reload, and two windows that write at once keep both. Pure.

import { matched } from './cells.ts';
import type { File, Piece } from './notebook.ts';
import { piecesOf, putAfter, without, written } from './notebook.ts';
import { linesOf } from './shared.ts';

export interface Writing {
  /** The lesson's text as it was when the writing began: what is changed elsewhere meanwhile is put together with it. */
  from: string;
  /** The cell of that text the words are for, by its number there; of new words the one they go after, −1 for before them all. */
  at: number;
  add: boolean;
  words: string;
}

/** A writing as its line among the drafts: the same line for the same writing, by which it is found and taken out. */
export const lineOf = ({ from, at, add, words }: Writing): string => JSON.stringify({ from, at, add, words });
/** The writings among the drafts of a lesson, the last one last. A text that was refused is a line of another kind. */
export const writingsIn = (said: string | null): Writing[] =>
  linesOf(said).flatMap((line) => {
    try {
      const one = JSON.parse(line) as Partial<Writing> | null;
      return one && typeof one === 'object' && typeof one.from === 'string' && typeof one.words === 'string' && Number.isInteger(one.at) ? [{ from: one.from, at: one.at!, add: one.add === true, words: one.words }] : [];
    } catch {
      return [];
    }
  });

/** The words a writing began with: those of its cell, and none for new ones. Written back to these, it changes nothing. */
export const beganAs = (one: Writing, files: readonly File[]): string => (one.add ? '' : (piecesOf(one.from, files)[one.at]?.text ?? ''));

/** Where a writing stands in the lesson as it is now: the number of its cell, or of the one its new words go after (−1 for before them
 *  all); null where that cell is no longer there. */
export function standsAt(one: Writing, now: readonly Piece[], files: readonly File[]): number | null {
  if (one.add && one.at < 0) return -1;
  const at = matched(piecesOf(one.from, files), now).indexOf(one.at);
  return at < 0 || (!one.add && now[at]!.kind !== 'words') ? null : at;
}

/**
 * The lesson's text with a writing in it, and the text that is made from, for whoever writes it to put together with what is there now
 * (`Bench.write`); null where there is nothing to put in. New words go after their cell wherever it stands by now, and words whose cell is
 * gone are a cell of their own at the top, where they are shown. A cell whose words were all taken out goes.
 */
export function putIn(one: Writing, text: string, now: readonly Piece[], files: readonly File[]): { to: string; from: string } | null {
  const at = standsAt(one, now, files);
  if (one.add || at === null) return one.words.trim() ? { to: putAfter(text, now, at ?? -1, 'words', one.words), from: text } : null;
  const piece = piecesOf(one.from, files)[one.at]!;
  return { to: one.words.trim() ? written(one.from, piece, one.words) : without(one.from, piece), from: one.from };
}
