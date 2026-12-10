# Soundtrack of "O piruá do seu Ademar": a sunny square (birds, kids' babble, the cart's popcorn popping), the
# explainer groove in the studio with a sizzle that grows, a pressure whine rising to the big POC, the sad hiss of
# the piruá, and a cash-register ding for the ending.
from common_audio import *

NAME = "pipoca"
DUR = 1275 / 30
N = ns(DUR)
R = rng(3303)
W = words(NAME)
SQUARE = [(0, W["sabe"]), (W["seu2"], DUR)]
STUDIO = [(W["sabe"], W["seu2"])]


def corn(r, big=1.0):
    """one kernel popping: a short dry noise snap with a little low body"""
    d = 0.09
    x = tt(d)
    n = hp(lp(r.standard_normal(len(x)), 4500), 700) * np.exp(-x / 0.008)
    body = np.sin(phase(np.full(len(x), r.uniform(220, 380)))) * np.exp(-x / 0.02) * 0.6
    return (n + body) * 0.8 * big


def popping(out, r, a, b, rate, g):
    tm = a
    while tm < b:
        place(out, pan(corn(r, r.uniform(0.4, 1.0)), r.uniform(-0.5, 0.5)) * g, tm)
        tm += r.exponential(1.0 / rate)


def music():
    out = np.zeros((2, N))
    r = R
    story_theme(out, r, 0.1, W["um"], 0.75, "F")
    sting(out, r, W["pirua"], (65, 68, 72, 77), 0.35, timp=False)
    story_theme(out, r, W["um"] + 0.1, W["sabe"] - 0.1, 0.6, "F", minor=True)
    explainer(out, r, W["sabe"] + 0.1, W["la2"], key="C")
    snare_roll(out, r, W["la2"], W["poc"] - 0.05, 0.1, 0.7)
    sting(out, r, W["poc"], (60, 64, 67, 72), 0.6, timp=True)
    sparkle(out, r, W["crocante"])
    explainer(out, r, W["e6"] + 0.1, W["seu2"] - 0.1, key="A", bpm=100)
    sad_trombone(out, r, W["apitar"] + 0.1)
    story_theme(out, r, W["seu2"] + 0.4, DUR - 0.9, 0.75, "F")
    button(out, r, DUR - 0.85)
    return out


def sfx():
    out = np.zeros((2, N))
    r = R
    place(out, G.bird_chirps(DUR, r, 0.5) * mask(N, SQUARE) * 0.06, 0.0)
    place(out, widen(G.babble(DUR, r, 260, 1.2, rate=4.5, active=0.5) * mask(N, SQUARE), r) * 0.035, 0.0)
    place(out, lp(r.standard_normal(N), 250) * mask(N, STUDIO) * 0.02, 0.0)
    # the cart keeps popping in the square
    popping(out, r, 0.0, W["mas"] + 0.3, 9, 0.18)
    popping(out, r, W["agora"], DUR - 0.5, 6, 0.12)
    for tm in (W["mas"], W["um"], W["sabe"], W["dentro"], W["no2"], W["a3"], W["o3"], W["e6"], W["o6"], W["seu2"], W["agora"]):
        whoosh(out, r, tm - 0.15, 0.3, 0.22)
    # the client: a grumble and the bag slapped on the counter
    place(out, pan(G.oof(r, "ugh", 120), 0.2) * 0.12, W["devolveu"])
    place(out, pan(knock(r, 160), 0.2) * 0.4, W["exigiu"] - 0.05)
    # the pressure cooker hiss for the comparison
    place(out, pan(hiss(r, 1.0), -0.3) * 0.1, W["panelinha"])
    # the drop: a tiny plink; fire whoosh + sizzle that grows; a whine rising with the pressure
    place(out, pan(plink(r, 2400), 0.0) * 0.25, W["gotinha"])
    place(out, widen(G.whoosh(0.9, r, peak=0.4, f_lo=200, f_hi=900), r) * 0.35, W["fogo"] - 0.1)
    a, b = W["fogo"], W["poc"]
    n = ns(b - a)
    x = np.arange(n) / SR
    sizzle = hp(r.standard_normal(n), 3000) * (0.02 + 0.08 * (x / x[-1]) ** 2) * (1 + 0.5 * np.sin(2 * np.pi * 13 * x))
    place(out, widen(sizzle, r), a)
    a2 = W["a3"]
    n2 = ns(b - a2)
    x2 = np.arange(n2) / SR
    f = 300 + 1300 * (x2 / x2[-1]) ** 1.6
    whine = np.sin(phase(f)) * (0.02 + 0.06 * (x2 / x2[-1])) * fe(n2, 0.3, 0.01)
    place(out, pan(whine, 0.0), a2)
    # POC!
    place(out, pan(corn(r, 3.0), 0.0) * 0.6, W["poc"] - 0.02)
    place(out, widen(lp(boom(r, 1.2, 0.6), 900), r) * 0.35, W["poc"] - 0.02)
    place(out, pan(pop(r, 600), 0.0) * 0.3, W["estufa"])
    # the piruá: a leaky hiss puffing out
    for k in range(5):
        place(out, pan(hiss(r, 0.35), 0.2) * 0.07, W["escapa"] + 0.45 * k)
    # the idea and the price
    place(out, pan(ding(r, 2093, 0.6), 0.0) * 0.18, W["resolveu"])
    place(out, pan(ding(r, 1568, 0.5), 0.0) * 0.2, W["dobro"])
    place(out, pan(ding(r, 2093, 0.8), 0.0) * 0.2, W["dobro"] + 0.12)
    place(out, pan(G.whoa(r, 200, 0.7), 0.3) * 0.08, W["pelo"] + 0.3)
    return out


if __name__ == "__main__":
    mix_and_write(NAME, N, music(), sfx())
