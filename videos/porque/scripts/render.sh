#!/bin/bash
# usage: scripts/render.sh <Comp> <name> <totalFrames>   renders video-only chunks (skips done ones), then concatenates
cd "$(dirname "$0")/.."
COMP=$1; NAME=$2; TOTAL=$3
# one temp dir per video: two lanes rendering at once must not delete each other's remotion-* folders
export TMPDIR=${TMPDIR:-/tmp/rtmp}/$NAME; mkdir -p "$TMPDIR" out/$NAME/chunks
CH=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
STEP=${STEP:-60}
rm -rf out/bundle_$NAME
npx remotion bundle src/index.ts --out-dir out/bundle_$NAME --log=error
for ((a=0; a<TOTAL; a+=STEP)); do
  b=$((a+STEP-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  out=out/$NAME/chunks/c_$(printf %04d $a).mp4
  [ -f "$out" ] && continue
  for try in 1 2 3; do
    npx remotion render out/bundle_$NAME $COMP "$out.tmp.mp4" --frames=$a-$b --props='{"audio":false}' --gl=swangle --concurrency=${CONC:-3} --timeout=400000 \
      --browser-executable=$CH --codec h264 --crf 16 --muted --log=error && mv "$out.tmp.mp4" "$out" && break
    rm -rf "$TMPDIR"/remotion-* 2>/dev/null
  done
  echo "chunk $a-$b done $(date +%T)"
done
ls out/$NAME/chunks/c_*.mp4 | sed "s#^#file '$PWD/#; s#\$#'#" > out/$NAME/list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/$NAME/list.txt -c copy out/$NAME/video_raw.tmp.mp4 && mv out/$NAME/video_raw.tmp.mp4 out/$NAME/video_raw.mp4
rm -rf "$TMPDIR"/remotion-* 2>/dev/null
echo ALLDONE $NAME
