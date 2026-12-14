"""v2: beat-synced edit from the three Naruto source videos, lyric-matched per line.
Renders a low-res body (960x430, 24 fps) that upscale.py then lifts to 1920x860."""
import json, subprocess, os, random, sys, re
import numpy as np
from concurrent.futures import ThreadPoolExecutor

B = sys.argv[1]
random.seed(11)
CAT = json.load(open(f"{B}/cat/shots.json"))
CLEAN = json.load(open(f"{B}/cat/clean.json"))
def civ(x):
    return CLEAN.get(f"{x[0]}{x[1]}", [])
lines = json.load(open(f"{B}/lines.json"))
beats = np.load(f"{B}/nbeats.npy")
period = float(np.median(np.diff(beats)))
grid = [float(x) for x in np.arange(beats[0] % period, 200.04, period)]
FPS = 24
W, H = 960, 430

def S(s):  # "A12 B30" -> [("A",12),("B",30)]
    return [(x[0], int(x[1:])) for x in s.split()]

POOL = {
    "kid": S("B36 B114 B188 B40 B118 C22 C23 C30 B45 B62 B179 C24 B5 C50 A66 A75 A78 A72 A73 A74 A80"),
    "kurama": S("A0 A1 A3 A9 A37 A44 A45 A113 A114 A116 A117 A118 A155 A156 A157 A162 A163 A174 A178 B107 B159 B160 B161 B145 B147 B148 B151 B157 B164 B165 C90"),
    "sage": S("B121 B122 B123 B124 B128 B129 B131 B132 A140 A141 C91"),
    "energy": S("B53 B170 B133 B135 B136 B138 A2 A15 A169 A29 A183 A148 A149 A150 A159 C76 C77 B152 B153 B154 B149 A122"),
    "fire": S("A22 A23 A176 A177 A64 A65 A68 B162 B163 A25 A179"),
    "eyes": S("A13 A167 A140 A141 A156 C48 C90 C91 C93 B128 B62"),
    "fight": S("B84 C84 C85 C51 B4 C64 A39 A20 A26 A27 A180 A181 A31 A185 A32 A186 A124 A116 A117 B132 B137 B149"),
    "heroic": S("A33 A36 A110 A111 B212 B213 A152 A13 A38 A47 A48 A49 A52 A57 A58 A60"),
    "flash": S("A42 A81 A187 C98 A71 A62"),
    "fun": S("C42 C43 C58 C59 C49 C14 C110 B10 B11 B199 B198 B63 B180"),
}
# per-line overrides (index into lines.json order)
LINE = {}
def L(text_start, shots):
    for i, l in enumerate(lines):
        if l["text"].startswith(text_start):
            LINE.setdefault(i, S(shots))
