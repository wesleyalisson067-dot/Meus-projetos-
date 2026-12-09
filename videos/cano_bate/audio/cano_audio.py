# Soundtrack of "O fantasma do Edificio Primavera" (56.0 s): an original comic-mystery score in D minor (pizzicato
# walking bass, brushes, vibes, a theremin-like lead) that drops out on every BUM, turns into a light "explainer" groove
# for the diagrams and resolves to D major when the air chamber fixes the pipes; plus synthesized effects on the
# picture's events (story.ts times): the pipe bangs, the flush, the cat, holy water, the plumber's steps and toolbox,
# the kitchen tap, the water train and its pile-up, the corridor runners, the gauge, the bends, the air cushion.
# Voice untouched, music ducked under it. Output: ../public/cano_mix.wav (48 kHz stereo) + stems in ./out_cano/.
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
R = rng(1971)
F = I.m2f

# word / event times (s), from voice/words.json and story.ts
W = dict(fantasma=1.82, pelo=2.56, jurava=4.16, mil=4.78, descarga=7.34, pancada=9.68, bum1=10.5, gato=11.26,
         armario=13.58, dona=14.04, padre=15.0, benzeu=15.74, canos=16.42, bum2=16.94, bento=18.22, encanador=18.86,
         abriu=19.66, fechou=21.18, bum3=22.26, isso=24.02, golpe=24.28, ariete=24.62, sabe=25.18, trem=27.78,
         valvula=28.42, fecha=28.72, para=30.42, bate=32.68, para2=35.32, amassa=36.58, pressao=38.6, dez=38.94,
         volta=40.38, mil2=41.64, curva=43.76, instalou=44.86, ar=46.68, quando2=47.68, bate2=48.06, espreme=48.92,
         almofada=49.95, nunca=50.5, bum4=51.34, ate=52.64, jura=53.52, padre2=54.12)
SHOT = [0, 2.5, 4.7, 6.4, 8.1, 11.1, 14.0, 17.567, 19.5, 22.9, 25.167, 33.4, 37.367, 40.2, 44.433, 50.5, 51.833, DUR]
BUMS = [W["bum1"], W["bum2"], W["bum3"]]
HITG = (W["bate"] - W["para"] - 0.1) / 8
HITS = [W["para"]] + [W["para"] + 0.1 + i * HITG for i in range(1, 9)]
RUN_STOP = [W["para2"] + i * 0.69 / 1.7 for i in range(6)]
_seg = [0.95, 1.9, 1.0, 1.9, 1.0, 1.9, 0.95]
_A, _B = W["volta"] - 0.1, W["curva"] + 0.25
CORNERS = [_A + (1 - sum(_seg[:i]) / sum(_seg)) * (_B - _A) for i in range(1, 7)]
BUILDING = [(2.5, 25.167), (50.5, DUR)]   # inside the building (room tone + street far away)
STUDIO = [(25.167, 50.5)]

def fe(n, a, b):
    return fades(np.ones(n), a, b)


# ---------------------------------------------------------------- music
BPM = 104.0
Q = 60 / BPM
BAR = 4 * Q
PROG_M = [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52, 55]]   # Dm, Bb, Gm, A7
ROOT_M = [38, 46, 43, 45]
PROG_D = [[50, 54, 57], [55, 59, 62], [52, 55, 59], [57, 61, 64]]       # D, G, Em, A
ROOT_D = [38, 43, 40, 45]
MEL_M = [  # 4 bars, an original creeping phrase in D minor: (beat, length, midi)
    (0, 1.5, 62), (1.5, .5, 65), (2, 1, 69), (3, 1, 70), (4, 1.5, 69), (5.5, .5, 67), (6, 2, 65),
    (8, 1.5, 67), (9.5, .5, 70), (10, 1, 74), (11, 1, 73), (12, 1, 69), (13, 1, 67), (14, 2, 61),
]
MEL_D = [  # bright answer in D major
    (0, .5, 74), (.5, .5, 76), (1, 1, 78), (2, .5, 81), (2.5, .5, 78), (3, 1, 74),
    (4, .5, 79), (4.5, .5, 78), (5, 1, 76), (6, 1, 71), (7, 1, 74),
    (8, .5, 76), (8.5, .5, 78), (9, 1, 79), (10, .5, 83), (10.5, .5, 81), (11, 1, 78),
    (12, .5, 76), (12.5, .5, 73), (13, 1, 76), (14, 2, 74),
]
SECTIONS = [(0.0, 2.5, "ghost"), (2.5, 25.167, "mystery"), (25.167, 44.433, "explain"), (44.433, 50.5, "fix"), (50.5, 55.0, "happy")]
GAPS = [(b - 0.03, b + 0.62) for b in BUMS] + [(W["bate"] - 0.02, W["bate"] + 0.5), (24.25, 25.15)]


