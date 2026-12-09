# Soundtrack of "O beijo errado" (57.5 s): an original score - a church-organ chord and a comic sting for the hook,
# a hurried pizzicato in D minor for the frozen street, a soft organ bed inside the church that stops dead on the
# wrong kiss, a light explainer groove in G for the diagrams, a harp "a year later" and the organ again for the
# ending; plus synthesized effects on the picture's events (story.ts times): wind and crunching snow, panting, the
# heavy door, the hiss of the fog, footsteps on stone, the kiss, the gasp of the guests, vapour blips, the frost
# shimmer, drops, the scattered light, the fridge, the detergent squeeze, the film chime, hearts.
# Voice untouched, music ducked under it. Output: ../public/oculos_mix.wav (48 kHz stereo) + stems in ./out_oculos/.
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, fades, pan, st, place, widen, phase,
                 dbg, integrated, true_peak, read_wav, write_wav, make_ir, convolve_st)
import instruments as I
import sfx_gen as G

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DUR = 1725 / 30
N = ns(DUR)
R = rng(707)
F = I.m2f


def fe(n, a, b):
    return fades(np.ones(n), a, b)


W = dict(beijou=2.02, sogra=2.56, querer=4.0, dois=5.66, correndo=8.16, oculos=8.82, abriu=9.6, gente=11.78, oculos2=13.0,
         brancos=13.84, andou=14.84, escuro=15.94, padre=16.72, pode=17.5, noiva=18.18, beijou2=19.22, lurdes=19.9,
         sabe=20.82, quente=22.16, vapor=23.76, duzentas=25.36, encosta=27.14, gelada=28.06, esfria=29.04, segurar=31.08,
         vapor2=31.62, milhares=32.74, desvia=34.88, mesma=36.52, garrafa=37.24, geladeira=38.26, suar=39.46, ano=40.14,
         lavar=42.16, gota=43.22, detergente=43.66, espalhar=45.72, pelicula=46.24, lisa=47.28, transparente=50.38,
         nunca=51.94, embacaram=52.68, lurdes2=54.12, hoje=55.0, primeira=55.8)
STREET = [(4.7, 9.4)]
CHURCH = [(9.4, 20.67), (24.8, 26.2), (51.5, DUR)]
STUDIO = [(20.67, 24.8), (26.2, 36.2), (44.5, 51.5)]
KITCHEN = [(36.2, 44.5)]

# ---------------------------------------------------------------- music
def organ(notes, dur, vel, r):
    """a soft church organ: pad stack with a gentle tremulant"""
    fs = []
    for m in notes:
        fs += [F(m), F(m + 12)]
    return I.pad(fs, dur, vel, r, att=0.25, rel=0.8, warm=2600.0, detune=3.0, trem=lambda t: 1 - 0.08 * (0.5 + 0.5 * np.sin(TAU * 5.5 * t)))


