# Soundtrack of "A garrafa do Juninho": a quiet kitchen (fridge hum, the freezer door), night crickets and snoring,
# the BANG with glass raining down, the explainer groove with icy chimes, the ice creaking in the bottle and the
# second burst, a wintry lake with bubbles, and a little bow at the end.
from common_audio import *

NAME = "congelador"
DUR = 1330 / 30
N = ns(DUR)
R = rng(4404)
W = words(NAME)
KITCHEN = [(0, W["sabe"]), (W["a7"], W["os3"])]
NIGHT = [(W["e"], W["o2"])]
STUDIO = [(W["sabe"], W["e7"])]
LAKE = [(W["e7"], W["a7"]), (W["os3"], DUR)]


def music():
    out = np.zeros((2, N))
    r = R
    story_theme(out, r, 0.1, W["e"], 0.7, "E")
    sting(out, r, W["pa"], (64, 67, 71, 76), 0.6, timp=True)
    story_theme(out, r, W["acordou"] + 0.3, W["sabe"] - 0.1, 0.55, "E", minor=True)
    explainer(out, r, W["sabe"] + 0.1, W["a3"], vibes=True, key="A")
    sparkle(out, r, W["nove"])
    sparkle(out, r, W["mel"], (88, 91, 95, 100))
    snare_roll(out, r, W["a3"] + 0.3, W["estourou"] - 0.05, 0.08, 0.6)
    sting(out, r, W["estourou"], (59, 62, 66, 71), 0.55, timp=True)
    explainer(out, r, W["e6"] + 0.1, W["a7"] - 0.1, vibes=True, key="E", bpm=104)
    story_theme(out, r, W["a7"] + 0.1, DUR - 0.9, 0.7, "E")
    button(out, r, DUR - 0.85)
    return out


def glass_rain(out, r, t0, n=18, g=0.2):
    for k in range(n):
        place(out, pan(plink(r, r.uniform(2500, 5200), r.uniform(0.4, 1.0)), r.uniform(-0.6, 0.6)) * g, t0 + 0.05 + r.exponential(0.25))


def sfx():
    out = np.zeros((2, N))
    r = R
    # fridge hum in the kitchen, crickets at night, a cold studio air, the wintry wind at the lake
    x = np.arange(N) / SR
    hum = (np.sin(2 * np.pi * 60 * x) + 0.4 * np.sin(2 * np.pi * 120 * x)) * 0.012
    place(out, np.stack([hum, hum]) * (mask(N, KITCHEN) + mask(N, NIGHT))[None, :], 0.0)
    place(out, G.crickets(DUR, r, 3) * mask(N, NIGHT) * 0.05, 0.0)
    place(out, lp(r.standard_normal(N), 250) * mask(N, STUDIO) * 0.02, 0.0)
    place(out, G.breeze(DUR, r, 0.7, 0.3, 600) * mask(N, LAKE)[None, :] * 0.25, 0.0)
    for tm in (W["e"], W["o2"], W["sabe"], W["mas"], W["as"], W["e4"], W["a3"], W["e6"], W["e7"], W["e8"], W["a7"], W["os3"]):
        whoosh(out, r, tm - 0.15, 0.3, 0.22)
    # the freezer door opens and shuts (the bottle goes in)
    place(out, pan(knock(r, 140), 0.3) * 0.3, W["congelador"] + 0.2)
    place(out, pan(hiss(r, 0.3), 0.3) * 0.05, W["congelador"] + 0.3)
    place(out, pan(knock(r, 120), 0.3) * 0.4, W["minutinhos"] + 0.3)
    # snoring
    for k in range(2):
        t0 = W["dormiu"] + 0.3 + 0.8 * k
        n = ns(0.6)
        xx = np.arange(n) / SR
        snore = lp(r.standard_normal(n), 300) * (np.sin(np.pi * xx / 0.6) ** 2) * (1 + 0.6 * np.sin(2 * np.pi * 28 * xx))
        place(out, pan(snore, -0.3) * 0.12, t0)
    # BANG + glass raining down + the family gasps
    place(out, widen(boom(r, 1.4, 0.8), r) * 0.6, W["pa"] - 0.03)
    place(out, widen(glass_break(r, 1.2), r) * 0.5, W["pa"] - 0.02)
    glass_rain(out, r, W["pa"], 20, 0.18)
    place(out, pan(G.whoa(r, 140, 0.6), -0.2) * 0.12, W["acordou"] - 0.3)
    place(out, pan(G.whoa(r, 230, 0.6), 0.2) * 0.1, W["acordou"] - 0.2)
    glass_rain(out, r, W["caco"] - 0.1, 6, 0.08)
    # studio: the balloon squeaks as it shrinks, ice crackles as the beaker freezes
    n = ns(0.8)
    xx = np.arange(n) / SR
    place(out, pan(np.sin(phase(900 - 400 * xx / 0.8)) * fe(n, 0.1, 0.2) * 0.05, 0.0), W["encolhe"])
    for k in range(10):
        place(out, pan(crack(r, 0.05, 0.25), r.uniform(-0.3, 0.3)) * 0.12, W["gelo"] + 0.1 + 0.09 * k)
    for k in range(6):
        place(out, pan(pop(r, 1200 + 200 * k), 0.0) * 0.08, W["arrumam"] + 0.15 * k)
    place(out, pan(hp(crack(r, 0.12, 0.6), 2500), 0.0) * 0.3, W["foto"] + 0.1)  # the camera click
    # the bottle: ice creaking, two pushes, then the burst
    for k in range(12):
        place(out, pan(crack(r, 0.06, 0.4), r.uniform(-0.2, 0.2)) * 0.15, W["gelo2"] - 0.2 + 0.12 * k)
    place(out, pan(G.creak(0.4, r), 0.0) * 0.15, W["empurrou"])
    place(out, pan(G.creak(0.4, r), 0.0) * 0.2, W["empurrou2"])
    place(out, widen(glass_break(r, 1.0), r) * 0.5, W["estourou"] - 0.03)
    glass_rain(out, r, W["estourou"], 14, 0.15)
    # ice cube clinks in the glass; lake bubbles; fish blub
    place(out, pan(plink(r, 3200), 0.1) * 0.2, W["boia"])
    place(out, pan(plink(r, 2700), 0.1) * 0.15, W["boia"] + 0.2)
    place(out, widen(G.bubbles(3.0, r, 4) * 0.2, r), W["peixes"] - 0.4)
    place(out, widen(G.bubbles(2.0, r, 5) * 0.2, r), W["peixes2"] - 0.2)
    place(out, pan(ding(r, 1760, 0.6), 0.0) * 0.15, W["obrigado"])
    return out


if __name__ == "__main__":
    mix_and_write(NAME, N, music(), sfx())
