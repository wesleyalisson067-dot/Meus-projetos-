#!/usr/bin/env bash
# Converte a sequência "macro" em MP4 H.264 ALL-INTRA (-g 1: todo frame é keyframe).
# Isso é essencial para scrubbing via video.currentTime: cada seek decodifica
# um único frame, sem precisar reconstruir a partir do keyframe anterior.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p public/video
ffmpeg -y -loglevel error -framerate 30 -i .cache/macro/%04d.webp \
  -c:v libx264 -preset slow -crf 27 -g 1 -keyint_min 1 -sc_threshold 0 \
  -pix_fmt yuv420p -movflags +faststart -an public/video/macro.mp4
ls -lh public/video/macro.mp4
