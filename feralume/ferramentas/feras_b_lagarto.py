# CINZARGO, lagarto de lava das Brasas: monitor pesado, casco de basalto rachado com brasa por baixo.
from feras_b_pecas import *
E = Escultura('lagarto_lava', .009); O = E.osso
O('raiz', None, (0, .47, -.38)); O('coluna1', 'raiz', (0, .50, -.10)); O('peito', 'coluna1', (0, .50, .22)); O('pescoco1', 'peito', (0, .53, .50)); O('pescoco2', 'pescoco1', (0, .58, .68)); O('cabeca', 'pescoco2', (0, .62, .84)); O('mandibula', 'cabeca', (0, .565, .90)); O('lingua1', 'mandibula', (0, .535, 1.0)); O('lingua2', 'lingua1', (0, .525, 1.12))
cz = [-.38, -.62, -.86, -1.10, -1.35, -1.60, -1.86, -2.12]; cy = [.47, .44, .385, .325, .265, .215, .175, .15]
pai = 'raiz'
for i in range(1, 8): O(f'cauda{i}', pai, (0, cy[i], cz[i])); pai = f'cauda{i}'
O('braco_e', 'peito', (.17, .45, .30), 1); O('antebraco_e', 'braco_e', (.44, .43, .24), 1); O('mao_e', 'antebraco_e', (.47, .10, .36), 1); O('dedosF_e', 'mao_e', (.49, .045, .47), 1)
O('coxa_e', 'raiz', (.14, .43, -.40), 1); O('perna_e', 'coxa_e', (.43, .43, -.26), 1); O('pe_e', 'perna_e', (.45, .11, -.44), 1); O('dedosT_e', 'pe_e', (.48, .045, -.33), 1)
OL = v(.118, .672, 1.055); O('palpebra_e', 'cabeca', OL, 1); O('espinhos1', 'peito', (0, .64, .25)); O('espinhos2', 'coluna1', (0, .66, -.08)); O('espinhos3', 'raiz', (0, .62, -.40)); O('coroa_e', 'cabeca', (.12, .68, .86), 1)
# --- tronco: peito fundo, barriga larga, quadril; cauda musculosa na base
E.loft('tronco', [('pescoco2', (0, .60, .78), .125, .085, .10), ('pescoco1', (0, .565, .60), .15, .10, .125), ('peito', (0, .52, .34), .20, .135, .165), ('peito', (0, .50, .10), .235, .15, .175), ('coluna1', (0, .495, -.14), .24, .15, .175), ('raiz', (0, .485, -.36), .19, .135, .14), ('cauda1', (0, cy[1], cz[1]), .135, .125, .11), ('cauda2', (0, cy[2], cz[2]), .10, .105, .085), ('cauda3', (0, cy[3], cz[3]), .078, .09, .066), ('cauda4', (0, cy[4], cz[4]), .06, .074, .052), ('cauda5', (0, cy[5], cz[5]), .045, .058, .04), ('cauda6', (0, cy[6], cz[6]), .032, .042, .03), ('cauda7', (0, cy[7], cz[7]), .02, .026, .02), ('cauda7', (0, .135, -2.36), .009, .012, .01)], cima=(0, 1, 0), k=.05, e=2.25, mat='corpo')
E.ell('peito', (.135, .53, .27), (.085, .12, .15), (0, 0, -20), k=.06, m=1)          # escápula
E.ell('peito', (.09, .39, .33), (.09, .07, .14), k=.06, m=1)                         # peitoral
E.ell('raiz', (.12, .48, -.40), (.10, .11, .15), k=.06, m=1)                         # glúteo
E.ell('cauda1', (.07, .42, -.62), (.055, .075, .20), k=.05, m=1)                     # caudofemoral
E.ell('pescoco1', (.09, .50, .62), (.055, .06, .15), k=.05, m=1)                     # papada lateral
# --- patas dianteiras (cotovelo para fora) e traseiras
E.cap('braco_e', (.16, .46, .30), (.42, .445, .24), .095, .068, k=.07, m=1); E.ell('braco_e', (.30, .47, .285), (.12, .062, .062), (0, 12, -4), k=.05, m=1)
E.ell('antebraco_e', (.445, .435, .235), (.062, .062, .062), k=.03, m=1)
E.cap('antebraco_e', (.44, .42, .245), (.468, .125, .345), .066, .042, k=.04, m=1); E.ell('antebraco_e', (.462, .33, .285), (.056, .11, .058), (-18, 0, 5), k=.05, m=1)
E.ell('mao_e', (.475, .075, .385), (.068, .042, .075), (12, 0, 0), k=.035, m=1)
E.cap('coxa_e', (.13, .45, -.40), (.41, .44, -.27), .125, .075, k=.08, m=1); E.ell('coxa_e', (.27, .45, -.30), (.13, .078, .08), (0, -25, 0), k=.05, m=1)
E.ell('perna_e', (.43, .43, -.265), (.068, .066, .07), k=.03, m=1)
E.cap('perna_e', (.43, .42, -.28), (.452, .13, -.425), .072, .044, k=.045, m=1); E.ell('perna_e', (.445, .32, -.37), (.055, .12, .06), (26, 0, 0), k=.05, m=1)
E.ell('pe_e', (.465, .075, -.40), (.07, .042, .09), (6, 0, 0), k=.035, m=1)
gar = []
for o, dd, bx, bz, L0 in (('F', 'mao_e', .478, .40, 1.), ('T', 'pe_e', .468, -.37, 1.12)):
    for i, (a, c) in enumerate([(-38, .115), (-14, .15), (8, .16), (30, .145), (62, .10)]):
        r = math.radians(a); d = v(math.sin(r), 0, math.cos(r)); b = v(bx, .062, bz) + d * .035; p1 = b + d * c * L0 * .5 + v(0, .022, 0); p2 = b + d * c * L0 + v(0, -.028, 0)
        E.cap(f'dedos{o}_e' if i < 4 else dd, b, p1, .027, .024, k=.02, m=1); E.cap(f'dedos{o}_e' if i < 4 else dd, p1, p2, .024, .019, k=.012, m=1); gar.append((f'dedos{o}_e' if i < 4 else dd, p2 + v(0, .004, 0), nz(d + v(0, -.12, 0))))
