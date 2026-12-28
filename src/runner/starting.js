// What a worker of the frame does where a runner the build brought runs its language: it takes in the module that starts the runner, and hands
// on what it is told. It is no module itself, since a frame with no origin may have none for a worker: scripts/runner.mjs puts its text into
// runner.html.
//
// It is told and says what worker.js is told and says, and with { files } also `starts`, the name of the one of them that is that module. The
// module has `serving(say)`, which gives what is called with each thing told: { files }, the rest of them, and then { text }.

const say = self.postMessage.bind(self);
let serve = null;

async function begin(files, starts) {
  const { [starts]: module, ...rest } = files;
  try {
    const { serving } = await import(URL.createObjectURL(new Blob([module], { type: 'text/javascript' })));
    serve = serving(say);
  } catch (error) {
    return say({ none: String(error?.message ?? error) });
  }
  return serve({ files: rest });
}
/** What a program says goes by what it prints: one that spoke to the frame itself, without end, would swamp it. */
function hush() {
  for (const name of ['postMessage', 'close']) for (let at = self; at; at = Object.getPrototypeOf(at)) delete at[name];
}

self.addEventListener('message', ({ data }) => {
  if (typeof data?.text !== 'string') return void begin(data.files, data.starts);
  hush();
  void serve?.({ text: data.text });
});
