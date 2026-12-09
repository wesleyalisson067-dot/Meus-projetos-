# Soundtrack of "O copo mais grosso da cidade" (56.0 s): an original light choro (flute, cavaquinho strums, 7-string
# style bass, pandeiro brushes) that follows the story sections and stops dead on the cracks, plus synthesized sound
# effects on the picture's events (story.ts times), the voice untouched, music ducked under the voice.
# Output: ../public/copo_mix.wav (48 kHz stereo) + stems in ./out_copo/.
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, smooth_noise, fades, modal, pan, st, place, widen, phase,
                 dbg, integrated, true_peak, read_wav, write_wav, make_ir, convolve_st)
import instruments as I
import sfx_gen as G

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DUR = 1680 / 30
N = ns(DUR)
R = rng(1958)
F = I.m2f

# word / event times (s), from voice/words.json and story.ts
W = dict(quebrar=2.56, crack0=2.42, inqueb=9.94, drop=11.15, hit=11.5, chutar=12.26, outro=12.9, copinho=15.3, cidade=16.62,
         riu=17.62, inaug=18.42, noventa=20.62, crec1=22.4, crec2=23.5, crec3=24.62, e=25.14, nenhum=26.36, sabe=27.02,
         esquenta=30.14, cresce=31.68, fora=32.5, esticada=33.88, feito=34.6, agachar=36.44, rasga=37.04, uns=38.46,
         abre=41.54, no=42.28, atravessa=43.5, segundos=44.44, no2=46.76, minuto=48.14, dona2=48.7, comprados=51.46,
         os=52.8, peso=54.12, porta=54.46)
CRECS = [W["crec1"], W["crec2"], W["crec3"]]
TOWN = [(3.0, 27.0), (34.57, 38.4), (48.67, DUR)]   # street shots (ambience)

# ---------------------------------------------------------------- music
BPM = 104.0
Q = 60 / BPM
BAR = 4 * Q
PROG = [[55, 59, 62, 67], [52, 56, 59, 62], [57, 60, 64, 69], [50, 54, 57, 60]]  # G, E7, Am, D7 (voicings)
BASS = [[43, 47, 50, 47], [40, 44, 47, 44], [45, 48, 52, 48], [38, 42, 45, 42]]
MEL = [  # 4 bars, (beat, length, midi): an original choro phrase in G
    (0, .5, 74), (.5, .25, 76), (.75, .25, 74), (1, .5, 71), (1.5, .5, 67), (2, .5, 69), (2.5, .5, 71), (3, 1, 74),
    (4, .5, 76), (4.5, .25, 77), (4.75, .25, 76), (5, .5, 73), (5.5, .5, 68), (6, .5, 71), (6.5, .5, 74), (7, 1, 76),
    (8, .5, 72), (8.5, .5, 76), (9, .5, 81), (9.5, .5, 79), (10, .5, 77), (10.5, .5, 76), (11, 1, 72),
    (12, .5, 74), (12.5, .5, 72), (13, .5, 71), (13.5, .5, 69), (14, .5, 66), (14.5, .5, 69), (15, 1, 67),
]
SECTIONS = [(0.0, W["crack0"], "intro"), (3.05, 12.84, "theme"), (12.84, 18.42, "light"), (18.42, 21.5, "party"),
            (25.1, 27.0, "whistle"), (27.0, 48.6, "think"), (48.6, 54.85, "theme")]
STRUM = [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1]  # cavaquinho 16ths


