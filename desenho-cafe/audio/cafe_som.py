# Trilha e efeitos do short "O café e os cinco gatos": tudo sintetizado com os geradores da skill (sfx_gen / instruments).
# Saída: out/cafe_mix.wav (48 kHz, estéreo, duração exata do vídeo: 3255 quadros = 108,5 s) + stems.
# Uso: python3 audio/cafe_som.py  (rodar da pasta do projeto)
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

FPS = 30
# a narração nova é mais lenta: os tempos abaixo são os da narração antiga e passam pelo mapa voz/warp.json
import json as _json
_W = _json.load(open("voz/warp.json"))
def wt(t):
    o, n = _W["old"], _W["new"]
    if t <= o[0]: return n[0] + (t - o[0])
    if t >= o[-1]: return n[-1] + (t - o[-1])
    return float(np.interp(t, o, n))
TOTAL = int(np.ceil(_W["total_new"] * FPS))
# mesmos tempos de palavra de src/videos/cafe/scene.ts
T = dict(
  acorda=0.611, conturbada=1.759, confusa=2.444, cafe=3.741, acabou=4.037, po=4.426, mercado=5.648, mas=6.481, porta=7.333,
  gatos=8.259, agitados=8.815, saem=9.944, casa=10.5, missao=11.593, resgatar=12.111, cinco=12.537,
  procurando=13.056, encontra=14.111, tartaruga=14.519, conselhos=15.574, so=16.519, atende=17.0, carcaca=18.389, rato=18.87,
  quinze=19.426, quatro=20.056, cinquenta=20.704, vinte=22.037, segundos=22.444,
  depois=23.037, rato2=23.407, prece=24.148, jabuti=24.444, pre=25.537, responder=26.852, pergunta=27.278, porque=27.833, existimos=28.037,
  sabe=29.111, volta=29.778, principio=30.556, universo=30.944, particulas=32.074, quarks=33.852, gluons=34.389,
  descoberto=34.944, existencia=35.796, volta2=36.593, futuro=37.093, passado=37.759, presente=38.593, agora2=39.185, futuro2=39.593,
  alterado=40.852, antigo=41.5, passado2=41.759,
  resposta=42.907, falar=43.833, tartaruga2=44.278, porem=44.926, velha=45.852, antes=46.926, onde=47.333, gatos3=48.185, morre=48.852,
  javali=50.593, branco=51.667, outro=52.556, planeta=53.056, preguica=53.852, jornada=54.926, cava=55.981, buraco=56.296, terra=57.333,
  duzentos=58.204, colher=59.426, vassoura=59.981, metal=60.407, atravessa=60.907, planeta2=61.463,
  chega=62.759, mudou=63.611, lugar=63.889, borda=65.019, observavel=65.593,
  preguica2=66.574, constroi=67.907, minhoca=68.648, miojo=69.222, salsicha=69.722, sardinha=70.185, batido=70.815, liquidificador=71.259,
  energia=72.519, vira=73.148, minhoca2=73.778,
  exige=75.0, alma=76.241, entregar=76.907, lembra=77.944, pega=79.204, entrega=80.037, come=81.259,
  consumir=82.556, transforma=84.074, lobo=84.537, ameaca=85.481, destruir=85.759, tecido=86.463, realidade=86.796,
  proteger=87.444, usa=88.63, golpe=88.833, vitamina=89.167, b12=89.574, acaba=90.222, todas=91.5,
  sabedoria=92.944, tudo=94.574, menos=94.759, gatos4=95.907, vida=97.204, nunca=98.463,
  mercado2=99.833, fechado=100.241, chegar=101.093, ve=101.963, gatos5=102.204, tomando=102.757, cafe2=103.165,
  acha=103.85, doido=104.369, repente=105.109, apaga=106.085)
B = [0, 3.05, 4.7, 7.2, 9.85, 10.9, 12.95, 16.4, 22.9, 28.65, 29.85, 30.8, 31.95, 34.9, 36.5, 38.4, 42.2, 44.85, 49.35, 53.5,
     55.4, 60.8, 61.85, 64.3, 66.4, 72.05, 74.25, 76.6, 82.0, 87.25, 89.95, 91.95, 96.45, 99.05, 100.85, 102.05, 103.6]
T = {k: wt(v) for k, v in T.items()}
B = [round(wt(b) * FPS) / FPS for b in B]
DUR = TOTAL / FPS
N = ns(DUR)
r = rng(31)
OFF = T['apaga'] + 0.02          # o apagão: a música some de uma vez

# ---------------------------------------------------------------- voz (intocada)
v, vsr = read_wav("voz/voice.wav")
assert vsr == SR, vsr
voice = np.zeros((2, N)); place(voice, v[0][: N], 0.0)

# ---------------------------------------------------------------- música
music = np.zeros((2, N))
def put_m(x, t, g=1.0, p=0.0):
    x = np.asarray(x, float)
    place(music, pan(x, p) if x.ndim == 1 else x, t, g)
def P(ch, d, vel=0.35, warm=900, att=0.6, rel=0.7):
    return I.pad([I.m2f(m) for m in ch], d, vel, r, att=att, rel=rel, warm=warm)
def loop(t0, t1, beat, fn):
    t, b = t0, 0
    while t < t1 - 0.05:
        fn(t, b); t += beat; b += 1

# A) manhã confusa (0 - 7,2): Ré menor, pad sonolento que desafina + vibrafone esparso, 72 bpm
beat = 60 / 72
for k, ch in enumerate([[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]]):
    a = k * beat * 2.4
    if a < B[3] - 0.5: put_m(P(ch, min(beat * 2.4, B[3] - a) - 0.05, 0.33, 600, 0.8, 0.6), a, 0.55)
