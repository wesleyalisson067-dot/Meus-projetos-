# Soundtrack engine of the "Ciência Desenhada" shorts, following the measured reference pattern: a calm groove under the
# voice that tape-stops on each failure, the failure itself (record scratch -> descending "fail" slide -> tape-rewind
# chatter + streaks), whooshes on the cuts, pops on the yellow terms, sparkles on the ideas, and a party at the end.
# usage: python porque_audio.py <name>     (cues per video in CUES below)
import sys
from common_audio import *

FPS = 30
HOLD, REW = 0.62, 0.78


def fail_times(W, resumes):
    return [(W[k] - 1.45, W[k] - 1.45 + HOLD + REW) for k in resumes]


def tape_stop(x, i0, n):
    """slow the buffer to a halt from sample i0 over n samples (pitch falls), silence after"""
    if i0 >= x.shape[1]:
        return x
    n = min(n, x.shape[1] - i0)
    j = np.arange(n)
    pos = i0 + j - j * j / (2.0 * n)
    for c in range(x.shape[0]):
        seg = np.interp(pos, np.arange(x.shape[1]), x[c])
        x[c, i0:i0 + n] = seg * (1 - j / n) ** 1.5
    x[:, i0 + n:] = 0
    return x


def slide_down(r, d=0.6, f0=950, f1=170):
    n = ns(d)
    x = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (x / d) * (1 + 0.025 * np.sin(2 * np.pi * 6 * x))
    s = np.sin(phase(f)) + 0.25 * np.sin(2 * phase(f))
    return lp(s, 3000) * fe(n, 0.02, 0.12)


def rewind_chatter(r, d=0.78):
    n = ns(d)
    x = np.arange(n) / SR
    saw = (x * 14) % 1
    f = 380 + 1300 * saw * (0.6 + 0.4 * x / d)
    s = np.sin(phase(f)) * (0.5 + 0.5 * np.sin(2 * np.pi * 14 * x)) ** 2
    hiss_ = bp(r.standard_normal(n), 1800, 4200) * 0.35
    return (s * 0.6 + hiss_) * fe(n, 0.06, 0.12)


def scratch(r, d=0.32):
    n = ns(d)
    xs = np.arange(n) / SR
    return hp(r.standard_normal(n), 800) * np.sin(2 * np.pi * (6 + 20 * xs) * xs) ** 2 * fe(n, 0.01, 0.08)


def fail_sfx(out, r, at, end):
    place(out, pan(scratch(r), 0.0) * 0.45, at - 0.02)
    place(out, pan(slide_down(r), 0.0) * 0.28, at + 0.08)
    place(out, widen(rewind_chatter(r, end - at - HOLD), r) * 0.16, at + HOLD)
    place(out, pan(pop(r, 1500), 0.0) * 0.15, end - 0.02)


def bed(name, W, DUR, fails, party, key="F", bpm=96, theme_key="C"):
    """music: groove sections between the failures (each tape-stops at the failure), happy theme from the party"""
    N = ns(DUR)
    r = rng(sum(map(ord, name)))
    out = np.zeros((2, N))
    starts = [0.15] + [e + 0.05 for (_, e) in fails]
    stops = [a for (a, _) in fails] + [party - 0.05]
    for i, (a, b) in enumerate(zip(starts, stops)):
        sec = np.zeros((2, N))
        explainer(sec, r, a, min(DUR, b + 0.7), key=key, bpm=bpm)
        if i < len(fails):
            sec = tape_stop(sec, ns(b), ns(0.45))
        else:
            sec[:, ns(b + 0.05):] *= 0
        out += sec
    sting(out, r, party, (60, 64, 67, 72), 0.45, timp=True, cym=True)
    story_theme(out, r, party + 0.35, DUR - 0.9, 0.85, theme_key)
    button(out, r, DUR - 0.85)
    return out


def base_sfx(name, W, DUR, fails, cuts, terms, sparkles, party):
    N = ns(DUR)
    r = rng(sum(map(ord, name)) + 7)
    out = np.zeros((2, N))
    for (a, e) in fails:
        fail_sfx(out, r, a, e)
    for tm in cuts:
        whoosh(out, r, tm - 0.15, 0.3, 0.22)
    for tm in terms:
        place(out, pan(pop(r, 900), 0.0) * 0.22, tm - 0.06)
        place(out, pan(ding(r, 2093, 0.5), 0.1) * 0.06, tm - 0.04)
    for tm in sparkles:
        sparkle(out, r, tm)
    # end party sound (confetti pops + applause) removed at the user's request; the random draws are kept
    # so every other sound of each video stays exactly the same
    for k in range(14):
        pan(pop(r, r.uniform(600, 1400)), r.uniform(-0.7, 0.7))
    widen(G.applause(min(3.0, DUR - party), r, people=24), r)
    return out, r


def steps(out, r, a, b, rate=2.1, g=0.18, p=0.0):
    tm = a
    while tm < b:
        place(out, pan(G.stroll_step(r), p) * g, tm)
        tm += 1 / rate


