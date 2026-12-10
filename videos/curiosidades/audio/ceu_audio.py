# Soundtrack of "O céu laranja da Lia": a classroom (kids murmuring, brush strokes, chalk), a buzzer-like "errado"
# stab, the explainer with a glassy prism shimmer, photon pings bouncing off molecules, a pinball table (bumper dings,
# flippers), an open meadow (birds, breeze), the warm sunset, the "nota dez" fanfare and the cold wind of Mars.
from common_audio import *

NAME = "ceu"
DUR = 1320 / 30
N = ns(DUR)
R = rng(7707)
W = words(NAME)
CLASS = [(0, W["sabe"]), (W["a6"], W["e13"])]
STUDIO = [(W["sabe"], W["entao"]), (W["mas2"], W["so"])]
MEADOW = [(W["entao"], W["mas2"]), (W["so"], W["a6"])]
MARS = [(W["e13"], DUR)]


def music():
    out = np.zeros((2, N))
    r = R
    story_theme(out, r, 0.1, W["sabe"] - 0.1, 0.7, "D")
    sting(out, r, W["errado"] - 0.02, notes=(55, 58, 61), vel=0.4, timp=False, cym=False)
    sparkle(out, r, W["depende"])
    explainer(out, r, W["sabe"] + 0.1, W["so"] - 0.1, key="G")
    sparkle(out, r, W["mistura"], (84, 86, 88, 91, 93, 96))
    story_theme(out, r, W["so"] + 0.1, W["e13"] - 0.2, 0.6, "D")
    sting(out, r, W["dez"] - 0.02, vel=0.45)
    sparkle(out, r, W["azul5"], (91, 88, 84, 79))
    sting(out, r, W["marte"] - 0.02, notes=(50, 57, 62, 66), vel=0.4, cym=True)
    explainer(out, r, W["marte"] + 0.6, DUR - 0.9, key="D", bpm=100)
    button(out, r, DUR - 0.85)
    return out


def sfx():
    out = np.zeros((2, N))
    r = R
    # beds
    place(out, widen(G.babble(DUR, r, 260, 1.2, rate=4.0, active=0.5) * mask(N, CLASS), r) * 0.018, 0.0)
    place(out, lp(r.standard_normal(N), 220) * mask(N, STUDIO) * 0.02, 0.0)
    place(out, G.bird_chirps(DUR, r, 0.35) * mask(N, MEADOW) * 0.04, 0.0)
    place(out, G.breeze(DUR, r, 0.5) * mask(N, MEADOW)[None, :] * 0.05, 0.0)
    place(out, G.breeze(DUR, r, 1.0, gust=0.3, bright=500) * mask(N, MARS)[None, :] * 0.09, 0.0)
    for tm in (W["a2"], W["a3"], W["sabe"], W["quando"], W["e3"], W["e7"], W["entao"], W["mas2"], W["o7"], W["so"],
               W["a6"], W["ai"], W["e13"]):
        whoosh(out, r, tm - 0.15, 0.3, 0.2)
    # brush strokes on the canvas
    for k in range(7):
        n = ns(0.22)
        stroke = bp(r.standard_normal(n), 1500, 5000, 1) * fe(n, 0.06, 0.12)
        place(out, pan(stroke, -0.2) * 0.06, 0.25 + 0.3 * k)
    # the sun beam hum through the prism, then the glassy split
    n = ns(W["quando"] - W["luz"])
    xx = np.arange(n) / SR
    beam = (np.sin(2 * np.pi * 220 * xx) + 0.5 * np.sin(2 * np.pi * 330 * xx)) * fe(n, 0.3, 0.3) * 0.02
    place(out, np.stack([beam, beam]), W["luz"])
    for k in range(6):
        place(out, pan(ding(r, 1800 + 260 * k, 0.5), -0.4 + 0.16 * k) * 0.05, W["mistura"] + 0.05 * k)
    # photons pinging off molecules
    for k in range(14):
        place(out, pan(plink(r, r.uniform(2200, 3400), 0.7), r.uniform(-0.6, 0.6)) * 0.06, W["bate"] + 0.18 * k)
    for k in range(10):
        place(out, pan(plink(r, r.uniform(2600, 3800), 0.7), r.uniform(-0.7, 0.7)) * 0.05, W["quica"] + 0.2 * k)
    # pinball: flipper clacks + bumper dings
    for k in range(2):
        place(out, pan(knock(r, 420), -0.3 + 0.6 * k) * 0.25, W["jogar"] + 0.25 * k)
    for k in range(12):
        place(out, pan(ding(r, (1320, 1568, 1760, 2093)[k % 4], 0.35), r.uniform(-0.6, 0.6)) * 0.08, W["bolinhas"] + 0.2 * k)
    # the noon vs late-afternoon paths: a soft rising tone along the long path
    n = ns(1.2)
    xr = np.arange(n) / SR
    place(out, pan(np.sin(phase(300 + 300 * xr / 1.2)) * fe(n, 0.2, 0.3) * 0.04, 0.2), W["atravessa"])
    # blue puffs left on the way
    for k in range(6):
        place(out, pan(pop(r, 900 + 120 * k), 0.4 - 0.15 * k) * 0.08, W["azul4"] + 0.15 * k)
    # the classroom: chalk tick for the 10, paper rustle for the new drawing, a little gasp
    for k in range(3):
        place(out, pan(tick(r), -0.2) * 0.2, W["dez"] - 0.3 + 0.08 * k)
    n = ns(0.35)
    place(out, pan(bp(r.standard_normal(n), 2000, 7000, 1) * fe(n, 0.05, 0.2), 0.2) * 0.06, W["entregou"])
    place(out, pan(G.whoa(r, 240, 0.5), -0.2) * 0.07, W["azul5"] + 0.3)
    # Mars: rover servo whirr
    n = ns(0.9)
    xm = np.arange(n) / SR
    whirr = np.sin(phase(500 + 200 * np.sin(2 * np.pi * 2 * xm))) * fe(n, 0.1, 0.3) * 0.03
    place(out, pan(whirr, 0.2), W["la"])
    return out


if __name__ == "__main__":
    mix_and_write(NAME, N, music(), sfx())
