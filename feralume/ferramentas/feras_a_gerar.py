# Gera as feras do jogo: reduz, ossos, pesos, pinta pelo, cartões de pelo/crina, olhos e escreve GLB + meta.
# uso: python feras_a_gerar.py cavalo lobo ...   (precisa de feras_a_ler.py já rodado). Depois: node feras_a_empacotar.mjs
import bpy, numpy as np, sys, os, json, struct, io
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt, gaussian_filter
from PIL import Image, ImageDraw
SCR = os.environ.get('SCR', '/tmp/claude-0/s/637253342454/scratchpad') + '/ferasA'
RNG = np.random.default_rng(7)
def leg(e, u, r, c, m, p): return dict(e=e, u=u, r=r, c=c, m=m, p=p)
# ---------- espécies: juntas em metros (lado esquerdo = +x). t=trás, f=frente
E = {
 'cavalo': dict(tri=8600, tri1=2300, S=1024, fora=[], esp=[(1.35,-.25),(1.42,-.55),(1.42,-.80)], rabo=[(1.52,-1.13),(1.40,-1.22),(1.2,-1.28),(.97,-1.31),(.74,-1.32),(.5,-1.33)],
   frente=[(1.30,.10),(1.42,.42),(1.62,.58),(1.80,.74),(1.95,.90)], mand=[(1.80,1.0),(1.53,1.2)], focinho=(1.62,1.28), orelha=(.10,2.05,.92,2.17,.98),
   f=[(.16,1.55,.18),(.22,1.15,.50),(.22,.93,.31),(.22,.56,.345),(.22,.17,.31),(.22,.02,.46)], t=[(.17,1.32,-.86),(.23,1.03,-.68),(.21,.65,-1.17),(.22,.19,-1.22),(.22,.02,-1.10)],
   olho=dict(c=(.128,1.905,1.035), r=.030, d=(.93,.10,.36), tipo=1), sela=(0,1.60,-.12), cascos=True),
 'lobo': dict(tri=7600, tri1=2200, S=1024, esp=[(.70,-.05),(.76,-.22),(.76,-.38)], rabo=[(.74,-.53),(.64,-.62),(.52,-.69),(.40,-.76),(.30,-.81),(.22,-.84)],
   frente=[(.68,.12),(.74,.33),(.79,.43),(.83,.53),(.86,.62)], mand=[(.785,.68),(.745,.82)], focinho=(.80,.84), orelha=(.10,.93,.60,1.03,.61),
   f=[(.06,.80,.17),(.11,.58,.31),(.11,.46,.20),(.11,.17,.235),(.11,.05,.30),(.12,.02,.39)], t=[(.07,.70,-.42),(.11,.47,-.29),(.10,.22,-.49),(.105,.05,-.41),(.11,.02,-.33)], sela=(0,.90,-.02)),
 'urso': dict(tri=8000, tri1=2200, S=1024, mats=[4], assar=True, esp=[(.95,-.2),(1.0,-.42),(1.0,-.68)], rabo=[(1.02,-1.10),(.96,-1.15),(.91,-1.18),(.87,-1.2),(.83,-1.21),(.78,-1.22)],
   frente=[(1.0,.1),(1.1,.42),(1.14,.57),(1.16,.70),(1.18,.84)], mand=[(1.03,.92),(.92,1.12)], focinho=(1.0,1.2), orelha=(.19,1.33,.78,1.41,.80),
   f=[(.2,1.3,.18),(.36,.88,.36),(.40,.62,.10),(.40,.20,.15),(.41,.07,.28),(.42,.03,.45)], t=[(.22,.95,-.72),(.36,.58,-.56),(.38,.17,-.79),(.40,.05,-.58),(.4,.03,-.44)], olho=dict(do=4, d=(.55,.12,.82), tipo=0), sela=(0,1.44,-.15)),
 'cervo': dict(tri=9000, tri1=2400, S=1024, mats=[2,3], assar=True, uvnovo=True, esp=[(1.15,-.2),(1.2,-.42),(1.22,-.66)], rabo=[(1.28,-.94),(1.23,-.975),(1.19,-.985),(1.16,-.985),(1.13,-.98),(1.10,-.97)],
   frente=[(1.15,.08),(1.25,.38),(1.45,.52),(1.64,.56),(1.82,.60)], mand=[(1.76,.70),(1.735,.95)], focinho=(1.79,.99), orelha=(.11,1.90,.545,2.03,.50),
   f=[(.1,1.36,.08),(.17,1.02,.28),(.18,.83,.14),(.17,.45,.155),(.17,.10,.16),(.17,.01,.27)], t=[(.12,1.17,-.68),(.17,.90,-.52),(.17,.56,-.83),(.17,.12,-.73),(.17,.01,-.61)], olho=dict(do=2, d=(.9,.1,.42), tipo=1), sela=(0,1.40,-.1), cascos=True),
 'rato': dict(tri=5200, tri1=1500, S=512, esp=[(.10,.10),(.10,.065),(.09,.035)], rabo=[(.075,-.01),(.05,-.08),(.03,-.14),(.02,-.2),(.014,-.26),(.012,-.31)],
   frente=[(.10,.14),(.10,.185),(.10,.20),(.10,.215),(.10,.23)], mand=[(.075,.25),(.068,.295)], focinho=(.092,.305), orelha=(.022,.115,.225,.133,.225),
   f=[(.025,.12,.17),(.03,.075,.205),(.035,.05,.185),(.035,.02,.205),(.04,.01,.225),(.04,.005,.245)], t=[(.03,.085,.035),(.045,.07,.075),(.04,.045,.002),(.04,.012,.025),(.045,.005,.07)]),
 'javali': dict(tri=4046, tri1=1600, S=1024, esp=[(.62,-.2),(.66,-.35),(.66,-.52)], rabo=[(.62,-.77),(.55,-.79),(.47,-.79),(.4,-.79),(.33,-.8),(.29,-.8)],
   frente=[(.62,0),(.66,.17),(.67,.24),(.67,.31),(.68,.38)], mand=[(.54,.48),(.35,.63)], focinho=(.47,.80), orelha=(.13,.80,.33,.95,.30),
   f=[(.1,.78,.02),(.17,.5,.12),(.19,.42,.0),(.19,.24,.05),(.2,.08,.13),(.21,.01,.26)], t=[(.1,.62,-.55),(.17,.42,-.45),(.19,.27,-.68),(.2,.08,-.50),(.2,.01,-.37)], sela=(0,.86,-.1), cascos=True),
}
def ossos(d, V):
  B = []; ad = lambda n, p, c, f: B.append([n, p, np.array(c, float), np.array(f, float)]); z = lambda a: (0, a[0], a[1])
  e, fr, r = d['esp'], d['frente'], d['rabo']
  ad('raiz', None, z(e[0]), z(fr[0])); ad('lombo', 'raiz', z(e[1]), z(e[2])); ad('quadril', 'lombo', z(e[2]), z(r[0]))
  for i in range(5): ad(f'rabo{i+1}', f'rabo{i}' if i else 'quadril', z(r[i]), z(r[i + 1]))
  ad('torax', 'raiz', z(fr[0]), z(fr[1]))
  for i in range(3): ad(f'pesc{i+1}', f'pesc{i}' if i else 'torax', z(fr[i + 1]), z(fr[i + 2]))
  ad('cabeca', 'pesc3', z(fr[4]), z(d['focinho'])); ad('mand', 'cabeca', z(d['mand'][0]), z(d['mand'][1]))
  h = np.ptp(V[:, 1])
  def ax(p, i, k): # centra x da perna na malha
    if i < 2: return p
    s = V[(V[:, 0] > 0) & (abs(V[:, 1] - max(p[1], .02 * h)) < .03 * h) & (abs(V[:, 2] - p[2]) < .06 * h)]; return ((s[:, 0].min() + s[:, 0].max()) / 2 if len(s) > 6 else p[0], p[1], p[2])
  for s, l in ((1, 'E'), (-1, 'D')):
    m = lambda p: (p[0] * s, p[1], p[2]); o = d['orelha']; ad('orelha' + l, 'cabeca', (o[0] * s, o[1], o[2]), (o[0] * 1.2 * s, o[3], o[4]))
    F = [ax(p, i, 0) for i, p in enumerate(d['f'])]; T = [ax(p, i, 1) for i, p in enumerate(d['t'])]
    for i, n in enumerate(['escap', 'umero', 'radio', 'carpo', 'mao']): ad(n + l, 'torax' if i == 0 else ['escap', 'umero', 'radio', 'carpo'][i - 1] + l, m(F[i]), m(F[i + 1]))
    for i, n in enumerate(['femur', 'tibia', 'tarso', 'pe']): ad(n + l, 'quadril' if i == 0 else ['femur', 'tibia', 'tarso'][i - 1] + l, m(T[i]), m(T[i + 1]))
  c = (np.array(z(e[0])) + z(fr[0])) / 2; ad('ventre', 'raiz', c - [0, .12 * h, 0], c - [0, .3 * h, 0]); return B
