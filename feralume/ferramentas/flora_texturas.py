# Monta as camadas de textura da vegetação (cor + normal RG/alfa ou aspereza em B). Rodar com o Python que tem numpy/pillow.
import sys; from flora_lib import *
B = SCR + '/camadas'; os.makedirs(B, exist_ok=True); L = 1024; rs = np.random.RandomState
def abre(p, w=L, h=L, m='RGB'): return np.asarray(Image.open(p).convert(m).resize((w, h), Image.LANCZOS), np.float32) / 255
def salva(nome, cor, nor, b): # nor -1..1
    im8(cor).save(f'{B}/{nome}_c.png'); im8(np.dstack([nor[..., 0] * .5 + .5, nor[..., 1] * .5 + .5, b])).save(f'{B}/{nome}_n.png'); print(nome, flush=True)
def cinza(c): return (c * [.3, .59, .11]).sum(-1, keepdims=True)
def grada(c, mul=(1, 1, 1), sat=1, gama=1): g = cinza(c); return np.clip((g + (c - g) * sat), 0, 1) ** gama * np.array(mul)
def ruido(n, oit=5, s=0, base=4):
    r = rs(s); o = np.zeros((n, n)); a = 1; t = 0
    for i in range(oit):
        k = base * 2 ** i; g = r.rand(k, k); g = np.pad(g, ((0, 1), (0, 1)), 'wrap'); x = np.arange(n) * k / n; i0 = x.astype(int); f = x - i0; f = f * f * (3 - 2 * f)
        A = g[i0][:, i0] * (1 - f) + g[i0][:, i0 + 1] * f; C = g[i0 + 1][:, i0] * (1 - f) + g[i0 + 1][:, i0 + 1] * f; o += a * (A * (1 - f[:, None]) + C * f[:, None]); t += a; a *= .5
    return o / t