def music():
    out = np.zeros((2, N))
    for (a, b, mode) in SECTIONS:
        nb = int(np.ceil((b - a) / BAR))
        vel = {"intro": 0.5, "theme": 0.8, "light": 0.55, "party": 0.95, "whistle": 0.45, "think": 0.45}[mode]
        for k in range(nb):
            t0 = a + k * BAR
            ci = k % 4
            # bass: root, fifth, walk
            for bt, m in zip((0, 1, 2, 3), BASS[ci]):
                tz = t0 + bt * Q
                if tz < b - 0.05 and (mode != "whistle" or bt % 2 == 0):
                    place(out, pan(I.pluck(F(m), 0.7 * vel, R, 0.5, 0.35), -0.15), tz)
            if mode in ("think",) and k % 2 == 1:
                place(out, pan(I.pluck(F(BASS[ci][0] + 12), 0.4 * vel, R, 0.3, 0.4), -0.1), t0 + 3.5 * Q)
            # cavaquinho strums (bright, short), off in whistle / think except light ticks
            if mode in ("intro", "theme", "light", "party"):
                for s16, on in enumerate(STRUM):
                    tz = t0 + s16 * Q / 4
                    if on and tz < b - 0.03:
                        acc = 1.0 if s16 % 4 == 0 else 0.7
                        for i, m in enumerate(PROG[ci]):
                            place(out, pan(I.pluck(F(m + 12), 0.16 * vel * acc, R, 0.16, 0.85), 0.35), tz + i * 0.004)
            # pandeiro: brush 16ths with accents + soft low thump on 1 and 3
            if mode in ("theme", "party", "light", "think"):
                for s16 in range(16):
                    tz = t0 + s16 * Q / 4
                    if tz < b - 0.03:
                        place(out, pan(I.brush(0.18 * vel * (1.0 if s16 % 4 == 2 else 0.55), R, 0.12), 0.2), tz)
                for bt in (0, 2):
                    if t0 + bt * Q < b - 0.05:
                        place(out, pan(I.timpani(F(43), 0.25 * vel, R, 0.35), 0.0), t0 + bt * Q)
            # melody
            if mode in ("theme", "party") and k % 4 == 0:
                for (o, L, m) in MEL:
                    tz = t0 + o * Q
                    if tz < b - 0.1:
                        place(out, pan(I.fife(F(m), L * Q * 0.92, 0.42 * vel, R), 0.1), tz)
                        if mode == "party":
                            place(out, pan(I.brass(F(m - 12), L * Q * 0.9, 0.3, R, "horn"), -0.25), tz)
            if mode == "light" and k % 2 == 0:  # clarinet-ish low answer on fife, softer
                for (o, L, m) in MEL[:8]:
                    tz = t0 + o * Q
                    if tz < b - 0.1:
                        place(out, pan(I.fife(F(m - 12), L * Q * 0.9, 0.3, R), 0.1), tz)
            if mode == "whistle":  # Tonico whistles the theme, high and carefree
                for (o, L, m) in MEL[:8]:
                    tz = t0 + o * Q
                    if tz < b - 0.1:
                        place(out, pan(I.fife(F(m + 12), L * Q * 0.85, 0.32, R), 0.3), tz)
            if mode == "think":  # pizzicato + glock question/answer
                notes = (79, 76, 74, 71) if k % 2 else (74, 76, 79, 83)
                for i, m in enumerate(notes):
                    place(out, pan(I.glock(F(m), 0.3, R, 1.0), 0.3), t0 + i * Q)
    # stingers
    for i, m in enumerate((56, 55, 54)):  # one heavier stab per crec, a semitone lower each time
        place(out, pan(I.brass(F(m), 0.3, 0.8, R, "stab") + I.brass(F(m + 6), 0.3, 0.7, R, "stab"), 0), CRECS[i] - 0.01)
    place(out, pan(I.vibes(F(80), 0.5, R, 1.4) + I.vibes(F(81), 0.4, R, 1.4), 0), W["crack0"])
    for i, m in enumerate((79, 83, 86, 91)):  # ta-da: none cracked
        place(out, pan(I.glock(F(m), 0.5, R, 1.2), 0.2), W["nenhum"] + i * 0.06)
    for i, m in enumerate((55, 54, 53, 50)):  # comic trombone on the rip
        place(out, pan(I.brass(F(m), 0.18 if i < 3 else 0.6, 0.6, R, "horn", fall=-0.8 if i == 3 else 0.0), 0.1), W["rasga"] + 0.12 + i * 0.16)
    place(out, pan(I.brass(F(50), 0.45, 0.9, R, "stab") + I.brass(F(56), 0.45, 0.8, R, "stab"), 0), W["abre"] - 0.01)
    place(out, pan(I.glock(F(88), 0.6, R, 1.2) + I.glock(F(95), 0.4, R, 1.2), 0.2), W["segundos"])
    # ending button: G6 chord + cymbal
    endt = 54.92
    place(out, pan(I.brass(F(55), 0.5, 0.9, R, "stab") + I.brass(F(59), 0.5, 0.8, R, "stab") + I.brass(F(64), 0.5, 0.8, R, "stab"), 0), endt)
    place(out, pan(I.pluck(F(43), 0.9, R, 1.0, 0.4), 0), endt)
    place(out, pan(I.cymbal(0.4, R, 1.0), 0.3), endt)
    return out


