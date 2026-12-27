# VORHAZ, o dragão do rei: obsidiana, brasa sob as escamas, asas de couro rasgado.
from feras_b_pecas import *
E = Escultura('vorhaz', .026); O = E.osso
O('raiz', None, (0, 2.30, -1.55)); O('coluna1', 'raiz', (0, 2.42, -.85)); O('coluna2', 'coluna1', (0, 2.46, -.05)); O('peito', 'coluna2', (0, 2.45, .70))
pc = [(0, 2.62, 1.45), (0, 2.90, 1.95), (0, 3.27, 2.32), (0, 3.66, 2.62), (0, 3.98, 2.98)]; pai = 'peito'
for i, p in enumerate(pc): O(f'pescoco{i + 1}', pai, p); pai = f'pescoco{i + 1}'
CB = v(0, 4.12, 3.36); O('cabeca', pai, CB); O('mandibula', 'cabeca', (0, 3.96, 3.46)); O('lingua1', 'mandibula', (0, 3.88, 3.85)); O('lingua2', 'lingua1', (0, 3.83, 4.2)); pai = 'raiz'
cz = [-2.35, -3.05, -3.75, -4.5, -5.25, -6.0, -6.8, -7.6, -8.4]; cy = [2.18, 2.0, 1.80, 1.60, 1.42, 1.28, 1.17, 1.10, 1.06]; cr = [.42, .34, .28, .235, .195, .155, .12, .085, .05]
for i in range(9): O(f'cauda{i + 1}', pai, (0, cy[i], cz[i])); pai = f'cauda{i + 1}'
O('braco_e', 'peito', (.50, 2.10, .95), 1); O('antebraco_e', 'braco_e', (.68, 1.32, .62), 1); O('mao_e', 'antebraco_e', (.70, .30, 1.02), 1); O('dedosF_e', 'mao_e', (.72, .13, 1.30), 1)
O('coxa_e', 'raiz', (.42, 2.05, -1.55), 1); O('perna_e', 'coxa_e', (.68, 1.36, -1.02), 1); O('tarso_e', 'perna_e', (.68, .72, -1.92), 1); O('pe_e', 'tarso_e', (.70, .22, -1.62), 1)
A0, A1, A2 = v(.42, 2.82, .72), v(1.75, 3.35, .05), v(3.35, 3.42, 1.05); O('asa1_e', 'peito', A0, 1); O('asa2_e', 'asa1_e', A1, 1); O('asa3_e', 'asa2_e', A2, 1)
PT = [v(8.6, 3.25, .55), v(7.9, 3.1, -1.75), v(6.2, 2.98, -3.3), v(4.0, 2.9, -3.75)]; MD = [A2 * .52 + p * .48 + v(0, .16, .16 - i * .05) for i, p in enumerate(PT)]
for i in range(4): O(f'ded{i + 1}a_e', 'asa3_e', A2 + (MD[i] - A2) * .03, 1); O(f'ded{i + 1}b_e', f'ded{i + 1}a_e', MD[i], 1)
OL = v(.235, 4.235, 3.80); pisca_ossos(E, 'cabeca', OL); O('coroa_e', 'cabeca', (.2, 4.28, 3.3), 1); O('espinhos1', 'peito', (0, 3.0, .6)); O('espinhos2', 'coluna1', (0, 2.95, -.9))
# tronco
E.loft('tronco', [('pescoco5', (0, 4.06, 3.28), .235, .21, .22), ('pescoco5', tuple(pc[4]), .225, .22, .24), ('pescoco4', tuple(pc[3]), .245, .25, .28), ('pescoco3', tuple(pc[2]), .285, .29, .33), ('pescoco2', tuple(pc[1]), .34, .34, .40), ('pescoco1', tuple(pc[0]), .43, .40, .50), ('peito', (0, 2.45, .75), .62, .50, .74), ('coluna2', (0, 2.45, -.05), .64, .47, .70), ('coluna1', (0, 2.42, -.85), .54, .43, .54), ('raiz', (0, 2.34, -1.6), .48, .42, .44)] + [(f'cauda{i + 1}', (0, cy[i], cz[i]), cr[i] * .93, cr[i], cr[i] * .92) for i in range(9)] + [('cauda9', (0, 1.05, -9.1), .012, .014, .012)], k=.12, e=2.15, sub=4)
el = lambda o, c, r, rot=(0, 0, 0), k=.14: E.ell(o, c, r, rot, k=k, m=1)
el('peito', (.42, 2.45, .82), (.26, .50, .44), (12, 0, -12)); el('peito', (.24, 1.92, 1.02), (.27, .26, .42)); el('peito', (.30, 2.86, .62), (.22, .22, .42)); el('raiz', (.33, 2.12, -1.58), (.27, .46, .50)); el('cauda1', (.20, 2.02, -2.45), (.20, .26, .62)); el('coluna2', (.45, 2.25, .1), (.20, .42, .55))
for i in range(5): el('coluna2', (.54, 2.15, .45 - i * .24), (.10, .42, .055), (-14, 0, 10), .07)   # costelas
E.cap('pescoco3', (.14, 3.0, 2.3), (.15, 3.9, 3.05), .10, .09, k=.12, m=1); E.cap('pescoco1', (.18, 2.4, 1.5), (.16, 3.1, 2.35), .14, .10, k=.13, m=1)
E.cap('braco_e', (.50, 2.12, .95), (.68, 1.36, .62), .27, .175, k=.16, m=1); el('braco_e', (.60, 1.78, .92), (.16, .32, .17), (-18, 0, 8)); el('braco_e', (.60, 1.72, .60), (.16, .36, .17), (20, 0, 8)); el('antebraco_e', (.68, 1.33, .60), (.165, .165, .17), k=.07)
E.cap('antebraco_e', (.68, 1.28, .66), (.70, .34, 1.0), .165, .105, k=.1, m=1); el('antebraco_e', (.70, 1.0, .82), (.15, .32, .155), (-22, 0, 0)); el('mao_e', (.71, .20, 1.08), (.19, .12, .21), (10, 0, 0), .09)
E.cap('coxa_e', (.44, 2.02, -1.52), (.68, 1.40, -1.04), .36, .20, k=.18, m=1); el('coxa_e', (.60, 1.72, -1.45), (.20, .42, .34), (-30, 0, 10)); el('perna_e', (.68, 1.37, -1.02), (.18, .18, .18), k=.08)
E.cap('perna_e', (.68, 1.32, -1.08), (.68, .76, -1.88), .185, .10, k=.1, m=1); el('perna_e', (.68, 1.12, -1.42), (.16, .34, .19), (52, 0, 0)); el('tarso_e', (.68, .74, -1.94), (.105, .12, .12), k=.05)
E.cap('tarso_e', (.68, .72, -1.90), (.70, .25, -1.62), .105, .115, k=.07, m=1); el('pe_e', (.70, .17, -1.50), (.21, .12, .25), (6, 0, 0), .09)
gar = []
for o, op, bx, bz, L0 in (('dedosF_e', 'mao_e', .71, 1.14, 1.), ('pe_e', 'pe_e', .70, -1.44, 1.12)):
    for a, c in ((-30, .40), (-6, .47), (18, .45), (50, .34)):
        r = math.radians(a); d = v(math.sin(r), 0, math.cos(r)); b = v(bx, .15, bz) + d * .1; p1 = b + d * c * L0 * .5 + v(0, .07, 0); p2 = b + d * c * L0 + v(0, -.055, 0); oo = o if a != 50 else op; E.cap(oo, b, p1, .088, .078, k=.06, m=1); E.cap(oo, p1, p2, .078, .064, k=.03, m=1); gar.append((oo, p2 + v(0, .01, 0), nz(d + v(0, -.15, 0))))
    b = v(bx - .02, .16, bz - .18); E.cap(op, b, b + v(-.05, -.05, -.2), .07, .055, k=.05, m=1); gar.append((op, b + v(-.05, -.05, -.2), nz((-.2, -.2, -1))))
