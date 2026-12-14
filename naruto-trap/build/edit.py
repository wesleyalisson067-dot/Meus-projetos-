"""Plan the cut list (beat-synced, lyric-matched) and render the video."""
import json, subprocess, os, random, sys
import numpy as np

B = sys.argv[1]
SRC = "/root/.claude/uploads/77652083-44c3-5122-8366-ae817fb02e5c/c0bb720c-Tipo_Sasuke__Naruto___Style_Trap___Prod._Sidney_Scaccio___MHRAP720P_HD.mp4"
SONG = "/home/user/Meus-projetos-/naruto-trap/Tipo_Naruto_StyleTrap.mp3"
OUT = sys.argv[2]
random.seed(7)

shots = json.load(open(f"{B}/shots.json"))
lines = json.load(open(f"{B}/lines.json"))
beats = np.load(f"{B}/nbeats.npy")
period = float(np.median(np.diff(beats)))
# regular beat grid anchored on detected beats
grid = [float(x) for x in np.arange(beats[0] % period, 200.04, period)]

# ---- shot pools (indices from the labelled contact sheets) ----
P = {
    "naruto":  [18, 27, 59, 117, 95, 3],
    "eyes":    [8, 9, 32, 33, 67, 79, 84, 86, 89, 107, 108, 99],
    "fire":    [61, 83, 37],
    "energy":  [52, 53, 54, 88, 93, 94, 96, 97, 98, 100, 66, 58],
    "hands":   [6, 7, 41, 45, 77, 82, 92, 105, 106, 16, 116, 31, 17],
    "villain": [2, 5, 11, 110, 104, 87, 85, 63, 34, 101, 103, 64, 81, 12, 111, 57, 60],
    "sasuke":  [23, 24, 35, 40, 49, 50, 51, 56, 70, 74, 90, 91, 10, 109],
    "sakura":  [102, 19, 118],
    "kakashi": [46, 26, 25],
    "flash":   [47, 68, 69, 72, 78, 80],
    "fight":   [42, 43, 44, 46, 15, 114, 115, 36, 38, 29, 30, 1, 0, 65, 71, 73, 76],
    "clouds":  [75],
    "meme":    [20],
}
KEY = [  # (words in line -> pool), first match wins
    (["assustado"], "meme"),
    (["kakashi", "time 7", "guizo"], "kakashi"),
    (["sakura", "hinata"], "sakura"),
    (["sasuke", "sharingan", "parça"], "sasuke"),
    (["naruto", "uzumaki", "loiro", "zoado", "raposa", "kurama", "rasengan", "rasen", "moleque", "menorzin", "criança", "sozinho", "eu cresci", "fuma"], "naruto"),
    (["fogo", "katon", "chama", "taca"], "fire"),
    (["olh", "destino", "visão", "modo sábio", "neji"], "eyes"),
    (["chakra", "fuuton", "raio", "kage bunshin", "shuriken", "akatsuki", "pain", "baque", "hard"], "energy"),
    (["selo", "kunai", "mão", "jutsu", "invoco", "sapo"], "hands"),
    (["itachi", "obito", "madara", "zabuza", "orochi", "gaara", "raikage", "kage", "hokage", "pai", "shodai", "ero-sennin", "killer"], "villain"),
]
SEC_POOL = {"V1": ["naruto", "villain", "eyes", "hands"], "CH": ["fight", "energy", "naruto", "hands"],
            "V2": ["fight", "sasuke", "hands", "energy"], "BR": ["naruto"], "V3": ["energy", "eyes", "fight", "villain"],
            "V4": ["energy", "naruto", "eyes", "fight"], "CH2": ["fight", "energy", "naruto", "hands"], "OUT": ["clouds"]}

def line_at(t):
    cur = None
    for l in lines:
        if l["start"] <= t + 0.05:
            cur = l
    return cur

def pool_for(t):
    l = line_at(t)
    if l is None:
        return ["clouds", "eyes"], "INTRO"
    low = l["text"].lower()
    for keys, p in KEY:
        if any(k in low for k in keys):
            return [p] + SEC_POOL[l["sec"]], l["sec"]
    return SEC_POOL[l["sec"]], l["sec"]

# ---- section boundaries ----
first = lines[0]["start"]
sec_start = {}
for l in lines:
    sec_start.setdefault(l["sec"], l["start"])
br = sec_start["BR"]; v3 = sec_start["V3"]; out = sec_start["OUT"]
END = 200.0

def snap(t):
    return min(grid, key=lambda g: abs(g - t))

