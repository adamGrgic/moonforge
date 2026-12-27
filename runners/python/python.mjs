// The one way Python is started: Pyodide, from the bytes of its four files, inside a worker. It is for the page's frame, and for the check
// in Node (node.mjs beside this), so that a lesson is checked by the very start that runs it. There is nothing of Node in this file, and
// nothing is fetched: whoever makes the worker hands the bytes in. Pyodide's files are used as they are (docs/trials/python.md).
//
// It was run in a worker of Node's on 2026-12-26 with the files runner.toml names, before it held Python's memory to a most. In a browser it has
// not been tried yet. scripts/python.test.mjs holds it to those files where they are in dist/pyodide/.
//
// A worker runs one program and is thrown away. What it is told, and what it says:
//   { files, stack }     the four files by their names, and how much stack Python is told of, STACK where it is left out. It answers
//                        { ready: { python, pyodide } }, or { none: why } where Python did not start
//   { text }             a program, whole, as `prepared` (src/program.ts) made it. It answers { output } and { errors } as they are printed,
//                        { cut: true } once where more was printed than is kept, and last { over: { exit, ms, broke } }

/** What Pyodide's core is, by the names of its files. */
export const FILES = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip'];

/** How much stack Python is told it has, in bytes. WebAssembly gives it 10 MB, and what runs it ends long before that, with no error of
 *  Python's. Told of more than this, Python does not stop in time; told of much less, it cannot read its own library. */
export const STACK = 48 * 1024;

/** What is said of a program that got past Python's own guard, and broke Python. */
export const TOO_DEEP = 'This went deeper than the page can go.';

/** The most memory Python may take, in bytes, its own 30 MB among them. WebAssembly would give it 4 GB, more than many computers have to
 *  spare. No lesson's was over 90 MB. */
export const MEMORY = 512 * 1024 * 1024;

/** What is said of a program that asked for more than that. */
export const TOO_MUCH = `It asked for more than the ${MEMORY / 1024 / 1024} MB of memory a program may have here.`;

/** The most letters that are kept of what a program prints, and as many again of its errors. */
export const MOST_PRINTED = 1 << 20;

/** Where Pyodide believes its files are. Nothing is ever asked of it: no address can end in .invalid. */
const PLACE = 'https://python.invalid/';

/** What stands in place of Pyodide's lock file, which lists the packages it may add: none, for what this build is. Pyodide does not start
 *  where `abi_version` is not its own, so another version of it brings another line here, from the head of its own lock file. */
const BUILT = { abi_version: '2026_0', arch: 'wasm32', platform: 'emscripten_5_0_3', python: '3.14.2' };

/** Runs a program as `python3 main.py` does: as `__main__`, from a file in the folder Python stands in, so that an error shows its lines; what
 *  went wrong is printed with no line of this in it, and what it ends with is given back. `too_much` is said after a MemoryError that has no
 *  words, as Python's own have none: one that a program raises with words of its own is left with those. */
export const DRIVER = `
def _run(text, too_much):
    import atexit, os, sys
    path = os.path.abspath('main.py')
    with open(path, 'w', encoding='utf-8') as file:
        file.write(text)
    for out in (sys.stdout, sys.stderr):
        out.reconfigure(line_buffering=True)
    own = sys.modules['__main__'].__dict__
    own['__file__'] = path
    sys.argv = [path]
    sys.path.insert(0, os.path.dirname(path))
    ended = 0
    # Let go of where the program breaks, so that there is room to say why also where it took all there was.
    room = bytearray(4 << 20)
    try:
        exec(compile(text, path, 'exec', dont_inherit=True), own)
    except SystemExit as gone:
        if isinstance(gone.code, int):
            ended = gone.code & 255
        elif gone.code is not None:
            print(gone.code, file=sys.stderr)
            ended = 1
    except BaseException as wrong:
        room = None
        # Where memory ran out altogether there was none to write down where.
        wrong.with_traceback(wrong.__traceback__ and wrong.__traceback__.tb_next)
        sys.excepthook(type(wrong), wrong, wrong.__traceback__)
        if type(wrong) is MemoryError and not wrong.args:
            print(too_much, file=sys.stderr)
        ended = 1
    atexit._run_exitfuncs()
    for out in (sys.stdout, sys.stderr, sys.__stdout__, sys.__stderr__):
        try:
            out.flush()
        except Exception:
            pass
    return ended
_run
`;