# ---------- malha
def bmesh_de(V, U, T, nome):
  _, ix, inv = np.unique(np.round(V / np.ptp(V) * 2e5).astype(int), axis=0, return_index=True, return_inverse=True); W = V[ix]; F = inv.ravel()[T]; ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); F = F[ok]; T = T[ok]
  m = bpy.data.meshes.new(nome); m.vertices.add(len(W)); m.vertices.foreach_set('co', W.astype(np.float32).ravel()); m.loops.add(len(F) * 3); m.loops.foreach_set('vertex_index', F.ravel().astype(np.int32)); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start', np.arange(len(F), dtype=np.int32) * 3)
  u = m.uv_layers.new(name='uv'); u.data.foreach_set('uv', U[T].astype(np.float32).ravel()); m.update(calc_edges=True); m.validate(); m.polygons.foreach_set('use_smooth', np.ones(len(m.polygons), bool)); o = bpy.data.objects.new(nome, m); bpy.context.scene.collection.objects.link(o); return o
def ativo(o, *mais):
  bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in (o, *mais)]; bpy.context.view_layer.objects.active = o
def reduz(o, n):
  a = len(o.data.polygons); 
  if a <= n * 1.03: return
  ativo(o); k = o.modifiers.new('d', 'DECIMATE'); k.ratio = n / a; k.use_symmetry = False; bpy.ops.object.modifier_apply(modifier='d')