# ---- cut points ----
cuts = [0.0]
t = 0.0
# intro: long holds (4 beats)
gi = 0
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
    sec = pool_for(g + 0.01)[1]
    if snap(br) <= g < snap(v3):
        step = 999  # hold the title drop
        nxt = snap(v3)
        cuts.append(nxt); i = grid.index(nxt); continue
    if sec == "V3":
        step = 1
        bar = int(round((g - snap(v3)) / period))
        if bar % 8 == 6:  # flash burst: 4 cuts inside one beat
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
# outro: two long holds then end
cuts.append(snap(out) + 4 * period)
cuts.append(END)
cuts = sorted(set(round(c, 3) for c in cuts if 0 <= c <= END))
# merge cuts that are too close (< 0.09s) except bursts
clean = [cuts[0]]
for c in cuts[1:]:
    if c - clean[-1] >= 0.09:
        clean.append(c)
cuts = clean
if cuts[-1] < END:
    cuts.append(END)

# ---- assign shots ----
used_at = {}
plan = []
for a, b in zip(cuts[:-1], cuts[1:]):
    d = b - a
    pools, sec = pool_for(a + 0.02)
    is_burst = any(abs(a - x) < 0.02 for x in bursts) or d < 0.2
    if sec == "INTRO":
        pools = ["clouds", "eyes", "energy"]
    if is_burst:
        pools = ["flash", "eyes", "energy"]
    if abs(a - snap(br)) < 0.05:
        pools = ["naruto"]
    cand = []
    for p in pools:
        cand = [s for s in P[p] if a - used_at.get(s, -99) > 6]
        if cand:
            break
    if not cand:
        cand = [s for p in pools for s in P[p]]
    s = random.choice(cand)
    used_at[s] = a
    s0, s1 = shots[s]
    L = s1 - s0
    if L >= d + 0.1:
        off = random.uniform(0.05, L - d - 0.05)
        speed = 1.0
    else:
        off = 0.03
        speed = max((L - 0.06) / d, 0.35)
    plan.append({"t": a, "d": d, "shot": s, "src": s0 + off, "speed": speed, "sec": sec, "burst": bool(is_burst), "t": float(a), "d": float(d), "src": float(s0 + off), "speed": float(speed)})

json.dump(plan, open(f"{B}/plan.json", "w"), indent=0)
print("segments", len(plan), "beat period", round(period, 4))

# ---- render segments ----
os.makedirs(f"{B}/seg", exist_ok=True)
GRADE = "colorbalance=rs=.22:gs=.06:bs=-.28:rm=.18:gm=.07:bm=-.22:rh=.08:bh=-.12,eq=saturation=1.25:contrast=1.08"
FPS = 30
def render(k):
    p = plan[k]
    nfr = max(1, round((p["t"] + p["d"]) * FPS) - round(p["t"] * FPS))
    dur = nfr / FPS
    srcdur = dur * p["speed"] + 0.1
    z = 1.0 if k % 3 == 0 else (1.06 if k % 3 == 1 else 1.12)
    vf = ["delogo=x=1178:y=550:w=88:h=66", f"crop=1280:574:0:88", GRADE]
    if p["speed"] < 0.999:
        vf.append(f"setpts=PTS/{p['speed']:.4f}")
    # punch-in zoom on hit: starts zoomed and settles
    vf.append(f"scale=w='trunc(1280*{z}/2)*2':h='trunc(574*{z}/2)*2',crop=1280:574")
    if p["sec"] in ("V3", "CH", "CH2", "V4") or p["burst"]:
        vf.append("rgbashift=rh=-7:bh=7:enable='lt(t,0.12)'")
    vf.append(f"fps={FPS},trim=end_frame={nfr},setpts=PTS-STARTPTS,format=yuv420p")
    cmd = ["ffmpeg", "-v", "error", "-y", "-ss", f"{p['src']:.3f}", "-t", f"{srcdur:.3f}", "-i", SRC,
           "-map", "0:v:0", "-an", "-vf", ",".join(vf), "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
           f"{B}/seg/{k:04d}.mp4"]
    subprocess.run(cmd, check=True, stdin=subprocess.DEVNULL)
    return nfr

from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(4) as ex:
    nfr = list(ex.map(render, range(len(plan))))
print("frames", sum(nfr), "=", sum(nfr) / FPS, "s")
with open(f"{B}/concat.txt", "w") as f:
    for k in range(len(plan)):
        f.write(f"file 'seg/{k:04d}.mp4'\n")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{B}/concat.txt", "-c", "copy", f"{B}/body.mp4"], check=True)
