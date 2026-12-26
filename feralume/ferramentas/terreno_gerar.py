# Assa o relevo de Feralume: ruído + erosão fluvial (lei da potência da corrente, implícita, Braun & Willett 2013),
# erosão por gotas, térmica, rios, lava, platôs dos LUGARES e estradas. Saída: assets/mundo/terreno/relevo.bin, dados.json, mascaras.webp
# uso: python ferramentas/terreno_gerar.py <pasta temporária>      (numpy, scipy, numba, pillow)
import sys, os, re, json, zlib, gzip, time, heapq
import numpy as np, numba as nb
from scipy import ndimage as ni
from scipy.interpolate import RBFInterpolator
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); T = sys.argv[1]; OUT = R + '/assets/mundo/terreno/'; os.makedirs(OUT, exist_ok=True); os.makedirs(T, exist_ok=True)
t0 = time.time(); diz = lambda *a: print(f'{time.time()-t0:6.1f}s', *a, flush=True)
# ---------- lê js/mapa.js
S = open(R + '/js/mapa.js').read()
def bloco(n):
    s = re.search(r'export const ' + n + r' = (\[.*?\]);\n', S, re.S).group(1); s = re.sub(r'//[^\n]*', '', s); s = re.sub(r'(\w+):(?=\s*[\'\d\-\[])', r'"\1":', s).replace("'", '"'); return json.loads(re.sub(r',\s*([\]}])', r'\1', s))
REG, LUG, EST, RIOS = map(bloco, ('REGIOES', 'LUGARES', 'ESTRADAS', 'RIOS')); LG = {l['id']: l for l in LUG}
ID = [r['id'] for r in REG]; rng = np.random.default_rng(77)
def grade(n): c = -2048 + np.arange(n) * 4096. / n; return np.meshgrid(c, c)  # X[z,x], Z[z,x]
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
lerp = lambda a, b, t: a + (b - a) * t
# ---------- ruído de gradiente
P = np.random.default_rng(5).permutation(65536).astype(np.int64)
@nb.njit(parallel=True, fastmath=True, cache=True)
def perlin(X, Z, P, s):
    o = np.empty_like(X); H, W = X.shape
    for j in nb.prange(H):
        for i in range(W):
            x = X[j, i]; z = Z[j, i]; x0 = int(np.floor(x)); z0 = int(np.floor(z)); fx = x - x0; fz = z - z0; r = 0.
            u = fx * fx * fx * (fx * (fx * 6 - 15) + 10); v = fz * fz * fz * (fz * (fz * 6 - 15) + 10)
            for a in range(2):
                for b in range(2):
                    h = P[(P[(x0 + a + s * 131) & 65535] + z0 + b) & 65535] * 9.587379924285257e-05
                    r += (np.cos(h) * (fx - a) + np.sin(h) * (fz - b)) * (u if a else 1 - u) * (v if b else 1 - v)
            o[j, i] = r * 1.5
    return o
def fbm(X, Z, esc, oit=5, s=0, g=.5, crista=False):
    r = 0; a = 1; t = 0; p = 1.
    for k in range(oit):
        c, q = np.cos(k * 1.1), np.sin(k * 1.1); n = perlin((X * c - Z * q) / esc * 2**k, (X * q + Z * c) / esc * 2**k, P, s * 17 + k)
        if crista: n = (1 - np.abs(n) * 1.4) ** 2; r = r + a * n * p; p = np.clip(n * 1.3, 0, 1)
        else: r = r + a * n
        t += a; a *= g
    return r / t