# ---------------------------------------------------------------- sfx
def pour(dur, r, f0=600, f1=1500):
    t = tt(dur)
    nz = r.standard_normal(len(t))
    y = bp(nz, 300, 3500, 2) * (0.6 + 0.4 * np.abs(np.sin(TAU * 15 * t + 2 * smooth_noise(len(t), r, 4))))
    f = f0 + (f1 - f0) * t / dur
    res = np.sin(phase(f)) * bp(nz, 100, 600, 1) * 2.5
    env = np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.08, 0, 1)
    return (y * 0.5 + res * 0.3) * env


def glass_crack(r, big=1.0):
    d = 0.6
    y = np.zeros(ns(d))
    t = tt(0.006)
    y[: len(t)] += hp(r.standard_normal(len(t)), 3000) * 1.6 * big
    for k in range(int(6 + 6 * big)):  # crackle: tiny ticks spreading
        tm = r.uniform(0.005, 0.22 + 0.12 * big)
        L = ns(0.004)
        i = ns(tm)
        if i + L < len(y):
            y[i:i + L] += hp(r.standard_normal(L), 2500) * np.exp(-np.arange(L) / (L / 4)) * r.uniform(0.3, 1.0)
    ring = modal(d, [(2870 * r.uniform(0.97, 1.03), 0.5, 0.08), (4630, 0.35, 0.05), (7140, 0.25, 0.03), (1650, 0.3 * big, 0.06)], r)
    y += ring * 0.5
    th = tt(0.25)
    y[: len(th)] += np.sin(phase(140 * (1 + np.exp(-th / 0.01)))) * np.exp(-th / 0.04) * 0.7 * big
    return fades(y, 0.0, 0.05)


def bonk(r, a=1.0):
    d = 0.5
    t = tt(d)
    y = modal(d, [(980, 0.6, 0.06), (2240, 0.4, 0.04), (3510, 0.25, 0.025)], r)
    y += np.sin(phase(110 * (1 + 0.5 * np.exp(-t / 0.01)))) * np.exp(-t / 0.05) * 0.8
    y += lp(r.standard_normal(len(t)), 2000) * np.exp(-t / 0.01) * 0.5
    return y * a


def scrape(dur, r):
    t = tt(dur)
    y = bp(r.standard_normal(len(t)), 1500, 6000, 2) * (0.5 + 0.5 * np.abs(smooth_noise(len(t), r, 40)))
    env = np.exp(-t / (dur * 0.45)) * np.clip(t / 0.02, 0, 1)
    rumble = modal(dur, [(760, 0.3, 0.3), (1810, 0.2, 0.2)], r) * 0.2
    return (y + rumble * np.sin(TAU * 9 * t)) * env * 0.6


