#!/bin/bash
# usage: scripts/lanes.sh <Comp> <name> <totalFrames> [lanes]
# Software WebGL renders on one core per process, so run several processes, each taking the next free 60-frame chunk.
# Resumable: finished chunks are kept. Writes out/<name>/video_raw.mp4 only when every chunk exists.
cd "$(dirname "$0")/.."
COMP=$1; NAME=$2; TOTAL=$3; LANES=${4:-4}; STEP=${STEP:-60}
SCALE=${SCALE:-0.6666666666666666}   # exactly 720x1280
CH=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
D=out/$NAME/chunks; mkdir -p $D; rm -rf $D/.claim_* out/bundle_$NAME
npx remotion bundle src/index.ts --out-dir out/bundle_$NAME --log=error || exit 1
lane() {
  export TMPDIR=/tmp/rtmp/$NAME/lane$1; mkdir -p $TMPDIR
  for ((a=0; a<TOTAL; a+=STEP)); do
    b=$((a+STEP-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1)); out=$D/c_$(printf %05d $a).mp4
    [ -f $out ] && continue; mkdir $D/.claim_$a 2>/dev/null || continue
    for try in 1 2; do
      npx remotion render out/bundle_$NAME $COMP $out.tmp.mp4 --frames=$a-$b --scale=$SCALE --props='{"audio":false}' --gl=swangle --concurrency=1 \
        --timeout=400000 --browser-executable=$CH --codec h264 --crf 16 --muted --log=error && mv $out.tmp.mp4 $out && break
    done
    [ -f $out ] && echo "chunk $a-$b ok $(date +%T)" || echo "chunk $a-$b FAILED"
    rm -rf $TMPDIR/remotion-* 2>/dev/null
  done
}
for i in $(seq 1 $LANES); do lane $i & sleep 5; done; wait
for ((a=0; a<TOTAL; a+=STEP)); do [ -f $D/c_$(printf %05d $a).mp4 ] || { echo "INCOMPLETE, missing chunk $a"; exit 1; }; done
ls $D/c_*.mp4 | sed "s#^#file '$PWD/#; s#\$#'#" > out/$NAME/list.txt
ffmpeg -nostdin -v error -y -f concat -safe 0 -i out/$NAME/list.txt -c copy out/$NAME/video_raw.mp4 && echo ALLDONE $NAME
