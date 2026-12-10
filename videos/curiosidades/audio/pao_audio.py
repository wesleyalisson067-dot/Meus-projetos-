# Soundtrack of "O pão de pedra da dona Neide": a cosy kitchen (fridge hum, door thunks), two wooden TOC knocks,
# the explainer with a warm oven roar / crackle and a cold shimmer, a disco groove that stops dead with a record
# scratch, a frozen hush, the oven ding, and a crunchy toast at the end.
from common_audio import *

NAME = "pao"
DUR = 1425 / 30
N = ns(DUR)
R = rng(6606)
W = words(NAME)
KITCHEN = [(0, W["sabe"]), (W["e8"], W["porque"]), (W["a6"], DUR)]
STUDIO = [(W["sabe"], W["e6"]), (W["porque"], W["a6"])]
PARTY = [(W["e6"], W["acabou"])]


def disco(out, r, a, b, bpm=120):
    """four-on-the-floor kick + offbeat hats + a bass line"""
    beat = 60 / bpm
    tm, k = a, 0
    notes = [41, 41, 44, 46]
    while tm < b - 0.05:
        n = ns(0.18)
        x = np.arange(n) / SR
        kick = np.sin(phase(60 + 90 * np.exp(-x / 0.03))) * np.exp(-x / 0.12)
        place(out, pan(kick, 0.0) * 0.35, tm)
        hat = hp(r.standard_normal(ns(0.05)), 7000) * np.exp(-np.arange(ns(0.05)) / SR / 0.012)
        place(out, pan(hat, 0.3) * 0.08, tm + beat / 2)
        f = 440 * 2 ** ((notes[(k // 2) % 4] - 69) / 12)
        nb = ns(beat * 0.45)
        xb = np.arange(nb) / SR
        bass = np.tanh(2 * np.sin(phase(np.full(nb, f)))) * np.exp(-xb / 0.15)
        place(out, pan(bass, -0.1) * 0.12, tm + (beat / 2 if k % 2 else 0))
        tm += beat
        k += 1


def music():
    out = np.zeros((2, N))
    r = R
    story_theme(out, r, 0.1, W["no"], 0.7, "F")
    sad_trombone(out, r, W["pedra"] + 0.1)
    explainer(out, r, W["sabe"] + 0.1, W["e6"], key="C")
    sparkle(out, r, W["macio"])
    sparkle(out, r, W["cristal"], (88, 91, 95, 100))
    disco(out, r, W["e6"] + 0.05, W["acabou"] + 0.05)
    explainer(out, r, W["e8"] + 0.1, W["a6"] - 0.1, key="F", bpm=104)
    story_theme(out, r, W["a6"] + 0.1, DUR - 0.9, 0.75, "F")
    button(out, r, DUR - 0.85)
    return out


def sfx():
    out = np.zeros((2, N))
    r = R
    x = np.arange(N) / SR
    hum = (np.sin(2 * np.pi * 60 * x) + 0.4 * np.sin(2 * np.pi * 120 * x)) * 0.01
    place(out, np.stack([hum, hum]) * mask(N, KITCHEN)[None, :], 0.0)
    place(out, G.bird_chirps(DUR, r, 0.25) * mask(N, KITCHEN) * 0.03, 0.0)
    place(out, lp(r.standard_normal(N), 250) * mask(N, STUDIO) * 0.02, 0.0)
    place(out, widen(G.babble(DUR, r, 220, 1.1, rate=4.5, active=0.6) * mask(N, PARTY), r) * 0.03, 0.0)
    for tm in (W["e"], W["no"], W["o3"], W["sabe"], W["quando"], W["depois"], W["e5"], W["e6"], W["no3"], W["e8"], W["porque"], W["a6"], W["agora"], W["e9"]):
        whoosh(out, r, tm - 0.15, 0.3, 0.2)
    # the fridge: door open, bread in, door shut
    place(out, pan(hiss(r, 0.3), 0.3) * 0.05, 0.3)
    place(out, pan(knock(r, 120), 0.3) * 0.35, W["e"] - 0.4)
    # the stone bread: a dull thud in her hand, the two knocks on the table
    place(out, pan(knock(r, 200), 0.0) * 0.3, W["pedra"])
    place(out, pan(knock(r, 260), -0.1) * 0.7, W["toc"] - 0.02)
    place(out, pan(knock(r, 240), -0.1) * 0.7, W["toc2"] - 0.02)
    place(out, pan(G.whoa(r, 240, 0.5), 0.2) * 0.08, W["toc2"] + 0.25)
    # the oven: a roar + crackle; water drops plink in; cold shimmer when the rows form; squeeze plops
    n = ns(W["depois"] - W["assa"])
    xx = np.arange(n) / SR
    roar = lp(r.standard_normal(n), 400) * fe(n, 0.3, 0.4) * 0.12
    place(out, widen(roar, r), W["assa"])
    for k in range(6):
        place(out, pan(plink(r, 1400 + 200 * k, 0.6), -0.4 + 0.15 * k) * 0.1, W["segura"] + 0.1 * k)
    for k in range(8):
        place(out, pan(ding(r, 2400 + 300 * (k % 4), 0.3), -0.3 + 0.1 * k) * 0.04, W["arrumar"] + 0.12 * k)
    for k in range(6):
        place(out, pan(pop(r, 700 + 80 * k), -0.4 + 0.15 * k) * 0.12, W["espreme"] + 0.1 * k)
    # the chart bars rising
    place(out, pan(np.sin(phase(300 + 600 * np.arange(ns(0.8)) / SR / 0.8)) * fe(ns(0.8), 0.1, 0.2) * 0.05, 0.0), W["tres"] - 0.3)
    # the record scratch when the music stops; running feet; the freeze
    n = ns(0.45)
    xs = np.arange(n) / SR
    scratch = hp(r.standard_normal(n), 800) * np.sin(2 * np.pi * (6 + 20 * xs) * xs) ** 2 * fe(n, 0.02, 0.1)
    place(out, pan(scratch, 0.0) * 0.4, W["acabou"] - 0.05)
    for k in range(10):
        place(out, pan(G.stroll_step(r), r.uniform(-0.5, 0.5)) * 0.1, W["cada"] + 0.12 * k)
    for k in range(8):
        place(out, pan(crack(r, 0.05, 0.3), r.uniform(-0.5, 0.5)) * 0.12, W["freezer"] + 0.08 * k)
    # the hot oven: ding, roar, then the rows break up
    place(out, pan(ding(r, 1760, 0.8), -0.2) * 0.2, W["forno"])
    n = ns(W["porque"] - W["forno"])
    place(out, widen(lp(r.standard_normal(n), 400) * fe(n, 0.2, 0.3) * 0.1, r), W["forno"])
    for k in range(6):
        place(out, pan(pop(r, 500 + 90 * k), -0.3 + 0.12 * k) * 0.1, W["desmancha"] + 0.1 * k)
    place(out, pan(ding(r, 2093, 0.6), 0.0) * 0.15, W["aprendeu"])
    # freezer door, then crunchy toast
    place(out, pan(knock(r, 130), 0.3) * 0.35, W["freezer2"] + 0.2)
    for k in range(3):
        n = ns(0.12)
        crunch = hp(r.standard_normal(n), 2000) * np.exp(-np.arange(n) / SR / 0.03)
        place(out, pan(crunch, -0.1) * 0.35, W["torrada"] + 0.1 + 0.25 * k)
    return out


if __name__ == "__main__":
    mix_and_write(NAME, N, music(), sfx())
