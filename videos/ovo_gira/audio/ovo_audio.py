# Soundtrack of "O ovo que voltou a girar" (57.0 s): an original baiao-style groove (zabumba, triangle, plucked bass,
# reedy accordion-like chords and lead) that follows the story sections and stops dead when the finger stops the egg,
# plus synthesized sound effects on the picture's events (story.ts times): eggs rolling/spinning on the wooden
# counter (rate follows the spin speed), finger taps, eggs dropping in the basket, laughs, the coffee spoon, the pot.
# Voice untouched, music ducked under it. Output: ../public/ovo_mix.wav (48 kHz stereo) + stems in ./out_ovo/.
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, smooth_noise, fades, modal, pan, st, place, widen, phase,
                 dbg, integrated, true_peak, read_wav, write_wav, make_ir, convolve_st)
import instruments as I
import sfx_gen as G

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DUR = 1710 / 30
N = ns(DUR)
R = rng(1962)
F = I.m2f

# word / event times (s), from voice/words.json and story.ts
W = dict(mil=4.26, segredo=9.78, misturava=11.6, crus=12.42, girou=14.7, riu=16.06, vai=16.52, piao=17.64, encostou=18.26,
         parou=19.3, soltou=20.26, voltou=21.04, sozinho=21.96, cru1=22.66, girou2=24.1, parou2=24.82, cozido=26.06,
         voltou3=26.92, cru2=27.78, sabe=28.26, clara=30.1, para=32.14, puxa=34.96, igual=36.3, para2=37.56,
         no=39.68, parouC=42.32, tudo=43.3, tem=43.74, gira=44.76, chega=45.86, pe=46.5, cru3=47.0, cambaleia=47.56,
         seu2=48.26, ganhou=52.6, duzia=52.96, graca=53.38, pra=53.86, girar=54.72, dele=55.32)
SHOT = [0, 4.2, 6.833, 9.7, 13.4, 15.567, 18.1, 22.6, 23.7, 26.0, 28.2, 36.1, 39.667, 43.7, 48.2, 51.8, 53.8, DUR]
MARKET = [(0.0, 28.2), (43.7, DUR)]   # market shots (ambience); the rest is the diagram studio

# ---------------------------------------------------------------- spin plans (as story.ts)
def ramp(t, a, d):
    u = np.clip((t - a) / d, 0, 1)
    return u * u * (3 - 2 * u)


def test_speed(t, start, stop, go, again, raw, v0=9.0):
    t = np.asarray(t, float)
    up = ramp(t, start, 0.25)
    v = np.where(t < stop - 0.12, v0 * up * (1 - 0.06 * (t - start)),
                 v0 * up * (1 - 0.06 * (stop - start)) * (1 - ramp(t, stop - 0.12, 0.12)))
    v = np.where(t < start, 0, v)
    after = 0.55 * v0 * ramp(t, again, 0.45) * np.exp(-0.18 * np.maximum(0, t - again - 0.45)) if raw else 0 * t
    return np.where(t < stop, v, np.where(t < again, 0, after))


EGGS = [  # (shown from, to, speed function, kind)
    (0.0, 4.2, lambda t: test_speed(t, -1, 2.4, 2.85, 3.05, True), "raw"),
    (13.4, 23.7, lambda t: test_speed(t, W["girou"] - 0.12, W["parou"], W["soltou"] + 0.05, W["voltou"] - 0.1, True), "raw"),
    (23.7, 28.2, lambda t: test_speed(t, 23.75, W["parou2"], W["parou2"] + 0.38, 99, False), "cooked"),
    (26.0, 28.2, lambda t: test_speed(t, 25.6, 26.15, 26.62, W["voltou3"] - 0.08, True), "raw"),
    (43.7, 48.2, lambda t: np.where(t < W["gira"] - 0.25, 0, 26 * ramp(t, W["gira"] - 0.25, 0.3)), "fast"),
    (43.7, 48.2, lambda t: np.where(t < W["cru3"] - 0.2, 0, 8 * ramp(t, W["cru3"] - 0.2, 0.3) * np.exp(-0.5 * np.maximum(0, t - W["cru3"]))), "raw"),
]
TAPS = [2.4, W["parou"], W["parou2"], 26.15]


