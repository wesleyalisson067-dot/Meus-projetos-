# quadros "intrusos": diferem muito dos dois vizinhos, que são parecidos entre si (qualquer tipo de mosaico).
# uso: python3 scripts/find_blips.py video.mp4 saida.txt [razao=2.2] [minimo=3]
import subprocess, sys, numpy as np
W, H = 135, 240
src, out = sys.argv[1], sys.argv[2]
ratio = float(sys.argv[3]) if len(sys.argv) > 3 else 2.2
mn = float(sys.argv[4]) if len(sys.argv) > 4 else 3.0
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
a = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.int16)
n = len(a)
d = lambda i, j: float(np.abs(a[i] - a[j]).mean())
bad = []
for i in range(1, n - 1):
    p, q, r = d(i - 1, i), d(i, i + 1), d(i - 1, i + 1)
    if min(p, q) > mn and min(p, q) > ratio * (r + 0.7) and a[i].mean() < 235:
        bad.append(i)
open(out, "w").write(",".join(map(str, bad)))
print(n, "quadros;", len(bad), "intrusos")
