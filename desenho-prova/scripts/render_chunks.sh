#!/bin/bash
cd /home/user/Meus-projetos-/desenho-prova
export REMOTION_TMP=/tmp/claude-0/rtmp TMPDIR=/tmp/claude-0/rtmp
mkdir -p out/chunks $TMPDIR
for r in 0-514 515-1029 1030-1544 1545-2059; do
  f=out/chunks/c_${r}.mp4
  [ -f "$f" ] && continue
  npx remotion render src/index.ts Prova3D "$f.tmp.mp4" --frames=$r --codec h264 --crf 16 --gl=angle --concurrency=3 --timeout=240000 --browser-executable=/usr/bin/google-chrome > out/chunks/log_$r.txt 2>&1 && mv "$f.tmp.mp4" "$f"
done
ls out/chunks/c_*.mp4 | sort -t_ -k2 -n | sed "s|^|file '$PWD/|; s|$|'|" > out/chunks/list.txt
ffmpeg -y -v error -f concat -safe 0 -i out/chunks/list.txt -c copy out/prova_video.mp4 && echo RENDER_OK > out/chunks/done