def arrays(o):
  m = o.data; m.calc_loop_triangles(); t = np.empty(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('loops', t); lv = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', lv); co = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3); uv = np.empty(len(m.loops) * 2); m.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
  F = lv[t].reshape(-1, 3); n = np.cross(co[F[:, 1]] - co[F[:, 0]], co[F[:, 2]] - co[F[:, 0]]); N = np.zeros_like(co); [np.add.at(N, F[:, i], n) for i in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
  k = np.c_[lv[t], np.round(uv[t], 5)]; _, ix, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); vv = lv[t][ix]; return co[vv], N[vv], uv[t][ix], inv.reshape(-1, 3), vv, len(co)
def dseg(P, a, b): ab = b - a; h = np.clip(((P - a) @ ab) / (ab @ ab + 1e-12), 0, 1); return np.linalg.norm(P - a - h[:, None] * ab, axis=1)
def pesos(o, B, d, V): # calor do Blender numa casca voxelizada (fechada), depois passa para a malha final
  h = np.ptp(V[:, 1]); K = 5 / h; px = o.copy(); px.data = o.data.copy(); bpy.context.scene.collection.objects.link(px); px.data.transform(__import__('mathutils').Matrix.Scale(K, 4)); ativo(px); k = px.modifiers.new('r', 'REMESH'); k.mode = 'VOXEL'; k.voxel_size = d.get('voxel', .055); bpy.ops.object.modifier_apply(modifier='r'); Po = np.array([v.co for v in o.data.vertices]); alvo = o; o = px; B0 = B; B = [[n, p, c * K, f * K] for n, p, c, f in B0]
  A = bpy.data.armatures.new('a'); ao = bpy.data.objects.new('a', A); bpy.context.scene.collection.objects.link(ao); ativo(ao); bpy.ops.object.mode_set(mode='EDIT'); eb = {}
  for n, p, c, f in B:
    if n == 'ventre': continue
    b = A.edit_bones.new(n); b.head = c; b.tail = f; eb[n] = b; b.parent = eb.get(p)
  bpy.ops.object.mode_set(mode='OBJECT'); ativo(ao, o); ok = True
  try: bpy.ops.object.parent_set(type='ARMATURE_AUTO')
  except Exception as x: print('calor', x)
  nomes = [b[0] for b in B]; W = np.zeros((len(o.data.vertices), len(B))); g = {i: nomes.index(v.name) for i, v in enumerate(o.vertex_groups) if v.name in nomes}
  for v in o.data.vertices:
    for q in v.groups:
      if q.group in g: W[v.index, g[q.group]] = q.weight
  P = np.array([v.co for v in o.data.vertices]); s = W.sum(1); ruim = s < 1e-3; print('sem peso', ruim.sum(), 'de', len(s))
  if ruim.mean() > .5: # reserva: distância aos segmentos, só do mesmo lado
    D = np.stack([dseg(P, b[2], b[3]) for b in B], 1); lado = np.array([1 if n.endswith('E') else -1 if n.endswith('D') else 0 for n in nomes]); D += np.where((lado[None] * P[:, :1]) < -.01, 9, 0); D[:, -1] = 9; W = np.exp(-(D / (D.min(1, keepdims=True) + 1e-3)) ** 2 * 2); s = W.sum(1); ruim[:] = False
  W[~ruim] /= s[~ruim, None]
  if ruim.any(): _, j = cKDTree(P[~ruim]).query(P[ruim]); W[ruim] = W[~ruim][j]
  dist, j = cKDTree(P / K).query(Po, 4); q = 1 / (dist + 1e-4 * h); W = (W[j] * q[..., None]).sum(1) / q.sum(1)[:, None]; P = Po; B = B0; o = alvo; bpy.data.objects.remove(px)
  # suaviza por vizinhança
  e = np.array([e.vertices[:] for e in o.data.edges]); 
  for _ in range(2): S = np.zeros_like(W); np.add.at(S, e[:, 0], W[e[:, 1]]); np.add.at(S, e[:, 1], W[e[:, 0]]); c = np.zeros(len(W)); np.add.at(c, e.ravel(), 1); W = W * .6 + S / np.maximum(c, 1)[:, None] * .4
  i = nomes.index; C = i('cabeca'); topo = d['orelha'][3]
  if d.get('mats') == [2, 3]: # galhada rígida na cabeça
    g = P[:, 1] > 1.93; so = np.zeros_like(W); so[:, C] = 1; dor = np.minimum(dseg(P * [1, 1, 1], np.array([.11, 1.88, .55]), np.array([.21, 2.04, .5])), dseg(P, np.array([-.11, 1.88, .55]), np.array([-.21, 2.04, .5]))); g &= dor > .045; W[g] = so[g]
  m = i('mand'); W[P[:, 2] < d['mand'][0][1] - .02 * np.ptp(P[:, 2]), m] = 0
  # caixa torácica respira
  t = W[:, i('raiz')] + W[:, i('torax')] + W[:, i('lombo')]; c = B[-1][2]; h = np.ptp(P[:, 1]); q = np.clip(1.15 - np.linalg.norm((P - c) / [.35 * h, .35 * h, .32 * h], axis=1), 0, 1) * .75 * t; 
  for n in ('raiz', 'torax', 'lombo'): W[:, i(n)] -= q * W[:, i(n)] / np.maximum(t, 1e-6)
  W[:, -1] += q; return W / W.sum(1, keepdims=True)
def top4(W):
  j = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, j, 1); w /= w.sum(1, keepdims=True); q = np.floor(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); j = np.where(q > 0, j, 0); return j.astype(np.uint8), q.astype(np.uint8)
