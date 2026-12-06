#!/bin/bash
# render do Cafe3D em 7 partes (retoma de onde parou) e junta em out/cafe_video.mp4
cd "$(dirname "$0")/.."
export REMOTION_TMP=/tmp/claude-0/rtmp TMPDIR=/tmp/claude-0/rtmp
mkdir -p out/chunks $TMPDIR
for r in 0-605 606-1211 1212-1817 1818-2423 2424-3029 3030-3635 3636-4240; do
  f=out/chunks/c_${r}.mp4
  [ -f "$f" ] && continue
  npx remotion render src/index.ts Cafe3D "$f.tmp.mp4" --frames=$r --codec h264 --crf 16 --gl=angle --concurrency=3 --timeout=240000 --browser-executable=/usr/bin/google-chrome > out/chunks/log_$r.txt 2>&1 && mv "$f.tmp.mp4" "$f"
done
ls out/chunks/c_*.mp4 | sort -t_ -k2 -n | sed "s|^|file '$PWD/|; s|$|'|" > out/chunks/list.txt
ffmpeg -y -v error -f concat -safe 0 -i out/chunks/list.txt -c copy out/cafe_video.mp4 && echo RENDER_OK > out/chunks/done
