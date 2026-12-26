# 2ª parte de terreno_gerar.py (executada por ele): rios, lava, estradas, gravação
def curva(p, passo=5., meandro=0, s=0):
    p = np.array(p, float); q = [];  P0 = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    for i in range(1, len(P0) - 2):
        a, b, c, d = P0[i - 1:i + 3]
        for t in np.linspace(0, 1, 60, endpoint=False): q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    q.append(p[-1]); q = np.array(q); return reamostra(q, passo)
def reamostra(q, passo): s = np.r_[0, np.cumsum(np.hypot(*np.diff(q[:, :2], axis=0).T))]; n = max(2, int(s[-1] / passo) + 1); t = np.linspace(0, s[-1], n); return np.c_[tuple(np.interp(t, s, q[:, k]) for k in range(q.shape[1]))]
def am(M, x, z, o=1): return ni.map_coordinates(M, [(np.atleast_1d(z) + 2048) / 2, (np.atleast_1d(x) + 2048) / 2], order=o, mode='nearest')
def desvia(q, folga):
    for it in range(60):
        for l in LUG:
            d = np.hypot(q[:, 0] - l['x'], q[:, 1] - l['z']); m = l['r'] * 1.25 + folga; k = d < m
            if k.any(): q[k] += ((q[k] - [l['x'], l['z']]) / np.maximum(d[k], 1)[:, None]) * ((m - d[k]) * .5)[:, None]
        q[1:-1] = q[1:-1] * .5 + (q[:-2] + q[2:]) * .25
    return q
@nb.njit(parallel=True , fastmath=True)
def dist_linha(n, dx, P, lim):   # distância ao segmento mais próximo + parâmetro contínuo
    D = np.full((n, n), 1e9); I = np.zeros((n, n))
    for j in nb.prange(n):
        z = -2048 + j * dx
        for s in range(P.shape[0] - 1):
            ax, az, bx, bz = P[s, 0], P[s, 1], P[s + 1, 0], P[s + 1, 1]
            if z < min(az, bz) - lim or z > max(az, bz) + lim: continue
            i0 = max(0, int((min(ax, bx) - lim + 2048) / dx)); i1 = min(n - 1, int((max(ax, bx) + lim + 2048) / dx) + 1); vx = bx - ax; vz = bz - az; L = vx * vx + vz * vz + 1e-9
            for i in range(i0, i1 + 1):
                x = -2048 + i * dx; t = min(1., max(0., ((x - ax) * vx + (z - az) * vz) / L)); d = np.sqrt((x - ax - vx * t)**2 + (z - az - vz * t)**2)
                if d < D[j, i]: D[j, i] = d; I[j, i] = s + t
    return D, I
rios = []
def escava(q, lar, prof, nome, encosta, nivelar=None):
    global h
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; hs = ni.minimum_filter(ni.gaussian_filter(h, 5), 9); L = am(hs, q[:, 0], q[:, 1]) - 2.2
    if nivelar: L = nivelar(L, q)
    L = np.minimum.accumulate(L); L = ni.gaussian_filter1d(L, 7, mode='nearest'); L = np.minimum.accumulate(L); diz('bruto', L[:3], am(h, q[:2, 0], q[:2, 1])); hw = lar(s / s[-1]) * (1 + .22 * np.interp(s, np.arange(0, s[-1] + 40, 40), rng.normal(size=int(s[-1] / 40) + 2)).clip(-1, 1))
    D, I = dist_linha(N, 2., q, 130.); D = D + fbm(X, Z, 26, 3, 43) * np.minimum(4, D * .3); Lm = np.interp(I, np.arange(len(q)), L); wm = np.interp(I, np.arange(len(q)), hw); e = D - wm
    leito = Lm - prof * (1 - np.clip(D / wm, 0, 1)**2.4) - .12; marg = Lm + .12 + e * .16 + np.maximum(e - 5, 0) * encosta + np.maximum(e - 22, 0) * encosta * .6
    alto = np.where(e < 32, np.maximum(np.minimum(h, marg), Lm + np.minimum(.25 + e * .05, .7)), np.minimum(h, marg)); alto = lerp(alto, h, ss(70, 125, D)); novo = np.where(D < 1e8, np.where(e < 0, leito, alto), h); novo = np.where(dc < 4, np.minimum(h, np.where(e < 0, leito, h)), novo); h = lerp(novo, h, ss(.2, .9, mpl)); return D, Lm, wm, L, hw, e
