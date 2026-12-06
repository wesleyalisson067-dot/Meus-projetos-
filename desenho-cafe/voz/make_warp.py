# Tempo por palavra da narração nova (faster-whisper) e mapa tempo-antigo -> tempo-novo (a coreografia de scene.ts foi
# escrita para a primeira narração; voz/words.json guarda os tempos dela). Gera voz/warp.json e src/videos/cafe/warp.ts.
import json, re, difflib, subprocess, numpy as np
from faster_whisper import WhisperModel
norm = lambda s: re.sub(r"[^a-záàâãéêíóôõúç0-9]", "", s.lower())
m = WhisperModel("small", device="cpu", compute_type="int8")
audio = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", "voz/voice.wav", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, dtype=np.float32)
prompt = open("voz/roteiro.txt").read().replace("\n", " ")
segs, _ = m.transcribe(audio, language="pt", word_timestamps=True, beam_size=5, initial_prompt=prompt[:600])
new = [{"text": w.word.strip(), "start": round(float(w.start), 3), "end": round(float(w.end), 3)} for s in segs for w in s.words]
json.dump({"words": new}, open("voz/words_new_orig.json", "w"), ensure_ascii=False, indent=0)
k = next(i for i, w in enumerate(new) if norm(w["text"]) == "você"); new = new[k:]   # tira palavras alucinadas no começo
old = json.load(open("voz/words.json"))
A = [norm(w["w"]) for w in old]; B = [norm(w["text"]) for w in new]
sm = difflib.SequenceMatcher(None, A, B, autojunk=False)
pairs = [(float(old[a + i]["s"]), float(new[b + i]["start"])) for a, b, n in sm.get_matching_blocks() for i in range(n)]
x = np.abs(audio); on = next(i for i in range(0, len(x) - 160, 80) if x[i:i + 160].mean() > 0.01) / 16000   # início real da fala
pairs = [p for p in pairs if p[0] > 0.5] + [(0.343, round(float(on), 3))]
# a última palavra ("apaga") o reconhecimento erra: ancora no fim da fala
pairs.sort()
O, N = [], []
for o, n in pairs:
    if O and (o <= O[-1] or n <= N[-1] + 0.01): continue
    O.append(o); N.append(n)
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", "voz/voice.wav"], capture_output=True, text=True).stdout)
# "apaga" (106,085 s na antiga): o Whisper ouve "a pada"; usa a palavra "a" depois de "repente"
j = max(i for i, w in enumerate(new) if norm(w["text"]).startswith("repente"))
O.append(106.085); N.append(new[j + 1]["start"])
total_new = max(N[-1] + (3255 / 30 - O[-1]), dur + 0.3)
json.dump({"old": O, "new": N, "total_old": 3255 / 30, "total_new": round(total_new, 3), "voice_dur": dur}, open("voz/warp.json", "w"))
open("src/videos/cafe/warp.ts", "w").write("// gerado de voz/warp.json (voz/make_warp.py): mapeia o tempo da narração antiga (coreografia) para o da nova\nexport const WARP_OLD = %s;\nexport const WARP_NEW = %s;\nexport const TOTAL_OLD_S = %s;\nexport const TOTAL_NEW_S = %s;\n" % (json.dumps(O), json.dumps(N), 3255 / 30, round(total_new, 3)))
print(len(O), "âncoras; total", total_new, "s =", int(np.ceil(total_new * 30)), "quadros")
