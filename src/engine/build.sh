#!/bin/sh
# rocketfactory's engine for the page, into dist/engine: its WebAssembly from the released main of the checkout beside this one
# (PLUTO_ROCKETFACTORY names another), whatever that checkout has open, and the worker that runs it. Nothing is fetched.
# Where there is no rocketfactory, or no tool for it, the app is whole without: the panels of a recipe say so.
set -eu
here=$(cd "$(dirname "$0")/../.." && pwd)
engine=${PLUTO_ROCKETFACTORY:-${MOONFORGE_ROCKETFACTORY:-$here/../rocketfactory}}
into=$here/dist/engine
commit=$(git -C "$engine" rev-parse --verify --quiet main^0) || { echo "engine: there is no rocketfactory at $engine, so recipes cannot be run." >&2; exit 0; }
if [ "$(cat "$into/from" 2>/dev/null || true)" != "$commit" ]; then
  source=$here/dist/rocketfactory
  rm -rf "$source"
  mkdir -p "$source" "$into"
  git -C "$engine" archive "$commit" | tar -x -C "$source"
  want=$(awk '/^name = "wasm-bindgen"$/ { getline; gsub(/version = |"/, ""); print; exit }' "$source/Cargo.lock")
  have=$(wasm-bindgen --version 2>/dev/null | awk '{ print $2 }')
  [ "$have" = "$want" ] || { echo "engine: rocketfactory needs wasm-bindgen $want, and there is ${have:-none} here, so recipes cannot be run." >&2; exit 0; }
  CARGO_NET_OFFLINE=true cargo build --release --offline --locked --quiet --manifest-path "$source/Cargo.toml" -p rocketfactory-wasm --target wasm32-unknown-unknown --target-dir "$here/dist/cargo"
  wasm-bindgen --target web --no-typescript --out-dir "$into" "$here/dist/cargo/wasm32-unknown-unknown/release/rocketfactory_wasm.wasm"
  printf '%s' "$commit" >"$into/from"
fi
"$here/../moonglass/node_modules/.bin/esbuild" "$here/src/engine/worker.ts" --bundle --format=esm --target=es2022 --outfile="$into/worker.js" --log-level=warning
