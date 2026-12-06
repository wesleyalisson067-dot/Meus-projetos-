import json, sys
from faster_whisper import WhisperModel
m = WhisperModel(sys.argv[2] if len(sys.argv)>2 else "small", device="cpu", compute_type="int8")
import numpy as np
audio=np.fromfile("take16.raw",dtype=np.float32)
segs, info = m.transcribe(audio, language="pt", word_timestamps=True, beam_size=5)
words = []
for s in segs:
    for w in s.words:
        words.append({"text": w.word.strip(), "start": round(w.start,3), "end": round(w.end,3), "type": "word"})
json.dump({"words": words}, open("words_orig.json","w"), ensure_ascii=False, indent=0)
print(len(words), " ".join(w["text"] for w in words))