def spin_track(t0, t1, fn, kind, r):
    n = ns(t1 - t0)
    t = t0 + np.arange(n) / SR
    v = fn(t)
    rev = np.cumsum(v) / SR
    lvl = np.clip(v / 9.0, 0, 1.6)
    nz = r.standard_normal(n)
    if kind == "fast":
        # smooth whirr that rises in pitch, plus a tick per turn while it climbs onto its end
        st_ = ramp(t, W["chega"] - 0.15, 0.75)
        tick = (0.5 + 0.5 * np.cos(rev)) ** 6 * (1 - st_)
        whirr = bp(nz, 500, 2600, 2) * (0.25 + 0.4 * tick) * lvl
        hum = np.sin(phase(np.maximum(40, 140 + 9 * v + 220 * st_))) * 0.18 * lvl * (0.4 + 0.6 * st_)
        y = whirr * 0.8 + hum
    else:
        # rolling on wood: a lump twice per turn (the egg rocks on its side), low and woody
        mod = (0.5 + 0.5 * np.cos(2 * rev)) ** 2
        roll = bp(nz, 160, 1300, 2) * (0.3 + 0.7 * mod) * lvl
        thump = lp(nz, 260) * mod * lvl * 1.4
        y = roll * 0.7 + thump
        if kind == "raw":   # a little liquid "glug" in the raw ones
            y += bp(nz, 300, 700, 1) * (0.5 + 0.5 * np.sin(rev * 0.7)) * lvl * 0.15
    env = np.clip((t - t0) / 0.02, 0, 1) * np.clip((t1 - t) / 0.02, 0, 1)
    return y * env


# ---------------------------------------------------------------- music
BPM = 116.0
Q = 60 / BPM
BAR = 4 * Q
PROG = [[50, 54, 57, 62], [55, 59, 62, 67], [57, 61, 64, 67], [50, 54, 57, 62]]  # D, G, A7, D
ROOTS = [38, 43, 45, 38]
MEL = [  # 4 bars, (beat, length, midi): an original phrase in D mixolydian
    (0, .5, 74), (.5, .5, 76), (1, .5, 78), (1.5, .5, 74), (2, .75, 81), (2.75, .25, 79), (3, 1, 78),
    (4, .5, 79), (4.5, .5, 78), (5, .5, 76), (5.5, .5, 74), (6, .5, 72), (6.5, .5, 71), (7, 1, 74),
    (8, .5, 76), (8.5, .5, 73), (9, .5, 69), (9.5, .5, 73), (10, .75, 76), (10.75, .25, 79), (11, 1, 76),
    (12, .5, 74), (12.5, .5, 72), (13, .5, 71), (13.5, .5, 69), (14, .5, 66), (14.5, .5, 69), (15, 1, 74),
]
SECTIONS = [(0.0, 4.2, "intro"), (4.2, 9.7, "theme"), (9.7, 13.4, "sneaky"), (13.4, 18.1, "light"), (18.1, 19.28, "tense"),
            (20.95, 28.2, "light"), (28.2, 42.3, "think"), (43.7, 48.2, "build"), (48.2, 55.7, "theme")]
GAPS = [(2.36, 2.95), (19.28, 20.95), (42.3, 43.7)]   # the finger stops the egg: music stops


def accordion(freqs, dur, vel, r):
    """reedy chord: the warm pad made bright and quick, with bellows tremolo; mono"""
    return I.pad(freqs, dur, vel, r, att=0.012, rel=0.06, warm=2600.0, detune=9.0,
                 trem=lambda t: 1 + 0.18 * np.sin(TAU * 6.5 * t)).mean(axis=0)


