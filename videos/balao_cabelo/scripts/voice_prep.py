# Narration prep: mp3 -> 48 kHz mono, long pauses shortened, gentle speed-up, then word timestamps (faster-whisper)
# aligned to the script spelling -> voice/voice.wav + voice/words.json  (usage: python scripts/voice_prep.py take.mp3 [tempo])
import json, re, subprocess, sys, wave, difflib, numpy as np
src, tempo = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 1.12
SR = 48000
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.float32).copy()
# pauses: 20 ms frames below -42 dBFS rms; any run > 0.2 s shrinks to 0.16 s (keeps 80 ms each side)
fr = SR // 50
rms = np.sqrt(np.convolve(x ** 2, np.ones(fr) / fr, "same")[::fr] + 1e-12)
quiet = 20 * np.log10(rms) < -42
keep = np.ones(len(x), bool)
i = 0
while i < len(quiet):
    if quiet[i]:
        j = i
        while j < len(quiet) and quiet[j]:
            j += 1
        if (j - i) * 0.02 > 0.2 and i > 0 and j < len(quiet):
            a, b = i * fr + int(0.08 * SR), j * fr - int(0.08 * SR)
            if b > a: keep[a:b] = False
        i = j
    else:
        i += 1
y = x[keep]
# lead-in 0.25 s, tail 0.4 s
y = np.concatenate([np.zeros(int(0.25 * SR), np.float32), y, np.zeros(int(0.4 * SR), np.float32)])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"atempo={tempo}",
                "-c:a", "pcm_s24le", "voice/voice.wav"], input=y.tobytes(), check=True)
v16 = subprocess.run(["ffmpeg", "-v", "error", "-i", "voice/voice.wav", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
a16 = np.frombuffer(v16, np.float32).copy()
print("duration %.2f s" % (len(a16) / 16000))
from faster_whisper import WhisperModel
m = WhisperModel("small", device="cpu", compute_type="int8")
segs, _ = m.transcribe(a16, language="pt", word_timestamps=True, beam_size=5)
hw = [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
norm = lambda s: re.sub(r"[^a-z0-9áàâãéêíóôõúç]", "", s.lower())
sw = open("voice/script.txt").read().split()
sm = difflib.SequenceMatcher(None, [norm(w) for w in sw], [norm(w[0]) for w in hw], autojunk=False)
times = [None] * len(sw)
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal":
        for k in range(i2 - i1): times[i1 + k] = (hw[j1 + k][1], hw[j1 + k][2])
    elif tag == "replace" and j2 > j1:
        s0, e0 = hw[j1][1], hw[j2 - 1][2]
        n = i2 - i1
        for k in range(n): times[i1 + k] = (s0 + (e0 - s0) * k / n, s0 + (e0 - s0) * (k + 1) / n)
for k in range(len(sw)):  # fill gaps by interpolation
    if times[k] is None:
        p = next((times[j] for j in range(k - 1, -1, -1) if times[j]), (0, 0))
        nx = next((times[j] for j in range(k + 1, len(sw)) if times[j]), (p[1] + 0.3, p[1] + 0.6))
        times[k] = (p[1], max(p[1] + 0.05, nx[0]))
out = [{"w": w, "s": round(t[0], 3), "e": round(t[1], 3)} for w, t in zip(sw, times)]
json.dump(out, open("voice/words.json", "w"), ensure_ascii=False)
print(len(out), "words;", sum(1 for t in times if t) , "timed")
for o in out: print(f"{o['s']:6.2f} {o['w']}")
