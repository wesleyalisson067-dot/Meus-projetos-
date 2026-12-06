# insere silêncio na voz e empurra os tempos: python3 pausa.py <em_s> <dur_s>  (voice.wav + words.json no lugar)
import json, sys, subprocess
at, d = float(sys.argv[1]), float(sys.argv[2])
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", "voice.wav", "-filter_complex",
  f"[0:a]atrim=0:{at},asetpts=PTS-STARTPTS[a];[0:a]atrim={at},asetpts=PTS-STARTPTS[b];anullsrc=r=48000:cl=mono,atrim=0:{d}[s];[a][s][b]concat=n=3:v=0:a=1[o]",
  "-map", "[o]", "-ar", "48000", "-ac", "1", "voice_p.wav"], check=True)
subprocess.run(["mv", "voice_p.wav", "voice.wav"], check=True)
W = json.load(open("words.json"))
for w in W:
    if w["s"] >= at: w["s"] = round(w["s"] + d, 3); w["e"] = round(w["e"] + d, 3)
json.dump(W, open("words.json", "w"), ensure_ascii=False, indent=0)