def theremin(notes, r, vel=0.4):
    """sine lead with slow vibrato and gliding pitch between notes: notes = [(t0, dur, midi)] relative times"""
    end = max(a + d for a, d, _ in notes) + 0.3
    n = ns(end)
    t = np.arange(n) / SR
    f = np.full(n, F(notes[0][2]))
    amp = np.zeros(n)
    for a, d, m in notes:
        i0, i1 = ns(a), ns(a + d)
        f[i0:] = F(m)
        amp[i0:i1] = 1.0
    f = lp(f, 9.0)                    # portamento
    f = f * (1 + 0.012 * np.sin(TAU * 5.4 * t) * np.clip(t / 0.6, 0, 1))
    amp = lp(amp, 14.0)
    y = np.sin(phase(f)) + 0.12 * np.sin(2 * phase(f))
    return y * amp * vel


def music():
    out = np.zeros((2, N))
    for (a, b, mode) in SECTIONS:
        nb = int(np.ceil((b - a) / BAR))
        for k in range(nb):
            t0 = a + k * BAR
            ci = k % 4
            ok = lambda tz, m=0.04: tz < b - m
            if mode == "ghost":
                if k == 0:
                    place(out, I.pad([F(50), F(53), F(57), F(62)], b - a + 0.3, 0.16, R, att=0.4, rel=0.4, warm=1400.0), a)
                    place(out, pan(theremin([(0.15, 0.9, 74), (1.05, 0.5, 73), (1.55, 0.9, 69)], R, 0.22), 0.1), a)
                continue
            if mode == "mystery":
                vel = 0.55
                # pizzicato walking bass, quarters (root, fifth, octave, approach)
                root = ROOT_M[ci]
                for bt, dm in ((0, 0), (1, 7), (2, 12), (3, 11 if ci == 3 else 10)):
                    tz = t0 + bt * Q
                    if ok(tz):
                        place(out, pan(I.pluck(F(root + dm - 12 if dm >= 12 else root + dm), 0.8 * vel, R, 0.5, 0.25), -0.15), tz)
                # brushes: swish on 1 and 3, tap on 2 and 4
                for bt in range(4):
                    tz = t0 + bt * Q
                    if ok(tz):
                        place(out, pan(I.brush(0.22 * vel if bt % 2 else 0.14 * vel, R, 0.3, swish=bt % 2 == 0), 0.2), tz)
                # vibes chords on the "and" of 2
                if ok(t0 + 1.5 * Q, 0.1):
                    for m in PROG_M[ci]:
                        place(out, pan(I.vibes(F(m + 12), 0.12 * vel, R, 1.2), 0.25), t0 + 1.5 * Q)
                # theremin melody every 4 bars
                if k % 4 == 0 and k > 0:
                    notes = [(o * Q, L * Q * 0.95, m) for (o, L, m) in MEL_M if ok(t0 + o * Q, 0.3)]
                    if notes:
                        place(out, pan(theremin(notes, R, 0.16), 0.05), t0)
            if mode == "explain":
                vel = 0.45
                for bt, dm in ((0, 0), (1.5, 7), (2, 0), (3, 7)):
                    tz = t0 + bt * Q
                    if ok(tz):
                        place(out, pan(I.pluck(F(ROOT_M[ci] + dm), 0.7 * vel, R, 0.35, 0.4), -0.15), tz)
                for e8 in range(8):
                    tz = t0 + e8 * Q / 2
                    if ok(tz, 0.02):
                        place(out, pan(I.brush(0.1 * vel if e8 % 2 else 0.06 * vel, R, 0.15), 0.25), tz)
                notes = (74, 77, 81, 77) if k % 2 == 0 else (73, 76, 79, 76)
                for i, m in enumerate(notes):
                    if ok(t0 + i * Q):
                        place(out, pan(I.glock(F(m), 0.18, R, 0.9), 0.3), t0 + i * Q)
                if k % 2 == 0 and ok(t0, 0.5):
                    place(out, I.pad([F(m) for m in PROG_M[ci]], min(2 * BAR, b - t0), 0.1, R, att=0.4, rel=0.6), t0)
            if mode in ("fix", "happy"):
                vel = 0.55 if mode == "fix" else 0.75
                for bt, dm in ((0, 0), (1, 7), (2, 12), (3, 7)):
                    tz = t0 + bt * Q
                    if ok(tz):
                        place(out, pan(I.pluck(F(ROOT_D[ci] + (0 if dm == 12 else dm)), 0.8 * vel, R, 0.45, 0.4), -0.15), tz)
                for bt in range(4):
                    tz = t0 + bt * Q
                    if ok(tz):
                        place(out, pan(I.snare(0.09 * vel, R, 0.12, 1.3, 0.4) if bt % 2 else I.brush(0.12 * vel, R, 0.25), 0.2), tz)
                for bt in (0.5, 1.5, 2.5, 3.5):
                    tz = t0 + bt * Q
                    if ok(tz, 0.1):
                        for m in PROG_D[ci]:
                            place(out, pan(I.vibes(F(m + 12), 0.09 * vel, R, 0.5), 0.25), tz)
                if mode == "happy" and k == 0:
                    for (o, L, m) in MEL_D:
                        tz = t0 + o * Q
                        if ok(tz, 0.15):
                            place(out, pan(I.fife(F(m), L * Q * 0.85, 0.22 * vel, R), 0.05), tz)
                            place(out, pan(I.glock(F(m), 0.14 * vel, R, 0.8), 0.25), tz)
    # stingers
    for i, tb in enumerate(BUMS):   # each BUM: low brass hit (in the gap) + a short "uh-oh" after
        place(out, pan(I.brass(F(38 - i), 0.4, 0.8, R, "tuba") + I.brass(F(45 - i), 0.4, 0.6, R, "horn"), 0), tb + 0.02)
    place(out, pan(I.brass(F(50), 0.45, 0.85, R, "stab") + I.brass(F(53), 0.45, 0.8, R, "stab") + I.brass(F(57), 0.45, 0.8, R, "stab"), 0), W["golpe"] - 0.02)
    place(out, pan(I.timpani(F(38), 0.8, R, 1.2), 0), W["golpe"] - 0.02)
    place(out, pan(I.cymbal(0.3, R, 1.6), 0.2), W["golpe"] - 0.02)
    for i, m in enumerate((74, 78, 81)):              # "ten times"
        place(out, pan(I.glock(F(m), 0.4, R, 1.0), 0.2), W["dez"] + i * 0.06)
    for tz, vv in I.snare_roll(W["instalou"], W["quando2"] - 0.05, 0.04, 0.22, R):
        place(out, pan(I.snare(vv, R, 0.18, 1.0, 1.0, True), -0.05), tz)
    for i, m in enumerate((86, 90, 93, 98)):          # the pillow: sparkle
        place(out, pan(I.glock(F(m), 0.4, R, 1.2), 0.2), W["almofada"] + i * 0.06)
    # ending button: D major chord + timpani + cymbal
    endt = 54.95
    for m in (62, 66, 69, 74):
        place(out, pan(I.vibes(F(m), 0.4, R, 1.2), 0.1), endt)
    place(out, pan(I.brass(F(50), 0.5, 0.8, R, "stab") + I.brass(F(57), 0.5, 0.7, R, "stab"), 0), endt)
    place(out, pan(I.timpani(F(38), 0.9, R, 1.0), 0), endt)
    place(out, pan(I.cymbal(0.4, R, 1.0), 0.3), endt)
    t = np.arange(N) / SR
    gate = np.ones(N)
    for a, b in GAPS:
        gate *= 1 - np.clip((t - a + 0.02) / 0.02, 0, 1) * np.clip((b - t) / 0.05, 0, 1)
    return out * gate[None, :]


