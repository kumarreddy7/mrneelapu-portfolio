#!/bin/sh
# Builds the server for the browser demo. The output is committed, because the
# website host has no Go. Run this again after any change to the Go code.
set -eu
cd "$(dirname "$0")"
out=../../public/aura
mkdir -p "$out"
GOOS=js GOARCH=wasm go build -trimpath -ldflags="-s -w" -o "$out/server.wasm" ./cmd/wasm
{
  echo '/* eslint-disable */'
  cat "$(go env GOROOT)/lib/wasm/wasm_exec.js"
} > "$out/wasm_exec.js"
ls -l "$out"
