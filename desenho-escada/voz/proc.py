# Uso: python3 proc.py <tempo> [pausa_max] [entrada.mp3] [words_orig.json]
# Corta as pausas maiores que pausa_max e acelera (rubberband, formantes preservados) -> voice.wav + words.json
import json, subprocess, sys
K = float(sys.argv[1]); KEEP = float(sys.argv[2]) if len(sys.argv) > 2 else 0.14
SRC = sys.argv[3] if len(sys.argv) > 3 else 'take1.mp3'
WJ = sys.argv[4] if len(sys.argv) > 4 else 'words_orig.json'
W = [w for w in json.load(open(WJ))['words'] if w['type']=='word']
# segmentos de fala: corta cada pausa > KEEP para KEEP
segs = []; a = 0.0
for i in range(len(W)-1):
    g0, g1 = W[i]['end'], W[i+1]['start']
    if g1 - g0 > KEEP:
        cut0 = g0 + KEEP/2; cut1 = g1 - KEEP/2
        segs.append((a, cut0)); a = cut1
segs.append((a, W[-1]['end'] + 0.25))
def mp(t):
    acc = 0.0
    for s, e in segs:
        if t <= e: return (acc + max(0, t - s)) / K
        acc += e - s
    return acc / K
parts = ''.join(f"[0:a]atrim={s:.3f}:{e:.3f},asetpts=PTS-STARTPTS[s{i}];" for i, (s, e) in enumerate(segs))
fc = parts + ''.join(f"[s{i}]" for i in range(len(segs))) + f"concat=n={len(segs)}:v=0:a=1,rubberband=tempo={K}:formant=preserved:pitchq=quality,aresample=48000[o]"
subprocess.run(['ffmpeg','-y','-v','error','-i',SRC,'-filter_complex',fc,'-map','[o]','-ac','1','voice.wav'], check=True)
out = [{'w': w['text'], 's': round(mp(w['start']),3), 'e': round(mp(w['end']),3)} for w in W]
json.dump(out, open('words.json','w'), ensure_ascii=False, indent=0)
print('dur', subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0','voice.wav'],capture_output=True,text=True).stdout.strip())
