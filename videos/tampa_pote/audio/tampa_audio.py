# Soundtrack of "O pote da dona Zuleica" (55 s): an original score - a light kitchen theme in F (pizzicato, glock,
# brushes), comic tuba strain notes and trombone "wah-wah" stings on each "Nada.", a sweet little woodwind figure
# for grandma, a sparkle when the lid opens, a light explainer groove in G with vibes for the diagrams, and a bouncy
# gym groove with a comic button at the end; plus synthesized effects on the picture's events (story.ts times):
# grunts, the lid squeaking, the cloth, the fridge, grandma's steps, the spoon on the glass, the hiss, the pop,
# molecules, the whoosh up the air column, the 20 kg thud, the air rushing in, the plop, the tap, the dumbbells.
# Voice untouched, music ducked under it. Output: ../public/tampa_mix.wav (48 kHz stereo) + stems in ./out_tampa/.
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, fades, pan, st, place, widen, phase,
                 dbg, integrated, true_peak, read_wav, write_wav, make_ir, convolve_st)
import instruments as I
import sfx_gen as G

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DUR = 1650 / 30
N = ns(DUR)
R = rng(909)
F = I.m2f

W = dict(ninguem=1.70, palmito=2.92, robson=3.96, academia=5.52, dia=6.10, girou=6.98, careta=7.56, vermelho=8.34,
         enrolou=9.04, nada=10.44, tentou=11.08, porta=11.92, nada2=13.32, ai=14.08, oitenta=14.64, pegou=16.30,
         enfiou=17.28, beirada=17.64, tsss=19.58, abriu=20.64, dois=21.12, dedos=21.42, sabe=22.26, quente=24.60,
         esfriou=25.64, encolheu=26.80, fraco=27.66, mas=28.16, empurrando=29.82, peso=30.88, cima=32.28, vinte=34.98,
         colher2=37.58, frestinha=38.20, entra=39.08, iguais=40.86, tampa3=41.70, livre=42.26, plop=44.18,
         agua=45.02, metal=46.88, dilata=47.62, robson2=49.22, mas2=51.96, colher3=52.94, bolso=53.48)
KITCHEN = [(0.0, 22.27), (44.87, 46.75)]
STUDIO = [(22.27, 44.87), (46.75, 48.93)]
GYM = [(48.93, DUR)]


def fe(n, a, b):
    return fades(np.ones(n), a, b)


def env_box(n, a, b, fade=0.4):
    t = np.arange(n) / SR
    return np.clip((t - a) / fade, 0, 1) * np.clip((b - t) / fade, 0, 1)


def mask(spans, fade=0.25):
    m = np.zeros(N)
    for a, b in spans:
        m = np.maximum(m, env_box(N, a, b, fade))
    return m