L("Selaram a raposa", "A37 A45 B107 C22 A9")
L("A vila me olhava", "A80 C22 C23 B36 B114")
L("Me chamaram de monstro", "B107 A37 B45 C64")
L("Jurei que um dia", "A34 A35 A70 C72 A33")
L("Eu via os adulto", "B114 B188 B36 A80")
L("Sozinho no balanço", "C22 C23 B40 B118 C31")
L("Meu pai era Hokage", "A34 A35 A33 C72 A70")
L("De fato, a solidão", "B45 C24 B62 B179")
L("E eu cresci zoado", "C59 C58 C49 B10 B63 B180")
L("Desde menorzin", "C90 A9 A1 B145 B151")
L("E o sapo na mão", "A21 A175")
L("Selo ligado", "A9 A163 B147 B148 B164")
L("Porque eu sou cabuloso", "A13 A167 A0 A44")
L("Shinobi raiz", "C81 A30 A184 B84")
L("Kage Bunshin", "B42 B120 C51 C20")
L("Nove caudas", "B107 A3 A157 B159 B160 B161")
L("Eles queriam distância", "A80 B36 C23 B114")
L("Cansei de esperar", "A34 A35 A61 A70")
L("E querer ter um laço", "A153 A138 A136 A137 A11 A165")
L("Sasuke vazou", "B202 B205 B166 B168 A146 C99")
L("E só um certo loiro", "A33 A36 B212 B213 A110")
L("No time 7", "B142 C63 C25 B144")
L("Fiquei amarrado", "C25 C79 B142 C63")
L("Ninguém merece o Sasuke", "C2 C99 B55 B172")
L("E a Sakura", "B30 B108 B182 B65 C26")
L("Cê não tá assustado", "B55 B172 C2 B62")
L("Me transformei em fuma", "B111 B32 B110 B33")
L("Que eu vou fazer o Zabuza", "B67 B68 B69")
L("De perder o combate", "B5 B62 B13 C50")
L("E que eu sou Uzumaki", "C18 B63 B180 C14")
L("Fiz da raiva", "C64 C66 C46 B4")
L("O Neji", "B79 B81 B106")
L("Deixa que eu resolvo", "B82 C35 C54")
L("Invoco o Gamabunta", "A175 A21")
L("Pega a movimentação", "B84 C84 C85 C51")
L("É só cabeçada", "B4 C64 A39 C54")
L("O Ero-sennin", "B34 B112 B186 C102 B200")
L("Rasengan na mão", "B53 B170 B133 C76 C77")
L("Persigo o Sasuke", "B202 B205 B89 A146")
L("Empilho chakra", "B147 B148 B151 B164")
L("Eu já estava te esperando", "A11 A165 B166 B168")
L("Eu tô tipo Uzumaki", "A13")
L("O loiro do surto", "A167 A44")
L("Seu Akatsuki", "C82 A43 C88")
L("Treino com o Kakashi", "B142 C63 B144")
L("Mais que time de covarde", "A54 A40 C82")
L("Hoje eu paro o Itachi", "C8 C105 A134")
L("Fuuton nesse baile", "B152 B153 A15 A169")
L("O Pain sabe", "B134 B139 C88 B122")
L("Modo sábio squad", "B124 B121 B128 A140 A141")
L("Essa vai ser hard", "A22 A23 A176")
L("Ajoelhei pro Raikage", "A113 A115")
L("Na frente dos cinco", "A113 A114 A115")
L("Meu Kurama é chave", "A0 A1 A157 A118")
L("O Gaara é Kazekage", "B82 C35")
L("O Obito", "A130 A131 A139 A54")
L("Nem que o Madara", "A26 A180 B141")
L("Valeu, sensei", "B142 C63")
L("Eu vou ser o cara", "A33 A34 A35 A36")
L("Shodai, Sandaime", "A34 A35 A157 A3")
L("Taca chakra", "B135 B136 B138 A148")
L("O Pain fica", "B134 B139 C88")
L("Eu derrubo Akatsuki", "A15 A169 A29 A183 B152")
L("Kurama num lado", "A0 B124 A140 A9")
L("Tô tipo poder", "A9 B151 B157")
L("Melhor que seu Sharingan", "A146 A147 B166")
L("Eu não desisto", "B4 A44 A13")
L("Fala, vila", "A157 A3 B160 B161")
L("Casando no fim", "B140 C40 C56 A7 A161")
L("E o Naruto-kun", "B140 B31 C56")
L("Dattebayo", "A33 A36 B212 B213")
SEC = {"V1": ["kid", "kurama"], "CH": ["kurama", "fight", "energy"], "V2": ["fight", "kid", "energy"],
       "BR": ["heroic"], "V3": ["energy", "fight", "kurama"], "V4": ["kurama", "energy", "sage"],
       "CH2": ["kurama", "fight", "energy"], "OUT": ["heroic"]}

def line_idx(t):
    cur = None
    for i, l in enumerate(lines):
        if l["start"] <= t + 0.05:
            cur = i
    return cur

def snap(t):
    return min(grid, key=lambda g: abs(g - t))

first = lines[0]["start"]
sec_start = {}
for l in lines:
    sec_start.setdefault(l["sec"], l["start"])
br, v3, out = sec_start["BR"], sec_start["V3"], sec_start["OUT"]
gap = (lines[[l["sec"] for l in lines].index("CH2") - 1]["end"] + 0.5, sec_start["CH2"])  # instrumental gap

cuts = [0.0]
for g in grid:
    if g < snap(first) - 0.01 and g - cuts[-1] >= 4 * period - 0.01:
        cuts.append(g)
cuts.append(snap(first))
bursts = []
i = grid.index(snap(first))
while i < len(grid) - 1:
    g = grid[i]
    if g >= snap(out):
        break
    li = line_idx(g + 0.01)
    li = 0 if li is None else li
    sec = lines[li]["sec"]
    if snap(br) <= g < snap(v3):
        nxt = snap(lines[li + 1]["start"]) if lines[li + 1]["sec"] == "BR" and g < snap(lines[li + 1]["start"]) else snap(v3)
        cuts.append(nxt); i = grid.index(nxt); continue
    if sec == "V3":
        step = 1
        if int(round((g - snap(v3)) / period)) % 8 == 6:
            for k in range(1, 4):
                cuts.append(g + k * period / 4); bursts.append(g + k * period / 4)
    elif sec == "V1":
        step = 4
    else:
        step = 2
        if sec in ("CH", "CH2", "V4") and int(round((g - first) / period)) % 16 == 14:
            for k in range(1, 4):
                cuts.append(g + k * period / 4); bursts.append(g + k * period / 4)
    i = min(i + step, len(grid) - 1)
    cuts.append(grid[i])
