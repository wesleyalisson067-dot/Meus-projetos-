# Shared soundtrack kit for the "curiosidades" shorts: word times from words.json, original score blocks (a bouncy
# story theme, an explainer groove, stings, a comic button), synthesized effects, and the mix (voice untouched, music
# ducked under it, music ~10 dB and effects ~7.5 dB under the voice, -14 LUFS, true peak <= -1 dBTP).
import os, sys, json, re, unicodedata
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, fades, pan, st, place, widen, phase,
                 dbg, integrated, true_peak, read_wav, write_wav, make_ir, convolve_st)
import instruments as I
import sfx_gen as G

import dsp as _dsp


def widen(x, r, ms=11.0, amount=0.5):
    return x if np.ndim(x) == 2 else _dsp.widen(x, r, ms, amount)


def pan(x, p=0.0):
    if np.ndim(x) == 2:
        return x * np.array([[min(1, 1 - p)], [min(1, 1 + p)]])
    return _dsp.pan(x, p)


HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
F = I.m2f


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9-]", "", s)


def words(name):
    lst = json.load(open(os.path.join(ROOT, "voice", name, "words.json")))
    out, n = {}, {}
    for w in lst:
        k = norm(w["w"])
        if not k:
            continue
        n[k] = n.get(k, 0) + 1
        out[k if n[k] == 1 else k + str(n[k])] = w["s"]
    return out


def fe(n, a, b):
    return fades(np.ones(n), a, b)


def env_box(n, a, b, fade=0.4):
    t = np.arange(n) / SR
    return np.clip((t - a) / fade, 0, 1) * np.clip((b - t) / fade, 0, 1)


def mask(N, spans, fade=0.25):
    m = np.zeros(N)
    for a, b in spans:
        m = np.maximum(m, env_box(N, a, b, fade))
    return m


# ---------------------------------------------------------------- music
KEYS = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "Bb": 10}