def sobe(h, n): return ni.zoom(np.pad(h, ((0, 1), (0, 1)), mode='edge'), 1, order=1) if n == h.shape[0] else ni.map_coordinates(h, np.stack(np.meshgrid(*(np.arange(n) * h.shape[0] / n,) * 2, indexing='ij')), order=3, mode='nearest')
# ---------- erosão
@nb.njit(cache=True)
def inunda(h, mar):
    n = h.shape[0]; N = n * n; hf = h.ravel().copy(); par = np.full(N, -1, np.int64); vis = np.zeros(N, np.uint8); ordem = np.empty(N, np.int64); q = [(0., np.int64(0))]; q.pop()
    for k in range(N):
        j = k // n; i = k % n
        if i == 0 or j == 0 or i == n - 1 or j == n - 1 or hf[k] <= mar: vis[k] = 1; heapq.heappush(q, (hf[k], np.int64(k)))
    c = 0
    while q:
        a, k = heapq.heappop(q); ordem[c] = k; c += 1; j = k // n; i = k % n
        for dj in range(-1, 2):
            for di in range(-1, 2):
                J = j + dj; I = i + di
                if (di or dj) and 0 <= J < n and 0 <= I < n:
                    m = J * n + I
                    if not vis[m]: vis[m] = 1; par[m] = k; hf[m] = max(hf[m], a + 1e-4); heapq.heappush(q, (hf[m], np.int64(m)))
    return hf, par, ordem
@nb.njit(cache=True, fastmath=True)
def potencia(h, U, K, dx, it, mar, talude, sem):
    n = h.shape[0]; N = n * n; np.random.seed(sem); h = h.copy(); A = np.empty(N)
    for t in range(it):
        hf, par, o = inunda(h, mar)
        for k in range(N):   # receptor mais íngreme, com sorteio leve para fugir da direção da grade
            if par[k] < 0: continue
            j = k // n; i = k % n; b = 0.; r = par[k]
            for dj in range(-1, 2):
                for di in range(-1, 2):
                    J = j + dj; I = i + di
                    if (di or dj) and 0 <= J < n and 0 <= I < n:
                        s = (hf[k] - hf[J * n + I]) / (1.41421 if di and dj else 1.) * (.75 + .5 * np.random.random())
                        if s > b: b = s; r = J * n + I
            par[k] = r
        A[:] = dx * dx
        for c in range(N - 1, -1, -1):
            k = o[c]
            if par[k] >= 0: A[par[k]] += A[k]
        H = h.ravel(); u = U.ravel(); KK = K.ravel(); TT = talude.ravel()
        for c in range(N):
            k = o[c]; r = par[k]
            if r < 0: continue
            d = dx * (1.41421 if (abs(k // n - r // n) + abs(k % n - r % n)) == 2 else 1.); F = KK[k] * A[k]**.45 / d; a = H[k] + u[k]
            if a > H[r]: a = (a + F * H[r]) / (1 + F); a = min(a, H[r] + TT[k] * d)
            H[k] = a
    return h, A.reshape(n, n)
@nb.njit(cache=True, fastmath=True)
def gotas(h, peso, num, sem, vida=48, inercia=.08, cap=5., ero=.28, dep=.12, evap=.018):
    n = h.shape[0]; np.random.seed(sem); sed0 = np.zeros_like(h)
    for g in range(num):
        x = np.random.random() * (n - 3) + 1; z = np.random.random() * (n - 3) + 1
        if peso[int(z), int(x)] < np.random.random(): continue
        dx = dz = 0.; v = 1.; ag = 1.; s = 0.
        for t in range(vida):
            i = int(x); j = int(z); fx = x - i; fz = z - j; a, b, c, d = h[j, i], h[j, i + 1], h[j + 1, i], h[j + 1, i + 1]
            gx = (b - a) * (1 - fz) + (d - c) * fz; gz = (c - a) * (1 - fx) + (d - b) * fx; H = a * (1 - fx) * (1 - fz) + b * fx * (1 - fz) + c * (1 - fx) * fz + d * fx * fz
            dx = dx * inercia - gx * (1 - inercia); dz = dz * inercia - gz * (1 - inercia); l = np.sqrt(dx * dx + dz * dz)
            if l < 1e-6: break
            dx /= l; dz /= l; x += dx; z += dz
            if not (1 <= x < n - 2 and 1 <= z < n - 2): break
            I = int(x); J = int(z); fX = x - I; fZ = z - J; H2 = h[J, I] * (1 - fX) * (1 - fZ) + h[J, I + 1] * fX * (1 - fZ) + h[J + 1, I] * (1 - fX) * fZ + h[J + 1, I + 1] * fX * fZ
            D = H2 - H; C = max(-D, .01) * v * ag * cap * .5
            if s > C or D > 0:
                q = min(D, s) if D > 0 else (s - C) * dep; s -= q; sed0[j, i] += q
                h[j, i] += q * (1 - fx) * (1 - fz); h[j, i + 1] += q * fx * (1 - fz); h[j + 1, i] += q * (1 - fx) * fz; h[j + 1, i + 1] += q * fx * fz
            else:
                q = min((C - s) * ero, -D) * peso[j, i]; s += q
                for a1 in range(-1, 3):
                    for b1 in range(-1, 3):
                        w = max(0., 1.9 - np.sqrt((a1 - fz)**2 + (b1 - fx)**2)) / 5.6; h[min(n - 1, j + a1), min(n - 1, i + b1)] -= q * w
            v = np.sqrt(max(0., v * v - D * .6)) ; v = min(v, 4.); ag *= 1 - evap
    return sed0
@nb.njit(cache=True, fastmath=True)
def termica(h, tal, dx, it, M):
    n = h.shape[0]
    for t in range(it):
        d = np.zeros_like(h)
        for j in range(1, n - 1):
            for i in range(1, n - 1):
                for (a, b, l) in ((0, 1, 1.), (1, 0, 1.), (1, 1, 1.41421), (1, -1, 1.41421)):
                    e = h[j, i] - h[j + a, i + b]; m = tal[j, i] * dx * l
                    if abs(e) > m: q = (e - m if e > 0 else e + m) * .12 * M[j, i]; d[j, i] -= q; d[j + a, i + b] += q
        h += d
def platos(h, so=None):
    peso = np.zeros_like(h); som = np.zeros_like(h); mx = np.zeros_like(h)
    for l in LUG:
        d = np.hypot(X - l['x'], Z - l['z']); r = l['r'] + 3; k = ss(max(1.6 * l['r'], l['r'] + 14), r, d); q = k**2 / np.maximum(1 - k, 1e-9); peso += q; som += q * l['y']; mx = np.maximum(mx, k)
    return lerp(h, som / np.maximum(peso, 1e-12), mx), mx
def segue(): exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'terreno_agua_estradas.py')).read(), 'agua_estradas', 'exec'), globals())
N1 = 1024
if len(sys.argv) > 2:   # 'agua': reaproveita o relevo já erodido e refaz só rios, estradas e gravação
    N = 2048; X, Z = grade(N); m_ = np.load(T + '/meio.npz'); globals().update({k: m_[k] for k in m_.files}); w = dict(zip(ID, W)); NP = 5.; nivel = np.full((N, N), np.nan); tipo = np.zeros((N, N), np.uint8); segue(); sys.exit()
