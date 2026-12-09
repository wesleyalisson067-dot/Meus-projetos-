# Soundtrack of "A professora e o diretor" (57.5 s): an original score - a bouncy school theme in C (pizzicato,
# glockenspiel, brushes) for the courtyard, a comic "laugh" figure for the director and the kids, a snare roll
# from the cap to the jet, a big brass hit on the eruption, a light explainer groove in G for the diagrams, a
# mysterious vibes figure under the microscope, and a comic button at the end; plus synthesized effects on the
# picture's events (story.ts times): the fizz eruption, the wig flying off, laughs, the cap hiss, the candies,
# bubbles, the fountain, the sweetener packet, the chalk, the buzzer, Rosa's whistle.
# Voice untouched, music ducked under it. Output: ../public/mentos_mix.wav (48 kHz stereo) + stems in ./out_mentos/.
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
R = rng(808)
F = I.m2f

W = dict(explosao=1.94, escola=3.14, so=4.32, bala=4.72, refri=5.24, diretor=6.42, riu=7.24, alunos=8.08, riram=8.56,
         levou=9.34, garrafa=9.74, patio=10.26, abriu=10.76, soltou=11.4, rolo=11.9, balas=12.26, dentro=13.2,
         jato=13.98, passou=14.22, telhado=14.82, levou2=15.72, peruca=16.12, diretor2=16.62, sabe=17.54,
         gas=19.92, bolha=23.52, cantinho=25.98, comecar=26.54, perto=28.74, esponja=30.64, cada=31.4,
         fabrica=32.54, milhares=33.94, como=36.54, afunda=36.96, bolhas2=37.78, empurrando=40.06, fora=40.96,
         diet=42.22, adocante=44.24, reacao=47.28, ninguem=49.86, proibiu=53.36, principalmente=55.46, diet2=56.16)
