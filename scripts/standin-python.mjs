// A stand-in for the four files of Pyodide, for tests: it is started the same way, by runners/python/python.mjs, and its programs are JavaScript.
// A program is given `print` and `warn`, and `told`, what it was told of its stack. Only a RangeError breaks it, as one breaks Python itself.

export const STAND_IN = {
  'pyodide.mjs': `export const version = '0.0.1';
export async function loadPyodide({ indexURL, createPyodideModule }) {
  const module = await createPyodideModule();
  for (const name of ['pyodide.asm.wasm', 'python_stdlib.zip']) if ((await (await fetch(indexURL + name)).text()) !== 'of ' + name) throw new Error('it was given another ' + name);
  const out = {};
  const print = (to) => (text) => void out[to].write(new TextEncoder().encode(text + '\\n'));
  const driver = (text) => {
    try {
      new Function('print', 'warn', 'told', text)(print('output'), print('errors'), module.told);
      return 0;
    } catch (error) {
      if (error instanceof RangeError) throw error;
      print('errors')(String(error));
      return 1;
    }
  };
  return { _module: module, toPy: (one) => one, setStdin() {}, setStdout: (one) => (out.output = one), setStderr: (one) => (out.errors = one), runPython: (code) => (code.includes('def _run') ? driver : '3.0.0') };
}
`,
  'pyodide.asm.mjs': `export default async () => {
  const module = { told: null, _PyThreadState_Get: () => 7, _emscripten_stack_get_base: () => 1000000 };
  module._PyUnstable_ThreadState_SetStackProtection = (thread, from, size) => ((module.told = [thread, from, size]), 0);
  return module;
};
`,
  'pyodide.asm.wasm': 'of pyodide.asm.wasm',
  'python_stdlib.zip': 'of python_stdlib.zip',
};
