# Peças e pinturas comuns das Feras B: olhos, dentes, garras, chifres, língua, saliva, escamas pintadas.
from feras_b_nucleo import *

# ---------- pinturas de peças: (s,t,p,rnd) -> cor, aspereza, brilho, altura(m), alfa ----------
def pt_chifre(base, ponta, estria=9, alt=.004, asp=.45, brilho=0., tam=.1):
    b, q = cor(base), cor(ponta)
    def f(s, t, p, rnd):
        n = fbm(p, 6 / tam, 3, 5); w = (s * estria + n * .22 + rnd); d = w - np.floor(w); an = ss(0, .25, d) * (1 - ss(.75, 1, d)); fio = fbm(np.stack([np.cos(t * 6.283) * 6, np.sin(t * 6.283) * 6, s * 3], 1), 1.5, 3, 8); k = np.clip(s * 1.15 + n * .15, 0, 1) ** 1.3
        c = mix(b, q, k) * (.72 + .28 * an + .16 * fio * (1 - s * .5))[:, None]; h = (an * .7 * (1 - s) ** .6 + fio * .35 * (1 - s * .7)) * alt; return c, asp + .2 * (1 - an) - .1 * s, brilho * (1 - s) ** 3, h, np.ones(len(s))
    return f
def pt_dente(claro='#e9dcc0', raiz='#8a6a3f', alt=.001):
    a, b = cor(claro), cor(raiz)
    def f(s, t, p, rnd):
        n = fbm(np.stack([np.cos(t * 6.283) * 5, np.sin(t * 6.283) * 5, s * 2 + rnd * 9], 1), 1.3, 3, 4); k = np.clip((1 - s) ** 2.2 * 1.1 + n * .12, 0, 1); return mix(a, b, k) * (.92 + .1 * n)[:, None], np.full(len(s), .28), np.zeros(len(s)), n * alt * (1 - s), np.ones(len(s))
    return f
def pt_garra(base='#2a211b', ponta='#6b5a46', alt=.002, asp=.38):
    a, b = cor(base), cor(ponta)
    def f(s, t, p, rnd): n = fbm(np.stack([np.cos(t * 6.283) * 7, np.sin(t * 6.283) * 7, s * 2.5 + rnd * 9], 1), 1.2, 4, 6); return mix(a, b, np.clip(s * s + n * .2, 0, 1)) * (.85 + .3 * n)[:, None], np.clip(asp + n * .12 + .1 * (1 - s), .1, 1), np.zeros(len(s)), n * alt, np.ones(len(s))
    return f
def pt_olho(iris, borda, brilho=.35, fenda=.16, pupila='#020202', branco=None, tam=.95, horizontal=False):
    a, b, pp = cor(iris), cor(borda), cor(pupila); w = cor(branco) if branco else b * .25
    def f(s, t, p, rnd):
        if horizontal: s, t = t, s
        r = np.sqrt(s * s + t * t); an = np.arctan2(t, s); fio = fbm(np.stack([np.cos(an) * 9, np.sin(an) * 9, r * 1.6], 1), 1.3, 4, 2); fio2 = fbm(np.stack([np.cos(an) * 26, np.sin(an) * 26, r * 2.], 1), 1.3, 2, 7); larg = fenda * np.sqrt(np.clip(1 - (t / (tam * .86)) ** 2, 0, 1)); pu = 1 - ss(larg * .8, larg * 1.12 + .015, np.abs(s)); pu *= np.abs(t) < tam * .86
        halo = np.exp(-(np.abs(s) - larg).clip(0) * 5); c = mix(b, a, np.clip(.25 + halo * .8 + fio * .55 + fio2 * .25 - r / tam * .25, 0, 1.2)); c = c * (1 - .85 * ss(tam * .82, tam, r))[:, None]; c = mix(c, w, ss(tam * .97, tam * 1.06, r)); c = mix(c, pp, pu); br = brilho * (1 - pu) * (1 - ss(tam * .55, tam, r)) * np.clip(.55 + fio * .8 + halo * .4, 0, 1); return c, np.full(len(s), .05), br, np.zeros(len(s)), np.ones(len(s))
    return f
def pt_carne(base='#7a2f2c', alt=.0015, asp=.22, freq=60):
    a = cor(base)
    def f(s, t, p, rnd): n = fbm(p, freq, 4, 3); q = fbm(p, freq * 4, 2, 9); sulco = np.exp(-((t - .5) / .05) ** 2) * (1 - s); return a * (.75 + .35 * n + .15 * q - .3 * sulco)[:, None], np.clip(asp + .1 * q, .05, 1), np.zeros(len(s)), (n * .6 + q * .5 - sulco) * alt, np.ones(len(s))
    return f
def pt_saliva():
    def f(s, t, p, rnd): return np.tile(cor('#b9b39c'), (len(s), 1)), np.full(len(s), .04), np.zeros(len(s)), np.zeros(len(s)), np.ones(len(s))
    return f
def pt_escama_placa(claro, escuro, alt=.004, asp=.5, brilho=0., tam=.1):
    a, b = cor(claro), cor(escuro)
    def f(s, t, p, rnd):
        n = fbm(p, 8 / tam, 4, 5); w = s * 7 + n * .3; an = 1 - np.abs((w - np.floor(w)) * 2 - 1); q = np.abs(np.sin(t * 6.283)); return mix(b, a, np.clip(s * .9 + n * .25 + rnd * .2 - .1, 0, 1)) * (.8 + .25 * an * (1 - s))[:, None], np.clip(asp + n * .15, .1, 1), brilho * (1 - ss(0, .35, s)), (n * .5 + an * .3 * (1 - s) + q * .2) * alt, np.ones(len(s))
    return f

