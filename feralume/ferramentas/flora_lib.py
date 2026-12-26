# Base da vegetação: lê glTF, rasteriza em ortográfica (C, via ctypes) para assar cartões e impostores, utilidades de imagem.
import os, json, ctypes, subprocess, numpy as np
from PIL import Image, ImageFilter
SCR = os.environ.get('FLORA_BRUTO', '/tmp/claude-0/s/637253342454/scratchpad/flora')
SAIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'mundo', 'flora')
_C = r'''
#include <math.h>
#include <stdint.h>
typedef struct{int w,h;const uint8_t*c;const uint8_t*a;const uint8_t*n;} T;
static inline int im(int a,int m){a%=m;return a<0?a+m:a;}
// p: x dir, y cima, z para o observador, em pixels (x,y) ; saídas: cor RGB, normal float3, z
void ras(int nt,const int32_t*idx,const int32_t*mat,const float*p,const float*n,const float*uv,const T*tx,int W,int H,uint8_t*cor,float*nor,float*zb,int32_t*id,const float*ao){
 for(int t=0;t<nt;t++){const int32_t*q=idx+3*t;const float*A=p+3*q[0],*B=p+3*q[1],*C=p+3*q[2];const T*X=tx+mat[t];
  float ar=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(fabsf(ar)<1e-9f)continue;
  int x0=(int)floorf(fminf(A[0],fminf(B[0],C[0]))),x1=(int)ceilf(fmaxf(A[0],fmaxf(B[0],C[0]))),y0=(int)floorf(fminf(A[1],fminf(B[1],C[1]))),y1=(int)ceilf(fmaxf(A[1],fmaxf(B[1],C[1])));
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>W-1)x1=W-1;if(y1>H-1)y1=H-1;
  const float*ua=uv+2*q[0],*ub=uv+2*q[1],*uc=uv+2*q[2];
  float e1[3],e2[3],tg[3],bt[3];for(int k=0;k<3;k++){e1[k]=B[k]-A[k];e2[k]=C[k]-A[k];}
  float du1=ub[0]-ua[0],dv1=ub[1]-ua[1],du2=uc[0]-ua[0],dv2=uc[1]-ua[1],r=du1*dv2-du2*dv1;r=r==0?0:(r>0?1:-1);
  for(int k=0;k<3;k++){tg[k]=(e1[k]*dv2-e2[k]*dv1)*r;bt[k]=-(e2[k]*du1-e1[k]*du2)*r;}
  float l=sqrtf(tg[0]*tg[0]+tg[1]*tg[1]+tg[2]*tg[2])+1e-12f;for(int k=0;k<3;k++)tg[k]/=l;l=sqrtf(bt[0]*bt[0]+bt[1]*bt[1]+bt[2]*bt[2])+1e-12f;for(int k=0;k<3;k++)bt[k]/=l;
  float ia=1/ar;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f;
   float b=((px-A[0])*(C[1]-A[1])-(C[0]-A[0])*(py-A[1]))*ia,c=((B[0]-A[0])*(py-A[1])-(px-A[0])*(B[1]-A[1]))*ia,a=1-b-c;if(a<0||b<0||c<0)continue;
   float z=a*A[2]+b*B[2]+c*C[2];int o=(H-1-y)*W+x;if(z<=zb[o])continue;
   float u=a*ua[0]+b*ub[0]+c*uc[0],v=a*ua[1]+b*ub[1]+c*uc[1];int tx_=im((int)floorf(u*X->w),X->w),ty=im((int)floorf(v*X->h),X->h),to=ty*X->w+tx_;
   if(X->a&&X->a[to]<110)continue;zb[o]=z;id[o]=mat[t];float K=ao?a*ao[q[0]]+b*ao[q[1]]+c*ao[q[2]]:1;for(int k=0;k<3;k++)cor[3*o+k]=(uint8_t)(X->c[3*to+k]*K);
   float N[3];for(int k=0;k<3;k++)N[k]=a*n[3*q[0]+k]+b*n[3*q[1]+k]+c*n[3*q[2]+k];
   if(X->n){float nx=X->n[3*to]/127.5f-1,ny=X->n[3*to+1]/127.5f-1,nz=X->n[3*to+2]/127.5f-1;for(int k=0;k<3;k++)N[k]=tg[k]*nx+bt[k]*ny+N[k]*nz;}
   float s=N[2]<0?-1:1;l=sqrtf(N[0]*N[0]+N[1]*N[1]+N[2]*N[2])+1e-9f;if(s<0){N[2]=-N[2];}
   nor[3*o]=N[0]/l;nor[3*o+1]=N[1]/l;nor[3*o+2]=N[2]/l;
  }}}
'''
_so = os.path.join(SCR, 'ras.so')
def _lib():
    c = os.path.join(SCR, 'ras.c')
    if not os.path.exists(_so) or open(c).read() != _C:
        open(c, 'w').write(_C); subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', c, '-o', _so, '-lm'])
    return ctypes.CDLL(_so)
