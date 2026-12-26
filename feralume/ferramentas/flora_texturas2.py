# Segunda parte das camadas: plantas, capim, flores, brejo, palmeira, rochas e troncos escaneados.
import sys; from flora_texturas import *
M_ = lambda a, k: f'{SCR}/ph/{a}/textures/{a}_{k}_1k.jpg'
def par(p, w=L, h=L): return abre(p, w, h) * 2 - 1
def arm(p, w=L, h=L): return abre(p, w, h)[..., 1]
def esc(a, w, h): return np.dstack([np.asarray(Image.fromarray(a[..., i].astype(np.float32)).resize((w, h), Image.LANCZOS)) for i in range(3)]) if a.ndim == 3 else np.asarray(Image.fromarray(a.astype(np.float32)).resize((w, h), Image.LANCZOS))
def rochas():
    for nome, a, g in (('rocha_musgo1', 'rock_moss_set_01', dict(mul=(1, 1, .95))), ('rocha_musgo2', 'rock_moss_set_02', dict(mul=(1, 1, .96))), ('rocha_deserto', 'namaqualand_boulder_03', dict(mul=(1, .98, .92), sat=.9)), ('rocha_costa', 'namaqualand_boulder_05', dict(sat=.55, mul=(.85, .87, .88))), ('rocha_fragua', 'boulder_01', dict(sat=.45))):
        try: r = arm(M_(a, 'arm')); ao = abre(M_(a, 'arm'))[..., :1] * .6 + .4
        except FileNotFoundError: r = abre(M_(a, 'rough'), m='L'); ao = 1
        salva(nome, grada(abre(M_(a, 'diff')), **g) * ao, par(M_(a, 'nor_gl')), r)
def pecas_de(nome, qs, g={}): # qs: (retângulo, difusa, normal, alfa|None, dict grada)
    C = np.zeros((L, L, 3)); N = np.zeros((L, L, 3)); N[..., 2] = 1; Bz = np.ones((L, L))
    for (x, y, w, h), c, n, a, k in qs:
        c = grada(abre(c, w, h), **k); 
        if a: al = np.asarray(Image.open(a).convert('L').resize((w, h), Image.LANCZOS), float) / 255; Bz[y:y + h, x:x + w] = al
        else: Bz[y:y + h, x:x + w] = 1
        C[y:y + h, x:x + w] = c; N[y:y + h, x:x + w] = par(n, w, h)
    salva(nome, C, N, Bz)
def escaneados():
    q = lambda a, k: f'{SCR}/ph/{a}/textures/{a}_{k}_1k.jpg'; f = lambda a, r, al='alpha', **k: (r, q(a, 'diff'), q(a, 'nor_gl'), f'{SCR}/ph/{a}/textures/{al}_mask.png' if al else None, k)
    pecas_de('tronco_pantano', [((0, 0, 512, L), q('island_tree_01', 'diff'), q('island_tree_01', 'nor_gl'), None, dict(mul=(.72, .74, .66), sat=.8)), ((512, 0, 512, L), q('island_tree_02', 'diff'), q('island_tree_02', 'nor_gl'), None, dict(mul=(.72, .74, .66), sat=.8))])
    pecas_de('quiver', [((0, 0, 512, 512), q('quiver_tree_01', 'trunk_diff'), q('quiver_tree_01', 'trunk_nor_gl'), None, {}), ((0, 512, 512, 512), q('quiver_tree_01', 'leaf_diff'), q('quiver_tree_01', 'leaf_nor_gl'), None, {}), ((512, 0, 512, L), q('quiver_tree_02', 'diff'), q('quiver_tree_02', 'nor_gl'), None, {})])
    pecas_de('plantas', [f('fern_02', T4[0], mul=(.95, 1, .8)), f('nettle_plant', T4[1]), f('weed_plant_02', T4[2]), f('shrub_02', T4[3])])
    pecas_de('caidos', [f('dead_tree_trunk_02', (0, 0, 512, L), None), f('tree_stump_01', T4[1], None), f('root_cluster_01', T4[3], None, mul=(.75, .8, .7))])
