#!/bin/bash
# troca os quadros em mosaico (refeitos em out/fix) no vídeo das partes, reencoda e junta o som
set -e
cd "$(dirname "$0")/.."
rm -rf out/frames && mkdir -p out/frames
ffmpeg -y -loglevel error -i out/gatos_video.mp4 -start_number 0 out/frames/f_%04d.png
cp out/fix/f_*.png out/frames/
n=$(ls out/frames/f_*.png | wc -l); echo "quadros: $n"; [ "$n" = 1710 ]
ffmpeg -y -loglevel error -framerate 30 -start_number 0 -i out/frames/f_%04d.png -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -movflags +faststart out/gatos_video_fix.mp4
ffmpeg -y -loglevel error -i out/gatos_video_fix.mp4 -i out/gatos_mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest gatos_short.mp4
rm -rf out/frames
echo ASSEMBLED