# ---------------------------------------------------------------- per video
def comodo(W, DUR):
    fails = fail_times(W, ["e4", "ai"])
    E1, E2 = fails[0][1], fails[1][1]
    cuts = [W["carregador"], W["quarto"] + 0.3, W["o2"], W["mas"], W["esquece"], E1, W["episodios"], W["quando"], W["acabou"], W["fecha"], W["esse"],
            W["entao"], W["lembra"], W["porque"], W["essa"], W["mas2"], W["passa2"], W["esquece2"], E2, W["repetir"], W["num"], W["esquecia"], W["sem"], W["parabens"]]
    mus = bed("comodo", W, DUR, fails, W["parabens"], key="F", bpm=96)
    fx, r = base_sfx("comodo", W, DUR, fails, cuts, [W["limite"], W["memoria"], W["num"]], [W["lembra"], W["acesa"], W["sem"]], W["parabens"])
    # low-battery beeps, getting up, footsteps, the "?" boing, the clapper, drawers
    for k in range(3):
        place(fx, pan(ding(r, 1320, 0.15), 0.1) * 0.08, 0.4 + 0.35 * k)
    place(fx, pan(G.oof(r, "oof"), 0.0) * 0.05, W["levantar"])
    steps(fx, r, W["ir"] - 0.1, W["esquece"] - 0.1)
    steps(fx, r, W["quando"], W["acabou"] + 0.5)
    steps(fx, r, W["entao"] + 0.2, W["lembra"] - 0.25)
    steps(fx, r, W["levanta"] + 0.35, W["esquece2"] - 0.1)
    steps(fx, r, E2 + 0.1, W["junto"] + 0.3, rate=1.6, g=0.12)
    steps(fx, r, W["quem"], W["nenhuma"], rate=2.4, g=0.1)
    for tm in (W["esquece"], W["esquece2"], W["esquecia"]):
        place(fx, pan(I.brass(F(50), 0.35, 0.4, r, "horn", fall=-3.0), 0.0) * 0.5, tm + 0.05)
    place(fx, pan(knock(r, 520), 0.0) * 0.5, W["acabou"] - 0.05)
    place(fx, pan(knock(r, 160), 0.0) * 0.5, W["fecha"] + 0.4)
    n = ns(0.35)
    place(fx, pan(lp(r.standard_normal(n), 900) * fe(n, 0.05, 0.1), 0.0) * 0.15, W["abre"] - 0.05)
    place(fx, pan(knock(r, 1200), 0.2) * 0.2, W["lembrou"])
    return mus, fx


def crackle(r, d, dens=60, f_lo=2500):
    n = ns(d)
    x = np.zeros(n)
    for _ in range(int(dens * d)):
        i = r.integers(0, max(1, n - 400))
        L = r.integers(40, 300)
        x[i:i + L] += r.standard_normal(L) * np.exp(-np.arange(L) / (L / 4)) * r.uniform(0.3, 1)
    return hp(x, f_lo) * fe(n, 0.02, 0.05)


def blip(r, f=1800):
    d = 0.06
    x = tt(d)
    return np.sin(phase(f * (1 + 0.5 * x / d))) * np.exp(-x / 0.015)


def snore(r, d=1.2):
    n = ns(d)
    x = np.arange(n) / SR
    buzz = np.sign(np.sin(2 * np.pi * 70 * x)) * 0.5 + lp(r.standard_normal(n), 600) * 0.5
    return lp(buzz, 900) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.9 * x - 1.5)) * fe(n, 0.1, 0.2)