# --- cabeça: crânio largo e chato, focinho quadrado, arcada pesada; mandíbula aberta 12 graus no repouso
E.loft('cranio', [('cabeca', (0, .625, .78), .115, .075, .06), ('cabeca', (0, .642, .90), .155, .075, .055), ('cabeca', (0, .645, 1.00), .148, .072, .045), ('cabeca', (0, .628, 1.12), .108, .058, .036), ('cabeca', (0, .612, 1.24), .088, .05, .032), ('cabeca', (0, .60, 1.33), .07, .042, .028), ('cabeca', (0, .597, 1.365), .045, .028, .02)], k=.04, e=2.7, tampa=.7, mat='cabeca')
E.loft('queixo', [('mandibula', (0, .56, .86), .12, .04, .05), ('mandibula', (0, .535, .96), .14, .03, .05), ('mandibula', (0, .508, 1.08), .108, .022, .04), ('mandibula', (0, .484, 1.20), .083, .02, .033), ('mandibula', (0, .466, 1.30), .062, .018, .028), ('mandibula', (0, .46, 1.335), .038, .014, .02)], k=.028, e=2.7, tampa=.7, mat='cabeca')
E.ell('mandibula', (.105, .555, .90), (.055, .06, .09), k=.05, m=1, mat='cabeca')        # masseter
E.ell('cabeca', (.095, .70, 1.03), (.05, .024, .085), (10, -14, -18), k=.03, m=1, mat='cabeca') # arcada
E.ell('cabeca', (.055, .668, 1.20), (.03, .02, .10), (12, 0, 0), k=.03, m=1, mat='cabeca')
E.ell('cabeca', (.045, .645, 1.32), (.026, .018, .03), k=.02, m=1, mat='cabeca')           # narina (monte)
E.ell('cabeca', (.052, .652, 1.345), (.012, .010, .018), (0, 40, 0), k=.01, op=-1, m=1, mat='boca')
E.ell('cabeca', (.128, .667, 1.052), (.032, .027, .036), k=.018, op=-1, m=1, mat='cabeca')  # órbita
E.ell('cabeca', OL, .0335, k=.012, m=1, mat='palpebra'); E.ell('cabeca', OL + v(.026, .000, .006), (.03, .0155, .029), (0, 0, -14), k=.007, op=-1, m=1, mat='palpebra')
E.loft('palato', [('cabeca', (0, .585, .90), .07, .02, .05), ('cabeca', (0, .592, 1.02), .10, .028, .05), ('cabeca', (0, .585, 1.16), .076, .025, .05), ('cabeca', (0, .572, 1.30), .05, .018, .05), ('cabeca', (0, .57, 1.33), .03, .012, .04)], k=.008, op=-1, e=2.6, tampa=.4, mat='boca')
E.loft('assoalho', [('mandibula', (0, .57, .92), .075, .05, .02), ('mandibula', (0, .553, 1.0), .098, .06, .026), ('mandibula', (0, .523, 1.12), .074, .05, .022), ('mandibula', (0, .50, 1.24), .052, .05, .016), ('mandibula', (0, .492, 1.29), .03, .04, .01)], k=.008, op=-1, e=2.6, tampa=.4, mat='boca')
E.ell('peito', (0, .395, .42), (.12, .05, .16), k=.07); E.fechar()
E.foco = lambda V: ss(.70, .88, V[:, 2]) * .93 + .55 * ((np.abs(V[:, 0]) > .40) & (V[:, 1] < .16))
E.densidade = lambda V: np.where(V[:, 2] > .80, 1.9, np.where(V[:, 2] < -1.0, .9, 1.0))
# --- peças
E.olho('cabeca', OL, .0295, (.93, .06, .30), 1); palpebra(E, 'palpebra_e', OL, .0315, (.93, .06, .30))
for i, (o, p, d) in enumerate(gar): garra(E, o, p, d, .062, .0125, 1, lados=5, an=4)
D = []
for lado in (1, -1):
    for i, z in enumerate(np.linspace(1.03, 1.32, 11)):   # de cima
        x = np.interp(z, [1.0, 1.12, 1.24, 1.33, 1.365], [.122, .094, .076, .056, .018]) * lado; p = E.raio((x, .55 + (z < 1.1) * .004, z), (0, 1, 0), .2); D.append(('cabeca', p, (lado * .12, -1, .02), [.034, .026, .040, .024, .034][i % 5] * (1.1 if z > 1.15 else .75), .0085, (0, 0, -1)))
    for i, z in enumerate(np.linspace(1.03, 1.30, 9)):
        x = np.interp(z, [.96, 1.08, 1.20, 1.30, 1.335], [.122, .092, .068, .048, .018]) * lado; p = E.raio((x, .585, z), (0, -1, 0), .2); D.append(('mandibula', p, (lado * .1, 1, .05), [.026, .036, .022, .032, .025][i % 5] * (1.1 if z > 1.12 else .8), .008, (0, 0, -1)))
