# Lê um GLB bruto e devolve malha única no espaço do jogo (metros, +y cima, +z frente, patas em y=0).
# uso: python feras_a_ler.py <nome>  -> ../ferasA/bin/<nome>.npz + imagem com grade para marcar as juntas
import bpy, numpy as np, sys, os, json
SCR = os.environ.get('SCR', '/tmp/claude-0/s/637253342454/scratchpad') + '/ferasA'
# giro em Y (graus), altura final (topo da cernelha ou total) e malhas ignoradas
FONTE = {
  'cavalo': dict(glb='cav3', giro=180, comp=2.62, fora=['Mesh_0', 'Sphere']),
  'lobo': dict(glb='lob1', giro=0, comp=1.72),
  'urso': dict(glb='urs4', giro=0, comp=2.45),
  'cervo': dict(glb='cer1', giro=90, comp=2.0),
  'rato': dict(glb='rat3', giro=0, comp=.62),
  'javali': dict(glb='jav2', giro=0, comp=1.65),
  'felino': dict(glb='lea1', giro=0, comp=2.35),
}
def ler(nome):
  f = FONTE[nome]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f"{SCR}/obj/glb/{f['glb']}.glb")
  dg = bpy.context.evaluated_depsgraph_get(); P, UV, T, M, mats = [], [], [], [], []; b = 0
  for o in bpy.context.scene.objects:
    if o.type != 'MESH' or any(o.name.startswith(x) or o.data.name.startswith(x) for x in f.get('fora', [])) or 'Icosphere' in o.name: continue
    e = o.evaluated_get(dg); m = e.to_mesh(); m.calc_loop_triangles(); W = np.array(e.matrix_world); n = len(m.vertices)
    co = np.empty(n * 3); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; co = np.c_[co[:, 0], co[:, 2], -co[:, 1]]
    lt = len(m.loop_triangles); tl = np.empty(lt * 3, int); m.loop_triangles.foreach_get('loops', tl); lv = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', lv)
    uv = np.zeros((len(m.loops), 2)); 
    if m.uv_layers: u = np.empty(len(m.loops) * 2); m.uv_layers[0].data.foreach_get('uv', u); uv = u.reshape(-1, 2)
    P.append(co[lv[tl]]); UV.append(uv[tl]); mi = len(mats); mats.append((o.name, o.data.materials[0].name if o.data.materials else '')); M.append(np.full(lt, mi)); print(o.name, lt, co.min(0).round(2), co.max(0).round(2), [i.name + str(tuple(i.size)) for mt in o.data.materials if mt for i in [nd.image for nd in mt.node_tree.nodes if nd.type == 'TEX_IMAGE' and nd.image]])
    e.to_mesh_clear()
  P = np.concatenate(P); UV = np.concatenate(UV); M = np.concatenate(M); a = np.radians(f['giro']); c, s = np.cos(a), np.sin(a); P = P @ np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]).T
  # solda vértices idênticos (pos+uv)
  k = np.round(np.c_[P, UV * np.ptp(P)], 5); _, ix, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); V = P[ix]; U = UV[ix]; T = inv.reshape(-1, 3)
  lo, hi = V.min(0), V.max(0); e = f['comp'] / (hi[2] - lo[2]); V = (V - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * e
  os.makedirs(SCR + '/img', exist_ok=True)
  for im in bpy.data.images:
    if im.size[0]: im.filepath_raw = f"{SCR}/img/{nome}_{im.name.replace('/', '_').split('.')[0]}.png"; im.file_format = 'PNG'; im.save()
  np.savez(f'{SCR}/bin/{nome}.npz', V=V, U=U, T=T, M=M, mats=json.dumps(mats)); return V, U, T, M
def grade(nome, V, T, passo=.1, px=900):
  from PIL import Image, ImageDraw
  n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); A = np.linalg.norm(n, axis=1); n /= A[:, None] + 1e-12
  rng = np.random.default_rng(1); ix = rng.choice(len(T), 900000, p=A / A.sum()); r = rng.random((len(ix), 2)); r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]; Q = V[T[ix, 0]] + (V[T[ix, 1]] - V[T[ix, 0]]) * r[:, :1] + (V[T[ix, 2]] - V[T[ix, 0]]) * r[:, 1:]; N = n[ix]
  lo, hi = V.min(0), V.max(0); e = px / (hi[2] - lo[2]); H = int((hi[1] - lo[1]) * e) + 40; W2 = int((hi[0] - lo[0]) * e) + 20; I = Image.new('RGB', (px + 60 + W2, H), (30, 32, 38)); a = np.array(I)
  def pinta(h, v, pro, luz, ox): o = np.argsort(pro); x = (h[o] * e + ox).astype(int); y = (H - 20 - v[o] * e).astype(int); g = (60 + 180 * np.clip(luz[o], 0, 1)).astype(np.uint8); ok = (x >= 0) & (x < a.shape[1]) & (y >= 0) & (y < H); a[y[ok], x[ok]] = g[ok][:, None]
  pinta(Q[:, 2] - lo[2], Q[:, 1], Q[:, 0], np.abs(N[:, 0]) * .6 + N[:, 1] * .4, 40); pinta(Q[:, 0] - lo[0], Q[:, 1], Q[:, 2], np.abs(N[:, 2]) * .6 + N[:, 1] * .4, px + 55)
  I = Image.fromarray(a); D = ImageDraw.Draw(I)
  for z in np.arange(np.ceil(lo[2] / passo) * passo, hi[2], passo): x = (z - lo[2]) * e + 40; D.line([x, 0, x, H], fill=(90, 120, 200) if abs(z) > 1e-6 else (255, 90, 90)); D.text((x + 1, H - 12), f'{z:.2f}'.replace('0.', '.'), fill='yellow')
  for y in np.arange(0, hi[1], passo): yy = H - 20 - y * e; D.line([0, yy, a.shape[1], yy], fill=(80, 110, 80)); D.text((1, yy - 11), f'{y:.2f}', fill='yellow')
  for x0 in np.arange(np.ceil(lo[0] / passo) * passo, hi[0], passo): x = (x0 - lo[0]) * e + px + 55; D.line([x, 0, x, H], fill=(90, 120, 200)); D.text((x + 1, H - 12), f'{x0:.2f}', fill='yellow')
  I.save(f'{SCR}/foto/g_{nome}.png')
if __name__ == '__main__':
  for n in sys.argv[1:]: print('##', n); V, U, T, M = ler(n); print(len(V), len(T), V.min(0).round(2), V.max(0).round(2)); grade(n, V, T, .1 if FONTE[n]['comp'] > 1 else .05)
