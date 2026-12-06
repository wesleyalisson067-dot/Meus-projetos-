# tempos por palavra da narração (faster-whisper local): python3 asr.py take1.wav -> words_orig.json
import json, sys, subprocess, numpy as np
from faster_whisper import WhisperModel
src = sys.argv[1]
m = WhisperModel(sys.argv[2] if len(sys.argv) > 2 else "small", device="cpu", compute_type="int8")
audio = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, dtype=np.float32)
prompt = open("roteiro.txt").read().replace("\n", " ")
segs, info = m.transcribe(audio, language="pt", word_timestamps=True, beam_size=5, initial_prompt=prompt[:600])
words = []
for s in segs:
    for w in s.words:
        words.append({"text": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3), "type": "word"})
json.dump({"words": words}, open("words_orig.json", "w"), ensure_ascii=False, indent=0)
print(len(words), " ".join(w["text"] for w in words))