def pe_dorme(W, DUR):
    fails = fail_times(W, ["e3", "ai"])
    E1, E2 = fails[0][1], fails[1][1]
    cuts = [W["o"], W["cruzar"] - 0.12, W["mas"], W["pe"], E1, W["joelho"], W["recados"], W["esse"], W["com"], W["aperta"], W["sem"], W["pe3"],
            W["entao"], W["o10"], W["disparando"], W["e9"], W["o13"], W["mas2"], W["tropeca"], E2, W["o14"], W["pe4"], W["parabens"]]
    mus = bed("pe_dorme", W, DUR, fails, W["parabens"], key="G", bpm=100, theme_key="G")
    fx, r = base_sfx("pe_dorme", W, DUR, fails, cuts, [W["nervo"], W["formigamento"], W["parestesia"]], [W["organiza"], W["obedece2"]], W["parabens"])
    # the movie on the TV (muffled score + voices) until it ends
    n = ns(W["acaba"])
    tvm = np.zeros((2, n))
    story_theme(tvm, r, 0.0, W["acaba"], 0.5, "D", bpm=140, minor=True)
    tvm = lp(tvm, 1500) * 0.35
    place(fx, tvm, 0.0)
    place(fx, pan(G.babble(W["acaba"], r, 180, 1.0, rate=4.0, active=0.5), -0.4) * 0.03, 0.0)
    # fast-forward chirp, getting up, the sleeping foot
    place(fx, widen(rewind_chatter(r, 0.6)[::-1].copy(), r) * 0.1, W["o2"])
    place(fx, pan(G.oof(r, "oof"), 0.0) * 0.06, W["levanta"])
    place(fx, pan(snore(r, 1.0), 0.2) * 0.25, W["pe"])
    # messages blipping along the nerve
    for k in range(14):
        place(fx, pan(blip(r, 1600 + 200 * (k % 3)), -0.3 + 0.05 * k) * 0.06, W["leva"] + 0.22 * k)
    place(fx, pan(knock(r, 110), 0.0) * 0.55, W["peso"])
    n = ns(0.5)
    place(fx, pan(lp(r.standard_normal(n), 500) * fe(n, 0.05, 0.2), 0.0) * 0.25, W["aperta"])
    place(fx, pan(slide_down(r, 0.7, 600, 120), 0.0) * 0.12, W["para"])
    place(fx, pan(snore(r, 1.0), 0.0) * 0.25, W["dormente"])
    # uncross, blood back (whoosh), the nerve wakes: crackles everywhere
    whoosh(fx, r, W["volta"] - 0.1, 0.4, 0.3)
    place(fx, pan(ding(r, 2637, 0.4), 0.0) * 0.1, W["acorda"])
    place(fx, widen(crackle(r, W["e9"] - W["acorda"] + 0.3, 90), r) * 0.22, W["acorda"])
    place(fx, widen(crackle(r, 2.2, 140, 4000), r) * 0.12, W["formigamento"])
    # the trip
    steps(fx, r, W["andar"] - 0.1, W["tropeca"], rate=2.6, g=0.16)
    place(fx, pan(knock(r, 90), 0.0) * 0.7, W["tropeca"] + 0.15)
    place(fx, pan(G.oof(r, "oof"), 0.0) * 0.1, W["tropeca"] + 0.2)
    # wiggling toes, orderly messages, walking again
    for k in range(8):
        place(fx, pan(pop(r, 1200 + 100 * (k % 2)), 0.2) * 0.06, W["mexendo"] + 0.12 * k)
    for k in range(10):
        place(fx, pan(blip(r, 1760), -0.2 + 0.04 * k) * 0.07, W["o14"] + 0.25 * k)
    steps(fx, r, W["obedece2"] - 0.1, W["parabens"], rate=2.4, g=0.16)
    return mus, fx


def crickets(r, d):
    """night crickets: 4.4-4.9 kHz chirp trains, a few insects, soft"""
    n = ns(d)
    out = np.zeros(n)
    for k in range(3):
        f = r.uniform(4400, 4900)
        tm = r.uniform(0.0, 0.4)
        while tm < d - 0.3:
            for j in range(3):
                m = ns(0.035)
                x = np.arange(m) / SR
                a = ns(tm + 0.05 * j)
                if a + m < n:
                    out[a:a + m] += np.sin(TAU * f * x) * np.sin(np.pi * x / 0.035) ** 2 * 0.3
            tm += r.uniform(0.45, 0.9)
    return out


def clunk(r):
    """a big theatre spotlight switching on: low thump + click + short hum"""
    n = ns(0.5)
    x = np.arange(n) / SR
    th = np.sin(TAU * 70 * x) * np.exp(-x * 18) * 0.8
    cl = hp(r.standard_normal(n), 2500) * np.exp(-x * 120) * 0.5
    hum = (np.sin(TAU * 100 * x) + 0.4 * np.sin(TAU * 200 * x)) * np.exp(-x * 5) * 0.12
    return th + cl + hum


def holofote(W, DUR):
    fails = fail_times(W, ["e2"])
    E1 = fails[0][1]
    cuts = [W["o"], W["entrar"], W["mas"], W["frente"], E1, W["parece"], W["e3"], W["luz"], W["detalhe"], W["esse"], W["num"], W["camiseta"],
            W["eles"], W["sabe"], W["apontado"], W["ninguem"], W["preocupado"], W["parabens"]]
    mus = bed("holofote", W, DUR, fails, W["parabens"], key="A", bpm=98, theme_key="A")
    fx, r = base_sfx("holofote", W, DUR, fails, cuts, [W["efeito"]], [W["porque"], W["ninguem"]], W["parabens"])
    # the stylish entrance: twinkles, firm steps, the trip, the whole class laughing
    sparkle(fx, r, 0.35)
    steps(fx, r, W["entrar"] - 0.1, W["tropeca"], rate=2.5, g=0.18)
    place(fx, pan(knock(r, 520), -0.2) * 0.35, W["tropeca"] - 0.05)
    place(fx, pan(knock(r, 85), 0.0) * 0.75, W["tropeca"] + 0.2)
    place(fx, pan(G.oof(r, "oof"), 0.0) * 0.1, W["tropeca"] + 0.25)
    for k in range(6):
        place(fx, pan(laugh(r, r.uniform(190, 300), n=4, kid=True), r.uniform(-0.7, 0.7)) * 0.07, W["frente"] + 0.05 + 0.13 * k)
    # night in bed: crickets, the memory "pop", the eyes popping around
    place(fx, widen(crickets(r, W["e3"] - E1), r) * 0.08, E1)
    place(fx, pan(pop(r, 700), 0.1) * 0.15, W["lembra"] - 0.05)
    for k in range(9):
        place(fx, pan(pop(r, 1000 + 80 * k), -0.6 + 0.15 * k) * 0.08, W["parece"] + 0.12 * k)
    place(fx, pan(I.brass(F(50), 0.4, 0.4, r, "horn", fall=-3.0), 0.0) * 0.4, W["viu"] + 0.05)
    # the spotlight on you, the three yellow labels
    place(fx, pan(clunk(r), 0.0) * 0.6, W["luz"] - 0.12)
    for k in ("tropeco", "cabelo", "roupa"):
        place(fx, pan(pop(r, 900), 0.0) * 0.16, W[k] - 0.06)
    # the experiment: the shirt walks in, the 50 % vs 1-in-4 reveal
    steps(fx, r, W["entraram"] - 0.2, W["camiseta"], rate=2.2, g=0.14)
    place(fx, pan(I.brass(F(55), 0.3, 0.45, r, "horn", fall=-2.0), 0.0) * 0.35, W["vergonhosa"])
    place(fx, pan(ding(r, 1568, 0.5), 0.0) * 0.08, W["metade"] - 0.05)
    place(fx, pan(ding(r, 2349, 0.7), 0.0) * 0.1, W["menos"] - 0.05)
    # everyone's own spotlight (five clunks), busy with their own hair
    for i in range(5):
        place(fx, pan(clunk(r), -0.6 + 0.3 * i) * 0.35, W["cada3"] - 0.1 + 0.18 * i)
    for k in range(10):
        place(fx, pan(pop(r, 1300 + 60 * (k % 4)), -0.5 + 0.1 * k) * 0.05, W["ninguem"] + 0.25 + 0.18 * k)
    return mus, fx


