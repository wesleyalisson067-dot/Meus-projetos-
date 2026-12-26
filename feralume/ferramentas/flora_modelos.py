# Modelos de jogo da vegetação: árvores geradas (tronco + cartões de ramo), escaneados reduzidos no Blender, LODs e impostores de 8 ângulos.
# Saída: flora.bin (gzip), flora.json, cNN/nNN.webp (camadas), imp_c/imp_n (impostores). uso: python flora_modelos.py [modelos] [camadas]
import sys, gzip, bpy; from flora_texturas import *
CAM = 'casca_carvalho casca_betula casca_pinho casca_antiga casca_queimada casca_palmeira tronco_pantano quiver folha_carvalho folha_betula folha_antiga folha_pantano folha_abeto folha_pinho palma rocha_musgo1 rocha_musgo2 rocha_deserto rocha_costa rocha_fragua plantas arbustos grama flores brejo caidos'.split()
OPACA = [n.split('_')[0] in ('casca', 'rocha') or n in ('tronco_pantano', 'quiver', 'caidos') for n in CAM]; K = {n: i for i, n in enumerate(CAM)}
RUG = {'tronco_pantano', 'quiver', 'caidos'} # opacas sem mapa de aspereza
def mk(P, N, U, F, cam, flex=0, fase=0, ao=1, trans=0):
    n = len(P); f = lambda v: np.broadcast_to(np.asarray(v, np.float32), (n,)).copy(); return Malha(P, N, U, F, K[cam], flex=f(flex), fase=f(fase), ao=f(ao), trans=f(trans))
def tubo2(pts, raios, lados, cam, vk, flex, fase, uk=1, raiz=None, ponta=False):
    """tubo com quadro contínuo, uv em metros; raiz=(n lobos, força, altura) abre sapopemas"""
    pts = np.asarray(pts, float); n = len(pts); T = np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; x = np.cross(T[0], [0, 0, 1.0]); x = x / np.linalg.norm(x) if np.linalg.norm(x) > .1 else np.array([1., 0, 0]); P, N, U, X = [], [], [], []; c = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; rep = max(1, round(2 * np.pi * raios[0] / vk)) * uk; a = np.linspace(0, 2 * np.pi, lados + 1)
    for i in range(n):
        x = x - T[i] * (x @ T[i]); x /= np.linalg.norm(x); y = np.cross(T[i], x); r = np.full(lados + 1, raios[i])
        if raiz: k = max(0, 1 - c[i] / raiz[2]) ** 2.2; r = r * (1 + k * raiz[1] * (.35 + np.maximum(0, np.cos(a * raiz[0] + 1.3 * np.sin(a) + .6)) ** 1.5)) * (1 + .07 * np.sin(a * 3 + c[i] * .8) + .05 * np.sin(a * 5 - c[i] * .5 + 1))
        d = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y; P.append(pts[i] + d * r[:, None]); U.append(np.stack([a / 6.28318 * rep, np.full(lados + 1, -c[i] / vk)], 1))
        dr = np.gradient(r, a) / np.maximum(r, 1e-4); t = np.cross(T[i], d); q = d - t * dr[:, None]; N.append(q / np.linalg.norm(q, axis=1, keepdims=True))
    F = [(i * (lados + 1) + k + p, i * (lados + 1) + k + q, i * (lados + 1) + k + s) for i in range(n - 1) for k in range(lados) for p, q, s in ((0, lados + 1, 1), (1, lados + 1, lados + 2))]
    f = np.repeat(np.broadcast_to(flex, (n,)), lados + 1); return mk(np.concatenate(P), np.concatenate(N), np.concatenate(U), F, cam, f, fase)