def nor_alt(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.dstack([-dx, dy, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True)
# ---------- cascas (repetem) ----------
def ac(a, k): return f'{SCR}/ac/{a}/{a}_1K-JPG_{k}.jpg'
def pt(a, k): return f'{SCR}/pt/{a}_{k}.jpg'
def cascas():
    def par(p, w=L, h=L): return abre(p, w, h) * 2 - 1
    c = np.tile(abre(ac('Bark001', 'Color'), 512), (1, 2, 1)); n = np.tile(par(ac('Bark001', 'NormalGL'), 512), (1, 2, 1)); r = np.tile(abre(ac('Bark001', 'Roughness'), 512, L, 'L'), (1, 2))
    m = ruido(L, 5, 1)[..., None]; v = np.clip((m - .52) * 5, 0, 1) * .5; salva('casca_carvalho', grada(c, (.80, .74, .66), .8) * (1 - v) + c * [.62, .72, .38] * v, n, r)
    # bétula: casca branca com lenticelas e fendas pretas
    h = ruido(L, 6, 2, 4); fx = np.stack([np.interp(np.arange(L), np.arange(0, L + 1, 1), np.r_[q, q[0]]) for q in ruido(L, 6, 5, 16)]); base = np.ones((L, L)) * .74 + (h - .5) * .16 + (np.roll(fx, 9, 1) - .5) * .06
    hor = np.repeat(ruido(L, 5, 9, 32).mean(1, keepdims=True), L, 1); base += (hor - .5) * .5; alt = np.zeros((L, L)); q = rs(3); Y, X = np.mgrid[0:L, 0:L]
    for i in range(330):
        cx, cy = q.randint(0, L, 2); w = q.uniform(12, 70) * (1 if i > 40 else 2.4); e = q.uniform(1.4, 3.4); dx = (X - cx + L // 2) % L - L // 2; j = np.abs(dx[0]) < w; dy = (Y[:, 0] - cy + L // 2) % L - L // 2; k = np.abs(dy) < 8; ii = np.ix_(k, j)
        alt[ii] = np.maximum(alt[ii], np.clip(1.6 - (dx[ii] / w) ** 2 * 1.6 - (np.abs(dy[k])[:, None] / e) ** 2, 0, 1))
    for i in range(9):
        cx, cy = q.randint(0, L, 2); w, e = q.uniform(50, 130), q.uniform(18, 48); dx = (X - cx + L // 2) % L - L // 2; dy = (Y - cy + L // 2) % L - L // 2; f = 1 - np.abs(dx) / w - np.abs(dy) / e + (ruido(L, 6, 20 + i, 16) - .5) * 1.5; alt = np.maximum(alt, np.clip(f * 4, 0, 1))
    c = np.dstack([base * 1.0, base * .975, base * .92]); a = alt[..., None]; c = c * (1 - a * .86) + a * np.array([.05, .042, .035]); g = ruido(L, 4, 31, 3)[..., None]; c = c * (1 - np.clip((g - .6) * 3, 0, .35)) + np.clip((g - .6) * 3, 0, .35) * np.array([.45, .47, .33])
    salva('casca_betula', c, nor_alt(-alt * 1.0 + h * .5 + (hor * 1.2), 3), .62 + alt * .3)
    salva('casca_pinho', grada(abre(pt('pine_bark', 'Diffuse')), (1.25, 1.12, 1.0), .85), par(pt('pine_bark', 'nor_gl')), abre(pt('pine_bark', 'Rough'), m='L'))
    c = abre(pt('tree_bark_03', 'Diffuse')); salva('casca_antiga', grada(c, (.74, .72, .62), .85), par(pt('tree_bark_03', 'nor_gl')), abre(pt('tree_bark_03', 'Rough'), m='L'))
    c = cinza(abre(pt('bark_willow', 'Diffuse'))); n = par(pt('bark_willow', 'nor_gl')); g = np.clip((c - c.mean()) * 1.6 + .10, .012, .3); cz = np.clip((ruido(L, 6, 40)[..., None] - .55) * 5, 0, 1) * np.clip(n[..., 2:3] * 2 - 1, 0, 1)
    salva('casca_queimada', g * [1.0, .95, .9] * (1 - cz * .6) + cz * .6 * np.array([.34, .32, .30]) * (.6 + c), n, .75 + cz[..., 0] * .2)
    c = abre(pt('palm_tree_bark', 'Diffuse')); salva('casca_palmeira', grada(c, (.8, .72, .62), .8), par(pt('palm_tree_bark', 'nor_gl')), abre(pt('palm_tree_bark', 'Rough'), m='L'))
# ---------- ramos de folhas ----------
def folhas(nome, cols, lins, mul, sat=1, gama=1, var=5, seed=0, deit=False, lado=1024):
    """lista de (Tex) tingidas; cada folha é uma célula"""
    r = rs(seed); c = abre(ac(nome, 'Color'), lado, lado); a = np.asarray(Image.open(ac(nome, 'Opacity')).convert('L').resize((lado, lado))); n = np.asarray(Image.open(ac(nome, 'NormalGL')).convert('RGB').resize((lado, lado))); c = dilata(c, a / 255.) if True else c; out = []
    for i in range(var):
        k = np.array(mul) * (1 + r.uniform(-.17, .17)) * (1 + r.uniform(-.09, .09, 3)); out.append(Tex((np.clip(grada(c, k, sat, gama), 0, 1) * 255).astype(np.uint8), a, n))
    cel = []
    for j in range(lins):
        for i in range(cols):
            y0, y1, x0, x1 = j * lado // lins, (j + 1) * lado // lins, i * lado // cols, (i + 1) * lado // cols; m = a[y0:y1, x0:x1] > 100; ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]
            if len(ys) < 8: continue
            cel.append(((x0 + xs[0]) / lado, (x0 + xs[-1] + 1) / lado, (y0 + ys[0]) / lado, (y0 + ys[-1] + 1) / lado))
    return out, cel, deit
def folha(cel, deit, comp, curva, larg=1):
    """folha encurvada: base na origem, cresce em +y, face em +z"""
    u0, u1, v0, v1 = cel; asp = ((v1 - v0) / (u1 - u0) if deit else (u1 - u0) / (v1 - v0)) * larg; P = []; U = []; N = []
    for j in range(4):
        t = j / 3
        for i in (-1, 0, 1):
            P.append((i * .5 * comp * asp, t * comp, -curva * comp * t * t + abs(i) * comp * .07)); N.append((-i * .35, curva * 2 * t, 1)); s = i * .5 + .5; U.append((u0 + (u1 - u0) * t, v0 + (v1 - v0) * s) if deit else (u0 + (u1 - u0) * s, v1 - (v1 - v0) * t))
    F = [(j * 3 + i + a, j * 3 + i + b, j * 3 + i + c) for j in range(3) for i in range(2) for a, b, c in ((0, 1, 3), (1, 4, 3))]; return np.array(P), np.array(N) / np.linalg.norm(N, axis=1, keepdims=True), np.array(U), np.array(F)
def base_de(d, cima=(0, 0, 1)):
    d = d / np.linalg.norm(d); z = np.array(cima) - np.dot(cima, d) * d; z /= np.linalg.norm(z) + 1e-9; return np.stack([np.cross(d, z), d, z], 1)
def tubo(pts, r0, r1, mat, uvk=1, lados=5):
    pts = np.asarray(pts, float); n = len(pts); P, N, U, F = [], [], [], []
    for i, p in enumerate(pts):
        d = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]; M = base_de(d, (0.01, .02, 1)); r = r0 + (r1 - r0) * i / (n - 1)
        for k in range(lados + 1): a = 2 * np.pi * k / lados; v = M[:, 0] * np.cos(a) + M[:, 2] * np.sin(a); P.append(p + v * r); N.append(v); U.append((.3 + .1 * k / lados, i * .05 * uvk))
    for i in range(n - 1):
        for k in range(lados): a = i * (lados + 1) + k; b = a + lados + 1; F += [(a, a + 1, b), (a + 1, b + 1, b)]
    return Malha(P, N, U, F, mat)
def ramo(fl, seed, nl=70, comp=.17, galhos=7, abre_=.9, cai=0, espalha=.55, larg=1, mat_galho=None, plano=.5):
    """ramo com base em (0,0,0) subindo até y=1; devolve Malha. mat = índice de textura (galho = len(tex))"""
    tex, cel, deit = fl; r = rs(seed); mg = len(tex); M = []; pontas = []
    def fio(p, d, L_, n, rn, k): 
        pts = [p]
        for i in range(n): d = d + r.normal(0, .13, 3) * [1, 1, .6] + np.array([0, -cai * k, 0]); d /= np.linalg.norm(d); p = p + d * L_ / n; pts.append(p)
        return np.array(pts)
    tr = fio(np.zeros(3), np.array([0, 1, 0.]), .82, 9, r, .25); M.append(tubo(tr, .011, .004, mg)); pontas.append((tr, .35))
    for g in range(galhos):
        t = .08 + .84 * (g + r.uniform(-.2, .3)) / galhos; i = t * 9; p = tr[int(i)] + (tr[min(int(i) + 1, 9)] - tr[int(i)]) * (i % 1); s = 1 if g % 2 else -1; a = r.uniform(.6, 1.15) * abre_; d = np.array([s * np.sin(a), np.cos(a), r.normal(0, .35) * plano * 2]); Lg = .5 * (1 - t * .5) * r.uniform(.85, 1.15)
        b = fio(p, d, Lg, 6, r, 1); M.append(tubo(b, .006, .002, mg)); pontas.append((b, .12))
    W = np.array([len(b) * np.linalg.norm(b[-1] - b[0]) for b, _ in pontas]); W /= W.sum()
    for i in range(nl):
        b, t0 = pontas[r.choice(len(pontas), p=W)]; t = t0 + (1 - t0) * r.rand() ** .7; k = t * (len(b) - 1); j = min(int(k), len(b) - 2); p = b[j] + (b[j + 1] - b[j]) * (k - j); d = b[j + 1] - b[j]; d /= np.linalg.norm(d)
        lat = np.cross(d, [0, 0, 1]) * r.choice([-1, 1]); dd = d * r.uniform(.2, 1) + lat * r.uniform(.4, 1.2) * espalha * 1.6 + np.array([0, -cai * 1.2, r.normal(0, .5)]); c = comp * r.uniform(.6, 1.15)
        P, N, U, F = folha(cel[r.randint(len(cel))], deit, c, r.uniform(-.05, .35), larg); B_ = base_de(dd, (r.normal(0, .5), r.normal(0.25, .5), 1)); M.append(Malha(P @ B_.T + p, N @ B_.T, U, F, r.randint(len(tex))))
    return Malha.junta(M)
def assa(m, tex, w, h, caixa, cav=(7, 8), mostra=None):
    C, A, N, Z, _ = rasteriza(m, tex, caixa, w, h, 4); ao = cavidade(A, Z, w / 512 * cav[0], cav[1]); C = C * ao[..., None]; C = dilata(C, A); N = dilata(N, A); return C, A, N
def quadro(pecas): # {(x,y,w,h):(C,A,N)}
    C = np.zeros((L, L, 3)); A = np.zeros((L, L)); N = np.zeros((L, L, 3)); N[..., 2] = 1
    for (x, y, w, h), (c, a, n) in pecas.items(): C[y:y + h, x:x + w] = c; A[y:y + h, x:x + w] = a; N[y:y + h, x:x + w] = n
    # bordas limpas para não vazar entre peças
    for (x, y, w, h) in pecas: A[y:y + 2, x:x + w] = 0; A[y:y + h, x:x + 2] = 0; A[y:y + h, x + w - 2:x + w] = 0
    return C, N, A
T4 = [(0, 0, 512, 512), (512, 0, 512, 512), (0, 512, 512, 512), (512, 512, 512, 512)]; CX = (-.5, .5, -.005, .995)
def galhoT(cor=(.27, .21, .16)): c = np.zeros((64, 64, 3), np.uint8); c[:] = (np.array(cor) * 255); c = (c * (.7 + .6 * ruido(64, 4, 3, 8)[..., None])).clip(0, 255).astype(np.uint8); return Tex(c)
def ramos():
    def faz(nome, fl, gc, ps):
        tx = fl[0] + [galhoT(gc)]; salva(nome, *quadro({T4[i]: assa(ramo(fl, 10 * i + 3, **p), tx, 512, 512, CX) for i, p in enumerate(ps)}))
    faz('folha_carvalho', folhas('LeafSet016', 3, 2, (.56, .57, .36), .92, 1.25), (.30, .25, .2), [dict(nl=230, comp=.125, galhos=10), dict(nl=270, comp=.12, galhos=12), dict(nl=190, comp=.13, galhos=9), dict(nl=240, comp=.125, galhos=11, abre_=1.15)])
    faz('folha_betula', folhas('LeafSet024', 3, 3, (.86, .86, .52), 1.0, 1.15), (.24, .17, .13), [dict(nl=250, comp=.082, galhos=11, cai=.10), dict(nl=290, comp=.078, galhos=13, cai=.14), dict(nl=220, comp=.082, galhos=10, cai=.2), dict(nl=270, comp=.08, galhos=12, cai=.08)])
    faz('folha_antiga', folhas('LeafSet014', 3, 2, (.46, .52, .28), .95, 1.2), (.2, .17, .13), [dict(nl=290, comp=.095, galhos=11), dict(nl=340, comp=.09, galhos=13), dict(nl=250, comp=.095, galhos=10, cai=.08), dict(nl=310, comp=.09, galhos=12, abre_=1.1)])
    # pântano: 2 ramos + 2 barbas de musgo
    fl = folhas('LeafSet022', 3, 2, (.52, .56, .36), .8, 1.2); tx = fl[0] + [galhoT((.25, .23, .2))]; P = {T4[i]: assa(ramo(fl, 60 + i, nl=190 + 40 * i, comp=.105, galhos=11, cai=.12, larg=.8), tx, 512, 512, CX) for i in range(2)}
    r = rs(8); cores = [galhoT(np.array([.47, .50, .40]) * k) for k in (.6, .8, 1, 1.15)]
    for q in range(2):
        M = []
        for i in range(260):
            x = r.normal(0, .17 if q else .2); L_ = max(.15, .97 * r.beta(3, 1.8) * np.exp(-(x / .3) ** 2)); n = 10; p = np.array([x, .98 - abs(x) * .1, r.normal(0, .08)]); d = np.array([r.normal(0, .3), -1, 0]); pts = [p]
            for k in range(n): d = d + r.normal(0, .28, 3) + [-(p[0] - x * .8) * 1.5, -.35, 0]; d /= np.linalg.norm(d); p = p + d * L_ / n; pts.append(p)
            M.append(tubo(pts, .0045, .0018, r.randint(4), 1, 3))
        P[T4[2 + q]] = assa(Malha.junta(M), cores, 512, 512, (-.5, .5, 0, 1), (5, 14))
    salva('folha_pantano', *quadro(P))
    # abeto: ramo plano composto com raminhos escaneados
    c = abre(ac('LeafSet019', 'Color')); a = np.asarray(Image.open(ac('LeafSet019', 'Opacity')).convert('L').resize((L, L))); n = np.asarray(Image.open(ac('LeafSet019', 'NormalGL')).resize((L, L))); c = dilata(c, a / 255.); r = rs(5)
    tx = [Tex((np.clip(grada(c, np.array([.88, .92, .72]) * k, .8, 1.12), 0, 1) * 255).astype(np.uint8), a, n) for k in (.62, .8, .95, 1.1)] + [galhoT((.25, .18, .13))]; cel = []
    for y0, y1 in ((0, 300), (300, 640), (640, 1024)): m = a[y0:y1] > 100; ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]; cel.append((xs[0] / L, (xs[-1] + 1) / L, (y0 + ys[0]) / L, (y0 + ys[-1] + 1) / L))
    P = {}
    for q in range(4):
        r = rs(70 + q); M = [tubo([(r.normal(0, .004), y, -.01) for y in np.linspace(0, .93, 8)], .010, .003, 4)]; ng = 11 + q % 2
        for i in range(ng):
            t = (i + .6) / ng; 
            for s in (-1, 1):
                comp = (.5 * (1 - t) ** .85 * min(1, .55 + t * 3) + .10) * r.uniform(.72, 1.12); ang = s * r.uniform(.72, .98) * (1 - .25 * t); d = np.array([np.sin(ang), np.cos(ang), r.normal(0, .18)]); ce = cel[r.randint(3)]; Pm, N, U, F = folha((ce[1], ce[0], ce[2], ce[3]), True, comp, r.uniform(-.05, .15), 1.0); Bm = base_de(d, (r.normal(0, .3), 0, 1)); M.append(Malha(Pm @ Bm.T + [0, .06 + t * .8 + r.uniform(-.02, .02), r.normal(0, .025)], N @ Bm.T, U, F, r.randint(4)))
        ce = cel[1]; Pm, N, U, F = folha((ce[1], ce[0], ce[2], ce[3]), True, .24, 0); M.append(Malha(Pm + [0, .74, .02], N, U, F, 2)); P[T4[q]] = assa(Malha.junta(M), tx, 512, 512, CX, (6, 6))
    salva('folha_abeto', *quadro(P))
    # pinheiro: mudas escaneadas viram ramos
    ms, im = gltf('pine_sapling_small'); tx = [Tex(c, f'{SCR}/ph/pine_sapling_small/textures/twig_alpha_mask.png' if 'twig' in n_ else None, nn) for n_, c, nn in im]
    for t in tx: t.c = (np.clip(grada(t.c / 255., (1.02, 1.06, .84), .9), 0, 1) * 255).astype(np.uint8)
    P = {}
    for q in range(4):
        m = ms[(1, 0, 2, 1)[q]][1].move(eul(0, q * 1.7)); lo, hi = m.pos.min(0), m.pos.max(0); y0 = lo[1] + (hi[1] - lo[1]) * (.22 if q < 3 else .45); H = hi[1] - y0 + .01; cx = np.median(m.pos[m.pos[:, 1] < y0 + .1, 0]); P[T4[q]] = assa(m, tx, 512, 512, (cx - H / 2, cx + H / 2, y0, y0 + H), (6, 10))
    salva('folha_pinho', *quadro(P))
def ver(*nomes):
    X = []
    for n in nomes:
        c = np.asarray(Image.open(f'{B}/{n}_c.png'), float); a = np.asarray(Image.open(f'{B}/{n}_n.png'), float)[..., 2:] / 255; X.append(np.concatenate([c * a + 165 * (1 - a), np.asarray(Image.open(f'{B}/{n}_n.png'), float)], 0)[::2, ::2])
    Image.fromarray(np.concatenate(X, 1).astype(np.uint8)).save(SCR + '/ver.jpg')
if __name__ == '__main__':
    
    if sys.argv[1] == 'ver': ver(*sys.argv[2:])
    else:
        for f in sys.argv[1:]: globals()[f]()
