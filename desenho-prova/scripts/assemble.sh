#!/bin/bash
# junta as 3 partes em vídeo + os quadros corrigidos (out/fix) + a última parte em quadros (out/last) e o som
set -e
cd /home/user/Meus-projetos-/desenho-prova
rm -rf out/frames && mkdir -p out/frames
for c in 0-514 515-1029 1030-1544; do
  s=${c%-*}
  ffmpeg -y -loglevel error -i out/chunks/c_$c.mp4 -start_number $s out/frames/f_%04d.png
done
cp out/fix/f_*.png out/frames/
cp out/last/f_*.png out/frames/
n=$(ls out/frames/f_*.png | wc -l); echo "quadros: $n"; [ "$n" = 2060 ]
ffmpeg -y -loglevel error -framerate 30 -start_number 0 -i out/frames/f_%04d.png -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -movflags +faststart out/prova_video.mp4
ffmpeg -y -loglevel error -i out/prova_video.mp4 -i out/prova_mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest prova_short.mp4
rm -rf out/frames
echo ASSEMBLED
