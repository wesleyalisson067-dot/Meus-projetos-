# Trilha e efeitos do short "A prova de matemática" — tudo sintetizado com os geradores da skill (sfx_gen / instruments).
# Saída: out/prova_mix.wav (48 kHz, estéreo, duração exata do vídeo) + stems.
# Uso: python3 audio/prova_som.py  (rodar da pasta do projeto)
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from dsp import SR, ns, rng, place, pan, read_wav, write_wav, integrated, true_peak, lp, hp, bp, dbg, fades
from scipy import ndimage, signal
import sfx_gen as G
import instruments as I

FPS, TOTAL = 30, 2060
T = dict(casa=1.2, noite=2.512, amanha=4.128, tenta=4.976, nada=7.024, cabeca=7.776, desespero=8.768, final=9.824, oito=11.648,
  conseguir=13.888, repetir=14.624, evitado=17.136, videogame=20.512, aulas=21.488, serie=24.144, voltar=25.952, tempo=26.352,
  entao=26.8, aparece=27.904, portal=28.384, magico=28.64, curioso=29.776, atravessa=31.024, aparece2=32.464, estranha=34.672,
  estranho=36.384, professora=37.136, ensinando=38.384, pergunta=41.664, ele=43.024, percebe3=44.016, teleportado=44.784,
  vendo=46.736, segunda=47.504, nao=48.512, recreio=50.512, presta=51.216, anotacoes=52.688, chega=53.392, jogar=54.688,
  videogame2=54.864, revisa=55.488, resolve=57.36, duvida=58.656, estuda=59.184, resolver=60.976, faz=61.968, consegue=64.08,
  dez=64.72, parabens=65.216, passou=66.032, ano=66.688)
B = [0, 9.45, 12.35, 18.15, 20.95, 22.8, 24.6, 26.75, 31.85, 36.95, 41.0, 46.65, 50.05, 53.3, 55.45, 58.2, 61.3, 64.0]
B = [round(b * FPS) / FPS for b in B]
DUR = TOTAL / FPS
N = ns(DUR)
r = rng(11)

# ---------------------------------------------------------------- voz (intocada)
v, vsr = read_wav("voz/voice.wav")
assert vsr == SR, vsr
voice = np.zeros((2, N)); place(voice, v[0], 0.0)

# ---------------------------------------------------------------- música
music = np.zeros((2, N))
def put_m(x, t, g=1.0, p=0.0):
    x = np.asarray(x, float)
    place(music, pan(x, p) if x.ndim == 1 else x, t, g)
# A) noite, aflição (0 - 26,8): Lá menor, pad + vibrafone esparso, 80 bpm
beat = 60 / 80
progA = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]]  # Am F G E
t = 0.0; k = 0
while t < 26.6:
    ch = progA[k % 4]
    put_m(I.pad([I.m2f(m) for m in ch], beat * 4 - 0.1, 0.35, r, att=0.8, rel=1.2, warm=700), t, 0.55)
    put_m(I.pluck(I.m2f(ch[0] - 24), 0.6, r, 1.8, 0.3), t, 0.7, -0.1)
    for j, m in enumerate([ch[2] + 12, ch[1] + 12, ch[0] + 12, ch[1] + 12]):
        if (k + j) % 2 == 0: put_m(I.vibes(I.m2f(m), 0.4, r, 1.4), t + j * beat, 0.5, 0.3)
    t += beat * 4; k += 1