E.cap('asa1_e', A0 - v(.1, .1, 0), A1, .23, .125, k=.16, m=1); el('asa1_e', A0 * .62 + A1 * .38 + v(0, .03, 0), (.42, .16, .17), (0, 24, 20), .1); el('asa2_e', A1, (.14, .14, .14), k=.05); E.cap('asa2_e', A1, A2, .125, .085, k=.08, m=1); el('asa2_e', A1 * .7 + A2 * .3, (.42, .125, .13), (0, -32, 2), .08); el('asa3_e', A2, (.15, .12, .13), k=.05)
# cabeça
boca_repty(E, 'cabeca', 'mandibula', [(4.10, 3.24, .23, .17, .14), (4.14, 3.42, .30, .20, .13), (4.17, 3.66, .295, .19, .115), (4.135, 3.95, .215, .145, .09), (4.09, 4.28, .165, .115, .08), (4.055, 4.52, .15, .115, .075), (4.04, 4.66, .095, .075, .05)], [(3.95, 3.36, .22, .10, .13), (3.90, 3.58, .26, .08, .12), (3.83, 3.88, .19, .055, .095), (3.765, 4.20, .145, .05, .08), (3.72, 4.47, .125, .05, .085), (3.71, 4.58, .075, .035, .05)], [(4.0, 3.45, .13, .05, .12), (4.03, 3.70, .20, .07, .12), (4.03, 3.98, .15, .06, .12), (4.0, 4.30, .115, .05, .12), (3.98, 4.50, .09, .035, .1)], [(3.99, 3.50, .14, .12, .05), (3.95, 3.72, .18, .14, .06), (3.875, 3.98, .125, .13, .05), (3.81, 4.25, .095, .12, .04), (3.77, 4.44, .07, .1, .025)], ks=.1, kj=.07, kb=.022)
hc = lambda c, r, rot=(0, 0, 0), k=.07, mat='cabeca', o='cabeca': E.ell(o, c, r, rot, k=k, m=1, mat=mat)
hc((.235, 4.02, 3.45), (.12, .17, .22), k=.1, o='mandibula'); hc((.19, 4.335, 3.78), (.10, .055, .24), (12, -14, -22), .05); hc((.095, 4.25, 4.12), (.055, .05, .30), (13, 4, 0), .06); hc((.10, 4.17, 4.50), (.065, .055, .09), k=.05); hc((.225, 4.13, 3.98), (.05, .05, .2), (6, -14, 0), .05); hc((.125, 4.185, 4.565), (.028, .022, .05), (0, 35, 0), .02, 'narina')
E.P[-1][1] = E.P[-2][1] = -1; hc((.262, 4.225, 3.80), (.075, .062, .09), k=.04); E.P[-1][1] = E.P[-2][1] = -1
hc(OL, .078, k=.03, mat='palpebra'); hc(OL + v(.062, .0, .014), (.07, .034, .066), (0, 0, -16), .016, 'palpebra'); E.P[-1][1] = E.P[-2][1] = -1
E.fechar(); E.foco = lambda V: ss(3.2, 3.5, V[:, 2]) * (V[:, 1] > 3.4) * .93 + .5 * (V[:, 1] < .35) + .25 * (np.abs(V[:, 0]) > .5); E.densidade = lambda V: np.where((V[:, 2] > 3.3) & (V[:, 1] > 3.4), 2.4, np.where(V[:, 2] < -5, .9, 1.0))
E.olho('cabeca', OL, .068, (.90, .08, .38), 1); palpebra(E, 'palpebra_e', OL, .072, (.90, .08, .38))
for o, p, d in gar: garra(E, o, p, d, .24, .052, 1, lados=6, an=4)
E.malhar(15200)
dentes_boca(E, 'cabeca', 'mandibula', 3.80, 4.56, 11, .115, .025, .84, lambda t: .75 + .9 * t ** 2); lingua(E, ['mandibula', 'lingua1', 'lingua2'], [(0, 3.875, 3.66), (0, 3.865, 3.9), (0, 3.83, 4.12), (0, 3.80, 4.36)], .095, .035)
for x, z in ((.9, 3.74), (-.9, 3.80), (.86, 4.0)): w = np.interp(z, [3.66, 3.95], [.25, .18]) * x; saliva(E, E.raio((w, 3.985, z), (0, 1, 0), .4), 'cabeca', E.raio((w * .9, 3.985, z), (0, -1, 0), .4), 'mandibula', .005)
def ch(o, p0, pts, r, n, lados=8, an=9, tipo='chifre', achat=1.): p0 = v(*p0); E.chifre(o, [p0] + [p0 + v(*q) for q in pts], r, lados=lados, an=an, m=1, tipo=tipo, proto=n, achat=achat)
ch('coroa_e', (.17, 4.24, 3.38), [(.12, .16, -.35), (.26, .26, -.85), (.32, .52, -1.40), (.24, .86, -1.72)], [.10, .092, .072, .045, 0], 'c0', 9, 12); ch('coroa_e', (.25, 4.12, 3.36), [(.18, .03, -.25), (.36, .02, -.58), (.42, .14, -.88)], [.062, .055, .035, 0], 'c1', 7, 8); ch('coroa_e', (.26, 3.98, 3.36), [(.15, -.08, -.18), (.26, -.12, -.42), (.28, -.06, -.62)], [.05, .042, .026, 0], 'c2', 6, 6); ch('mandibula', (.18, 3.86, 3.52), [(.08, -.10, -.10), (.13, -.2, -.26)], [.035, .026, 0], 'c3', 5, 4)
for i, (x, y, z, L) in enumerate([(.21, 4.36, 3.62, .11), (.225, 4.365, 3.75, .14), (.21, 4.345, 3.90, .10), (.10, 4.285, 4.16, .06), (.095, 4.255, 4.30, .05)]): ch('cabeca', (x, y - .03, z), [(.02, L * .5, -.03), (.04, L, -.11)], L * .27, f'b{i}', 5, 3)
el_ = [q[1] for q in [(0, (0, 4.27, 3.28))] + [(0, (0, p[1] + .22, p[2])) for p in pc[::-1]]]; g = np.random.default_rng(2); lin = E.lofts['tronco']; BB = E.BA[lin[0]:lin[1]]; Ls = BB[:, 13]
for i, s_ in enumerate(np.linspace(.25, lin[2] - .35, 46)):   # crista
    j = min(np.searchsorted(Ls, s_), len(BB) - 1); c = BB[j, :3]; up = BB[j, 6:9]; tan = nz(BB[min(j + 1, len(BB) - 1), :3] - BB[j - 1, :3]); p = E.raio(c + up * 1.2, -up, 1.6); nomes = E.po[0]; o = nomes[int(np.clip(round(BB[j, 15]), 0, len(nomes) - 1))]; o = 'espinhos1' if o == 'peito' else 'espinhos2' if o == 'coluna1' else o; q = s_ / lin[2]; h = (.13 + .26 * math.sin(math.pi * np.clip(q * 1.15, 0, 1)) ** .7) * g.uniform(.8, 1.15); d = nz(up + tan * .7); E.chifre(o, [p - d * .07, p + d * h * .5, p + d * h * .85 + tan * h * .15, p + d * h + tan * h * .4], [h * .34, h * .33, h * .18, 0], lados=6, an=4, achat=.34, tipo='lasca', proto=f'l{i % 7}', cima=(1, 0, 0))
