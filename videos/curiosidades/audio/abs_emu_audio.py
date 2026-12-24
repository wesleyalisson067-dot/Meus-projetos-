# Trilha do capítulo 1 (emus): marcha militar cômica, chuva, rajadas, metralhadora emperrada, caminhão, bolinhas de
# gude, a cerca e o navio do próximo capítulo.
from common_audio import *

NAME = "abs_emu"
DUR = 2190 / 30
N = ns(DUR)
R = rng(2201)
W = words(NAME)


def music():
    out = np.zeros((2, N))
    r = R
    sting(out, r, 0.05, (55, 59, 62, 67), 0.55)
    snare_roll(out, r, 0.3, W["perdeu"] - 0.1, 0.1, 0.5)
    fall_horn(out, r, W["perdeu"], 55)
    story_theme(out, r, W["australia"], W["quando"], 0.7, "C", minor=True)
    story_theme(out, r, W["quando"], W["o3"] - 0.3, 0.8, "C")
    sting(out, r, W["duas"], (60, 64, 67, 72), 0.45, timp=False)
    story_theme(out, r, W["parecia"], W["primeiro"] - 0.1, 0.9, "D")
    snare_roll(out, r, W["miraram"] - 0.8, W["abriram"] - 0.05, 0.1, 0.7)
    sad_trombone(out, r, W["emperrou"] + 0.15)
    story_theme(out, r, W["entao"], W["sabe"] - 0.1, 0.8, "G")
    explainer(out, r, W["sabe"], W["relatorio"] - 0.1, key="G")
    story_theme(out, r, W["relatorio"], W["anos"] - 0.1, 0.65, "C", minor=True)
    story_theme(out, r, W["anos"], W["mas2"] - 0.1, 0.8, "C")
    sparkle(out, r, W["cerca"])
    sting(out, r, W["rei"], (50, 53, 57, 62), 0.5)
    snare_roll(out, r, W["antes"], W["porto"], 0.08, 0.5)
    button(out, r, DUR - 0.8)
    return out


def sfx():
    out = np.zeros((2, N))
    r = R
    # outback wind all along the field shots
    wind = lp(r.standard_normal(N), 420) * (1 + 0.5 * np.sin(TAU * 0.11 * np.arange(N) / SR))
    place(out, widen(wind * mask(N, [(0, W["sabe"]), (W["relatorio"] + 6, W["mas2"])]) * 0.02, r), 0.0)
    for k in ("australia", "o", "essa", "os3", "primeiro", "metralhadora", "entao", "sabe", "ja2", "relatorio", "foi", "anos", "mas2"):
        whoosh(out, r, W[k] - 0.3, 0.3, 0.25)
    # emus: low booming grunts
    for tm in (W["visitantes"], W["vinte"] + 0.4, W["emu"] + 0.1, W["essa"] + 0.3, W["quando2"], W["continuaram"] + 0.2):
        for k in range(3):
            x = tt(0.14)
            thump = np.sin(phase(r.uniform(85, 130) * (1 - 0.3 * x / 0.14))) * np.sin(np.pi * x / 0.14)
            place(out, pan(thump, r.uniform(-0.5, 0.5)) * 0.25, tm + k * 0.24 + r.uniform(0, 0.08))
    # trampling and eating, then the fence breaks
    for k in range(16):
        place(out, pan(chop(r), r.uniform(-0.4, 0.4)) * 0.07, W["jantar"] + 0.13 * k)
    place(out, pan(crack(r, 0.5, 1.0), 0.0) * 0.45, W["derrubando"])
    for k in range(5):
        place(out, pan(knock(r, 160 + 25 * k), -0.3 + 0.15 * k) * 0.3, W["derrubando"] + 0.08 * k)
    # rain
    place(out, widen(rain(N, r) * mask(N, [(W["primeiro"] - 0.2, W["quando2"] - 0.1)]) * 0.5, r), 0.0)
    place(out, pan(boom(r, 2.0, 0.5), 0.2) * 0.2, W["choveu"])
    # machine gun burst, then the jam
    tz = W["abriram"]
    while tz < W["emperrou"] - 0.05:
        place(out, pan(crack(r, 0.08, 1.0), r.uniform(-0.2, 0.2)) * 0.3, tz)
        tz += 1 / 11
    place(out, pan(knock(r, 620), 0.0) * 0.5, W["emperrou"])
    place(out, pan(ding(r, 940, 0.4), 0.0) * 0.2, W["emperrou"] + 0.05)
    # truck: engine and hard bounces
    d = W["sabe"] - W["entao"]
    x = tt(d)
    eng = (np.sign(np.sin(phase(62 + 8 * np.sin(TAU * 2.3 * x)))) * 0.5 + lp(r.standard_normal(len(x)), 500)) * fades(np.ones(len(x)), 0.3, 0.3)
    place(out, pan(lp(eng, 900), 0.0) * 0.08, W["entao"])
    tz = W["pulava"]
    while tz < W["tiro"] + 0.3:
        place(out, pan(knock(r, r.uniform(90, 150)), r.uniform(-0.3, 0.3)) * 0.45, tz)
        tz += 0.349
    # the flock splits
    place(out, widen(G.whoosh(1.0, r, peak=0.4, f_lo=300, f_hi=2500), r) * 0.4, W["estouro"])
    # marbles
    place(out, pan(knock(r, 240), 0.0) * 0.3, W["derrubou"])
    for k in range(70):
        u = k / 70
        place(out, pan(plink(r, r.uniform(2200, 4200), 0.7), r.uniform(-0.6, 0.6)) * 0.12 * (1 - u * 0.8), W["derrubou"] + 2.6 * u ** 1.3)
    # report: numbers pop, soldiers march away, the fence, the ship
    for k in ("menos", "umas"):
        place(out, pan(ding(r, 1320), 0.0) * 0.18, W[k])
    tz = W["foi"] - 0.2
    while tz < W["anos"] - 0.1:
        place(out, pan(knock(r, 130), 0.2) * 0.18, tz)
        tz += 0.36
    place(out, pan(ding(r, 1760), 0.0) * 0.2, W["cerca"])
    place(out, pan(G.crickets(2.0, r, 2), 0.0) * 0.06, W["continuaram"] + 0.3)
    sea = lp(r.standard_normal(N), 700) * (0.6 + 0.4 * np.sin(TAU * 0.28 * np.arange(N) / SR))
    place(out, widen(sea * mask(N, [(W["mas2"], DUR)]) * 0.08, r), 0.0)
    return out


if __name__ == "__main__":
    mix_and_write(NAME, N, music(), sfx())