def laugh(r, base, dur=1.6):
    n = ns(dur)
    t = np.arange(n) / SR
    rate = r.uniform(5.5, 7.5)
    burst = np.clip(np.sin(TAU * rate * t), 0, 1) ** 1.5
    f0 = base * (1.35 - 0.35 * t / dur) * (1 + 0.08 * np.sin(TAU * rate * t))
    forms = G.vowel_track(n, [(0, "a"), (dur, "a")])
    amp = burst * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)
    y = G.vox(f0, forms, amp, r, 1.0, tilt=1.0, breath=0.45)
    return y


def rip(r, dur=0.45):
    n = ns(dur)
    y = np.zeros(n)
    tm = 0.0
    while tm < dur - 0.01:
        L = ns(r.uniform(0.003, 0.012))
        i = ns(tm)
        if i + L < n:
            y[i:i + L] += bp(r.standard_normal(L), 900, 6000, 1) * r.uniform(0.4, 1.0)
        tm += r.uniform(0.004, 0.018) * (1 + 2 * tm / dur)
    t = tt(dur)
    return y * np.exp(-t / (dur * 0.6)) + 0.2 * bp(r.standard_normal(n), 1500, 5000, 1) * np.exp(-t / 0.08)


def rise(dur, r, f0, f1, trem=6.0):
    t = tt(dur)
    f = f0 * (f1 / f0) ** (t / dur)
    y = np.sin(phase(f)) + 0.4 * np.sin(phase(2 * f))
    return y * (0.75 + 0.25 * np.sin(TAU * trem * t)) * np.clip(t / 0.15, 0, 1) * np.clip((dur - t) / 0.15, 0, 1) * 0.3


def ticks(t0, t1, r):
    out = []
    k = 0
    tm = t0
    while tm < t1:
        L = ns(0.03)
        tl = np.arange(L) / SR
        f = 3200 if k % 2 == 0 else 2400
        out.append((tm, np.sin(TAU * f * tl) * np.exp(-tl / 0.004) + hp(r.standard_normal(L), 3000) * np.exp(-tl / 0.002) * 0.5))
        tm += 0.5
        k += 1
    return out


def kaching(r):
    d = 1.3
    y = np.zeros(ns(d))
    for i in range(6):  # coin rattle
        c = modal(0.2, [(r.uniform(3500, 5200), 0.4, 0.04), (r.uniform(6000, 8000), 0.2, 0.02)], r)
        k = ns(0.02 * i + r.uniform(0, 0.01))
        y[k:k + len(c)] += c[: len(y) - k] * r.uniform(0.4, 1.0)
    for f, a in ((F(96), 0.8), (F(100), 0.7)):
        g = I.glock(f, a, r, 1.1)
        k = ns(0.1)
        y[k:k + len(g)] += g[: len(y) - k]
    return y


def env_box(n, a, b, fade=0.4):
    t = np.arange(n) / SR
    return np.clip((t - a) / fade, 0, 1) * np.clip((b - t) / fade, 0, 1)