for i, (x, y, z, L) in enumerate([(.76, 1.36, .45, .30), (.80, 1.42, -.95, .28)]): p = E.projetar(v(x, y, z)[None], 6, .2)[0]; n = E.g(p[None])[0]; ch(['antebraco_e', 'perna_e'][i], p - n * .06, [tuple(n * L * .6 + v(0, 0, -.04)), tuple(n * L + v(0, .05, -.2 * L / .3))], L * .27, f'o{i}', 6, 4, 'lasca')
ch('asa3_e', A2 + v(.02, .02, .06), [(-.05, .10, .22), (-.02, .06, .46), (.03, -.08, .60)], [.06, .055, .035, 0], 'pol', 6, 6, 'garra')
# dedos e membrana
nO = len(E.ossos); W1 = lambda *q: np.sum([np.eye(nO)[E.oi[o]] * w for o, w in q], 0); nu, nw = 9, 6
def dedo(i, u): a, b, c = A2, MD[i], PT[i]; t = u * 2; q = (1 - u) ** 2 * a + 2 * u * (1 - u) * (2 * b - (a + c) / 2) + u * u * c; w = ss(.38, .62, u); return q, [(f'ded{i + 1}a_e', 1 - w), (f'ded{i + 1}b_e', w)]
for i in range(4): E.chifre('asa3_e', [dedo(i, u)[0] for u in (0, .25, .5, .75, 1)], [.075, .058, .048, .036, .010], lados=6, an=9, tipo='osso', m=1, proto=f'd{i}', pesos_ossos=[f'ded{i + 1}a_e', f'ded{i + 1}b_e'], ponta=1)
flanco = [(A1 + v(-.05, -.06, -.05), [('asa1_e', .5), ('asa2_e', .5)]), (v(1.15, 2.92, -.12), [('asa1_e', .8), ('peito', .2)]), (v(.62, 2.62, -.30), [('coluna2', .9), ('asa1_e', .1)]), (v(.55, 2.50, -.85), [('coluna1', 1.)]), (v(.47, 2.42, -1.55), [('raiz', 1.)]), (v(.40, 2.28, -2.15), [('raiz', .6), ('cauda1', .4)])]
def ponto_flanco(u): z = u * (len(flanco) - 1); k = min(int(z), len(flanco) - 2); f = z - k; return flanco[k][0] * (1 - f) + flanco[k + 1][0] * f, W1(*flanco[k][1]) * (1 - f) + W1(*flanco[k + 1][1]) * f
def painel(fa, fb, nome, rec, nw=nw, nu=nu, sag=.2, cor_=(1, 1, 1)):
    G = np.zeros((nu, nw, 3)); W = np.zeros((nu, nw, nO)); S = np.zeros((nu, nw, 2))
    for a in range(nu):
        for b in range(nw):
            w = b / (nw - 1); u = a / (nu - 1); uu = u * (1 - rec * math.sin(math.pi * w) ** .8); pa, wa = fa(uu); pb, wb = fb(uu); wa = wa if isinstance(wa, np.ndarray) else W1(*wa); wb = wb if isinstance(wb, np.ndarray) else W1(*wb); G[a, b] = pa * (1 - w) + pb * w + v(0, -sag * math.sin(math.pi * w) * u, 0); W[a, b] = wa * (1 - w) + wb * w; S[a, b] = u, w
    for e in (1, -1):
        g_ = G * [e, 1, 1]; w_ = W.copy()
        if e < 0:
            for n_, i in E.oi.items():
                if n_.endswith('_e'): w_[..., i] = 0; w_[..., E.oi[n_[:-2] + '_d']] = W[..., i]
        E.grade('membrana', g_, w_, S=S, transl=.95, dupla=True, proto=nome, esp=.004, cor=cor_)