YARD = [(0.0, 6.2), (9.1, 17.0), (51.0, DUR)]
CLASS = [(6.2, 9.1), (46.67, 51.0)]
STUDIO = [(17.0, 46.67)]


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
def school_theme(out, r, a, b, vel=1.0):
    """bouncy C-major pizzicato + glock melody + brushes, 126 bpm"""
    Q = 60 / 126
    bass = [36, 43, 41, 43, 36, 43, 38, 43]
    mel = [72, 76, 79, 76, 77, 74, 71, 74, 72, 76, 79, 84, 83, 79, 74, 79]
    i, tz = 0, a
    while tz < b - 0.05:
        if i % 2 == 0:
            place(out, pan(I.pluck(F(bass[(i // 2) % 8]), 0.5 * vel, r, 0.4, 0.3), -0.1), tz)
        place(out, pan(I.pluck(F(mel[i % 16]), 0.32 * vel, r, 0.3, 0.6), 0.2), tz)
        if i % 4 == 0:
            place(out, pan(I.glock(F(mel[i % 16] + 12), 0.12 * vel, r, 0.8), 0.3), tz)
        place(out, pan(I.brush(0.05 if i % 2 else 0.03, r, 0.12), 0.25), tz)
        i += 1
        tz += Q / 2


def laugh_fig(out, r, t0, low=False):
    """a comic 'ha-ha-ha' on muted horn: three falling stabs"""
    base = 58 if low else 67
    for k, m in enumerate((base + 4, base + 2, base)):
        place(out, pan(I.brass(F(m), 0.13, 0.45, r, "horn" if low else "stab"), 0.0), t0 + k * 0.16)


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
    # hook: brass hit on the jet, a cymbal, then the school theme begins
    for m in (60, 64, 67, 72):
        place(out, pan(I.brass(F(m), 0.5, 0.65, r, "stab"), 0.0), 0.05)
    place(out, pan(I.timpani(F(36), 0.8, r, 1.6), 0.0), 0.05)
    place(out, pan(I.cymbal(0.4, r, 2.0), 0.3), 0.05)
    place(out, pan(I.brass(F(55), 0.9, 0.5, r, "horn", fall=-4.0), 0.0), 1.2)   # the wig flies: a falling horn
    school_theme(out, r, 3.0, 6.15)
    laugh_fig(out, r, W["riu"] + 0.05, low=True)
    laugh_fig(out, r, W["riram"] + 0.05)
    school_theme(out, r, 9.15, W["abriu"] - 0.1, 0.8)
    # snare roll from the cap to the jet, then the big hit; a falling horn for the wig
    for (tm, v) in I.snare_roll(W["abriu"], W["jato"] - 0.05, 0.15, 0.7, r):
        place(out, pan(I.snare(v, r, 0.18, buzz=True), 0.1), tm)
    for m in (60, 64, 67, 72):
        place(out, pan(I.brass(F(m), 0.6, 0.7, r, "stab"), 0.0), W["jato"])
    place(out, pan(I.timpani(F(36), 0.9, r, 2.0), 0.0), W["jato"])
    place(out, pan(I.cymbal(0.5, r, 2.2), 0.3), W["jato"])
    place(out, pan(I.brass(F(55), 1.0, 0.55, r, "horn", fall=-5.0), 0.0), W["peruca"] - 0.1)
    for m in (62, 65, 68):   # "do diretor": a little dissonant stab
        place(out, pan(I.brass(F(m), 0.2, 0.5, r, "stab"), 0.0), W["diretor2"])
    # diagrams: the explainer groove; vibes under the microscope; again for the fountain and the diet
    explainer(out, r, 17.3, 28.7)
    explainer(out, r, 28.75, 36.35, vibes=True)
    explainer(out, r, 36.45, 46.6)
    for i2, m in enumerate((84, 88, 91, 96)):    # the bubble finally leaves the corner
        place(out, pan(I.glock(F(m), 0.3, r, 1.0), 0.2), W["comecar"] + i2 * 0.06)
    place(out, pan(I.cymbal(0.3, r, 1.6), 0.2), W["empurrando"])
    for m in (67, 71, 74, 79):
        place(out, pan(I.brass(F(m), 0.4, 0.55, r, "stab"), 0.0), W["empurrando"])
    # classroom: the school theme quietly; ending theme, then the comic button
    school_theme(out, r, 46.75, 50.95, 0.7)
    school_theme(out, r, 51.1, 56.6, 0.8)
    endt = 56.75
    for m in (60, 64, 67, 72):
        place(out, pan(I.brass(F(m), 0.4, 0.6, r, "stab"), 0), endt)
    place(out, pan(I.timpani(F(36), 0.7, r, 1.0), 0), endt)
    place(out, pan(I.cymbal(0.3, r, 1.0), 0.3), endt)
    return out


# ---------------------------------------------------------------- sfx
def eruption(r, d=3.0, big=1.0):
    """a soda geyser: a loud rising fizz roar with a low gush, crackling spray, then a long tail"""
    n = ns(d)
    t = np.arange(n) / SR
    att = np.clip(t / 0.08, 0, 1) * np.exp(-np.maximum(0, t - 0.6) / (d * 0.45))
    noise = r.standard_normal(n)
    roar = bp(noise, 700, 9000, 1) * att
    gush = lp(r.standard_normal(n), 350) * att * 1.6
    crackle = (r.random(n) > 0.995) * r.standard_normal(n) * 4 * att
    return (roar + gush + hp(crackle, 2000)) * big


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


def laugh(r, base, n=4, kid=False):
    """one 'ha-ha-ha'"""
    seg = []
    for k in range(n):
        d = r.uniform(0.11, 0.15)
        m = ns(d)
        t = np.arange(m) / SR
        f0 = base * (1.0 - 0.04 * k) * np.interp(t, [0, d], [1.08, 0.95])
        forms = G.vowel_track(m, [(0, "a"), (d, "a")])
        amp = np.sin(np.pi * t / d) ** 0.7
        seg.append(G.vox(f0, forms, amp, r, 1.25 if kid else 1.0, tilt=1.0, breath=0.35))
        seg.append(np.zeros(ns(r.uniform(0.05, 0.08))))
    return np.concatenate(seg)


def chalk(r, d=0.12):
    t = tt(d)
    return bp(r.standard_normal(len(t)), 1500, 7000, 1) * np.exp(-t / 0.03)


def buzzer(r, d=0.45):
    t = tt(d)
    return np.sign(np.sin(phase(np.full(len(t), 140.0)))) * 0.25 * fe(len(t), 0.01, 0.05)


def tear(r, d=0.35):
    n = ns(d)
    return bp(r.standard_normal(n), 1500, 8000, 1) * (r.random(n) > 0.6) * fe(n, 0.02, 0.1)


def sfx():
    out = np.zeros((2, N))
    r = R
    # ambiences: courtyard (breeze, birds, kids far away), classroom murmur, studio room tone
    place(out, G.breeze(DUR, r, 0.5, 0.2, 1200) * mask(YARD)[None, :] * 0.25, 0.0)
    place(out, G.bird_chirps(DUR, r, 0.5) * mask(YARD) * 0.06, 0.0)
    kids = sum(G.babble(DUR, r, r.uniform(240, 360), r.uniform(1.15, 1.3), 4.0, 0.4) for _ in range(5))
    place(out, widen(lp(kids, 3000) * mask(YARD + CLASS) * 0.018, r), 0.0)
    place(out, lp(r.standard_normal(N), 300) * mask(STUDIO) * 0.018, 0.0)
    # transitions
    for tm, pk in ((3.0, 0.3), (6.1, 0.3), (16.9, 0.4), (23.25, 0.3), (26.95, 0.3), (28.68, 0.45), (36.35, 0.35), (41.25, 0.35), (46.6, 0.35), (50.95, 0.35)):
        place(out, widen(G.whoosh(0.55, r, peak=pk), r) * 0.4, tm)
    # hook: the geyser, the wig, the kids
    place(out, widen(eruption(r, 3.0), r) * 0.35, 0.0)
    place(out, pan(G.whoosh(0.6, r, peak=0.3, f_lo=600, f_hi=3000), 0.2) * 0.3, 0.9)
    for i in range(6):
        place(out, pan(laugh(r, r.uniform(280, 380), 4, True), r.uniform(-0.6, 0.6)) * 0.06, 0.5 + 0.12 * i)
    # Rosa raises the bottle and the roll: a little slosh, a crinkle
    place(out, pan(fizz(r, 0.5, 0.4), 0.2) * 0.2, W["refri"] - 0.1)
    place(out, pan(tear(r, 0.25), -0.2) * 0.2, W["bala"] - 0.1)
    # Olavo laughs; the kids laugh
    place(out, pan(laugh(r, 125, 5), 0.0) * 0.18, W["riu"] + 0.02)
    for i in range(9):
        place(out, pan(laugh(r, r.uniform(260, 380), 4, True), r.uniform(-0.7, 0.7)) * 0.07, W["riram"] + 0.04 * i)
    # the courtyard: cap twist + hiss, the candies, the jet
    place(out, pan(G.creak(0.3, r, 300, 420, rough=0.2, noise=0.03), 0.0) * 0.15, W["abriu"] - 0.2)
    place(out, pan(hiss(r, 0.7), 0.0) * 0.3, W["abriu"] + 0.05)
    for i in range(8):
        place(out, pan(plink(r, 2200 + 120 * i, 0.6), 0.0) * 0.18, W["soltou"] + 0.42 + i * 0.07)
    place(out, pan(fizz(r, W["jato"] - W["dentro"], 0.6), 0.0) * 0.25, W["dentro"] - 0.3)
    place(out, widen(eruption(r, 3.2, 1.1), r) * 0.4, W["jato"] - 0.05)
    for i in range(10):
        place(out, pan(G.hurrah(r, r.uniform(260, 380), 1.25, kid=True), r.uniform(-0.7, 0.7)) * 0.05, W["jato"] + 0.3 + 0.05 * i)
    place(out, pan(G.whoosh(0.7, r, peak=0.3, f_lo=600, f_hi=3000), 0.3) * 0.3, W["levou2"] - 0.1)
    place(out, pan(G.whoa(r, 120, 0.6), 0.0) * 0.12, W["diretor2"] + 0.05)
    # diagrams: CO2 jostling (soft blips), the failed bubble, the bubble born in the scratch
    for i in range(24):
        place(out, pan(pop(r, r.uniform(500, 900)), r.uniform(-0.5, 0.5)) * 0.05, 17.4 + i * 0.25 + r.uniform(0, 0.1))
    place(out, pan(pop(r, 600), -0.1) * 0.15, W["bolha"] + 0.55)
    place(out, pan(pop(r, 300), -0.1) * 0.25, W["bolha"] + 1.1)
    for j in range(4):
        place(out, pan(pop(r, 700 + 150 * j), -0.2) * 0.18, W["cantinho"] + 0.35 + j * 0.45)
    # the microscope: a zoom whoosh, then bubbles from one crater, more, then thousands
    place(out, widen(G.whoosh(0.8, r, peak=0.5, f_lo=200, f_hi=4000), r) * 0.35, W["perto"] - 0.3)
    place(out, pan(G.bubbles(W["fabrica"] - W["cada"], r, 3, 600, 1800), 0.0) * 0.12, W["cada"])
    place(out, pan(G.bubbles(W["milhares"] - W["fabrica"], r, 10, 600, 2200), 0.0) * 0.12, W["fabrica"])
    place(out, widen(G.bubbles(36.35 - W["milhares"], r, 50, 500, 2600), r) * 0.12, W["milhares"])
    # the candy sinks with a trail of bubbles, then the fountain
    place(out, pan(plink(r, 900, 0.8), 0.0) * 0.2, W["como"] - 0.2)
    place(out, pan(G.bubbles(W["empurrando"] - W["como"], r, 25, 400, 2000), 0.0) * 0.12, W["como"])
    place(out, pan(fizz(r, 1.2, 0.6), 0.0) * 0.25, W["bolhas2"])
    place(out, widen(eruption(r, 1.3, 0.9), r) * 0.35, W["empurrando"] - 0.2)
    # normal x diet: candies, two fountains, the sweetener packet
    for i in range(4):
        place(out, pan(plink(r, 2100 + 150 * i, 0.5), -0.3) * 0.15, 41.4 + i * 0.07)
        place(out, pan(plink(r, 2300 + 150 * i, 0.5), 0.3) * 0.15, 41.43 + i * 0.07)
    place(out, pan(eruption(r, 2.0, 0.6), -0.4) * 0.25, 41.55)
    place(out, pan(eruption(r, 3.0, 1.0), 0.4) * 0.3, 41.6)
    place(out, pan(tear(r), 0.4) * 0.3, W["adocante"] - 0.15)
    # classroom: chalk, the buzzer on "reação química"
    for i in range(4):
        place(out, pan(chalk(r), -0.2) * 0.2, W["reacao"] - 0.9 + i * 0.18)
    place(out, pan(buzzer(r), 0.0) * 0.25, W["reacao"] - 0.05)
    # ending: the director's grumble, Rosa whistles innocently
    place(out, pan(G.oof(r, "ugh", 115), 0.2) * 0.12, W["proibiu"] - 0.3)
    ts, wv = I.whistle([(0.0, 0.18, 79, 0.8), (0.2, 0.18, 84, 0.8), (0.42, 0.35, 81, 0.7)], r)
    place(out, pan(wv, -0.3) * 0.1, 54.0 + ts)
    for i in range(4):
        place(out, pan(laugh(r, r.uniform(280, 360), 3, True), r.uniform(-0.7, 0.7)) * 0.04, 56.5 + 0.06 * i)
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
    os.makedirs(os.path.join(HERE, "out_mentos"), exist_ok=True)
    write_wav(os.path.join(ROOT, "public", "mentos_mix.wav"), mix)
    for name, x in (("voice", v2), ("music", m2), ("sfx", f2)):
        write_wav(os.path.join(HERE, "out_mentos", f"stem_{name}.wav"), x)
    print("LUFS mix %.1f  voice %.1f  music %.1f  sfx %.1f  TP %.1f" % (integrated(mix), integrated(v2), integrated(m2), integrated(f2), true_peak(mix)))


if __name__ == "__main__":
    main()