# ================= 1) base
X, Z = grade(N1)
def pesos_regiao(X, Z):
    wx = X + fbm(X, Z, 420, 5, 1) * 210; wz = Z + fbm(X, Z, 420, 5, 2) * 210; w = []
    for r in REG: d = np.hypot(wx - r['x'], wz - r['z']) / r['r']; w.append(d**2)
    w = np.array(w); w = np.exp(-(w - w.min(0)) * 6.5); return w / w.sum(0)
W1 = pesos_regiao(X, Z); w = dict(zip(ID, W1))
ctl = [(l['x'], l['z'], l['y']) for l in LUG if l['id'] not in ('saida', 'altar_vento', 'altar_luz')] + [(-1800, -1900, 300), (-1200, -1950, 400), (-550, -1950, 470), (100, -1900, 330), (600, -1900, 200), (1200, -1950, 190), (1950, -1900, 230), (1950, -1200, 160), (1950, -400, 75), (1950, 300, 55), (1950, 1000, 60), (1950, 1500, 40), (-1950, -900, 190), (-1950, -200, 135), (-1950, 500, 100), (-1950, 1000, 70), (-1950, 1500, 40), (-550, -1550, 430), (-1350, -1100, 300), (-150, -1450, 320), (600, 900, 34), (900, 1100, 34), (1400, 1350, 38), (-300, 1350, 26), (-1500, 1500, 18), (0, 1000, 30), (250, -1250, 170), (550, -500, 60), (-420, -500, 74), (-400, 200, 35), (-900, 900, 14), (-700, 1350, 7)]
C = np.array(ctl, float); xs, zs = grade(256); B = RBFInterpolator(C[:, :2], C[:, 2], kernel='linear', smoothing=2)(np.c_[xs.ravel(), zs.ravel()]).reshape(256, 256); B = sobe(ni.gaussian_filter(B, 3, mode='nearest'), N1)
diz('base', B.min(), B.max())
Wx = X + fbm(X, Z, 300, 4, 3) * 90; Wz = Z + fbm(X, Z, 300, 4, 4) * 90
cr = fbm(Wx, Wz, 760, 6, 5, .5, True)
h = B + w['picos'] * ((cr - .33) * 620 + fbm(X, Z, 260, 5, 6) * 60) + w['campina'] * (fbm(Wx, Wz, 520, 5, 7) * 34 + fbm(X, Z, 150, 3, 8) * 5) + w['floresta'] * (fbm(Wx, Wz, 420, 6, 9) * 78 + (fbm(Wx, Wz, 300, 5, 10, .5, True) - .35) * 34) \
    + w['brasas'] * ((fbm(Wx, Wz, 520, 6, 11, .5, True) - .35) * 120) + w['deserto'] * fbm(Wx, Wz, 600, 4, 12) * 26 + w['costa'] * fbm(Wx, Wz, 380, 5, 13) * 26 + w['pantano'] * fbm(X, Z, 160, 5, 14) * 5