for i in range(3): painel(lambda u, i=i: dedo(i, u), lambda u, i=i: dedo(i + 1, u), f'm{i}', .16)
def braco(u): return (A2 * (1 - u) + A1 * u, [('asa2_e', 1.)])
def borda4(u): return dedo(3, u)
# painel do corpo: entre o quinto dedo e o flanco; passa pelo antebraço
def painel_corpo():
    n1, n2 = 9, 9; G = np.zeros((n1, n2, 3)); W = np.zeros((n1, n2, nO)); S = np.zeros((n1, n2, 2))
    for a in range(n1):
        for b in range(n2):
            u = a / (n1 - 1); w = b / (n2 - 1); uu = u * (1 - .20 * math.sin(math.pi * w) ** .8); pd, wd = dedo(3, uu); pf, wf = ponto_flanco(uu); topo = A2 * (1 - w) + (A1 + v(-.05, -.06, -.05)) * w; lin_ = A2 * (1 - w) + flanco[0][0] * w; base = pd * (1 - w) + pf * w; p = base + (topo - lin_) * (1 - u) + v(0, -.35 * math.sin(math.pi * w) * u, 0); G[a, b] = p; wt = W1(('asa2_e', 1.)); m_ = (W1(*wd) * (1 - w) + wf * w); k = (1 - u) ** 2 * math.sin(math.pi * w) ** .5; W[a, b] = m_ * (1 - k) + wt * k; S[a, b] = u, w
    for e in (1, -1):
        w_ = W.copy()
        if e < 0:
            for n_, i in E.oi.items():
                if n_.endswith('_e'): w_[..., i] = 0; w_[..., E.oi[n_[:-2] + '_d']] = W[..., i]
        E.grade('membrana', G * [e, 1, 1], w_, S=S, transl=.95, dupla=True, proto='mc', esp=.004)
