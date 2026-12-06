# Acha quadros em mosaico (imagem repetida 5x na vertical): uso: python3 scripts/find_mosaic.py <video.mp4> <saida.txt>
import subprocess, sys, numpy as np
W, H = 135, 240
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
v = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
D = lambda f, s: np.abs(f[s:] - f[:-s]).mean()
bad = []
for i, f in enumerate(v):
    base = np.median([D(f, s) for s in list(range(18, 44, 4)) + list(range(54, 100, 6))])
    if base > 1.0 and D(f, 48) / (base + 0.5) < 0.5: bad.append(i)
open(sys.argv[2], "w").write(",".join(map(str, bad)))
print(len(v), "quadros;", len(bad), "em mosaico")