def jet(r, d):
    """airliner cabin hum: low rumble + soft air hiss (looping noise, no tone)"""
    n = ns(d)
    lo = lp(r.standard_normal(n), 220) * 0.9
    hi = bp(r.standard_normal(n), 700, 3000, 1) * 0.12
    return (lo + hi) * fe(n, 0.3, 0.3)


def gulp(r):
    """a cartoon swallow: short low bubble sweeping up"""
    d = 0.22
    x = tt(d)
    f = 180 + 260 * (x / d) ** 1.5
    return np.sin(phase(f)) * np.sin(np.pi * x / d) ** 1.5 * 0.9


def chew(r):
    """one soft wet chew: filtered noise blip"""
    n = ns(0.09)
    x = np.arange(n) / SR
    return bp(r.standard_normal(n), 300, 1600, 1) * np.exp(-x / 0.025)


def ouvido(W, DUR):
    fails = fail_times(W, ["e3", "ai"])
    E1, E2 = fails[0][1], fails[1][1]
    cuts = [W["o"], W["mas"], W["o2"], E1, W["timpano"], W["salinha"], W["essa"], W["la"], W["como"], W["na"], W["empurra"], W["que2"],
            W["entao"], W["e6"], W["essa2"], W["o7"], W["o8"], W["esse"], W["mas2"], W["nada"], E2, W["cada"], W["e11"], W["parabens"]]
    mus = bed("ouvido", W, DUR, fails, W["parabens"], key="D", bpm=100, theme_key="D")
    fx, r = base_sfx("ouvido", W, DUR, fails, cuts, [W["orelha"], W["trompa"], W["estalo"]], [W["entao"], W["chiclete"]], W["parabens"])
    N = ns(DUR)
    # the airliner: roaring outside, humming inside the cabin, silent in the studio
    j = jet(r, DUR)[:N]
    outside = mask(N, [(0, W["o"]), (W["mas"], W["o2"]), (W["e11"], W["parabens"])], 0.12)
    cabin = mask(N, [(W["o"], W["mas"]), (W["o2"], fails[0][0]), (W["la"], W["como"]), (W["entao"], W["e6"]), (W["esse"], fails[1][0]),
                     (E2, W["cada"]), (W["parabens"], DUR)], 0.12)
    place(fx, widen(j * (outside * 0.35 + cabin * 0.12), r), 0.0)
    # going down: a falling whine; the ear plugs (muffled thump) and hurts (sting + horn)
    place(fx, pan(slide_down(r, 0.9, 700, 300), 0.0) * 0.08, W["descer"] - 0.1)
    place(fx, pan(lp(knock(r, 140), 500), 0.0) * 0.6, W["tampa"] - 0.05)
    place(fx, pan(ding(r, 3136, 0.35), 0.2) * 0.07, W["doi"] - 0.05)
    place(fx, pan(I.brass(F(50), 0.35, 0.4, r, "horn", fall=-3.0), 0.0) * 0.4, W["doi"] + 0.1)
    # the ear section: pops on the eardrum and the little room
    place(fx, pan(pop(r, 800), 0.0) * 0.16, W["timpano"] - 0.06)
    place(fx, pan(pop(r, 1000), 0.0) * 0.14, W["salinha"] - 0.06)
    # thin air vs strong air, the mountain sign, the eardrum pushed, the drum skin
    place(fx, widen(hiss(r, 0.8), r) * 0.08, W["fraco"] - 0.1)
    place(fx, pan(pop(r, 700), 0.2) * 0.14, W["mil"] - 0.05)
    place(fx, widen(hiss(r, 1.2), r) * 0.12, W["ficando"])
    place(fx, pan(slide_down(r, 0.5, 400, 160), 0.0) * 0.12, W["empurra"] - 0.05)
    place(fx, pan(knock(r, 120), 0.0) * 0.6, W["afundando"] - 0.05)
    # the swallow, the tube opening, the air rushing in, PLEC, the pop
    place(fx, pan(gulp(r), 0.0) * 0.35, W["engole"] - 0.02)
    whoosh(fx, r, W["abre"] - 0.1, 0.35, 0.18)
    place(fx, widen(hiss(r, 1.0), r) * 0.14, W["entra"] - 0.05)
    place(fx, pan(ding(r, 1760, 0.5), 0.0) * 0.08, W["igual"] - 0.05)
    place(fx, pan(pop(r, 600), 0.0) * 0.35, W["plec"] - 0.04)
    place(fx, pan(knock(r, 900), 0.0) * 0.25, W["plec"] - 0.03)
    place(fx, pan(pop(r, 650), 0.0) * 0.3, W["estalo"] - 0.04)
    # asleep on the way down: snore, then the pain again
    place(fx, pan(snore(r, 1.2), 0.1) * 0.22, W["dorme"])
    place(fx, pan(ding(r, 3136, 0.35), 0.2) * 0.07, W["nada"] - 0.05)
    place(fx, pan(I.brass(F(48), 0.4, 0.4, r, "horn", fall=-3.0), 0.0) * 0.4, W["nada"] + 0.1)
    # chewing gum: chews, the bubble pop; every swallow opens the tube (little gulps)
    tm = W["masca"] - 0.05
    while tm < W["cada"] - 0.1:
        place(fx, pan(chew(r), 0.0) * 0.18, tm)
        tm += 0.28
    place(fx, pan(pop(r, 500), 0.0) * 0.3, W["chiclete"] + 0.35)
    for k in range(4):
        place(fx, pan(gulp(r), 0.0) * 0.14, W["cada"] + 0.1 + 0.57 * k)
    return mus, fx