painel_corpo()
painel(lambda u: (A1 * (1 - u) + A0 * u + v(0, .02, .03), [('asa1_e', 1.)]), lambda u: (A1 * (1 - u) + (A2 + v(-.1, .02, .1)) * u, [('asa2_e', 1.)]), 'pro', .45, 5, 5, .05)
E.dens_partes = dict(olho=2.4, dente=1.2, garra=1.0, lingua=1.2, saliva=.4, membrana=.62, osso=.6, lasca=.8, chifre=1., palpebra=1.2)
V, N = densos(E, 330000); tr = lambda p: E.coord('tronco', p)
def tam(p):
    c = tr(p); t = np.where(n_y(p) > .2, .105, .088); t = np.where((np.abs(p[:, 0]) > .62) | (p[:, 1] < 1.5) & (p[:, 2] > -2.2), .066, t); t = np.where((p[:, 2] > 1.6) & (p[:, 1] > 2.4), .072, t); t = np.where(p[:, 2] < -5, .07, t); cab = (p[:, 2] > 3.25) & (p[:, 1] > 3.5); t = np.where(cab, .050, t); t = np.where(cab & (p[:, 2] > 3.95), .036, t); d = np.linalg.norm(np.abs(p) - OL, axis=1); return np.where(d < .15, .022, t) * np.where(p[:, 1] < .4, .8, 1)