def music():
    out = np.zeros((2, N))
    for (a, b, mode) in SECTIONS:
        nb = int(np.ceil((b - a) / BAR))
        vel = {"intro": 0.5, "theme": 0.85, "sneaky": 0.5, "light": 0.55, "tense": 0.4, "think": 0.42, "build": 0.6}[mode]
        for k in range(nb):
            t0 = a + k * BAR
            ci = k % 4
            ok = lambda tz, m=0.04: tz < b - m
            # zabumba: low hits on 1, the "a" of 1, 3, the "a" of 3; rim on 2 and 4
            if mode in ("theme", "light", "build"):
                for bt in (0, 0.75, 2, 2.75):
                    if ok(t0 + bt * Q):
                        place(out, pan(I.timpani(F(36), 0.45 * vel, R, 0.3), 0.0), t0 + bt * Q)
                for bt in (1.5, 3.5):
                    if ok(t0 + bt * Q):
                        place(out, pan(I.snare(0.12 * vel, R, 0.12, 1.4, 0.3), -0.1), t0 + bt * Q)
            # triangle: eighths, open on the off-beats
            if mode in ("intro", "theme", "light", "build", "tense", "sneaky"):
                for e8 in range(8):
                    tz = t0 + e8 * Q / 2
                    if ok(tz, 0.02):
                        openh = e8 % 2 == 1
                        if mode in ("tense", "sneaky") and openh:
                            continue
                        place(out, pan(I.triangle((0.22 if openh else 0.1) * vel, R, 0.5 if openh else 0.08), 0.35), tz)
            # bass: baiao figure (root, root, fifth)
            if mode in ("theme", "light", "build", "sneaky"):
                for bt, dm in ((0, 0), (0.75, 0), (1.5, 7), (2, 0), (2.75, 0), (3.5, 7)):
                    tz = t0 + bt * Q
                    if ok(tz) and (mode != "sneaky" or bt in (0, 2)):
                        place(out, pan(I.pluck(F(ROOTS[ci] + dm), 0.75 * vel, R, 0.35 if mode == "sneaky" else 0.45, 0.3), -0.15), tz)
            # accordion chords on the off-beats
            if mode in ("intro", "theme", "light", "build"):
                for bt in (0.5, 1.5, 2.5, 3.5):
                    tz = t0 + bt * Q
                    if ok(tz, 0.08):
                        place(out, pan(accordion([F(m + 12) for m in PROG[ci][1:]], Q * 0.38, 0.16 * vel, R), 0.2), tz)
            # lead
            if mode == "theme" and k % 4 == 0:
                for (o, L, m) in MEL:
                    tz = t0 + o * Q
                    if ok(tz, 0.1):
                        place(out, pan(accordion([F(m)], L * Q * 0.9, 0.5 * vel, R), 0.05), tz)
                        place(out, pan(I.fife(F(m), L * Q * 0.85, 0.18 * vel, R), 0.05), tz)
            if mode == "sneaky":  # tiptoe pizzicato, low and short
                for i, m in enumerate((62, 57, 60, 57, 62, 64, 60, 57)):
                    tz = t0 + i * Q / 2
                    if ok(tz) and i % 2 == 0:
                        place(out, pan(I.pluck(F(m), 0.35, R, 0.18, 0.7), 0.25), tz)
            if mode == "tense":  # held low accordion + soft ticks
                if k == 0:
                    place(out, pan(accordion([F(50), F(57)], b - a, 0.18, R), 0.0), a)
            if mode == "think":  # glock question / answer over a soft pad
                notes = (81, 78, 76, 74) if k % 2 else (74, 76, 78, 81)
                for i, m in enumerate(notes):
                    if ok(t0 + i * Q):
                        place(out, pan(I.glock(F(m), 0.28, R, 1.0), 0.3), t0 + i * Q)
                if k % 2 == 0 and ok(t0, 0.5):
                    place(out, I.pad([F(m) for m in PROG[ci]], min(2 * BAR, b - t0), 0.12, R, att=0.4, rel=0.6), t0)
    # build-up: snare roll into "em pe"
    for tz, vv in I.snare_roll(W["gira"], W["pe"] - 0.02, 0.05, 0.35, R):
        place(out, pan(I.snare(vv, R, 0.2, 1.0, 1.0, True), -0.05), tz)
    # stingers
    place(out, pan(I.brass(F(50), 0.35, 0.85, R, "stab") + I.brass(F(57), 0.35, 0.75, R, "stab"), 0), W["cru1"] - 0.02)     # CRU!
    for i, m in enumerate((79, 83, 86)):                                                                                       # COZIDO!
        place(out, pan(I.glock(F(m), 0.5, R, 1.0), 0.2), W["cozido"] + i * 0.06)
    place(out, pan(I.brass(F(49), 0.35, 0.85, R, "stab") + I.brass(F(56), 0.35, 0.75, R, "stab"), 0), W["cru2"] - 0.02)     # CRU!
    place(out, pan(I.cymbal(0.35, R, 1.6), 0.2), W["pe"])
    place(out, pan(I.brass(F(62), 0.5, 0.8, R, "stab") + I.brass(F(66), 0.5, 0.7, R, "stab") + I.brass(F(69), 0.5, 0.7, R, "stab"), 0), W["pe"])
    for i, m in enumerate((57, 56, 55, 54)):                                                                                   # the raw one wobbles
        place(out, pan(I.brass(F(m), 0.16, 0.45, R, "horn", fall=-0.6 if i == 3 else 0.0), 0.1), W["cambaleia"] + i * 0.13)
    for i, m in enumerate((86, 90, 93, 98)):                                                                                   # a free dozen
        place(out, pan(I.glock(F(m), 0.5, R, 1.2), 0.2), W["graca"] + i * 0.06)
    # ending button: D chord + zabumba + cymbal
    endt = 55.74
    place(out, pan(accordion([F(62), F(66), F(69), F(74)], 0.6, 0.6, R), 0), endt)
    place(out, pan(I.brass(F(50), 0.5, 0.8, R, "stab"), 0), endt)
    place(out, pan(I.timpani(F(38), 0.9, R, 1.0), 0), endt)
    place(out, pan(I.cymbal(0.45, R, 1.3), 0.3), endt)
    # the gaps (finger on the egg) + a quick fade-out right after the button
    t = np.arange(N) / SR
    gate = np.ones(N)
    for a, b in GAPS:
        gate *= 1 - np.clip((t - a + 0.02) / 0.02, 0, 1) * np.clip((b - t) / 0.03, 0, 1)
    return out * gate[None, :]


