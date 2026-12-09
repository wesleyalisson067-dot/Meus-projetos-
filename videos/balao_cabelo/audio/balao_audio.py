# Soundtrack of "O mágico de dez reais" (56.0 s): an original circus-party oom-pah in F (tuba, snare, glock, a fife
# melody) that deflates with a sad trombone at the beach, turns into a light explainer groove for the diagrams, a
# lyre for ancient Greece and comes back for the ending; plus synthesized effects on the picture's events (story.ts
# times): rubber squeaks of the rubbing, static crackles, the hair rising, the kids screaming, the balloon on the
# wall, calendar pops, waves, electron blips, springs, drops, feathers, laughs.
# Voice untouched, music ducked under it. Output: ../public/balao_mix.wav (48 kHz stereo) + stems in ./out_balao/.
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
R = rng(600)
F = I.m2f


def fe(n, a, b):
    return fades(np.ones(n), a, b)


W = dict(levantar=2.84, encostar=3.68, tonho=4.76, dez=5.18, luiza=6.98, chamou=7.48, sete=8.7, esfregou=10.04, e=11.9,
         subiram=12.64, atras=13.2, gritaram=14.54, grudou=15.7, parede=16.34, sem=16.88, ganhou=18.12, doze=18.6,
         ate=19.68, praia=20.42, nem=20.96, fio=21.52, sabe=22.04, quando=22.68, esfrega=23.06, negativo=25.94,
         cada=26.88, positivo=27.66, empurra=29.26, afastam=30.36, carga2=31.78, puxa=32.68, correm=33.46, parede2=34.68,
         empurra2=35.32, longe=36.72, gruda=37.44, umido=39.61, leva=39.84, truque=41.14, faziam=43.3, ambar=44.08,
         elektron=45.78, eletricidade=47.5, vovo2=48.72, pediu=49.38, balao5=51.08, fazia2=51.52, trinta=51.78, pe2=53.72)
SHOT = [0, 4.333, 6.5, 8.5, 10.0, 14.1, 15.4, 17.6, 19.6, 22.0, 28.4, 31.7, 34.5, 38.4, 40.9, 44.5, 48.5, DUR]
PARTY = [(0.0, 19.6), (48.5, DUR)]
BEACH = [(19.6, 22.0)]
STUDIO = [(22.0, 40.9)]
GREECE = [(40.9, 48.5)]

# ---------------------------------------------------------------- music
BPM = 120.0
Q = 60 / BPM
BAR = 4 * Q
PROG = [[53, 57, 60], [58, 62, 65], [60, 64, 67, 70], [53, 57, 60]]   # F, Bb, C7, F
ROOTS = [41, 46, 48, 41]
MEL = [  # 4 bars, an original bouncy circus phrase in F: (beat, length, midi)
    (0, .5, 72), (.5, .5, 77), (1, .5, 76), (1.5, .5, 77), (2, 1, 81), (3, .5, 79), (3.5, .5, 77),
    (4, .5, 74), (4.5, .5, 77), (5, .5, 82), (5.5, .5, 81), (6, 1, 79), (7, 1, 77),
    (8, .5, 76), (8.5, .5, 79), (9, .5, 84), (9.5, .5, 82), (10, 1, 81), (11, .5, 79), (11.5, .5, 76),
    (12, .5, 77), (12.5, .5, 81), (13, .5, 79), (13.5, .5, 76), (14, 1, 77), (15, 1, 72),
]
SECTIONS = [(0.0, 4.333, "magic"), (4.333, 19.6, "party"), (19.6, 20.95, "party"), (22.0, 40.9, "explain"),
            (40.9, 48.5, "lyre"), (48.5, 54.4, "party")]
GAPS = [(W["subiram"] - 0.02, W["subiram"] + 0.45), (W["gritaram"] - 0.02, W["gritaram"] + 0.5)]