# cone do vulcão de Vorhaz
dr = LG['dragao']; D = np.hypot(X - dr['x'], Z - dr['z']) * (1 + fbm(X, Z, 230, 5, 15) * .32); cone = np.where(D < 128, 262 - (128 - D) * 1.1, 262 * np.exp(-(D - 128) / 420.) + 8) + fbm(X, Z, 90, 5, 16) * 14; kc = ss(620, 330, D); h = lerp(h, np.maximum(h * .55, cone), kc)
# mesetas do deserto e da costa partida
ms = fbm(Wx, Wz, 340, 4, 18); mesa = ss(.16, .23, ms) * w['deserto'] * ss(250, 420, np.hypot(X - 1420, Z - 320)); h += mesa * (48 + fbm(X, Z, 500, 2, 19) * 30)
hbase = h.copy()
U = w['picos'] * 1.5 + w['brasas'] * .35 + w['floresta'] * .10 + .02; K = (w['picos'] * .010 + w['brasas'] * .011 + w['floresta'] * .010 + w['campina'] * .0055 + w['costa'] * .006 + w['deserto'] * .0022 + w['pantano'] * .0004) * (1 - kc * .75)
K *= 1 + fbm(X, Z, 200, 4, 20) * .7; tal = w['picos'] * 1.35 + w['brasas'] * 1.6 + w['floresta'] * .8 + w['campina'] * .5 + w['costa'] * .8 + w['deserto'] * 1.8 + w['pantano'] * .3
z2 = lambda a: a[::2, ::2].copy()
hh, _ = potencia(z2(h), z2(U) * 1., z2(K), 8., 70, -5., z2(tal), 3); diz('potência 512', hh.min(), hh.max())
h = lerp(h, sobe(hh, N1), 1.) + fbm(X, Z, 60, 4, 21) * (w['picos'] * 9 + w['brasas'] * 6 + w['floresta'] * 2)
h, A1 = potencia(h, U * .5, K, 4., 26, -5., tal, 4); diz('potência 1024', h.min(), h.max())
# devolve a altura média pedida (a erosão só rouba massa) sem apagar os vales
fal = ni.gaussian_filter(hbase - h, 60, mode='nearest'); h += fal * (1 - w['picos'] * .5)
piso = B - 30 * w['picos'] - 10; piso = np.where(Z > 1450, -99, piso); h = np.where(h < piso, piso - (piso - h) * .14, h)  # a erosão não rebaixa os vales até o nível do mar
# acomoda o relevo à altura dos lugares numa área larga, para o platô assentar natural
for _ in range(3):
    hs = ni.gaussian_filter(h, 6); pw = np.full_like(h, 1e-3); so = np.zeros_like(h)
    for l in LUG:
        if l['id'] == 'dragao': continue
        g = np.exp(-(np.hypot(X - l['x'], Z - l['z']) / (l['r'] * 1.5 + 85))**2); e = l['y'] - hs[int((l['z'] + 2048) / 4), int((l['x'] + 2048) / 4)]; pw += g**2; so += g**2 * g * e
    h += so / pw