# ---------- montagem ----------
def dentes(E, lista, tipo='dente', lados=5, an=3):
    # lista de (osso, base, direção, comp, raio, curva_para)
    for i, (o, b, d, c, r, cv) in enumerate(lista):
        b = np.array(b, F); d = nz(d); b = b - d * c * .22; E.chifre(o, [b, b + d * c * .6 + np.array(cv, F) * c * .06, b + d * c * 1.15 + np.array(cv, F) * c * .3], [r, r * .86, r * .55, 0], lados=lados, an=an, tipo=tipo, proto=f'{tipo}{i % 5}', achat=.75, cima=(1, 0, 0) if abs(d[0]) < .7 else (0, 0, 1))
def garra(E, osso, base, dir_, comp, r, m=0, cai=.55, tipo='garra', baixo=(0, -1, 0), lados=6, an=5, n=0):
    b = np.array(base, F); d = nz(dir_); w = np.array(baixo, F); E.chifre(osso, [b - d * comp * .25, b + d * comp * .3 - w * comp * .10, b + d * comp * .72 + w * comp * .08 * cai, b + d * comp + w * comp * cai * .75], [r * .95, r * 1.05, r * .8, r * .45, 0], lados=lados, an=an, tipo=tipo, achat=.7, m=m, proto=f'{tipo}p', cima=(0, 1, 0))
def palpebra(E, osso, c, r, olhar, m=1, tipo='palpebra', giro=1.):
    # casca de um quarto de esfera, guardada atrás da sobrancelha; o osso gira e fecha o olho
    for e in ((1, -1) if m else (1,)):
        C = np.array(c, F) * [e, 1, 1]; Z = nz(np.array(olhar, F) * [e, 1, 1]); X = nz(np.cross((0, 1, 0), Z)); Y = np.cross(Z, X); G = np.zeros((6, 9, 3)); 
        for i in range(6):
            for j in range(9): a = (.08 + i / 5 * 1.45); b = -1.5 + j / 8 * 3.0; q = Y * math.sin(a) + Z * -math.cos(a) * math.cos(b) + X * math.cos(a) * math.sin(b); G[i, j] = C + q * r * 1.07
        E.grade(tipo, G, osso=E._d(osso, e), dupla=False, proto=tipo); p = E.partes[-1]
        if ((p['V'] - C) * p['N']).sum(1).mean() < 0: p['F'] = p['F'][:, ::-1]; p['N'] = -p['N']
def lingua(E, ossos, pts, larg, alt, tipo='lingua', bifida=0., lados=8, an=8):
    C, _ = catmull(np.array(pts, F), 6); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; L /= L[-1]; u = np.linspace(0, 1, an + 1); P = np.stack([np.interp(u, L, C[:, i]) for i in range(3)], 1); T = nz(np.gradient(P, axis=0)); G = np.zeros((an + 1, lados + 1, 3)); W = np.zeros((an + 1, lados + 1, len(E.ossos)))
    for i in range(an + 1):
        X = v(1, 0, 0); Y = nz(np.cross(T[i], X)); w = larg * math.sqrt(max(1 - ((u[i] - .35) / .68) ** 2, .02)) if u[i] > .35 else larg * (.8 + .2 * u[i] / .35)
        for j in range(lados + 1): a = -2 * math.pi * j / lados + math.pi / 2; q = math.sin(a); G[i, j] = P[i] + X * math.cos(a) * w + Y * q * alt * (1 - .6 * u[i]) * (1 if q < 0 else 1 - .5 * math.exp(-(math.cos(a) / .35) ** 2))
        z = u[i] * len(ossos) - .5; k = int(np.clip(math.floor(z), 0, len(ossos) - 1)); f = np.clip(z - k, 0, 1); W[i, :, E.oi[ossos[k]]] += 1 - f; W[i, :, E.oi[ossos[min(k + 1, len(ossos) - 1)]]] += f
    E.grade(tipo, G, W); p = E.partes[-1]; c = p['V'].mean(0)
    if ((p['V'] - c) * p['N']).sum(1).mean() < 0: p['F'] = p['F'][:, ::-1]; p['N'] = -p['N']
def saliva(E, a, oa, b, ob, r=.0025):
    a = np.array(a, F); b = np.array(b, F); m_ = (a + b) / 2; E.chifre(oa, [a, a * .67 + b * .33, a * .33 + b * .67, b], [r * 2.2, r * .8, r * .5, r * .8, r * 2], lados=4, an=6, tipo='saliva', proto='saliva', pesos_ossos=[oa, ob], ponta=1, cima=(1, 0, 0))
def pisca_ossos(E, cabeca, c): E.osso('palpebra_e', cabeca, c, 1)

def capa_escama(E, p, n, ms, esc_h, borda, mapa): pass
def cavidade(h, t): return np.clip(h / np.maximum(t, 1e-6), 0, 1)
def densos(E, n=260000, seed=0):  # nuvem uniforme por área na malha alta
    g = np.random.default_rng(seed); V, F_ = E.HV, E.HF; A = np.linalg.norm(np.cross(V[F_[:, 1]] - V[F_[:, 0]], V[F_[:, 2]] - V[F_[:, 0]]), axis=1); f = F_[g.choice(len(F_), n, p=A / A.sum())]; r = g.random((n, 2)); r = np.where(r.sum(1, keepdims=True) > 1, 1 - r, r); b = np.stack([1 - r.sum(1), r[:, 0], r[:, 1]], 1)[..., None]; return (V[f] * b).sum(1), nz((E.HN[f] * b).sum(1))