def music():
    out = np.zeros((2, N))
    for (a, b, mode) in SECTIONS:
        nb = int(np.ceil((b - a) / BAR))
        for k in range(nb):
            t0 = a + k * BAR
            ci = k % 4
            ok = lambda tz, m=0.04: tz < b - m
            if mode == "magic":
                if k == 0:
                    place(out, I.pad([F(65), F(69), F(72), F(77)], b - a + 0.2, 0.14, R, att=0.5, rel=0.4, warm=1800.0), a)
                for i in range(16):   # harp-like arpeggio up and down
                    m = [65, 69, 72, 77, 81, 84, 89, 84][i % 8]
                    tz = t0 + i * Q / 4
                    if ok(tz):
                        place(out, pan(I.pluck(F(m), 0.25, R, 0.6, 0.6), 0.2 - 0.05 * (i % 8)), tz)
                continue
            if mode == "party":
                vel = 0.65 if a > 40 else 0.6
                for bt in range(4):   # oom-pah: tuba on 1 and 3, chords on 2 and 4
                    tz = t0 + bt * Q
                    if not ok(tz):
                        continue
                    if bt % 2 == 0:
                        place(out, pan(I.brass(F(ROOTS[ci] + (7 if bt == 2 else 0) - 12), Q * 0.6, 0.6 * vel, R, "tuba"), -0.1), tz)
                    else:
                        for m in PROG[ci]:
                            place(out, pan(I.brass(F(m), Q * 0.35, 0.18 * vel, R, "stab"), 0.15), tz)
                        place(out, pan(I.snare(0.12 * vel, R, 0.14, 1.3, 0.5), 0.1), tz)
                for e8 in range(8):
                    tz = t0 + e8 * Q / 2
                    if ok(tz, 0.02):
                        place(out, pan(I.triangle((0.08 if e8 % 2 else 0.04) * vel, R, 0.08), 0.35), tz)
                if k % 4 == 0:
                    for (o, L, m) in MEL:
                        tz = t0 + o * Q
                        if ok(tz, 0.1):
                            place(out, pan(I.fife(F(m), L * Q * 0.85, 0.3 * vel, R), 0.05), tz)
                            place(out, pan(I.glock(F(m + 12), 0.08 * vel, R, 0.5), 0.25), tz)
            if mode == "explain":
                vel = 0.45
                for bt, dm in ((0, 0), (1.5, 7), (2, 0), (3, 7)):
                    tz = t0 + bt * Q
                    if ok(tz):
                        place(out, pan(I.pluck(F(ROOTS[ci] + dm), 0.7 * vel, R, 0.35, 0.4), -0.15), tz)
                for e8 in range(8):
                    tz = t0 + e8 * Q / 2
                    if ok(tz, 0.02):
                        place(out, pan(I.brush(0.1 * vel if e8 % 2 else 0.06 * vel, R, 0.15), 0.25), tz)
                notes = (77, 81, 84, 81) if k % 2 == 0 else (76, 79, 82, 79)
                for i, m in enumerate(notes):
                    if ok(t0 + i * Q):
                        place(out, pan(I.glock(F(m), 0.16, R, 0.9), 0.3), t0 + i * Q)
                if k % 2 == 0 and ok(t0, 0.5):
                    place(out, I.pad([F(m) for m in PROG[ci]], min(2 * BAR, b - t0), 0.1, R, att=0.4, rel=0.6), t0)
            if mode == "lyre":   # D dorian lyre arpeggios over a drone
                if k == 0:
                    place(out, I.pad([F(50), F(57), F(62)], b - a + 0.3, 0.12, R, att=0.6, rel=0.6, warm=1200.0), a)
                pat = [62, 65, 69, 71, 69, 65, 62, 60] if k % 2 == 0 else [60, 64, 67, 69, 67, 64, 60, 57]
                for i, m in enumerate(pat):
                    tz = t0 + i * Q / 2
                    if ok(tz):
                        place(out, pan(I.pluck(F(m), 0.4, R, 0.9, 0.35, 0.12), 0.15), tz)
    # stingers
    for i, m in enumerate((77, 81, 84, 89)):                                     # magic sparkle on "levantar"
        place(out, pan(I.glock(F(m), 0.35, R, 1.0), 0.2), W["levantar"] - 0.25 + i * 0.06)
    place(out, pan(I.cymbal(0.25, R, 1.4), 0.2), W["subiram"])                    # TA-DA on the hairs
    for m in (65, 69, 72, 77):
        place(out, pan(I.brass(F(m), 0.4, 0.7, R, "stab"), 0), W["subiram"])
    for i, m in enumerate((58, 57, 56, 55)):                                      # sad trombone at the beach
        place(out, pan(I.brass(F(m), 0.3 if i < 3 else 0.8, 0.55, R, "horn", fall=-1.0 if i == 3 else 0.0), 0.0), W["nem"] + 0.05 + i * 0.32)
    for i, m in enumerate((84, 88, 91, 96)):                                      # ELETRICIDADE
        place(out, pan(I.glock(F(m), 0.4, R, 1.2), 0.2), W["eletricidade"] + i * 0.06)
    endt = 54.5                                                                   # ending button
    for m in (65, 69, 72, 77):
        place(out, pan(I.brass(F(m), 0.45, 0.8, R, "stab"), 0), endt)
    place(out, pan(I.brass(F(41), 0.5, 0.8, R, "tuba"), 0), endt)
    place(out, pan(I.timpani(F(41), 0.8, R, 1.0), 0), endt)
    place(out, pan(I.cymbal(0.4, R, 1.2), 0.3), endt)
    t = np.arange(N) / SR
    gate = np.ones(N)
    for a, b in GAPS:
        gate *= 1 - 0.85 * np.clip((t - a + 0.02) / 0.02, 0, 1) * np.clip((b - t) / 0.05, 0, 1)
    return out * gate[None, :]