# ---------- textura
def raster(uv, F, A, S):
  img = np.zeros((S, S, A.shape[1]), np.float32); M = np.zeros((S, S), bool); X = np.c_[uv[:, 0] % 1.0000001 * S - .5, (1 - uv[:, 1] % 1.0000001) * S - .5]
  for f in F:
    p = X[f]; lo = np.maximum(np.floor(p.min(0)).astype(int), 0); hi = np.minimum(np.ceil(p.max(0)).astype(int), S - 1)
    if (hi < lo).any() or (hi - lo).max() > S * .6: continue
    x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
    if abs(d) < 1e-9: continue
    b = ((x - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (y - p[0, 1])) / d; c = ((p[1, 0] - p[0, 0]) * (y - p[0, 1]) - (x - p[0, 0]) * (p[1, 1] - p[0, 1])) / d; a = 1 - b - c; k = (a > -.05) & (b > -.05) & (c > -.05)
    if k.any(): img[y[k], x[k]] = a[k][:, None] * A[f[0]] + b[k][:, None] * A[f[1]] + c[k][:, None] * A[f[2]]; M[y[k], x[k]] = True
  ix = distance_transform_edt(~M, return_distances=False, return_indices=True); return img[ix[0], ix[1]], M
def ruido(P, f, s=0):
  Q = P * f + 1000; i = np.floor(Q).astype(np.int64); u = Q - i; u = u * u * (3 - 2 * u); r = 0
  for a in (0, 1):
    for b in (0, 1):
      for c in (0, 1): h = ((i[..., 0] + a) * 73856093 ^ (i[..., 1] + b) * 19349663 ^ (i[..., 2] + c) * 83492791 ^ s * 2654435) & 0xffffffff; h = (h ^ h >> 13) * 1274126177 & 0xffffffff; h = (h ^ h >> 16) & 0xffff; r = r + h / 65535. * (u[..., 0] if a else 1 - u[..., 0]) * (u[..., 1] if b else 1 - u[..., 1]) * (u[..., 2] if c else 1 - u[..., 2])
  return r
def fbm(P, f, n=4, s=0): return sum(ruido(P, f * 2 ** i, s + i) * .5 ** i for i in range(n)) / sum(.5 ** i for i in range(n))
nz = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def fluxo(P, N, W, nomes): # sentido do pelo por osso, projetado na superfície
  D = {'cabeca': (0, .25, -1), 'mand': (0, -.1, -1), 'ventre': (0, -.35, -1), 'torax': (0, -.45, -1), 'raiz': (0, -.4, -1), 'lombo': (0, -.45, -1), 'quadril': (0, -.8, -.7), 'pesc1': (0, -.6, -1), 'pesc2': (0, -.6, -1), 'pesc3': (0, -.5, -1)}
  G = np.array([D.get(n) or ((0, .9, -.3) if n.startswith('orelha') else (0, -.55, -.9) if n.startswith('rabo') else (0, -1, -.45) if n[:-1] in ('escap', 'umero', 'femur') else (0, -1, -.12)) for n in nomes], float); d = W @ G; d = d - N * (d * N).sum(-1, keepdims=True); return nz(d)
def lic(P, D, f, passo, n=9, s=0): return sum(ruido(P + D * passo * k, f, s) for k in range(-n, n + 1)) / (2 * n + 1)
def h2n(H, forca): gy, gx = np.gradient(H); n = np.dstack([-gx * forca, gy * forca, np.ones_like(H)]); return nz(n)
def soma_n(a, b): return nz(np.dstack([a[..., 0] + b[..., 0], a[..., 1] + b[..., 1], a[..., 2] * b[..., 2]]))
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def cor(*c): return np.array(c, float) / 255
def mis(a, b, k): return a + (b - a) * k[..., None]
def assa(lo, hi, S): # normal do alto para o baixo
  sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.cycles.device = 'CPU'; im = bpy.data.images.new('n', S, S, float_buffer=True, is_data=True); mt = bpy.data.materials.new('b'); mt.use_nodes = True; nd = mt.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = im; mt.node_tree.nodes.active = nd; lo.data.materials.clear(); lo.data.materials.append(mt)
  ativo(lo, hi); bpy.ops.object.bake(type='NORMAL', use_selected_to_active=True, cage_extrusion=.02 * lo.dimensions.y, max_ray_distance=.05 * lo.dimensions.y, margin=4); a = np.array(im.pixels[:]).reshape(S, S, 4)[::-1, :, :3] * 2 - 1; return nz(a)
def img(nome, S): return np.asarray(Image.open(f'{SCR}/img/{nome}.png').convert('RGB').resize((S, S), Image.LANCZOS), float) / 255
# ---------- pelagem: devolve cor, rugosidade, comprimento do pelo (m) por texel
def pinta(nome, P, N, W, nomes, S):
  w = lambda *n: sum(W[..., nomes.index(x)] for x in n); lr = lambda *n: sum(w(x + 'E', x + 'D') for x in n); x, y, z = P[..., 0], P[..., 1], P[..., 2]; R = np.full(x.shape, .82); D = fluxo(P, N, W, nomes)
  cab = w('cabeca', 'mand'); pesc = w('pesc1', 'pesc2', 'pesc3'); tor = w('raiz', 'torax', 'lombo', 'quadril', 'ventre'); rabo = w(*[f'rabo{i}' for i in range(1, 6)]); baixo = lr('radio', 'carpo', 'mao', 'tibia', 'tarso', 'pe'); alto = lr('escap', 'umero', 'femur'); ore = w('orelhaE', 'orelhaD')
  if nome == 'cavalo':
    C = img('cavalo_Image_0', S); v = C.max(-1); f = lic(P, D, 420, .004); C = C * (.86 + .28 * f)[..., None]; C = mis(C, C * [.93, .9, .92], fbm(P, 3)); casco = (y < .10) & (baixo > .5); R[:] = .56; R[casco] = .42; foc = (z > 1.2) & (cab > .6); R[foc] = .42; L = np.where((baixo > .6) & (y > .09) & (y < .34), .05, 0); H = f; k = .5
  elif nome == 'lobo':
    C = img('lobo_Image_0', S); f = lic(P, D, 300, .006); f2 = lic(P, D, 110, .012, s=5); C = C * (.62 + .5 * f + .3 * f2)[..., None]; C = np.clip(C, 0, 1); nariz = (z > .825) & (C.max(-1) < .2); R[:] = .86; R[nariz] = .3; L = tor * .042 + pesc * .062 + alto * .034 + rabo * .055 + cab * .004 + sm(.70, .60, z) * cab * .03 + baixo * sm(.2, .45, y) * .02; L[ore > .3] = 0; H = f * .5 + f2 * .5; k = 2.2
  elif nome == 'urso':
    C = img('urso_Image_0', S); g = C @ [.35, .5, .15]; t = sm(.15, .75, g); C = mis(np.broadcast_to(cor(34, 22, 15), C.shape), np.broadcast_to(cor(150, 104, 62), C.shape), t); foc = sm(1.0, 1.08, z) * sm(1.12, 1.02, y); C = mis(C, C * 0 + cor(142, 112, 80), foc * .8); f = lic(P, D, 190, .009); f2 = lic(P, D, 60, .02, s=5); C = C * (.6 + .5 * f + .35 * f2)[..., None]; C = mis(C, C * [.62, .58, .55], np.clip(baixo, 0, 1) * .75); gris = sm(.5, .8, N[..., 1]) * tor; C = mis(C, C * [1.25, 1.2, 1.1] + .02, gris * .6); nariz = (z > 1.165) & (y > .94) & (y < 1.045); C[nariz] = cor(24, 20, 20) * (.8 + .4 * f[nariz])[:, None]; R[:] = .85; R[nariz] = .28; unh = (y < .05) & (((z > .4)) | ((z < -.4) & (z > -.47))); C[unh] = cor(44, 36, 30); R[unh] = .45; L = tor * .065 + pesc * .075 + alto * .062 + baixo * sm(.08, .3, y) * .042 + cab * (.008 + sm(.98, .85, z) * .038); L[ore > .3] = .02; H = f * .4 + f2 * .6; k = 2.4
  elif nome == 'cervo':
    f = lic(P, D, 340, .005); f2 = lic(P, D, 90, .014, s=5); g = fbm(P, 5); C = np.broadcast_to(cor(136, 88, 52), x.shape + (3,)).copy(); C = mis(C, C * 0 + cor(166, 112, 70), sm(.35, .7, g) * .6); dor = sm(.55, .98, N[..., 1]) * tor * sm(.09, .0, abs(x)); C = mis(C, C * 0 + cor(74, 47, 30), dor * .85); C = mis(C, C * 0 + cor(196, 170, 134), sm(.0, -.75, N[..., 1]) * np.clip(tor + alto, 0, 1)); gar = sm(-.02, .3, pesc) * .75; C = mis(C, C * 0 + cor(88, 62, 43), gar); anca = sm(-.80, -.9, z) * sm(.95, 1.08, y) * sm(.0, .5, -N[..., 2]); C = mis(C, C * 0 + cor(222, 200, 162), anca * .9); C = mis(C, C * 0 + cor(92, 68, 50), np.clip(baixo, 0, 1) * .8); C = mis(C, C * 0 + cor(112, 78, 54), np.clip(cab, 0, 1) * .8); foc = sm(.86, .93, z); C = mis(C, C * 0 + cor(150, 124, 98), foc * cab * sm(1.80, 1.75, y)); nariz = (z > .962) & (y > 1.755); C[nariz] = cor(22, 18, 18); olho = np.exp(-(((abs(x) - .085) / .03) ** 2 + ((y - 1.84) / .035) ** 2 + ((z - .72) / .04) ** 2)); C = mis(C, C * 0 + cor(176, 146, 112), olho * cab * .5); C = mis(C, C * 0 + cor(186, 160, 130), (ore > .4) * sm(0, .6, N[..., 2]) * .8); C = C * (.7 + .38 * f + .24 * f2)[..., None]; R[:] = .8; R[nariz] = .3
    chi = (y > 1.955) & (cab > .9); q = fbm(P * [1, .35, 1], 60); C[chi] = (mis(np.broadcast_to(cor(70, 48, 32), C.shape), np.broadcast_to(cor(150, 122, 90), C.shape), np.clip(q * .9 + sm(2.2, 2.45, y) * .5, 0, 1)))[chi]; R[chi] = .55; cas = (y < .05); C[cas] = cor(28, 24, 22); R[cas] = .4; L = tor * .012 + sm(-.02, .5, pesc) * .055 + alto * .012 + rabo * .03 + anca * .02; L[chi] = 0; L[ore > .3] = 0; H = f * .7 + f2 * .3; H[chi] = q[chi] * 1.5; k = 1.5
  elif nome == 'rato':
    C = img('rato_Image_0', S); f = lic(P, D, 1500, .0012); C = C * (.7 + .6 * f)[..., None]; nu = rabo > .4; R[:] = .8; R[nu] = .55; L = tor * .010 + pesc * .008 + alto * .006 + sm(.27, .23, z) * cab * .006; H = f; H[nu] = np.sin(P[nu][:, 2] * 1800) * .15; k = 1.6
  elif nome == 'javali':
    C = img('javali_Image_0', S); f = lic(P, D, 260, .008); f2 = lic(P, D, 80, .016, s=5); C = np.clip(C * [.92, .9, .92], 0, 1) * (.65 + .5 * f + .35 * f2)[..., None]; cri = sm(.10, .02, abs(x)) * sm(.5, .9, N[..., 1]); C = mis(C, C * .45, cri * .7); foc = z > .76; C[foc] = C[foc] * .55 + cor(70, 52, 48) * .4; R[:] = .85; R[foc] = .35; L = tor * .035 + pesc * .05 + alto * .03 + cri * (tor + pesc) * .055 + cab * sm(.5, .35, z) * .02; L[ore > .3] = .012; H = f * .5 + f2 * .5; k = 2.4
  return np.clip(C, 0, 1), np.clip(R, .05, 1), np.maximum(L, 0), H, k, D
# ---------- cartões de pelo
def amostra(im, uv): S = im.shape[0]; x = np.clip((uv[:, 0] % 1 * S).astype(int), 0, S - 1); y = np.clip(((1 - uv[:, 1] % 1) * S).astype(int), 0, S - 1); return im[y, x]
def tiras(raiz, dir_, larg, comp, nrm, cor_, W, seg, queda=0., vira=None): # cada tira: seg segmentos, 2*seg tri
  n = len(raiz); lado = nz(np.cross(dir_, nrm)); a = RNG.normal(0, .35, n)[:, None]; lado = nz(lado * np.cos(a) + nrm * np.sin(a)); P, Nn, UVs, Co, Wt, F = [], [], [], [], [], []; p = raiz - dir_ * comp[:, None] * .06; d = dir_.copy(); at = RNG.integers(0, 4, n); fl = RNG.random(n) < .5
  for s in range(seg + 1):
    t = s / seg; l = larg * (1 - .25 * t)
    for q in (-1, 1): P.append(p + lado * (l * q * .5)[:, None]); Nn.append(nrm); u = (q + 1) / 2; u = np.where(fl, 1 - u, u); UVs.append(np.c_[(at + .03 + u * .94) / 4, np.full(n, t)]); Co.append(cor_ * (.72 + .42 * t)); Wt.append(W if callable(W) is False else W(p))
    p = p + d * (comp / seg)[:, None]; d = nz(d + np.array([0, -queda, 0]))
  k = 2 * (seg + 1); base = np.arange(n)
  for s in range(seg):
    a, b, c, e = (base + (2 * s + i) * n for i in range(4)); F += [np.c_[a, b, c], np.c_[b, e, c]]
  return np.concatenate(P), np.concatenate(Nn), np.concatenate(UVs), np.clip(np.concatenate(Co), 0, 1), np.concatenate(Wt), np.concatenate(F)
def tufos(V, N, U, F, W, C, L, Dt, n):
  A = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1); l = amostra(L, U[F].mean(1)); mx = l.max(); pr = A * (l > mx * .07) / np.maximum(l, mx * .15) ** 1.35; ix = RNG.choice(len(F), n, p=pr / pr.sum()); r = RNG.random((n, 2)); m = r.sum(1) > 1; r[m] = 1 - r[m]; b = np.c_[1 - r.sum(1), r]; mix = lambda X: (X[F[ix]] * b[..., None]).sum(1)
  uv = mix(U); p, nn = mix(V), nz(mix(N)); l = amostra(L, uv); ok = l > mx * .07; uv, p, nn, l, w = uv[ok], p[ok], nn[ok], l[ok], mix(W)[ok]; d = nz(amostra(Dt, uv) + nn * RNG.uniform(.12, .5, (len(p), 1)) + RNG.normal(0, .13, (len(p), 3))); c = amostra(C, uv); l = l * RNG.uniform(.75, 1.35, len(l)); return tiras(p, d, l * RNG.uniform(.5, .8, len(l)), l, nn, c * RNG.uniform(.88, 1.12, (len(l), 1)), w, 1)
