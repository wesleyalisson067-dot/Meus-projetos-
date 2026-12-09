# Soundtrack of "O prefeito que tapou as frestas" (62.07 s): an original baião-flavoured comic score (triangle,
# zabumba, accordion-ish fife/brass melody, plucked viola) that follows the story sections, plus synthesized sound
# effects on the picture's events (story.ts times), the voice untouched, music ducked under the voice.
# Output: ../public/ferrovia_mix.wav (48 kHz stereo) + stems in ./out_ferrovia/.
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, reson, colored, smooth_noise, fades, modal, pan, st, place, widen, phase,
                 dbg, integrated, true_peak, read_wav, write_wav, make_ir, convolve_st)
import instruments as I
import sfx_gen as G

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DUR = 1862 / 30
N = ns(DUR)
R = rng(1912)

# ---------------------------------------------------------------- music
BPM = 116.0
Q = 60 / BPM          # quarter
BAR = 4 * Q
F = I.m2f
# C mixolydian baião: chords per bar
SECTIONS = [  # (t0, t1, mode)
    (0.0, 14.4, "theme"), (14.4, 24.6, "tense"), (24.6, 31.75, "party"), (31.75, 39.3, "heat"),
    (39.3, 52.3, "think"), (52.3, 56.4, "stop"), (56.4, DUR, "theme_end"),
]
PROG = [("C", [48, 52, 55, 58]), ("C", [48, 52, 55, 58]), ("F", [53, 57, 60, 63]), ("G", [55, 59, 62, 65])]
THEME = [  # (beat offset in quarters, length, midi) over 2 bars, mixolydian flavour
    (0, 0.5, 72), (0.5, 0.5, 74), (1, 1, 76), (2, 0.5, 74), (2.5, 0.5, 72), (3, 1, 70),
    (4, 0.5, 72), (4.5, 0.5, 70), (5, 1, 67), (6, 0.5, 69), (6.5, 0.5, 70), (7, 1, 72),
]


