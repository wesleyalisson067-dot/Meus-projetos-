# Soundtrack of "Seu Zé e o trovão": lake ambience (water lapping, birds) turning into a storm (wind, rain), the
# thunder claps synthesized late after each flash (as the story says), ticks on the count, the explainer groove,
# a whistle-and-crowd football moment, a frantic rowing finish.
from common_audio import *

NAME = "trovao"
DUR = 1335 / 30
N = ns(DUR)
R = rng(2202)
W = words(NAME)
LAKE_SUN = [(W["ele"], W["quando"] + 0.3)]
STORM = [(0, W["ele"]), (W["quando"], W["sabe"]), (W["so2"], W["e6"]), (W["remaram"], DUR)]
STUDIO = [(W["sabe"], W["so2"])]
FIELD = [(W["e6"], W["remaram"])]


def music():
    out = np.zeros((2, N))
    r = R
    story_theme(out, r, 0.1, W["quando"], 0.75, "D")
    snare_roll(out, r, W["quando"], W["clarao"] - 0.05, 0.05, 0.5)
    sting(out, r, W["clarao"], (62, 65, 69, 74), 0.5)
    story_theme(out, r, W["tres2"] + 0.2, W["sabe"] - 0.1, 0.6, "D")
    explainer(out, r, W["sabe"] + 0.1, W["e6"], key="A")
    sting(out, r, W["explode"], (57, 61, 64, 69), 0.5, timp=True)
    sparkle(out, r, W["quilometro"])
    story_theme(out, r, W["e6"] + 0.1, W["remaram"] - 0.1, 0.6, "G")
    snare_roll(out, r, W["remaram"], W["clarao2"] - 0.05, 0.1, 0.6)
    sting(out, r, W["clarao2"], (62, 65, 69, 74), 0.6)
    # frantic finish: fast theme
    story_theme(out, r, W["e8"], DUR - 0.9, 0.9, "D", bpm=168)
    button(out, r, DUR - 0.85)
    return out


def sfx():
    out = np.zeros((2, N))
    r = R
    place(out, G.water_bed(DUR, r, 0.6, 0.5) * (mask(N, LAKE_SUN) + 0.6 * mask(N, STORM))[None, :] * 0.25, 0.0)
    place(out, G.bird_chirps(DUR, r, 0.6) * mask(N, LAKE_SUN + FIELD) * 0.07, 0.0)
    place(out, G.breeze(DUR, r, 1.0, 0.35, 700) * mask(N, STORM)[None, :] * 0.35, 0.0)
    place(out, widen(rain(N, r, 1.0) * mask(N, [(W["remaram"], DUR)]), r) * 0.35, 0.0)
    place(out, lp(r.standard_normal(N), 250) * mask(N, STUDIO) * 0.02, 0.0)
    for tm in (W["ele"], W["seu2"], W["ai"], W["tres2"], W["o4"], W["o6"], W["so2"], W["e6"], W["remaram"], W["no3"]):
        whoosh(out, r, tm - 0.15, 0.3, 0.25)
    # hook: distant rumble
    place(out, widen(lp(boom(r, 3.5, 0.5), 600), r) * 0.3, 0.4)
    # the flash: a crackle; the count: ticks; the thunder 9 "seconds" later
    place(out, pan(hp(crack(r, 0.25, 0.6), 2000), 0.0) * 0.25, W["clarao"])
    for i, tm in enumerate([W["um"], W["dois"], W["tres"]] + [W["ate"] + (W["nove"] - W["ate"]) * k / 6 for k in range(1, 7)]):
        place(out, pan(tick(r), 0.0) * 0.35, tm)
    place(out, widen(boom(r, 3.0, 1.2), r) * 0.6, W["trovao"] - 0.08)
    # studio: the bolt crackles, the air sizzles, the blast
    place(out, pan(hp(crack(r, 0.35, 0.8), 1500), 0.0) * 0.35, W["raio"])
    place(out, pan(hiss(r, 2.5), 0.0) * 0.12, W["esquenta"])
    place(out, widen(boom(r, 2.5, 1.0), r) * 0.55, W["explode"] - 0.05)
    # light vs sound: a zap for the light, the rumble arriving at the end of the walk
    place(out, pan(ding(r, 2600, 0.4), 0.0) * 0.12, W["luz"])
    for k in range(3):
        place(out, pan(tick(r), 0.0) * 0.25, W["tres3"] + 0.35 * k)
    place(out, widen(lp(boom(r, 2.0, 0.7), 400), r) * 0.35, W["quilometro"] + 0.3)
    # football: the kick seen, then the "thump" heard
    place(out, widen(G.applause(3.0, r, 40), r) * 0.08, W["e6"])
    place(out, pan(knock(r, 110), 0.0) * 0.5, W["ouvir"] - 0.05)
    # rowing: oars splash; another flash and a much closer thunder
    tz = W["remaram"]
    while tz < DUR - 0.3:
        place(out, pan(G.splash_big(r) * 0.08, 0.2), tz)
        tz += 0.9 if tz < W["e8"] else 0.32
    place(out, pan(hp(crack(r, 0.25, 0.8), 2000), 0.0) * 0.3, W["clarao2"])
    place(out, widen(boom(r, 3.0, 1.5), r) * 0.7, W["um2"] + 0.15)
    place(out, pan(G.whoa(r, 130, 0.7), -0.2) * 0.14, W["e8"] + 0.1)
    return out


if __name__ == "__main__":
    mix_and_write(NAME, N, music(), sfx())