def carrega(a, al='alpha', dif=None, g={}):
    mk = f'{SCR}/ph/{a}/textures/{al}_mask.png'
    if al and not os.path.exists(mk): Image.fromarray((abre(f'{SCR}/ph/{a}/textures/{a}_diff_1k.jpg').max(-1) > .06).astype(np.uint8) * 255).save(mk) # fundo preto vira transparente
    r, im = gltf(a); tx = []
    for n, c, nn in im: t = Tex(dif or c, f'{SCR}/ph/{a}/textures/{al}_mask.png' if al else None, nn); t.c = (np.clip(grada(t.c / 255., **g), 0, 1) * 255).astype(np.uint8); tx.append(t)
    return [m for _, m in r], tx
def foto(ms, tx, w, h, cav=(6, 8), folga=1.03, ry=0, corta=0):
    m = ms.move(eul(0, ry)); lo, hi = m.pos.min(0), m.pos.max(0); H = max(hi[1] - lo[1], (hi[0] - lo[0]) * h / w) * folga; cx = (lo[0] + hi[0]) / 2; y0 = lo[1] + corta * H; return assa(m, tx, w, h, (cx - H * w / h / 2, cx + H * w / h / 2, y0, y0 + H), cav)
def arbustos():
    P = {}
    for i, (a, v, g) in enumerate((('searsia_lucida', 4, dict(mul=(.85, .95, .7))), ('wild_rooibos_bush', 0, dict(mul=(1.1, 1, .8))), ('othonna_cerarioides', 3, {}), ('searsia_burchellii', 2, dict(mul=(.95, 1, .8))))): ms, tx = carrega(a, g=g); P[T4[i]] = foto(ms[v], tx, 512, 512)
    salva('arbustos', *quadro(P))
def lamina(cel, deit, comp, larg, curva, n=6):
    u0, u1, v0, v1 = cel; P, N, U = [], [], []; a = np.linspace(0, curva, n + 1); y = np.r_[0, np.cumsum(np.cos(a[:-1]))] / n * comp; z = np.r_[0, np.cumsum(np.sin(a[:-1]))] / n * comp
    for j in range(n + 1):
        t = j / n
        for s in (0, 1): P.append(((s - .5) * larg, y[j], z[j])); N.append(((s - .5) * .8, np.sin(a[j]) * -1, np.cos(a[j]))); U.append((u0 + (u1 - u0) * t, v0 + (v1 - v0) * s) if deit else (u0 + (u1 - u0) * s, v1 - (v1 - v0) * t))
    F = [(2 * j + a, 2 * j + b, 2 * j + c) for j in range(n) for a, b, c in ((0, 1, 2), (1, 3, 2))]; N = np.array(N); return np.array(P), N / np.linalg.norm(N, axis=1, keepdims=True), U, F
def celulas(nome, cols, deit=False, lado=1024):
    a = np.asarray(Image.open(ac(nome, 'Opacity')).convert('L').resize((lado, lado))) > 100; k = a.any(1 if deit else 0); b = np.flatnonzero(np.diff(np.r_[0, k.astype(int), 0])); r = []
    for s, e in zip(b[::2], b[1::2]):
        if e - s < 6: continue
        o = np.flatnonzero((a[s:e] if deit else a[:, s:e]).any(0 if deit else 1)); r.append((o[0] / lado, (o[-1] + 1) / lado, s / lado, e / lado) if deit else (s / lado, e / lado, o[0] / lado, (o[-1] + 1) / lado))
    return r
