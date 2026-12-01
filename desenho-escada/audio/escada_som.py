# Trilha e efeitos do short "A história da escada" — tudo sintetizado com os geradores da skill (sfx_gen / instruments).
# Saída: out/escada_mix.wav (48 kHz, estéreo, duração exata do vídeo) + stems.
# Uso: python3 audio/escada_som.py  (rodar da pasta do projeto)
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from dsp import SR, ns, rng, place, pan, widen, read_wav, write_wav, integrated, true_peak, lp, hp, dbg, smooth_noise
from scipy import signal, ndimage
import sfx_gen as G
import instruments as I

FPS, TOTAL = 30, 1840
# tempos novos (narração de 60 s) e rt(): leva um instante da primeira versão (35 s) pro tempo novo — igual a scene.ts
T0 = dict(telhado=0.88, mas1=1.41, cai=1.85, hospital=2.56, calma=3.29, construir=4.36, escada1=6.52, tudo=6.96, alcancar=8.67, altos=9.45,
  arvores=9.93, abrigos=10.36, primeira=10.88, troncos=12.15, inclinados=12.89, mas3=13.52, instaveis=14.04, dificeis=14.59, entao=15.53,
  entalhes=16.84, apoios=18.01, pes=18.6, mas4=18.96, irregulares=19.65, desconf=20.32, solucao=21.13, duas=22.03, pequenas=23.28, madeira=23.99,
  agora=24.35, verdade=25.52, mas5=26.09, escorregar=26.81, tombar=27.32, com=27.89, escadas=28.73, metal=30.17, pedra=31.47, concreto=31.73,
  mas6=32.25, seguranca=33.47, praticidade=34.08)
T = dict(telhado=1.1, mas1=1.733, cai=2.3, hospital=3.267, calma=4.35, construir=5.617, escada1=8.25, tudo=8.833, alcancar=10.9, altos=11.9,
  arvores=12.5, abrigos=13.033, primeira=13.717, troncos=15.317, inclinados=16.183, mas3=17.2, instaveis=17.817, dificeis=18.517, entao=19.9,
  entalhes=21.6, apoios=23.067, pes=23.633, mas4=24.15, irregulares=25.05, desconf=25.85, solucao=27.1, duas=28.233, pequenas=29.633, madeira=30.5,
  agora=31.25, verdade=32.717, mas5=33.6, escorregar=34.4, tombar=35.1, com=35.617, escadas=36.65, metal=38.417, pedra=40.1, concreto=40.433,
  mas6=41.183, seguranca=42.783, praticidade=43.45, assim=44.5, dobraveis=45.7, extensiveis=46.467, modernas=47.867, degraus=48.4,
  corrimaos=49.733, superficies=50.4, efoi=52.017, humanidade=56.45, parabens=57.383, voce2=58.217, escada2=59.45)
ANC = sorted([(0.0, 0.0), (35.3, 44.43)] + [(T0[k], T[k]) for k in T0])
def rt(x):
    for (a0, a1), (b0, b1) in zip(ANC, ANC[1:]):
        if x <= b0: return a1 + (x - a0) * (b1 - a1) / (b0 - a0)
    (a0, a1), (b0, b1) = ANC[-2], ANC[-1]
    return a1 + (x - a0) * (b1 - a1) / (b0 - a0)
DUR = TOTAL / FPS
N = ns(DUR)
r = rng(7)

# ---------------------------------------------------------------- voz (intocada)
v, vsr = read_wav("voz/voice.wav")
assert vsr == SR, vsr
voice = np.zeros((2, N)); place(voice, v[0], 0.0)

