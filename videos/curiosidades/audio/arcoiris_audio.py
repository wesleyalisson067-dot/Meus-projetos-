# Soundtrack of "O pote de ouro do Pedrinho": a bright after-the-rain countryside (birds, dripping, a bike's chain
# and bell), the river, sparkles when the rainbow appears, the explainer with glassy chimes for the drop and the
# colours, an airplane cabin hum for the full circle, and a little fanfare for the would-be pilot.
from common_audio import *

NAME = "arcoiris"
DUR = 1345 / 30
N = ns(DUR)
R = rng(5505)
W = words(NAME)
FIELD = [(0, W["sabe"] + 1.0), (W["e6"], W["de5"]), (W["o11"], DUR)]
STUDIO = [(W["cada"], W["e6"])]
PLANE = [(W["de5"], W["o11"])]
RIDE = [(0, W["depois"]), (W["saiu"], W["sabe"])]


def music():
    out = np.zeros((2, N))
    r = R
    story_theme(out, r, 0.1, W["sabe"] - 0.1, 0.75, "G")
    sparkle(out, r, W["arco"])
    sparkle(out, r, W["arco-iris"], (86, 90, 93, 98))
    sad_trombone(out, r, W["ainda"] + 0.05)
    explainer(out, r, W["sabe"] + 0.1, W["e6"], vibes=True, key="D")
    for k, tm in enumerate((W["cores"], W["cores"] + 0.15, W["cores"] + 0.3)):
        place(out, pan(ding(r, [1568, 1976, 2349][k], 0.8), -0.3 + 0.3 * k) * 0.12, tm)
    sparkle(out, r, W["graus"])
    story_theme(out, r, W["e6"] + 0.1, W["de5"] - 0.1, 0.6, "G")
    sting(out, r, W["circulo"], (67, 71, 74, 79), 0.4, timp=False)
    sparkle(out, r, W["completa"], (91, 95, 98, 103))
    story_theme(out, r, W["o11"] + 0.1, DUR - 0.9, 0.75, "G")
    button(out, r, DUR - 0.85)
    return out


def sfx():
    out = np.zeros((2, N))
    r = R
    place(out, G.bird_chirps(DUR, r, 0.7) * mask(N, FIELD) * 0.07, 0.0)
    place(out, G.breeze(DUR, r, 0.6, 0.25, 900) * mask(N, FIELD)[None, :] * 0.2, 0.0)
    place(out, lp(r.standard_normal(N), 250) * mask(N, STUDIO) * 0.02, 0.0)
    # dripping leaves after the rain
    for k in range(14):
        place(out, pan(plink(r, r.uniform(1400, 2600), 0.6), r.uniform(-0.6, 0.6)) * 0.08, W["depois"] + 0.25 * k + 0.1 * r.random())
    # the bike: a ticking chain while riding, the bell
    for a, b in RIDE:
        tm = a + 0.05
        while tm < b:
            place(out, pan(tick(r), 0.1) * 0.08, tm)
            tm += 0.14
    place(out, pan(ding(r, 2637, 0.4), 0.2) * 0.15, W["saiu"])
    place(out, pan(ding(r, 2637, 0.4), 0.2) * 0.15, W["saiu"] + 0.18)
    # the river under the bridge
    place(out, G.water_bed(3.0, r, 0.6, 0.6) * 0.12, W["passou2"] - 0.2)
    for tm in (W["e"], W["depois"], W["passou"], W["passou2"], W["sabe"], W["cada"], W["mas"], W["voce"], W["por2"], W["e6"], W["e7"], W["de5"], W["o11"]):
        whoosh(out, r, tm - 0.15, 0.3, 0.22)
    # studio: the drop plinks, the light zaps in
    place(out, pan(plink(r, 1800), 0.0) * 0.25, W["gota"])
    place(out, pan(ding(r, 3136, 0.3), -0.3) * 0.1, W["luz"])
    place(out, pan(plink(r, 2400), 0.2) * 0.15, W["bate"])
    for k in range(5):
        place(out, pan(plink(r, 2000 + 300 * k, 0.6), -0.4 + 0.2 * k) * 0.12, W["outras"] + 0.12 * k)
    for k in range(4):
        place(out, pan(G.stroll_step(r), 0.0) * 0.12, W["anda"] + 0.35 * k)
    # the airplane: a cabin hum + a chime
    x = np.arange(N) / SR
    hum = lp(r.standard_normal(N), 180) * 0.6 + np.sin(2 * np.pi * 95 * x) * 0.05
    place(out, np.stack([hum, hum]) * mask(N, PLANE)[None, :] * 0.25, 0.0)
    place(out, pan(ding(r, 1319, 0.6), 0.0) * 0.12, W["de5"] + 0.2)
    place(out, pan(ding(r, 1047, 0.8), 0.0) * 0.12, W["de5"] + 0.45)
    # the toy airplane whoosh at the end
    place(out, widen(G.whoosh(0.8, r, peak=0.4, f_lo=500, f_hi=2500), r) * 0.25, W["piloto"] - 0.3)
    return out


if __name__ == "__main__":
    mix_and_write(NAME, N, music(), sfx())
