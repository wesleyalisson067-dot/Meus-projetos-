"""Align the written lyric lines to whisper word timings -> lines.json"""
import json, re, unicodedata, difflib, sys

base = sys.argv[1]

def norm(w):
    w = unicodedata.normalize("NFKD", w.lower())
    w = "".join(c for c in w if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]", "", w)

lines, sec = [], None
for raw in open(f"{base}/lyrics_lines.txt", encoding="utf-8"):
    raw = raw.strip()
    if not raw:
        continue
    if raw.startswith("#"):
        sec = raw[1:]
        continue
    lines.append({"sec": sec, "text": raw})

lw, owner = [], []
for i, l in enumerate(lines):
    for w in l["text"].split():
        n = norm(w)
        if n:
            lw.append(n); owner.append(i)

words = json.load(open(f"{base}/naruto_words.json", encoding="utf-8"))
ww = [norm(w[2]) for w in words]

sm = difflib.SequenceMatcher(None, lw, ww, autojunk=False)
match = {}
for a, b, n in sm.get_matching_blocks():
    for k in range(n):
        match[a + k] = b + k
# fuzzy fill: for unmatched lyric words, try near neighbours with similarity
for i in range(len(lw)):
    if i in match:
        continue
    prev = max([j for j in match if j < i], default=None)
    nxt = min([j for j in match if j > i], default=None)
    lo = match[prev] + 1 if prev is not None else 0
    hi = match[nxt] if nxt is not None else len(ww)
    best, bs = None, 0.6
    for j in range(lo, hi):
        r = difflib.SequenceMatcher(None, lw[i], ww[j]).ratio()
        if r > bs:
            best, bs = j, r
    if best is not None:
        match[i] = best

for i, l in enumerate(lines):
    idx = [k for k in range(len(lw)) if owner[k] == i and k in match]
    if idx:
        l["start"] = words[match[idx[0]]][0]
        l["end"] = words[match[idx[-1]]][1]
        l["conf"] = len(idx) / sum(1 for o in owner if o == i)
    else:
        l["start"] = l["end"] = None
        l["conf"] = 0

# interpolate missing starts, enforce monotonic
known = [i for i, l in enumerate(lines) if l["start"] is not None]
for i, l in enumerate(lines):
    if l["start"] is None:
        p = max([k for k in known if k < i], default=None)
        n = min([k for k in known if k > i], default=None)
        if p is not None and n is not None:
            frac = (i - p) / (n - p)
            l["start"] = lines[p]["start"] + frac * (lines[n]["start"] - lines[p]["start"])
        elif p is not None:
            l["start"] = lines[p]["end"] + 0.5
        else:
            l["start"] = lines[n]["start"] - 2
        l["end"] = l["start"] + 1.5
for i in range(1, len(lines)):
    if lines[i]["start"] < lines[i - 1]["start"]:
        lines[i]["start"] = lines[i - 1]["start"] + 0.3
json.dump(lines, open(f"{base}/lines.json", "w"), ensure_ascii=False, indent=0)
for l in lines:
    print(f'{l["sec"]:4s} {l["start"]:7.2f} {l["end"]:7.2f} {l["conf"]:.2f}  {l["text"]}')