def junta(*g):
  o = [[] for _ in range(6)]; b = 0
  for q in g: [o[i].append(q[i] + (b if i == 5 else 0)) for i in range(6)]; b += len(q[0])
  return [np.concatenate(i) for i in o]
def crina(V, N, F, W, B, n): # crina, franja e cauda do cavalo
  nomes = [b[0] for b in B]; I = np.eye(len(B)); tri = cKDTree(V); G = []
  crista = V[(abs(V[:, 0]) < .03) & (V[:, 1] > 1.6) & (N[:, 1] > .2) & (V[:, 2] > .02) & (V[:, 2] < .90)]; o = np.argsort(crista[:, 2]); crista = crista[o]; z = np.linspace(crista[0, 2] + .06, .90, n); y = np.interp(z, crista[:, 2], np.maximum.accumulate(crista[:, 1])) ; pr = np.c_[RNG.normal(0, .008, n), y - .012, z]; _, j = tri.query(pr); w = W[j]
  for lado, frac in ((-1, .8), (1, .2)): # cai quase toda para a direita
    k = RNG.random(n) < frac; m = k.sum(); d = nz(np.c_[np.full(m, lado * .9), np.full(m, .32), RNG.normal(-.15, .22, m)]); nn = nz(np.c_[np.full(m, lado * 1.), np.full(m, .45), np.zeros(m)]); q = np.array(tiras(pr[k], d, RNG.uniform(.035, .06, m), RNG.uniform(.28, .46, m), nn, np.tile(cor(30, 21, 16) ** 1.0, (m, 1)) * RNG.uniform(.7, 1.5, (m, 1)), w[k], 5, .55), dtype=object); P = q[0].astype(float); # empurra para fora do pescoço
    dd, jj = tri.query(P); dentro = ((P - V[jj]) * N[jj]).sum(1); P = P + N[jj] * np.maximum(0, .012 - dentro)[:, None]; G.append([P, *[a for a in q[1:]]])
  m = 34; pr = np.c_[RNG.normal(0, .03, m), RNG.normal(2.055, .01, m), RNG.normal(.93, .015, m)]; d = nz(np.c_[RNG.normal(0, .25, m), np.full(m, .15), np.full(m, 1.)]); nn = nz(np.c_[RNG.normal(0, .2, m), np.full(m, .5), np.full(m, .8)]); w = np.tile(I[nomes.index('cabeca')], (m, 1)); q = list(tiras(pr, d, RNG.uniform(.03, .05, m), RNG.uniform(.2, .32, m), nn, np.tile(cor(30, 21, 16), (m, 1)) * RNG.uniform(.7, 1.5, (m, 1)), w, 5, .5)); dd, jj = tri.query(q[0]); q[0] = q[0] + N[jj] * np.maximum(0, .012 - ((q[0] - V[jj]) * N[jj]).sum(1))[:, None]; G.append(q)
  m = 150; r = np.array([b[2] for b in B if b[0].startswith('rabo')] + [B[nomes.index('rabo5')][3]]); a = RNG.uniform(0, 2 * np.pi, m); t = RNG.random(m) ** 1.3 * .42; pc = np.array([np.interp(t * 5, range(6), r[:, i]) for i in range(3)]).T; rr = .035 + .02 * RNG.random(m); of = np.c_[np.cos(a) * rr, np.zeros(m), np.sin(a) * rr]; d = nz(np.array([np.interp(t * 5 + .4, range(6), r[:, i]) for i in range(3)]).T - pc + of * 1.1 + [0, 0, -.03]); T5 = [nomes.index(f'rabo{i}') for i in range(1, 6)]
  def wr(p): # peso pela altura ao longo da cauda
    s = np.clip(np.interp(-p[:, 1], -r[:, 1], np.arange(6)), 0, 4.999) - .5; s = np.clip(s, 0, 3.999); i = s.astype(int); f = s - i; w = np.zeros((len(p), len(B))); w[np.arange(len(p)), np.array(T5)[i]] = 1 - f; w[np.arange(len(p)), np.array(T5)[np.minimum(i + 1, 4)]] += f; return w
  G.append(tiras(pc + of * .5, d, RNG.uniform(.05, .08, m), RNG.uniform(.62, .95, m), nz(of + [0, .01, -.01]), np.tile(cor(28, 20, 15), (m, 1)) * RNG.uniform(.7, 1.6, (m, 1)), wr, 6, .28)); return G
