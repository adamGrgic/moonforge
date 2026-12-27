// The translator in Node, for its tests and for the comparison with a compiler (scripts/translated.mjs). What the page's frame does with the
// text in a worker, this does in a room of its own with nothing in it but what the text may lean on: so a text that leans on more is seen here.
//
// It is no wall, and it is for lessons of our own.

import { Script, createContext } from 'node:vm';
import { translated } from './translator.ts';

/** Runs a program from its words, and says what came of it as the check of the courses has it of any program (src/program.ts, `Came`). */
export function run(code, { chance, file = 'main.cu', seconds = 10 } = {}) {
  const made = translated(code, file);
  const came = { stage: 'run', output: '', errors: '', exit: null, ms: 0, stopped: null };
  if ('says' in made) return { ...came, stage: 'build', errors: `line ${made.line}: error: ${made.says}`, exit: 1, notes: [] };
  const printed = [];
  const room = createContext({ TextEncoder, TextDecoder, performance, print: (text) => void printed.push(text) });
  const began = performance.now();
  const ended = (more) => ({ ...came, output: printed.join(''), ms: performance.now() - began, notes: made.notes, ...more });
  try {
    const { exit, errors } = new Script(`(${made.code})(print${chance === undefined ? '' : `,${chance}`})`).runInContext(room, { timeout: seconds * 1000 });
    return ended({ exit, errors });
  } catch (error) {
    if (error?.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') return ended({ stopped: `It ran longer than ${seconds} seconds.` });
    throw error;
  }
}
