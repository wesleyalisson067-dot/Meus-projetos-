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

FPS, TOTAL = 30, 1060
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
put(G.creak(1.2, r, 120, 190), 0.2, 0.5, 0.2)
put(G.whoa(r, 140, 0.45), 1.45, 0.8, 0.1)
put(G.push_thump(r), 1.85, 1.2, 0.1)
put(G.hammer_hit(r, 0.5), 1.88, 0.5, 0.3)
put(G.oof(r, "oof", 135), 1.9, 0.9, 0.1)
# transições (flash): whoosh
for t in (2.03, 6.85, 27.8):
    put(G.whoosh(0.4, r, 0.25), t, 0.55)
# cena 2: a escada aparece com um pop + brilho
put(G.clink(r, 1800, 0.15, 1.2), 6.46, 0.7, -0.3)
for i, m in enumerate([84, 88, 91, 96]):
    put(I.glock(I.m2f(m), 0.4, r, 0.9), 6.46 + i * 0.05, 0.6, -0.2)
# pré-história: passarinhos e brisa de fundo
amb = np.zeros((2, N))
seg = (6.95, 27.89)
place(amb, widen(G.bird_chirps(seg[1] - seg[0], r, 0.5), r), seg[0], 0.25)
place(amb, G.breeze(seg[1] - seg[0], r, 0.6), seg[0], 0.35)
place(amb, widen(G.bird_chirps(DUR - 27.89, r, 0.35), r), 27.89, 0.18)
for a, b in [seg, (27.89, DUR)]:
    i, j = ns(a), ns(b); ramp_n = ns(0.25)
    amb[:, i:i + ramp_n] *= np.linspace(0, 1, ramp_n)[None, :]
    amb[:, j - ramp_n:j] *= np.linspace(1, 0, ramp_n)[None, :]
fx += amb
# cena 3: pulinhos
for t in (8.90, 9.39):
    put(G.stroll_step(r, 0.3), t, 0.7)
# cena 4: arrasta o tronco, encosta, sobe, balança, cai
put(G.creak(0.7, r, 70, 110, scale=1.6), 12.15, 0.45)
put(G.push_thump(r), 12.89, 0.9)
put(G.creak(0.6, r, 90, 150), 14.04, 0.6)
put(G.whoa(r, 120, 0.4), 14.55, 0.8)
put(G.push_thump(r), 14.89, 1.2)
put(G.oof(r, "ugh", 115), 14.9, 0.9)
# cena 5: machadadas, tronco em pé, passos, escorregão, "ai"
for t in (16.25, 16.62, 16.98, 17.3, 17.55, 17.8):
    put(G.hammer_hit(r, 0.55), t, 0.75, 0.15)
put(G.push_thump(r), 18.08, 0.8)
for k in range(4):
    put(G.stroll_step(r, 0.2), 18.0 + k * 0.24, 0.6)
put(G.creak(0.4, r, 140, 220), 19.6, 0.6)
put(G.whoa(r, 125, 0.35), 19.62, 0.6)
put(G.oof(r, "ow", 125), 20.25, 0.9)
# cena 6: trilhos chegando, degraus aparecendo, subida, escorregada, tombo
put(G.whoosh(0.5, r, 0.2, 500, 1800), 21.95, 0.45, -0.5)
put(G.whoosh(0.5, r, 0.2, 500, 1800), 22.0, 0.45, 0.5)
for i in range(6):
    put(G.hammer_hit(r, 0.35), 23.28 + i * 0.13, 0.5, -0.2 + i * 0.08)
    put(I.pluck(I.m2f(67 + [0, 2, 4, 5, 7, 9][i]), 0.35, r, 0.4, 0.7), 23.28 + i * 0.13, 0.5)
put(G.creak(1.0, r, 100, 160), 24.4, 0.4)
for i, m in enumerate([72, 76, 79, 84]):
    put(I.glock(I.m2f(m), 0.35, r, 1.0), 25.48 + i * 0.06, 0.5)
put(G.creak(0.65, r, 60, 40, scale=1.8, rough=0.3), 26.81, 0.6)
put(G.whoa(r, 130, 0.5), 26.9, 0.8)
put(G.wood_crack(r), 27.45, 0.7)
put(G.oof(r, "oof", 120), 27.5, 0.9)
# cena 7: metal, pedra, concreto; a ideia
put(G.clink(r, 1500, 0.25, 1.0), 30.13, 0.8, -0.2)
put(G.clink(r, 2300, 0.2, 1.2), 30.17, 0.5, 0.2)
put(G.push_thump(r), 31.43, 1.0, 0.2)
put(G.push_thump(r), 31.7, 1.0, -0.2)
put(G.whoosh(0.3, r, 0.15), 32.12, 0.4)
put(I.triangle(0.5, r, 1.4), 33.42, 0.6)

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
