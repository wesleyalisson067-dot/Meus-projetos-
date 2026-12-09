#!/bin/bash
# second worker: renders the chunks from the end backward and stops before reaching the forward worker
cd "$(dirname "$0")/.."
export TMPDIR=${TMPDIR:-/tmp/rtmp2}; mkdir -p "$TMPDIR" out/chunks
CH=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
TOTAL=1650; STEP=60
last=$(( (TOTAL-1)/STEP*STEP ))
for ((a=last; a>=0; a-=STEP)); do
  b=$((a+STEP-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  out=out/chunks/c_$(printf %04d $a).mp4
  [ -f "$out" ] && continue
  fwd=$(ls out/chunks/ 2>/dev/null | sed -n 's/c_0*\([0-9]*\)\.mp4\.tmp\.mp4/\1/p' | sort -n | tail -1); fwd=${fwd:-0}
  [ $a -le $((fwd+STEP)) ] && break
  touch "$out.back"
  npx remotion render out/bundle Tampa "$out.back.mp4" --frames=$a-$b --props='{"audio":false}' --gl=swangle --concurrency=2 --timeout=400000 \
    --browser-executable=$CH --codec h264 --crf 16 --muted --log=error && mv "$out.back.mp4" "$out"
  rm -f "$out.back"
  echo "back chunk $a-$b done $(date +%T)"
done
echo BACKDONE