bd = np.minimum(np.minimum(X + 2048, 2044 - X), Z + 2048); h = lerp(h, ni.gaussian_filter(h, 14, mode='mirror'), ss(130, 10, bd))  # borda do mapa sem muralha
# ================= 2) 2048
N = 2048; X, Z = grade(N); h = sobe(h, N).astype(np.float64); W = np.array([np.clip(sobe(a, N), 0, 1) for a in W1]); W /= W.sum(0); w = dict(zip(ID, W)); A1 = np.maximum(sobe(A1, N), 1); diz('2048')
warp = lambda e, a, s: (X + fbm(X, Z, e, 4, s) * a, Z + fbm(X, Z, e, 4, s + 1) * a)
rug = w['picos'] + w['brasas'] * .8 + w['floresta'] * .3 + w['costa'] * .25 + w['campina'] * .1
h += fbm(X, Z, 34, 4, 22) * rug * 5 + (fbm(X, Z, 70, 5, 23, .5, True) - .35) * w['picos'] * 16
# costa: linha do mar, falésias e praias
wx, wz = warp(260, 70, 24); linha = 1668 + fbm(X, Z * 0, 700, 3, 26) * 110 - 62 * np.exp(-((X - 560) / 150)**2) - 70 * np.exp(-((X + 620) / 190)**2) - 40 * np.exp(-((X - 200) / 90)**2) + 60 * np.exp(-((X - 980) / 150)**2)
dc = linha - (Z + fbm(X, Z, 150, 6, 27) * 46)   # >0 terra
fale = ss(-.12, .22, fbm(X, Z * .2, 520, 3, 28) + .55 * np.exp(-((X - 1010) / 240)**2) + .5 * np.exp(-((X - 1500) / 300)**2) + .35 * np.exp(-((X + 200) / 120)**2) - 1.2 * np.exp(-((X - 560) / 210)**2) - 1.2 * np.exp(-((X + 620) / 330)**2) - .8 * np.exp(-((X - 200) / 90)**2) + .2 * np.exp(-((X + 1700) / 300)**2))
praia = np.where(dc > 0, np.minimum(h, .4 + dc * .055 + np.maximum(dc - 45, 0) * .16 + np.maximum(dc - 110, 0) * .5), 0)
cd = ss(2, 26, dc + fbm(X, Z, 40, 4, 29) * 14); degr = np.floor(cd * 3 + .5) / 3; rocha = np.minimum(h, np.maximum(1 + cd * 3, h * lerp(cd, degr, .35)))
terra = lerp(praia, rocha, fale); fundo = -np.minimum(np.maximum(-dc, 0) * lerp(.05, .16, fale) + .1, 34) + fbm(X, Z, 60, 4, 30) * 1.4 * ss(0, -60, dc)
h = np.where(dc > 0, np.maximum(terra, .15), np.minimum(fundo, -.05)); h = lerp(h, ni.gaussian_filter(h, 1.2), ss(60, 0, np.abs(dc)) * (1 - fale))
# pilares de rocha no mar
for (px, pz, pr, ph) in ((1130, 1810, 26, 34), (1210, 1860, 16, 22), (1040, 1880, 12, 14), (-260, 1790, 20, 24), (-190, 1835, 12, 13), (1620, 1840, 30, 30), (60, 1860, 11, 9)):
    d = np.hypot(X - px, Z - pz) + fbm(X, Z, 22, 4, 31) * 11; h = np.maximum(h, lerp(-30, ph + fbm(X, Z, 12, 3, 32) * 4, ss(pr * 1.35, pr * .55, d)))
# estratos (degraus) no arenito e no basalto dos cânions
def estratos(h, passo, dureza, s):
    f = (h + fbm(X, Z, 260, 4, s) * passo * 1.6) / passo; k = np.floor(f); r = f - k; r2 = ss(.12, .5, r) if dureza > .5 else ss(0, .75, r); return h + (k + r2 - f) * passo