dentes(E, D, lados=5, an=3)
lingua(E, ['mandibula', 'lingua1', 'lingua2'], [(0, .528, .97), (0, .527, 1.06), (0, .517, 1.15), (0, .507, 1.235)], .036, .014)
for x, z in ((.112, 1.0), (-.105, 1.02), (.09, 1.12)): saliva(E, E.raio((x * .88, .56, z), (0, 1, 0), .2), 'cabeca', E.raio((x * .88, .575, z), (0, -1, 0), .2), 'mandibula', .0018)
g = np.random.default_rng(4)
for i, z in enumerate(np.linspace(.60, -1.75, 27)):        # crista dupla de lascas de basalto
    q = math.sin(math.pi * np.clip((z + 2.0) / 2.75, 0, 1)) ** .8; h = (.05 + .115 * q) * g.uniform(.8, 1.15); x0 = .052 * q + .006
    o = 'espinhos1' if .05 < z < .45 else 'pescoco1' if z >= .45 else 'espinhos2' if z > -.25 else 'espinhos3' if z > -.5 else f'cauda{int(np.argmin(np.abs(np.array(cz) - z - .1)))}' if z > -2 else 'cauda7'
    if o == 'cauda0': o = 'espinhos3'
    for l in ((1, -1) if z > -1.2 else (1,)):
        x = (x0 if z > -1.2 else 0) * l; p = E.raio((x, 1.1, z), (0, -1, 0), 1.2); d = nz(v(l * .28 if z > -1.2 else 0, 1, -.55)); E.chifre(o, [p - d * .03, p + d * h * .5, p + d * h * .85 + v(0, 0, -h * .2), p + d * h + v(0, 0, -h * .5)], [h * .30, h * .30, h * .17, 0], lados=6, an=4, achat=.5, tipo='lasca', proto=f'lasca{i % 6}', cima=(1, 0, 0))