def grama():
    r = rs(4); W, H = 512, 256; P = {}; ps = [(512 * (i % 2), 256 * (i // 2), W, H) for i in range(8)]; dry = f'{SCR}/ph/grass_medium_01/textures/dry.jpg'
    def touca(ms, quais, n, e, alt, prof=.05, larg=.92, ey=1):
        L_ = []
        for i in range(n):
            m = ms[quais[r.randint(len(quais))]]; x = np.clip(r.normal(0, .23), -.47, .47); k = e * r.uniform(.8, 1.25) * (.32 + .68 * np.sqrt(max(0, 1 - (2.05 * x) ** 2))); lo = m.pos[:, 1].min(); L_.append(Malha((m.pos - [0, lo, 0]) * [k, k * ey * r.uniform(.8, 1.15), k], m.nor, m.uv, m.idx, m.mat).move(eul(0, r.uniform(0, 6.3))).move(t=np.array([x * larg, 0, r.normal(0, prof)])))
        return Malha.junta(L_)
    cx = lambda alt: (-alt, alt, -.004, alt - .004)
    g1, t1 = carrega('grass_medium_01', g=dict(mul=(1.0, 1.05, .75), sat=.9)); _, td = carrega('grass_medium_01', dif=dry, g=dict(mul=(.98, 1.0, .9), sat=.68)); _, tc = carrega('grass_medium_01', dif=dry, g=dict(mul=(.42, .38, .35), sat=.4)); g2, t2 = carrega('grass_medium_02', g=dict(mul=(1, 1.05, .8)))
    P[ps[0]] = assa(touca(g1, [0, 2, 7, 8, 1, 3], 34, 1.5, 0, ey=1.5), t1, W, H, cx(.5), (5, 9))
    m = Malha.junta([touca(g1, [0, 2, 7, 8], 24, 1.3, 0, ey=1.4), touca(g1, [3, 4, 5], 20, 1.25, 0, ey=1.25)]); P[ps[1]] = assa(m, t1, W, H, cx(.5), (5, 9))
    P[ps[2]] = assa(touca(g1, [0, 2, 7, 8, 1], 24, 1.45, 0, ey=1.25), [Tex((grada(t.c / 255., (.72, .88, .72)) * 255).astype(np.uint8), t.a, t.n) for t in t1], W, H, cx(.5), (5, 9))
    P[ps[3]] = assa(Malha.junta([touca(g1, [0, 2, 7, 8, 1], 22, 1.5, 0, ey=1.4), touca(g1, [3, 4, 5], 18, 1.3, 0, ey=1.2)]), td, W, H, cx(.5), (5, 9))
    # duna: lâminas longas arqueadas + espigas
    def fita(nome, deit, mul, sat=1): return Tex((np.clip(grada(dilata(abre(ac(nome, 'Color')), abre(ac(nome, 'Opacity'), m='L')), mul, sat), 0, 1) * 255).astype(np.uint8), ac(nome, 'Opacity'), ac(nome, 'NormalGL')), celulas(nome, 0, deit)
    F1 = [fita('Foliage001', False, m, .8) for m in ((1.0, .95, .75), (1.75, 1.3, 1.0), (.8, .85, .6))]; F2 = fita('Foliage002', False, (1, .9, .7)); txs = [f[0] for f in F1] + [F2[0]]
    def feixe(n, hs, larg, curva, espig=0, cor=(0, 1, 2), sx=.8):
        M = []
        for i in range(n):
            k = cor[r.randint(len(cor))]; ce = F1[0][1]; ce = ce[r.randint(len(ce) - 1)]; Pm, N, U, F = lamina(ce, False, r.uniform(*hs), larg * r.uniform(.7, 1.3), r.uniform(.1, 1) * curva); xx = np.clip(r.normal(0, .42), -1, 1); f_ = .45 + .55 * np.sqrt(1 - min(1, abs(xx)) ** 2); M.append(Malha(Pm * f_, N, U, F, k).move(eul(r.normal(0, .12), r.uniform(0, 6.3), r.normal(0, .14) - xx * .25)).move(t=np.array([xx * sx, 0, r.normal(0, .08)])))
        for i in range(espig): ce = F2[1][r.randint(len(F2[1]))]; Pm, N, U, F = lamina(ce, False, hs[1] * r.uniform(.95, 1.2), .07, .35); M.append(Malha(Pm, N, U, F, 3).move(eul(0, r.uniform(-1, 1), r.normal(0, .15))).move(t=np.array([r.normal(0, .4) * sx, 0, 0])))
        return Malha.junta(M)
    P[ps[4]] = assa(feixe(150, (.35, .85), .014, 1.5, 9, (1, 1, 1, 0)), txs, W, H, (-1.0, 1.0, 0, 1.0), (5, 8)); P[ps[5]] = assa(feixe(120, (.6, 1.25), .022, .7, 0, (0, 2, 2)), txs, W, H, (-1.15, 1.15, 0, 1.15), (5, 8))
    P[ps[6]] = assa(touca(g1, [0, 2, 7, 8], 14, 1.4, 0, ey=1.1), tc, W, H, cx(.5), (5, 9)); P[ps[7]] = assa(touca(g2, [0, 1, 2], 16, 1.6, 0, ey=1.2), [Tex((grada(t.c / 255., (.9, .85, .62), .8) * 255).astype(np.uint8), t.a, t.n) for t in t2], W, H, cx(.5), (5, 9))
    # base densa: some com a borda reta
    C, N, A = quadro(P); 
    for (x, y, w, h) in ps: A[y + h - 2:y + h, x:x + w] = A[y + h - 3, x:x + w]
    salva('grama', C, N, A)
    # brejo: vitória-régia, flor e taboa
    n = 512; Y, X = np.mgrid[0:n, 0:n] / n * 2 - 1; R = np.hypot(X, Y); T = np.arctan2(Y, X); ve = np.zeros((n, n))
    for k in range(18):
        a0 = k / 18 * 2 * np.pi + r.normal(0, .04); d = np.angle(np.exp(1j * (T - a0 - .12 * np.sin(R * 7 + k)))) * R; ve = np.maximum(ve, np.exp(-(d / (.014 * (1.25 - R))) ** 2))
        for s in (-1, 1): d = np.angle(np.exp(1j * (T - a0 - s * np.maximum(R - .45, 0) * .33))) * R; ve = np.maximum(ve, .7 * np.exp(-(d / .008) ** 2) * (R > .45))
    b = ruido(n, 6, 77, 6)[..., None]; c = np.array([.20, .29, .085]) * (.6 + .8 * b); c = c * (1 - ve[..., None] * .45) + np.array([.42, .45, .2]) * ve[..., None] * .45; man = np.clip((ruido(n, 5, 78, 5)[..., None] - .6) * 6, 0, 1); c = c * (1 - man * .6) + np.array([.33, .22, .07]) * man * .6; bo = np.clip((R - .87) * 11, 0, 1)[..., None]; c = c * (1 - bo * .7) + np.array([.34, .12, .07]) * bo * .7
    al = ((R < .965 + .012 * np.sin(T * 9)) & ~((np.abs(np.angle(np.exp(1j * (T - 1.2)))) < .10 * R) & (R > .08))).astype(float); Q = {T4[0]: (c, al, nor_alt(-ve * .5 + ruido(n, 5, 79, 8) * 2, 3))}
    pet = np.zeros((64, 64, 3)); pet[:] = (.93, .86, .88); pet[:, :] *= 1; g = np.linspace(0, 1, 64)[:, None, None]; pet = pet * g + np.array([.86, .45, .62]) * (1 - g); pt_ = Tex((pet * 255).astype(np.uint8)); am = np.zeros((8, 8, 3), np.uint8); am[:] = (235, 180, 40); M = []
    for q, (np_, inc, tam) in enumerate(((9, 1.25, 1), (9, .85, .95), (7, .45, .85), (6, .2, .7))):
        for k in range(np_):
            Pm, N, U, F = folha((0, 1, 0, 1), False, tam, -.25, .42); w = np.sin(np.pi * (np.array(Pm)[:, 1] / tam * .82 + .1)); Pm[:, 0] *= w; M.append(Malha(Pm, N, U, F, 0).move(eul(0, k / np_ * 6.283 + q * .3) @ eul(inc)))
    for k in range(20): Pm, N, U, F = lamina((0, 1, 0, 1), False, .4, .04, .2, 2); M.append(Malha(Pm, N, U, F, 1).move(eul(0, k * .9) @ eul(.45)))
    Q[(0, 512, 256, 256)] = foto(Malha.junta(M), [pt_, Tex(am)], 256, 256, (4, 1)); 
    mar = np.zeros((16, 16, 3), np.uint8); mar[:] = (74, 47, 26); M = [feixe(75, (.9, 2.0), .03, .55, 0, (0, 2, 2), .45)]
    for i in range(7): x = r.normal(0, .17); h = r.uniform(1.35, 1.85); w = r.normal(0, .05); M += [tubo([(x, 0, 0), (x + w * .5, h * .5, 0), (x + w, h, 0)], .006, .005, 2), tubo([(x + w, h - .22, 0), (x + w, h - .2, 0), (x + w, h - .03, 0), (x + w, h - .01, 0)], .019, .017, 4), tubo([(x + w, h, 0), (x + w * 1.1, h + .1, 0)], .003, .001, 1)]
    Q[(512, 0, 512, L)] = assa(Malha.junta(M), txs + [Tex(mar)], 512, L, (-.5, .5, 0, 2), (6, 8)); salva('brejo', *quadro(Q))
def flores():
    P = {}; ps = [(256 * (i % 4), 256 * (i // 4), 256, 256) for i in range(16)]; r = rs(9)
    def tinta(a, de, cor, al='alpha'): # recolore pétalas pelo matiz
        ms, tx = carrega(a)
        for t in tx: c = t.c / 255.; k = np.clip((np.abs(c[..., 0] - c[..., 2]) - .28) * 6, 0, 1) * (c[..., 0] > c[..., 1] * de); v = c.max(-1, keepdims=True); k = k[..., None]; t.c = (np.clip(c * (1 - k) + v * np.array(cor) * k, 0, 1) * 255).astype(np.uint8)
        return ms, tx
    def buque(ms, qs, n, e, sy=1): 
        M = []
        for i in range(n): m = ms[qs[r.randint(len(qs))]]; k = e * r.uniform(.8, 1.2); M.append(Malha((m.pos - [0, m.pos[:, 1].min(), 0]) * [k, k * sy * r.uniform(.85, 1.2), k], m.nor, m.uv, m.idx, m.mat).move(eul(0, r.uniform(0, 6.3))).move(t=np.array([r.uniform(-.5, .5) * .25, 0, r.normal(0, .04)])))
        return Malha.junta(M)
    U = 'flower_ursinia'; m, t = carrega(U); P[ps[0]] = foto(buque(m, [0, 1], 2, 1, 1.6), t, 256, 256)
    m, t = tinta(U, 1.25, (.86, .085, .05)); P[ps[1]] = foto(buque(m, [1, 2, 3], 3, 1, 2), t, 256, 256)
    m, t = tinta(U, 1.25, (.92, .91, .86)); P[ps[2]] = foto(buque(m, [0, 1], 2, 1, 1.8), t, 256, 256)
    m, t = tinta(U, 1.25, (.30, .33, .68)); P[ps[3]] = foto(buque(m, [1, 2, 3], 3, 1, 2), t, 256, 256)
    m, t = carrega('dandelion_01'); P[ps[4]] = foto(m[0], t, 256, 256); P[ps[5]] = foto(buque(m, [0, 1], 2, 1), t, 256, 256)
    m, t = carrega('celandine_01'); P[ps[6]] = foto(buque(m, [0, 2, 3], 2, 1), t, 256, 256)
    m, t = carrega('flower_heliophila', g=dict(mul=(1, 1, 1.05))); P[ps[7]] = foto(buque(m, [2], 3, 1, 1.4), t, 256, 256)
    m, t = carrega('periwinkle_plant'); P[ps[8]] = foto(m[3], t, 256, 256)
    m, t = carrega('shrub_03'); c = t[0].c / 255.; k = np.clip((np.mgrid[0:1024, 0:1024][1] / 1024 - .78) * 30, 0, 1)[..., None]; t[0].c = (np.clip(c * (1 - k) + cinza(c) * np.array([1.0, .55, 1.6]) * 1.2 * k, 0, 1) * 255).astype(np.uint8); P[ps[9]] = foto(buque(m, [0, 1], 5, 1, 1.15), t, 256, 256)
    m, t = carrega('fern_02', g=dict(mul=(.95, 1, .8))); P[ps[10]] = foto(m[0], t, 256, 256, (6, 3)); P[ps[11]] = foto(m[1], t, 256, 256, (6, 3), ry=1)
    m, t = carrega('nettle_plant'); P[ps[12]] = foto(buque(m, [4, 5, 0], 3, 1), t, 256, 256)
    m, t = carrega('weed_plant_02'); P[ps[13]] = foto(m[0], t, 256, 256)
    m, t = carrega('shrub_02'); P[ps[14]] = foto(m[0], t, 256, 256); m, t = carrega('shrub_sorrel_01'); P[ps[15]] = foto(buque(m, [1, 4, 5, 6], 9, 1.6, 1), t, 256, 256)
    salva('flores', *quadro(P))
def palma():
    P = {}; r = rs(12)
    for q, (mul, s) in enumerate((((.95, .95, .62), .85), ((1.75, 1.25, .7), .5))):
        c = dilata(abre(ac('Foliage001', 'Color')), abre(ac('Foliage001', 'Opacity'), m='L')); tx = [Tex((np.clip(grada(c, np.array(mul) * k, s), 0, 1) * 255).astype(np.uint8), ac('Foliage001', 'Opacity'), ac('Foliage001', 'NormalGL')) for k in (.75, .95, 1.15)] + [galhoT((.42, .40, .22) if not q else (.5, .38, .22))]; ce = celulas('Foliage001', 0)[:-1]; M = [tubo([(0, y, 0) for y in np.linspace(0, 3.9, 12)], .035, .008, 3)]
        for i in range(85):
            t = (i + .5) / 85
            if q and r.rand() < .25: continue
            for s_ in (-1, 1): comp = (.62 * np.sin(np.pi * (.12 + t * .8)) ** .7 + .05) * r.uniform(.85, 1.1); Pm, N, U, F = lamina(ce[r.randint(len(ce))], False, comp, .042, r.uniform(0, .5)); M.append(Malha(Pm, N, U, F, r.randint(3)).move(eul(r.normal(0, .12), r.normal(0, .5), -s_ * (1.05 - t * .6 + r.normal(0, .06)))).move(t=np.array([0, .25 + t * 3.6, 0])))
        P[(256 * q, 0, 256, L)] = assa(Malha.junta(M), tx, 256, L, (-.5, .5, 0, 4), (4, 5))
    # pele de cacto (repete na horizontal a cada costela): 8 costelas em 512
    n = 512; X = np.arange(n) / 64 % 1; pr = np.abs(X - .5) * 2; cr = 1 - pr; b = ruido(n, 6, 50, 6)[..., None]; c = np.array([.27, .33, .17]) * (.65 + .6 * b) * (.5 + .55 * cr[None, :, None]); N = np.zeros((n, n, 3)); N[..., 0] = np.sign(X - .5) * .5; N[..., 2] = .85; al = np.ones((n, n)); im = Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)); from PIL import ImageDraw; d = ImageDraw.Draw(im)
    for k in range(8):
        for j in range(22):
            x = k * 64 + 32; y = j * 24 + (k % 2) * 12; d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=(150, 135, 105))
            for s in range(9): a = r.uniform(0, 6.3); l = r.uniform(8, 19); d.line((x, y, x + np.cos(a) * l, y + np.sin(a) * l), fill=(222, 208, 170), width=1)
    P[(512, 0, 512, 512)] = (np.asarray(im, float) / 255, al, N)
    C, N, A = quadro(P); A[0:512, 512:] = 1; salva('palma', C, N, A)
if __name__ == '__main__':
    for f in sys.argv[1:]: globals()[f]()