def music():
    out = np.zeros((2, N))
    mel = np.zeros((2, N))
    for (a, b, mode) in SECTIONS:
        nbars = int(np.ceil((b - a) / BAR))
        for k in range(nbars):
            t0 = a + k * BAR
            if t0 >= b - 0.05:
                break
            root, chord = PROG[k % 4]
            rootm = chord[0] - 12
            if mode in ("theme", "party", "theme_end", "think"):
                vel = {"theme": 0.75, "party": 0.95, "theme_end": 0.8, "think": 0.45}[mode]
                # zabumba: low thump on 1 and the "and" of 2, rim on 4
                for bt, v in ((0, 1.0), (1.5, 0.8), (3, 0.55)):
                    tz = t0 + bt * Q
                    if tz < b:
                        place(out, pan(I.timpani(F(rootm - 12 + 7) if bt == 1.5 else F(rootm - 12), vel * v * 0.9, R, 0.6), 0.0), tz)
                # triangle on every 8th, open on the off-beats
                if mode != "think" or k % 2 == 0:
                    for e in range(8):
                        tz = t0 + e * Q / 2
                        if tz < b:
                            place(out, pan(I.triangle(vel * (0.35 if e % 2 == 0 else 0.55), R, 0.25 if e % 2 == 0 else 0.6), 0.35), tz)
                # bass (tuba) on 1 and 3
                for bt in (0, 2):
                    tz = t0 + bt * Q
                    if tz < b:
                        place(out, pan(I.brass(F(rootm if bt == 0 else rootm + 7), Q * 0.8, 0.55 * vel, R, "tuba"), -0.1), tz)
                # plucked viola comping on the off-beats
                for bt in (0.5, 1.5, 2.5, 3.5):
                    tz = t0 + bt * Q
                    if tz < b:
                        for i, m in enumerate(chord[1:]):
                            place(out, pan(I.pluck(F(m), 0.28 * vel, R, 0.5, 0.6), -0.4), tz + i * 0.008)
                # melody: theme on fife (accordion-ish), party adds brass horns an octave down
                if mode != "think" and k % 2 == 0:
                    for (o, L, m) in THEME:
                        tz = t0 + o * Q
                        if tz < b - 0.1:
                            place(mel, pan(I.fife(F(m), L * Q * 0.92, 0.5 * vel, R), 0.15), tz)
                            if mode == "party":
                                place(mel, pan(I.brass(F(m - 12), L * Q * 0.9, 0.35, R, "horn"), -0.2), tz)
                if mode == "think":  # playful glock answer
                    for i, m in enumerate((79, 76, 72, 74) if k % 2 else (76, 79, 84, 79)):
                        place(mel, pan(I.glock(F(m), 0.35, R, 1.2), 0.3), t0 + i * Q)
            elif mode == "tense":
                # sneaky staccato bass walk + soft triangle ticks, held off under the shouting
                for bt in range(4):
                    tz = t0 + bt * Q
                    if tz < b:
                        place(out, pan(I.pluck(F([43, 46, 47, 48][bt]), 0.55, R, 0.35, 0.3), -0.1), tz)
                        place(out, pan(I.triangle(0.18, R, 0.15), 0.35), tz + Q / 2)
                place(out, pan(I.brush(0.35, R, 0.3), 0.1), t0 + 2 * Q)
            elif mode == "heat":
                pass
    # heat: shimmering pad + slow bent fife
    hp_ = I.pad([F(48), F(55), F(58), F(62)], 7.2, 0.35, R, att=1.2, rel=0.6, warm=700, detune=14)
    place(out, hp_, 31.85)
    # stingers
    place(mel, pan(I.brass(F(55), 0.25, 0.9, R, "stab") + I.brass(F(61), 0.25, 0.8, R, "stab"), 0), 15.8)  # angry stab
    for i, m in enumerate((55, 54, 53, 50)):  # sad trombone on "demitido"
        place(mel, pan(I.brass(F(m), 0.32 if i < 3 else 0.9, 0.7, R, "horn", fall=-0.8 if i == 3 else 0.0), 0.1), 23.5 + i * 0.3)
    for i, m in enumerate((72, 76, 79, 84)):  # ta-da on the statue
        place(mel, pan(I.glock(F(m), 0.6, R, 1.5), 0.2), 30.62 + i * 0.07)
    place(mel, pan(I.brass(F(48), 0.6, 0.9, R, "stab") + I.brass(F(54), 0.6, 0.85, R, "stab"), 0), W["torta"] - 0.02)  # crooked line
    for i, m in enumerate((84, 83, 82, 81, 80, 79)):  # dazed wobble
        place(mel, pan(I.vibes(F(m), 0.4, R, 0.8), 0.0), 54.55 + i * 0.12)
    # ending button: C7 chord + zabumba
    endt = 61.62
    place(mel, pan(I.brass(F(48), 0.4, 0.9, R, "stab") + I.brass(F(52), 0.4, 0.8, R, "stab") + I.brass(F(58), 0.4, 0.8, R, "stab"), 0), endt)
    place(out, pan(I.timpani(F(36), 1.0, R, 0.9), 0), endt)
    place(out, pan(I.cymbal(0.5, R, 1.2), 0.3), endt)
    m = out + mel
    # silence on the brakes (52.3 .. 54.5), soft fades between sections
    t = np.arange(N) / SR
    gate = np.ones(N)
    gate[(t > 52.35) & (t < 54.45)] = 0.0
    gate = movavg(gate, ns(0.08))
    return m * gate[None, :]


# ---------------------------------------------------------------- sfx
W = dict(calco=20.88, marretada=21.86, demitido=23.58, julho=24.74, aplaude=29.38, janeiro=32.2, sessenta=35.66,
         torta=37.84, sabe=39.42, engordar=43.96, empurrado=45.74, setenta=51.28, freou=53.54, azar=54.56, dobro=60.88)


def clank(r, big=1.0, pitch=1.0):
    """sledgehammer on a rail: bright steel ring + thud"""
    d = 1.2
    t = tt(d)
    ring = modal(d, [(1180 * pitch, 0.7, 0.35), (2730 * pitch, 0.6, 0.22), (4150 * pitch, 0.45, 0.12), (6020 * pitch, 0.25, 0.06), (8300 * pitch, 0.15, 0.03)], r)
    nz = r.standard_normal(len(t))
    hit = bp(nz, 800, 9000, 1) * np.exp(-t / 0.003) * 1.4
    thud = np.exp(-t / 0.05) * np.sin(phase(95 * (1 + 0.4 * np.exp(-t / 0.008))))
    return fades((ring * 0.6 + hit + thud * 0.8) * big, 0.0, 0.1)