def yawn(r, base=None, d=None, kid=False):
    """a big yawn: breathy 'haaa-oohm', pitch up then sliding down"""
    base = base or (r.uniform(230, 300) if kid else r.uniform(120, 180))
    d = d or r.uniform(1.0, 1.25)
    n = ns(d)
    t = np.arange(n) / SR
    f0 = base * G._track(n, [(0, 1.0), (d * 0.3, 1.45), (d * 0.75, 1.1), (d, 0.8)], t)
    forms = G.vowel_track(n, [(0, "a"), (d * 0.5, "a"), (d * 0.8, "o"), (d, "u")])
    amp = np.clip(t / 0.15, 0, 1) * np.clip((d - t) / 0.25, 0, 1)
    y = G.vox(f0, forms, amp, r, 1.2 if kid else 1.0, tilt=1.1, breath=0.7)
    y += bp(r.standard_normal(n), 400, 2500, 1) * amp * 0.25
    return fades(y, 0.01, 0.05)


def bocejo(W, DUR):
    fails = fail_times(W, ["voce3", "se2"])
    E1, E2 = fails[0][1], fails[1][1]
    cuts = [W["o"], W["mas"], W["boceja"], W["e2"], E1, W["e3"], W["copia"], W["perto"], W["so"], W["muita"], W["esse"], W["e5"], W["familia"],
            W["estranhos"], W["por"], W["empatia"], W["bebe"], W["entao"], W["pra"], W["mas2"], W["bocejo4"] + 0.4, E2, W["parabens"]]
    mus = bed("bocejo", W, DUR, fails, W["parabens"], key="Bb", bpm=94, theme_key="F")
    fx, r = base_sfx("bocejo", W, DUR, fails, cuts, [W["contagioso"], W["empatia"]], [W["copia"], W["ritmo"]], W["parabens"])
    N = ns(DUR)
    # the classroom murmur under the class shots
    cls = mask(N, [(0, fails[0][0]), (W["entao"], fails[1][0]), (E2, DUR)], 0.2)
    place(fx, pan(G.babble(DUR, r, 200, 1.0, rate=3.5, active=0.35), -0.2)[:, :N] * cls * 0.025, 0.0)
    # the yawns
    place(fx, pan(yawn(r, 150), 0.25) * 0.3, W["boceja"] - 0.05)
    place(fx, pan(yawn(r, 135), -0.1) * 0.32, W["boceja2"] - 0.1)
    place(fx, pan(ding(r, 1320, 0.2), 0.2) * 0.06, W["tava"])
    place(fx, pan(yawn(r, 170), -0.3) * 0.2, W["que"] - 0.05)
    place(fx, pan(yawn(r, 140), 0.3) * 0.26, W["perto"] - 0.1)
    for k, w in enumerate(["ver", "ouvir", "ler"]):
        place(fx, pan(pop(r, 900 + 150 * k), -0.4 + 0.4 * k) * 0.18, W[w] - 0.06)
        place(fx, pan(yawn(r, 130 + 25 * k, 0.9), -0.4 + 0.4 * k) * 0.12, W[w] + 0.3)
    for k in range(9):
        place(fx, pan(yawn(r, None, None, kid=k % 3 == 0), r.uniform(-0.7, 0.7)) * 0.08, W["muita"] + 0.12 * k)
    for k in range(4):
        place(fx, pan(yawn(r, 140 + 15 * k, 0.9), -0.6 + 0.15 * k) * 0.14, W["familia"] - 0.1 + 0.25 * k)
    for k in range(4):
        place(fx, pan(pop(r, 1400), 0.3 + 0.1 * k) * 0.08, W["estranhos"] - 0.05 + 0.08 * k)
    # two brains in rhythm: soft double thumps, out of step then together
    tm = W["por"] + 0.2
    while tm < W["bebe"] - 0.2:
        sync = tm > W["ritmo"] - 0.3
        place(fx, pan(knock(r, 95), -0.4) * 0.18, tm)
        place(fx, pan(knock(r, 95), 0.4) * 0.18, tm + (0.0 if sync else 0.3))
        tm += 0.9
    # the baby: giggles, doesn't catch it
    place(fx, pan(laugh(r, 380, n=3, kid=True), -0.2) * 0.1, W["quase"])
    place(fx, pan(pop(r, 500), -0.2) * 0.15, W["quase"] - 0.06)
    # looking away (quick whoosh), the word on the board, the yawn again
    whoosh(fx, r, W["desvia"] - 0.1, 0.3, 0.12)
    place(fx, pan(ding(r, 2093, 0.6), 0.0) * 0.1, W["quadro"] - 0.05)
    place(fx, pan(yawn(r, 135), -0.1) * 0.32, W["boceja4"] - 0.1)
    place(fx, pan(pop(r, 800), 0.0) * 0.15, W["bocejou"] - 0.06)
    for k in range(4):
        place(fx, pan(yawn(r, None, None, kid=k % 2 == 0), r.uniform(-0.6, 0.6)) * 0.07, W["parabens"] + 0.4 + 0.5 * k)
    return mus, fx