# ---------------------------------------------------------------- sfx
def squeak(r, dur=0.12, f0=None):
    """rubber on hair: a short squeaky stick-slip"""
    f0 = f0 or r.uniform(700, 1100)
    t = tt(dur)
    f = f0 * (1 + 0.25 * np.sin(np.pi * t / dur)) * (1 + 0.02 * r.standard_normal(len(t)))
    y = np.sign(np.sin(phase(f))) * 0.3 + np.sin(phase(f * 2)) * 0.3
    return bp(y, 600, 4000, 1) * np.sin(np.pi * t / dur) ** 2


def rub(dur, r, rate=5.2):
    y = np.zeros(ns(dur))
    k = 0.0
    while k < dur - 0.13:
        s = squeak(r, r.uniform(0.08, 0.13)) * r.uniform(0.6, 1.0)
        i = ns(k)
        y[i:i + len(s)] += s[: len(y) - i]
        y[i:i + ns(0.15)] += bp(r.standard_normal(min(ns(0.15), len(y) - i)), 2000, 7000, 1) * 0.08
        k += 1 / rate
    return y


def crackle(dur, r, dens=40):
    n = ns(dur)
    y = np.zeros(n)
    for _ in range(int(dur * dens)):
        i = r.integers(0, n - ns(0.006))
        L = ns(r.uniform(0.001, 0.004))
        y[i:i + L] += hp(r.standard_normal(L), 3000) * np.exp(-np.arange(L) / (L / 3)) * r.uniform(0.3, 1.0)
    return y


def zip_up(r, f0=400, f1=1800, d=0.35):
    t = tt(d)
    f = f0 * (f1 / f0) ** (t / d)
    return np.sin(phase(f)) * np.sin(np.pi * t / d) ** 0.5 * 0.6


def blip(r, f=1200, d=0.08):
    t = tt(d)
    return np.sin(phase(f * (1 + 0.5 * t / d))) * np.exp(-t / 0.03)


def pop(r, a=1.0):
    d = 0.06
    t = tt(d)
    return (lp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.006) + np.sin(phase(r.uniform(500, 800))) * np.exp(-t / 0.015)) * a


def bonk(r, a=1.0):  # balloon against the wall: soft rubber thump with a pitch drop
    d = 0.35
    t = tt(d)
    return (np.sin(phase(220 * (1 + 0.6 * np.exp(-t / 0.02)))) * np.exp(-t / 0.08) + lp(r.standard_normal(len(t)), 600) * np.exp(-t / 0.02) * 0.6) * a


def boing(r, f0=180.0, d=0.9, a=1.0):
    t = tt(d)
    f = f0 * (1 + 0.25 * np.sin(TAU * 11 * t) * np.exp(-t / 0.35))
    return np.sin(phase(f)) * np.exp(-t / 0.3) * a


def drip(r, a=1.0):
    d = 0.12
    t = tt(d)
    f = r.uniform(900, 1500) * (1 + 0.8 * t / d)
    return np.sin(phase(f)) * np.exp(-t / 0.025) * a


def laugh(r, base, dur=1.4):
    n = ns(dur)
    t = np.arange(n) / SR
    rate = r.uniform(5.5, 7.5)
    burst = np.clip(np.sin(TAU * rate * t), 0, 1) ** 1.5
    f0 = base * (1.35 - 0.35 * t / dur) * (1 + 0.08 * np.sin(TAU * rate * t))
    forms = G.vowel_track(n, [(0, "a"), (dur, "a")])
    amp = burst * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)
    return G.vox(f0, forms, amp, r, 1.0, tilt=1.0, breath=0.45)


def scream(r, base, dur=0.9):
    n = ns(dur)
    t = np.arange(n) / SR
    f0 = base * np.interp(t, [0, 0.1, dur * 0.7, dur], [0.9, 1.15, 1.1, 0.85]) * (1 + 0.03 * np.sin(TAU * 7 * t))
    forms = G.vowel_track(n, [(0, "a"), (dur, "A")])
    amp = np.clip(t / 0.04, 0, 1) * np.clip((dur - t) / 0.25, 0, 1)
    return G.vox(f0, forms, amp, r, 1.5, tilt=0.8, breath=0.35, fmax=6500.0)


