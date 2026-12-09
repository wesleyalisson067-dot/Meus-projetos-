#!/bin/bash
# renders the Ferrovia composition in chunks (video only), skipping chunks already done
cd "$(dirname "$0")/.."
export TMPDIR=${TMPDIR:-/tmp/rtmp}; mkdir -p "$TMPDIR" out/chunks
CH=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
TOTAL=1862; STEP=${STEP:-60}
# bundle once, render every chunk from the same bundle
[ -f out/bundle/index.html ] || npx remotion bundle src/index.ts --out-dir out/bundle --log=error
for ((a=0; a<TOTAL; a+=STEP)); do
  b=$((a+STEP-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  out=out/chunks/c_$(printf %04d $a).mp4
  [ -f "$out" ] && continue
  for try in 1 2 3; do
    npx remotion render out/bundle Ferrovia "$out.tmp.mp4" --frames=$a-$b --props='{"audio":false}' --gl=swangle --concurrency=2 --timeout=400000 \
      --browser-executable=$CH --codec h264 --crf 16 --muted --log=error && mv "$out.tmp.mp4" "$out" && break
    rm -rf "$TMPDIR"/remotion-* 2>/dev/null
  done
  echo "chunk $a-$b done $(date +%T)"
done
echo ALLDONE