def story_theme(out, r, a, b, vel=1.0, key="C", bpm=126, minor=False):
    """bouncy pizzicato bass + plucked melody + glock + brushes"""
    k = KEYS[key]
    Q = 60 / bpm
    bass = [36, 43, 41, 43, 36, 43, 38, 43] if not minor else [33, 40, 38, 40, 33, 40, 36, 40]
    mel = [72, 76, 79, 76, 77, 74, 71, 74, 72, 76, 79, 84, 83, 79, 74, 79] if not minor else [69, 72, 76, 72, 74, 71, 68, 71, 69, 72, 76, 81, 80, 76, 71, 76]
    i, tz = 0, a
    while tz < b - 0.05:
        if i % 2 == 0:
            place(out, pan(I.pluck(F(bass[(i // 2) % 8] + k), 0.5 * vel, r, 0.4, 0.3), -0.1), tz)
        place(out, pan(I.pluck(F(mel[i % 16] + k), 0.3 * vel, r, 0.3, 0.6), 0.2), tz)
        if i % 4 == 0:
            place(out, pan(I.glock(F(mel[i % 16] + 12 + k), 0.11 * vel, r, 0.8), 0.3), tz)
        place(out, pan(I.brush(0.05 if i % 2 else 0.03, r, 0.12), 0.25), tz)
        i += 1
        tz += Q / 2


def explainer(out, r, a, b, vibes=False, key="G", bpm=112):
    k0 = KEYS[key] - 7
    Q = 60 / bpm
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
                place(out, pan(I.pluck(F(roots[ci] + dm + k0), 0.32, r, 0.35, 0.4), -0.15), x)
        for e8 in range(8):
            x = t0 + e8 * Q / 2
            if ok(x, 0.02):
                place(out, pan(I.brush(0.05 if e8 % 2 else 0.03, r, 0.15), 0.25), x)
        notes = (79, 83, 86, 83) if k % 2 == 0 else (76, 79, 83, 79)
        for i2, m in enumerate(notes):
            if ok(t0 + i2 * Q):
                if vibes:
                    place(out, pan(I.vibes(F(m - 12 + k0), 0.22, r, 1.2), 0.3), t0 + i2 * Q)
                else:
                    place(out, pan(I.glock(F(m + k0), 0.12, r, 0.9), 0.3), t0 + i2 * Q)
        if k % 2 == 0 and ok(t0, 0.5):
            place(out, I.pad([F(m + k0) for m in chords[ci]], min(2 * BAR, b - t0), 0.08, r, att=0.4, rel=0.6), t0)


def sting(out, r, t, notes=(60, 64, 67, 72), vel=0.5, timp=True, cym=True):
    for m in notes:
        place(out, pan(I.brass(F(m), 0.5, vel, r, "stab"), 0.0), t)
    if timp:
        place(out, pan(I.timpani(F(36), 0.8, r, 1.6), 0.0), t)
    if cym:
        place(out, pan(I.cymbal(0.35, r, 2.0), 0.3), t)


def fall_horn(out, r, t, m=55, d=0.9):
    place(out, pan(I.brass(F(m), d, 0.5, r, "horn", fall=-5.0), 0.0), t)


def sparkle(out, r, t, notes=(84, 88, 91, 96)):
    for i, m in enumerate(notes):
        place(out, pan(I.glock(F(m), 0.28, r, 1.0), 0.2), t + i * 0.06)


def sad_trombone(out, r, t):
    for i, m in enumerate((55, 54, 53, 52)):
        place(out, pan(I.brass(F(m), 0.45 if i < 3 else 1.0, 0.45, r, "horn", fall=-2.0 if i == 3 else 0.0), 0.0), t + i * 0.42)


def button(out, r, t):
    for m in (60, 64, 67, 72):
        place(out, pan(I.brass(F(m), 0.4, 0.55, r, "stab"), 0), t)
    place(out, pan(I.timpani(F(36), 0.7, r, 1.0), 0), t)
    place(out, pan(I.cymbal(0.3, r, 1.0), 0.3), t)


def snare_roll(out, r, a, b, v0=0.15, v1=0.7):
    for (tm, v) in I.snare_roll(a, b, v0, v1, r):
        place(out, pan(I.snare(v, r, 0.18, buzz=True), 0.1), tm)


# ---------------------------------------------------------------- sfx
def whoosh(out, r, t, pk=0.35, g=0.4):
    place(out, widen(G.whoosh(0.55, r, peak=pk), r) * g, t)


def pop(r, f=None):
    d = 0.07
    x = tt(d)
    f = (f or r.uniform(500, 1100)) * (1 + 1.2 * x / d)
    return np.sin(phase(f)) * np.exp(-x / 0.012)


def plink(r, f=None, a=1.0):
    d = 0.09
    x = tt(d)
    f = (f or r.uniform(1800, 2800)) * (1 + 0.3 * x / d)
    return np.sin(phase(f)) * np.exp(-x / 0.02) * a


def ding(r, f=1760, d=0.8):
    x = tt(d)
    return (np.sin(phase(np.full(len(x), f))) + 0.4 * np.sin(phase(np.full(len(x), f * 2.76)))) * np.exp(-x / 0.25) * 0.5


def hiss(r, d=0.6):
    n = ns(d)
    x = np.arange(n) / SR
    return bp(r.standard_normal(n), 2500, 10000, 1) * np.exp(-x / 0.18) * np.clip(x / 0.01, 0, 1)


def laugh(r, base, n=4, kid=False):
    seg = []
    for k in range(n):
        d = r.uniform(0.11, 0.15)
        m = ns(d)
        x = np.arange(m) / SR
        f0 = base * (1.0 - 0.04 * k) * np.interp(x, [0, d], [1.08, 0.95])
        forms = G.vowel_track(m, [(0, "a"), (d, "a")])
        amp = np.sin(np.pi * x / d) ** 0.7
        seg.append(G.vox(f0, forms, amp, r, 1.25 if kid else 1.0, tilt=1.0, breath=0.35))
        seg.append(np.zeros(ns(r.uniform(0.05, 0.08))))
    return np.concatenate(seg)


def sob(r, base=150, n=3):
    """a comic sob: falling 'uh-uh-uh' on a wobbly pitch"""
    seg = []
    for k in range(n):
        d = r.uniform(0.16, 0.22)
        m = ns(d)
        x = np.arange(m) / SR
        f0 = base * np.interp(x, [0, d], [1.25, 0.9]) * (1 + 0.04 * np.sin(TAU * 9 * x))
        forms = G.vowel_track(m, [(0, "u"), (d, "o")])
        amp = np.sin(np.pi * x / d) ** 0.6
        seg.append(G.vox(f0, forms, amp, r, 1.0, tilt=1.1, breath=0.5))
        seg.append(np.zeros(ns(r.uniform(0.06, 0.1))))
    return np.concatenate(seg)


def chop(r):
    d = 0.08
    x = tt(d)
    knock = np.sin(phase(np.full(len(x), 210.0))) * np.exp(-x / 0.02)
    click = hp(r.standard_normal(len(x)), 2500) * np.exp(-x / 0.004) * 0.6
    return knock + click


def crack(r, d=0.35, big=1.0):
    n = ns(d)
    x = np.arange(n) / SR
    snap = hp(r.standard_normal(n), 1200) * np.exp(-x / 0.03)
    body = lp(r.standard_normal(n), 900) * np.exp(-x / 0.08) * 0.8
    return (snap + body) * big


def glass_break(r, d=1.2):
    n = ns(d)
    x = np.arange(n) / SR
    out = hp(r.standard_normal(n), 1500) * np.exp(-x / 0.05) * 1.2
    for k in range(40):
        t0 = r.uniform(0.0, d * 0.7)
        f = r.uniform(2500, 7000)
        m = ns(0.15)
        xx = np.arange(m) / SR
        tink = np.sin(TAU * f * xx) * np.exp(-xx / r.uniform(0.02, 0.06)) * r.uniform(0.1, 0.4) * np.exp(-t0 / 0.4)
        i0 = ns(t0)
        out[i0:i0 + m] += tink[: max(0, min(m, n - i0))]
    return out


def boom(r, d=2.5, big=1.0):
    """thunder / explosion: a sharp crack and a long low rumble"""
    n = ns(d)
    x = np.arange(n) / SR
    crk = hp(r.standard_normal(n), 800) * np.exp(-x / 0.04) * 0.8
    rum = lp(r.standard_normal(n), 160, 2) * np.exp(-x / (d * 0.35)) * 3.0 * (1 + 0.5 * np.sin(TAU * 3.1 * x) * np.sin(TAU * 0.7 * x))
    return (crk + rum) * big


def rain(N, r, level=1.0):
    return bp(r.standard_normal(N), 800, 9000, 1) * 0.15 * level + (r.random(N) > 0.9985) * r.standard_normal(N) * 0.5 * level


def buzzer(r, d=0.45):
    x = tt(d)
    return np.sign(np.sin(phase(np.full(len(x), 140.0)))) * 0.25 * fe(len(x), 0.01, 0.05)


def siren(r, d=1.6):
    x = tt(d)
    f = 900 + 350 * np.sign(np.sin(TAU * 3 * x))
    return np.sin(phase(f)) * 0.3 * fe(len(x), 0.02, 0.1)


def knock(r, f=180):
    d = 0.12
    x = tt(d)
    return (np.sin(phase(np.full(len(x), f))) * np.exp(-x / 0.03) + hp(r.standard_normal(len(x)), 1500) * np.exp(-x / 0.005) * 0.5)


def tick(r):
    d = 0.03
    x = tt(d)
    return hp(r.standard_normal(len(x)), 3000) * np.exp(-x / 0.004)


def movavg(x, k):
    from scipy.ndimage import uniform_filter1d
    return uniform_filter1d(np.asarray(x, float), max(1, int(k)), mode="nearest")


def mix_and_write(name, N, mus, fx):
    v = st(read_wav(os.path.join(ROOT, "voice", name, "voice.wav"))[0])
    v = v[:, :N] if v.shape[1] >= N else np.pad(v, ((0, 0), (0, N - v.shape[1])))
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
    od = os.path.join(HERE, "out_" + name)
    os.makedirs(od, exist_ok=True)
    write_wav(os.path.join(ROOT, "public", name + "_mix.wav"), mix)
    for nm, x in (("voice", v2), ("music", m2), ("sfx", f2)):
        write_wav(os.path.join(od, f"stem_{nm}.wav"), x)
    print("%s: LUFS mix %.1f  voice %.1f  music %.1f  sfx %.1f  TP %.1f" % (name, integrated(mix), integrated(v2), integrated(m2), integrated(f2), true_peak(mix)))