def chirp(r):
    """a little bird: three quick rising tweets"""
    out = np.zeros(ns(0.36))
    for k in range(3):
        d = 0.07
        x = tt(d)
        f = r.uniform(2600, 3000) * (1 + 0.45 * x / d)
        y = np.sin(phase(f)) * np.sin(np.pi * x / d) ** 2
        a = ns(0.1 * k + r.uniform(0, 0.02))
        out[a:a + len(y)] += y[:len(out) - a]
    return out


def beep2(r):
    """the alarm clock confirming: beep-beep"""
    out = np.zeros(ns(0.3))
    for k in range(2):
        x = tt(0.08)
        y = np.sign(np.sin(TAU * 2000 * x)) * 0.4 * fe(len(x), 0.004, 0.01)
        a = ns(0.14 * k)
        out[a:a + len(y)] += lp(y, 5000)
    return out


def engine_start(r, d=0.9):
    """a little motor starting up: chugs speeding up into a hum"""
    n = ns(d)
    x = np.arange(n) / SR
    rate = 6 + 30 * (x / d) ** 1.5
    ph = np.cumsum(rate) / SR
    chug = (0.5 + 0.5 * np.sign(np.sin(TAU * ph))) * lp(r.standard_normal(n), 700)
    hum = np.sin(TAU * (60 + 60 * x / d) * x) * (x / d) * 0.5
    return (chug * 0.8 + hum) * fe(n, 0.02, 0.15)


