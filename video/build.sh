#!/bin/sh
# Bundles the film page. PLUGIN = a checkout of bb-plugin-agents with node_modules, BB_CSS = BB's app stylesheet, OUT = where to write.
set -eu
cd "$(dirname "$0")"
NODE_PATH="$PLUGIN/node_modules" "${ESBUILD:-esbuild}" stage.tsx --bundle --format=iife --jsx=automatic --log-level=warning \
  --alias:@get-bb/plugin-sdk/app=./sdk.tsx --alias:@plugin="$PLUGIN" --alias:@="$PLUGIN" \
  --define:process.env.NODE_ENV='"production"' --outfile="$OUT/stage.js"
cp film.html film.js "$OUT/"; cp "$PLUGIN/dist/app.css" "$OUT/plugin.css"; cp "$BB_CSS" "$OUT/host.css"