for k, r in enumerate(RIOS):
    q = curva(r, 6.); t = np.arange(len(q)); q += np.c_[np.interp(t, np.arange(0, len(q) + 12, 12), rng.normal(size=len(q) // 12 + 2)), np.interp(t, np.arange(0, len(q) + 12, 12), rng.normal(size=len(q) // 12 + 2))] * 13 * np.minimum(1, t / 10)[:, None]
    tg = np.gradient(q, axis=0); tg /= np.hypot(*tg.T)[:, None]; sl = np.arange(len(q)) * 6.; mv = 46 * perlin(sl[None] / 170, sl[None] * 0 + .37 + k, P, 60)[0] + 34 * perlin(sl[None] / 75, sl[None] * 0 + .71 + k, P, 61)[0]; q += np.c_[-tg[:, 1], tg[:, 0]] * (mv * np.minimum(1, t / 12))[:, None]
    q = desvia(q, 22); q = reamostra(np.vstack([q, q[-1] + (q[-1] - q[-6]) / np.hypot(*(q[-1] - q[-6])) * np.arange(6, 160, 6)[:, None]]), 6.)
    def niv(L, q, k=k):
        cd = am(dc, q[:, 0], q[:, 1]); L = np.where(cd < 40, np.minimum(L, np.clip(cd / 40, 0, 1) * 3), L); dd = am(dp, q[:, 0], q[:, 1]); d2 = (dd < 1.0) if k == 1 else np.zeros(len(q), bool)
        if d2.any(): a = np.argmax(d2); b = len(d2) - 1 - np.argmax(d2[::-1]); L[a:b + 1] = NP; L[:a] = np.maximum(L[:a], NP); L[b + 1:] = np.minimum(L[b + 1:], NP)
        L = np.maximum(L, np.where(cd > 40, .3, 0)); L[cd < 0] = 0; return L
    fim = q; D, Lm, wm, L, hw, e = escava(q, (lambda t: 5.5 + 7.5 * t), 2.3, 'rio%d' % k, .55, niv)
    m = e < 26; ok = m & (Lm > .02) & (mpl < .98); nivel[ok] = Lm[ok]; tipo[ok] = 1; dd = am(dp, q[:, 0], q[:, 1]); rios.append(dict(p=q, L=L, w=hw, pula=((dd < .93) & (np.abs(L - NP) < .03)))); diz('rio', k, 'nível', L[0], '->', L[-1])
k = mpant & (dc > 0) & (np.isnan(nivel) | (np.abs(nivel - NP) < .6)); nivel[k] = NP; tipo[k] = 2
# impede vazamento: fora do pântano a terra colada fica acima do nível
anel = ni.binary_dilation(k, iterations=5) & ~k & (tipo == 0) & (dc > 0); h = np.where(anel, np.maximum(h, NP + .5), h)
# lava: dois rios que descem da cratera até um lago
LV = [[(1440, -1392), (1372, -1300), (1352, -1160), (1300, -1030), (1215, -905), (1160, -850)], [(1622, -1470), (1700, -1300), (1640, -1090), (1480, -930), (1330, -850), (1200, -815)]]; LAGO = (1160, -812, 74); lavas = []
for k, r in enumerate(LV):
    q = curva(r, 6.); t = np.arange(len(q)); q += np.c_[np.interp(t, np.arange(0, len(q) + 9, 9), rng.normal(size=len(q) // 9 + 2)), np.interp(t, np.arange(0, len(q) + 9, 9), rng.normal(size=len(q) // 9 + 2))] * 10; q = reamostra(desvia(q, 26), 6.)
    if k == 0: NL = am(ni.gaussian_filter(h, 12), LAGO[0], LAGO[1])[0] - 9
    D, Lm, wm, L, hw, e = escava(q, (lambda t: 6 + 6 * t), 1.6, 'lava', 1.5, lambda L, q: np.maximum(L - 5 * ss(0, 25, np.arange(len(L))), NL)); ok = e < 5; nivel[ok] = Lm[ok]; tipo[ok] = 3; lavas.append(dict(p=q, L=L, w=hw)); diz('lava', L[0], L[-1])
D = np.hypot(X - LAGO[0], (Z - LAGO[1]) * 1.25) + fbm(X, Z, 60, 4, 45) * 34; e = D - LAGO[2]; h = np.where(e < 0, NL - 2 * ss(0, -8, e) - .1, np.where(e < 90, np.maximum(np.minimum(h, NL + .3 + e * .1 + np.maximum(e - 6, 0) * 1.5), NL + .3 + np.minimum(e, 8) * .15), h)); k = e < 5; nivel[k] = NL; tipo[k] = 3; lago = dict(x=LAGO[0], z=LAGO[1], r=LAGO[2] + 30, y=float(NL))
h, mpl = platos(h); diz('água')
# ================= estradas
@nb.njit
def caminho(h, extra, a, b, dx):
    n = h.shape[0]; N = n * n; d = np.full(N, 1e18); pai = np.full(N, -1, np.int64); d[a] = 0; q = [(0., np.int64(a))]; bj = b // n; bi = b % n
    V = [(0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1), (1, 2), (2, 1), (-1, 2), (2, -1), (1, -2), (-2, 1), (-1, -2), (-2, -1), (3, 1), (1, 3), (-3, 1), (1, -3), (3, -1), (-1, 3), (-3, -1), (-1, -3)]
    while q:
        f, k = heapq.heappop(q); j = k // n; i = k % n
        if k == b: break
        if f > d[k] + np.hypot(j - bj, i - bi) * dx + 1e-6: continue
        for (dj, di) in V:
            J = j + dj; I = i + di
            if 0 <= J < n and 0 <= I < n:
                l = np.sqrt(di * di + dj * dj) * dx; g = abs(h[J, I] - h[j, i]) / l; c = l * (1 + (g / .13)**2 * 1.3 + (max(0., g - .25) * 40)) * extra[J, I]; m = J * n + I
                if d[k] + c < d[m]: d[m] = d[k] + c; pai[m] = k; heapq.heappush(q, (d[m] + np.hypot(J - bj, I - bi) * dx, np.int64(m)))
    r = [b]
    while r[-1] != a: r.append(pai[r[-1]])
    return r
h0 = h.copy(); mest = np.zeros((N, N)); trilhas = []; dxe = 8.; n8 = 512; Xe, Ze = X[::4, ::4], Z[::4, ::4]
def suave(q, n):
    for _ in range(n): q[1:-1] = q[1:-1] * .5 + (q[:-2] + q[2:]) * .25
    return q
for rota in EST:
    for a, b in zip(rota[:-1], rota[1:]):
        A, Bq = LG[a], LG[b]; hc = ni.gaussian_filter(h, 2)[::4, ::4]; ex = np.ones((n8, n8)); tp = tipo[::4, ::4]; nv = nivel[::4, ::4]; moi = (hc < np.nan_to_num(nv, nan=-99) + .3) | (hc < .8)
        ex[ni.binary_dilation(moi)] = 9; ex[(tp == 2) & moi] = 3.2; ex[ni.binary_dilation(tp == 3, iterations=2)] = 400; ex[hc < -.3] = 60
        for l in LUG:
            if l['id'] not in (a, b): ex[np.hypot(Xe - l['x'], Ze - l['z']) < l['r'] * 1.3 + 14] = 40
        ex = np.where(mest[::4, ::4] > .5, ex * .55, ex); ix = lambda l: int(round((l['z'] + 2048) / 8)) * n8 + int(round((l['x'] + 2048) / 8))
        r = np.array(caminho(hc.copy(), ex, ix(A), ix(Bq), dxe)[::-1]); q = np.c_[-2048 + (r % n8) * 8., -2048 + (r // n8) * 8.]; q[0] = A['x'], A['z']; q[-1] = Bq['x'], Bq['z']; q = suave(reamostra(q, 4.), 14); q = reamostra(q, 4.); m = len(q); dA = np.hypot(q[:, 0] - A['x'], q[:, 1] - A['z']); dB = np.hypot(q[:, 0] - Bq['x'], q[:, 1] - Bq['z'])
        y = am(ni.gaussian_filter(h, 2), q[:, 0], q[:, 1]); nv = am(np.nan_to_num(nivel, nan=-99), q[:, 0], q[:, 1], 0); tq = am(tipo.astype(float), q[:, 0], q[:, 1], 0); molha = (nv > -50) & (y < nv + .6)
        y = np.where(molha & (tq == 1), nv - .32, np.where(molha & (tq == 2), nv + .55, y)); fx = np.where(dA < A['r'] + 5, A['y'], np.where(dB < Bq['r'] + 5, Bq['y'], np.nan)); fixo = ~np.isnan(fx); vau = molha & (tq == 1); G = .27 * 4
        yv = nv - .32
        for it in range(700):
            y[1:-1] = y[1:-1] * .5 + (y[:-2] + y[2:]) * .25 if it < 40 or it % 10 == 0 else y[1:-1]; y[fixo] = fx[fixo]; y[vau] = np.minimum(y[vau], yv[vau]) if it < 500 else y[vau]
            y[:] = np.maximum(y, 1.2)
            d = np.diff(y); e = np.abs(d) - G; k = e > 0
            if not k.any() and it > 60: break
            c = np.where(k, np.sign(d) * e * .5, 0); y[:-1] += c; y[1:] -= c
        y[fixo] = fx[fixo]; g = np.abs(np.diff(y)).max() / 4; D, I = dist_linha(N, 2., q, 64.); ye = np.interp(I, np.arange(m), y); lw = 3.4; dh = np.abs(h - ye); al = np.clip(6 + dh * 1.15, 6, 56); k = ss(lw + al, lw, D + fbm(X, Z, 30, 3, 47) * np.minimum(D * .12, 2)); k = np.where(D < 1e8, k, 0)
        dentro = np.zeros_like(h)
        for l in LUG: dentro = np.maximum(dentro, ss(l['r'] + 6, l['r'] + 1, np.hypot(X - l['x'], Z - l['z'])))
        h = lerp(h, ye, k * (1 - dentro)); fl = ss(lw * 2.0, lw * .35, D + fbm(X, Z, 9, 3, 48) * 1.5) * (D < 1e8); de = np.minimum(am(np.hypot(X - A['x'], Z - A['z']) / A['r'], X.ravel()[:1], Z.ravel()[:1]), 9) if 0 else 1
        fora = np.minimum(np.hypot(X - A['x'], Z - A['z']) / A['r'], np.hypot(X - Bq['x'], Z - Bq['z']) / Bq['r']); mest = np.maximum(mest, fl * ss(.45, .8, fora)); trilhas.append((a, b, q.tolist(), y.tolist())); diz('estrada', a, b, f'{m*4} m, rampa {np.degrees(np.arctan(g)):.1f}°')
def firme(h):   # só o miolo dos platôs, sem desfazer as estradas que cruzam a borda
    for l in LUG: h = lerp(h, l['y'], ss(l['r'] + 5, l['r'] + 2, np.hypot(X - l['x'], Z - l['z'])))
    return h
h = firme(h)
# limite de detalhe: suaviza um fio de cabelo nas estradas
k = mest > .05; h = np.where(k & (mpl < .99), lerp(h, ni.gaussian_filter(h, 1.2), np.clip(mest * 1.5, 0, 1)), h); h = firme(h)
# ================= saída
print('min/max', h.min(), h.max()); HM = -40.; HS = float(np.ceil((h.max() + 41) / 65535 * 1e5) / 1e5); q16 = np.clip(np.round((h - HM) / HS), 0, 65535).astype(np.int64); hq = q16 * HS + HM
def predito(a):  # resíduo do preditor de plano, em zigue-zague, planos alto/baixo
    r = a.copy(); r[1:, 1:] = a[1:, 1:] - (a[1:, :-1] + a[:-1, 1:] - a[:-1, :-1]); r[0, 1:] = a[0, 1:] - a[0, :-1]; r[1:, 0] = a[1:, 0] - a[:-1, 0]; r = ((r + 32768) & 65535) - 32768; z = np.where(r < 0, -2 * r - 1, 2 * r).astype(np.uint32); return (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()
nv4 = nivel[::2, ::2]; tp4 = tipo[::2, ::2]; qn = np.where(np.isnan(nv4), 0, np.clip(np.round((np.nan_to_num(nv4) + 5) / .01), 1, 32767) + np.where(tp4 == 3, 32768, 0)).astype(np.int64)
r128 = np.clip(np.round(np.array([a[8::16, 8::16] for a in W]) * 255), 0, 255).astype(np.uint8)
est8 = np.round(mest * 255).astype(np.uint8); e4 = np.round(est8 / 17).astype(np.uint8); e4 = (e4[:, ::2] | (e4[:, 1::2] << 4))
B_ = predito(q16) + predito(qn) + r128.tobytes() + e4.tobytes(); comp = gzip.compress(B_, 9); open(OUT + 'relevo.bin', 'wb').write(comp); diz('relevo.bin', len(comp) / 1e6, 'MB')
_, A = potencia(h[::2, ::2], np.zeros((N1, N1)), np.zeros((N1, N1)), 4., 1, -5., np.full((N1, N1), 9.), 1); flx = np.clip((np.log(A) - 4) / 9, 0, 1); flx = ni.gaussian_filter(flx, .8)
# oclusão do céu: horizonte médio em 12 direções
def ceu(h, dx):
    r = np.zeros_like(h)
    for a in np.arange(12) * np.pi / 6:
        m = np.zeros_like(h)
        for d in (1.5, 3, 6, 11, 20, 36, 64): m = np.maximum(m, (ni.shift(h, (np.sin(a) * d, np.cos(a) * d), order=1, mode='nearest') - h) / (d * dx))
        r += 1 - m / np.sqrt(1 + m * m)
    return r / 12
ao = ceu(h[::2, ::2], 4.); sd = np.clip(ni.gaussian_filter(sed, 2)[::2, ::2] * 1.2, 0, 1); im = np.vstack([flx, ao, sd]); Image.fromarray(np.round(im * 255).astype(np.uint8)).save(OUT + 'mascaras.webp', quality=78, method=6)
rd = lambda a, c=2: [round(float(v), c) for v in a]
json.dump(dict(hm=HM, hs=HS, n=N, pantano=NP, regioes=ID, rios=[dict(x=rd(r['p'][:, 0], 1), z=rd(r['p'][:, 1], 1), y=rd(r['L']), w=rd(r['w'], 1), pula=[int(v) for v in r['pula']]) for r in rios], lavas=[dict(x=rd(r['p'][:, 0], 1), z=rd(r['p'][:, 1], 1), y=rd(r['L']), w=rd(r['w'], 1)) for r in lavas], lago=lago, trilhas=[dict(de=a, para=b, x=rd(np.array(q)[::4, 0], 0), z=rd(np.array(q)[::4, 1], 0)) for a, b, q, y in trilhas]), open(OUT + 'dados.json', 'w'), separators=(',', ':'))
np.savez(T + '/tudo.npz', h=hq, W=W.astype(np.float32), nivel=nivel, tipo=tipo, est=mest, flx=flx, ao=ao, dc=dc); json.dump(trilhas, open(T + '/trilhas.json', 'w'))
# prévia sombreada
gy, gx = np.gradient(hq, 2.); nn = np.sqrt(1 + gx * gx + gy * gy); sh = np.clip((-gx * .6 * -1 * -1 + -gy * .5 * -1 * -1 + .62) / nn, 0, 1); al = np.array([[.42, .5, .27], [.25, .36, .2], [.62, .62, .64], [.3, .24, .23], [.8, .67, .45], [.33, .34, .22], [.55, .56, .4]]); cor = np.einsum('kij,kc->ijc', W, al); cor = np.where((hq > 340)[..., None], [.93, .95, 1], cor); cor = np.where((np.nan_to_num(nivel, nan=-99) > hq)[..., None], np.where((tipo == 3)[..., None], [1, .35, .05], [.12, .27, .33]), cor); cor = np.where((hq < 0)[..., None], [.08, .25, .35], cor); cor = lerp(cor, np.array([.85, .7, .5]), (mest * .8)[..., None]); Image.fromarray((np.clip(cor * (.25 + sh[..., None] * 1.1), 0, 1) * 255).astype(np.uint8)).save(T + '/previa.png'); diz('fim')