gy, gx = np.gradient(ni.gaussian_filter(h, 2), 2.); inc = np.hypot(gx, gy)
h = lerp(h, estratos(h, 15, 1, 33), np.clip(w['deserto'] * 1.3, 0, 1) * ss(.12, .4, inc) * .85); h = lerp(h, estratos(h, 19, 0, 34), np.clip(w['brasas'] * 1.2, 0, 1) * ss(.2, .5, inc) * .7); h = lerp(h, estratos(h, 11, 0, 35), w['costa'] * fale * ss(.25, .6, inc) * ss(180, 60, dc) * .6)
# dunas (cristas assimétricas, vento de noroeste), só no chão plano
gy, gx = np.gradient(ni.gaussian_filter(h, 6), 2.); inc = np.hypot(gx, gy)
def duna(comp, s, ang):
    c, q = np.cos(ang), np.sin(ang); a = X * c + Z * q; b = -X * q + Z * c; f = a / comp + fbm(a * .5, b, comp * 2.4, 4, s) * 1.25; r = f - np.floor(f); al = ss(-.35, .45, fbm(X, Z, comp * 3, 3, s + 1)); p = np.where(r < .72, (r / .72)**1.55, 1 - ss(0, 1, (r - .72) / .28)); return p * (.25 + al)
arn = np.clip(w['deserto'] * 1.35 - .12, 0, 1) * ss(.34, .1, inc) * ss(40, 160, dc); h += arn * (duna(118, 36, .5) * 15 + duna(43, 38, .72) * 3.2 - 4)
diz('formas', h.min(), h.max())
pg = np.clip(w['picos'] * 1. + w['brasas'] * .75 + w['floresta'] * .8 + w['campina'] * .45 + w['costa'] * .45 + w['deserto'] * .12, 0, 1) * ss(0, 25, dc)
sed = gotas(h, pg, 2600000, 9); diz('gotas'); tl = w['picos'] * 1.25 + w['brasas'] * 1.5 + w['floresta'] * .95 + w['campina'] * .6 + w['costa'] * 1.7 + w['deserto'] * 1.9 + w['pantano'] * .5
termica(h, tl, 2., 14, np.ones_like(h)); ap = h - ni.gaussian_filter(h, 4); h -= np.maximum(ap - 1.8, 0) * .75 * np.clip(w['picos'] + w['brasas'], 0, 1)  # tira dentes finos das cristas
cg = (fbm(X, Z, 46, 5, 55, .55, True) - .4) * 11 + (fbm(X, Z, 19, 4, 56, .5, True) - .4) * 4; gy, gx = np.gradient(ni.gaussian_filter(h, 3), 2.); h += cg * ss(.45, 1.0, np.hypot(gx, gy)) * np.clip(w['picos'] + w['brasas'] * .8 + w['costa'] * .5 + w['floresta'] * .5 + w['deserto'] * .3, 0, 1); diz('térmica', h.max())
h = lerp(h, ni.gaussian_filter(h, 1.6), np.clip(w['campina'] + w['deserto'] * .5 + w['floresta'] * .5 + w['pantano'], 0, 1) * .7)
# ================= pântano: planície encharcada no nível 5, com margem fechada
NP = 5.; pcx, pcz = -930, 1235; dp = np.hypot((X - pcx) / 500, (Z - pcz) / 330) + fbm(X, Z, 210, 5, 40) * .42; pt = ss(1.12, .8, dp)
chao = NP + fbm(X, Z, 74, 5, 41) * 3.4 + fbm(X, Z, 20, 3, 42) * .7 + .1; h = lerp(h, chao, pt); borda = (dp > .93); h = np.where(borda & (dp < 1.6) & (dc > 0) & (h < NP + .8), np.maximum(h, NP + .8 - ss(1.1, 1.6, dp) * 1.5), h)
nivel = np.full((N, N), np.nan); tipo = np.zeros((N, N), np.uint8)  # 1 rio 2 pântano 3 lava
mpant = dp < .97
# ================= lugares
h, mpl = platos(h)
termica(h, np.full_like(h, 1.9), 2., 70, 1 - ss(.85, 1, mpl)); h, mpl = platos(h)
np.savez(T + '/meio.npz', h=h, W=W, dc=dc, mpl=mpl, dp=dp, fale=fale, sed=sed, mpant=mpant); diz('meio')
segue()