for j, m in enumerate([69, 74, 72, 77, 76, 69, 70, 69]):
    put_m(I.vibes(I.m2f(m), 0.35, r, 1.6), 0.3 + j * beat * 1.1, 0.42, 0.4 * np.sin(j * 1.7))
# B) fuga dos gatos e a missão (7,2 - 12,95): Sol menor apressado, 150 bpm, pizzicato + caixa
beat = 60 / 150
bassB = [43, 43, 50, 43, 46, 43, 50, 48]
def secB(t, b):
    put_m(I.pluck(I.m2f(bassB[b % 8]), 0.6, r, 0.45, 0.4), t, 0.75, -0.2)
    if b % 2 == 1:
        for m in [67, 70, 74] if (b // 8) % 2 == 0 else [66, 69, 72]: put_m(I.pluck(I.m2f(m), 0.22, r, 0.3, 0.6), t, 0.45, 0.25)
    put_m(I.brush(0.14 if b % 2 else 0.08, r, 0.2), t, 0.55, 0.1)
loop(B[3], T['missao'] - 0.05, beat, secB)
for k, ch in enumerate([[55, 62, 67], [58, 65, 70], [62, 67, 74]]):   # "missão!" fanfarra
    for m in ch: put_m(I.brass(I.m2f(m), 0.35 if k < 2 else 1.1, 0.75, r, kind="stab"), T['missao'] - 0.06 + k * 0.16, 0.32, (m % 3 - 1) * 0.3)
put_m(I.timpani(I.m2f(43), 0.9, r, 1.8), T['missao'] - 0.06, 0.7)
loop(T['resgatar'] + 0.35, B[6] - 0.05, beat, secB)
# C) floresta da tartaruga (12,95 - 22,9): Lá menor misterioso, flauta (pífaro) + pad, 84 bpm
beat = 60 / 84
for a, b_, ch in [(B[6], B[7], [45, 52, 57, 60]), (B[7], T['carcaca'], [41, 48, 53, 57]), (T['carcaca'], B[8], [44, 52, 56, 59])]:
    put_m(P(ch, b_ - a + 0.3, 0.33, 900, 0.7, 0.6), a, 0.55)
fl = [(76, 1), (74, 0.5), (72, 0.5), (69, 2), (72, 1), (71, 0.5), (69, 0.5), (64, 2), (65, 1), (67, 1), (69, 1.5), (71, 0.5), (72, 2)]
t = B[6] + 0.25
for m, d in fl:
    if t > T['carcaca'] - 0.3: break
    put_m(I.fife(I.m2f(m), d * beat * 0.95, 0.5, r), t, 0.35, 0.2); t += d * beat
# o cronômetro do rato morto: tique-taque com pizzicato grave
loop(T['quinze'] - 0.1, B[8] - 0.1, 60 / 120, lambda t, b: put_m(I.pluck(I.m2f(40 if b % 2 == 0 else 47), 0.5, r, 0.35, 0.3), t, 0.7, -0.1))
# D) a prece do jabuti (22,9 - 29,85): coro grave em Ré dórico + tímpanos rituais, pergunta suspensa
put_m(P([38, 45, 50, 53, 57], B[10] - T['prece'] + 0.2, 0.42, 1400, 0.9, 0.5), T['prece'] - 0.15, 0.7)
put_m(P([40, 47, 52, 55, 59], T['sabe'] - T['porque'] + 0.3, 0.42, 2000, 0.3, 0.4), T['porque'] - 0.1, 0.6)
for i in range(int((T['porque'] - T['prece']) / 0.857)):
    put_m(I.timpani(I.m2f(38 if i % 4 else 33), 0.55 if i % 4 else 0.8, r, 1.6), T['prece'] + i * 0.857, 0.55)
# E) viagem ao princípio do universo (29,85 - 42,2): arpejos que sobem, acorde enorme no Big Bang, quarks brincalhões
beat = 60 / 132
arp = [62, 66, 69, 74, 69, 66]
t = B[10]; i = 0
while t < B[11] - 0.05: put_m(I.vibes(I.m2f(arp[i % 6] + i), 0.4, r, 1.0), t, 0.45, ((i % 5) - 2) * 0.2); t += beat / 2; i += 1
put_m(P([26, 38, 45, 50, 54, 57], B[12] - B[11] + 0.5, 0.5, 2400, 0.05, 0.8), B[11], 0.85)
for m in [50, 54, 57, 62]: put_m(I.brass(I.m2f(m), 1.3, 0.9, r, kind="horn"), B[11], 0.3)
put_m(I.cymbal(0.7, r, 2.8), B[11], 0.4)
melQ = [79, 83, 86, 83, 81, 78, 76, 78, 79, 81, 83, 86, 88, 86, 83, 81]
def secQ(t, b):
    put_m(I.glock(I.m2f(melQ[b % 16]), 0.45, r, 0.8), t, 0.45, 0.4 * np.sin(b))
    if b % 2 == 0: put_m(I.pluck(I.m2f([43, 47, 50, 45][(b // 4) % 4]), 0.6, r, 0.4, 0.4), t, 0.6, -0.2)
loop(B[12], T['existencia'] - 0.1, 60 / 150, secQ)
for k, m in enumerate([74, 78, 81, 86, 90]): put_m(I.glock(I.m2f(m), 0.7, r, 1.6), T['existencia'] - 0.08 + k * 0.06, 0.5)
put_m(P([50, 54, 57, 62, 66], B[14] - T['existencia'] + 0.3, 0.4, 2600, 0.15, 0.4), T['existencia'] - 0.05, 0.6)
# o futuro que no passado era o presente: relógios em tempos diferentes, pad que gira entre três acordes
for k, (a, ch) in enumerate([(B[14], [45, 52, 57, 61]), (T['passado'] - 0.1, [41, 48, 53, 57]), (T['presente'] - 0.1, [43, 50, 55, 59]),
                             (T['futuro2'] - 0.1, [45, 52, 57, 61]), (T['alterado'] - 0.1, [40, 47, 52, 56]), (T['passado2'] - 0.1, [41, 48, 53, 57])]):
    nxt = [T['passado'] - 0.1, T['presente'] - 0.1, T['futuro2'] - 0.1, T['alterado'] - 0.1, T['passado2'] - 0.1, B[16]][k]
    put_m(P(ch, nxt - a + 0.3, 0.32, 1500, 0.25, 0.35), a, 0.55)
loop(B[15], B[16] - 0.1, 60 / 100, lambda t, b: put_m(I.musicbox(I.m2f([81, 84, 88, 86, 84, 79][b % 6]), 0.4, r, 1.2), t, 0.4, 0.3 * np.sin(b * 2)))
# F) a tartaruga morre (42,2 - 49,35): Ré menor lento, caixinha de música triste, 66 bpm
beat = 60 / 66
for k, ch in enumerate([[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52], [50, 53, 57]]):
    a = B[16] + k * beat * 2
    if a < B[18] - 0.3: put_m(P(ch, min(beat * 2, B[18] - a) + 0.2, 0.32, 800, 0.6, 0.6), a, 0.55)
mb = [74, 72, 69, 70, 69, 65, 67, 69, 62, 64, 65, 64, 62]
for i, m in enumerate(mb):
    if B[16] + 0.3 + i * beat * 0.75 < T['morre'] + 0.3: put_m(I.musicbox(I.m2f(m), 0.5, r, 1.6), B[16] + 0.3 + i * beat * 0.75, 0.5, 0.25 * np.sin(i))
put_m(P([38, 45, 50], B[18] - T['morre'] + 0.2, 0.35, 500, 0.2, 0.6), T['morre'], 0.6)
# G) o javali do outro lado do planeta (49,35 - 53,5): tema grave do javali, tuba e tímpano
for k, m in enumerate([33, 36, 40, 39, 33]):
    put_m(I.brass(I.m2f(m + 12), 0.5 if k < 4 else 1.4, 0.8, r, kind="tuba"), T['javali'] - 0.1 + k * 0.32, 0.55)
put_m(P([33, 40, 45, 48], B[19] - B[18] + 0.2, 0.38, 700, 0.5, 0.5), B[18], 0.6)
put_m(I.timpani(I.m2f(33), 0.8, r, 2.0), T['javali'] - 0.1, 0.6)
# H) preguiça e a escavação de 200 anos (53,5 - 64,3): tuba preguiçosa, 92 bpm; durante o lapso de tempo acelera
def secH(t, b, fast=False):
    bass = [36, 43, 41, 43, 36, 43, 38, 43]
    put_m(I.brass(I.m2f(bass[b % 8] + 12), 0.28, 0.6, r, kind="tuba"), t, 0.5, -0.15)
    if b % 2 == 1: put_m(I.pluck(I.m2f([64, 67, 72][b % 3]), 0.25, r, 0.35, 0.6), t, 0.45, 0.25)
    put_m(I.brush(0.09 if b % 2 else 0.05, r, 0.18), t, 0.45, 0.1)
loop(B[19], T['cava'] - 0.05, 60 / 92, secH)
t = T['cava']; b = 0
while t < B[21] - 0.1:
    u = (t - T['cava']) / (B[21] - T['cava'])
    secH(t, b); t += (60 / 92) / (1 + 2.2 * u); b += 1
put_m(P([48, 55, 60, 64, 67], 1.4, 0.4, 1800, 0.05, 0.6), T['atravessa'] - 0.05, 0.6)
loop(B[22], T['mudou'] - 0.05, 60 / 92, secH)
for k, m in enumerate([55, 54, 53, 52]): put_m(I.brass(I.m2f(m), 0.32 if k < 3 else 0.9, 0.7, r, kind="horn", fall=-8 if k == 3 else 0), T['mudou'] - 0.05 + k * 0.32, 0.35)
# I) zoom cósmico e o liquidificador (64,3 - 74,25)
put_m(P([38, 45, 50, 57, 62], B[24] - B[23] + 0.2, 0.42, 2200, 0.8, 0.4), B[23], 0.65)
t = B[23]; i = 0
while t < B[24] - 0.1: put_m(I.glock(I.m2f(74 + (i * 5) % 24), 0.35, r, 0.9), t, 0.35, ((i % 5) - 2) * 0.25); t += 0.13; i += 1
melK = [72, 74, 76, 79, 76, 74, 72, 67, 69, 72, 74, 76, 74, 72, 69, 67]
def secK(t, b):
    put_m(I.pluck(I.m2f([48, 55, 53, 55][(b // 4) % 4] - (0 if b % 2 == 0 else -7)), 0.6, r, 0.4, 0.4), t, 0.7, -0.2)
    if b % 2 == 0: put_m(I.glock(I.m2f(melK[(b // 2) % 16]), 0.4, r, 0.8), t, 0.45, 0.3)
    put_m(I.brush(0.12 if b % 2 else 0.06, r, 0.2), t, 0.5, 0.1)
loop(B[24], T['energia'] - 0.1, 60 / 126, secK)
put_m(P([41, 48, 53, 57, 60, 65], B[26] - T['energia'] + 0.2, 0.45, 2800, 1.0, 0.4), T['energia'] - 0.1, 0.7)
# J) a borda do universo e a alma (74,25 - 82): drone grave e pulso de tímpano, tremolo de pad quando ele come
put_m(P([33, 40, 44, 45], B[27] - B[26] + 0.3, 0.45, 450, 0.4, 0.4), B[26], 0.8)
for i in range(int((B[27] - B[26]) / 0.5)): put_m(I.timpani(I.m2f(33), 0.45, r, 1.0), B[26] + 0.15 + i * 0.5, 0.45)
put_m(P([38, 45, 50, 53, 57], T['pega'] - B[27] + 0.3, 0.35, 900, 0.5, 0.4), B[27], 0.6)
put_m(P([50, 57, 62, 65, 69], T['come'] - T['pega'] + 0.2, 0.38, 2400, 0.4, 0.3), T['pega'] - 0.1, 0.55)
put_m(P([33, 40, 44, 47], B[28] - T['come'] + 0.3, 0.45, 500, 0.1, 0.4), T['come'], 0.75)
# K) o lobo e o golpe da vitamina B12 (82 - 91,95): ostinato épico em Ré menor, 144 bpm
beat = 60 / 144
ost = [50, 50, 57, 50, 53, 50, 57, 55]
progF = [[38, 50, 53, 57], [34, 46, 50, 53], [36, 48, 52, 55], [33, 45, 49, 52]]
put_m(P([33, 45, 49, 52], T['transforma'] - B[28] + 0.1, 0.4, 600, 1.2, 0.1), B[28], 0.65)
def secF(t, b):
    ch = progF[(b // 8) % 4]
    put_m(I.pluck(I.m2f(ost[b % 8] - 12), 0.8, r, 0.35, 0.5), t, 0.8, -0.2)
    if b % 8 == 0:
        for m in ch[1:]: put_m(I.brass(I.m2f(m), beat * 7.5, 0.6, r, kind="stab"), t, 0.35, 0.1)
        put_m(P(ch[1:], beat * 8, 0.35, 900, 0.3, 0.4), t, 0.45)
        put_m(I.cymbal(0.3, r, 1.6), t, 0.25, 0.3)
    if b % 4 == 0: put_m(I.timpani(I.m2f(ch[0]), 0.75, r, 1.4), t, 0.65)
    if b % 2 == 1: put_m(I.snare(0.5, r), t, 0.35, 0.15)
loop(T['transforma'] - 0.05, T['b12'] - 0.1, beat, secF)
for k, ch in enumerate([[50, 57, 62, 66], [52, 59, 64, 68], [54, 61, 66, 69, 74]]):   # vitória em Ré maior
    for m in ch: put_m(I.brass(I.m2f(m), 0.4 if k < 2 else 1.6, 0.85, r, kind="stab" if k < 2 else "horn"), T['acaba'] - 0.3 + k * 0.18, 0.3, (m % 3 - 1) * 0.3)
put_m(I.timpani(I.m2f(38), 1.0, r, 2.4), T['acaba'] + 0.06, 0.8); put_m(I.cymbal(0.7, r, 2.8), T['acaba'] + 0.06, 0.45)
put_m(P([38, 50, 54, 57, 62], B[31] - T['acaba'] + 0.3, 0.42, 2200, 0.1, 0.5), T['acaba'] + 0.05, 0.6)
# L) toda a sabedoria do universo (91,95 - 94,76): pad brilhante + cintilação; no "menos" tudo cai
put_m(P([50, 57, 62, 66, 69, 74], T['menos'] - B[31] + 0.1, 0.42, 3200, 0.6, 0.1), B[31], 0.7)
t = B[31]; i = 0
while t < T['menos'] - 0.1: put_m(I.glock(I.m2f([86, 90, 93, 98, 93, 90][i % 6]), 0.3, r, 1.0), t, 0.35, 0.5 * np.sin(i)); t += 0.15; i += 1
# M) a vida inteira procurando (94,76 - 100,85): caixinha de música melancólica em Ré menor
beat = 60 / 76
for k, ch in enumerate([[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52], [50, 53, 57], [43, 46, 50]]):
    a = T['menos'] + 0.25 + k * beat * 2
    if a < T['fechado'] - 0.3: put_m(P(ch, min(beat * 2, T['fechado'] - a) + 0.2, 0.3, 700, 0.5, 0.5), a, 0.5)
mb2 = [69, 70, 69, 65, 62, 64, 65, 67, 69, 67, 65, 64, 62, 61, 62]
for i, m in enumerate(mb2):
    a = T['menos'] + 0.4 + i * beat * 0.7
    if a < T['fechado'] - 0.2: put_m(I.musicbox(I.m2f(m), 0.5, r, 1.5), a, 0.5, 0.25 * np.sin(i))
# N) em casa: os gatos tomando café (100,85 - apagão): jazz de vibrafone e escovinha, Fá maior, 104 bpm; corta no "apaga"
beat = 60 / 104
progN = [[41, 57, 60, 64], [38, 57, 60, 65], [43, 58, 62, 65], [36, 58, 60, 64]]
melN = [72, 69, 67, 65, 67, 69, 72, 74, 72, 70, 69, 67, 65, 64, 65, 67]
def secN(t, b):
    ch = progN[(b // 4) % 4]
    if b % 4 == 0:
        put_m(I.pluck(I.m2f(ch[0]), 0.9, r, 0.3, 0.3), t, 0.7, -0.2)
        for m in ch[1:]: put_m(I.vibes(I.m2f(m), 0.3, r, 1.4), t, 0.35, 0.2)
    elif b % 2 == 0: put_m(I.pluck(I.m2f(ch[0] + 7), 0.6, r, 0.3, 0.3), t, 0.55, -0.2)
    if b % 2 == 0 and t > T['gatos5'] - 0.2: put_m(I.vibes(I.m2f(melN[(b // 2) % 16]), 0.4, r, 0.9), t, 0.45, 0.35)
    put_m(I.brush(0.1 if b % 2 else 0.05, r, 0.3, swish=b % 2 == 0), t, 0.5, 0.1)
loop(B[34] + 0.1, OFF - 0.1, beat, secN)
put_m(P([41, 48, 53, 56, 60], 0.9, 0.35, 900, 0.05, 0.6), T['doido'] - 0.1, 0.45)   # acorde "estranho"
# a música respira sob a voz
env_v = np.abs(voice[0]); win = ns(0.12)
env_v = np.convolve(env_v, np.ones(win) / win, mode="same"); env_v /= env_v.max() + 1e-9
duck = 1 - 0.45 * np.clip(env_v * 3, 0, 1)
idx = np.arange(N)
fade = np.clip(idx / ns(0.3), 0, 1) * np.clip((ns(OFF) - idx) / ns(0.06), 0, 1)
music *= (duck * fade)[None, :]

# ---------------------------------------------------------------- efeitos
fx = np.zeros((2, N))
def put(x, t, g=1.0, p=0.0):
    x = np.asarray(x, float)
    place(fx, pan(x, p) if x.ndim == 1 else x, t, g)
def tt(d): return np.arange(ns(d)) / SR
def noise(d, seed=0): return np.random.default_rng(seed).standard_normal(ns(d))
def beep(f, d, g=1.0): return fades(np.sin(2 * np.pi * f * tt(d)) * 0.35 * g, 0.003, 0.02)
def meow(f0=520, d=0.5, kit=False, angry=0.0):
    t_ = tt(d); u = t_ / d
    f = f0 * (1 + (0.35 + angry) * np.sin(np.pi * u ** 0.7)) * (1 + 0.012 * np.sin(2 * np.pi * 6 * t_))
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * ph) / k ** (1.1 - 0.3 * angry) for k in range(1, 14))
    y = bp(y, 600 if not kit else 1200, 4500 if not kit else 7000)
    return fades(y * np.sin(np.pi * np.clip(u, 0, 1)) ** 0.6 * 0.4, 0.01, 0.04)
def hiss(d, seed=3, lo=2500, hi=9000):
    y = bp(noise(d, seed), lo, hi); t_ = tt(d)
    return y * np.minimum(1, t_ / 0.05) * np.minimum(1, (d - t_) / 0.3) * 0.35
def boom(d=2.0, seed=4, f=60, bright=1500):
    t_ = tt(d)
    y = lp(noise(d, seed), bright) * np.exp(-t_ * 2.2) + np.sin(2 * np.pi * f * t_ * (1 - 0.3 * t_ / d)) * np.exp(-t_ * 3) * 0.9
    return fades(y * 0.6, 0.003, 0.2)
def rumble(d, seed=5, f0=35, f1=80):
    t_ = tt(d); f = np.linspace(f0, f1, len(t_))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.6 + lp(noise(d, seed), 250) * 0.8
    return y * np.minimum(1, t_ / (d * 0.6)) * np.minimum(1, (d - t_) / 0.25) * 0.6
def rise(d, f0=200, f1=1800):
    t_ = tt(d); f = f0 * (f1 / f0) ** (t_ / d)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR)
    return y * (t_ / d) ** 1.5 * 0.35
def slide(d, f0, f1, g=0.3):
    """apito de êmbolo (slide whistle)"""
    t_ = tt(d); f = f0 * (f1 / f0) ** (t_ / d) * (1 + 0.01 * np.sin(2 * np.pi * 5 * t_))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.05 * noise(d, 7)
    return fades(lp(y, 5000) * g, 0.02, 0.06)
def buzzer(d=0.45):
    t_ = tt(d)
    y = np.sign(np.sin(2 * np.pi * 110 * t_)) + np.sign(np.sin(2 * np.pi * 116 * t_))
    return fades(lp(y, 2500) * 0.18, 0.005, 0.05)
def engine(d, f=55, seed=2, bright=900):
    t_ = tt(d)
    saw = 2 * ((f * t_ * (1 + 0.02 * np.sin(2 * np.pi * 7 * t_))) % 1) - 1
    y = lp(saw, bright) * 0.5 + bp(noise(d, seed), 300, 3000) * 0.3
    return y * np.minimum(1, t_ / 0.15) * np.minimum(1, (d - t_) / 0.2)
def flies(d, seed=8):
    t_ = tt(d); out = np.zeros(len(t_))
    for k in range(3):
        f = 190 + 40 * k + 25 * np.sin(2 * np.pi * (0.7 + 0.3 * k) * t_ + k)
        out += np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.4 + 0.2 * k) * t_ + 2 * k)) ** 2
    return lp(out, 2500) * 0.12 * np.minimum(1, t_ / 0.3) * np.minimum(1, (d - t_) / 0.3)
def chomp(seed=9):
    y = lp(noise(0.12, seed), 1800) * np.exp(-tt(0.12) * 35)
    return fades(y * 0.9, 0.001, 0.02)
def gulp():
    d = 0.22; t_ = tt(d); f = 300 * (0.5 ** (t_ / d))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t_ / d)
    return fades(lp(y, 1500) * 0.5, 0.005, 0.02)
def cough(seed=10):
    y = bp(noise(0.18, seed), 300, 2500) * np.exp(-tt(0.18) * 14)
    return fades(y * 0.6, 0.002, 0.02)
def growl(d, f=65, seed=11):
    t_ = tt(d)
    fm = f * (1 + 0.08 * np.sin(2 * np.pi * 23 * t_) + 0.05 * np.random.default_rng(seed).standard_normal(len(t_)).cumsum() / np.sqrt(len(t_)))
    y = sum(np.sin(k * 2 * np.pi * np.cumsum(fm) / SR) / k for k in range(1, 10))
    y = bp(y, 120, 1400) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 9 * t_)))
    return fades(y * 0.4 * np.sin(np.pi * np.clip(t_ / d, 0, 1)) ** 0.5, 0.03, 0.1)
def howl(d=1.8):
    t_ = tt(d); u = t_ / d
    f = 330 + 260 * np.sin(np.pi * np.clip(u * 1.3, 0, 1) ** 0.6) - 120 * np.clip(u - 0.6, 0, 1) * 2.5
    f = f * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * t_))
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)
    return fades(y * np.sin(np.pi * u) ** 0.5 * 0.35 + bp(noise(d, 12), 800, 3000) * 0.03, 0.08, 0.2)
def shimmer(d, seed=13):
    y = bp(noise(d, seed), 5000, 12000); t_ = tt(d)
    return y * np.sin(np.pi * t_ / d) * 0.12
def scrape(d=0.28, seed=14, f0=1800):
    t_ = tt(d)
    y = bp(noise(d, seed), f0 * 0.6, f0 * 1.8) * (0.6 + 0.4 * np.sin(2 * np.pi * 37 * t_)) * np.sin(np.pi * t_ / d)
    return y * 0.4
def plop(f0=420, seed=15):
    d = 0.25; t_ = tt(d); f = f0 * (1 + 1.5 * np.exp(-t_ * 30))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t_ * 14) + lp(noise(d, seed), 900) * np.exp(-t_ * 40) * 0.4
    return fades(y * 0.5, 0.001, 0.03)
def slurp(d=0.7, seed=16):
    t_ = tt(d); u = t_ / d
    lo = 600 + 1800 * u
    y = bp(noise(d, seed), 700, 4000) * (0.5 + 0.5 * np.sin(2 * np.pi * (14 + 10 * u) * t_)) * np.sin(np.pi * u) ** 0.7
    return y * 0.3 + G.bubbles(d, r, 30, 400, 1800) * 0.25
def glass(seed=17):
    out = np.zeros(ns(0.9))
    rr = np.random.default_rng(seed)
    for k in range(9): G._place_mono(out, G.clink(r, rr.uniform(2200, 6000), 0.4, 1.0), rr.uniform(0, 0.25))
    return out * 0.8 + bp(noise(0.9, seed), 3000, 9000) * np.exp(-tt(0.9) * 6) * 0.25
def tick(f=2500): return G.clink(r, f, 0.035, 0.5)
def swirl(d, seed=18, f0=200, f1=1600):
    t_ = tt(d); u = t_ / d
    y0 = bp(noise(d, seed), 150, 4000)
    k = 0.5 + 0.5 * np.sin(2 * np.pi * 2.2 * t_)
    y = lp(y0, 700) * (1 - k) + lp(y0, 3200) * k
    return y * np.minimum(1, t_ / 0.3) * np.minimum(1, (d - t_) / 0.4) * 0.4
def flatline(d=1.2): return fades(np.sin(2 * np.pi * 988 * tt(d)) * 0.18, 0.005, 0.3)

# 1. acorda: despertador, lençol, cabeça girando
for i in range(6): put(beep(2093 if i % 2 == 0 else 1760, 0.07), 0.05 + i * 0.11, 0.35, 0.3)
put(G.whoosh(0.6, r, 0.15, 300, 1800), T['acorda'] + 0.05, 0.5)
put(slide(1.2, 500, 700, 0.12) * np.sin(np.linspace(0, 6 * np.pi, ns(1.2))) ** 2, T['conturbada'] - 0.1, 0.4)
for i in range(int(B[1] / 0.5)): put(tick(2700 if i % 2 else 2300), 0.25 + i * 0.5, 0.08, 0.35)
# 2. o café: tampa do pote, pote vazio sacudido, "fom fom"
put(G.clink(r, 900, 0.15, 0.6), T['cafe'] - 0.15, 0.5)
for i in range(3): put(G.clink(r, 520 + i * 15, 0.08, 0.3), T['po'] + i * 0.12, 0.35, 0.1)
put(slide(0.55, 600, 250, 0.25), T['po'] + 0.35, 0.45)
# 3/4. vai pro mercado: passos, a porta, os gatos agitados
for i in range(4): put(G.stroll_step(r, 0.5), T['mercado'] + 0.2 + i * 0.32, 0.4, 0.15 * (-1) ** i)
put(G.creak(0.7, r, 120, 200), T['porta'] - 0.25, 0.5)
for i in range(5): put(meow(560 + 70 * i, 0.4, angry=0.25), T['gatos'] + i * 0.16, 0.42, -0.6 + i * 0.3)
put(meow(780, 0.6, angry=0.4), T['agitados'] + 0.1, 0.4, 0.3)
# 5. saem correndo
put(G.whoosh(0.6, r, 0.35, 400, 3500), T['saem'] - 0.25, 0.7)
for i in range(14): put(G.clink(r, 300 + (i % 4) * 60, 0.04, 0.15), T['saem'] + i * 0.055, 0.25, ((i % 5) - 2) * 0.4)
for i in range(5): put(meow(900 + 110 * i, 0.28, kit=True), T['saem'] + 0.1 + i * 0.12, 0.3, ((i % 5) - 2) * 0.4)
# 6. missão
put(G.whoosh(0.4, r, 0.3, 500, 3000), T['missao'] - 0.3, 0.45)
# 7. a floresta: passarinhos e vento; a tartaruga aparece
for a, b_ in [(B[6], B[10]), (B[16], B[18]), (B[32], B[33])]:
    put(G.bird_chirps(b_ - a, r, 0.4), a, 0.35, 0.2); put(G.breeze(b_ - a, r, 0.5), a, 0.3)
for i in range(6): put(G.stroll_step(r, 0.3), B[6] + 0.2 + i * 0.35, 0.3, 0.1)
for k, m in enumerate([84, 88, 91]): put(I.glock(I.m2f(m), 0.5, r, 1.2), T['tartaruga'] - 0.1 + k * 0.07, 0.4)
put(cough(), T['conselhos'] + 0.5, 0.4); put(cough(19), T['conselhos'] + 0.72, 0.3)
# 8. a carcaça: moscas, a carcaça cai, cronômetro tiquetaqueando, plim no final
put(flies(B[8] + 0.8 - T['carcaca'] + 0.3), T['carcaca'] - 0.3, 0.6, 0.2)
put(G.push_thump(r), T['rato'] - 0.05, 0.5)
for i in range(int((T['segundos'] - T['quinze'] + 0.4) / 0.25)): put(tick(3000 if i % 2 else 2500), T['quinze'] - 0.1 + i * 0.25, 0.15, -0.2)
for w in ['quinze', 'quatro', 'cinquenta', 'vinte']: put(beep(1760, 0.07), T[w] - 0.03, 0.35, -0.2)
for k, m in enumerate([88, 93, 96]): put(I.glock(I.m2f(m), 0.6, r, 1.4), T['segundos'] + 0.35 + k * 0.06, 0.45)
# 9. a tartaruga engole o rato; a prece: gongo; a pergunta
put(chomp(), T['rato2'] - 0.05, 0.5); put(chomp(20), T['rato2'] + 0.12, 0.4); put(gulp(), T['rato2'] + 0.3, 0.5)
put(I.timpani(I.m2f(33), 0.9, r, 2.6), T['prece'] - 0.1, 0.6); put(I.cymbal(0.5, r, 3.0, 0.6), T['prece'] - 0.1, 0.4)
put(G.whoosh(0.7, r, 0.5, 300, 2400), T['porque'] - 0.4, 0.5)
put(boom(1.8, 21, 45, 600), T['existimos'], 0.5)
# 10. não sabe: buzina
put(buzzer(0.5), T['sabe'] - 0.05, 0.4)
# 11/12. o túnel do tempo e o Big Bang
put(rise(1.0, 200, 2400), T['volta'] - 0.3, 0.45); put(G.whoosh(0.9, r, 0.6, 300, 4000), B[10] - 0.4, 0.7)
put(swirl(B[11] - B[10] + 0.2, 22), B[10], 0.8)
put(boom(3.0, 23, 40, 900), B[11], 1.0); put(rumble(2.0, 24, 30, 60), B[11] + 0.1, 0.6)
# 13. os quarks e os glúons conversando: bips de desenho
for i in range(10): put(beep(1200 + 300 * ((i * 7) % 5), 0.06), T['particulas'] + 0.6 + i * 0.13, 0.25, ((i % 5) - 2) * 0.3)
for k in range(4): put(beep(1600 + 200 * k, 0.07), T['quarks'] - 0.02 + k * 0.08, 0.3, -0.3)
for k in range(3): put(beep(600 - 80 * k, 0.1), T['gluons'] - 0.02 + k * 0.1, 0.35, 0.3)
put(G.creak(0.5, r, 300, 500), T['gluons'] + 0.1, 0.25, 0.3)
# 14. eureka da existência
put(G.whoosh(0.4, r, 0.3, 800, 5000), T['existencia'] - 0.3, 0.4); put(I.cymbal(0.5, r, 2.2), T['existencia'] - 0.05, 0.4)
put(shimmer(1.0), T['existencia'], 0.6)
# 15. de volta pelo túnel; 16. relógios dos três tempos
put(G.whoosh(0.9, r, 0.6, 4000, 300), T['volta2'] - 0.2, 0.7); put(swirl(B[15] - B[14], 25), B[14], 0.7)
for i in range(int((B[16] - B[15]) / 0.5)):
    put(tick(2200), B[15] + i * 0.5, 0.12, -0.5); put(tick(3100), B[15] + 0.17 + i * 0.37, 0.1, 0.5)
for w, f in [('presente', 700), ('futuro2', 900), ('passado2', 500)]: put(slide(0.25, f, f * 1.6, 0.2), T[w] - 0.05, 0.35)
# 17. volta à floresta
put(G.whoosh(0.6, r, 0.4, 300, 3000), B[16] - 0.35, 0.6)
# 18. a tartaruga velha demais: tosse e morre
put(cough(26), T['velha'] + 0.1, 0.45); put(cough(27), T['velha'] + 0.35, 0.4); put(cough(28), T['antes'] + 0.25, 0.35)
put(flatline(1.4), T['morre'] + 0.05, 0.3)
put(G.push_thump(r), T['morre'] + 0.1, 0.4)
# 19. o globo e o javali
put(G.whoosh(1.2, r, 0.5, 300, 2000), B[18] - 0.3, 0.5)
put(growl(1.0), T['javali'] + 0.1, 0.5, 0.2); put(growl(0.8, 58, 29), T['branco'] + 0.2, 0.4, 0.2)
# 20. preguiça: apito descendo
put(slide(0.8, 900, 300, 0.25), T['preguica'] + 0.05, 0.4)
# 21. 200 anos cavando: colher e vassoura raspando, cada vez mais rápido, relógio acelerado
t = T['cava']; i = 0
while t < B[21] - 0.15:
    u = (t - T['cava']) / (B[21] - T['cava'])
    put(scrape(0.22, 30 + i % 9, 1500 if i % 2 else 2600), t, 0.5, 0.2 * (-1) ** i)
    t += 0.42 / (1 + 3 * u); i += 1
for i in range(int((B[21] - T['duzentos']) / 0.09)): put(tick(2600 + (i % 2) * 400), T['duzentos'] - 0.2 + i * 0.09, 0.08, -0.3)
put(G.whoosh(1.2, r, 0.7, 300, 3000), T['duzentos'] - 0.3, 0.4)
put(rumble(B[21] - T['cava'], 31, 30, 50), T['cava'], 0.35)
# 22. atravessa: estouro de terra
put(boom(1.2, 32, 80, 2500), T['atravessa'] - 0.05, 0.7); put(G.rattle(0.8, r, 40), T['atravessa'], 0.45)
# 23. o javali mudou de lugar: buzina triste
put(buzzer(0.35), T['mudou'] - 0.05, 0.3)
# 24. zoom até a borda do universo
put(rise(2.0, 120, 2400), B[23] - 0.1, 0.45); put(G.whoosh(2.0, r, 0.8, 200, 4500, tail=0.3), B[23], 0.6)
# 25. o liquidificador: ingredientes caindo, motor, energia
put(G.clink(r, 700, 0.2, 0.6), T['constroi'] - 0.1, 0.4)
for k, w in enumerate(['miojo', 'salsicha', 'sardinha']): put(plop(380 + 90 * k, 40 + k), T[w] + 0.1, 0.6, (k - 1) * 0.3)
put(G.clink(r, 1200, 0.1, 0.8), T['batido'] - 0.05, 0.4)
put(engine(B[25] + 0.6 - T['liquidificador'], 140, 41, 2400), T['liquidificador'] - 0.05, 0.65, 0.1)
put(rise(1.0, 300, 2400), T['energia'] - 0.6, 0.5)
# 26. vira um buraco de minhoca
put(boom(2.0, 42, 55, 1800), T['vira'] - 0.05, 0.8); put(swirl(B[26] - T['vira'] + 0.3, 43), T['vira'], 0.8)
put(G.whoosh(1.0, r, 0.6, 300, 3500), B[26] - 0.5, 0.6)
# 27. o javali exige a alma
put(growl(1.4, 55, 44), T['exige'] - 0.2, 0.6); put(I.timpani(I.m2f(31), 0.9, r, 2.4), T['alma'] - 0.05, 0.6)
# 28. a alma da tartaruga: brilho fantasma, entrega, ele come
put(shimmer(1.2, 45), T['pega'] - 0.1, 0.7)
for k, m in enumerate([91, 95, 98]): put(I.glock(I.m2f(m), 0.4, r, 1.4), T['pega'] + k * 0.1, 0.35, (k - 1) * 0.4)
put(G.whoosh(0.5, r, 0.3, 600, 3000), T['entrega'] - 0.2, 0.45)
for k in range(3): put(chomp(46 + k), T['come'] + k * 0.16, 0.6)
put(gulp(), T['come'] + 0.55, 0.6)
# 29. vira lobo: estrondo, uivo, a realidade rachando
put(rise(1.5, 100, 1200), T['consumir'] + 0.1, 0.4)
put(boom(2.2, 47, 45, 1600), T['transforma'] - 0.03, 0.9); put(I.cymbal(0.6, r, 2.4), T['transforma'] - 0.03, 0.35)
put(howl(1.8), T['lobo'] - 0.05, 0.55)
put(glass(48), T['destruir'] - 0.05, 0.7); put(glass(49), T['tecido'] - 0.05, 0.5, 0.3); put(glass(50), T['realidade'] + 0.1, 0.5, -0.3)
put(rumble(T['b12'] - T['destruir'], 51, 30, 70), T['destruir'], 0.6)
# 30/31. o golpe da vitamina B12
put(G.whoosh(0.7, r, 0.5, 300, 4000), T['golpe'] - 0.35, 0.7)
put(rise(0.7, 400, 3000), T['vitamina'] - 0.2, 0.45)
put(G.hammer_hit(r, 2.0), T['b12'] + 0.02, 0.9); put(boom(1.4, 52, 70, 2500), T['b12'] + 0.02, 0.6)
put(boom(3.0, 53, 38, 1100), T['acaba'] + 0.02, 1.0); put(glass(54), T['acaba'] + 0.05, 0.4)
# 32. toda a sabedoria; o "menos" corta tudo
put(rise(1.3, 300, 3200), B[31] - 0.6, 0.4); put(shimmer(T['menos'] - B[31], 55), B[31], 0.6)
put(slide(0.45, 900, 200, 0.3), T['menos'] - 0.03, 0.5)
# 33. a vida inteira procurando: relógio lento
for i in range(int((T['fechado'] - T['vida']) / 0.6)): put(tick(2400 if i % 2 else 2000), T['vida'] - 0.3 + i * 0.6, 0.1, 0.3)
put(G.push_thump(r), T['nunca'] + 0.3, 0.3)
# 34. o mercado fechado: porta de aço
put(G.rattle(0.7, r, 50, heavy=True), T['fechado'] - 0.1, 0.55); put(G.push_thump(r), T['fechado'] + 0.5, 0.5)
# 35. chega em casa: a porta
put(G.creak(0.7, r, 130, 210), T['chegar'] - 0.2, 0.45)
# 36. os gatos tomando café: xícaras, golinhos, miadinho satisfeito
for k in range(3): put(G.clink(r, 1900 + k * 180, 0.15, 0.6), T['ve'] + 0.1 + k * 0.17, 0.35, (k - 1) * 0.4)
put(slurp(0.6, 56), T['tomando'] + 0.05, 0.55, -0.2); put(slurp(0.5, 57), T['cafe2'] + 0.2, 0.45, 0.3)
put(meow(480, 0.6), T['cafe2'] + 0.55, 0.3, 0.2)
# 37. acha que ficou doido e apaga
put(slide(0.8, 400, 900, 0.18) * (0.5 + 0.5 * np.sin(np.linspace(0, 10 * np.pi, ns(0.8)))), T['doido'] - 0.1, 0.4)
put(G.whoosh(0.8, r, 0.6, 2000, 200, tail=0.2), T['repente'] + 0.3, 0.5)
put(G.push_thump(r), T['apaga'] + 0.02, 0.8); put(boom(1.4, 58, 50, 400), T['apaga'] + 0.02, 0.5)
put(G.crickets(DUR - OFF - 0.2, r), OFF + 0.4, 0.15)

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
write_wav("out/cafe_mix.wav", mix)
write_wav("out/stem_voz.wav", voice); write_wav("out/stem_musica.wav", music); write_wav("out/stem_efeitos.wav", fx)
print(f"dur {mix.shape[1] / SR:.3f}s  voz {integrated(voice):.1f}  musica {integrated(music):.1f}  efeitos {integrated(fx):.1f}  mix {integrated(mix):.1f} LUFS  pico {true_peak(mix):.1f} dBTP")