def music():
    out = np.zeros((2, N))
    r = R
    # hook: organ chord, swelling under the kiss
    place(out, organ([55, 59, 62, 67], 2.4, 0.22, r), 0.0)
    place(out, organ([53, 57, 60, 65], 2.4, 0.2, r), 2.3)
    # comic sting on "sogra": a falling slide-whistle-ish brass fall
    place(out, pan(I.brass(F(70), 0.5, 0.55, r, "horn", fall=-3.0), 0.0), W["sogra"] + 0.05)
    # street: hurried pizzicato in D minor, 132 bpm
    Q = 60 / 132
    t0, t1 = 4.7, 9.4
    pat = [50, 57, 62, 57, 53, 57, 62, 65, 50, 57, 62, 57, 52, 57, 61, 64]
    i = 0
    tz = t0
    while tz < t1 - 0.05:
        m = pat[i % 16]
        place(out, pan(I.pluck(F(m), 0.55, r, 0.35, 0.55), -0.2 + 0.4 * (i % 2)), tz)
        if i % 4 == 0:
            place(out, pan(I.pluck(F(m - 12), 0.6, r, 0.6, 0.3), 0.0), tz)
        if i % 2 == 1:
            place(out, pan(I.brush(0.06, r, 0.12), 0.3), tz)
        i += 1
        tz += Q / 2
    for k, m in enumerate((74, 77, 81)):  # the glasses glint on "óculos"
        place(out, pan(I.glock(F(m), 0.25, r, 1.0), 0.2), W["oculos"] + 0.05 * k)
    # church: soft organ bed from the door to the kiss
    prog = [[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57]]
    tz, k = 9.5, 0
    while tz < W["beijou2"] - 0.1:
        d = min(2.4, W["beijou2"] - 0.05 - tz)
        place(out, organ(prog[k % 4], d + 0.4, 0.13, r), tz)
        tz += 2.4
        k += 1
    # the wrong kiss: a stab and a long comic trombone fall
    for m in (58, 62, 65):
        place(out, pan(I.brass(F(m), 0.25, 0.6, r, "stab"), 0.0), W["beijou2"])
    place(out, pan(I.brass(F(58), 0.9, 0.5, r, "horn", fall=-5.0), 0.0), W["lurdes"] + 0.15)
    place(out, pan(I.cymbal(0.18, r, 1.4), 0.2), W["beijou2"])
    # explainer groove in G (112 bpm) through the diagrams and the kitchen, a harp "a year later"
    Q = 60 / 112
    BAR = 4 * Q
    roots = [43, 40, 36, 38]
    chords = [[67, 71, 74], [64, 67, 71], [60, 64, 67], [62, 66, 69]]
    for (a, b) in ((20.9, 36.2), (36.2, 40.0), (44.5, 51.4)):
        nb = int(np.ceil((b - a) / BAR))
        for k in range(nb):
            t0 = a + k * BAR
            ci = k % 4
            ok = lambda x, m=0.04: x < b - m
            for bt, dm in ((0, 0), (1.5, 7), (2, 0), (3, 7)):
                x = t0 + bt * Q
                if ok(x):
                    place(out, pan(I.pluck(F(roots[ci] + dm), 0.32, r, 0.35, 0.4), -0.15), x)
            for e8 in range(8):
                x = t0 + e8 * Q / 2
                if ok(x, 0.02):
                    place(out, pan(I.brush(0.05 if e8 % 2 else 0.03, r, 0.15), 0.25), x)
            notes = (79, 83, 86, 83) if k % 2 == 0 else (76, 79, 83, 79)
            for i2, m in enumerate(notes):
                if ok(t0 + i2 * Q):
                    place(out, pan(I.glock(F(m), 0.12, r, 0.9), 0.3), t0 + i2 * Q)
            if k % 2 == 0 and ok(t0, 0.5):
                place(out, I.pad([F(m) for m in chords[ci]], min(2 * BAR, b - t0), 0.08, r, att=0.4, rel=0.6), t0)
    for i2, m in enumerate((67, 71, 74, 79, 83, 86, 91, 95)):   # harp glissando up into "no ano seguinte"
        place(out, pan(I.pluck(F(m), 0.4, r, 1.2, 0.7, 0.12), -0.3 + 0.08 * i2), W["ano"] - 0.45 + i2 * 0.05)
    tz = 40.6
    while tz < 44.4:   # gentle harp arpeggio in the kitchen a year later
        for i2, m in enumerate((67, 71, 74, 78)):
            if tz + i2 * Q / 2 < 44.4:
                place(out, pan(I.pluck(F(m), 0.22, r, 0.9, 0.5, 0.12), 0.1), tz + i2 * Q / 2)
        tz += 2 * Q
    for i2, m in enumerate((84, 88, 91, 96)):  # TRANSPARENTE
        place(out, pan(I.glock(F(m), 0.35, r, 1.2), 0.2), W["transparente"] + i2 * 0.06)
    # ending: organ again, then a comic button after "fila"
    place(out, organ([55, 59, 62, 67], 2.3, 0.18, r), 51.55)
    place(out, organ([52, 55, 60, 64], 2.3, 0.16, r), 53.8)
    endt = 56.75
    for m in (67, 71, 74, 79):
        place(out, pan(I.brass(F(m), 0.4, 0.6, r, "stab"), 0), endt)
    place(out, pan(I.timpani(F(43), 0.7, r, 1.0), 0), endt)
    place(out, pan(I.cymbal(0.3, r, 1.0), 0.3), endt)
    t = np.arange(N) / SR
    gate = 1 - 0.85 * np.clip((t - W["brancos"] + 0.02) / 0.02, 0, 1) * np.clip((W["brancos"] + 0.4 - t) / 0.05, 0, 1)
    return out * gate[None, :]