for i, (p0, d, L, r) in enumerate([((.135, .672, .86), (.75, .35, -1), .20, .026), ((.150, .62, .86), (1, 0, -.8), .15, .022), ((.135, .565, .85), (.9, -.35, -.8), .11, .018), ((.075, .705, .86), (.4, .75, -1), .13, .02)]): d = nz(d); p0 = v(*p0); E.chifre('coroa_e', [p0 - d * .04, p0 + d * L * .4, p0 + d * L * .8 + v(0, .012, 0), p0 + d * L + v(0, .04, .0)], r, lados=7, an=6, m=1, proto=f'coroa{i}', cima=(0, 1, 0))
for i, (x, y, z, L) in enumerate([(.10, .718, .985, .045), (.112, .712, 1.02, .052), (.112, .704, 1.06, .04)]): E.chifre('cabeca', [(x, y - .012, z), (x + .008, y + L * .4, z - .01), (x + .014, y + L, z - .035)], .011, lados=5, an=3, m=1, proto=f'cr{i}', cima=(1, 0, 0))
E.dens_partes = dict(olho=2.6, dente=1.5, garra=1.2, lingua=1.2, saliva=.4, lasca=1., chifre=1.2, palpebra=1.2)
E.malhar(8800)
# --- superfície
V, N = densos(E); tr = lambda p: E.coord('tronco', p)
def tam(p):
    c = tr(p); t = np.where(c[:, 2] > 0, .030, .034); t = np.where(np.abs(p[:, 0]) > .24, .021, t); t = np.where(p[:, 2] > .8, .020, t); t = np.where(p[:, 2] > 1.05, .0145, t); t = np.where(p[:, 2] < -1.1, .022, t); d = np.linalg.norm(np.abs(p) * [1, 1, 1] - OL, axis=1); return np.where(d < .06, .0085, t) * np.where((np.abs(p[:, 0]) > .38) & (p[:, 1] < .16), .7, 1)
def fluxo(p, n):
    f = np.tile([0, 0, -1.], (len(p), 1)); m = np.abs(p[:, 0]) > .3; f[m] = [0, -1., 0]; f[(p[:, 1] < .1) & m] = [0, 0, 1.]; return f
S = Escamas(V, N, tam, fluxo, 1.35, 2); print(' escamas', S.n); C = {}
def racha(p, ms): f, b, i = celula(p + .02 * fbm(p, 7, 3, 3)[:, None], 9.5, 4, .95); return b, i
def ventre(p, n): c = tr(p); return ss(-.45, -.85, n[:, 1]) * (np.abs(p[:, 0]) < .2) * (p[:, 1] > .1 + .2 * (p[:, 2] > -.7)) * ss(.86, .8, p[:, 2]), c
def relevo(p, n, ms):
    h, b, i, a = S.relevo(p, .55, .25); bo = ms.get('boca', 0); ve, c = ventre(p, n); w = c[:, 0] / .034; fr = w - np.floor(w); esc = ss(0, .18, fr) * (1 - .35 * fr) * .008; hh = h * .17 * (1 - ve) + esc * ve; rb, _ = racha(p, ms); lat = 1 - ve; fen = np.exp(-(rb / .05) ** 2) * lat * (p[:, 2] < .8); rug = fbm(p, 28, 4, 2) * .0022 + fbm(p, 130, 3, 7) * .0007 + fbm(p * [1, 1, 1], 9, 3, 12, True) * .0035
    boc = fbm(p * [1, 1, 3], 55, 3, 3) * .0012 + np.sin(p[:, 2] * 330) * .0006; h = hh + rug - fen * .009; return h * (1 - bo) + boc * bo