def steam_whistle(r, dur=1.4):
    t = tt(dur)
    env = np.clip(t / 0.12, 0, 1) * np.clip((dur - t) / 0.25, 0, 1)
    f = np.array([440.0, 554.0, 659.0])
    bend = 1 - 0.03 * np.exp(-t / 0.1)
    y = sum(np.sin(phase(fi * bend * np.ones_like(t))) * a for fi, a in zip(f, (1, 0.8, 0.6)))
    y = y + 0.35 * bp(r.standard_normal(len(t)), 600, 4000, 2)
    return y * env * 0.5


def chuffs(r, t0, t1, rate0, rate1):
    n = ns(t1 - t0)
    out = np.zeros(n)
    tm = 0.0
    while tm < t1 - t0:
        u = tm / (t1 - t0)
        rate = rate0 + (rate1 - rate0) * u
        L = ns(0.18)
        k = ns(tm)
        if k + L >= n:
            break
        tl = np.arange(L) / SR
        out[k:k + L] += bp(r.standard_normal(L), 300, 2500, 2) * np.exp(-tl / 0.05) * (0.6 + 0.4 * r.random())
        tm += 1 / rate
    return out


def cicadas(dur, r):
    t = tt(dur)
    y = np.zeros(len(t))
    for i in range(3):
        fc = r.uniform(4200, 6200)
        am = 0.5 + 0.5 * np.sin(TAU * r.uniform(70, 110) * t)
        swell = 0.5 + 0.5 * np.sin(TAU * r.uniform(0.15, 0.35) * t + r.uniform(0, TAU))
        y += bp(r.standard_normal(len(t)), fc * 0.9, fc * 1.1, 2) * am * swell
    return y


def sizzle(dur, r):
    t = tt(dur)
    nz = hp(r.standard_normal(len(t)), 2500)
    crack = np.zeros(len(t))
    for _ in range(int(dur * 40)):
        k = r.integers(0, len(t) - 400)
        crack[k:k + 400] += r.standard_normal(400) * np.exp(-np.arange(400) / 40) * r.uniform(0.5, 1.5)
    return (nz * 0.3 + hp(crack, 2000)) * np.clip(t / 0.3, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)


def metal_groan(dur, r, f0=80, f1=160):
    t = tt(dur)
    f = f0 + (f1 - f0) * t / dur + 6 * smooth_noise(len(t), r, 6.0)
    ph = phase(f)
    y = np.sin(ph) + 0.6 * np.sin(2.01 * ph) + 0.4 * np.sin(3.02 * ph) + 0.3 * np.sin(5.1 * ph)
    rough = 1 + 0.5 * smooth_noise(len(t), r, 30.0)
    return y * rough * np.clip(t / 0.2, 0, 1) * np.clip((dur - t) / 0.2, 0, 1) * 0.5


def twang(r, f=70):
    d = 1.6
    t = tt(d)
    fm = f * (1 + 0.5 * np.exp(-t / 0.08)) * (1 + 0.04 * np.sin(TAU * 7 * t))
    ph = phase(fm)
    y = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3.3 * ph)) * np.exp(-t / 0.5)
    c = clank(r, 0.8, 0.7)
    y[: len(c)] += c
    return y


def boom(r, dur=1.8):
    t = tt(dur)
    sub = np.sin(phase(55 * (1 + 0.8 * np.exp(-t / 0.05)))) * np.exp(-t / 0.45)
    nz = lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.25)
    return sub * 1.2 + nz * 0.8


def screech(dur, r):
    t = tt(dur)
    f = 2600 + 350 * smooth_noise(len(t), r, 5.0) - 500 * t / dur
    y = np.sin(phase(f)) + 0.5 * np.sin(phase(1.5 * f))
    y = y * (0.6 + 0.4 * smooth_noise(len(t), r, 18.0)) + 0.4 * bp(r.standard_normal(len(t)), 2000, 7000, 2)
    return y * np.clip(t / 0.08, 0, 1) * np.clip((dur - t) / 0.12, 0, 1) * 0.35


def inflate(dur, r):
    t = tt(dur)
    f = 300 * 2 ** (1.6 * t / dur)
    y = np.sin(phase(f)) * 0.5 + 0.2 * np.sin(phase(2 * f))
    return y * (0.5 + 0.5 * smooth_noise(len(t), r, 12)) * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.05, 0, 1)