def despertador(W, DUR):
    fails = fail_times(W, ["e4", "ai"])
    E1, E2 = fails[0][1], fails[1][1]
    cuts = [W["o"], W["mas"], W["as"], W["cinco3"], E1, W["relogio"], W["esse"], W["ele"], W["e7"], W["solta"], W["esse2"], W["num"], W["quem"],
            W["quem2"], W["entao"], W["qualquer"], W["termina"], W["mas2"], W["relogio3"], E2, W["e11"], W["parabens"]]
    mus = bed("despertador", W, DUR, fails, W["parabens"], key="E", bpm=96, theme_key="E")
    fx, r = base_sfx("despertador", W, DUR, fails, cuts, [W["biologico"], W["cortisol"]], [W["relogio"], W["acertar"]], W["parabens"])
    N = ns(DUR)
    # night in the bedroom: crickets
    for a, b in [(0, W["mas"]), (W["mas"], fails[0][0]), (W["e7"], W["esse2"]), (E2, W["acorda"] - 0.1), (W["mesma"] - 0.1, W["hora4"] + 0.2)]:
        place(fx, widen(crickets(r, b - a), r) * 0.07, a)
    place(fx, pan(yawn(r, 140, 1.0), 0.1) * 0.25, 0.85)
    # setting the alarm, the eyes opening at 05:55, "five minutes before"
    place(fx, pan(knock(r, 1400), 0.0) * 0.18, W["colocar"])
    place(fx, pan(beep2(r), 0.0) * 0.22, W["seis"] - 0.05)
    place(fx, pan(pop(r, 700), 0.0) * 0.2, W["abre"] - 0.06)
    place(fx, pan(tick(r), 0.0) * 0.35, W["cinco"] - 0.05)
    place(fx, pan(I.brass(F(50), 0.35, 0.4, r, "horn", fall=-3.0), 0.0) * 0.4, W["antes"] + 0.05)
    # the clock in your head: ticking in the studio, the battery that isn't there
    for a, b in [(E1 + 0.1, W["ele"]), (W["e11"], W["parabens"] - 0.1)]:
        tm = a
        while tm < b:
            place(fx, pan(tick(r), 0.15) * 0.16, tm)
            tm += 0.5
    place(fx, pan(ding(r, 1320, 0.2), 0.3) * 0.08, W["pilha"] - 0.05)
    place(fx, pan(knock(r, 220), 0.3) * 0.3, W["pilha"] + 0.1)
    # daylight (shimmer) and routine (three pops), the hands spinning into place
    sparkle(fx, r, W["luz"] - 0.05, (88, 91, 96, 100))
    for k in range(3):
        place(fx, pan(pop(r, 800 + 150 * k), -0.4) * 0.16, W["rotina"] - 0.06 + 0.12 * k)
    tm = W["acerta"]
    while tm < W["e7"] - 0.3:
        place(fx, pan(tick(r), 0.1) * 0.12, tm)
        tm += 0.06 + 0.3 * (tm - W["acerta"]) / (W["e7"] - W["acerta"])
    # dawn: the drops of hormone (plinks rising), the motor starting
    for k in range(10):
        place(fx, pan(plink(r, 900 + 120 * k), r.uniform(-0.4, 0.4)) * 0.08, W["solta"] + 0.11 * k)
    place(fx, pan(engine_start(r), 0.0) * 0.3, W["motor"] - 0.1)
    place(fx, pan(clunk(r), 0.0) * 0.3, W["motor"] - 0.12)
    # the lab: snoring sleepers, hormones rising (slide up), the 9 o'clock one stays flat
    place(fx, pan(snore(r, 1.4), -0.3) * 0.15, W["foi"])
    place(fx, pan(snore(r, 1.4), 0.3) * 0.12, W["sabendo"] + 1.0)
    place(fx, pan(slide_down(r, 0.8, 320, 1100), -0.2) * 0.12, W["subindo"] - 0.05)
    place(fx, pan(ding(r, 1760, 0.5), 0.0) * 0.1, W["uma"] - 0.05)
    place(fx, pan(snore(r, 1.4), 0.3) * 0.15, W["quem2"] + 0.1)
    place(fx, pan(knock(r, 160), 0.3) * 0.35, W["nao2"] - 0.05)
    # almost ready; the little bird; up!
    sparkle(fx, r, W["quase"] - 0.05)
    place(fx, pan(chirp(r), 0.3) * 0.18, W["barulhinho"] - 0.1)
    place(fx, pan(chirp(r), 0.35) * 0.12, W["barulhinho"] + 0.35)
    place(fx, pan(G.whoa(r), 0.0) * 0.05, W["termina"])
    # a different bedtime every day: chips popping, the clock spinning wild, lost
    for k in range(4):
        place(fx, pan(pop(r, 900 + 100 * k), -0.5 + 0.33 * k) * 0.16, W["cada"] - 0.1 + 0.32 * k)
    tm = W["cada"]
    while tm < fails[1][0]:
        place(fx, pan(tick(r), r.uniform(-0.3, 0.3)) * 0.1, tm)
        tm += 0.07
    place(fx, pan(slide_down(r, 0.7, 900, 200), 0.0) * 0.15, W["perde"] - 0.05)
    # same time every day: sleep / morning, twice; the clock is right again
    place(fx, pan(snore(r, 0.8), 0.1) * 0.15, E2 + 0.1)
    place(fx, pan(chirp(r), 0.3) * 0.12, W["acorda"] - 0.05)
    place(fx, pan(chirp(r), 0.3) * 0.12, W["hora4"] + 0.25)
    place(fx, pan(ding(r, 2093, 0.6), 0.0) * 0.12, W["acertar"] - 0.05)
    place(fx, pan(beep2(r), 0.0) * 0.12, W["bateria"] - 0.1)
    return mus, fx


def cicada(r, d):
    """summer heat: a cicada's buzzing pulse train, soft"""
    n = ns(d)
    x = np.arange(n) / SR
    am = (0.5 + 0.5 * np.sin(TAU * 34 * x)) ** 3 * (0.6 + 0.4 * np.sin(TAU * 0.35 * x))
    return bp(r.standard_normal(n), 4200, 7500, 1) * am * fe(n, 0.3, 0.3)


def chomp(r):
    """a big bite into ice cream: crunchy thump"""
    n = ns(0.3)
    x = np.arange(n) / SR
    th = np.sin(TAU * 110 * x) * np.exp(-x * 25)
    cr = bp(r.standard_normal(n), 800, 4000, 1) * np.exp(-x * 14) * (0.6 + 0.4 * np.sign(np.sin(TAU * 45 * x)))
    return th * 0.7 + cr * 0.6


def zap(r, d=0.35):
    """an electric zing (the nerve)"""
    n = ns(d)
    x = np.arange(n) / SR
    f = 900 + 500 * np.sin(TAU * 23 * x)
    return (np.sign(np.sin(phase(f))) * 0.3 + hp(r.standard_normal(n), 3000) * 0.3) * np.exp(-x / (d * 0.5)) * fe(n, 0.005, 0.03)


