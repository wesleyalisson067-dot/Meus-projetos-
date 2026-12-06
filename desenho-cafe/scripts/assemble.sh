#!/bin/bash
# troca os quadros em mosaico (refeitos em out/fix) no vídeo das partes, reencoda e junta o som.
# Os quadros passam por um cano (sem gravar milhares de PNGs no disco).
set -e
cd "$(dirname "$0")/.."
python3 - <<'EOF'
import glob, re, subprocess, numpy as np
from PIL import Image
W, H, N = 1080, 1920, 4241
fix = {int(re.findall(r"\d+", p)[-1]): p for p in glob.glob("out/fix/f_*.png")}
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", "out/cafe_video.mp4", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                        "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "out/cafe_video_fix.mp4"], stdin=subprocess.PIPE)
n = 0
while True:
    buf = dec.stdout.read(W * H * 3)
    if len(buf) < W * H * 3: break
    if n in fix: buf = np.asarray(Image.open(fix[n]).convert("RGB")).tobytes()
    enc.stdin.write(buf); n += 1
enc.stdin.close(); enc.wait(); dec.wait()
print("quadros:", n, "trocados:", len([k for k in fix if k < n]))
assert n == N
EOF
ffmpeg -y -loglevel error -i out/cafe_video_fix.mp4 -i out/cafe_mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest cafe_short.mp4
echo ASSEMBLED