def boing(r):
    d = 0.7
    t = tt(d)
    f = 180 * (1 + 1.5 * np.exp(-t / 0.15)) * (1 + 0.15 * np.sin(TAU * 14 * t) * np.exp(-t / 0.3))
    return np.sin(phase(f)) * np.exp(-t / 0.25) * 0.8


def kaching(r):
    d = 1.4
    y = np.zeros(ns(d))
    place_m(y, clank(r, 0.25, 1.8), 0.0)
    place_m(y, I.glock(F(96), 0.8, r, 1.2) + I.glock(F(100), 0.7, r, 1.2), 0.12)
    return y


def movavg(x, k):
    from scipy.ndimage import uniform_filter1d
    return uniform_filter1d(np.asarray(x, float), max(1, int(k)), mode="nearest")


def place_m(buf, x, t):
    k = ns(t)
    b = min(len(buf), k + len(x))
    if b > k:
        buf[k:b] += x[: b - k]


def sfx():
    out = np.zeros((2, N))
    r = R
    # day ambience: dry breeze + far town murmur near the station
    place(out, G.breeze(DUR, r, 0.5) * 0.35, 0.0)
    # shot 1: four workers on the beat
    for i in range(4):
        for h in (0.45, 1.1, 1.75, 2.4):
            place(out, pan(clank(r, 0.55 if i < 2 else 0.25, 1 + 0.05 * i), (-0.4, 0.4, -0.2, 0.2)[i]), h + i * 0.22)
    for i in range(2):
        for h in (2.95, 3.6, 4.25):
            place(out, pan(clank(r, 0.2, 1.1), 0.5 * (-1) ** i), h + i * 0.2)
    # whooshes on the big camera moves / flash
    for tw, d in ((4.83, 0.5), (13.2, 0.6), (15.8, 0.3), (21.3, 0.4), (27.0, 0.6), (30.6, 0.35), (45.5, 0.35)):
        place(out, widen(G.whoosh(d, r, peak=d * 0.4), r) * 0.5, tw - d * 0.4)
    place(out, pan(I.glock(F(96), 0.5, r, 0.6), 0.2), 12.32)  # ruler tick on "sete"
    # shot 6: the calços, big hits
    for i, h in enumerate((W["calco"], 21.38, W["marretada"])):
        place(out, pan(clank(r, 1.0, 0.92), 0.0), h)
        place(out, pan(clank(r, 0.4, 1.05), 0.5), h + 0.17)
    # July: train whistle, chuffs, passing whoosh, crowd
    place(out, pan(steam_whistle(r, 1.3), 0.2) * 0.45, 24.75)
    place(out, pan(chuffs(r, 24.6, 28.8, 3.0, 3.6), 0.0) * 0.45, 24.6)
    place(out, widen(G.whoosh(1.6, r, peak=0.9, f_lo=150, f_hi=900, tail=0.5), r) * 0.6, 26.8)
    env = np.clip((tt(5.0) - 0.2) / 0.5, 0, 1) * np.clip((5.0 - tt(5.0)) / 0.6, 0, 1)
    place(out, G.applause(5.0, r, 28, env) * 0.5, 27.6)
    for i in range(5):
        place(out, pan(G.hurrah(r, r.uniform(110, 190), r.uniform(0.9, 1.2)), r.uniform(-0.8, 0.8)) * 0.35, 25.0 + i * 0.9 + r.uniform(0, 0.3))
    # January: cicadas + sizzle, heat
    cz = cicadas(7.4, r)
    place(out, widen(cz * np.clip(tt(7.4) / 0.6, 0, 1) * np.clip((7.4 - tt(7.4)) / 0.8, 0, 1), r) * 0.25, 31.8)
    place(out, pan(sizzle(3.0, r), 0.0) * 0.4, 35.4)
    # the crooked morning: groan, twang
    place(out, pan(metal_groan(1.6, r, 60, 110), 0.0) * 0.55, 36.3)
    place(out, pan(twang(r, 62), 0.0) * 0.8, W["torta"] - 0.03)
    # rail ends pushing: creaks
    place(out, pan(metal_groan(1.9, r, 120, 190), 0.1) * 0.4, 39.25)
    for k in range(4):
        place(out, pan(clank(r, 0.12, 1.4), 0.2), 39.5 + k * 0.42)
    # queue: inflate + pop
    place(out, pan(inflate(1.1, r), 0.0) * 0.35, W["engordar"])
    place(out, pan(boing(r), -0.3) * 0.7, W["empurrado"] - 0.02)
    # diagrams: expansion ticks, then the shove and the crash
    for k in range(5):
        place(out, pan(clank(r, 0.08, 1.6), 0.0), 47.3 + k * 0.28)
    place(out, pan(metal_groan(1.9, r, 90, 150), 0.0) * 0.5, 49.4)
    place(out, pan(boom(r), 0.0) * 1.0, W["setenta"] - 0.02)
    place(out, pan(twang(r, 50), 0.0) * 0.7, W["setenta"] - 0.02)
    # brakes: chuffs, screech, stop clank
    place(out, pan(chuffs(r, 52.3, 53.6, 3.4, 2.0), 0.0) * 0.35, 52.3)
    place(out, pan(steam_whistle(r, 0.8), 0.0) * 0.4, 52.4)
    place(out, pan(screech(1.65, r), -0.1), 52.33)
    place(out, pan(clank(r, 0.9, 0.6), 0.0), 53.9)
    place(out, pan(boom(r, 0.8) * 0.6, 0.0), 53.9)
    # dazed: tweety stars (glock flutter already in the music) + soft steam hiss
    place(out, pan(hp(r.standard_normal(ns(1.5)), 2000) * np.exp(-tt(1.5) / 0.6) * 0.15, 0.3), 54.0)
    # next day: hammer knocks the calços out, ka-ching
    for h in (57.3, 58.0, 58.95):
        place(out, pan(clank(r, 0.5, 1.0), 0.1), h)
    place(out, pan(I.glock(F(91), 0.4, r, 0.6), 0.3), 59.05)
    place(out, pan(kaching(r), 0.2) * 0.8, W["dobro"] - 0.02)
    return out