# ---------------------------------------------------------------- sfx
def env_box(n, a, b, fade=0.4):
    t = np.arange(n) / SR
    return np.clip((t - a) / fade, 0, 1) * np.clip((b - t) / fade, 0, 1)


def mask(spans, fade=0.25):
    m = np.zeros(N)
    for a, b in spans:
        m = np.maximum(m, env_box(N, a, b, fade))
    return m


def crunch(r, a=1.0):
    """a footstep in snow: a short crunchy noise burst"""
    d = 0.16
    t = tt(d)
    y = bp(r.standard_normal(len(t)), 900, 6000, 1) * (np.exp(-t / 0.05) * (0.6 + 0.4 * (r.random(len(t)) > 0.7)))
    return y * a


def stone_step(r, a=1.0):
    d = 0.12
    t = tt(d)
    return (lp(r.standard_normal(len(t)), 1800) * np.exp(-t / 0.012) + np.sin(phase(r.uniform(140, 190))) * np.exp(-t / 0.03) * 0.5) * a


def pant(r, a=1.0):
    d = 0.32
    n = ns(d)
    t = np.arange(n) / SR
    return bp(r.standard_normal(n), 600, 3500, 1) * np.sin(np.pi * t / d) ** 2 * a


def door_creak(r, d=1.1):
    return G.creak(d, r, 90, 160, rough=0.18, noise=0.04) * fe(ns(d), 0.05, 0.25)


def fog_hiss(r, d=1.0):
    n = ns(d)
    t = np.arange(n) / SR
    f = 1500 + 4000 * (t / d)
    y = np.zeros(n)
    noise = r.standard_normal(n)
    for lo in (0.6, 1.0):
        y += bp(noise, 800, 9000, 1) * (t / d) ** 1.5 * 0.5
    return y * fe(n, 0.05, 0.12) + np.sin(phase(f)) * 0.04 * (t / d)


def smack(r):
    d = 0.18
    t = tt(d)
    return (bp(r.standard_normal(len(t)), 800, 5000, 1) * np.exp(-t / 0.01) + np.sin(phase(600 * (1 - 0.5 * t / d))) * np.exp(-t / 0.03) * 0.6)


def blip(r, f=1200, d=0.08):
    t = tt(d)
    return np.sin(phase(f * (1 + 0.5 * t / d))) * np.exp(-t / 0.03)


def drip(r, a=1.0, f=None):
    d = 0.12
    t = tt(d)
    f = (f or r.uniform(900, 1500)) * (1 + 0.8 * t / d)
    return np.sin(phase(f)) * np.exp(-t / 0.025) * a


def shimmer(r, d=1.2):
    n = ns(d)
    y = np.zeros(n)
    for _ in range(30):
        i = r.integers(0, n - ns(0.2))
        f = r.uniform(3000, 7000)
        s = np.sin(phase(np.full(ns(0.2), f))) * np.exp(-np.arange(ns(0.2)) / ns(0.05))
        y[i:i + len(s)] += s * r.uniform(0.2, 0.6)
    return y * fe(n, 0.2, 0.4)


def squelch(r):
    d = 0.3
    n = ns(d)
    t = np.arange(n) / SR
    f = 300 * (1 + 1.5 * t / d)
    return (np.sign(np.sin(phase(f))) * 0.3 * bp(r.standard_normal(n), 300, 2500, 1) + np.sin(phase(f * 2)) * 0.2) * np.sin(np.pi * t / d)


def thunk(r):
    d = 0.3
    t = tt(d)
    return lp(r.standard_normal(len(t)), 500) * np.exp(-t / 0.03) + np.sin(phase(90 * (1 + np.exp(-t / 0.02)))) * np.exp(-t / 0.08) * 0.7


def gasp(r, base, dur=0.7):
    n = ns(dur)
    t = np.arange(n) / SR
    f0 = base * np.interp(t, [0, 0.1, dur], [1.0, 1.25, 0.95])
    forms = G.vowel_track(n, [(0, "o"), (dur, "o")])
    amp = np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)
    return G.vox(f0, forms, amp, r, 1.0, tilt=1.0, breath=0.6)


def ding(f, a=1.0):
    t = tt(0.8)
    return (np.sin(phase(np.full(len(t), f))) + 0.4 * np.sin(phase(np.full(len(t), f * 2.76)))) * np.exp(-t / 0.25) * a