# ---------------------------------------------------------------- música: pizzicato + glock + escovinha, 112 bpm, Dó maior
bpm = 112; beat = 60 / bpm
music = np.zeros((2, N))
prog = [(48, [60, 64, 67]), (45, [57, 60, 64]), (53, [57, 60, 65]), (55, [59, 62, 67])]  # C Am F G
mel = [76, 79, 77, 76, 74, 72, 74, 76, 72, 74, 76, 79, 81, 79, 77, 74]
nb = int(DUR / beat) + 1
for b in range(nb):
    t = b * beat
    if t > DUR - 0.2: break
    bar, k = divmod(b, 4)
    root, chord = prog[bar % 4]
    # baixo pizzicato: tônica no 1 e 3, quinta no 2 e 4
    bn = root if k in (0, 2) else root + 7
    place(music, pan(I.pluck(I.m2f(bn - 12), 0.75, r, 0.6, 0.35), -0.15), t)
    # acorde curtinho no contratempo
    for m in chord:
        place(music, pan(I.pluck(I.m2f(m), 0.22, r, 0.35, 0.6), 0.25), t + beat / 2)
    # escovinha
    place(music, pan(I.brush(0.18 if k % 2 else 0.1, r, 0.25), 0.1), t + (beat / 2 if k % 2 else 0))
    # melodia de glock a cada 2 tempos
    if b % 2 == 0:
        place(music, pan(I.glock(I.m2f(mel[(b // 2) % len(mel)]), 0.28, r, 1.0), 0.35), t)
# a música respira: entra baixinho, abaixa sob a voz (ducking pelo envelope da voz), sai no fim
env_v = np.abs(voice[0])
win = ns(0.12)
env_v = np.convolve(env_v, np.ones(win) / win, mode="same")
env_v /= env_v.max() + 1e-9
duck = 1 - 0.45 * np.clip(env_v * 3, 0, 1)
fade = np.clip(np.arange(N) / ns(0.4), 0, 1) * np.clip((N - np.arange(N)) / ns(0.6), 0, 1)
music *= (duck * fade)[None, :]

# ---------------------------------------------------------------- efeitos
fx = np.zeros((2, N))
def put(x, t, g=1.0, p=0.0):
    x = np.asarray(x, float)
    place(fx, pan(x, p) if x.ndim == 1 else x, t, g)

# cena 1: caixotes rangendo, "uoa", queda
put(G.creak(1.2, r, 120, 190), 0.3, 0.5, 0.2)
put(G.whoa(r, 140, 0.45), T['mas1'] + 0.04, 0.8, 0.1)
put(G.push_thump(r), T['cai'], 1.2, 0.1)
put(G.hammer_hit(r, 0.5), T['cai'] + 0.03, 0.5, 0.3)
put(G.oof(r, "oof", 135), T['cai'] + 0.05, 0.9, 0.1)
# transições (flash): whoosh
for f in (87, 263, 1068, 1333):
    put(G.whoosh(0.4, r, 0.25), f / FPS - 0.07, 0.55)
# cena 2: a escada aparece com um pop + brilho
put(G.clink(r, 1800, 0.15, 1.2), T['escada1'] - 0.06, 0.7, -0.3)
for i, m in enumerate([84, 88, 91, 96]):
    put(I.glock(I.m2f(m), 0.4, r, 0.9), T['escada1'] - 0.06 + i * 0.05, 0.6, -0.2)
# ambiente: passarinhos e brisa (pré-história), menos na tarde e no dia moderno
amb = np.zeros((2, N))
segs = [((263 / FPS, 1068 / FPS), 0.25, 0.35, 0.5), ((1068 / FPS, 1333 / FPS), 0.18, 0.0, 0.35), ((1333 / FPS, DUR), 0.2, 0.2, 0.45)]
for (a0, b0), gb, gw, dens in segs:
    seg = np.zeros((2, N))
    place(seg, widen(G.bird_chirps(b0 - a0, r, dens), r), a0, gb)
    if gw: place(seg, G.breeze(b0 - a0, r, 0.6), a0, gw)
    i, j = ns(a0), min(N, ns(b0)); ramp_n = ns(0.25)
    seg[:, i:i + ramp_n] *= np.linspace(0, 1, ramp_n)[None, :]
    seg[:, j - ramp_n:j] *= np.linspace(1, 0, ramp_n)[None, :]
    amb += seg
fx += amb
# cena 3: pulinhos
for t in (rt(8.90), rt(9.39)):
    put(G.stroll_step(r, 0.3), t, 0.7)
# cena 4: arrasta o tronco, encosta, sobe, balança, cai
put(G.creak(0.7, r, 70, 110, scale=1.6), T['troncos'], 0.45)
put(G.push_thump(r), T['inclinados'], 0.9)
put(G.creak(0.6, r, 90, 150), T['instaveis'], 0.6)
put(G.whoa(r, 120, 0.4), T['instaveis'] + 0.5, 0.8)
put(G.push_thump(r), T['instaveis'] + 0.85, 1.2)
put(G.oof(r, "ugh", 115), T['instaveis'] + 0.86, 0.9)
# cena 5: machadadas, tronco em pé, passos, escorregão, "ai"
for t in (16.25, 16.62, 16.98, 17.3, 17.55, 17.8):
    put(G.hammer_hit(r, 0.55), rt(t), 0.75, 0.15)
put(G.push_thump(r), rt(17.85) + 0.2, 0.8)
for k in range(4):
    put(G.stroll_step(r, 0.2), T['apoios'] + k * (T['mas4'] - T['apoios']) / 4, 0.6)
put(G.creak(0.4, r, 140, 220), T['irregulares'] - 0.05, 0.6)
put(G.whoa(r, 125, 0.35), T['irregulares'] - 0.03, 0.6)
put(G.oof(r, "ow", 125), T['desconf'] - 0.07, 0.9)
# cena 6: trilhos chegando, degraus aparecendo, subida, escorregada, tombo
put(G.whoosh(0.5, r, 0.2, 500, 1800), T['duas'] - 0.08, 0.45, -0.5)
put(G.whoosh(0.5, r, 0.2, 500, 1800), T['duas'] - 0.03, 0.45, 0.5)
for i in range(6):
    put(G.hammer_hit(r, 0.35), T['pequenas'] + i * 0.13, 0.5, -0.2 + i * 0.08)
    put(I.pluck(I.m2f(67 + [0, 2, 4, 5, 7, 9][i]), 0.35, r, 0.4, 0.7), T['pequenas'] + i * 0.13, 0.5)
put(G.creak(1.0, r, 100, 160), T['agora'] + 0.05, 0.4)
for i, m in enumerate([72, 76, 79, 84]):
    put(I.glock(I.m2f(m), 0.35, r, 1.0), T['verdade'] - 0.04 + i * 0.06, 0.5)
put(G.creak(0.65, r, 60, 40, scale=1.8, rough=0.3), T['escorregar'], 0.6)
put(G.whoa(r, 130, 0.5), T['escorregar'] + 0.09, 0.8)
put(G.wood_crack(r), T['tombar'] + 0.13, 0.7)
put(G.oof(r, "oof", 120), T['tombar'] + 0.18, 0.9)
# cena 7: metal, pedra, concreto; a ideia
put(G.clink(r, 1500, 0.25, 1.0), T['metal'] - 0.04, 0.8, -0.2)
put(G.clink(r, 2300, 0.2, 1.2), T['metal'], 0.5, 0.2)
put(G.push_thump(r), T['pedra'] - 0.04, 1.0, 0.2)
put(G.push_thump(r), T['concreto'] - 0.03, 1.0, -0.2)
put(G.whoosh(0.3, r, 0.15), rt(32.2) - 0.08, 0.4)
put(I.triangle(0.5, r, 1.4), T['seguranca'] - 0.05, 0.6)
# cena 8: dobrável abre (pop + clack), extensível sobe (catraca), degraus, corrimão, antiderrapante
put(G.clink(r, 1600, 0.15, 1.1), T['dobraveis'] - 0.08, 0.6, -0.3)
put(G.clink(r, 900, 0.2, 0.9), T['dobraveis'] + 0.53, 0.8, -0.3)
put(G.push_thump(r), T['dobraveis'] + 0.55, 0.6, -0.3)
for i in range(7):
    put(G.clink(r, 2600 + i * 120, 0.06, 1.4), T['extensiveis'] + 0.1 + i * 0.1, 0.4, 0.35)
put(G.whoosh(0.35, r, 0.15), T['modernas'] - 0.6, 0.4)
for i in range(4):
    put(G.clink(r, 1400, 0.12, 1.0), T['degraus'] - 0.05 + i * 0.24, 0.55)
    put(I.pluck(I.m2f(72 + [0, 4, 7, 12][i]), 0.3, r, 0.4, 0.7), T['degraus'] - 0.05 + i * 0.24, 0.45)
put(G.clink(r, 1100, 0.25, 0.8), T['corrimaos'] - 0.06, 0.7)
for i, m in enumerate([84, 88, 91, 96, 100]):
    put(I.glock(I.m2f(m), 0.35, r, 0.9), T['superficies'] + 0.05 + i * 0.1, 0.5, 0.1)
# cena 9: subida segura (passos nos degraus), pulinho pro telhado, parabéns (confete + aplausos), escada!
for k in range(6):
    put(G.stroll_step(r, 0.25), 52.1 + (k + 0.6) * 0.4, 0.55, 0.3)
    put(G.clink(r, 1700, 0.05, 1.3), 52.1 + (k + 0.6) * 0.4, 0.2, 0.3)
put(G.stroll_step(r, 0.35), 55.1, 0.8, 0.2)
for t0 in (T['parabens'] - 0.06, T['escada2'] - 0.06):
    put(G.whoosh(0.3, r, 0.2, 800, 3000), t0 - 0.05, 0.4)
    for i in range(30):
        put(G.clink(r, 2000 + (i * 397) % 2500, 0.03, 1.6), t0 + 0.02 + i * 0.035, 0.12, ((i * 37) % 11) / 5.5 - 1)
# aplausos: muitas palmas curtas
for i in range(80):
    tt = T['parabens'] + (i * 0.6180339 % 1) * 3.6
    put(G.stroll_step(r, 0.12), tt, 0.35 * (1 - (tt - T['parabens']) / 4.2), ((i * 53) % 11) / 5.5 - 1)
for i, m in enumerate([72, 76, 79, 84, 88]):
    put(I.glock(I.m2f(m), 0.5, r, 1.0), T['escada2'] + i * 0.07, 0.6)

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
        # one-pole release, run only over clusters of reduced samples (elsewhere the gain is 1)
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
mix = voice + music + fx
# mesmo ganho em tudo até -16 LUFS e limitador do template (4x, teto -1,2 dBTP) — a voz não é processada além do ganho
Gdb = -16.0 - integrated(mix)
voice *= dbg(Gdb); music *= dbg(Gdb); fx *= dbg(Gdb)
mix, gcurve = limiter(voice + music + fx)
print(f"ganho {Gdb:+.1f} dB, limitador max {-20 * np.log10(gcurve.min()):.2f} dB")
os.makedirs("out", exist_ok=True)
write_wav("out/escada_mix.wav", mix)
write_wav("out/stem_voz.wav", voice); write_wav("out/stem_musica.wav", music); write_wav("out/stem_efeitos.wav", fx)
print(f"dur {mix.shape[1] / SR:.3f}s  voz {integrated(voice):.1f}  musica {integrated(music):.1f}  efeitos {integrated(fx):.1f}  mix {integrated(mix):.1f} LUFS  pico {true_peak(mix):.1f} dBTP")
