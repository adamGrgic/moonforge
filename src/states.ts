// What `look` pictures besides the app as it opens: a word for each state, and what a person would do to come to it.

import type { AppState } from '../../moonglass/scripts/bench/state.ts';

export const states: Record<string, AppState> = {
  'half way through the loop': ({ app }) => {
    for (let n = 0; n < 9; n += 1) app.run('transport.step');
  },
  'the list in memory': async ({ app, drawn }) => {
    app.run('lab.next');
    await drawn();
    for (let n = 0; n < 11; n += 1) app.run('transport.step');
    app.run('lab.check');
  },
  'the shader': async ({ app, drawn }) => {
    app.run('lab.next');
    app.run('lab.next');
    await drawn();
    await new Promise((done) => setTimeout(done, 1500));
  },
};