# ---------------------------------------------------------------- mix
def main():
    v = st(read_wav(os.path.join(ROOT, "voice", "voice.wav"))[0])
    v = v[:, :N] if v.shape[1] >= N else np.pad(v, ((0, 0), (0, N - v.shape[1])))
    mus = music()
    fx = sfx()
    # light room on music + sfx
    ir = make_ir(0.6, 7)
    mus = convolve_st(mus, ir)[:, :N] * 0.85 + mus * 0.6
    # duck music under the voice (smoothed voice envelope)
    env = np.abs(v[0])
    k = ns(0.12)
    env = movavg(env, k)
    talk = np.clip(env / (np.percentile(env, 90) + 1e-9), 0, 1)
    duck = 1 - 0.55 * movavg(talk, ns(0.25))
    mus = mus * duck[None, :]
    lv = integrated(v)
    mus = mus * dbg((lv - 9.5) - integrated(mus))    # music ~9.5 LU under the voice
    fx = fx * dbg((lv - 8.0) - integrated(fx))       # effects ~8 LU under the voice
    mix = v + mus + fx
    g = dbg(-14.0 - integrated(mix))
    mix, v2, m2, f2 = mix * g, v * g, mus * g, fx * g
    # look-ahead peak limiter to -1 dBTP (gain envelope: min over 5 ms, smoothed, applied with 2.5 ms look-ahead)
    from scipy.ndimage import minimum_filter1d
    ceil = dbg(-1.5)
    for _ in range(4):
        pk = np.abs(mix).max(axis=0)
        need = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
        need = minimum_filter1d(need, ns(0.005) * 2 + 1)
        gr = movavg(need, ns(0.005))
        gr = np.minimum(gr, need)
        mix = mix * gr[None, :]
        if true_peak(mix) <= -1.0:
            break
    os.makedirs(os.path.join(HERE, "out_ferrovia"), exist_ok=True)
    write_wav(os.path.join(ROOT, "public", "ferrovia_mix.wav"), mix)
    for name, x in (("voice", v2), ("music", m2), ("sfx", f2)):
        write_wav(os.path.join(HERE, "out_ferrovia", f"stem_{name}.wav"), x)
    print("LUFS mix %.1f  voice %.1f  music %.1f  sfx %.1f  TP %.1f" % (integrated(mix), integrated(v2), integrated(m2), integrated(f2), true_peak(mix)))


if __name__ == "__main__":
    main()