def sfx():
    out = np.zeros((2, N))
    r = R
    # ambiences: winter wind outside, a warm murmur inside, studio room tone, kitchen fridge hum
    place(out, G.breeze(DUR, r, 0.8, 0.3, 1400) * mask(STREET)[None, :] * 0.35, 0.0)
    place(out, G.breeze(DUR, r, 0.5, 0.2, 1100) * mask([(0.0, 4.7)])[None, :] * 0.0, 0.0)
    crowd = sum(G.babble(DUR, r, r.uniform(110, 220), r.uniform(0.9, 1.15), 3.5, 0.5) for _ in range(6))
    place(out, widen(lp(crowd, 2500) * mask(CHURCH) * 0.025, r), 0.0)
    place(out, lp(r.standard_normal(N), 300) * mask(STUDIO) * 0.018, 0.0)
    hum = np.sin(TAU * 60 * np.arange(N) / SR) * 0.5 + np.sin(TAU * 120 * np.arange(N) / SR) * 0.3
    place(out, hum * mask(KITCHEN) * 0.012, 0.0)
    # transitions
    for tm, pk in ((4.6, 0.35), (9.35, 0.3), (20.6, 0.4), (24.75, 0.3), (26.15, 0.3), (32.15, 0.3), (36.1, 0.35), (40.0, 0.35), (44.45, 0.35), (48.65, 0.3), (51.45, 0.35), (53.55, 0.3)):
        place(out, widen(G.whoosh(0.55, r, peak=pk), r) * 0.4, tm)
    # hook: the kiss, the guests gasp
    place(out, pan(smack(r), 0.1) * 0.45, W["beijou"] + 0.05)
    for i in range(6):
        place(out, pan(gasp(r, r.uniform(180, 330), r.uniform(0.6, 0.9)), r.uniform(-0.6, 0.6)) * 0.08, W["sogra"] + 0.05 * i)
    # street: running crunch steps, panting, the snow
    tz, k = 4.75, 0
    while tz < 9.35:
        place(out, pan(crunch(r, 0.8), -0.1 + 0.2 * (k % 2)) * 0.35, tz)
        tz += 60 / 132 / 1.0 * 0.62
        k += 1
    for i in range(6):
        place(out, pan(pant(r), 0.0) * 0.12, 4.9 + i * 0.75)
    # the heavy door; the warm murmur swells; the fog hisses in, a comic "pop" on white
    place(out, pan(door_creak(r), 0.0) * 0.35, W["abriu"] - 0.1)
    place(out, pan(thunk(r), 0.0) * 0.3, W["abriu"] + 0.65)
    place(out, pan(fog_hiss(r, W["brancos"] - W["oculos2"] + 0.1), 0.0) * 0.3, W["oculos2"] - 0.1)
    place(out, pan(G.clink(r, f0=2600, dur=0.25, bright=1.0), 0.0) * 0.25, W["brancos"])
    # down the aisle: unsure stone steps, a knock against a pew
    for k in range(6):
        place(out, pan(stone_step(r, 0.8), 0.1) * 0.3, 14.65 + k * 0.33)
    place(out, pan(thunk(r), 0.4) * 0.25, 15.75)
    # the wrong kiss
    place(out, pan(smack(r), 0.1) * 0.5, W["beijou2"] + 0.05)
    for i in range(8):
        place(out, pan(gasp(r, r.uniform(170, 330), r.uniform(0.7, 1.0)), r.uniform(-0.7, 0.7)) * 0.09, W["beijou2"] + 0.2 + 0.05 * i)
    for i in range(3):
        place(out, pan(ding(F(84 + 4 * i), 0.5), 0.3) * 0.12, W["beijou2"] + 0.25 + i * 0.25)
    # diagram 1: vapour molecules bubble around (soft blips)
    for i in range(18):
        place(out, pan(blip(r, r.uniform(700, 1400), 0.06), r.uniform(-0.5, 0.3)) * 0.08, 21.0 + i * 0.2 + r.uniform(0, 0.1))
    # 200 people breathing out
    for i in range(10):
        place(out, pan(bp(r.standard_normal(ns(0.5)), 300, 2000, 1) * fe(ns(0.5), 0.15, 0.3), r.uniform(-0.6, 0.6)) * 0.06, 24.85 + r.uniform(0, 1.2))
    # diagram 2: the drift, the frost shimmer on "gelada", the slow-down, the drops land
    place(out, widen(G.whoosh(1.4, r, peak=0.2, f_lo=300, f_hi=1500), r) * 0.2, W["encosta"] - 0.4)
    place(out, widen(shimmer(r, 1.4), r) * 0.25, W["gelada"] - 0.1)
    for i in range(22):
        place(out, pan(drip(r, 0.6), r.uniform(-0.3, 0.1)) * 0.25, W["segurar"] - 0.55 + r.uniform(0, 1.2))
    # face-on lens: many little drops, then the light scatters (glassy pings in every direction)
    for i in range(16):
        place(out, pan(drip(r, 0.5, r.uniform(1200, 2200)), r.uniform(-0.6, 0.6)) * 0.15, W["milhares"] - 0.3 + r.uniform(0, 1.2))
    for i in range(9):
        place(out, pan(ding(r.uniform(2500, 4200), 0.4), r.uniform(-0.8, 0.8)) * 0.1, W["desvia"] - 0.1 + i * 0.07)
    # the bottle out of the fridge: door thunk, glass on the table, a hiss of cold, drips
    place(out, pan(thunk(r), -0.3) * 0.25, 36.35)
    place(out, pan(G.clink(r, f0=1700, dur=0.3, bright=0.8), 0.1) * 0.25, W["garrafa"])
    place(out, pan(bp(r.standard_normal(ns(1.2)), 2000, 8000, 1) * fe(ns(1.2), 0.3, 0.6), 0.1) * 0.05, W["geladeira"])
    for i in range(5):
        place(out, pan(drip(r, 0.5), 0.1) * 0.2, W["suar"] - 0.2 + i * 0.22)
    # the detergent: tap water, squeeze, the drop lands, sparkle
    place(out, pan(bp(r.standard_normal(ns(1.4)), 500, 5000, 1) * fe(ns(1.4), 0.2, 0.4), -0.1) * 0.08, W["lavar"] - 0.2)
    place(out, pan(squelch(r), 0.15) * 0.25, W["gota"] - 0.35)
    place(out, pan(drip(r, 0.9, 900), 0.1) * 0.35, W["gota"] + 0.1)
    for i, m in enumerate((88, 91, 95)):
        place(out, pan(I.glock(F(m), 0.18, r, 1.0), 0.2), W["detergente"] + 0.05 + i * 0.07)
    # the film: drops melt into one smooth sheet (a soft liquid swoosh), rays reach the eye
    place(out, widen(G.whoosh(1.0, r, peak=0.4, f_lo=500, f_hi=2500), r) * 0.25, W["espalhar"] - 0.2)
    for i in range(4):
        place(out, pan(ding(F(79 + 3 * i), 0.4), 0.2) * 0.1, W["lisa"] + i * 0.12)
    # ending: steps in, the door, Lurdes' hearts
    place(out, pan(door_creak(r, 0.8), 0.0) * 0.2, 51.45)
    for k in range(4):
        place(out, pan(stone_step(r, 0.7), 0.0) * 0.22, 51.6 + k * 0.34)
    for i in range(3):
        place(out, pan(ding(F(88 + 3 * i), 0.5), 0.0) * 0.12, W["hoje"] + i * 0.4)
    return out


def movavg(x, k):
    from scipy.ndimage import uniform_filter1d
    return uniform_filter1d(np.asarray(x, float), max(1, int(k)), mode="nearest")


def main():
    v = st(read_wav(os.path.join(ROOT, "voice", "voice.wav"))[0])
    v = v[:, :N] if v.shape[1] >= N else np.pad(v, ((0, 0), (0, N - v.shape[1])))
    mus = music()
    fx = sfx()
    ir = make_ir(0.9, 7)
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
    os.makedirs(os.path.join(HERE, "out_oculos"), exist_ok=True)
    write_wav(os.path.join(ROOT, "public", "oculos_mix.wav"), mix)
    for name, x in (("voice", v2), ("music", m2), ("sfx", f2)):
        write_wav(os.path.join(HERE, "out_oculos", f"stem_{name}.wav"), x)
    print("LUFS mix %.1f  voice %.1f  music %.1f  sfx %.1f  TP %.1f" % (integrated(mix), integrated(v2), integrated(m2), integrated(f2), true_peak(mix)))


if __name__ == "__main__":
    main()
