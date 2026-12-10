# Soundtrack of "O chef que chorou": a TV-contest fanfare and a bouncy kitchen theme, sobs and chops, a groove for the
# explainer (a glass crack when the knife breaks the cell, a gas hiss, the siren), a sad trombone when he loses.
from common_audio import *

NAME = "cebola"
DUR = 1330 / 30
N = ns(DUR)
R = rng(1101)
W = words(NAME)
STAGE = [(0, W["sabe"]), (W["voa"], W["o4"]), (W["no2"], DUR)]
STUDIO = [(W["sabe"], W["voa"]), (W["o4"], W["no2"])]


def music():
    out = np.zeros((2, N))
    r = R
    sting(out, r, 0.05, (60, 64, 67, 72), 0.6)
    fall_horn(out, r, W["chorou"] + 0.05, 58)
    story_theme(out, r, 1.2, W["na2"] - 0.1, 0.8, "C")
    snare_roll(out, r, W["na2"], W["minuto"] + 0.3, 0.1, 0.5)
    story_theme(out, r, W["na3"], W["sabe"] - 0.1, 0.7, "C", minor=True)
    sting(out, r, W["nota"], (60, 64, 67, 72), 0.5, timp=False)
    explainer(out, r, W["sabe"] + 0.1, W["voa"], key="G")
    explainer(out, r, W["o4"], W["no2"] - 0.1, vibes=True, key="G")
    sparkle(out, r, W["menos"])
    sparkle(out, r, W["esmagar"])
    story_theme(out, r, W["no2"], W["e7"] - 0.05, 0.8, "C")
    sad_trombone(out, r, W["perdeu"])
    button(out, r, DUR - 0.9)
    return out


def sfx():
    out = np.zeros((2, N))
    r = R
    # studio audience room tone on the stage; quiet room in the studio
    crowd = sum(G.babble(DUR, r, r.uniform(160, 300), r.uniform(1.0, 1.2), 4.0, 0.3) for _ in range(5))
    place(out, widen(lp(crowd, 2800) * mask(N, STAGE) * 0.012, r), 0.0)
    place(out, lp(r.standard_normal(N), 300) * mask(N, STUDIO) * 0.015, 0.0)
    for tm in (W["o"], W["na2"], W["na3"], W["os"], W["dentro"], W["quando"], W["voa"], W["o4"], W["e5"], W["por2"], W["e6"], W["no2"], W["e7"]):
        whoosh(out, r, tm - 0.15, 0.3, 0.3)
    # hook: sobbing, applause from the jurors
    for k in range(3):
        place(out, pan(sob(r, 140), 0.0) * 0.2, 0.9 + k * 0.85)
    place(out, widen(G.applause(2.0, r, 20), r) * 0.15, 1.6)
    # chopping: fast knocks on the board
    tz = W["picou"]
    while tz < W["na3"] - 0.1:
        place(out, pan(chop(r), 0.05) * 0.35, tz)
        tz += 1 / 5.5
    # tears: sniffles and sobs
    place(out, pan(sob(r, 150, 2), 0.0) * 0.18, W["encheu"])
    for k in range(4):
        place(out, pan(sob(r, 135, 3), 0.0) * 0.22, W["solucava"] - 0.1 + k * 0.7)
    # jurors weep, cards flip
    for k in range(3):
        place(out, pan(sob(r, r.uniform(200, 260), 2), r.uniform(-0.5, 0.5)) * 0.12, W["emocionaram"] + 0.2 * k)
    for k in range(3):
        place(out, pan(knock(r, 400), -0.3 + 0.3 * k) * 0.25, W["nota"] - 0.1 + 0.06 * k)
    place(out, widen(G.applause(2.2, r, 30), r) * 0.2, W["dez2"])
    # explainer: the onion appears, molecules jiggle, the knife breaks the cell (crack + glassy tinks), gas hiss
    place(out, pan(ding(r, 1320), 0.0) * 0.15, W["armadilha"])
    for k in range(14):
        place(out, pan(pop(r, r.uniform(600, 1000)), r.uniform(-0.5, 0.5)) * 0.05, W["dentro"] + 0.25 * k)
    place(out, widen(G.whoosh(0.4, r, peak=0.3, f_lo=900, f_hi=5000), r) * 0.4, W["rompe"] - 0.3)
    place(out, pan(crack(r, 0.4, 1.0), 0.0) * 0.4, W["rompe"])
    place(out, widen(glass_break(r, 0.9), r) * 0.12, W["rompe"] + 0.02)
    place(out, pan(G.bubbles(1.2, r, 18, 500, 2200), 0.0) * 0.1, W["misturam"])
    place(out, pan(hiss(r, 1.5), 0.0) * 0.25, W["gas"] - 0.1)
    place(out, pan(G.whoosh(0.9, r, peak=0.5, f_lo=500, f_hi=3000), 0.2) * 0.3, W["voa"])
    # the eye: a sting of pain, then tears drip
    place(out, pan(G.oof(r, "ugh", 140), 0.0) * 0.12, W["ardencia"])
    for k in range(10):
        place(out, pan(plink(r, r.uniform(1400, 2200), 0.6), r.uniform(-0.3, 0.3)) * 0.12, W["abre"] + 0.2 * k)
    # the alarm
    place(out, pan(siren(r, W["por2"] - W["alarme"]), 0.0) * 0.2, W["alarme"] - 0.05)
    # cold onion: an ice clink; the sharp knife: a clean slice
    for k in range(3):
        place(out, pan(G.clink(r, 2600 + 300 * k), 0.3) * 0.2, W["gelada"] + 0.1 * k)
    place(out, pan(G.whoosh(0.3, r, peak=0.2, f_lo=2000, f_hi=8000), 0.0) * 0.35, W["corta"] - 0.1)
    place(out, pan(chop(r), 0.0) * 0.3, W["corta"] + 0.2)
    # next year: confident hum; nobody cries: crickets
    place(out, pan(G.crickets(DUR - W["nenhum"] + 0.2, r, 2), 0.0) * 0.08, W["perdeu"] + 0.4)
    place(out, pan(G.whoa(r, 120, 0.6), 0.0) * 0.12, W["nenhum"] + 0.1)
    return out


if __name__ == "__main__":
    mix_and_write(NAME, N, music(), sfx())