_T = cKDTree(V); n_y = lambda p: N[_T.query(p)[1], 1]
def fluxo(p, n): j = np.argmin(((p[:, None, ::4] - BB[None, ::3, :3][..., ::4]) ** 2).sum(2), 1) if False else cKDTree(BB[:, :3]).query(p)[1]; T = nz(np.gradient(BB[:, :3], axis=0))[j]; m = (np.abs(p[:, 0]) > .6) | (p[:, 1] < 1.5) & (p[:, 2] > -2.2); T = T.copy(); T[m] = [0, -1, 0]; a = np.abs(p[:, 0]) > .95; T[a] = np.stack([np.sign(p[a, 0]), 0 * p[a, 0], 0 * p[a, 0]], 1); return T
S = Escamas(V, N, tam, fluxo, 1.4, 2); print(' escamas', S.n)
def fv(p, n, ms): c = tr(p); f1 = ss(-.5, -.8, c[:, 2] / np.maximum(np.sqrt(c[:, 1] ** 2 + c[:, 2] ** 2), .3)); return f1 * (np.abs(p[:, 0]) < .42) * (p[:, 2] < 3.25) * ss(1.25, 1.05, np.abs(np.hypot(c[:, 1], c[:, 2]))) * (1 - ms.get('cabeca', 0))
placa = lambda p: tr(p)[:, 0] / .125
def brasa(p, n, ms): g_ = fbm(p, .9, 3, 41); garg = np.exp(-((p[:, 2] - 1.9) / 1.0) ** 2) * (p[:, 1] < 3.6); return np.clip((garg * .95 + .55 * ss(.5, 0, np.abs(p[:, 2] - .2)) * (np.abs(p[:, 0]) > .3) * (p[:, 1] < 2.6)) * ss(.55, -.5, n[:, 1]) * (.75 + g_) + .3 * ss(.15, .5, g_) * ss(.9, .2, n[:, 1]) * (p[:, 2] < 3.3), 0, 1)
def racha(p, n, ms): return ss(.12, .5, fbm(p, .7, 3, 77)) * (p[:, 2] < 3.2) * .9
def mancha(p, n, ms, g1, g2): return cor('#4a1210'), ss(-.1, .55, g2 + .35 * g1 - n[:, 1] * .3) * .65
def cinza(p, n, ms, g1, g2, vale): return cor('#7d746b'), (ss(.35, .95, n[:, 1]) * ss(-.1, .5, g2) * .30 + vale * .12)
pele = PeleEscama(S, 3., '#17181b', '#2a1716', '#5d3a28', '#8b8078', '#7a1f1a', alt=.18, sobre=.65, quilha=.35, fventre=fv, placa=placa, brasa=brasa, racha=racha, asp=.50, mancha=mancha, sujo=cinza)
def pt_membrana(s, t, p, rnd):
    q = np.stack([s * 6, t * 3, 0 * s + rnd * 3], 1); d = q + .35 * np.stack([fbm(q, 1.1, 3, 5), fbm(q, 1.1, 3, 6), 0 * s], 1); _, b1, _ = celula(d * [1, 1, 0] + [0, 0, .5], 1.1, 3, .9); _, b2, _ = celula(d * [1, 1, 0] + [0, 0, .5], 3.6, 5, .9); v1 = np.exp(-(b1 / .045) ** 2); v2 = np.exp(-(b2 / .07) ** 2) * .5; ve = np.maximum(v1, v2); g_ = fbm(p, 1.4, 4, 9); g2 = fbm(p, 9, 4, 10); rug = np.sin((t + .06 * g_) * 60) * ss(.35, 0, s) + fbm(np.stack([s * 3, t * 34, 0 * s], 1), 1, 3, 4)
    k = mix(cor('#3a1512'), cor('#6e2c1a'), np.clip(.4 + g_ * .8 + s * .2, 0, 1)); k = mix(k, cor('#1c0a0a'), np.clip(ve * .8 + ss(.25, 0, s) * .6, 0, 1)) * (.85 + .3 * g2)[:, None]; borda = s + .05 * g2 + .11 * np.abs(fbm(np.stack([t * 9, 0 * t, rnd * 5 + 0 * t], 1), 1, 3, 11)); al = np.where(borda > 1.0, 0., 1.); f, _, idc = celula(np.stack([s * 3.2, t * 2.6, 0 * s + rnd * 4 + .5], 1), 1.6, 21, 1.); al = np.where((idc > .90) & (f < .16 + .07 * g2) & (s > .35), 0., al); return k, .55 + .15 * g2 - .1 * ve, ve * .30 * ss(.02, .3, s), (ve * .012 + rug * .006 + g2 * .003), al
pecas = dict(olho=pt_olho('#ffd23a', '#c03004', .9, .12), dente=pt_dente('#d8c49a', '#4a2f1c'), garra=pt_garra('#0d0b0b', '#4c4038', .006), chifre=pt_chifre('#120f0f', '#6f6256', 15, .012, .46, 0, .6), lasca=pt_escama_placa('#57504b', '#121113', .014, .5, .5, .4), osso=pt_escama_placa('#2b1a18', '#151213', .01, .5, 0, .5), lingua=pt_carne('#7a1d20', .004, .2, 20), saliva=pt_saliva(), palpebra=pt_escama_placa('#2a1a18', '#141213', .003, .5, 0, .15), membrana=pt_membrana)
E.montar(2048, 3); E.assar(pele, pecas, .8, 14)
E.meta = dict(olho=OL.tolist(), boca=[0, 3.96, 4.05], altura=4.6, raio=1.9, alcance=13.); E.gravar(q_cor=76, q_nor=78, orm=1024)
