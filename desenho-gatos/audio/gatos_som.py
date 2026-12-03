# Trilha e efeitos do short "Os sete filhotes": tudo sintetizado com os geradores da skill (sfx_gen / instruments).
# Saída: out/gatos_mix.wav (48 kHz, estéreo, duração exata do vídeo) + stems.
# Uso: python3 audio/gatos_som.py  (rodar da pasta do projeto)
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from dsp import SR, ns, rng, place, pan, read_wav, write_wav, integrated, true_peak, lp, hp, bp, dbg, fades
from scipy import ndimage, signal
import sfx_gen as G
import instruments as I
_pad = I.pad
def _safe_pad(freqs, dur, vel=0.5, r=None, att=0.6, rel=0.9, **kw):
    k = min(1.0, dur * 0.8 / (att + rel))
    return _pad(freqs, dur, vel, r, att=att * k, rel=rel * k, **kw)
I.pad = _safe_pad

FPS, TOTAL = 30, 1710
T = dict(acorda=1.407, cozinha=2.611, embacada=3.63, geladeira=4.611, gato=6.352, ontem=6.852, filhotes=8.426, deixou=9.241,
  deitadinho=9.648, verde=10.444, agora=10.889, lado=12.037, coca=12.5, olhos=12.815, mesmo=13.7, entao=14.222, conta=14.648,
  passando=15.333, cuidar=19.048, berco=20.252, centimetros=21.178, pernas=22.085, metro=22.548, banho=23.678, shampoo=23.993,
  condicionador=24.27, machucar=25.993, nada=26.585, karcher=26.863, psi=28.104, watts=29.104, usa=29.752, vonder=30.363,
  limpinhos=31.289, bercos=32.456, computador=33.437, biologicas=34.715, supervisionar=35.752, coloca=36.9, mae=37.085,
  roupa=37.715, cientista=38.011, pe=39.159, analisa=39.53, vira=40.252, verdade=41.011, descobre=41.474, cancer=42.122,
  anos=42.696, revolta=44.178, comeca=45.381, combate=45.733, mortal=46.011, oceano=46.659, todos=47.752, gigantes=49.122,
  sete2=49.844, unem=50.233, corpo=50.456, derrotam=51.122, mae2=51.53, poder=52.178, saem=53.067, aniquilando=53.252,
  universo=54.27)
NUM = [16.03, 16.35, 16.65, 16.97, 17.33, 17.7, 18.28]
B = [0, 2.45, 4.25, 6.75, 10.75, 12.4, 13.2, 14.15, 18.8, 23.25, 24.9, 29.6, 31.2, 35.5, 38.75, 42.6, 45.2, 47.65, 49.7, 51.0, 52.9]
B = [round(b * FPS) / FPS for b in B]
HITS = [T['aniquilando'] - 0.05, T['aniquilando'] + 0.55, T['universo'] - 0.25, T['universo'] + 0.45]
SUN = T['universo'] + 1.2
DUR = TOTAL / FPS
N = ns(DUR)
r = rng(23)

# ---------------------------------------------------------------- voz (intocada)
v, vsr = read_wav("voz/voice.wav")
assert vsr == SR, vsr
voice = np.zeros((2, N)); place(voice, v[0], 0.0)

# ---------------------------------------------------------------- música
music = np.zeros((2, N))
def put_m(x, t, g=1.0, p=0.0):
    x = np.asarray(x, float)
    place(music, pan(x, p) if x.ndim == 1 else x, t, g)
def chords(prog, t0, t1, beat, fn):
    t = t0; k = 0
    while t < t1 - 0.05:
        fn(prog[k % len(prog)], t, k); t += beat; k += 1

# A) madrugada, zonzo (0 - 6,75 e 10,75 - 18,8): Ré menor, pad escuro + vibrafone esparso, 72 bpm
beat = 60 / 72
progA = [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]]  # Dm Bb C A
def secA(ch, t, k, t1):
    d = min(beat * 4, t1 - t) - 0.05
    put_m(I.pad([I.m2f(m) for m in ch], d, 0.35, r, att=0.9, rel=0.8, warm=600), t, 0.55)
    for j, m in enumerate([ch[2] + 12, ch[0] + 24, ch[1] + 12]):
        if t + j * beat * 1.3 < t1 - 0.3: put_m(I.vibes(I.m2f(m), 0.35, r, 1.6), t + j * beat * 1.3, 0.45, 0.3 - j * 0.3)
