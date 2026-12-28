# What Moonforge carries of other people's work

Moonforge's own files are under its two licences ([LICENSE-MIT](LICENSE-MIT) and [LICENSE-APACHE](LICENSE-APACHE)). This page says what
else is in a Moonforge once somebody builds it, whose it is, and which names in its lessons belong to others.

## In this repository

No file here is taken from another project, but for the texts of licences in `runners/python/licences/` ([Python in the
page](#python-in-the-page)). There is no code, font or picture of anybody else's in it. The lessons, the pictures and the icon were made
for it.

## In its server, once built

`server/` is built from packages of [crates.io](https://crates.io), at the versions in [server/Cargo.lock](server/Cargo.lock).
Two are asked for by name, `serde_json` and `getrandom`, and the rest come with them. Each carries its licence in its own package.

| Package | Licence it declares |
|---|---|
| cfg-if, getrandom, itoa, libc, proc-macro2, quote, serde, serde_core, serde_derive, serde_json, syn | MIT OR Apache-2.0 |
| memchr | Unlicense OR MIT |
| r-efi | MIT OR Apache-2.0 OR LGPL-2.1-or-later |
| unicode-ident | (MIT OR Apache-2.0) AND Unicode-3.0 |
| wasip2, wit-bindgen | Apache-2.0 WITH LLVM-exception OR Apache-2.0 OR MIT |
| zmij | MIT |

Some of them are only used while it is built, or only on another system, and are not in the program that runs.
`cargo metadata --manifest-path server/Cargo.toml --format-version 1` lists each with its licence, as the package says it.

## In its page, once built

The page is built with [moonglass](https://github.com/MythwrightAI/moonglass), and has moonglass in it, and with that
[Preact](https://preactjs.com) (MIT licence, copyright (c) 2015-present Jason Miller). moonglass says what else it brings.

## Python in the page

**Pyodide itself is not in this repository. A build carries it only where whoever builds hands it the files.** The texts of its licences are here, in
[runners/python/licences/](runners/python/licences/README.md), for whoever builds Moonforge with it. They go with its files wherever those are
given out.

It is [Pyodide](https://github.com/pyodide/pyodide) 314.0.8: four files, used unchanged, which
[runner.toml](runners/python/runner.toml) names with their sizes and sums. It is Python 3.14.2 built with Emscripten 5.0.3, and has these in it:

| What | Its licence | Its text |
|---|---|---|
| Pyodide 314.0.8 | Mozilla Public License 2.0 | [pyodide.txt](runners/python/licences/pyodide.txt) |
| hiwire | Mozilla Public License 2.0 | [hiwire.txt](runners/python/licences/hiwire.txt) |
| CPython 3.14.2 and its library, copyright (c) 2001 Python Software Foundation | Python Software Foundation License Version 2, and the older ones in the same text | [cpython.txt](runners/python/licences/cpython.txt) |
| What CPython took in from others, such as expat, libmpdec and mimalloc | each its own, all in the one text | [cpython-incorporated.rst](runners/python/licences/cpython-incorporated.rst) |
| libffi, copyright (c) 1996-2022 Anthony Green, Red Hat, Inc and others | MIT's words | [libffi.txt](runners/python/licences/libffi.txt) |
| liblzma, of XZ Utils 5.2.2 | public domain | [xz.txt](runners/python/licences/xz.txt) |
| Zstandard 1.5.7, copyright (c) Meta Platforms, Inc. and affiliates | BSD, three clauses | [zstd.txt](runners/python/licences/zstd.txt) |
| zlib 1.3.1, (C) 1995-2022 Jean-loup Gailly and Mark Adler | zlib's own | [zlib.txt](runners/python/licences/zlib.txt) |
| bzip2 1.0.6, copyright (C) 1996-2010 Julian R Seward | bzip2's own, like BSD | [bzip2.txt](runners/python/licences/bzip2.txt) |
| SQLite | public domain | [sqlite.html](runners/python/licences/sqlite.html) |
| Emscripten 5.0.3, copyright (c) 2010-2014 Emscripten authors | MIT, or University of Illinois/NCSA | [emscripten.txt](runners/python/licences/emscripten.txt) |
| musl, copyright © 2005-2020 Rich Felker, et al. | MIT | [musl.txt](runners/python/licences/musl.txt) |
| libc++, libc++abi and compiler-rt, of the LLVM Project | Apache License 2.0 with LLVM Exceptions | [libcxx.txt](runners/python/licences/libcxx.txt), [libcxxabi.txt](runners/python/licences/libcxxabi.txt), [compiler-rt.txt](runners/python/licences/compiler-rt.txt) |

**Where the source is.** The Mozilla Public License asks, in its section 3.2 (a), of whoever gives out a program under it: "such Covered
Software must also be made available in Source Code Form, as described in Section 3.1, and You must inform recipients of the Executable Form
how they can obtain a copy of such Source Code Form by reasonable means in a timely manner, at a charge no more than the cost of distribution to
the recipient". So:

- **Pyodide's** source is at <https://github.com/pyodide/pyodide>, at version 314.0.8. Moonforge changes nothing in it.
- **hiwire's** source is at <https://github.com/pyodide/hiwire>, at commit `6a1e67280a15d929ebeceee54a6358c9c8d5f697`, the one that Pyodide
  314.0.8 is built with. Moonforge changes nothing in it.

## In the window on Windows

`desktop/windows.sh` puts moonglass's window beside the page, and with it `WebView2Loader.dll`, which is Microsoft's and comes
under the licence of its WebView2 SDK.

## The Mythwright it carries

`./moonforge build` carries a copy of [Mythwright](https://github.com/MythwrightAI/mythwright)'s program and of the packages that
come with it, in `dist/mythwright/`, and the server puts it beside itself as it starts
([decision 0023](docs/decisions/0023-it-carries-a-mythwright-of-its-own.md)). Mythwright is under the MIT licence or the Apache
License 2.0, and its program carries what it is built from. Where the build takes it from Mythwright's package, its `LICENSE-MIT`,
`LICENSE-APACHE` and `THIRD-PARTY-NOTICES.md` are carried beside it.

## rocketfactory's engine, where it is built in

Where [rocketfactory](https://github.com/MythwrightAI/rocketfactory) is beside this folder, its engine is built for the page. It
is rocketfactory's, under its own licences, and what it is built from is in its own `Cargo.lock`.

## Names that belong to others

The lessons name tools by the names their makers gave them, to teach how they are used:

- CUDA and NVIDIA are trademarks of NVIDIA Corporation.
- LLVM is a trademark of the LLVM Foundation.
- RISC-V is a trademark of RISC-V International.
- Python is a trademark of the Python Software Foundation.
- Windows and WebView2 are trademarks of Microsoft Corporation.

Moonforge is made, endorsed or paid for by none of them. Where one of their tools is not installed, a stand-in written for Moonforge runs
the lesson, and the output says so.