def fios(): # atlas 4 colunas de tufos (raiz em v=0)
  S = 4; W, H = 1024, 256; I = Image.new('L', (W * S // 2, H * S // 2), 0); C = Image.new('L', I.size, 150); d = ImageDraw.Draw(I); dc = ImageDraw.Draw(C); w, h = I.size
  for k in range(4):
    q = w / 4; n = [26, 34, 20, 30][k]
    for i in range(n):
      x0 = q * k + q * (.14 + .72 * RNG.random()); x1 = q * k + q * (.5 + (x0 / q - k - .5) * RNG.uniform(.5, 1.1)); L = h * (RNG.uniform(.55, .99)); cv = RNG.normal(0, q * .05); gr = int(RNG.uniform(95, 235)); pts = [(x0 + (x1 - x0) * t + cv * np.sin(t * 3), L * t) for t in np.linspace(0, 1, 14)]; g = q * RNG.uniform(.022, .045)
      for j in range(13): e = max(1.2, g * (1 - (j / 13) ** 2.2)); [D.line([pts[j], pts[j + 1]], fill=f, width=int(np.ceil(e))) for D, f in ((d, 255), (dc, gr))]
  a = np.asarray(I.resize((W // 2, H), Image.LANCZOS), float) / 255; c = np.asarray(C.resize((W // 2, H), Image.LANCZOS), float) / 255; a = np.clip(a * 1.25, 0, 1); return Image.fromarray((np.dstack([c, c, c, a]) * 255).astype(np.uint8))
def olhos_tex():
  S = 128; I = np.zeros((S, S * 2, 3)); yy, xx = np.mgrid[0:S, 0:S] / (S - 1) * 2 - 1; r = np.hypot(xx, yy); a = np.arctan2(yy, xx); fi = .5 + .5 * np.sin(a * 41 + 3 * np.sin(a * 7)) 
  for k, (c0, c1, pu) in enumerate([(cor(64, 34, 14), cor(118, 68, 28), r - .30), (cor(30, 17, 10), cor(74, 44, 24), np.maximum(abs(xx) - .55, abs(yy) - .24))]):
    c = mis(np.broadcast_to(c0, (S, S, 3)), np.broadcast_to(c1, (S, S, 3)), sm(.85, .35, r) * (.5 + .5 * fi)); c = mis(c * 0 + cor(7, 5, 5), c, sm(-.04, .05, pu)); c = mis(c, c * 0 + cor(16, 11, 10), sm(.78, .95, r)); I[:, k * S:(k + 1) * S] = c
  return Image.fromarray((I * 255).astype(np.uint8))
def olho_geo(o, V, dados, B):
  C = []; 
  if 'do' in o: q = dados[o['do']]; q = q * [1 if q[:, 0].mean() > 0 else -1, 1, 1]; c = (q.min(0) + q.max(0)) / 2; r = np.ptp(q, 0).max() / 2
  else: c, r = np.array(o['c']), o['r']
  P, N, UVs, F = [], [], [], []; b = 0; nomes = [x[0] for x in B]
  for s in (1, -1):
    d = nz(np.array(o['d']) * [s, 1, 1]); x = nz(np.cross([0, 1, 0], d)); y = np.cross(d, x)
    for i in range(6):
      for j in range(12): t = i / 5 * 1.45; a = j / 12 * 2 * np.pi; n = d * np.cos(t) + (x * np.cos(a) + y * np.sin(a)) * np.sin(t); P.append(c * [s, 1, 1] + n * r); N.append(n); u = np.sin(t) * .62; UVs.append(((.5 + np.cos(a) * u * .5 / .62 * .98 + o['tipo']) / 2, .5 + np.sin(a) * u * .5 / .62 * .98))
    for i in range(5):
      for j in range(12): p, q, e, f = b + i * 12 + j, b + i * 12 + (j + 1) % 12, b + (i + 1) * 12 + j, b + (i + 1) * 12 + (j + 1) % 12; F += [(p, e, q), (q, e, f)]
    b += 72
  W = np.zeros((len(P), len(B))); W[:, nomes.index('cabeca')] = 1; return np.array(P), np.array(N), np.array(UVs), np.array(F), W, r
# ---------- GLB
def glb(cam, B, malhas, texs, extra):
  buf = bytearray(); bv, ac = [], []
  def add(a, tipo, alvo=None, mm=False):
    ct = {np.dtype('float32'): 5126, np.dtype('uint16'): 5123, np.dtype('uint8'): 5121}[a.dtype]
    while len(buf) % 4: buf.append(0)
    bv.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': a.nbytes, **({'target': alvo} if alvo else {})}); buf.extend(a.tobytes()); x = {'bufferView': len(bv) - 1, 'componentType': ct, 'count': len(a), 'type': tipo}
    if a.dtype == np.uint8 and mm != 'j': x['normalized'] = True
    if mm is True: x['min'] = a.min(0).tolist(); x['max'] = a.max(0).tolist()
    ac.append(x); return len(ac) - 1
  nomes = [b[0] for b in B]; nd = [{'name': n, 'translation': (c - (B[nomes.index(p)][2] if p else 0)).tolist()} for n, p, c, f in B]
  for i, (n, p, c, f) in enumerate(B):
    if p: nd[nomes.index(p)].setdefault('children', []).append(i)
  ib = np.tile(np.eye(4, dtype=np.float32), (len(B), 1, 1)); ib[:, 3, :3] = [-b[2] for b in B]; ibm = add(ib.reshape(-1, 16), 'MAT4'); ms = []; raiz = [0]
  for nome, m in malhas.items():
    if m is None: continue
    j, w = top4(m['W']); at = {'POSITION': add(m['P'].astype(np.float32), 'VEC3', 34962, True), 'NORMAL': add(m['N'].astype(np.float32), 'VEC3', 34962), 'TEXCOORD_0': add(np.c_[m['U'][:, 0], 1 - m['U'][:, 1]].astype(np.float32), 'VEC2', 34962), 'JOINTS_0': add(j, 'VEC4', 34962, 'j'), 'WEIGHTS_0': add(w, 'VEC4', 34962)}
    if 'C' in m: at['COLOR_0'] = add((np.clip(m['C'], 0, 1) * 255).astype(np.uint8), 'VEC4', 34962)
    ms.append({'name': nome, 'primitives': [{'attributes': at, 'indices': add(m['F'].astype(np.uint16).ravel(), 'SCALAR', 34963), 'material': 0 if nome.startswith('corpo') else 1}]}); nd.append({'name': nome, 'mesh': len(ms) - 1, 'skin': 0}); raiz.append(len(nd) - 1); print(' ', nome, len(m['F']), 'tri', len(m['P']), 'v')
  ims = []
  for t in texs: b = io.BytesIO(); t.save(b, 'PNG'); buf.extend(b'\0' * (-len(buf) % 4)); bv.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(b.getvalue())}); buf.extend(b.getvalue()); ims.append({'bufferView': len(bv) - 1, 'mimeType': 'image/png'})
  buf.extend(b'\0' * (-len(buf) % 4)); J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': raiz, 'extras': extra}], 'nodes': nd, 'meshes': ms, 'skins': [{'inverseBindMatrices': ibm, 'joints': list(range(len(B))), 'skeleton': 0}], 'accessors': ac, 'bufferViews': bv, 'buffers': [{'byteLength': len(buf)}], 'images': ims, 'textures': [{'source': i, 'sampler': 0} for i in range(3)], 'samplers': [{}], 'materials': [{'name': 'corpo', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 2}}, 'normalTexture': {'index': 1}, 'occlusionTexture': {'index': 2}}, {'name': 'x'}]}
  j = json.dumps(J).encode(); j += b' ' * (-len(j) % 4); open(cam, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(j) + len(buf), len(j), 0x4E4F534A) + j + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))
def ao(V, N, F): # oclusão por vértice com raios
  from mathutils.bvhtree import BVHTree
  from mathutils import Vector
  t = BVHTree.FromPolygons([tuple(v) for v in V], [tuple(map(int, f)) for f in F]); D = nz(RNG.normal(size=(28, 3))); h = np.ptp(V[:, 1]); r = np.zeros(len(V))
  for i in range(len(V)):
    o = Vector(V[i] + N[i] * .004 * h); c = 0; s = 0
    for d in D:
      k = d @ N[i]
      if k < 0: d = -d; k = -k
      s += k; q = t.ray_cast(o, Vector(d), .3 * h)[3]; c += k * (0 if q is None else 1 - q / (.3 * h))
    r[i] = 1 - c / s
  return r
def gerar(nome):
  d = E[nome]; z = np.load(f'{SCR}/bin/{nome}.npz'); V, U, T, M = z['V'], z['U'], z['T'], z['M']; bpy.ops.wm.read_factory_settings(use_empty=True); fora = np.isin(M, d.get('mats', [])); dados = {i: V[T[M == i].ravel()] for i in d.get('mats', [])}; hi = bmesh_de(V, U, T[~fora], 'hi'); lo = hi.copy(); lo.data = hi.data.copy(); bpy.context.scene.collection.objects.link(lo); reduz(lo, d['tri']); S = d['S']
  if d.get('uvnovo'): ativo(lo); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=.002); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(shape_method='CONCAVE', margin=.003); bpy.ops.object.mode_set(mode='OBJECT')
  B = ossos(d, V); nomes = [b[0] for b in B]; Nb = assa(lo, hi, S) if d.get('assar') else img(nome + '_Image_1', S) * 2 - 1 if nome in ('cavalo', 'javali') else None
  l1 = lo.copy(); l1.data = lo.data.copy(); bpy.context.scene.collection.objects.link(l1); reduz(l1, d['tri1']); W0 = pesos(lo, B, d, V); P, N, UV, F, vv, _ = arrays(lo); W = W0[vv]; P1, N1, UV1, F1, vv1, _ = arrays(l1); dist, j = cKDTree(P).query(P1, 4); q = 1 / (dist + 1e-4); W1 = (W[j] * q[..., None]).sum(1) / q.sum(1)[:, None]
  A = ao(P, N, F); R, Ms = raster(UV, F, np.c_[P, N, W, A], S); print(' cobertura', Ms.mean().round(2)); Pt = R[..., :3]; Nt = nz(R[..., 3:6]); Wt = R[..., 6:-1]; At = R[..., -1]
  C, Rg, L, H, k, Dt = pinta(nome, Pt, Nt, Wt, nomes, S); nn = h2n(H, k); nn = soma_n(nz(Nb), nn) if Nb is not None else nn; C = C * (.55 + .45 * np.clip(At * 1.15, 0, 1))[..., None]
  dor = np.clip(sm(.25, .75, N[:, 1]) * W[:, [nomes.index(x) for x in ('raiz', 'torax', 'lombo', 'quadril', 'ventre', 'pesc1', 'escapE', 'escapD')]].sum(1), 0, 1); chi = ((P[:, 1] > 1.965) & (W[:, nomes.index('cabeca')] > .9)).astype(float) if nome == 'cervo' else np.zeros(len(P)); mk = lambda a, b: np.c_[a, b, np.ones(len(a)), np.ones(len(a))]; _, j1 = cKDTree(P).query(P1)
  G = [tufos(P, N, UV, F, W, C, L, Dt, d.get('tufos', {'cavalo': 420, 'rato': 1300, 'cervo': 1700}.get(nome, 2700)))]
  if nome == 'cavalo': G += crina(P, N, F, W, B, 210)
  g = junta(*G); _, jp = cKDTree(P).query(g[0]); pel = dict(P=g[0], N=g[1], U=np.c_[g[2][:, 0], g[2][:, 1]], C=np.c_[g[3], dor[jp]], W=g[4], F=g[5]); ml = dict(corpo0=dict(P=P, N=N, U=UV, W=W, F=F, C=mk(dor, chi)), corpo1=dict(P=P1, N=N1, U=UV1, W=W1, F=F1, C=mk(dor[j1], chi[j1])), pelo=pel)
  if 'olho' in d: o = olho_geo(d['olho'], V, dados, B); ml['olhos'] = dict(P=o[0], N=o[1], U=o[2], F=o[3], W=o[4])
  im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)); s2 = max(256, S // 2); orm = im(np.dstack([np.clip(At * 1.1, 0, 1), Rg, np.zeros_like(Rg)])).resize((s2, s2), Image.LANCZOS); os.makedirs(SCR + '/sai', exist_ok=True)
  glb(f'{SCR}/sai/{nome}.glb', B, ml, [im(C), im(nn * .5 + .5), orm], {'sela': d.get('sela'), 'pontas': {b[0]: b[3].round(4).tolist() for b in B}}); im(C).save(f'{SCR}/foto/t_{nome}.png'); print('ok', nome, os.path.getsize(f'{SCR}/sai/{nome}.glb') // 1024, 'KB')
if __name__ == '__main__':
  fios().save(SCR + '/bin/fios.png'); olhos_tex().save(SCR + '/bin/olhos.png')
  for n in sys.argv[1:]: print('##', n, flush=True); gerar(n)