/** Gathers what is printed, so that a program that prints without end does not swamp whoever listens: the first thousand pieces go as they
 *  come, then a lump at a time, and nothing past the most that is kept. `flush` sends what is still held. */
export function gathering(send, { most = MOST_PRINTED, first = 1000, lump = 32768 } = {}) {
  const held = { output: '', errors: '' };
  const kept = { output: 0, errors: 0 };
  let [pieces, cut] = [0, false];
  const flush = () => {
    for (const which of ['output', 'errors']) {
      if (held[which]) send({ [which]: held[which] });
      held[which] = '';
    }
  };
  const write = (which, text) => {
    const room = most - kept[which];
    if (text.length > room && !cut) {
      cut = true;
      send({ cut });
    }
    const piece = text.slice(0, room);
    if (!piece) return;
    kept[which] += piece.length;
    held[which] += piece;
    pieces += 1;
    if (pieces <= first || held[which].length >= lump) flush();
  };
  return { write, flush };
}

/** Whether an error is that of a stack that ended, in the words of any browser, or in Python's own as it gives up. */
const isTooDeep = (says) => /maximum call stack|too much recursion|stack overflow/i.test(says);

/** What is said of a program that ended Python itself, by the error that came of it and the last of what Python printed: where Python sees
 *  for itself that its stack is over, it prints that it is fatal, and the error says nothing of it. `wasRefused` is whether it had asked for
 *  more memory than it may have. */
function brokeSays(says, last, wasRefused) {
  if (isTooDeep(says) || isTooDeep(/^Fatal Python error: .*$/m.exec(last)?.[0] ?? '')) return TOO_DEEP;
  return wasRefused ? TOO_MUCH : `This broke Python itself, and not only the program: ${says.trim().split('\n')[0].slice(0, 200)}`;
}