# B) o portal (26,8 - 31,85): arpejo mágico subindo + pad brilhante
for i in range(36):
    tt0 = 27.7 + i * 0.115
    if tt0 > 31.5: break
    m = [69, 72, 76, 79, 81, 84][i % 6] + 12 * ((i // 12) % 2)
    put_m(I.glock(I.m2f(m), 0.45, r, 1.0), tt0, 0.45, ((i % 5) - 2) * 0.2)
put_m(I.pad([I.m2f(m) for m in [57, 64, 69, 72, 76]], 4.0, 0.4, r, att=1.0, rel=1.0, warm=2400, trem=lambda tt_: 1 + 0.2 * np.sin(2 * np.pi * 5.0 * tt_)), 27.6, 0.5)
# C) sala de aula, curiosidade (31,85 - 46,65): Fá maior, pizzicato leve, 100 bpm
beat = 60 / 100
progC = [(41, [65, 69, 72]), (38, [62, 65, 69]), (43, [62, 67, 70]), (36, [64, 67, 72])]
t = B[8]; b = 0
while t < B[11] - 0.05:
    bar, q = divmod(b, 4)
    root, ch = progC[bar % 4]
    put_m(I.pluck(I.m2f(root if q % 2 == 0 else root + 7), 0.6, r, 0.6, 0.35), t, 0.8, -0.15)
    if q % 2 == 1:
        for m in ch: put_m(I.pluck(I.m2f(m), 0.22, r, 0.3, 0.6), t, 0.6, 0.2)
    if q == 0 and bar % 2 == 0: put_m(I.musicbox(I.m2f(ch[2] + 12), 0.4, r, 1.2), t, 0.5, 0.35)
    t += beat; b += 1
# D) segunda chance até o fim (46,65 - fim): Dó maior animado, 116 bpm, escovinha + glock
beat = 60 / 116
progD = [(48, [60, 64, 67]), (45, [57, 60, 64]), (53, [57, 60, 65]), (55, [59, 62, 67])]
mel = [76, 79, 77, 76, 74, 72, 74, 76, 72, 74, 76, 79, 81, 79, 77, 74]
t = B[11]; b = 0
while t < DUR - 0.3:
    bar, q = divmod(b, 4)
    root, ch = progD[bar % 4]
    big = t >= B[17]
    put_m(I.pluck(I.m2f((root if q in (0, 2) else root + 7) - 12), 0.75, r, 0.6, 0.35), t, 0.9, -0.15)
    for m in ch: put_m(I.pluck(I.m2f(m), 0.22, r, 0.35, 0.6), t + beat / 2, 0.6, 0.25)
    put_m(I.brush(0.18 if q % 2 else 0.1, r, 0.25), t + (beat / 2 if q % 2 else 0), 0.8, 0.1)
    if b % 2 == 0: put_m(I.glock(I.m2f(mel[(b // 2) % len(mel)]), 0.3, r, 1.0), t, 0.9 if big else 0.7, 0.35)
    if big and q == 0: put_m(I.brass(I.m2f(ch[0]), beat * 1.5, 0.6, r, kind="stab"), t, 0.35, -0.2)
    t += beat; b += 1
# a música respira sob a voz; corte limpo nas trocas de seção
env_v = np.abs(voice[0]); win = ns(0.12)
env_v = np.convolve(env_v, np.ones(win) / win, mode="same"); env_v /= env_v.max() + 1e-9
duck = 1 - 0.45 * np.clip(env_v * 3, 0, 1)
fade = np.clip(np.arange(N) / ns(0.4), 0, 1) * np.clip((N - np.arange(N)) / ns(0.8), 0, 1)
music *= (duck * fade)[None, :]

# ---------------------------------------------------------------- efeitos
fx = np.zeros((2, N))
def put(x, t, g=1.0, p=0.0):
    x = np.asarray(x, float)
    place(fx, pan(x, p) if x.ndim == 1 else x, t, g)
def beep(f, d, g=1.0):
    tt_ = np.arange(ns(d)) / SR
    y = np.sign(np.sin(2 * np.pi * f * tt_)) * 0.3 + np.sin(2 * np.pi * f * 2 * tt_) * 0.1
    return fades(lp(y, 5000) * g, 0.002, 0.01)
def boing(f0, d=0.35):
    tt_ = np.arange(ns(d)) / SR
    f = f0 * (1 + 0.6 * np.exp(-tt_ * 18)) * (1 + 0.04 * np.sin(2 * np.pi * 14 * tt_))
    return fades(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt_ * 9), 0.002, 0.03)
def scribble(d):
    y = bp(np.random.default_rng(3).standard_normal(ns(d)), 1800, 5000)
    tt_ = np.arange(len(y)) / SR
    return y * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 6 * tt_))) * 0.25
def hum(d, f=110):
    tt_ = np.arange(ns(d)) / SR
    y = (np.sin(2 * np.pi * f * tt_) + 0.5 * np.sin(2 * np.pi * f * 1.5 * tt_ + 1) + 0.3 * np.sin(2 * np.pi * f * 2.01 * tt_)) * (0.7 + 0.3 * np.sin(2 * np.pi * 4.5 * tt_))
    env = np.minimum(1, tt_ / 0.5) * np.minimum(1, (d - tt_) / 0.3)
    return y * env * 0.25

# quarto à noite: tique-taque e grilos lá fora
for i in range(int(B[3])): put(G.clink(r, 2600, 0.04, 0.5), i + 0.3, 0.12, 0.3)
for a, b in [(0, B[3]), (B[6], B[8])]: put(G.crickets(b - a, r), a, 0.18)
# os símbolos batem na cabeça e quicam
for i in range(6): put(boing(520 - i * 40), T['nada'] - 0.35 + i * 0.27 + 0.38, 0.6, (i % 2) * 0.6 - 0.3)
put(I.timpani(I.m2f(40), 0.7, r, 1.5), T['desespero'] - 0.1, 0.6)
put(G.whoosh(0.5, r, 0.2), T['desespero'] - 0.3, 0.4)
put(boing(900, 0.2), T['oito'] - 0.12, 0.5)
put(I.timpani(I.m2f(38), 0.9, r, 1.8), T['repetir'] - 0.1, 0.8); put(I.cymbal(0.3, r, 1.5), T['repetir'] - 0.1, 0.25)
# flashes das lembranças e do portal
for b in [B[3], B[4], B[5], B[6], B[13], B[17]]: put(G.whoosh(0.5, r, 0.35, 500, 3000), b - 0.35, 0.5)
# videogame: bipes
for i in range(18): put(beep([660, 880, 990, 1320, 784][i % 5], 0.07), B[3] + 0.2 + i * 0.14, 0.25, -0.4)
# dormindo na aula: ronco leve
for i in range(2): put(lp(np.random.default_rng(i).standard_normal(ns(0.6)) * np.hanning(ns(0.6)), 300), B[4] + 0.2 + i * 0.9, 0.35)
# pipoca
for i in range(4): put(G.rattle(0.12, r), B[5] + 0.3 + i * 0.62, 0.3)
# portal: abre, zumbe, suga
put(G.whoosh(0.9, r, 0.25, 300, 4000), T['aparece'] - 0.45, 0.9)
put(I.cymbal(0.25, r, 2.0, 1.4), T['aparece'] - 0.2, 0.3)
put(hum(B[8] - T['aparece']), T['aparece'] - 0.1, 0.8)
put(G.whoosh(0.9, r, 0.6, 2500, 300, tail=0.15), T['atravessa'] + 0.05, 1.0)
put(boing(300, 0.4), B[8] + 0.02, 0.5)
# sala de aula: burburinho baixinho
put(G.babble(B[13] - B[8], r, 180, 1.0), B[8], 0.08)
put(G.babble(B[5] - B[4], r, 180, 1.0), B[4], 0.06)
put(G.babble(DUR - B[17], r, 190, 1.0), B[17], 0.06)
put(I.timpani(I.m2f(43), 0.8, r, 1.5), T['teleportado'], 0.7); put(I.cymbal(0.35, r, 1.8), T['teleportado'], 0.3)
put(I.snare(0.7, r), T['nao'] - 0.1, 0.5)
for a, d in [(B[12] + 0.3, 1.0), (B[12] + 1.4, 1.2), (B[14] + 2.0, 1.4), (B[16] + 0.1, 2.6)]: put(scribble(d), a, 0.5, -0.2)
# passos chegando em casa
for i in range(9):
    tt0 = B[13] + 0.1 + i * 0.26
    if T['jogar'] - 0.2 < tt0 < T['revisa'] - 0.45: continue
    put(G.stroll_step(r, 0.4), tt0, 0.45, 0.2)
# dúvida, página, ideia
put(boing(700, 0.25), T['duvida'] - 0.1, 0.5)
put(G.whoosh(0.3, r, 0.1, 1500, 5000), T['estuda'] - 0.05, 0.4)
for k, m in enumerate([84, 88, 91]): put(I.glock(I.m2f(m), 0.6, r, 1.2), T['resolver'] - 0.08 + k * 0.06, 0.6, 0.2)
# todo dia: relógio correndo e páginas
for i in range(16): put(G.clink(r, 3000, 0.03, 0.6), B[16] + i * 0.17, 0.15, 0.3)
for i in range(6): put(G.whoosh(0.25, r, 0.08, 1500, 5000), B[16] + 0.2 + i * 0.42, 0.25)
# o 10! parabéns
put(I.cymbal(0.7, r, 2.4), T['dez'] - 0.2, 0.5)
for k, m in enumerate([72, 76, 79, 84]): put(I.glock(I.m2f(m), 0.7, r, 1.4), T['dez'] - 0.2 + k * 0.07, 0.6)
put(G.applause(DUR - T['parabens'] + 0.2, r, 24), T['parabens'] - 0.15, 0.5)
for k in range(5): put(G.hurrah(r, 230 + k * 25, 1.0, kid=True), T['parabens'] - 0.05 + k * 0.12, 0.35, (k - 2) * 0.3)
put(G.whoosh(0.6, r, 0.15, 800, 5000), T['parabens'] - 0.2, 0.35)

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
Gdb = -16.0 - integrated(voice + music + fx)
voice *= dbg(Gdb); music *= dbg(Gdb); fx *= dbg(Gdb)
mix, gcurve = limiter(voice + music + fx)
print(f"ganho {Gdb:+.1f} dB, limitador max {-20 * np.log10(gcurve.min()):.2f} dB")
os.makedirs("out", exist_ok=True)
write_wav("out/prova_mix.wav", mix)
write_wav("out/stem_voz.wav", voice); write_wav("out/stem_musica.wav", music); write_wav("out/stem_efeitos.wav", fx)
print(f"dur {mix.shape[1] / SR:.3f}s  voz {integrated(voice):.1f}  musica {integrated(music):.1f}  efeitos {integrated(fx):.1f}  mix {integrated(mix):.1f} LUFS  pico {true_peak(mix):.1f} dBTP")
