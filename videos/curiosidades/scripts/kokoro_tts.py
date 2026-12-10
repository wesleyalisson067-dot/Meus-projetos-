# usage: kgen.py script.txt out.wav [voice] [speed]
import sys, re, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
D="/tmp/claude-0/s/215887354803/scratchpad/tts/"
txt=open(sys.argv[1]).read().strip(); out=sys.argv[2]
voice=sys.argv[3] if len(sys.argv)>3 else "pm_santa"; speed=float(sys.argv[4]) if len(sys.argv)>4 else 1.12
k=Kokoro(D+"kokoro.onnx", D+"voices.bin")
# split into sentences keeping the terminator
parts=re.findall(r"[^.?!…]+(?:\.\.\.|[.?!…])?", txt)
pieces=[]; sr=24000
for p in parts:
    p=p.strip()
    if not p: continue
    a,sr=k.create(p, voice=voice, speed=speed, lang="pt-br")
    # trim edges
    th=0.01*np.abs(a).max(); idx=np.where(np.abs(a)>th)[0]
    a=a[max(0,idx[0]-240):idx[-1]+480]
    gap=0.42 if p.endswith("...") else 0.30 if p.endswith("?") else 0.24
    pieces += [a, np.zeros(int(gap*sr),np.float32)]
    print(f"{len(a)/sr:5.2f}s  {p}")
y=np.concatenate(pieces); sf.write(out,y,sr); print("total %.2f s"%(len(y)/sr))