def waves(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    sw = 0.5 + 0.5 * np.sin(TAU * t / 4.5 - 1.0)
    return bp(r.standard_normal(n), 200, 3000, 2) * (0.25 + 0.75 * sw ** 2)


def gull(r):
    d = 0.5
    n = ns(d)
    t = np.arange(n) / SR
    f0 = 900 * np.interp(t, [0, 0.15, d], [1.0, 1.4, 0.9])
    forms = G.vowel_track(n, [(0, "a"), (d, "u")])
    return G.vox(f0, forms, np.sin(np.pi * t / d), r, 1.7, tilt=0.8, breath=0.3, fmax=7000.0)


def env_box(n, a, b, fade=0.4):
    t = np.arange(n) / SR
    return np.clip((t - a) / fade, 0, 1) * np.clip((b - t) / fade, 0, 1)


def mask(spans, fade=0.2):
    m = np.zeros(N)
    for a, b in spans:
        m = np.maximum(m, env_box(N, a, b, fade))
    return m


def sfx():
    out = np.zeros((2, N))
    r = R
    # ambience: kids' party chatter + birds; beach waves and gulls; studio room tone; Greece cicadas-ish breeze
    party = mask(PARTY)
    kids = sum(G.babble(DUR, r, r.uniform(240, 340), r.uniform(1.15, 1.35), 4.5, 0.6) for _ in range(5))
    place(out, widen(lp(kids, 3500) * party * 0.04, r), 0.0)
    place(out, widen(G.bird_chirps(DUR, r, 0.4, "sparrow") * party * 0.05, r), 0.0)
    beach = mask(BEACH, 0.3)
    place(out, widen(waves(DUR, r) * beach * 0.12, r), 0.0)
    for tm in (19.9, 21.2):
        place(out, pan(gull(r), 0.5) * 0.06, tm)
    place(out, lp(r.standard_normal(N), 300) * mask(STUDIO) * 0.02, 0.0)
    place(out, G.breeze(DUR, r, 0.3) * mask(GREECE)[None, :] * 0.25, 0.0)
    # transitions
    for tm, pk in ((4.25, 0.3), (8.42, 0.25), (19.5, 0.35), (21.95, 0.4), (34.45, 0.3), (38.35, 0.3), (40.8, 0.4), (48.4, 0.35)):
        place(out, widen(G.whoosh(0.55, r, peak=pk), r) * 0.45, tm)
    # hook: the kid's hair rises with a zip and crackles
    place(out, pan(zip_up(r, 300, 1500, 0.5), 0.0) * 0.18, W["levantar"] - 0.4)
    place(out, pan(crackle(0.8, r), 0.0) * 0.25, W["levantar"] - 0.3)
    # the bow, the sign
    place(out, pan(G.clink(r, f0=3000, dur=0.3, bright=1.0), 0.0) * 0.25, W["dez"])
    # grandpa walks up
    for k in range(3):
        place(out, pan(G.stroll_step(r, 0.3), 0.2) * 0.25, W["luiza"] + 0.15 + k * 0.32)
    # rubbing: squeaks, then lift: crackle + zip as the hairs rise and follow
    place(out, pan(rub(W["e"] - W["esfregou"] - 0.1, r), 0.05) * 0.4, W["esfregou"])
    place(out, pan(crackle(1.2, r, 55), 0.0) * 0.3, W["e"])
    place(out, pan(zip_up(r, 350, 1700, 0.55), 0.05) * 0.25, W["subiram"] - 0.45)
    place(out, pan(zip_up(r, 900, 1300, 0.4), 0.3) * 0.12, W["atras"])
    # kids scream
    for i in range(5):
        place(out, pan(scream(r, r.uniform(380, 520), r.uniform(0.7, 1.0)), r.uniform(-0.6, 0.6)) * 0.12, W["gritaram"] - 0.03 + 0.04 * i)
    # the balloon to the wall
    place(out, pan(squeak(r, 0.2, 600), -0.1) * 0.3, W["grudou"])
    place(out, pan(bonk(r), -0.1) * 0.4, W["grudou"] + 0.2)
    for i in range(3):
        place(out, pan(laugh(r, r.uniform(250, 340), 1.0), r.uniform(-0.5, 0.5)) * 0.08, W["sem"] + 0.1 * i)
    # twelve parties: a pop per balloon on the calendar
    for i in range(12):
        place(out, pan(pop(r, 0.5), 0.2) * 0.5, W["ganhou"] - 0.2 + i * (W["doze"] + 0.3 - W["ganhou"]) / 12)
    # the beach: rubbing, then nothing (one limp crackle)
    place(out, pan(rub(W["nem"] - 0.3 - (W["ate"] + 0.1), r), 0.05) * 0.35, W["ate"] + 0.1)
    # diagram: rubbing, electrons blip across, plus signs pop on
    place(out, pan(rub(24.95 - W["quando"] + 0.1, r, 4.5), 0.0) * 0.35, W["quando"] - 0.1)
    for i in range(9):
        place(out, pan(blip(r, 900 + 90 * i), 0.2) * 0.25, W["esfrega"] - 0.2 + i * 0.2 + 0.25)
    for i in range(7):
        place(out, pan(pop(r, 0.4), 0.0) * 0.4, W["cada"] - 0.05 + i * 0.05)
    # like charges push: springy boings; opposite pull: zip toward the balloon
    for i in range(3):
        place(out, pan(boing(r, 260 + 40 * i, 0.6), (i - 1) * 0.4) * 0.15, W["empurra"] + 0.3 * i)
    place(out, pan(zip_up(r, 500, 1600, 0.4), 0.3) * 0.2, W["puxa"] - 0.1)
    place(out, pan(zip_up(r, 700, 1900, 0.35), 0.3) * 0.15, W["correm"])
    # the wall: approach whoosh, charges slide (soft whirr), the balloon sticks
    place(out, widen(G.whoosh(1.2, r, peak=0.2, f_lo=300, f_hi=1500), r) * 0.25, W["parede2"])
    place(out, pan(bp(r.standard_normal(ns(1.4)), 400, 2000, 1) * fe(ns(1.4), 0.3, 0.5) * 0.12, 0.0), W["empurra2"])
    place(out, pan(bonk(r, 1.2), 0.0) * 0.45, W["gruda"])
    # humid air: drops plink and take the electrons away
    for i in range(8):
        place(out, pan(drip(r, 0.6), r.uniform(-0.5, 0.5)) * 0.35, W["umido"] - 0.6 + i * 0.12 + 0.55)
        place(out, pan(blip(r, 1500 - 80 * i, 0.06), r.uniform(-0.5, 0.5)) * 0.12, W["umido"] - 0.6 + i * 0.12 + 0.75)
    # Greece: cloth rubbing (soft swish), feathers lift, amber shimmer
    k = W["truque"]
    while k < 42.85:
        place(out, pan(bp(r.standard_normal(ns(0.18)), 800, 5000, 1) * fe(ns(0.18), 0.05, 0.1) * 0.15, 0.2), k)
        k += 1 / 4.8
    for i in range(3):
        place(out, widen(G.whoosh(0.4, r, peak=0.15, f_lo=1500, f_hi=6000), r) * 0.15, W["faziam"] - 0.1 + i * 0.18)
    for i, m in enumerate((86, 89, 93)):
        place(out, pan(I.glock(F(m), 0.2, r, 1.0), 0.2), W["faziam"] + 0.35 + i * 0.07)
    # ending: grandpa walks with the balloon on his head (little squeaks), kids laugh
    for k2 in range(8):
        place(out, pan(G.stroll_step(r, 0.3), 0.0) * 0.22, 48.7 + k2 * 0.31)
        if k2 % 2 == 0:
            place(out, pan(squeak(r, 0.07, 1300), 0.0) * 0.1, 48.75 + k2 * 0.31)
    for i in range(5):
        place(out, pan(laugh(r, r.uniform(250, 340), r.uniform(1.0, 1.5)), r.uniform(-0.6, 0.6)) * 0.08, 49.2 + r.uniform(0, 1.2))
    place(out, pan(laugh(r, 125, 1.1), 0.0) * 0.12, W["pe2"] + 0.25)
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
    fx = fx * dbg((lv - 7.5) - integrated(fx))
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
    os.makedirs(os.path.join(HERE, "out_balao"), exist_ok=True)
    write_wav(os.path.join(ROOT, "public", "balao_mix.wav"), mix)
    for name, x in (("voice", v2), ("music", m2), ("sfx", f2)):
        write_wav(os.path.join(HERE, "out_balao", f"stem_{name}.wav"), x)
    print("LUFS mix %.1f  voice %.1f  music %.1f  sfx %.1f  TP %.1f" % (integrated(mix), integrated(v2), integrated(m2), integrated(f2), true_peak(mix)))


if __name__ == "__main__":
    main()