def cartao(p, d, tam, tile, cam, centro, r, segs=2, larg=1, curva=.25, fase=0, flex=(.4, .8), trans=1, rol=None, esf=.72, cima=None, ret=None):
    d = d / np.linalg.norm(d); M = base_de(d, cima if cima is not None else r.normal(0, 1, 3)); u0, v0, w, h = ret or (tile % 2 * .5, tile // 2 * .5, .5, .5); P, U, N, F, X = [], [], [], [], []; y = z = 0; e = .012
    for j in range(segs + 1):
        t = j / segs; a = -curva * t * 2
        if j: y += np.cos(a) / segs; z += np.sin(a) / segs
        for s in (-1, 1): P.append(p + M @ np.array([s * .5 * larg * tam, y * tam, z * tam])); U.append((u0 + w * (.5 + s * (.5 - e)), v0 + h * (1 - e - t * (1 - 2 * e)))); n = M @ np.array([s * .25, -np.sin(a), np.cos(a)]); o = P[-1] - centro; o = o / (np.linalg.norm(o) + 1e-6); n = n if n @ o > 0 else -n; n = n * (1 - esf) + o * esf; N.append(n / np.linalg.norm(n)); X.append(flex[0] + (flex[1] - flex[0]) * t)
    for j in range(segs): F += [(2 * j, 2 * j + 1, 2 * j + 2), (2 * j + 1, 2 * j + 3, 2 * j + 2)]
    return mk(P, N, U, F, cam, X, fase, 1, trans)
def fio(p, d, comp, n, r, torce, sobe, queda=0):
    pts = [np.array(p, float)]; d = np.array(d, float) / np.linalg.norm(d)
    for i in range(n): d = d + r.normal(0, torce, 3) + [0, sobe - queda * i / n, 0]; d /= np.linalg.norm(d); pts.append(pts[-1] + d * comp / n)
    return np.array(pts)
def em(pts, t): k = min(max(t, 0), .9999) * (len(pts) - 1); i = int(k); return pts[i] + (pts[i + 1] - pts[i]) * (k - i), (pts[i + 1] - pts[i]) / np.linalg.norm(pts[i + 1] - pts[i])
def oclui(m, H, base, piso=.34):
    """oclusão por vértice: miolo da copa e parte de baixo escuros"""
    P = m.pos; f = m.ex['trans'] > .2
    if f.sum() < 30: m.ex['ao'] = np.clip(.55 + P[:, 1] / 1.2, .55, 1).astype(np.float32); return m
    L_ = P[f][::3]; g = 1.0 * max(1, H / 16); q = np.floor(L_ / g).astype(int); o = q.min(0) - 3; G = np.zeros(q.max(0) - o + 5); np.add.at(G, tuple((q - o).T), 1); G = np.minimum(G / max(np.percentile(G[G > 0], 70), 1), 1.4); s = np.zeros(len(P))
    dirs = [(0, 1, 0), (.7, .7, 0), (-.7, .7, 0), (0, .7, .7), (0, .7, -.7), (1, .15, 0), (-1, .15, 0), (0, .15, 1), (0, .15, -1)]
    for d in dirs:
        t = np.zeros(len(P))
        for k in (.8, 1.6, 2.5, 3.5): i = np.floor((P + np.array(d) * k * g) / g).astype(int) - o; ok = ((i >= 0) & (i < G.shape)).all(1); t[ok] += G[tuple(i[ok].T)]
        s += np.exp(-t * .55)
    m.ex['ao'] = np.clip((piso + (1 - piso) * (s / len(dirs)) ** .7 * 1.15) * np.where(f, 1, np.clip(.6 + P[:, 1] / 1.0, .6, 1)), .25, 1).astype(np.float32); return m
def folhosa(seed, H, r0, casca, folha_, fustes=0, copa0=.3, larg=.5, ncart=850, tam=1.15, n1=9, n2=6, torce=.09, vk=1.0, raiz=None, sobe=.03, cai=0, abre1=(.7, 1.25), incl=0, folhas_=True, n3=0, lado=11, topo=.95):
    """árvore de copa larga; devolve (lod0, lod1)"""
    r = rs(seed); W = []; anc = []; tr = fio((0, -.35, 0), (incl, 1, 0), H * topo + .35, 13, r, torce * .55, .02); rt = lambda t: r0 * (1 - t) ** .8 * .96 + .02; W.append((tr, np.array([rt(t) for t in np.linspace(0, 1, 14)]), 0, 0.)); az = r.uniform(0, 6.3)
    for i in range(n1):
        t = copa0 + (.97 - copa0) * ((i + r.uniform(0, .6)) / n1) ** .95; p, d = em(tr, t); az += 2.4 + r.normal(0, .3); a = abre1[1] + (abre1[0] - abre1[1]) * (t - copa0) / (1 - copa0) + r.normal(0, .1); perf = np.sin(np.pi * min(1, .3 + .66 * (t - copa0) / (1 - copa0))) ** .7
        v = np.array([np.cos(az) * np.sin(a), np.cos(a), np.sin(az) * np.sin(a)]); c1 = H * larg * perf * r.uniform(.85, 1.15); b = fio(p, v, c1, 8, r, torce, sobe, cai); rb = rt(t) * r.uniform(.42, .6); f1 = r.rand(); W.append((b, np.linspace(rb, rb * .16 + .006, 9), 1, f1))
        for j in range(n2):
            s = .28 + .7 * (j + r.uniform(0, .5)) / n2; q, e = em(b, s); lat = np.cross(e, [0, 1, 0]) * (1 if j % 2 else -1) + np.array([0, r.uniform(-.1, .7), 0]); c2 = c1 * .48 * (1.15 - s * .6) * r.uniform(.75, 1.2); g = fio(q, e * .7 + lat, c2, 5, r, torce * 1.4, sobe, cai * 1.4); rg = max(.012, rb * (1 - s * .8) * .5); W.append((g, np.linspace(rg, rg * .25 + .004, 6), 2, f1)); anc.append((g, .15, f1, 1.0))
            for l in range(n3): q3, e3 = em(g, r.uniform(.3, .95)); g3 = fio(q3, e3 + r.normal(0, .8, 3), c2 * .5, 3, r, torce * 2, sobe); W.append((g3, np.linspace(rg * .45, .005, 4), 3, f1))
        anc.append((b, .45, f1, .8))
    anc.append((tr, .8, 0., .7)); lados = (lado, 6, 4, 3); fx = lambda pts, nv, f=1: np.clip(np.hypot(pts[:, 0], pts[:, 2]) / (H * .5), 0, 1) * (0 if nv == 0 else .55)
    S_ = lambda a, nv: a[[0, 2, -1]] if nv > 1 else a; M0 = [tubo2(S_(p, nv), S_(rr, nv), lados[nv], casca, vk, fx(S_(p, nv), nv), f, raiz=raiz if nv == 0 else None) for p, rr, nv, f in W]; M1 = [tubo2(p[::3] if nv else np.concatenate([p[:4:2], p[4::3]]), rr[::3] if nv else np.concatenate([rr[:4:2], rr[4::3]]), (6, 3)[nv], casca, vk, fx(p[::3] if nv else np.concatenate([p[:4:2], p[4::3]]), nv), f, raiz=raiz if nv == 0 else None) for p, rr, nv, f in W if nv < 2]
    if folhas_:
        pw = np.array([np.linalg.norm(g[-1] - g[0]) * k for g, _, _, k in anc]); pw /= pw.sum(); al = np.concatenate([g[2:] for g, *_ in anc]); ce = np.array([al[:, 0].mean(), al[:, 1].mean() - H * .08, al[:, 2].mean()])
        def cart(n, tm, sg):
            o = []
            for i in range(n):
                g, t0, f, _ = anc[r.choice(len(anc), p=pw)]; p, d = em(g, t0 + (1 - t0) * r.rand() ** .75); fo = p - ce; fo /= np.linalg.norm(fo) + 1e-6; dd = d * .5 + fo * .55 + r.normal(0, .5, 3) + [0, .1 - cai * 6, 0]; k = np.clip(np.hypot(p[0], p[2]) / (H * .5), 0, 1); o.append(cartao(p - dd / np.linalg.norm(dd) * tm * .12, dd, tm * r.uniform(.75, 1.2), r.randint(4), folha_, ce, r, sg, fase=f, flex=(k * .5 + .05, k * .5 + .4)))
            return o
        M0 += cart(ncart, tam, 2); M1 += cart(ncart // 6, tam * 2.05, 1)
    return oclui(Malha.junta(M0), H, 0), oclui(Malha.junta(M1), H, 0)
def abeto(seed, H, r0, larg, folha_='folha_abeto', nw=38, base=.07, por=7, falha=0):
    r = rs(seed); tr = fio((0, -.3, 0), (0, 1, 0), H + .3, 11, r, .012, .05); tr[:, [0, 2]] *= .7; M0 = [tubo2(tr, np.linspace(r0, .015, 12), 9, 'casca_pinho', .9, 0, 0, raiz=(5, .7, 1.2))]; M1 = [tubo2(tr[::3], np.linspace(r0, .02, 4), 5, 'casca_pinho', .9, 0, 0)]
    def boughs(nw, por, k, sg, extra):
        o = []; az = r.uniform(0, 6)
        for i in range(nw):
            t = base + (1 - base) * (i / nw) ** .93; p, _ = em(tr, t); c = (larg * (1 - t) ** .82 + .28) * k; f = r.rand(); n = max(3, round(por * (1 - t * .45)))
            for j in range(n):
                if r.rand() < falha * (1 - t): continue
                az += 6.2832 / n + r.normal(0, .16); a = 1.72 - .95 * t ** 1.5 + r.normal(0, .08); v = np.array([np.cos(az) * np.sin(a), np.cos(a), np.sin(az) * np.sin(a)]); cc = c * r.uniform(.78, 1.12); ce = np.array([0, p[1] - cc * .55, 0]); fl = (.05, .35 + .3 * (1 - t))
                o.append(cartao(p, v, cc, r.randint(4), folha_, ce, r, sg, .62, -.14, f, fl, .7, esf=.55, cima=np.array([0, 1, 0]) + r.normal(0, .12, 3)))
                for s in extra: w = np.cross(v, [0, 1, 0]); o.append(cartao(p + v * cc * .18, v + w * .28 * s + [0, -.10, 0], cc * .74, r.randint(4), folha_, ce, r, 1, .6, 0, f, fl, .7, esf=.55, cima=np.array([0, 1, 0]) + w * .9 * s))
        o.append(cartao(tr[-1] - [0, .75, 0], np.array([0, 1., 0]), 1.0, 1, folha_, tr[-1] - [0, 2, 0], r, 1, .5, 0, 0, (0, .1), .7)); return o
    M0 += boughs(nw, por, 1, 2, (-1, 1)); M1 += boughs(nw // 2, 5, 1.12, 1, (1, -1)); return oclui(Malha.junta(M0), H, 0, .4), oclui(Malha.junta(M1), H, 0, .4)
def palmeira(seed, H):
    r = rs(seed); tr = fio((0, -.3, 0), (.22, 1, .05), H, 12, r, .02, .035); R = np.linspace(.21, .13, 13); R[:2] = (.33, .27); M0 = [tubo2(tr, R, 10, 'casca_palmeira', .9, np.linspace(0, .25, 13) ** 1.5, 0)]; M1 = [tubo2(tr[::4], R[::4], 5, 'casca_palmeira', .9, np.linspace(0, .25, 4) ** 1.5, 0)]; tp = tr[-1]
    for i in range(34):
        seca = i >= 26; a = i * 2.4; el = 1.25 - 1.75 * (i / 26) if not seca else r.uniform(-1.35, -.9); v = np.array([np.cos(a) * np.cos(el), np.sin(el), np.sin(a) * np.cos(el)]); c = r.uniform(2.8, 3.5) * (.75 if seca else 1); ret = (.25 * seca, 0, .25, 1)
        for M, sg in ((M0, 5), (M1, 2)):
            if sg == 2 and (i % 2 and not seca or i > 29): continue
            w = np.cross(v, [0, 1, 0]); w /= np.linalg.norm(w)
            for s in (-1, 1) if sg == 5 else (0,): # duas metades em V
                m = cartao(tp, v, c, 0, 'palma', tp - [0, 1, 0], rs(i), sg, .30 if s == 0 else .15, .42 if not seca else .1, i * .37 % 1, (.25, .8), .8, esf=.35, cima=np.array([0, 1, 0]) + w * .55 * s, ret=ret if s == 0 else (ret[0] + (.125 if s > 0 else 0), 0, .125, 1))
                if s: M_ = base_de(v / np.linalg.norm(v), np.array([0, 1, 0]) + w * .55 * s); m.pos += (M_[:, 0] * c * .075 * s).astype(np.float32)
                M.append(m)
    f = lambda m: (m.ex.__setitem__('ao', np.clip(.5 + .5 * np.linalg.norm(m.pos - (tp - [0, .3, 0]), axis=1) / 1.6, .5, 1).astype(np.float32)), m)[1]; return f(Malha.junta(M0)), f(Malha.junta(M1))
def cacto(seed):
    r = rs(seed)
    def coluna(pts, R, nr, ns):
        M = []; pts = np.asarray(pts); n = len(pts); t = np.linspace(0, 1, n); m = tubo2(pts, R * np.sqrt(np.clip(1 - np.maximum(0, t - .86) ** 2 / .0205, 0.002, 1)) * (1 - .12 * t), nr * 2, 'palma', 1.4, 0, 0)
        for i in range(n):
            a = slice(i * (nr * 2 + 1), (i + 1) * (nr * 2 + 1)); k = np.where(np.arange(nr * 2 + 1) % 2, 1.0, .82)[:, None]; m.pos[a] = pts[i] + (m.pos[a] - pts[i]) * k
        u = np.tile(np.linspace(0, 1, nr * 2 + 1), n); m.uv[:, 0] = .5 + .5 * u * nr / 8 % .5001 if nr <= 8 else .5; m.uv[:, 1] = .004 + .492 * np.abs((m.uv[:, 1] * .7) % 2 - 1); return m
    def monta(nr, ns):
        M = [coluna(fio((0, -.2, 0), (0, 1, 0), 4.6, ns, rs(seed), .012, .1), .27, nr, ns)]
        for a, y, h, R in ((.4, 1.9, 1.7, .18), (3.5, 2.4, 1.25, .16), (2.0, 1.4, .8, .14)):
            d = np.array([np.cos(a), 0, np.sin(a)]); q = np.linspace(0, 1, 5)[:, None]; arc = np.array([0, y, 0]) + d * (.15 + .55 * np.sin(q * 1.57)) + np.array([0, 1, 0]) * .45 * (1 - np.cos(q * 1.57)); up = arc[-1] + np.linspace(.15, 1, ns // 2)[:, None] * np.array([0, h, 0]); M.append(coluna(np.concatenate([arc[::1 if ns > 8 else 2], up]), R, nr, ns))
        m = Malha.junta(M); m.ex['ao'] = np.clip(.6 + m.pos[:, 1], .6, 1).astype(np.float32); return m
    return monta(8, 14), monta(4, 5)
# ---------- escaneados reduzidos no Blender ----------
def reduz(m, alvo, pend=0):
    """pend: mantém só os N maiores pedaços soltos"""
    me = bpy.data.meshes.new('x'); me.from_pydata(m.pos.tolist(), [], m.idx.tolist()); uv = me.uv_layers.new(); uv.data.foreach_set('uv', m.uv[m.idx.ravel()].ravel()); ob = bpy.data.objects.new('x', me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); b.to_mesh(me); b.free(); d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, alvo / max(len(me.polygons), 1)); d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d'); me = ob.data; me.calc_loop_triangles(); n = len(me.loop_triangles)
    lt = np.zeros(n * 3, np.int32); me.loop_triangles.foreach_get('loops', lt); lv = np.zeros(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv); co = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); vn = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('normal', vn); u = np.zeros(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', u)
    v = lv[lt]; key = np.concatenate([v[:, None], np.round(u.reshape(-1, 2)[lt] * 4096).astype(int)], 1); q, i0, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    return Malha(co.reshape(-1, 3)[v[i0]], vn.reshape(-1, 3)[v[i0]], u.reshape(-1, 2)[lt[i0]], inv.reshape(-1, 3))
def veste(m, cam, ret=(0, 0, 1, 1), ao=None, trans=0, flex=0, fase=0):
    if cam.startswith('rocha') and ((m.pos - m.pos.mean(0)) * m.nor).sum(1).mean() < 0: m.nor = -m.nor; print('invertida', cam)
    u = m.uv - np.floor(m.uv) * ((m.uv < 0) | (m.uv > 1)); m = mk(m.pos, m.nor, u * [ret[2], ret[3]] + [ret[0], ret[1]], m.idx, cam, flex, fase, 1, trans); h = m.pos[:, 1] - m.pos[:, 1].min(); H = h.max() + 1e-6; m.ex['ao'] = np.clip((ao or .5) + h / H * 1.6, 0, 1).astype(np.float32); return m
def so(m, k): f = m.mat == k; u, i = np.unique(m.idx[f], return_inverse=True); return Malha(m.pos[u], m.nor[u], m.uv[u], i.reshape(-1, 3))
def assenta(m, e=1, afunda=.06): lo, hi = m.pos.min(0), m.pos.max(0); m.pos = ((m.pos - [(lo[0] + hi[0]) / 2, lo[1] + (hi[1] - lo[1]) * afunda, (lo[2] + hi[2]) / 2]) * e).astype(np.float32); return m
def ilha(a, ret, e, seed, ncart, tam):
    r = rs(seed); ms, _ = gltf(a); m = ms[0][1]; tr = so(m, 0); lv = so(m, 1); eixo = tr.pos[tr.pos[:, 1] < .25].mean(0) * [1, 0, 1]; tr.pos = ((tr.pos - eixo) * e - [0, .12, 0]).astype(np.float32); pts = (lv.pos[r.choice(len(lv.pos), 60000)] - eixo) * e
    C = pts[r.choice(len(pts), ncart)]
    for _ in range(4): 
        d = ((pts[:20000, None] - C[None]) ** 2).sum(-1).argmin(1); C = np.array([pts[:20000][d == i].mean(0) if (d == i).any() else C[i] for i in range(ncart)])
    ce = np.array([C[:, 0].mean(), C[:, 1].mean() - .8 * e, C[:, 2].mean()]); o = []
    def monta(tris, C, tm, sg, nb):
        t = reduz(tr, tris); M = [veste(t, 'tronco_pantano', ret, .6)]
        for c in C: v = c - ce; v = v / np.linalg.norm(v) + r.normal(0, .55, 3); M.append(cartao(c - v / np.linalg.norm(v) * tm * .5, v, tm * r.uniform(.8, 1.2), r.randint(2), 'folha_pantano', ce, r, sg, fase=r.rand(), flex=(.2, .5)))
        # barba de musgo pendurada
        for i in range(nb): c = C[r.randint(len(C))]; L_ = r.uniform(1.1, 2.6); w = r.uniform(0, 6.3); q = cartao(c + [0, -L_ * .92 - .1, 0], np.array([0, 1., 0]), L_, 2 + r.randint(2), 'folha_pantano', ce, r, 1 if sg == 1 else 2, .75, 0, r.rand(), (.9, .15), .8, esf=.4, cima=(np.cos(w), 0, np.sin(w))); M.append(q)
        return oclui(Malha.junta(M), 9, 0, .4)
    return monta(1900, C, tam, 2, 95), monta(260, C[::5], tam * 2.0, 1, 24)
def estrela(cam, ret, h, larg, n, inc, r, trans=.9, raio=0, esf=.5, flex=(0, .6), segs=1):
    M = []
    for i in range(n):
        a = i * np.pi / n * (2 if raio else 1) + r.normal(0, .12); v = np.array([np.cos(a), 0, np.sin(a)]); k = r.uniform(.85, 1.12); M.append(cartao(v * raio * r.uniform(.6, 1.1) + [0, -.03 * h, 0], np.array([0, 1, 0]) + v * inc * r.uniform(.6, 1.3), h * k, 0, cam, np.array([0, -h * .5, 0]), r, segs, larg / h, 0, i / n, flex, trans, cima=v, esf=esf, ret=ret))
    m = Malha.junta(M); m.ex['ao'] = np.clip(.45 + m.pos[:, 1] / h * .9, .45, 1).astype(np.float32); return m
def disco(r):
    P = [(0, 0, 0)]; U = [(.25, .25)]; N = [(0, 1, 0)]; n = 20
    for k, (R, y) in enumerate(((.55, 0), (.93, .01), (1, .07))):
        for i in range(n): a = i / n * 6.28318; P.append((np.cos(a) * R, y, np.sin(a) * R)); U.append((.25 + .243 * np.cos(a) * R, .25 + .243 * np.sin(a) * R)); N.append((-np.cos(a) * .5 * (k == 2), 1, -np.sin(a) * .5 * (k == 2)))
    F = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
    for k in range(2):
        for i in range(n): a, b = 1 + k * n + i, 1 + k * n + (i + 1) % n; F += [(a, b, a + n), (b, b + n, a + n)]
    return mk(P, N, U, F, 'brejo', .1, 0, 1, .5)
def modelos():
    O = {}; T = lambda n, v, cols=None: (O.__setitem__(n, v), print(n, [len(x.idx) for x in v if x], v[0].pos.max(0).round(1), flush=True))
    T('carvalho1', folhosa(1, 13.5, .46, 'casca_carvalho', 'folha_carvalho', copa0=.22, larg=.52, ncart=800, tam=1.55, n1=10, torce=.11, raiz=(5, .8, 1.6)))
    T('carvalho2', folhosa(7, 11, .36, 'casca_carvalho', 'folha_carvalho', copa0=.26, larg=.5, ncart=700, tam=1.4, n1=9, torce=.13, raiz=(4, .7, 1.3), incl=.08))
    T('betula', folhosa(11, 14, .17, 'casca_betula', 'folha_betula', copa0=.26, larg=.21, ncart=620, tam=1.15, n1=15, n2=3, torce=.07, raiz=(4, .5, .7), abre1=(.45, .85), cai=.05, vk=.75))
    T('antiga1', folhosa(21, 36, 1.45, 'casca_antiga', 'folha_antiga', copa0=.36, larg=.36, ncart=900, tam=3.1, n1=11, n2=6, torce=.09, raiz=(6, 1.5, 5.5), lado=22, vk=2.4))
    T('antiga2', folhosa(29, 29, 1.1, 'casca_antiga', 'folha_antiga', copa0=.3, larg=.4, ncart=850, tam=2.8, n1=10, n2=6, torce=.12, raiz=(5, 1.7, 4.5), lado=20, vk=2.2, incl=.05))
    T('abeto1', abeto(3, 18, .27, 3.3)); T('abeto2', abeto(8, 12.5, .2, 2.5, nw=30, falha=.3, base=.13))
    T('pinho', folhosa(41, 12, .27, 'casca_pinho', 'folha_pinho', copa0=.52, larg=.42, ncart=620, tam=1.5, n1=11, n2=5, torce=.12, sobe=.09, abre1=(.75, 1.35), incl=.22, raiz=(4, .5, .9)))
    T('queimada1', folhosa(51, 10, .32, 'casca_queimada', '', copa0=.3, larg=.3, n1=9, n2=3, torce=.13, folhas_=False, n3=1, raiz=(5, .9, 1.3))); T('queimada2', folhosa(55, 6.2, .36, 'casca_queimada', '', copa0=.5, larg=.32, n1=5, n2=3, torce=.18, folhas_=False, n3=1, raiz=(5, 1.0, 1.2), topo=.8))
    T('seca', folhosa(61, 9, .26, 'casca_carvalho', '', copa0=.35, larg=.34, n1=8, n2=4, torce=.17, folhas_=False, n3=1, raiz=(5, .9, 1.1)))
    T('palmeira', palmeira(5, 8.5)); T('cacto', cacto(3)); T('pantano1', ilha('island_tree_01', (0, 0, .5, 1), 2.1, 4, 430, 1.35)); T('pantano2', ilha('island_tree_02', (.5, 0, .5, 1), 2.4, 5, 400, 1.35))
    ms, _ = gltf('quiver_tree_01'); m = ms[0][1]; m.pos *= 2.2; J = lambda a, b: Malha.junta([veste(reduz(so(m, 0), a), 'quiver', (0, 0, .5, .5), .7), veste(reduz(so(m, 1), b), 'quiver', (0, .5, .5, .5), .8, .25, .1)]); T('quiver1', (J(900, 3000), J(120, 700)))
    ms, _ = gltf('quiver_tree_02'); m = ms[0][1]; m.pos = (m.pos * 2.3).astype(np.float32); T('quiver2', tuple(veste(reduz(m, n), 'quiver', (.5, 0, .5, 1), .7) for n in (3200, 700)))
    na = len(O); r = rs(77)
    for a, cam, qs, e in (('rock_moss_set_01', 'rocha_musgo1', (0, 3, 4), 1), ('rock_moss_set_02', 'rocha_musgo2', (3, 5, 4), 1), ('namaqualand_boulder_03', 'rocha_deserto', (0,), 1), ('namaqualand_boulder_05', 'rocha_costa', (0,), 2.6), ('boulder_01', 'rocha_fragua', (0,), 1.8)):
        ms, _ = gltf(a)
        for i, k in enumerate(qs): m = assenta(ms[k][1], e, .08); a0 = reduz(m, 1500); T(f'{cam}_{i}', (veste(a0, cam, ao=.55), veste(reduz(m, 300), cam, ao=.55)))
    for a, n, ret, e, q in (('dead_tree_trunk_02', 'tronco', (0, 0, .5, 1), 1.3, 1500), ('tree_stump_01', 'toco', (.5, 0, .5, .5), 1.2, 900), ('root_cluster_01', 'raiz', (.5, .5, .5, .5), 1.25, 1500)): m = assenta(gltf(a)[0][0][1], e, .12); T(n, (veste(reduz(m, q), 'caidos', ret, .6), veste(reduz(m, 260), 'caidos', ret, .6)))
    fx = lambda m, h: (m.ex.__setitem__('flex', (np.clip(m.pos[:, 1] / h, 0, 1) * .5).astype(np.float32)), m)[1]; fc = lambda i: ((i % 4) * .25, (i // 4) * .25, .25, .25)
    ms, _ = gltf('fern_02')
    for i in (0, 1): m = ms[i][1]; m.pos = (m.pos * 1.9).astype(np.float32); T(f'samambaia{i}', (fx(veste(reduz(m, 760), 'plantas', (0, 0, .5, .5), .5, .9), .8), estrela('flores', fc(10 + i), .95 if i == 0 else .8, 1.75 if i == 0 else 1.55, 3, .0, r)))
    m = gltf('weed_plant_02')[0][0][1]; m.pos = (m.pos * 3.2).astype(np.float32); T('folhagem', (fx(veste(reduz(m, 700), 'plantas', (0, .5, .5, .5), .5, .9), .5), estrela('flores', fc(13), .55, .8, 3, .1, r)))
    T('urtiga', (estrela('flores', fc(12), .85, .85, 5, .18, r, raio=.16), estrela('flores', fc(12), .9, .9, 2, 0, r)))
    for i, (n, h) in enumerate((('arbusto', 1.75), ('arbusto_seco', 1.0), ('arbusto_cinza', 1.6), ('moita', 2.3))): t = (i % 2 * .5, i // 2 * .5, .5, .5); T(n, (Malha.junta([estrela('arbustos', t, h, h, 4, .05, r, raio=.12 * h, segs=2), estrela('arbustos', t, h * .72, h * .78, 6, .5, r, raio=.32 * h, segs=2)]), estrela('arbustos', t, h * 1.0, h * 1.25, 3, .03, r)))
    T('junco', (estrela('brejo', (.5, 0, .5, 1), 2.1, 1.05, 5, .08, r, raio=.3, flex=(0, 1)), estrela('brejo', (.5, 0, .5, 1), 2.1, 1.2, 2, 0, r, flex=(0, 1))))
    d = disco(r); fl = estrela('brejo', (0, .5, .25, .25), .42, .42, 3, 0, r, flex=(0, .05)); T('regia', (d, None)); T('lotus', (Malha.junta([d.move(e=.8), fl.move(t=np.array([.1, .02, .1]))]), None))
    # impostores
    tx = [Tex(f'{B}/{n}_c.png', None if OPACA[i] else (np.asarray(Image.open(f'{B}/{n}_n.png'))[..., 2]), (lambda a: np.dstack([a[..., 0], a[..., 1], (np.sqrt(np.clip(1 - (a[..., 0] / 127.5 - 1) ** 2 - (a[..., 1] / 127.5 - 1) ** 2, .04, 1)) * 127.5 + 127.5).astype(np.uint8)]))(np.asarray(Image.open(f'{B}/{n}_n.png')))) for i, n in enumerate(CAM)]
    J = {'camadas': [{'n': n, 'op': OPACA[i], 'rug': n in RUG} for i, n in enumerate(CAM)], 'arvores': na, 'mods': []}; IC, IN = [], []; T_ = 256
    for k, (n, v) in enumerate(O.items()):
        if k < na:
            m = v[0]; lo, hi = m.pos.min(0), m.pos.max(0); R = np.percentile(np.hypot(m.pos[:, 0], m.pos[:, 2]), 99.8) * 1.02; h = hi[1] * 1.01; lad = max(2 * R, h); C = np.zeros((T_ * 2, T_ * 4, 3)); Nn = np.zeros((T_ * 2, T_ * 4, 3))
            for q in range(8): c, a, no, z, _ = rasteriza(m, tx, (-lad / 2, lad / 2, 0, lad), T_, T_, 4, R=eul(.10) @ eul(0, -q * np.pi / 4)); a[:2] = 0; a[:, :2] = 0; a[:, -2:] = 0; s = np.s_[q // 4 * T_:(q // 4 + 1) * T_, q % 4 * T_:(q % 4 + 1) * T_]; C[s] = dilata(c, a); nn = dilata(no, a); Nn[s] = np.dstack([nn[..., 0] * .5 + .5, nn[..., 1] * .5 + .5, a])
            IC.append(C); IN.append(Nn); J['mods'].append({'n': n, 'imp': float(lad)})
        else: J['mods'].append({'n': n})
    np.save(SCR + '/imp.npy', np.concatenate(IC).astype(np.float16))
    ic, inn = np.concatenate(IC), np.concatenate(IN)
    for i in range(0, na, 9): im8(ic[i * 512:(i + 9) * 512]).save(f'{SAIDA}/imp_c{i // 9}.webp', quality=80, method=6); im8(inn[i * 512:(i + 9) * 512]).resize((512, len(ic[i * 512:(i + 9) * 512]) // 2), Image.LANCZOS).save(f'{SAIDA}/imp_n{i // 9}.webp', quality=86, method=6)
    w = np.hstack
    def ver(l): return np.concatenate([l[i:i + 6] if 0 else w(l[i:i + 6] + [np.ones((256, 256, 3)) * .65] * (6 - len(l[i:i + 6]))) for i in range(0, len(l), 6)])
    im8(ver([C[:256, :256] * N[:256, :256, 2:] + .65 * (1 - N[:256, :256, 2:]) for C, N in zip(IC, IN)])).save(SCR + '/imp.jpg')
    # binário
    out = bytearray()
    for j, v in zip(J['mods'], O.values()):
        j['lods'] = []
        for m in v:
            if m is None: continue
            e = float(np.abs(m.pos).max()); n = len(m.pos); cam = np.zeros(n, np.uint8); cam[m.idx.ravel()] = np.repeat(m.mat, 3); u8 = lambda x: (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8); assert n < 65536 and np.abs(m.uv).max() < 31.9, (j['n'], n, np.abs(m.uv).max())
            nn = m.nor / np.maximum(np.linalg.norm(m.nor, axis=1, keepdims=True), 1e-6); bl = [np.column_stack([np.round(m.pos / e * 32767), np.zeros(n)]).astype('<i2').tobytes(), np.column_stack([np.round(nn * 127), np.clip(m.ex['trans'], 0, 1) * 127]).astype('i1').tobytes(), np.round(m.uv * 1024).astype('<i2').tobytes(), np.column_stack([cam, u8(m.ex['flex']), u8(m.ex['fase']), u8(m.ex['ao'])]).tobytes(), m.idx.astype('<u2').tobytes()]
            j['lods'].append({'v': n, 'i': len(m.idx) * 3, 'e': e, 'o': len(out), 'h': float(m.pos[:, 1].max()), 'r': float(np.hypot(m.pos[:, 0], m.pos[:, 2]).max())}); [out.extend(b) for b in bl]; out.extend(b'\0' * (-len(out) % 4))
    open(f'{SAIDA}/flora.bin', 'wb').write(gzip.compress(bytes(out), 9)); json.dump(J, open(f'{SAIDA}/flora.json', 'w'), separators=(',', ':')); print('bin', len(out), os.path.getsize(f'{SAIDA}/flora.bin'))
def camadas():
    for i, n in enumerate(CAM):
        c = Image.open(f'{B}/{n}_c.png'); a = Image.open(f'{B}/{n}_n.png'); fino = n in ('casca_queimada', 'casca_palmeira', 'casca_betula', 'quiver', 'caidos')
        c.save(f'{SAIDA}/c{i:02d}.webp', quality=78 if OPACA[i] else 84, method=6); (a.resize((512, 512), Image.LANCZOS) if n in ('casca_queimada', 'casca_palmeira', 'casca_betula') else a).save(f'{SAIDA}/n{i:02d}.webp', quality=78 if OPACA[i] else 82, method=6)
def soltas(*ns):
    for n in ns: i = CAM.index(n); Image.open(f'{B}/{n}_c.png').save(f'{SAIDA}/c{i:02d}.webp', quality=78 if OPACA[i] else 84, method=6); Image.open(f'{B}/{n}_n.png').save(f'{SAIDA}/n{i:02d}.webp', quality=82, method=6)
if __name__ == '__main__':
    if sys.argv[1:2] == ['soltas']: soltas(*sys.argv[2:]); sys.exit()
    for f in sys.argv[1:] or ['modelos', 'camadas']: globals()[f]()