def sorvete(W, DUR):
    fails = fail_times(W, ["e3", "ai"])
    E1, E2 = fails[0][1], fails[1][1]
    cuts = [W["o"], W["mas"], W["dor"], E1, W["ceu"], W["vasinhos"], W["o3"], W["quem"], W["esse2"], W["so"], W["por"], W["o6"], W["congelamento"],
            W["entao"], W["encosta"], W["dor3"], W["mas3"], E2, W["deixando"], W["parabens"]]
    mus = bed("sorvete", W, DUR, fails, W["parabens"], key="C", bpm=100, theme_key="C")
    fx, r = base_sfx("sorvete", W, DUR, fails, cuts, [W["trigemeo"], W["cefaleia"], W["congelamento"]], [W["sorvete"], W["some"]], W["parabens"])
    # the hot park: cicadas under the park shots
    for a, b in [(0, fails[0][0]), (W["por"], W["o6"]), (W["entao"], W["encosta"]), (W["dor3"], fails[1][0]), (E2, W["deixando"]), (W["parabens"], DUR)]:
        place(fx, widen(cicada(r, b - a), r) * 0.05, a)
    steps(fx, r, 0.1, 2.0, rate=2.0, g=0.14)
    place(fx, pan(ding(r, 2637, 0.4), 0.3) * 0.08, W["sorvete"] - 0.05)
    # the big bite and the pain through the forehead
    for tm in (W["mordida"], W["morde"]):
        place(fx, pan(chomp(r), 0.0) * 0.45, tm - 0.03)
    for tm in (W["dor"] - 0.1, W["morde"] + 0.45):
        place(fx, pan(ding(r, 3520, 0.4), 0.0) * 0.07, tm)
        place(fx, pan(zap(r), 0.0) * 0.12, tm + 0.05)
    place(fx, pan(I.brass(F(50), 0.35, 0.4, r, "horn", fall=-3.0), 0.0) * 0.4, W["atravessa"])
    place(fx, pan(I.brass(F(48), 0.35, 0.4, r, "horn", fall=-3.0), 0.0) * 0.35, W["morde"] + 0.55)
    # the palate: cold tinkles, the vessels closing (squeeze) and opening (swell + warm)
    for k in range(6):
        place(fx, pan(plink(r, 2400 + 300 * k), r.uniform(-0.4, 0.4)) * 0.06, W["gelado"] + 0.09 * k)
    place(fx, pan(slide_down(r, 0.35, 700, 250), 0.0) * 0.14, W["fecharem"] - 0.08)
    place(fx, pan(pop(r, 500), 0.0) * 0.12, W["repente"] - 0.05)
    place(fx, pan(slide_down(r, 0.45, 250, 800), 0.0) * 0.12, W["abrirem"] - 0.1)
    whoosh(fx, r, W["esquentar"] - 0.1, 0.35, 0.15)
    for k in range(4):
        place(fx, pan(knock(r, 120), 0.0) * 0.2, W["vai"] - 0.1 + 0.28 * k)
    # the nerve lights up, the signal races to the brain, the confusion, the forehead
    place(fx, pan(zap(r, 0.5), 0.1) * 0.14, W["nervo"] - 0.08)
    for k in range(12):
        place(fx, pan(blip(r, 1500 + 150 * (k % 4)), -0.3 + 0.05 * k) * 0.06, W["avisa"] - 0.1 + 0.16 * k)
    place(fx, pan(slide_down(r, 0.5, 600, 380), 0.2) * 0.1, W["confunde"])
    place(fx, pan(zap(r, 0.4), 0.0) * 0.15, W["testa2"] - 0.05)
    place(fx, pan(G.oof(r, "ow"), 0.0) * 0.07, W["doi"])
    place(fx, pan(knock(r, 180), 0.0) * 0.3, W["boca2"] - 0.05)
    # the freezing brain
    place(fx, widen(crackle(r, 1.2, 120, 3500), r) * 0.12, W["congelamento"] - 0.05)
    for k in range(5):
        place(fx, pan(plink(r, 2800 + 200 * k), r.uniform(-0.5, 0.5)) * 0.06, W["congelamento"] + 0.12 * k)
    # tongue on the palate: soft squish, warm swell, relief sparkle
    n = ns(0.25)
    place(fx, pan(lp(r.standard_normal(n), 700) * fe(n, 0.02, 0.15), 0.0) * 0.2, W["encosta"])
    whoosh(fx, r, W["quentinha"] - 0.1, 0.4, 0.14)
    place(fx, pan(G.oof(r, "oh"), 0.0) * 0.05, W["dor3"])
    # licking slowly
    tm = E2 + 0.2
    while tm < W["deixando"] - 0.2:
        place(fx, pan(chew(r), 0.1) * 0.12, tm)
        tm += 0.45
    return mus, fx


CUES = {"comodo": comodo, "pe_dorme": pe_dorme, "holofote": holofote, "ouvido": ouvido, "bocejo": bocejo, "despertador": despertador, "sorvete": sorvete}

if __name__ == "__main__":
    name = sys.argv[1]
    dur = float(sys.argv[2])
    W = words(name)
    mus, fx = CUES[name](W, dur)
    mix_and_write(name, ns(dur), mus, fx)