preto, cinza, ferrug, osso_, creme = cor('#1b1614'), cor('#5b5149'), cor('#5a2814'), cor('#8d7b66'), cor('#8a5a35')
def pele(p, n, ms):
    h, b, i, a = S.relevo(p, .55, .25); r = S.r[i]; bo = ms.get('boca', 0 * r); pa = ms.get('palpebra', 0 * r); ve, c = ventre(p, n); g1 = fbm(p, 3.2, 4, 21); g2 = fbm(p, 14, 4, 22); T = triplanar(material('Rock035')[0], p, n, .5).mean(1); T = T / T.mean(); dor = ss(-.3, .8, c[:, 2])
    k = mix(preto, cinza, np.clip(.22 + g1 * .5 + (r - .5) * .35 + dor * .15, 0, 1)); k = mix(k, ferrug, np.clip(g2 * .7 + .12 + (1 - dor) * .3, 0, .75)); k = mix(k, creme * .8, ve * .75); k = k * np.clip(.55 + .5 * T, .4, 1.6)[:, None]; k = mix(k, osso_, np.clip(a, 0, 1) ** 2 * .28 * ss(.05, .3, b)); lab = ms.get('cabeca', 0 * r) * ss(.02, .0, np.abs(p[:, 1] - .555) - .02); k = mix(k, cor('#3a1a14'), lab * .5)
    esc = ss(0, .22, b); k = k * (.35 + .65 * esc)[:, None]; w = c[:, 0] / .034; fr = w - np.floor(w); k = k * (1 - ve * .5 * (1 - ss(0, .15, fr)))[:, None]
    rb, ri = racha(p, ms); lat = (1 - ve) * (p[:, 2] < .8) * ss(-.35, .45, g1 + .35 * (1 - np.abs(c[:, 2]))); q = np.exp(-(rb / .035) ** 2) * lat; br = q * np.clip(.65 + g2, 0, 1); gl = ss(-.1, -.8, n[:, 1]) * .8 * ss(.95, .55, p[:, 2]) * ss(.1, .45, p[:, 2]) * (np.abs(p[:, 0]) < .2); br = np.maximum(br, (1 - ss(0, .12, fr)) * ve * .55); br = np.maximum(br, gl * (1 - ss(0, .2, b)) * .8)
    k = mix(k, cor('#120b09'), np.clip(np.exp(-(rb / .09) ** 2) * lat, 0, 1) * .8); mc = cor('#6e2320') * (.7 + .5 * fbm(p, 50, 3, 5))[:, None]; fundo = ss(1.1, .92, p[:, 2]); k = mix(k, mc * (1 - .5 * fundo)[:, None], bo); br = br * (1 - bo) + bo * fundo * .22; k = mix(k, cor('#0c0605'), bo * (p[:, 1] > .63)); k = mix(k, cor('#241a17'), pa * .5)
    return dict(cor=k, asp=np.clip(.62 + .2 * g2 - .16 * esc * r - .35 * bo + .15 * (1 - esc), .1, 1), brilho=br, cav=.55 + .45 * esc)
pele.relevo = relevo
pecas = dict(olho=pt_olho('#ffb52a', '#7a1c04', .75, .13), dente=pt_dente('#dfcca4', '#5a3a20'), garra=pt_garra('#17110e', '#6a5442'), chifre=pt_chifre('#241a16', '#8c7760', 9, .003, .5, 0, .16), lasca=pt_escama_placa('#77695b', '#1c1512', .005, .62, .9, .12), lingua=pt_carne('#7a2a26'), saliva=pt_saliva(), palpebra=pt_escama_placa('#3a2c25', '#1c1512', .001, .5, 0, .05))
E.montar(1024); E.assar(pele, pecas, .22)
E.meta = dict(olho=[float(x) for x in OL], boca=[0, .56, 1.30], altura=.78, raio=.55); E.gravar()
