# Whose each text is

The licences of what is in Pyodide 314.0.8, which is Python 3.14.2 built with Emscripten 5.0.3. Pyodide's own files are not in this repository.
These texts are here for whoever builds Moonforge with them, and go with them wherever they are given out.

Each text is whole and unchanged, as it was fetched from its official source on 2026-12-26. The versions are those that Pyodide's own build
files name, as whoever fetched the texts read them there. `sha256sum` shows whether a text is still the one that came.

**The address each was fetched from did not come with the texts, and is not written here yet.** "Where it belongs" is only what the texts
themselves and [the trial](../../../docs/trials/python.md) say, and is empty where they say nothing.

| Text | Whose | Version | Where it belongs |
|---|---|---|---|
| [pyodide.txt](pyodide.txt) | Pyodide | 314.0.8 | <https://github.com/pyodide/pyodide> |
| [hiwire.txt](hiwire.txt) | hiwire, which Pyodide is built with | not written down yet | |
| [cpython.txt](cpython.txt) | CPython and its library | 3.14.2 | |
| [cpython-incorporated.rst](cpython-incorporated.rst) | What CPython took in from others: the page "History and License" of its documentation. It calls its own list "incomplete, but growing" | 3.14.2 | |
| [libffi.txt](libffi.txt) | libffi | not written down yet | |
| [xz.txt](xz.txt) | XZ Utils, of which liblzma is used | 5.2.2 | <http://tukaani.org/xz/> |
| [zstd.txt](zstd.txt) | Zstandard | 1.5.7 | |
| [zlib.txt](zlib.txt) | zlib | 1.3.1 | |
| [bzip2.txt](bzip2.txt) | bzip2 and libbzip2 | 1.0.6 | |
| [sqlite.html](sqlite.html) | SQLite: the page "SQLite Copyright" of its site | not written down yet | `copyright.html` on <https://sqlite.org> |
| [emscripten.txt](emscripten.txt) | Emscripten | 5.0.3 | |
| [musl.txt](musl.txt) | musl, the C library inside Emscripten | the copy in Emscripten 5.0.3 | `system/lib/libc/musl/COPYRIGHT` in Emscripten's source |
| [libcxx.txt](libcxx.txt) | libc++, of the LLVM Project | not written down yet | |
| [libcxxabi.txt](libcxxabi.txt) | libc++abi, of the LLVM Project | not written down yet | |
| [compiler-rt.txt](compiler-rt.txt) | compiler-rt, of the LLVM Project | not written down yet | |

Their sums:

```
1f256ecad192880510e84ad60474eab7589218784b9a50bc7ceee34c2b91f1d5  pyodide.txt
1f256ecad192880510e84ad60474eab7589218784b9a50bc7ceee34c2b91f1d5  hiwire.txt
b0e25a78cffb43f4d92de8b61ccfa1f1f98ecbc22330b54b5251e7b6ba010231  cpython.txt
c695d550b135e53e38807e76496d1db17d22c40e461d1f3f354c86188d3305dd  cpython-incorporated.rst
2c9c2acb9743e6b007b91350475308aee44691d96aa20eacef8e199988c8c388  libffi.txt
c4f8e14fafe458d84808a4cd8b69f94673ebe2bf8fc992291629a69ac12218f8  xz.txt
7055266497633c9025b777c78eb7235af13922117480ed5c674677adc381c9d8  zstd.txt
845efc77857d485d91fb3e0b884aaa929368c717ae8186b66fe1ed2495753243  zlib.txt
4919cfb14a73cd64fcef67b107613970cf1659a09aa675dba31314f373bc7204  bzip2.txt
44ca9f793055c8e32fc65f65a4f5bcf813a33f5bdaaa084067dd617a4ed3cc70  sqlite.html
620a78084fc7ca97c0b5dea9abf891f3ffcadfdbf305276f099c9c4e12fc1d86  emscripten.txt
f9bc4423732350eb0b3f7ed7e91d530298476f8fec0c6c427a1c04ade22655af  musl.txt
539dd7aed86e8a4f12cbdd0e6c50c189c7d74847e4fecc64ce2c6ee3a01da38b  libcxx.txt
e2b35be49f7284a45b7baca8fc7b3ab7440e7902392b2528a457816b5bb2a15c  libcxxabi.txt
1a8f1058753f1ba890de984e48f0242a3a5c29a6a8f2ed9fd813f36985387e8d  compiler-rt.txt
```

What each asks is in [one-download.md](../../../docs/one-download.md#licences), and the notice for whoever is given a Moonforge is in
[THIRD-PARTY-NOTICES.md](../../../THIRD-PARTY-NOTICES.md).