# ---------------------------------------------------------------- sfx
def tap(r, a=1.0):
    d = 0.18
    y = modal(d, [(1900 * r.uniform(0.95, 1.05), 0.5, 0.025), (3300, 0.3, 0.015), (900, 0.4, 0.03)], r)
    y += lp(r.standard_normal(ns(d)), 1500) * np.exp(-tt(d) / 0.006) * 0.8
    return y * a


def tok(r, a=1.0):  # egg on egg / wicker
    d = 0.2
    y = modal(d, [(2400 * r.uniform(0.9, 1.1), 0.5, 0.02), (4100, 0.25, 0.012), (1300, 0.3, 0.03)], r)
    y += bp(r.standard_normal(ns(d)), 800, 4000, 1) * np.exp(-tt(d) / 0.03) * 0.4
    return y * a


def laugh(r, base, dur=1.6):
    n = ns(dur)
    t = np.arange(n) / SR
    rate = r.uniform(5.5, 7.5)
    burst = np.clip(np.sin(TAU * rate * t), 0, 1) ** 1.5
    f0 = base * (1.35 - 0.35 * t / dur) * (1 + 0.08 * np.sin(TAU * rate * t))
    forms = G.vowel_track(n, [(0, "a"), (dur, "a")])
    amp = burst * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)
    return G.vox(f0, forms, amp, r, 1.0, tilt=1.0, breath=0.45)


def crackle(dur, r):
    n = ns(dur)
    y = lp(r.standard_normal(n), 600) * 0.25 * (0.7 + 0.3 * smooth_noise(n, r, 3))
    for _ in range(int(dur * 14)):
        i = r.integers(0, n - ns(0.01))
        L = ns(r.uniform(0.002, 0.008))
        y[i:i + L] += hp(r.standard_normal(L), 1500) * np.exp(-np.arange(L) / (L / 3)) * r.uniform(0.3, 1.0)
    return y


def slosh(dur, r, rate=1.6):
    n = ns(dur)
    t = np.arange(n) / SR
    y = bp(r.standard_normal(n), 250, 1600, 2) * (0.4 + 0.6 * (0.5 + 0.5 * np.sin(TAU * rate * t + 2 * smooth_noise(n, r, 2)))) ** 2
    return y * np.clip(t / 0.3, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)


def env_box(n, a, b, fade=0.4):
    t = np.arange(n) / SR
    return np.clip((t - a) / fade, 0, 1) * np.clip((b - t) / fade, 0, 1)