def sfx():
    out = np.zeros((2, N))
    r = R
    # ambience: street (breeze, sparrows, far murmur) only in the town shots; soft room tone in the diagram studio
    town = np.zeros(N)
    for a, b in TOWN:
        town = np.maximum(town, env_box(N, a, b, 0.3))
    amb = G.breeze(DUR, r, 0.35) * town[None, :] * 0.35
    birds = G.bird_chirps(DUR, r, 0.6, "sparrow") * town * 0.12
    mur = sum(G.babble(DUR, r, r.uniform(110, 210), r.uniform(0.9, 1.2), 3.8, 0.6) for _ in range(4)) * town * 0.06
    place(out, amb + widen(birds, r) + widen(lp(mur, 2500), r), 0.0)
    room = lp(r.standard_normal(N), 400) * (1 - town) * 0.02
    place(out, room, 0.0)
    # hook: pour, steam, crack
    place(out, pan(pour(1.35, r, 500, 1300), 0.0) * 0.5, 0.33)
    place(out, pan(glass_crack(r, 0.9), 0.0), W["crack0"] - 0.005)
    place(out, pan(hp(r.standard_normal(ns(1.2)), 3000) * np.exp(-tt(1.2) / 0.5) * 0.05, 0.0), W["crack0"] + 0.25)  # trickle
    # flash + whoosh into 1958
    place(out, widen(G.whoosh(0.7, r, peak=0.45), r) * 0.6, 2.75)
    place(out, pan(I.glock(F(96), 0.4, r, 0.8), 0.2), 3.04)
    # unbreakable: drop (whoosh), bonk + small bounce, kick + scrape
    place(out, widen(G.whoosh(0.35, r, peak=0.3, f_lo=600, f_hi=2600), r) * 0.35, W["drop"])
    place(out, pan(bonk(r, 1.0), -0.1), W["hit"])
    place(out, pan(bonk(r, 0.45), -0.1), W["hit"] + 0.22)
    place(out, pan(bonk(r, 0.25), -0.1), W["hit"] + 0.34)
    place(out, pan(lp(r.standard_normal(ns(0.05)), 900) * np.exp(-tt(0.05) / 0.012), -0.2) * 0.8, W["chutar"] - 0.02)  # kick
    place(out, pan(scrape(1.0, r), 0.3), W["chutar"])
    # whip pan to Tonico, his pour
    place(out, widen(G.whoosh(0.45, r, peak=0.25, f_lo=500, f_hi=3000), r) * 0.6, 12.82)
    place(out, pan(pour(0.5, r, 900, 1800), 0.1) * 0.4, W["copinho"] - 0.2)
    # the town laughs
    for i in range(6):
        place(out, pan(laugh(r, r.uniform(140, 260), r.uniform(1.3, 1.9)), r.uniform(-0.7, 0.7)) * 0.22, 16.5 + r.uniform(0, 0.4))
    # inauguration: small cheer + clapping, then the bubbling pot
    env = np.clip((tt(2.6) - 0.1) / 0.3, 0, 1) * np.clip((2.6 - tt(2.6)) / 0.6, 0, 1)
    place(out, G.applause(2.6, r, 16, env) * 0.35, W["inaug"] - 0.1)
    for i in range(3):
        place(out, pan(G.hurrah(r, r.uniform(120, 200), r.uniform(0.9, 1.2)), r.uniform(-0.6, 0.6)) * 0.25, 18.5 + i * 0.35)
    bub = G.bubbles(1.7, r, 30, 200, 900) * np.clip(tt(1.7) / 0.2, 0, 1) * np.clip((1.7 - tt(1.7)) / 0.2, 0, 1)
    place(out, pan(bub * 0.5, 0.0), 19.95)
    place(out, pan(hp(r.standard_normal(ns(1.6)), 2500) * 0.06 * np.clip(tt(1.6) / 0.3, 0, 1), 0.0), 20.0)
    # crec x3: pour then crack (bigger each time), trickle
    for i, tc in enumerate(CRECS):
        place(out, pan(pour(0.42, r, 600, 1400), 0.0) * 0.45, tc - 0.5)
        place(out, pan(glass_crack(r, 0.8 + 0.3 * i), 0.0), tc - 0.005)
        place(out, pan(hp(r.standard_normal(ns(0.9)), 3000) * np.exp(-tt(0.9) / 0.4) * 0.04, 0.0), tc + 0.2)
    # cut back to the diagram: whoosh + soft ding
    place(out, widen(G.whoosh(0.6, r, peak=0.35), r) * 0.5, W["sabe"] - 0.3)
    # heat goes in, inner grows (warm rising tone), outer stretched (rubbery creak)
    place(out, pan(rise(1.7, r, 180, 260), 0.0) * 0.5, W["esquenta"])
    place(out, pan(G.creak(0.8, r, 90, 150, scale=2.0), 0.1) * 0.35, W["cresce"])
    place(out, pan(G.creak(1.3, r, 150, 230, scale=3.0), 0.2) * 0.3, W["fora"] + 0.1)
    # trousers: cloth strain then RIP
    place(out, widen(G.whoosh(0.5, r, peak=0.3), r) * 0.45, W["feito"] - 0.25)
    place(out, pan(G.creak(0.5, r, 120, 200, scale=2.6), -0.2) * 0.3, W["agachar"])
    place(out, pan(rip(r), -0.2) * 0.9, W["rasga"] - 0.01)
    # 40 degrees: tension, the outer face opens
    place(out, widen(G.whoosh(0.5, r, peak=0.3), r) * 0.45, W["uns"] - 0.2)
    place(out, pan(rise(2.6, r, 220, 440, 9.0), 0.0) * 0.4, W["uns"] + 0.4)
    place(out, pan(glass_crack(r, 1.4), 0.0), W["abre"] - 0.005)
    # thin heats fast (quick rise), thick slowly (slow rise + clock)
    place(out, pan(rise(1.0, r, 260, 620, 10.0), -0.2) * 0.4, W["atravessa"])
    place(out, pan(rise(1.7, r, 160, 210, 4.0), 0.2) * 0.4, W["no2"])
    for tm, x in ticks(W["no2"], 48.6, r):
        place(out, pan(x * 0.25, 0.25), tm)
    # back at the shop, the money, the door
    place(out, widen(G.whoosh(0.6, r, peak=0.35), r) * 0.5, W["dona2"] - 0.3)
    place(out, pan(kaching(r), 0.2) * 0.7, W["comprados"])
    place(out, pan(G.creak(0.9, r, 70, 110, scale=0.8), 0.3) * 0.4, W["os"] + 0.05)
    place(out, pan(bonk(r, 0.6), 0.1), W["peso"])
    return out