# ---------------------------------------------------------------- sfx
PIPE_MODES = [(182, 0.6, 0.5), (471, 0.45, 0.35), (893, 0.35, 0.25), (1452, 0.25, 0.18), (2210, 0.15, 0.1)]


def pipe_bang(r, big=1.0):
    """water hammer: a hard thud in the wall plus the iron pipe ringing"""
    d = 1.6
    t = tt(d)
    nz = r.standard_normal(len(t))
    thud = np.exp(-t / 0.09) * np.sin(phase(52 * (1 + 0.6 * np.exp(-t / 0.02)))) * 1.6
    knock = lp(nz, 900) * np.exp(-t / 0.025) * 1.2
    ring = modal(d, [(f * r.uniform(0.98, 1.02), a, tau * (0.6 + 0.4 * big)) for f, a, tau in PIPE_MODES], r)
    return (thud + knock + ring * 0.7) * big


def pipe_knock(r, a=1.0):
    d = 0.6
    t = tt(d)
    y = modal(d, [(f * 1.3 * r.uniform(0.96, 1.04), aa, tau * 0.4) for f, aa, tau in PIPE_MODES], r)
    y += lp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.012)
    y += np.exp(-t / 0.05) * np.sin(phase(90 * (1 + 0.4 * np.exp(-t / 0.01)))) * 0.6
    return y * a