class _T(ctypes.Structure): _fields_ = [('w', ctypes.c_int), ('h', ctypes.c_int), ('c', ctypes.c_void_p), ('a', ctypes.c_void_p), ('n', ctypes.c_void_p)]
class Tex:
    def __init__(s, cor, alfa=None, nor=None, lado=None, dx=False):
        def ab(f, m):
            if f is None: return None
            if isinstance(f, np.ndarray): return np.ascontiguousarray(f)
            i = Image.open(f)
            if m == 'L' and i.mode.startswith('I'): i = Image.fromarray((np.asarray(i, float) / 257).astype(np.uint8))
            i = i.convert(m); return np.ascontiguousarray(np.asarray(i.resize((lado, lado), Image.LANCZOS) if lado else i))
        s.c = ab(cor, 'RGB').copy(); s.a = ab(alfa, 'L'); s.n = ab(nor, 'RGB')
        h, w = s.c.shape[:2]
        for k in 'an':
            v = getattr(s, k)
            if v is not None and v.shape[:2] != (h, w): setattr(s, k, np.ascontiguousarray(np.asarray(Image.fromarray(v).resize((w, h)))))
    def ct(s): return _T(s.c.shape[1], s.c.shape[0], s.c.ctypes.data, s.a.ctypes.data if s.a is not None else None, s.n.ctypes.data if s.n is not None else None)
class Malha:
    """pos(n,3) nor(n,3) uv(n,2) idx(m,3) mat(m)"""
    def __init__(s, pos, nor, uv, idx, mat=0, **ex):
        s.pos = np.asarray(pos, np.float32).reshape(-1, 3); s.nor = np.asarray(nor, np.float32).reshape(-1, 3); s.uv = np.asarray(uv, np.float32).reshape(-1, 2); s.idx = np.asarray(idx, np.int32).reshape(-1, 3)
        s.mat = np.full(len(s.idx), mat, np.int32) if np.isscalar(mat) else np.asarray(mat, np.int32); s.ex = {k: np.asarray(v, np.float32) for k, v in ex.items()}
    @staticmethod
    def junta(L):
        L = [m for m in L if len(m.idx)]; o = np.cumsum([0] + [len(m.pos) for m in L]); ks = set().union(*[m.ex.keys() for m in L])
        return Malha(np.concatenate([m.pos for m in L]), np.concatenate([m.nor for m in L]), np.concatenate([m.uv for m in L]), np.concatenate([m.idx + a for m, a in zip(L, o)]), np.concatenate([m.mat for m in L]),
            **{k: np.concatenate([m.ex.get(k, np.zeros(len(m.pos), np.float32)) for m in L]) for k in ks})
    def move(s, R=None, t=0, e=1):
        R = np.eye(3) if R is None else np.asarray(R); return Malha((s.pos * e) @ R.T + t, s.nor @ R.T, s.uv, s.idx, s.mat, **s.ex)
def rasteriza(m, tex, caixa, W, H, ss=3, R=None):
    """caixa=(x0,x1,y0,y1) em metros; R gira o mundo para a vista (linhas: direita, cima, para o observador). devolve cor(float 0..1), alfa, normal(-1..1), prof(m), id"""
    lib = _lib(); w, h = W * ss, H * ss; P = m.pos if R is None else m.pos @ np.asarray(R, np.float32).T; N = m.nor if R is None else m.nor @ np.asarray(R, np.float32).T
    x0, x1, y0, y1 = caixa; P = np.ascontiguousarray(np.stack([(P[:, 0] - x0) / (x1 - x0) * w, (P[:, 1] - y0) / (y1 - y0) * h, P[:, 2] / (x1 - x0) * w], 1), np.float32); N = np.ascontiguousarray(N, np.float32)
    cor = np.zeros((h, w, 3), np.uint8); nor = np.zeros((h, w, 3), np.float32); zb = np.full((h, w), -1e9, np.float32); idb = np.full((h, w), -1, np.int32)
    ts = (_T * len(tex))(*[t.ct() for t in tex]); idx = np.ascontiguousarray(m.idx, np.int32); mt = np.ascontiguousarray(m.mat, np.int32); uv = np.ascontiguousarray(m.uv, np.float32)
    ao_ = np.ascontiguousarray(m.ex['ao'], np.float32) if 'ao' in m.ex else None
    pt = lambda a: a.ctypes.data_as(ctypes.c_void_p)
    lib.ras(len(idx), pt(idx), pt(mt), pt(P), pt(N), pt(uv), ts, w, h, pt(cor), pt(nor), pt(zb), pt(idb), pt(ao_) if ao_ is not None else None)
    a = (zb > -1e8).astype(np.float32); red = lambda v: v.reshape(H, ss, W, ss, -1).mean((1, 3)); A = red(a)[..., 0]; d = np.maximum(A, 1e-6)[..., None]
    lin = (cor / 255.) ** 2.2; C = (red(lin * a[..., None]) / d) ** (1 / 2.2); N = red(nor * a[..., None]) / d; N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-6)
    Z = red((np.where(a > 0, zb, 0) * a)[..., None])[..., 0] / d[..., 0] * (x1 - x0) / w
    return C, A, N, Z, idb