for a, b_ in [(0.0, B[3]), (B[4], NUM[6] - 0.1)]:
    chords(progA, a, b_, beat * 4, lambda ch, t, k, b_=b_: secA(ch, t, k, b_))
# B) lembrança (6,75 - 10,75): caixinha de música, Fá maior
mb = [72, 76, 79, 76, 77, 81, 84, 81, 79, 76, 72, 74, 76, 79, 77, 76]
for i, m in enumerate(mb):
    put_m(I.musicbox(I.m2f(m), 0.55, r, 1.4), B[3] + 0.15 + i * 0.24, 0.6, 0.25 * np.sin(i))
put_m(I.pad([I.m2f(m) for m in [53, 57, 60, 65]], B[4] - B[3] - 0.1, 0.3, r, att=0.6, rel=0.6, warm=1400), B[3], 0.45)
# C) cuidando dos filhotes (18,8 - 35,5): Sol maior, pizzicato brincalhão, 112 bpm
beat = 60 / 112
progC = [(43, [67, 71, 74]), (40, [64, 67, 71]), (36, [64, 67, 72]), (38, [66, 69, 74])]
melC = [79, 81, 83, 81, 79, 76, 74, 76, 79, 83, 86, 83, 81, 79, 78, 74]
t = B[8]; b = 0
while t < B[13] - 0.05:
    bar, q = divmod(b, 4)
    root, ch = progC[bar % 4]
    put_m(I.pluck(I.m2f(root if q % 2 == 0 else root + 7), 0.7, r, 0.5, 0.35), t, 0.85, -0.15)
    if q % 2 == 1:
        for m in ch: put_m(I.pluck(I.m2f(m), 0.22, r, 0.3, 0.6), t, 0.55, 0.2)
    if b % 2 == 0: put_m(I.glock(I.m2f(melC[(b // 2) % 16]), 0.3, r, 0.9), t, 0.55, 0.35)
    put_m(I.brush(0.12 if q % 2 else 0.07, r, 0.22), t, 0.6, 0.1)
    t += beat; b += 1
# D) laboratório (35,5 - 42,6): Mi menor subindo, arpejo de vibrafone + pad que cresce, triunfo no "câncer"
beat = 60 / 120
arp = [64, 67, 71, 76, 71, 67]
t = B[13]; i = 0
while t < T['cancer'] - 0.1:
    m = arp[i % 6] + (2 if t > T['pe'] else 0) + (3 if t > T['vira'] else 0)
    put_m(I.vibes(I.m2f(m), 0.4, r, 1.0), t, 0.5, ((i % 5) - 2) * 0.2)
    t += beat / 2; i += 1
for a, ch in [(B[13], [52, 59, 64]), (T['pe'] - 0.2, [54, 61, 66]), (T['vira'] - 0.2, [57, 64, 69])]:
    put_m(I.pad([I.m2f(m) for m in ch], 2.4, 0.35, r, att=0.8, rel=0.6, warm=1600), a, 0.5)
for k, ch in enumerate([[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79]]):
    for m in ch: put_m(I.brass(I.m2f(m), 0.5 if k < 3 else 1.4, 0.7, r, kind="stab"), T['cancer'] - 0.1 + k * 0.17, 0.3, (m % 3 - 1) * 0.3)
# E) a conspiração (42,6 - 45,2): drone grave e pulso
put_m(I.pad([I.m2f(m) for m in [33, 40, 44]], B[16] - B[15] + 0.2, 0.5, r, att=0.6, rel=0.4, warm=400), B[15], 0.8)
for i in range(6): put_m(I.timpani(I.m2f(33), 0.45, r, 1.0), B[15] + 0.2 + i * 0.43, 0.5)
# F) combate sobre o Pacífico (45,2 - 52,9): ostinato épico em Ré menor, 140 bpm, tímpanos e metais
beat = 60 / 140
ost = [50, 50, 57, 50, 53, 50, 57, 55]
progF = [[38, 50, 53, 57], [34, 46, 50, 53], [36, 48, 52, 55], [33, 45, 49, 52]]
t = B[16]; b = 0
while t < B[20] - 0.05:
    bar = b // 8
    ch = progF[bar % 4]
    big = t > T['gigantes']
    put_m(I.pluck(I.m2f(ost[b % 8] - 12 + (5 if big else 0) * 0), 0.8, r, 0.35, 0.5), t, 0.8, -0.2)
    if b % 8 == 0:
        for m in ch[1:]: put_m(I.brass(I.m2f(m), beat * 7.5, 0.6, r, kind="tuba" if m < 45 else "stab"), t, 0.35, 0.1)
        put_m(I.pad([I.m2f(m) for m in ch[1:]], beat * 8, 0.35, r, att=0.3, rel=0.4, warm=900), t, 0.45)
        put_m(I.cymbal(0.3, r, 1.6), t, 0.25, 0.3)
    if b % 4 == 0: put_m(I.timpani(I.m2f(ch[0]), 0.75, r, 1.4), t, 0.65)
    if b % 2 == 1: put_m(I.snare(0.4 if not big else 0.6, r), t, 0.35, 0.15)
    t += beat; b += 1
# G) aniquilação cósmica (52,9 - fim): acorde enorme + coro de pad
for a, ch in [(B[20], [38, 45, 50, 53, 57]), (T['universo'] - 0.1, [34, 46, 53, 58, 62])]:
    put_m(I.pad([I.m2f(m) for m in ch], DUR - a - 0.1, 0.45, r, att=0.4, rel=0.8, warm=1800), a, 0.75)
    for m in ch[1:4]: put_m(I.brass(I.m2f(m), 1.6, 0.8, r, kind="stab"), a, 0.35)
    put_m(I.timpani(I.m2f(ch[0]), 0.9, r, 2.0), a, 0.8); put_m(I.cymbal(0.6, r, 2.6), a, 0.4)
# a música respira sob a voz
env_v = np.abs(voice[0]); win = ns(0.12)
env_v = np.convolve(env_v, np.ones(win) / win, mode="same"); env_v /= env_v.max() + 1e-9
duck = 1 - 0.45 * np.clip(env_v * 3, 0, 1)
fade = np.clip(np.arange(N) / ns(0.4), 0, 1) * np.clip((N - np.arange(N)) / ns(0.5), 0, 1)
music *= (duck * fade)[None, :]

# ---------------------------------------------------------------- efeitos
fx = np.zeros((2, N))
def put(x, t, g=1.0, p=0.0):
    x = np.asarray(x, float)
    place(fx, pan(x, p) if x.ndim == 1 else x, t, g)
def tone(fn, d):
    tt_ = np.arange(ns(d)) / SR
    return fn(tt_)
def meow(f0=520, d=0.55, kit=False):
    """miado: fonte harmônica com contorno sobe-desce e formante 'i-a-u'"""
    tt_ = np.arange(ns(d)) / SR; u = tt_ / d
    f = f0 * (1 + 0.35 * np.sin(np.pi * u ** 0.7)) * (1 + 0.01 * np.sin(2 * np.pi * 6 * tt_))
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * ph) / k ** 1.1 for k in range(1, 14))
    y = bp(y, 600 if not kit else 1200, 4500 if not kit else 7000)
    env = np.sin(np.pi * np.clip(u, 0, 1)) ** 0.6
    return fades(y * env * 0.4, 0.01, 0.04)
def beep(f, d, g=1.0):
    tt_ = np.arange(ns(d)) / SR
    return fades(np.sin(2 * np.pi * f * tt_) * 0.35 * g, 0.003, 0.02)
def noise(d, seed=0):
    return np.random.default_rng(seed).standard_normal(ns(d))
def squirt(d=0.35, seed=1):
    y = bp(noise(d, seed), 1500, 6000); tt_ = np.arange(len(y)) / SR
    return y * np.exp(-tt_ * 7) * 0.4 + G.bubbles(d, r, 40) * 0.5
def engine(d, f=55, seed=2):
    tt_ = np.arange(ns(d)) / SR
    saw = 2 * ((f * tt_ * (1 + 0.02 * np.sin(2 * np.pi * 7 * tt_))) % 1) - 1
    y = lp(saw, 900) * 0.5 + bp(noise(d, seed), 300, 3000) * 0.3
    env = np.minimum(1, tt_ / 0.15) * np.minimum(1, (d - tt_) / 0.2)
    return y * env
def hiss(d, seed=3, lo=2500, hi=9000):
    y = bp(noise(d, seed), lo, hi); tt_ = np.arange(len(y)) / SR
    return y * np.minimum(1, tt_ / 0.05) * np.minimum(1, (d - tt_) / 0.3) * 0.35
def boom(d=2.0, seed=4, f=60, bright=1500):
    tt_ = np.arange(ns(d)) / SR
    y = lp(noise(d, seed), bright) * np.exp(-tt_ * 2.2) + np.sin(2 * np.pi * f * tt_ * (1 - 0.3 * tt_ / d)) * np.exp(-tt_ * 3) * 0.9
    return fades(y * 0.6, 0.003, 0.2)
def rumble(d, seed=5, f0=35, f1=80):
    tt_ = np.arange(ns(d)) / SR
    f = np.linspace(f0, f1, len(tt_))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.6 + lp(noise(d, seed), 250) * 0.8
    return y * np.minimum(1, tt_ / (d * 0.6)) * np.minimum(1, (d - tt_) / 0.25) * 0.6
def laser(d=0.45, f0=2400, f1=300):
    tt_ = np.arange(ns(d)) / SR
    f = f0 * (f1 / f0) ** (tt_ / d)
    y = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.25 + np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * 0.15
    return fades(lp(y, 6000) * np.exp(-tt_ * 2), 0.002, 0.05)
def rise(d, f0=200, f1=1800):
    tt_ = np.arange(ns(d)) / SR
    f = f0 * (f1 / f0) ** (tt_ / d)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR)
    return y * (tt_ / d) ** 1.5 * 0.35
def buzzer(d=0.45):
    tt_ = np.arange(ns(d)) / SR
    y = np.sign(np.sin(2 * np.pi * 110 * tt_)) + np.sign(np.sin(2 * np.pi * 116 * tt_))
    return fades(lp(y, 2500) * 0.18, 0.005, 0.05)
def type_clicks(d, rate=11, seed=6):
    rr = np.random.default_rng(seed); out = np.zeros(ns(d))
    t = 0.0
    while t < d - 0.05:
        G._place_mono(out, G.clink(r, rr.uniform(2500, 4200), 0.03, 0.7), t); t += rr.uniform(0.6, 1.4) / rate
    return out

# madrugada: relógio, geladeira zumbindo
for i in range(int(B[3] / 0.5)): put(G.clink(r, 2700 if i % 2 else 2300, 0.035, 0.5), 0.25 + i * 0.5, 0.1, 0.35)
put(lp(tone(lambda t: np.sin(2 * np.pi * 60 * t) + 0.5 * np.sin(2 * np.pi * 120 * t), B[3] - B[2]), 400) * 0.12, B[2], 0.6)
put(lp(tone(lambda t: np.sin(2 * np.pi * 60 * t) + 0.5 * np.sin(2 * np.pi * 120 * t), B[8] - B[4]), 400) * 0.1, B[4], 0.5)
# acorda: lençol
put(G.whoosh(0.6, r, 0.15, 300, 1800), T['acorda'] + 0.05, 0.5)
# passos arrastados até a cozinha
for i in range(6): put(G.stroll_step(r, 0.8), B[1] + 0.15 + i * 0.3, 0.45, 0.15 * (-1) ** i)
# a "coisa" perto da geladeira: miadinho sonolento
put(meow(430, 0.6), T['gato'] + 0.15, 0.35, 0.2)
# entra e sai da lembrança
for b_ in [B[3], B[4]]: put(G.whoosh(0.55, r, 0.3, 600, 4000), b_ - 0.35, 0.6)
put(G.push_thump(r), T['deitadinho'] + 0.05, 0.4)
put(meow(480, 0.7), T['deitadinho'] + 0.3, 0.35, 0.15)
# filhote pra todo lado
for i in range(9): put(meow(900 + 120 * (i % 4), 0.3, kit=True), B[4] + 0.15 + i * 0.19, 0.3, ((i % 5) - 2) * 0.35)
# coça os olhos
for i in range(3): put(lp(noise(0.25, 10 + i), 1200) * np.hanning(ns(0.25)) * 0.25, T['coca'] + i * 0.28, 0.6)
put(G.whoosh(0.3, r, 0.1, 400, 1600), T['mesmo'] - 0.1, 0.3)
# contando: um miadinho por filhote, o sete! com estrondo
for i, n in enumerate(NUM[:6]): put(meow(950 + i * 60, 0.26, kit=True), n - 0.02, 0.4, -0.2 + i * 0.08)
put(meow(1300, 0.4, kit=True), NUM[6] + 0.05, 0.45)
put(I.timpani(I.m2f(38), 0.95, r, 1.8), NUM[6] - 0.03, 0.8); put(I.cymbal(0.5, r, 2.0), NUM[6] - 0.03, 0.4)
put(G.whoosh(0.4, r, 0.4, 300, 3000), NUM[6] - 0.35, 0.4)
# berços: cada filhote colocado (tum de madeira), as pernas compridas (boing)
for i in range(7): put(G.clink(r, 520 + i * 25, 0.12, 0.4), T['berco'] - 0.1 + i * 0.11, 0.35, -0.6 + i * 0.2)
put(G.creak(0.5, r, 140, 220), T['pernas'] - 0.05, 0.35)
# banho: shampoo e condicionador
put(squirt(0.35, 11), T['shampoo'] - 0.05, 0.6, -0.2); put(squirt(0.35, 12), T['condicionador'] - 0.03, 0.6, 0.2)
put(G.bubbles(B[10] - T['shampoo'], r, 25), T['shampoo'] + 0.2, 0.3)
# Kárcher: ronco, buzina de errado no X, vapor no PSI
put(engine(B[11] - T['karcher'] - 0.1, 52, 13), T['karcher'] - 0.05, 0.55, 0.3)
put(buzzer(0.5), T['karcher'] + 0.05, 0.5)
put(hiss(1.2, 14), T['psi'], 0.6, 0.3)
# Vonder: plim do ✓ e o jatinho suave
for k, m in enumerate([79, 84, 88]): put(I.glock(I.m2f(m), 0.7, r, 1.2), T['vonder'] - 0.05 + k * 0.06, 0.55)
put(hiss(B[12] - T['vonder'] - 0.2, 15, 1500, 6000), T['vonder'] + 0.15, 0.4, -0.2)
put(G.water_bed(B[12] - T['vonder'], r, 0.6), T['vonder'] + 0.15, 0.3)
# computadores ligando e o bip das atividades biológicas
for i in range(7): put(beep(880 + i * 110, 0.08), T['computador'] - 0.3 + i * 0.09, 0.35, -0.5 + i * 0.16)
for i in range(int((B[13] - T['computador'] - 0.3) / 0.6)):
    put(beep(1320, 0.06), T['computador'] + 0.4 + i * 0.6, 0.2, 0.2); put(beep(1320, 0.05), T['computador'] + 0.55 + i * 0.6, 0.12, 0.2)
# roupa de cientista: puf + brilho
put(lp(noise(0.5, 16), 1400) * np.exp(-np.arange(ns(0.5)) / SR * 8) * 0.6, T['roupa'] - 0.05, 0.7)
put(G.whoosh(0.4, r, 0.2, 500, 4000), T['roupa'] - 0.25, 0.4)
for k, m in enumerate([91, 96, 100]): put(I.glock(I.m2f(m), 0.5, r, 1.0), T['roupa'] + 0.1 + k * 0.08, 0.35, (k - 1) * 0.4)
# laboratório: digitando, bips, eureka
put(type_clicks(T['vira'] - T['analisa']), T['analisa'], 0.4, -0.15)
for i in range(int((B[15] - B[14]) / 0.75)): put(beep(1050, 0.05), B[14] + 0.2 + i * 0.75, 0.15, 0.3)
put(G.whoosh(0.3, r, 0.15, 800, 4000), T['vira'] - 0.2, 0.4)
put(I.cymbal(0.6, r, 2.2), T['descobre'] - 0.05, 0.4)
for k, m in enumerate([84, 88, 91, 96]): put(I.glock(I.m2f(m), 0.7, r, 1.4), T['cancer'] - 0.1 + k * 0.07, 0.55)
# a conspiração: trovão
put(boom(2.5, 17, 45, 700), T['revolta'] - 0.1, 0.8)
put(G.breeze(B[16] - B[15], r, 0.6), B[15], 0.25)
# combate sobre o oceano: ondas, impacto inicial, crescimento, fusão, soco, tchibum, poder
put(G.water_bed(B[20] - B[16], r, 1.0, 0.5), B[16], 0.4)
put(G.breeze(B[20] - B[16], r, 1.0, 0.3, 700), B[16], 0.3)
put(boom(2.0, 18, 55, 1200), T['combate'] - 0.05, 0.75); put(G.whoosh(0.5, r, 0.4, 300, 3000), T['combate'] - 0.4, 0.5)
put(rumble(T['sete2'] - T['todos'] + 0.4, 19), T['todos'] + 0.1, 0.8)
put(rise(1.3, 150, 900), T['gigantes'] - 0.9, 0.3)
put(G.whoosh(1.0, r, 0.6, 2500, 300, tail=0.2), T['unem'] - 0.1, 0.8); put(rise(0.9, 300, 2400), T['unem'], 0.3)
put(G.hammer_hit(r, 2.0), T['derrotam'] + 0.1, 0.9); put(boom(1.5, 20, 70, 2500), T['derrotam'] + 0.1, 0.6)
put(G.whoosh(0.6, r, 0.5, 2000, 400), T['mae2'] - 0.25, 0.5)
put(G.splash_big(r), T['mae2'] + 0.35, 0.9)
put(rise(1.2, 120, 1600), T['poder'] - 0.2, 0.45); put(I.cymbal(0.5, r, 2.0, 1.4), T['poder'] + 0.6, 0.35)
put(G.whoosh(0.5, r, 0.4, 400, 3500), B[20] - 0.35, 0.6)
# espaço: lasers dos olhos e planetas explodindo, o sol por último
for i, h in enumerate(HITS):
    put(laser(0.5, 2600 - i * 200, 280), h - 0.3, 0.55, 0.3 - i * 0.2)
    put(boom(1.8, 21 + i, 50 + i * 6, 1800), h, 0.8, -0.3 + i * 0.2)
put(boom(3.0, 30, 38, 900), SUN, 1.0); put(I.cymbal(0.8, r, 2.6, 0.8), SUN, 0.4)

def limiter(x, ceil_db=-1.2, look=0.003, rel=0.08):
    """4x-oversampled peak detection, look-ahead min filter, release one-pole, centred smoothing -> gain curve"""
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1 - np.exp(-1 / (rel * SR))
        gap = ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            out = np.empty(len(seg))
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1 - g) * kr)
                out[k] = g
            g2[a:e] = out
    g3 = ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest")
    g3 = np.minimum(g3, 1.0)
    return x * g3[None, :], g3

# ---------------------------------------------------------------- mix (voz intocada; música e efeitos por baixo)
lv = integrated(voice)
def at(x, target):
    li = integrated(x)
    return x * dbg(target - li) if np.isfinite(li) else x
music = at(music, lv - 16 + 3)   # "música +3 dB"
fx = at(fx, lv - 11 - 6)         # "efeitos -6 dB"
Gdb = -16.0 - integrated(voice + music + fx)
voice *= dbg(Gdb); music *= dbg(Gdb); fx *= dbg(Gdb)
mix, gcurve = limiter(voice + music + fx)
print(f"ganho {Gdb:+.1f} dB, limitador max {-20 * np.log10(gcurve.min()):.2f} dB")
os.makedirs("out", exist_ok=True)
write_wav("out/gatos_mix.wav", mix)
write_wav("out/stem_voz.wav", voice); write_wav("out/stem_musica.wav", music); write_wav("out/stem_efeitos.wav", fx)
print(f"dur {mix.shape[1] / SR:.3f}s  voz {integrated(voice):.1f}  musica {integrated(music):.1f}  efeitos {integrated(fx):.1f}  mix {integrated(mix):.1f} LUFS  pico {true_peak(mix):.1f} dBTP")
