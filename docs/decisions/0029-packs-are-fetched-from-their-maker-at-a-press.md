# 0029: Packs are fetched from their maker's own copy at the person's press

## Status

proposed

## Date

2026-12-23

## Context

The CUDA lessons are built with NVIDIA's compiler, `nvcc`. Moonforge cannot carry it: the CUDA Toolkit's licence lets an application
carry the CUDA runtime, but not the compiler (its Attachment A). Without the compiler, the lessons run on the processor, which stands
in for the card. The owner, 2026-12-23: "we need the CUDA clip … get this in as fast as possible". Card moonforge-48 plans LLVM's
tools and CUDA as optional packs, each added with one press. This is the first of them, and how any pack is fetched.

## Decision

- **A pack is a file of the app's**, `packs/<id>.json`, carried into the app's folder by the build. It says what the pack is, whose it
  is, the files it is made of with the size and SHA-256 of each, how they are laid out, the licence said before it is fetched, the
  systems it is for, and what must be on the computer for it to be of use. The server and the page name no pack: all of it is that file.
- **Nothing is fetched without the person's press.** A lesson whose language needs a pack that is not installed offers it in Output,
  saying what is downloaded, from whom, its size and its version. The press asks once more, with the maker's licence and where to
  read it, and its button says what it is: "Accept and install". An agent has no act for it (`src/level.ts`).
- **Only from the maker's own address, over HTTPS.** A pack's files may name no other address (`packs.rs`, `read`).
- **Checked before anything is kept.** Each file is fetched into a folder of its own, and its size and SHA-256 checked against the
  pack's file. Only then is it unpacked and put in its place, `packs/<id>/<version>` in Moonforge's data folder. Whatever goes wrong,
  that folder is taken away, and nothing of it is left.
- **Where it is of no use, it is not offered.** With none of what it needs here, such as no NVIDIA driver, the offer says so and
  offers nothing to press.
- **Used as a tool of the machine's own.** The folder a pack names is put first on the path of the Mythwright Moonforge carries, which
  is let go once one is installed or removed. Its runners find what the pack holds as they find any tool, behind the same wall.
- **It can be removed**, from the Graphics panel or the Run menu (Remove what this lesson runs on), and its folder goes whole.
- **The Graphics panel** offers it on its line for the language, where no compiler is found, and says so where it is installed.
- **Fetched and unpacked by the system's `curl` and `tar`**, as a lesson is compiled by the system's compiler. The server takes no
  package for them, and hashes with SHA-256 of its own (`sha.rs`).

**The CUDA pack** is NVIDIA's own redistributable archives of CUDA 13.3.1, from `developer.download.nvidia.com/compute/cuda/redist/`,
the newest the 610 driver's CUDA 13.3 runs. It is four of them, 82.8 MB in all, 311 MB unpacked:

| Archive | Version | Size | SHA-256 |
|---|---|---|---|
| `cuda_nvcc` (the compiler, `ptxas`, `nvlink`, `fatbinary`) | 13.3.73 | 31,628,824 | `2ff9f995…f21068` |
| `libnvvm` (`cicc` and `libdevice`) | 13.3.73 | 49,508,948 | `206b1ab4…060f93` |
| `cuda_cudart` (`cuda_runtime.h`, the runtime, static and shared) | 13.3.29 | 1,573,744 | `1e59c488…18dc9d` |
| `cuda_crt` (the compiler's own headers) | 13.3.73 | 99,152 | `1251aa9d…713a9d` |

CCCL (Thrust, CUB and libcu++, 1.3 MB) is left out: every CUDA lesson that ships builds without it. The files are laid out in one
folder, with the compiler's `nvcc.profile` pointing at that folder itself. The wall around a CUDA run shows the folder its compiler is
in, so it shows all of the pack, to be read only.

**What NVIDIA's licence asks.** Fetching at the person's press is the person downloading NVIDIA's software from NVIDIA: Moonforge
carries none of it, and so distributes none of it. The licence says: "If you do not agree with the terms and conditions of the license
agreement, then do not download or use the software." So it is named and linked before the press, and the press says it accepts it.
The licence's own text comes with the pack, as `LICENSE` in its folder.

## Reasons

- A learner with an NVIDIA card gets the real compiler on the real card from one press, and nothing to install by hand.
- The licence rules out carrying the compiler. Fetching it from NVIDIA at the person's word is what NVIDIA's own download is.
- One file for each pack keeps the code free of any company's name, as 0001 asks, and makes the next pack, LLVM's tools, a file too.
- Checking each hash before unpacking means nothing of a file that is not the maker's is ever kept or run.
- The Mythwright Moonforge carries already holds the wall for a CUDA run. Its CUDA runner gives a program WSL's `/dev/dxg` and reads
  `/usr/lib/wsl/lib`, or Linux's own `/dev/nvidia*`, and nothing more. A pack on its path needs no change to it.

## Alternatives considered

- **NVIDIA's Python wheels on PyPI** (`nvidia-cuda-nvcc` and others). They are NVIDIA's too, but lay the toolkit out for Python, with
  no static runtime and no hashes in one list. The redistributable archives come with a manifest that gives each file's size and
  SHA-256 (`redistrib_13.3.1.json`).
- **NVRTC and the runtime alone**, compiling in the program. Every CUDA lesson is a program with `main` and `<<<>>>` launches, which
  only `nvcc` builds as it stands.
- **Carrying the compiler in Moonforge.** The licence does not allow it.
- **A Rust download and unpacking library.** Five packages or more for what `curl` and `tar` do on every machine it runs on.

## Consequences

- A lesson's Output names the card it ran on, as Mythwright's runner says it ("on NVIDIA GeForce RTX 4070 Ti").
- Installing or removing a pack stops the Mythwright Moonforge carries; it starts again when next wanted.
- `curl`, `tar` and `xz` are needed to install a pack. Each one missing is said in a sentence.
- A newer CUDA is a new version of the pack's file. The one installed stays until the person installs the new one.
- Windows and macOS are not offered the CUDA pack: it is made for `linux-x86_64`, which is where Moonforge runs programs.

## Where it lives

`packs/cuda.json`; `server/src/packs.rs` and `server/src/sha.rs`; `/api/packs` in `server/src/served.rs`; the path in
`server/src/engine.rs` (`command`); `src/toolpacks.ts` and `src/toolpackview.tsx`; `pack.install` and `pack.remove` in `src/main.tsx`
and `src/level.ts`; errors 1020 to 1023 in `docs/errors.md`. Checked by `server/tests/suite/packs.rs`, against a stand-in of the
maker's server on this machine, and `src/toolpacks.test.ts`.