# line starts also force a cut, so each line opens on its own picture
for l in lines:
    cuts.append(snap(l["start"]))
cuts.append(snap(out) + 4 * period)
cuts.append(200.0)
cuts = sorted(set(round(c, 3) for c in cuts if 0 <= c <= 200.0))
clean = [cuts[0]]
for c in cuts[1:]:
    if c - clean[-1] >= 0.1:
        clean.append(c)
cuts = clean

used_at, line_ptr = {}, {}
plan = []
for a, b in zip(cuts[:-1], cuts[1:]):
    d = b - a
    li = line_idx(a + 0.02)
    is_burst = any(abs(a - x) < 0.02 for x in bursts) or d < 0.2
    in_gap = gap[0] <= a < gap[1]
    if li is None:
        cand_lists = [S("A157 A3 A0 A1 A118 A44")]
    elif is_burst:
        cand_lists = [POOL["flash"] + POOL["kurama"][:8]]
    elif in_gap:
        cand_lists = [POOL["kurama"] + POOL["sage"] + POOL["fight"]]
    else:
        cand_lists = ([LINE[li]] if li in LINE else []) + [POOL[p] for p in SEC[lines[li]["sec"]]]
    s = None
    for cl in cand_lists:
        ok = [x for x in cl if a - used_at.get(x, -99) > 8 and civ(x) and max(e - b0 for b0, e in civ(x)) >= min(d, 0.6) * 0.45]
        if ok:
            if cl is cand_lists[0] and li in LINE and not is_burst and not in_gap:
                s = ok[0]  # lyric-specific: take in listed order
            else:
                s = random.choice(ok)
            break
    if s is None:
        s = random.choice([x for cl in cand_lists + [POOL["kurama"]] for x in cl if civ(x)])
    used_at[s] = a
    ivs = civ(s)
    fit = [v for v in ivs if v[1] - v[0] >= d + 0.08]
    s0, s1 = random.choice(fit) if fit else max(ivs, key=lambda v: v[1] - v[0])
    Ls = s1 - s0
    if Ls >= d + 0.08:
        off, speed = random.uniform(0.04, Ls - d - 0.04), 1.0
    else:
        off, speed = 0.03, max((Ls - 0.06) / d, 0.4)
    plan.append({"t": float(a), "d": float(d), "src": s[0], "shot": int(s[1]), "ss": float(s0 + off),
                 "speed": float(speed), "sec": lines[li]["sec"] if li is not None else "INTRO", "burst": bool(is_burst)})
json.dump(plan, open(f"{B}/plan2.json", "w"), indent=0)
print("segments", len(plan))

CROP = {"A": "crop=854:382:0:49", "B": "crop=854:382:0:49", "C": "crop=1280:574:0:88"}
os.makedirs(f"{B}/seg2", exist_ok=True)

def render(k):
    p = plan[k]
    nfr = max(1, round((p["t"] + p["d"]) * FPS) - round(p["t"] * FPS))
    srcdur = nfr / FPS * p["speed"] + 0.15
    z = [1.0, 1.05, 1.1][k % 3]
    vf = [CROP[p["src"]], f"scale={W}:{H}:flags=lanczos"]
    if p["speed"] < 0.999:
        vf.append(f"setpts=PTS/{p['speed']:.4f}")
    if z > 1:
        vf.append(f"scale={int(W*z)//2*2}:{int(H*z)//2*2},crop={W}:{H}")
    if p["sec"] in ("V3", "CH", "CH2", "V4") or p["burst"]:
        vf.append("rgbashift=rh=-5:bh=5:enable='lt(t,0.12)'")
    vf.append(f"eq=contrast=1.05:saturation=1.1,fps={FPS},trim=end_frame={nfr},setpts=PTS-STARTPTS,format=yuv420p")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{p['ss']:.3f}", "-t", f"{srcdur:.3f}", "-i", CAT[p["src"]]["file"],
                    "-map", "0:v:0", "-an", "-vf", ",".join(vf), "-c:v", "libx264", "-preset", "veryfast", "-crf", "12",
                    f"{B}/seg2/{k:04d}.mp4"], check=True, stdin=subprocess.DEVNULL)
    return nfr

with ThreadPoolExecutor(4) as ex:
    nfr = list(ex.map(render, range(len(plan))))
print("frames", sum(nfr), sum(nfr) / FPS)
with open(f"{B}/concat2.txt", "w") as f:
    for k in range(len(plan)):
        f.write(f"file 'seg2/{k:04d}.mp4'\n")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{B}/concat2.txt", "-c", "copy", f"{B}/body2_lowres.mp4"], check=True)