def water_run(dur, r, bright=1.0):
    n = ns(dur)
    nz = r.standard_normal(n)
    y = bp(nz, 500, 4000 * bright, 2) * (0.7 + 0.3 * smooth_noise(n, r, 6))
    y += bp(r.standard_normal(n), 150, 600, 1) * 0.5 * (0.6 + 0.4 * smooth_noise(n, r, 2))
    return y * fe(n, 0.05, 0.15)


def flush(r, dur=2.8):
    n = ns(dur)
    t = np.arange(n) / SR
    y = water_run(dur, r, 0.8) * (1.3 * np.exp(-t / 1.2) + 0.25)
    y += G.bubbles(dur, r, 30, 250, 1400) * np.clip((t - 0.8) / 0.4, 0, 1) * 0.5
    lever = G.clink(r, f0=1600, dur=0.15, bright=0.6) * 0.6
    y[:len(lever)] += lever
    return y * fe(n, 0.01, 0.6)


def meow_screech(r):
    d = 0.75
    n = ns(d)
    t = np.arange(n) / SR
    f0 = 620 * np.interp(t, [0, 0.12, 0.45, d], [1.0, 1.7, 1.55, 0.9])
    forms = G.vowel_track(n, [(0, "U"), (0.1, "a"), (0.5, "A"), (d, "u")])
    amp = np.clip(t / 0.03, 0, 1) * np.clip((d - t) / 0.2, 0, 1)
    return G.vox(f0, forms, amp, r, 1.6, tilt=0.8, breath=0.4, fmax=7000.0)


def ghost_oo(r, d=1.0):
    n = ns(d)
    t = np.arange(n) / SR
    f0 = 210 * (1 + 0.05 * np.sin(TAU * 4.5 * t)) * np.interp(t, [0, d * 0.5, d], [0.9, 1.15, 0.8])
    forms = G.vowel_track(n, [(0, "u"), (d, "u")])
    amp = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
    return G.vox(f0, forms, amp, r, 1.0, tilt=1.4, breath=0.5)


def drip(r, a=1.0):
    d = 0.12
    t = tt(d)
    f = r.uniform(900, 1500) * (1 + 0.8 * t / d)
    return np.sin(phase(f)) * np.exp(-t / 0.025) * a


def boing(r, f0=180.0, d=0.9, a=1.0):
    t = tt(d)
    f = f0 * (1 + 0.25 * np.sin(TAU * 11 * t) * np.exp(-t / 0.35))
    return np.sin(phase(f)) * np.exp(-t / 0.3) * a


def laugh(r, base, dur=1.4):
    n = ns(dur)
    t = np.arange(n) / SR
    rate = r.uniform(5.5, 7.0)
    burst = np.clip(np.sin(TAU * rate * t), 0, 1) ** 1.5
    f0 = base * (1.35 - 0.35 * t / dur) * (1 + 0.08 * np.sin(TAU * rate * t))
    forms = G.vowel_track(n, [(0, "a"), (dur, "a")])
    amp = burst * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)
    return G.vox(f0, forms, amp, r, 1.0, tilt=1.0, breath=0.45)


def ratchet(dur, r, rate=14.0):
    n = ns(dur)
    y = np.zeros(n)
    k = 0.0
    while k < dur - 0.03:
        c = G.clink(r, f0=r.uniform(2500, 3200), dur=0.04, bright=0.5) * 0.5
        i = ns(k)
        y[i:i + len(c)] += c[: n - i]
        k += 1 / rate * (1.0 if int(k * rate) % 6 < 4 else 2.2)
    return y


def env_box(n, a, b, fade=0.4):
    t = np.arange(n) / SR
    return np.clip((t - a) / fade, 0, 1) * np.clip((b - t) / fade, 0, 1)