# ---------------------------------------------------------------- music
def kitchen_theme(out, r, a, b, vel=1.0):
    """light F-major pizzicato + glock, 120 bpm"""
    Q = 60 / 120
    bass = [41, 48, 46, 48, 41, 48, 43, 48]
    mel = [77, 81, 84, 81, 82, 79, 76, 79, 77, 81, 84, 89, 88, 84, 79, 84]
    i, tz = 0, a
    while tz < b - 0.05:
        if i % 2 == 0:
            place(out, pan(I.pluck(F(bass[(i // 2) % 8]), 0.5 * vel, r, 0.4, 0.3), -0.1), tz)
        if i % 2 == 0 or i % 4 == 3:
            place(out, pan(I.pluck(F(mel[i % 16]), 0.3 * vel, r, 0.3, 0.6), 0.2), tz)
        if i % 4 == 0:
            place(out, pan(I.glock(F(mel[i % 16] + 12), 0.1 * vel, r, 0.8), 0.3), tz)
        place(out, pan(I.brush(0.05 if i % 2 else 0.03, r, 0.12), 0.25), tz)
        i += 1
        tz += Q / 2


def wahwah(out, r, t0):
    """the sad trombone 'wah-wah' on 'Nada.'"""
    for k, m in enumerate((58, 57)):
        place(out, pan(I.brass(F(m), 0.28 if k == 0 else 0.55, 0.5, r, "horn", fall=-1.5 if k else 0.0), 0.0), t0 + 0.3 * k)


def gym_groove(out, r, a, b):
    Q = 60 / 128
    i, tz = 0, a
    roots = [41, 41, 44, 46]
    while tz < b - 0.05:
        if i % 2 == 0:
            place(out, pan(I.timpani(F(29), 0.35, r, 0.3), 0.0), tz)
            place(out, pan(I.pluck(F(roots[(i // 8) % 4]), 0.55, r, 0.35, 0.3), -0.1), tz)
        else:
            place(out, pan(I.snare(0.18, r, 0.12), 0.1), tz) if i % 4 == 3 else None
        place(out, pan(I.brush(0.04, r, 0.08), 0.3), tz)
        if i % 8 == 4:
            for m in (65, 69, 72):
                place(out, pan(I.brass(F(m + roots[(i // 8) % 4] - 41), 0.18, 0.35, r, "stab"), 0.0), tz)
        i += 1
        tz += Q / 2


def explainer(out, r, a, b, vibes=False):
    Q = 60 / 112
    BAR = 4 * Q
    roots = [43, 40, 36, 38]
    chords = [[67, 71, 74], [64, 67, 71], [60, 64, 67], [62, 66, 69]]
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
                if vibes:
                    place(out, pan(I.vibes(F(m - 12), 0.22, r, 1.2), 0.3), t0 + i2 * Q)
                else:
                    place(out, pan(I.glock(F(m), 0.12, r, 0.9), 0.3), t0 + i2 * Q)
        if k % 2 == 0 and ok(t0, 0.5):
            place(out, I.pad([F(m) for m in chords[ci]], min(2 * BAR, b - t0), 0.08, r, att=0.4, rel=0.6), t0)


def music():
    out = np.zeros((2, N))
    r = R
    # hook: tuba strain notes under Robson's grunts, then the kitchen theme
    for k, m in enumerate((34, 35, 36, 37)):
        place(out, pan(I.brass(F(m), 0.6, 0.45, r, "tuba"), 0.0), 0.1 + k * 0.8)
    kitchen_theme(out, r, 3.55, 6.7)
    for i2, m in enumerate((72, 76, 79, 84)):     # "academia todo dia": a proud little fanfare
        place(out, pan(I.brass(F(m), 0.18, 0.45, r, "stab"), 0.0), W["academia"] + i2 * 0.1)
    for k, m in enumerate((34, 35, 36, 37, 38)):   # the struggle grows
        place(out, pan(I.brass(F(m), 0.55, 0.45, r, "tuba"), 0.0), 6.9 + k * 0.7)
    wahwah(out, r, W["nada"] + 0.05)
    for k, m in enumerate((36, 37, 38)):
        place(out, pan(I.brass(F(m), 0.55, 0.45, r, "tuba"), 0.0), 11.2 + k * 0.7)
    wahwah(out, r, W["nada2"] + 0.05)
    # grandma: a sweet woodwind figure, a tiptoe pizzicato while she works
    for k, (m, d) in enumerate(((84, 0.2), (88, 0.2), (91, 0.4), (89, 0.2), (88, 0.5))):
        place(out, pan(I.fife(F(m), d, 0.35, r), -0.2), W["ai"] + 0.05 + sum(x[1] for x in ((84, 0.2), (88, 0.2), (91, 0.4), (89, 0.2), (88, 0.5))[:k]))
    tz = 16.3
    while tz < W["tsss"] - 0.1:
        place(out, pan(I.pluck(F(72 + (int((tz - 16.3) / 0.25) % 4) * 2), 0.2, r, 0.3, 0.7), 0.1), tz)
        tz += 0.25
    # the lid opens: a stab and a glock sparkle
    for m in (65, 69, 72, 77):
        place(out, pan(I.brass(F(m), 0.3, 0.55, r, "stab"), 0.0), W["abriu"])
    for i2, m in enumerate((84, 88, 91, 96)):
        place(out, pan(I.glock(F(m), 0.3, r, 1.0), 0.2), W["abriu"] + 0.08 + i2 * 0.06)
    # the diagrams
    explainer(out, r, 22.4, 33.2)
    explainer(out, r, 33.25, 44.8, vibes=True)
    place(out, pan(I.timpani(F(31), 0.8, r, 1.5), 0.0), W["vinte"])
    for i2, m in enumerate((79, 83, 86, 91)):    # free!
        place(out, pan(I.glock(F(m), 0.3, r, 1.0), 0.2), W["livre"] - 0.2 + i2 * 0.06)
    kitchen_theme(out, r, 44.9, 48.85, 0.7)
    # the gym, the comic button
    gym_groove(out, r, 48.95, 54.6)
    endt = 54.7
    for m in (65, 69, 72, 77):
        place(out, pan(I.brass(F(m), 0.4, 0.6, r, "stab"), 0), endt)
    place(out, pan(I.cymbal(0.3, r, 1.0), 0.3), endt)
    return out


# ---------------------------------------------------------------- sfx
def fizz(r, d=1.0, a=1.0):
    n = ns(d)
    noise = r.standard_normal(n)
    pops = (r.random(n) > 0.998) * r.standard_normal(n) * 3
    return (bp(noise, 3000, 10000, 1) * 0.4 + hp(pops, 2500)) * fe(n, 0.05, 0.3) * a


def hiss(r, d=0.6):
    n = ns(d)
    t = np.arange(n) / SR
    return bp(r.standard_normal(n), 2500, 10000, 1) * np.exp(-t / 0.18) * np.clip(t / 0.01, 0, 1)


def plink(r, f=None, a=1.0):
    d = 0.09
    t = tt(d)
    f = (f or r.uniform(1800, 2800)) * (1 + 0.3 * t / d)
    return np.sin(phase(f)) * np.exp(-t / 0.02) * a


def pop(r, f=None):
    d = 0.07
    t = tt(d)
    f = (f or r.uniform(500, 1100)) * (1 + 1.2 * t / d)
    return np.sin(phase(f)) * np.exp(-t / 0.012)


def pop(r, f=None, d=0.07):
    t = tt(d)
    f = (f or r.uniform(500, 1100)) * (1 + 1.2 * t / d)
    return np.sin(phase(f)) * np.exp(-t / (d / 6))


def thud(r, a=1.0):
    d = 0.5
    t = tt(d)
    return (lp(r.standard_normal(len(t)), 400) * np.exp(-t / 0.04) + np.sin(phase(70 * (1 + 0.8 * np.exp(-t / 0.03)))) * np.exp(-t / 0.15)) * a


def squeak(r, d=0.35, f0=900):
    return G.creak(d, r, f0 * 0.25, f0 * 0.4, rough=0.25, noise=0.02)


def rustle(r, d=0.6):
    n = ns(d)
    return bp(r.standard_normal(n), 1500, 7000, 1) * (0.4 + 0.6 * (r.random(n) > 0.85)) * fe(n, 0.05, 0.2)


def water(r, d):
    n = ns(d)
    noise = r.standard_normal(n)
    y = bp(noise, 400, 6000, 1) * (0.7 + 0.3 * np.sin(TAU * 7 * np.arange(n) / SR + 3 * lp(r.standard_normal(n), 3)))
    return y * fe(n, 0.08, 0.2)


def sfx():
    out = np.zeros((2, N))
    r = R
    # room tones: the kitchen (fridge hum + birds outside), the studio, the gym hall
    hum = np.sin(TAU * 60 * np.arange(N) / SR) * 0.5 + np.sin(TAU * 120 * np.arange(N) / SR) * 0.3
    place(out, hum * mask(KITCHEN) * 0.01, 0.0)
    place(out, G.bird_chirps(DUR, r, 0.4) * mask(KITCHEN) * 0.04, 0.0)
    place(out, lp(r.standard_normal(N), 300) * mask(STUDIO) * 0.018, 0.0)
    crowd = sum(G.babble(DUR, r, r.uniform(110, 220), r.uniform(0.9, 1.15), 3.5, 0.4) for _ in range(4))
    place(out, widen(lp(crowd, 2500) * mask(GYM) * 0.02, r), 0.0)
    # transitions
    for tm, pk in ((3.55, 0.3), (6.75, 0.3), (10.4, 0.3), (14.0, 0.3), (22.2, 0.4), (28.3, 0.3), (33.3, 0.3), (37.25, 0.3), (43.05, 0.35), (44.85, 0.35), (46.73, 0.3), (48.9, 0.4)):
        place(out, widen(G.whoosh(0.55, r, peak=pk), r) * 0.4, tm)
    # Robson's struggle: grunts and the lid squeaking (hook, twist, cloth, fridge)
    for tm in (0.2, 1.3, 2.4, 7.1, 7.9, 8.6, 9.5, 12.0, 12.7):
        place(out, pan(G.oof(r, "ugh", r.uniform(100, 125)), 0.1) * 0.12, tm)
        place(out, pan(squeak(r, 0.3, r.uniform(800, 1100)), 0.15) * 0.06, tm + 0.15)
    place(out, pan(rustle(r, 0.7), 0.1) * 0.2, W["enrolou"] - 0.05)
    place(out, pan(G.creak(0.8, r, 70, 110, rough=0.15, noise=0.03), 0.4) * 0.15, 10.6)    # the fridge door
    place(out, pan(thud(r, 0.6), 0.4) * 0.2, W["porta"] + 0.2)
    # grandma comes in: slippers; the spoon taps the glass, slides under; the hiss; the lid twists, a small pop
    for k in range(6):
        place(out, pan(G.stroll_step(r, 0.8), -0.3) * 0.12, 14.1 + k * 0.33)
    place(out, pan(G.clink(r, f0=3200, dur=0.2, bright=1.0), 0.0) * 0.18, W["pegou"] + 0.1)
    place(out, pan(G.clink(r, f0=2600, dur=0.25, bright=0.9), 0.0) * 0.25, W["enfiou"] + 0.3)
    place(out, pan(squeak(r, 0.5, 1400), 0.0) * 0.06, W["beirada"] + 0.05)
    place(out, pan(hiss(r, 0.9), 0.0) * 0.35, W["tsss"] - 0.05)
    place(out, pan(squeak(r, 0.4, 700), 0.0) * 0.06, W["abriu"] - 0.05)
    place(out, pan(pop(r, 400, 0.1), 0.0) * 0.3, W["abriu"] + 0.4)
    place(out, pan(G.whoa(r, 120, 0.6), 0.3) * 0.1, W["dedos"] + 0.15)
    # the diagrams: hot molecules jitter (fast blips), slow when cold; a drip of condensation
    for i in range(16):
        place(out, pan(pop(r, r.uniform(900, 1500), 0.05), r.uniform(-0.5, 0.5)) * 0.05, 22.6 + i * 0.18 + r.uniform(0, 0.05))
    for i in range(6):
        place(out, pan(pop(r, r.uniform(400, 600), 0.08), r.uniform(-0.4, 0.4)) * 0.05, 25.9 + i * 0.4)
    for i in range(4):
        place(out, pan(plink(r, 1300 + 100 * i, 0.5), 0.0) * 0.15, W["encolheu"] + 0.2 + i * 0.2)
    # the outside air pushes: a soft low pressure tone; up the air column
    place(out, widen(G.whoosh(1.4, r, peak=0.4, f_lo=200, f_hi=1500), r) * 0.25, W["empurrando"] - 0.3)
    place(out, widen(G.whoosh(1.4, r, peak=0.5, f_lo=300, f_hi=3000), r) * 0.3, W["peso"] - 0.2)
    place(out, widen(G.whoosh(0.9, r, peak=0.3, f_lo=200, f_hi=1500), r) * 0.25, W["cima"] - 0.3)
    # the weight lands
    place(out, pan(G.whoosh(0.4, r, peak=0.35, f_lo=500, f_hi=2500), 0.0) * 0.25, W["vinte"] - 0.4)
    place(out, pan(thud(r, 1.0), 0.0) * 0.45, W["vinte"])
    place(out, pan(G.clink(r, f0=1800, dur=0.4, bright=0.6), 0.0) * 0.15, W["vinte"] + 0.02)
    # the spoon wedges in; the air rushes in; the lid is free
    place(out, pan(G.clink(r, f0=2400, dur=0.3, bright=0.9), 0.3) * 0.2, W["colher2"] + 0.25)
    place(out, pan(hiss(r, 1.4), 0.2) * 0.25, W["frestinha"])
    place(out, widen(G.whoosh(1.3, r, peak=0.4, f_lo=600, f_hi=4000), r) * 0.25, W["entra"] - 0.1)
    place(out, pan(G.whoosh(0.5, r, peak=0.3), 0.0) * 0.2, W["tampa3"] - 0.1)
    # PLOP
    place(out, pan(pop(r, 220, 0.12), 0.0) * 0.5, W["plop"] - 0.03)
    place(out, pan(pop(r, 700, 0.06), 0.0) * 0.2, W["plop"])
    # the tap: hot water on the lid, steam; the heat shimmer
    place(out, pan(water(r, 1.8), -0.1) * 0.18, W["agua"] - 0.15)
    place(out, pan(bp(r.standard_normal(ns(1.5)), 3000, 9000, 1) * fe(ns(1.5), 0.3, 0.6), 0.0) * 0.04, W["metal"])
    # the gym: dumbbell clanks
    for k in range(6):
        place(out, pan(G.clink(r, f0=r.uniform(700, 1100), dur=0.3, bright=0.5), r.uniform(-0.5, 0.5)) * 0.1, 49.3 + k * 0.95 + r.uniform(0, 0.2))
    for i2, m in enumerate((91, 96)):
        place(out, pan(I.glock(F(m), 0.3, r, 1.0), 0.0), W["colher3"] + i2 * 0.08)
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
    ceil = dbg(-3.0)
    for _ in range(16):
        pk = np.abs(mix).max(axis=0)
        need = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
        need = minimum_filter1d(need, ns(0.005) * 2 + 1)
        gr = np.minimum(movavg(need, ns(0.005)), need)
        mix = mix * gr[None, :]
        if true_peak(mix) <= -1.0:
            break
    os.makedirs(os.path.join(HERE, "out_tampa"), exist_ok=True)
    write_wav(os.path.join(ROOT, "public", "tampa_mix.wav"), mix)
    for name, x in (("voice", v2), ("music", m2), ("sfx", f2)):
        write_wav(os.path.join(HERE, "out_tampa", f"stem_{name}.wav"), x)
    print("LUFS mix %.1f  voice %.1f  music %.1f  sfx %.1f  TP %.1f" % (integrated(mix), integrated(v2), integrated(m2), integrated(f2), true_peak(mix)))


if __name__ == "__main__":
    main()
