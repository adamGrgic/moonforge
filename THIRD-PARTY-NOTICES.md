# What Moonforge carries of other people's work

Moonforge's own files are under its two licences ([LICENSE-MIT](LICENSE-MIT) and [LICENSE-APACHE](LICENSE-APACHE)). This page says what
else is in a Moonforge once somebody builds it, whose it is, and which names in its lessons belong to others.

## In this repository

No file here is taken from another project. There is no code, font or picture of anybody else's in it. The lessons, the pictures
and the icon were made for it.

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