def sfx():
    out = np.zeros((2, N))
    r = R
    # ambience: dusk street (crickets, breeze) in shot 1; inside the building a room tone with the street far away;
    # the diagram studio: soft room tone
    place(out, G.breeze(2.6, r, 0.25) * 0.3, 0.0)
    place(out, widen(G.crickets(2.6, r, 3) * env_box(ns(2.6), 0, 2.6, 0.2) * 0.05, r), 0.0)
    bld = np.zeros(N)
    for a, b in BUILDING:
        bld = np.maximum(bld, env_box(N, a, b, 0.2))
    room = lp(r.standard_normal(N), 350) * 0.025
    street = lp(G.babble(DUR, r, 160, 1.0, 3.5, 0.6), 1800) * 0.025 + lp(r.standard_normal(N), 900) * 0.01
    place(out, widen((room + street) * bld, r), 0.0)
    place(out, widen(G.bird_chirps(DUR, r, 0.35, "sparrow") * bld * 0.04, r), 0.0)
    std = np.zeros(N)
    for a, b in STUDIO:
        std = np.maximum(std, env_box(N, a, b, 0.2))
    place(out, lp(r.standard_normal(N), 300) * std * 0.02, 0.0)
    # transitions
    for tm, pk in ((2.4, 0.3), (4.6, 0.3), (W["sabe"] - 0.1, 0.4), (33.3, 0.3), (37.25, 0.3), (40.1, 0.3), (44.33, 0.35), (50.4, 0.3)):
        place(out, widen(G.whoosh(0.55, r, peak=pk), r) * 0.45, tm)
    # the ghost at the window
    place(out, pan(ghost_oo(r, 1.1), 0.3) * 0.25, W["fantasma"] - 0.1)
    # the flush on the third floor, the water down the riser
    place(out, pan(flush(r), -0.2) * 0.45, W["descarga"] - 0.12)
    place(out, pan(water_run(2.3, r, 0.6), -0.3) * 0.12, 8.1)
    # the three BUMs: bang + the building rattles (frames, dishes)
    for i, tb in enumerate(BUMS):
        place(out, pan(pipe_bang(r, 1.0 + 0.1 * i), -0.1), tb - 0.01)
        place(out, widen(G.rattle(0.6, r, 40) * np.exp(-tt(0.6) / 0.25) * 0.5, r), tb + 0.02)
        place(out, pan(G.clink(r, f0=2900, dur=0.3, bright=0.8), 0.4) * 0.3, tb + 0.08)
    # the residents jump and gasp on the first BUM
    for k in range(4):
        place(out, pan(G.whoa(r, r.uniform(120, 260), 0.35), r.uniform(-0.6, 0.6)) * 0.12, W["bum1"] + 0.15 + 0.05 * k)
    # the cat: a screech and a tail-swish
    place(out, pan(meow_screech(r), 0.25) * 0.35, 11.2)
    place(out, pan(meow_screech(r), 0.25) * 0.18, 12.4)
    # the priest: Latin murmur, holy water drops
    place(out, pan(lp(G.babble(1.7, r, 110, 0.95, 3.2, 0.8), 2200), -0.3) * 0.12, 15.1)
    for k in range(14):
        place(out, pan(drip(r, r.uniform(0.3, 0.7)), r.uniform(-0.3, 0.4)) * 0.4, W["benzeu"] + 0.05 + k * 0.08 + r.uniform(0, 0.04))
    place(out, pan(G.whoa(r, 140, 0.4), -0.3) * 0.15, W["bum2"] + 0.12)
    # seu Bento arrives: steps, toolbox rattling, sets it down
    for k in range(5):
        place(out, pan(G.stroll_step(r, 0.4), 0.1) * 0.45, 17.6 + k * 0.27)
        place(out, pan(G.rattle(0.12, r, 60), 0.2) * 0.12, 17.62 + k * 0.27)
    place(out, pan(G.clink(r, f0=900, dur=0.2, bright=0.5), 0.2) * 0.4, 18.75)
    # the kitchen tap: squeak open, water, slam shut, BUM
    place(out, pan(G.creak(0.25, r, 300, 420, scale=2.0), 0.1) * 0.25, W["abriu"] - 0.12)
    place(out, pan(water_run(W["fechou"] - W["abriu"] + 0.05, r, 1.0), 0.1) * 0.35, W["abriu"] + 0.05)
    place(out, pan(G.clink(r, f0=1300, dur=0.25, bright=0.7), 0.1) * 0.5, W["fechou"] - 0.03)
    # wrench clink
    place(out, pan(G.clink(r, f0=2400, dur=0.35, bright=1.0), -0.2) * 0.35, W["isso"])
    # diagram 1: the water train runs (soft chug per wagon), the valve wheel squeaks, the gate clanks, the pile-up
    place(out, pan(water_run(W["para"] - 25.2, r, 0.5), 0.0) * 0.1, 25.2)
    k = 25.3
    while k < W["para"] - 0.1:
        place(out, pan(lp(r.standard_normal(ns(0.08)), 400) * np.exp(-tt(0.08) / 0.02), 0.0) * 0.3, k)
        k += 0.873
    place(out, pan(G.creak(0.35, r, 160, 260, scale=1.5), 0.25) * 0.35, W["valvula"])
    place(out, pan(pipe_knock(r, 0.6), 0.3), W["fecha"] + 0.15)
    for i, th in enumerate(HITS):
        a = 0.45 + 0.07 * i
        place(out, pan(pipe_knock(r, a), 0.25 - 0.06 * i), th - 0.01)
    place(out, pan(pipe_bang(r, 1.1), 0.0), W["bate"] - 0.01)
    # corridor: running steps, each one bumps into the one in front ("oof"), the squash
    k = 33.45
    while k < RUN_STOP[-1]:
        place(out, pan(G.stroll_step(r, 0.2), r.uniform(-0.2, 0.2)) * 0.3, k)
        k += 0.17
    for i, ts in enumerate(RUN_STOP):
        place(out, pan(G.push_thump(r), 0.0) * 0.4, ts)
        if i > 0:
            place(out, pan(G.oof(r, "oof"), r.uniform(-0.3, 0.3)) * 0.22, ts + 0.02)
    place(out, pan(G.oof(r, "ugh", base=170), 0.0) * 0.3, W["amassa"])
    # the gauge: rising creak, needle slams and wobbles
    place(out, pan(G.creak(0.4, r, 150, 400, scale=1.6), 0.0) * 0.3, W["pressao"] - 0.1)
    place(out, pan(boing(r, 420, 0.9), 0.1) * 0.25, W["pressao"] + 0.2)
    # the zigzag: the wave runs back (a whoosh) and each bend jolts
    place(out, widen(G.whoosh(_B - _A + 0.3, r, peak=0.25, f_lo=200, f_hi=1500), r) * 0.35, _A)
    for i, tc in enumerate(sorted(CORNERS)):
        place(out, pan(pipe_knock(r, 0.7), 0.4 if i % 2 else -0.4), tc - 0.01)
        place(out, pan(G.rattle(0.3, r, 50), 0.4 if i % 2 else -0.4) * 0.15, tc)
    # the air chamber: wrench ratchet, air hiss, the gate shuts on the cushion: a soft squash + low boing, no bang
    place(out, pan(ratchet(W["ar"] - W["instalou"] - 0.2, r), 0.3) * 0.5, W["instalou"] + 0.05)
    place(out, pan(hp(r.standard_normal(ns(0.5)), 3000) * fe(ns(0.5), 0.05, 0.3) * 0.15, 0.2), W["ar"])
    place(out, pan(water_run(W["quando2"] - 44.5 + 0.5, r, 0.5), 0.0) * 0.08, 44.5)
    place(out, pan(G.creak(0.3, r, 160, 260, scale=1.5), 0.25) * 0.3, W["quando2"] - 0.1)
    place(out, pan(boing(r, 95, 1.2), 0.0) * 0.45, W["bate2"])
    place(out, pan(lp(r.standard_normal(ns(0.6)), 700) * fe(ns(0.6), 0.15, 0.4) * 0.3, 0.0), W["espreme"] - 0.2)
    # the calm building, Marta laughs, the priest chuckles
    place(out, pan(laugh(r, 230, 1.2), -0.2) * 0.2, W["ate"] + 0.1)
    place(out, pan(laugh(r, 120, 1.0), 0.25) * 0.15, W["jura"] + 0.2)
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
    fx = fx * dbg((lv - 7.0) - integrated(fx))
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
    os.makedirs(os.path.join(HERE, "out_cano"), exist_ok=True)
    write_wav(os.path.join(ROOT, "public", "cano_mix.wav"), mix)
    for name, x in (("voice", v2), ("music", m2), ("sfx", f2)):
        write_wav(os.path.join(HERE, "out_cano", f"stem_{name}.wav"), x)
    print("LUFS mix %.1f  voice %.1f  music %.1f  sfx %.1f  TP %.1f" % (integrated(mix), integrated(v2), integrated(m2), integrated(f2), true_peak(mix)))


if __name__ == "__main__":
    main()
