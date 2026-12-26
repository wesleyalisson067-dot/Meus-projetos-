# Monta os 12 materiais do chão: cor_NN.webp (1024, brilho grande achatado contra repetição) e rel_NN.webp (mosaico cinza 2x2: normal x, normal y, altura, rugosidade; 512 cada)
# uso: python ferramentas/terreno_texturas.py <pasta temporária>
import sys, os, io, zipfile, requests, numpy as np
from PIL import Image
from scipy import ndimage as ni
T = sys.argv[1] + '/mat/'; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/mundo/terreno/'); os.makedirs(T, exist_ok=True); H = {'User-Agent': 'Mozilla/5.0'}
# nome, fonte, brilho alvo (média linear aprox. em sRGB 0..1 ou None), saturação, contraste
M = [('forrest_ground_01', 'ph', (.36, .39, .21), 1), ('leafy_grass', 'ph', (.47, .44, .27), 1), ('forest_leaves_03', 'ph', (.27, .22, .14), 1), ('forest_ground_04', 'ph', (.43, .36, .28), 1), ('aerial_rocks_02', 'ph', (.40, .385, .36), 1.1), ('cliff_side', 'ph', None, 1),
     ('dark_rock_02', 'ph', (.20, .185, .18), 1.2), ('Snow010A', 'acg', (.87, .89, .92), 1), ('Ground080', 'acg', (.72, .59, .41), 1), ('brown_mud_03', 'ph', (.27, .23, .17), 1), ('burned_ground_01', 'ph', (.245, .225, .215), .9), ('ganges_river_pebbles', 'ph', (.45, .43, .40), 1)]
def pega(n, f):
    p = T + n
    if not os.path.exists(p + '_c.png'):
        if f == 'ph':
            a = requests.get('https://api.polyhaven.com/files/' + n, headers=H).json(); im = {}
            for k, c in (('Diffuse', 'c'), ('nor_gl', 'n'), ('Displacement', 'h'), ('Rough', 'r')): im[c] = Image.open(io.BytesIO(requests.get(a[k]['1k']['jpg' if 'jpg' in a[k]['1k'] else 'png']['url'], headers=H).content))
        else:
            z = zipfile.ZipFile(io.BytesIO(requests.get(f'https://ambientcg.com/get?file={n}_1K-JPG.zip', headers=H).content)); im = {c: Image.open(io.BytesIO(z.read(next(q for q in z.namelist() if q.endswith(k))))) for k, c in (('Color.jpg', 'c'), ('NormalGL.jpg', 'n'), ('Displacement.jpg', 'h'), ('Roughness.jpg', 'r'))}
        for c, i in im.items(): (i if i.mode in ('RGB', 'L') else i.convert('RGB') if c in 'cn' else Image.fromarray((np.array(i).astype(float) / max(1, np.array(i).max()) * 255).astype(np.uint8))).save(f'{p}_{c}.png')
    return {c: Image.open(f'{p}_{c}.png') for c in 'cnhr'}
tot = 0
for k, (n, f, alvo, ct) in enumerate(M):
    m = pega(n, f); c = np.array(m['c'].convert('RGB').resize((1024, 1024), 3)).astype(float) / 255; g = c.mean(2, keepdims=True); b = ni.gaussian_filter(c, (110, 110, 0), mode='wrap'); med = c.mean((0, 1)); c = c * lerp if 0 else c * (med / np.maximum(b, .02)) ** (.75 if k != 5 else .4)
    if ct != 1: c = med + (c - med) * ct
    if alvo: c = c * (np.array(alvo) / c.mean((0, 1))) if k != 7 else np.clip(np.array(alvo) + (c - c.mean((0, 1))) * .8, 0, 1)
    if k == 4: l = c.mean(2, keepdims=True); c = l * .62 + c * .38; c *= np.array([1.02, 1, .965])
    if k == 10: l = c.mean(2, keepdims=True); c = l * .8 + c * .2; c = np.where(c > .34, .34 + (c - .34) * .35, c)
    s = O + f'cor_{k:02d}.webp'; Image.fromarray((np.clip(c, 0, 1) * 255).round().astype(np.uint8)).save(s, quality=80, method=6)
    q = lambda i: np.array(i.resize((512, 512), 3)).astype(float); nn = q(m['n'].convert('RGB')); h = q(m['h'].convert('L')); h = h - ni.gaussian_filter(h, 60, mode='wrap'); lo, hi = np.percentile(h, (1, 99)); h = np.clip((h - lo) / (hi - lo + 1e-6), 0, 1) * 255
    r = np.vstack([np.hstack([nn[..., 0], nn[..., 1]]), np.hstack([h, q(m['r'].convert('L'))])]); s2 = O + f'rel_{k:02d}.webp'; Image.fromarray(r.round().astype(np.uint8)).save(s2, quality=82, method=6); a = os.path.getsize(s), os.path.getsize(s2); tot += sum(a); print(k, n, a, 'rug', r[512:, 512:].mean() / 255)
print('MB', tot / 1e6)