def sfx():
    out = np.zeros((2, N))
    r = R
    # ambience: market (breeze, birds, crowd murmur) in the market shots; soft room tone in the studio
    town = np.zeros(N)
    for a, b in MARKET:
        town = np.maximum(town, env_box(N, a, b, 0.25))
    amb = G.breeze(DUR, r, 0.3) * town[None, :] * 0.3
    birds = G.bird_chirps(DUR, r, 0.5, "sparrow") * town * 0.1
    mur = sum(G.babble(DUR, r, r.uniform(110, 220), r.uniform(0.9, 1.2), 3.8, 0.7) for _ in range(6)) * town * 0.07
    place(out, amb + widen(birds, r) + widen(lp(mur, 2600), r), 0.0)
    place(out, lp(r.standard_normal(N), 400) * (1 - town) * 0.02, 0.0)
    # eggs spinning on the counter
    for a, b, fn, kind in EGGS:
        place(out, pan(spin_track(a, b, fn, kind, r), 0.0) * (0.55 if kind != "fast" else 0.5), a)
    for tm in TAPS:
        place(out, pan(tap(r), 0.05), tm - 0.01)
    # transitions
    for tm, pk in ((4.0, 0.45), (W["sabe"] - 0.12, 0.35), (36.0, 0.3), (39.55, 0.3), (43.6, 0.35), (48.1, 0.35)):
        place(out, widen(G.whoosh(0.55, r, peak=pk), r) * 0.5, tm)
    place(out, pan(I.glock(F(98), 0.35, r, 0.8), 0.2), 4.2)
    # the secret: eggs dropped in the basket
    for tm in (W["misturava"] + 0.05, W["misturava"] + 0.45, W["crus"] + 0.05):
        place(out, pan(tok(r, 0.9), -0.2), tm + 0.32)
        place(out, pan(tok(r, 0.4), -0.2), tm + 0.4)
    # Zefa picks an egg (tok), Juvenal laughs
    place(out, pan(tok(r, 0.6), -0.1), 14.15)
    place(out, pan(laugh(r, 120, 1.0), 0.15) * 0.35, W["riu"] - 0.35)
    # diagram: the finger stops the shell (tap), the liquid keeps sloshing, then pulls the shell back (rising creak)
    place(out, pan(slosh(W["puxa"] + 1.0 - W["sabe"], r, 1.4), 0.0) * 0.18, W["sabe"])
    place(out, pan(tap(r, 1.2), 0.0), W["para"] - 0.02)
    place(out, pan(G.creak(0.7, r, 120, 200, scale=1.6), 0.0) * 0.3, W["puxa"] + 0.05)
    # the coffee: spoon clinks while stirring, a lift clink, the coffee keeps swirling
    for tm in (36.25, 36.85, 37.35):
        place(out, pan(G.clink(r, f0=r.uniform(3200, 3800), dur=0.25, bright=0.8), 0.15) * 0.5, tm)
    place(out, pan(G.clink(r, f0=4100, dur=0.4, bright=1.0), 0.15) * 0.6, W["para2"] + 0.1)
    place(out, pan(slosh(39.6 - 36.1, r, 1.0), 0.0) * 0.16, 36.1)
    # boiled egg diagram: all turns, then stops dead
    place(out, pan(tap(r, 1.2), 0.0), W["parouC"] - 0.02)
    place(out, pan(I.timpani(F(40), 0.5, r, 0.4), 0.0), W["parouC"] - 0.02)
    # it stands up: ding on "pe"
    place(out, pan(I.vibes(F(86), 0.5, r, 1.4), 0.1), W["pe"])
    # the pot: fire crackle, bubbles, the market laughs
    place(out, pan(crackle(51.8 - 48.2, r), 0.0) * env_box(ns(3.6), 0, 3.6, 0.2) * 0.4, 48.2)
    bub = G.bubbles(3.6, r, 40, 200, 1000) * env_box(ns(3.6), 0, 3.6, 0.2)
    place(out, pan(bub * 0.45, 0.0), 48.2)
    for i in range(7):
        place(out, pan(laugh(r, r.uniform(130, 260), r.uniform(1.2, 1.8)), r.uniform(-0.7, 0.7)) * 0.2, 48.6 + r.uniform(0, 1.6))
    # the dozen changes hands, the board
    place(out, pan(tok(r, 0.5), 0.1), W["ganhou"] + 0.2)
    place(out, pan(tok(r, 0.4), 0.1), W["ganhou"] + 0.3)
    place(out, pan(G.hammer_hit(r, 0.5), 0.0) * 0.5, W["girar"] - 0.25)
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
    os.makedirs(os.path.join(HERE, "out_ovo"), exist_ok=True)
    write_wav(os.path.join(ROOT, "public", "ovo_mix.wav"), mix)
    for name, x in (("voice", v2), ("music", m2), ("sfx", f2)):
        write_wav(os.path.join(HERE, "out_ovo", f"stem_{name}.wav"), x)
    print("LUFS mix %.1f  voice %.1f  music %.1f  sfx %.1f  TP %.1f" % (integrated(mix), integrated(v2), integrated(m2), integrated(f2), true_peak(mix)))


if __name__ == "__main__":
    main()