def dilata(C, A, n=64):
    """espalha a cor para fora do alfa (evita franja escura nos mipmaps)"""
    C = C.copy(); w = A[..., None].copy(); acc = C * w; pir = [(acc, w)]
    while min(pir[-1][0].shape[:2]) > 1:
        c, a = pir[-1]; H, W = c.shape[0] // 2, c.shape[1] // 2; f = lambda v: v[:H * 2, :W * 2].reshape(H, 2, W, 2, -1).mean((1, 3)); pir.append((f(c), f(a)))
    c, a = pir[-1]; r = c / np.maximum(a, 1e-6)
    for c, a in pir[-2::-1]:
        up = np.repeat(np.repeat(r, 2, 0), 2, 1)[:c.shape[0], :c.shape[1]]; k = np.clip(a * 1.0, 0, 1); own = c / np.maximum(a, 1e-6); r = own * k + up * (1 - k)
    return r
def borra(a, s): return np.asarray(Image.fromarray(a.astype(np.float32)).filter(ImageFilter.GaussianBlur(s)) if False else _g(a, s))
def _g(a, s):
    n = max(1, int(s * 2.5)); k = np.exp(-.5 * (np.arange(-n, n + 1) / s) ** 2); k /= k.sum(); f = lambda v, ax: np.apply_along_axis(lambda r: np.convolve(np.pad(r, n, 'edge'), k, 'valid'), ax, v); return f(f(a, 0), 1)
def cavidade(A, Z, s, k):
    """oclusão aproximada pela profundidade: o que está atrás da vizinhança escurece"""
    b = _g(Z * A, s) / np.maximum(_g(A, s), 1e-3); return np.clip(1 - np.maximum(b - Z, 0) * k, .35, 1.06)
def im8(a): return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
def gltf(nome, pasta=None):
    d = pasta or f'{SCR}/ph/{nome}'; g = json.load(open(f'{d}/{nome}.gltf')); bins = [open(f"{d}/{b['uri']}", 'rb').read() for b in g['buffers']]
    CT = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; n = NC[a['type']]; dt = np.dtype('<' + CT[a['componentType']]); st = v.get('byteStride', n * dt.itemsize); o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        if st == n * dt.itemsize: return np.frombuffer(bins[v['buffer']], dt, a['count'] * n, o).reshape(-1, n)
        return np.ndarray((a['count'], n), dt, bins[v['buffer']], o, (st, dt.itemsize)).copy()
    r = []
    for no in g['nodes']:
        if 'mesh' not in no: continue
        L = [Malha(acc(p['attributes']['POSITION']), acc(p['attributes']['NORMAL']), acc(p['attributes']['TEXCOORD_0']), acc(p['indices']), p['material']) for p in g['meshes'][no['mesh']]['primitives']]
        if 'scale' in no or 'rotation' in no:
            e = np.array(no.get('scale', [1, 1, 1])); x, y, z, w = no.get('rotation', [0, 0, 0, 1]); R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
            L = [m.move(R * e) for m in L]
        r.append((no.get('name'), Malha.junta(L)))
    im = []
    for m in g['materials']:
        i = lambda t: f"{d}/{g['images'][g['textures'][t['index']]['source']]['uri']}" if t else None
        im.append((m['name'], i(m['pbrMetallicRoughness'].get('baseColorTexture')), i(m.get('normalTexture'))))
    return r, im
def eul(rx=0, ry=0, rz=0):
    c, s = np.cos, np.sin; X = np.array([[1, 0, 0], [0, c(rx), -s(rx)], [0, s(rx), c(rx)]]); Y = np.array([[c(ry), 0, s(ry)], [0, 1, 0], [-s(ry), 0, c(ry)]]); Z = np.array([[c(rz), -s(rz), 0], [s(rz), c(rz), 0], [0, 0, 1]]); return Y @ X @ Z