/** What answers Pyodide's `fetch` while it starts: the two files it asks for, from memory. */
function answering(files) {
  const types = { 'pyodide.asm.wasm': 'application/wasm', 'python_stdlib.zip': 'application/zip' };
  return async (asked) => {
    const name = String(asked?.url ?? asked).split(/[?#]/)[0].split('/').at(-1);
    if (!Object.hasOwn(types, name)) throw new TypeError(`Python asked for ${name}, which is not carried.`);
    return new Response(files[name], { headers: { 'content-type': types[name] } });
  };
}

/** Tells Python how much stack there is, by CPython's own call for it: from where its stack begins, down. */
function tellStack(module, stack) {
  const tell = module._PyUnstable_ThreadState_SetStackProtection;
  const top = module._emscripten_stack_get_base?.();
  if (!tell || !module._PyThreadState_Get || !top) throw new Error('this Pyodide has no way to say how much stack there is, so another version is needed');
  if (tell(module._PyThreadState_Get(), top - stack, stack) !== 0) throw new Error(`Python does not take a stack of ${stack} bytes`);
}

/** Holds the memory of WebAssembly in this worker to a most: to grow past it is refused, as a browser refuses what it has not, and Python says
 *  MemoryError. A program cannot put back what was there. Gives what says whether anything was refused. */
function holdMemory(most) {
  const { grow } = WebAssembly.Memory.prototype;
  let wasRefused = false;
  const held = function (pages) {
    if (this.buffer.byteLength + pages * 65536 > most) {
      wasRefused = true;
      throw new RangeError(`WebAssembly's memory may not grow past ${most} bytes here`);
    }
    return grow.call(this, pages);
  };
  Object.defineProperty(WebAssembly.Memory.prototype, 'grow', { value: held, writable: false, configurable: false });
  return () => wasRefused;
}

/** Starts Python from the bytes of its files. `address` makes one of the two scripts into something `import()` takes: a blob's address,
 *  unless whoever starts it has another way. `stack` of null leaves the 10 MB it comes with, and `memory` is the most it may take. */
export async function start(files, { stack = STACK, memory = MEMORY, address = (bytes) => URL.createObjectURL(new Blob([bytes], { type: 'text/javascript' })) } = {}) {
  const missing = FILES.filter((name) => !files[name]);
  if (missing.length) throw new Error(`Python cannot start without ${missing.join(' and ')}`);
  const wasRefused = holdMemory(memory);
  // Pyodide refuses a worker of the older kind, the only one a frame with no origin may have, and knows one by this function.
  globalThis.importScripts = () => {
    throw new TypeError('This worker takes no scripts.');
  };
  const { loadPyodide, version } = await import(address(files['pyodide.mjs']));
  const { default: createPyodideModule } = await import(address(files['pyodide.asm.mjs']));
  const lockFileContents = { info: BUILT, packages: {} };
  const fetched = globalThis.fetch;
  globalThis.fetch = answering(files);
  try {
    const pyodide = await loadPyodide({ indexURL: PLACE, createPyodideModule, lockFileContents });
    if (stack !== null) tellStack(pyodide._module, stack);
    return { pyodide, wasRefused, says: { python: pyodide.runPython("__import__('platform').python_version()"), pyodide: version } };
  } finally {
    globalThis.fetch = fetched;
  }
}

/** Runs one program in a Python that was started, and says how it ended: with what, after how long, and in words where it broke Python
 *  itself. After that the worker is of no more use. */
export function run({ pyodide, wasRefused }, text, send) {
  const printed = gathering(send);
  let last = '';
  // Where a program breaks Python, Pyodide prints where it stood among what the program printed, with lines of this file in it. So from a
  // piece that begins as that does, output is held back, and is sent only where nothing broke: then the program printed it.
  let held = null;
  const into = (which) => {
    const letters = new TextDecoder();
    const write = (bytes) => {
      const text = letters.decode(bytes, { stream: true });
      if (which === 'errors') last = (last + text).slice(-4000);
      else if (held === null && text.startsWith('Stack (most recent call first):')) held = '';
      if (which === 'output' && held !== null) held = (held + text).slice(0, MOST_PRINTED + 1);
      else printed.write(which, text);
      return bytes.length;
    };
    return { write };
  };
  pyodide.setStdout(into('output'));
  pyodide.setStderr(into('errors'));
  // Nobody is there to answer input(): it is told that there is no more to read.
  pyodide.setStdin({ stdin: () => null });
  const driver = pyodide.runPython(DRIVER, { globals: pyodide.toPy({}) });
  const began = performance.now();
  let [exit, broke] = [null, null];
  try {
    exit = driver(text, TOO_MUCH);
  } catch (error) {
    // One that ends the whole of Python, as os._exit does, says with what.
    if (typeof error?.status === 'number') exit = error.status;
    else broke = brokeSays(String(error?.message ?? error), last, wasRefused());
  }
  const ms = performance.now() - began;
  if (held && !broke) printed.write('output', held);
  printed.flush();
  return { exit: broke ? 1 : exit, ms, broke };
}

/** What a worker does, wherever it is: `post` says a thing to whoever made it, and what comes back is what it does with each it is told. */
export function serving(post, options = {}) {
  let python = null;
  return async ({ files, stack, text }) => {
    if (files) {
      try {
        python = await start(files, { ...options, stack });
        post({ ready: python.says });
      } catch (error) {
        post({ none: String(error?.message ?? error) });
      }
    } else if (python) {
      const once = python;
      python = null;
      post({ over: run(once, text, post) });
    }
  };
}