def movavg(x, k):
    from scipy.ndimage import uniform_filter1d
    return uniform_filter1d(np.asarray(x, float), max(1, int(k)), mode="nearest")


def main():
    v = st(read_wav(os.path.join(ROOT, "voice", "voice.wav"))[0])
    v = v[:, :N] if v.shape[1] >= N else np.pad(v, ((0, 0), (0, N - v.shape[1])))
    mus = music()
    fx = sfx()
    ir = make_ir(0.6, 7)
    mus = convolve_st(mus, ir)[:, :N] * 0.8 + mus * 0.65
    env = movavg(np.abs(v[0]), ns(0.12))
    talk = np.clip(env / (np.percentile(env, 90) + 1e-9), 0, 1)
    duck = 1 - 0.55 * movavg(talk, ns(0.25))
    mus = mus * duck[None, :]
    lv = integrated(v)
    mus = mus * dbg((lv - 10.0) - integrated(mus))
    fx = fx * dbg((lv - 8.0) - integrated(fx))
    mix = v + mus + fx
    g = dbg(-14.0 - integrated(mix))
    mix, v2, m2, f2 = mix * g, v * g, mus * g, fx * g
    from scipy.ndimage import minimum_filter1d
    ceil = dbg(-2.2)
    for _ in range(8):
        pk = np.abs(mix).max(axis=0)
        need = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
        need = minimum_filter1d(need, ns(0.005) * 2 + 1)
        gr = np.minimum(movavg(need, ns(0.005)), need)
        mix = mix * gr[None, :]
        if true_peak(mix) <= -1.0:
            break
    os.makedirs(os.path.join(HERE, "out_copo"), exist_ok=True)
    write_wav(os.path.join(ROOT, "public", "copo_mix.wav"), mix)
    for name, x in (("voice", v2), ("music", m2), ("sfx", f2)):
        write_wav(os.path.join(HERE, "out_copo", f"stem_{name}.wav"), x)
    print("LUFS mix %.1f  voice %.1f  music %.1f  sfx %.1f  TP %.1f" % (integrated(mix), integrated(v2), integrated(m2), integrated(f2), true_peak(mix)))


if __name__ == "__main__":
    main()
