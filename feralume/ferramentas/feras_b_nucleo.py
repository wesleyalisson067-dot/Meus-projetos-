# Núcleo de escultura das Feras B: campo de distância (numba) -> malha -> decimação no Blender -> UV (xatlas) -> mapas assados direto do campo.
# Convenção: metros, y para cima, bicho olha para +z, esquerda do corpo = +x (sufixo _e; espelho = _d).
import numpy as np, math, os, json, struct, io, time, sys
from numba import njit, prange
from scipy.spatial import cKDTree
from scipy import ndimage as ndi
F = np.float64
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCR = os.environ.get('FERAS_B', '/tmp/claude-0/s/637253342454/scratchpad/feras_b')
def v(*a): return np.array(a, F)
def nz(a): a = np.asarray(a, F); return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t):
    t = np.asarray(t)[..., None] if np.ndim(t) else t
    return np.asarray(a) * (1 - t) + np.asarray(b) * t
def cor(h): h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]); return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def euler(rx, ry, rz):
    a, b, c = np.radians([rx, ry, rz]); X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]); Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]]); return Y @ X @ Z
def catmull(P, sub):
    P = np.asarray(P, F); n = len(P); out = []; pr = []
    for i in range(n - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, n - 1)]
        if i == 0: a = 2 * b - c
        if i == n - 2: d = 2 * c - b
        for j in range(sub):
            t = j / sub; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); pr.append(i + t)
    out.append(P[-1]); pr.append(n - 1.0); return np.array(out), np.array(pr)

# ---------- ruído ----------
@njit(cache=True, fastmath=True)
def _h(i, j, k, s):
    n = (i * 73856093) ^ (j * 19349663) ^ (k * 83492791) ^ (s * 2654435); n &= 0xffffffff
    n = ((n >> 13) ^ n) * 1274126177 & 0xffffffff; n = ((n >> 16) ^ n) & 0xffffffff
    n = (n * 2246822519) & 0xffffffff; n = (n >> 13) ^ n; return (n & 0xffffff) / 16777215.0
@njit(cache=True, fastmath=True)
def _vn(x, y, z, s):
    i = math.floor(x); j = math.floor(y); k = math.floor(z); a = x - i; b = y - j; c = z - k; i = int(i); j = int(j); k = int(k)
    u = a * a * a * (a * (a * 6 - 15) + 10); w = b * b * b * (b * (b * 6 - 15) + 10); q = c * c * c * (c * (c * 6 - 15) + 10)
    def L(p, r, t): return p + (r - p) * t
    return L(L(L(_h(i, j, k, s), _h(i + 1, j, k, s), u), L(_h(i, j + 1, k, s), _h(i + 1, j + 1, k, s), u), w), L(L(_h(i, j, k + 1, s), _h(i + 1, j, k + 1, s), u), L(_h(i, j + 1, k + 1, s), _h(i + 1, j + 1, k + 1, s), u), w), q) * 2 - 1
@njit(parallel=True, cache=True, fastmath=True)
def _fbm(P, f, o, s, cr):
    r = np.zeros(len(P), np.float32)
    for q in prange(len(P)):
        a = 1.0; t = 0.0; g = f; m = 0.0
        for i in range(o):
            n = _vn(P[q, 0] * g + i * 7.3, P[q, 1] * g - i * 3.1, P[q, 2] * g + i * 1.7, s + i)
            if cr: n = 1 - 2 * abs(n)
            t += n * a; m += a; a *= .5; g *= 2.03
        r[q] = t / m
    return r
def fbm(P, f=1., o=4, s=1, crista=False): return _fbm(np.asarray(P, F), f, o, s, crista)
@njit(parallel=True, cache=True, fastmath=True)
def _wor(P, f, s, jit):
    n = len(P); r = np.zeros((n, 3), np.float32)
    for q in prange(n):
        x = P[q, 0] * f; y = P[q, 1] * f; z = P[q, 2] * f; i = int(math.floor(x)); j = int(math.floor(y)); k = int(math.floor(z)); a = 1e9; b = 1e9; c = 0.0
        for di in range(-1, 2):
            for dj in range(-1, 2):
                for dk in range(-1, 2):
                    I = i + di; J = j + dj; K = k + dk; px = I + .5 + (_h(I, J, K, s) - .5) * jit - x; py = J + .5 + (_h(I, J, K, s + 9) - .5) * jit - y; pz = K + .5 + (_h(I, J, K, s + 17) - .5) * jit - z; d = px * px + py * py + pz * pz
                    if d < a: b = a; a = d; c = _h(I, J, K, s + 31)
                    elif d < b: b = d
        r[q, 0] = math.sqrt(a); r[q, 1] = math.sqrt(b); r[q, 2] = c
    return r
def celula(P, f=1., s=1, jit=1.): w = _wor(np.asarray(P, F), f, s, jit); return w[:, 0], w[:, 1] - w[:, 0], w[:, 2]

# ---------- campo ----------
# prim: [tipo, op, k, bx0,by0,bz0,bx1,by1,bz1, ...]; loft usa linhas i0..i1 do banco
@njit(cache=True, fastmath=True, inline='always')
def _k(a, b, c, e):
    a = abs(a) + 1e-9; b = abs(b) + 1e-9; c = abs(c) + 1e-9
    if e == 2.0: return math.sqrt(a * a + b * b + c * c)
    return (a ** e + b ** e + c ** e) ** (1 / e)
@njit(cache=True, fastmath=True)
def _loft(x, y, z, B, i0, i1):
    best = 1e9; bs = 0.0; bu = 0.0; bv = 0.0; bt = 0.0
    for i in range(i0, i1 - 1):
        ax = B[i, 0]; ay = B[i, 1]; az = B[i, 2]; dx = B[i + 1, 0] - ax; dy = B[i + 1, 1] - ay; dz = B[i + 1, 2] - az; L2 = dx * dx + dy * dy + dz * dz + 1e-12
        t0 = ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / L2; t = min(1.0, max(0.0, t0)); s = 1 - t
        qx = x - ax - dx * t; qy = y - ay - dy * t; qz = z - az - dz * t
        q2 = qx * qx + qy * qy + qz * qz; rm = B[i, 16]
        if best < 1e8 and best + rm > 0 and q2 > (best + rm) ** 2 * 1.0001: continue
        w = B[i, 9] * s + B[i + 1, 9] * t; hu = B[i, 10] * s + B[i + 1, 10] * t; hd = B[i, 11] * s + B[i + 1, 11] * t; e = B[i, 12] * s + B[i + 1, 12] * t
        rx = B[i, 3] * s + B[i + 1, 3] * t; ry = B[i, 4] * s + B[i + 1, 4] * t; rz = B[i, 5] * s + B[i + 1, 5] * t; ux = B[i, 6] * s + B[i + 1, 6] * t; uy = B[i, 7] * s + B[i + 1, 7] * t; uz = B[i, 8] * s + B[i + 1, 8] * t
        u = qx * rx + qy * ry + qz * rz; vv = qx * ux + qy * uy + qz * uz; c = abs(t0 - t) * math.sqrt(L2); h = hu if vv > 0 else hd; rc = min(w, h) * B[i, 14]
        a0 = u / w; b0 = vv / h; c0 = c / rc; k0 = _k(a0, b0, c0, e); g = _k(a0 / w, b0 / h, c0 / rc, 2.0); a2 = _k(a0, b0, c0, 2.0)
        if a2 < 1e-6: d = -min(w, h)
        else: d = (k0 - 1) * a2 / max(g, 1e-9) if k0 > 1e-6 else -min(w, h)
        d = max(d, -min(w, h))
        if d < best: best = d; bs = B[i, 13] * s + B[i + 1, 13] * t; bu = a0; bv = b0; bt = B[i, 15] * s + B[i + 1, 15] * t
    return best, bs, bu, bv, bt
@njit(cache=True, fastmath=True)
def _prim(x, y, z, p, B):
    T = p[0]
    if T == 0:
        a = x - p[9]; b = y - p[10]; c = z - p[11]; X = a * p[12] + b * p[13] + c * p[14]; Y = a * p[15] + b * p[16] + c * p[17]; Z = a * p[18] + b * p[19] + c * p[20]; r0 = p[21]; r1 = p[22]; r2 = p[23]
        k0 = math.sqrt((X / r0) ** 2 + (Y / r1) ** 2 + (Z / r2) ** 2); k1 = math.sqrt((X / r0 / r0) ** 2 + (Y / r1 / r1) ** 2 + (Z / r2 / r2) ** 2); m = min(r0, r1, r2)
        return (-m if k1 < 1e-9 else max(-m, k0 * (k0 - 1) / k1)), 0.0
    if T == 1:
        bx = p[12] - p[9]; by = p[13] - p[10]; bz = p[14] - p[11]; r1 = p[15]; r2 = p[16]; l2 = bx * bx + by * by + bz * bz + 1e-12; rr = r1 - r2; a2 = l2 - rr * rr; il = 1 / l2; ax = x - p[9]; ay = y - p[10]; az = z - p[11]; yy = ax * bx + ay * by + az * bz; zz = yy - l2
        vx = ax * l2 - bx * yy; vy = ay * l2 - by * yy; vz = az * l2 - bz * yy; x2 = vx * vx + vy * vy + vz * vz; y2 = yy * yy * l2; z2 = zz * zz * l2; k = (1 if rr > 0 else (-1 if rr < 0 else 0)) * rr * rr * x2; t = min(1.0, max(0.0, yy * il))
        if (1 if zz > 0 else -1) * a2 * z2 > k: return math.sqrt(x2 + z2) * il - r2, t
        if (1 if yy > 0 else -1) * a2 * y2 < k: return math.sqrt(x2 + y2) * il - r1, t
        return (math.sqrt(max(0.0, x2 * a2 * il)) + yy * rr) * il - r1, t
    if T == 3:
        a = x - p[9]; b = y - p[10]; c = z - p[11]; X = abs(a * p[12] + b * p[13] + c * p[14]) - p[21] + p[24]; Y = abs(a * p[15] + b * p[16] + c * p[17]) - p[22] + p[24]; Z = abs(a * p[18] + b * p[19] + c * p[20]) - p[23] + p[24]
        return math.sqrt(max(X, 0) ** 2 + max(Y, 0) ** 2 + max(Z, 0) ** 2) + min(max(X, Y, Z), 0.0) - p[24], 0.0
    d, s, u, w, t = _loft(x, y, z, B, int(p[9]), int(p[10])); return d, t
@njit(cache=True, fastmath=True)
def _campo1(x, y, z, P, B):
    d = 1e3
    for i in range(len(P)):
        p = P[i]; k = p[2]; ex = max(p[3] - x, 0.0, x - p[6]); ey = max(p[4] - y, 0.0, y - p[7]); ez = max(p[5] - z, 0.0, z - p[8]); lb = math.sqrt(ex * ex + ey * ey + ez * ez)
        if p[1] > 0:
            if lb > d + k: continue
            q, _ = _prim(x, y, z, p, B); h = max(k - abs(d - q), 0.0) / k if k > 0 else 0.0; d = min(d, q) - h * h * k * .25
        else:
            if lb > k - min(d, 0) + k: continue
            q, _ = _prim(x, y, z, p, B); q = -q; h = max(k - abs(d - q), 0.0) / k if k > 0 else 0.0; d = max(d, q) + h * h * k * .25
    return d
@njit(parallel=True, cache=True, fastmath=True)
def campo(Q, P, B):
    r = np.empty(len(Q), np.float32)
    for i in prange(len(Q)): r[i] = _campo1(Q[i, 0], Q[i, 1], Q[i, 2], P, B)
    return r
@njit(parallel=True, cache=True, fastmath=True)
def _vol(o, h, nx, ny, nz_, P, B):
    V = np.empty((nx, ny, nz_), np.float32); S = 6; bx = (nx + S - 1) // S; by = (ny + S - 1) // S; bz = (nz_ + S - 1) // S; D = S * h * .87 * 2.2
    for I in prange(bx):
        for J in range(by):
            for K in range(bz):
                c = _campo1(o[0] + (I * S + S / 2) * h, o[1] + (J * S + S / 2) * h, o[2] + (K * S + S / 2) * h, P, B)
                for i in range(I * S, min(nx, I * S + S)):
                    for j in range(J * S, min(ny, J * S + S)):
                        for k in range(K * S, min(nz_, K * S + S)): V[i, j, k] = c if abs(c) > D else _campo1(o[0] + i * h, o[1] + j * h, o[2] + k * h, P, B)
    return V
@njit(parallel=True, cache=True, fastmath=True)
def grad(Q, P, B, e):
    r = np.empty((len(Q), 3), np.float64)
    for i in prange(len(Q)):
        x, y, z = Q[i]; r[i, 0] = _campo1(x + e, y, z, P, B) - _campo1(x - e, y, z, P, B); r[i, 1] = _campo1(x, y + e, z, P, B) - _campo1(x, y - e, z, P, B); r[i, 2] = _campo1(x, y, z + e, P, B) - _campo1(x, y, z - e, P, B)
    return r / (2 * e)
@njit(parallel=True, cache=True, fastmath=True)
def _porprim(Q, P, B):
    D = np.empty((len(Q), len(P)), np.float32); T = np.empty((len(Q), len(P)), np.float32)
    for i in prange(len(Q)):
        for j in range(len(P)): a, b = _prim(Q[i, 0], Q[i, 1], Q[i, 2], P[j], B); D[i, j] = a; T[i, j] = b
    return D, T
@njit(parallel=True, cache=True, fastmath=True)
def _coord(Q, B, i0, i1):
    r = np.empty((len(Q), 4), np.float32)
    for i in prange(len(Q)): r[i] = np.array(_loft(Q[i, 0], Q[i, 1], Q[i, 2], B, i0, i1)[:4])
    return r
@njit(parallel=True, cache=True, fastmath=True)
def _ao(Q, N, P, B, raio, dirs):
    r = np.empty(len(Q), np.float32); m = len(dirs)
    for i in prange(len(Q)):
        o = 0.0; w = 0.0
        for j in range(m):
            dx, dy, dz = dirs[j]; c = dx * N[i, 0] + dy * N[i, 1] + dz * N[i, 2]
            if c < 0: dx = -dx; dy = -dy; dz = -dz; c = -c
            occ = 0.0
            for s in (.08, .25, .55, 1.0):
                t = raio * s; d = _campo1(Q[i, 0] + dx * t + N[i, 0] * raio * .02, Q[i, 1] + dy * t + N[i, 1] * raio * .02, Q[i, 2] + dz * t + N[i, 2] * raio * .02, P, B); occ = max(occ, min(1.0, max(0.0, (t * c * .6 - d) / (t * c * .6 + 1e-6))) * (1 - s * .55))
            o += occ * c; w += c
        r[i] = 1 - o / w
    return r
@njit(cache=True, fastmath=True)
def _raster(uv, F_, n):
    T = np.full((n, n), -1, np.int32); W = np.zeros((n, n, 3), np.float32)
    for f in range(len(F_)):
        a = uv[F_[f, 0]] * n - .5; b = uv[F_[f, 1]] * n - .5; c = uv[F_[f, 2]] * n - .5; A = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(A) < 1e-9: continue
        for y in range(max(0, int(math.floor(min(a[1], b[1], c[1])))), min(n - 1, int(math.ceil(max(a[1], b[1], c[1])))) + 1):
            for x in range(max(0, int(math.floor(min(a[0], b[0], c[0])))), min(n - 1, int(math.ceil(max(a[0], b[0], c[0])))) + 1):
                u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / A; w = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / A; q = 1 - u - w; m = min(u, w, q)
                if m >= -1e-4: T[y, x] = f; W[y, x, 0] = u; W[y, x, 1] = w; W[y, x, 2] = q
                elif T[y, x] < 0 and m * math.sqrt(abs(A)) > -1.0:
                    u = max(u, 0.0); w = max(w, 0.0); q = max(q, 0.0); z = u + w + q; T[y, x] = f; W[y, x, 0] = u / z; W[y, x, 1] = w / z; W[y, x, 2] = q / z
    return T, W

@njit(cache=True, fastmath=True)
def _tri(V, x, y, z):
    nx, ny, nz_ = V.shape; x = min(max(x, 0.0), nx - 1.001); y = min(max(y, 0.0), ny - 1.001); z = min(max(z, 0.0), nz_ - 1.001); i = int(x); j = int(y); k = int(z); a = x - i; b = y - j; c = z - k
    return ((V[i, j, k] * (1 - c) + V[i, j, k + 1] * c) * (1 - b) + (V[i, j + 1, k] * (1 - c) + V[i, j + 1, k + 1] * c) * b) * (1 - a) + ((V[i + 1, j, k] * (1 - c) + V[i + 1, j, k + 1] * c) * (1 - b) + (V[i + 1, j + 1, k] * (1 - c) + V[i + 1, j + 1, k + 1] * c) * b) * a
@njit(parallel=True, cache=True, fastmath=True)
def _projvol(Q, V, o, h, it, lim):  # projeta na superfície e devolve a normal, usando o volume já calculado
    P = Q.copy(); N = np.empty_like(Q)
    for q in prange(len(Q)):
        x = (Q[q, 0] - o[0]) / h; y = (Q[q, 1] - o[1]) / h; z = (Q[q, 2] - o[2]) / h; e = 1.0
        for t in range(it + 1):
            gx = (_tri(V, x + e, y, z) - _tri(V, x - e, y, z)) / (2 * h); gy = (_tri(V, x, y + e, z) - _tri(V, x, y - e, z)) / (2 * h); gz = (_tri(V, x, y, z + e) - _tri(V, x, y, z - e)) / (2 * h); l = gx * gx + gy * gy + gz * gz + 1e-9
            if t == it: break
            d = _tri(V, x, y, z); k = d / max(l, .05); m = abs(k) * math.sqrt(l); k *= min(1.0, lim / max(m, 1e-9)); x -= k * gx / h; y -= k * gy / h; z -= k * gz / h
        l = 1 / math.sqrt(l); P[q, 0] = o[0] + x * h; P[q, 1] = o[1] + y * h; P[q, 2] = o[2] + z * h; N[q, 0] = gx * l; N[q, 1] = gy * l; N[q, 2] = gz * l
    return P, N
@njit(parallel=True, cache=True, fastmath=True)
def _aovol(Q, N, V, o, h, raio, dirs):
    r = np.empty(len(Q), np.float32); m = len(dirs)
    for i in prange(len(Q)):
        ac = 0.0; w = 0.0
        for j in range(m):
            dx, dy, dz = dirs[j]; c = dx * N[i, 0] + dy * N[i, 1] + dz * N[i, 2]
            if c < 0: dx = -dx; dy = -dy; dz = -dz; c = -c
            occ = 0.0
            for s in (.08, .25, .55, 1.0):
                t = raio * s; x = (Q[i, 0] + dx * t + N[i, 0] * raio * .02 - o[0]) / h; y = (Q[i, 1] + dy * t + N[i, 1] * raio * .02 - o[1]) / h; z = (Q[i, 2] + dz * t + N[i, 2] * raio * .02 - o[2]) / h
                if x < 0 or y < 0 or z < 0 or x > V.shape[0] - 1 or y > V.shape[1] - 1 or z > V.shape[2] - 1: break
                d = _tri(V, x, y, z); occ = max(occ, min(1.0, max(0.0, (t * c * .6 - d) / (t * c * .6 + 1e-6))) * (1 - s * .55))
            ac += occ * c; w += c
        r[i] = 1 - ac / w
    return r

_img = {}
def material(nome):  # material escaneado CC0 (ambientCG): cor linear, relevo, aspereza
    if nome not in _img:
        from PIL import Image; b = f'{SCR}/mat/{nome}/{nome}_1K-JPG_'; g = lambda s: np.asarray(Image.open(b + s + '.jpg').convert('RGB'), np.float32) / 255
        c = g('Color'); _img[nome] = (np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32), g('Displacement')[..., 0], g('Roughness')[..., 0])
    return _img[nome]
def _bil(I, u, w):
    n = I.shape[0]; x = (u % 1) * n; y = (w % 1) * n; i = np.floor(x).astype(int); j = np.floor(y).astype(int); a = (x - i).astype(np.float32); b = (y - j).astype(np.float32)
    if I.ndim == 3: a = a[:, None]; b = b[:, None]
    i %= n; j %= n; I1 = (i + 1) % n; J1 = (j + 1) % n; return (I[j, i] * (1 - a) + I[j, I1] * a) * (1 - b) + (I[J1, i] * (1 - a) + I[J1, I1] * a) * b
def triplanar(I, p, n, esc):
    w = np.abs(n) ** 4; w = (w / w.sum(1, keepdims=True)).astype(np.float32); q = p / esc; r = [_bil(I, q[:, 2], -q[:, 1]), _bil(I, q[:, 0], q[:, 2]), _bil(I, q[:, 0], -q[:, 1])]
    return sum(r[i] * (w[:, i, None] if I.ndim == 3 else w[:, i]) for i in range(3))

# ---------- escamas: Voronoi centroidal com orientação e sobreposição ----------
class Escamas:
    def __init__(s, V, N, tam, fluxo, alonga=1.4, seed=1, it=7):
        # V,N: pontos densos da superfície (com densidade uniforme); tam(V)->tamanho; fluxo(V,N)->direção da ponta da escama
        g = np.random.default_rng(seed); t = np.maximum(tam(V), 1e-4); w = 1 / t ** 2; area = s_area(V); n = int(np.clip((area / len(V) * w).sum() * 1.05, 50, 60000)); c = g.choice(len(V), min(n, len(V) // 3), replace=False, p=w / w.sum()); C = V[c].copy(); wt = w / w.max()
        for _ in range(it):
            _, i = cKDTree(C).query(V, workers=-1); S = np.bincount(i, wt, len(C)); ok = S > 0
            for a in range(3): C[ok, a] = np.bincount(i, wt * V[:, a], len(C))[ok] / S[ok]
        _, j = cKDTree(V).query(C); s.C = V[j]; s.N = N[j]; s.t = t[j] * .62; d = fluxo(s.C, s.N); d = d - (d * s.N).sum(1, keepdims=True) * s.N; s.D = nz(d); s.L = nz(np.cross(s.N, s.D)); s.al = np.broadcast_to(np.asarray(alonga(s.C) if callable(alonga) else alonga, F), len(j)).copy(); s.r = g.random(len(j)); s.T = cKDTree(s.C); s.n = len(j)
    def __call__(s, p):  # -> (F1, borda F2-F1, a = -1..1 ao longo da escama, id, c lateral)
        k = 9; _, i = s.T.query(p, k=k, workers=-1); q = p[:, None] - s.C[i]; a = (q * s.D[i]).sum(2) / s.t[i]; c = (q * s.L[i]).sum(2) / s.t[i]; al = s.al[i]; d = np.sqrt((a / np.sqrt(al)) ** 2 + (c * np.sqrt(al)) ** 2 + ((q * s.N[i]).sum(2) / s.t[i] * .5) ** 2) - a * .16
        o = np.argpartition(d, 1, axis=1)[:, :2]; z = np.arange(len(p)); d0 = d[z, o[:, 0]]; d1 = d[z, o[:, 1]]; tr = d1 < d0; o0 = np.where(tr, o[:, 1], o[:, 0]); f1 = np.minimum(d0, d1); return f1, np.abs(d1 - d0), a[z, o0], i[z, o0], c[z, o0]
    def relevo(s, p, sobre=.5, quilha=0.):  # altura 0..1 (vezes o tamanho da escama) com borda, inclinação e quilha
        f, b, a, i, c = s(p); h = ss(0, .32, b) * .75 + .25 * (1 - np.minimum(f, 1) ** 2); h = h * (1 - sobre * .5 + sobre * .5 * np.clip(a, -1, 1)); h += quilha * np.exp(-(c / .16) ** 2) * ss(0, .3, b); return h * s.t[i], b, i, a
def s_area(V):  # área aproximada de uma nuvem densa e uniforme
    d, _ = cKDTree(V).query(V[::max(1, len(V) // 5000)], k=7); return float(np.mean(math.pi * d[:, 6] ** 2 / 6.5)) * len(V)

# ---------- escultura ----------
class Escultura:
    def __init__(s, id, h=.01):
        s.id = id; s.h = h; s.ossos = []; s.oi = {}; s.P = []; s.po = []; s.mats = []; s.B = []; s.lofts = {}; s.partes = []; s.meta = {}; s.densidade = None; s.foco = None; s.sig = []
    def osso(s, nome, pai, pos, m=0):
        s.oi[nome] = len(s.ossos); s.ossos.append([nome, pai, np.array(pos, F)])
        if m: d = lambda n: n[:-2] + '_d' if n and n.endswith('_e') else n; s.osso(d(nome), d(pai), np.array(pos, F) * [-1, 1, 1])
    def pos(s, n): return s.ossos[s.oi[n]][2].copy()
    def _add(s, p, ossos, mat, sig): s.P.append(p); s.po.append(ossos); s.mats.append(mat); s.sig.append(sig)
    def _esp(s, f, m):  # repete espelhado
        f(1)
        if m: f(-1)
    @staticmethod
    def _d(n, e): return n[:-2] + '_d' if e < 0 and isinstance(n, str) and n.endswith('_e') else n
    def ell(s, osso, c, r, rot=(0, 0, 0), k=.05, op=1, mat='corpo', m=0, sig=None):
        r = np.broadcast_to(np.array(r, F), 3)
        def f(e):
            C = np.array(c, F) * [e, 1, 1]; Q = euler(rot[0], rot[1] * e, rot[2] * e).T; ext = np.sqrt(((Q.T * r) ** 2).sum(1)); p = np.zeros(28); p[:3] = 0, op, max(k, 1e-5); p[3:6] = C - ext; p[6:9] = C + ext; p[9:12] = C; p[12:21] = Q.ravel(); p[21:24] = r; s._add(p, s._d(osso, e), mat, sig or min(r) * .35)
        s._esp(f, m)
    def caixa(s, osso, c, r, rot=(0, 0, 0), arred=.02, k=.02, op=1, mat='corpo', m=0, sig=None):
        r = np.array(r, F)
        def f(e):
            C = np.array(c, F) * [e, 1, 1]; Q = euler(rot[0], rot[1] * e, rot[2] * e).T; ext = np.abs(Q.T) @ r; p = np.zeros(28); p[:3] = 3, op, max(k, 1e-5); p[3:6] = C - ext; p[6:9] = C + ext; p[9:12] = C; p[12:21] = Q.ravel(); p[21:24] = r; p[24] = arred; s._add(p, s._d(osso, e), mat, sig or min(r) * .35)
        s._esp(f, m)
    def cap(s, osso, a, b, ra, rb=None, k=.05, op=1, mat='corpo', m=0, sig=None):
        rb = ra if rb is None else rb
        def f(e):
            A = np.array(a, F) * [e, 1, 1]; B = np.array(b, F) * [e, 1, 1]; p = np.zeros(28); p[:3] = 1, op, max(k, 1e-5); p[3:6] = np.minimum(A - ra, B - rb); p[6:9] = np.maximum(A + ra, B + rb); p[9:12] = A; p[12:15] = B; p[15] = ra; p[16] = rb; s._add(p, s._d(osso, e), mat, sig or min(ra, rb) * .5)
        s._esp(f, m)
    def loft(s, nome, est, cima=(0, 1, 0), sub=5, k=.05, op=1, mat='corpo', m=0, e=2., tampa=1., sig=None):
        # est: lista de (osso, (x,y,z), largura, altura_cima, altura_baixo[, expoente])
        for lado in ((1, -1) if m else (1,)):
            K = np.array([list(np.array(q[1], F) * [lado, 1, 1]) + [q[2], q[3], q[4], q[5] if len(q) > 5 else e] for q in est]); C, t = catmull(K, sub); C[:, 3:6] = np.maximum(C[:, 3:6], K[:, 3:6].min() * .5); T = nz(np.gradient(C[:, :3], axis=0)); up = np.array(cima, F) * [lado, 1, 1]; Rr = nz(np.cross(up, T)); U = np.cross(T, Rr); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C[:, :3], axis=0), axis=1))]
            i0 = len(s.B); s.B += [list(C[i, :3]) + list(Rr[i]) + list(U[i]) + [C[i, 3], C[i, 4], C[i, 5], C[i, 6], L[i], tampa, t[i], 1.05 * float(C[max(0, i - 1):i + 2, 3:6].max())] for i in range(len(C))]; p = np.zeros(28); r = C[:, 3:6].max(1)[:, None]; p[:3] = 2, op, max(k, 1e-5); p[3:6] = (C[:, :3] - r).min(0); p[6:9] = (C[:, :3] + r).max(0); p[9] = i0; p[10] = len(s.B); n = nome if lado > 0 else s._d(nome, -1); s.lofts[n] = (i0, len(s.B), L[-1]); s._add(p, [s._d(q[0], lado) for q in est], mat, sig or float(C[:, 3:6].min()) * .35)
    def fechar(s): s.PA = np.array(s.P); s.BA = np.array(s.B) if len(s.B) else np.zeros((1, 17))
    def d(s, Q): return campo(np.asarray(Q, F), s.PA, s.BA)
    def g(s, Q, e=None): return nz(grad(np.asarray(Q, F), s.PA, s.BA, e or s.h * .6))
    def coord(s, nome, Q): a, b, _ = s.lofts[nome]; return _coord(np.asarray(Q, F), s.BA, a, b)
    def projetar(s, Q, it=4, lim=None):
        Q = np.array(Q, F)
        for _ in range(it): d = s.d(Q); gr = grad(Q, s.PA, s.BA, s.h * .5); l2 = np.maximum((gr ** 2).sum(1), .05); st = (d / l2)[:, None] * gr; q = np.linalg.norm(st, axis=1, keepdims=True); st *= np.minimum(1, (lim or s.h * 4) / np.maximum(q, 1e-9)); Q -= st
        return Q
    def raio(s, o, d, L=3.):  # acha a superfície a partir de o na direção d
        o = np.array(o, F); d = nz(d); t = np.linspace(0, L, 1500); q = s.d(o + d * t[:, None]); i = np.argmax(q < 0) if q[0] > 0 else np.argmax(q > 0); return o + d * t[i]
    def mascaras(s, Q, suave=None):
        nomes = sorted(set(s.mats)); D, _ = _porprim(np.asarray(Q, F), s.PA, s.BA); op = s.PA[:, 1] > 0; r = {}; suave = suave or s.h * 2.5
        dm = np.stack([D[:, [i for i in range(len(s.P)) if s.mats[i] == n and op[i]] or [0]].min(1) if any(s.mats[i] == n and op[i] for i in range(len(s.P))) else np.full(len(Q), 1e3) for n in nomes], 1); w = np.exp(-(dm - dm.min(1, keepdims=True)) / suave); w /= w.sum(1, keepdims=True)
        for i, n in enumerate(nomes): r[n] = w[:, i]
        for n in nomes:  # recortes (boca, narina): perto da parede do corte
            c = [i for i in range(len(s.P)) if s.mats[i] == n and not op[i]]
            if c: r[n] = 1 - ss(0, suave, np.abs(D[:, c]).min(1) if False else np.maximum(D[:, c].min(1), 0))
        return r
    def mascaras_rapidas(s, Q):
        if s.HM is None: s.HM = s.mascaras(s.HV); s.HT = cKDTree(s.HV)
        d, i = s.HT.query(Q, k=4, workers=-1); w = 1 / (d + s.h * .15); w /= w.sum(1, keepdims=True); return {n: (a[i] * w).sum(1) for n, a in s.HM.items()}
    def pesos(s, Q):
        D, T = _porprim(np.asarray(Q, F), s.PA, s.BA); op = s.PA[:, 1] > 0; W = np.zeros((len(Q), len(s.ossos))); D = np.where(op[None], D, 1e3); dm = D.min(1, keepdims=True); E = np.exp(-(D - dm) / np.array(s.sig)[None])
        for j in range(len(s.P)):
            if not op[j]: continue
            o = s.po[j]
            if isinstance(o, str): W[:, s.oi[o]] += E[:, j]
            else:
                t = T[:, j]; i = np.clip(np.floor(t).astype(int), 0, len(o) - 1); f = t - i; ids = np.array([s.oi[x] for x in o]); z = np.arange(len(Q)); f = np.where(f < .5, ss(0, 1, f + .5), ss(0, 1, f - .5)); lo = (t - i) < .5
                W[z, ids[i]] += E[:, j] * np.where(lo, f, 1 - f); W[z, ids[np.where(lo, np.maximum(i - 1, 0), np.minimum(i + 1, len(o) - 1))]] += E[:, j] * np.where(lo, 1 - f, f)
        return W / W.sum(1, keepdims=True)
    def malhar(s, alvo):
        from skimage.measure import marching_cubes
        t0 = time.time(); op = s.PA[:, 1] > 0; lo = s.PA[op, 3:6].min(0) - 4 * s.h; hi = s.PA[op, 6:9].max(0) + 4 * s.h; n = np.ceil((hi - lo) / s.h).astype(int) + 1; V = _vol(lo, s.h, *n, s.PA, s.BA); L, q = ndi.label(V < 0)
        if q > 1: c = np.bincount(L.ravel()); c[0] = 0; V[(L > 0) & (L != c.argmax())] = s.h
        vt, fc, _, _ = marching_cubes(V, 0, spacing=(s.h,) * 3); vt = vt + lo; s.vol = V; s.vo = np.array(lo, F); fc = fc[:, ::-1] if _vol_sinal(vt, fc) < 0 else fc; s.HV, s.HN = _projvol(vt.astype(F), V, s.vo, s.h, 1, s.h); s.HF = fc; s.HM = None
        print(s.id, 'grade', n, 'alta', len(fc), f'{time.time() - t0:.1f}s', flush=True); v_, f_ = decimar(s.HV, fc, alvo, s.foco); s.LV, s.LN = _projvol(v_.astype(F), V, s.vo, s.h, 3, s.h); s.LF = f_; print(' baixa', len(f_), f'{time.time() - t0:.1f}s', flush=True)

    # ----- peças rígidas -----
    def parte(s, tipo, V, F_, S, osso, cor=(1, 1, 1), transl=0., proto=None, N=None, pesos=None, rnd=None):
        # S: (n,2) coordenadas da peça (ao longo, ao redor) usadas na pintura
        V = np.asarray(V, F); F_ = np.asarray(F_, np.int64); W = np.zeros((len(V), len(s.ossos)))
        if pesos is not None: W = pesos
        else: W[:, s.oi[osso]] = 1
        if N is None: N = normais(V, F_)
        s.partes.append(dict(tipo=tipo, V=V, F=F_, S=np.asarray(S, F), W=W, N=N, cor=np.broadcast_to(np.array(list(cor) + [transl], F), (len(V), 4)).copy(), proto=proto, rnd=np.random.default_rng(len(s.partes)).random() if rnd is None else rnd))
    def chifre(s, osso, pts, r, lados=7, an=6, tipo='chifre', achat=1., m=0, cor=(1, 1, 1), cima=(0, 1, 0), proto=None, ponta=0., pesos_ossos=None, fecha=True):
        # tubo afilado: pts = curva de controle, r = raio (número ou lista)
        C, t = catmull(np.asarray(pts, F), 8); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; L /= L[-1]; u = np.linspace(0, 1, an + 1) ** .9; C = np.stack([np.interp(u, L, C[:, i]) for i in range(3)], 1); T = nz(np.gradient(C, axis=0)); rr = np.array([r * max(1 - x, ponta) ** .8 for x in u]) if np.isscalar(r) else np.interp(u, np.linspace(0, 1, len(r)), r)
        for e in ((1, -1) if m else (1,)):
            V = []; S = []; ref = np.array(cima, F)
            if abs(T[0] @ nz(ref)) > .93: ref = v(0, 0, 1) if abs(T[0][2]) < .8 else v(1, 0, 0)
            X = nz(np.cross(ref, T[0]))
            for i in range(an + 1):
                X = nz(X - (X @ T[i]) * T[i]); Y = np.cross(T[i], X)
                if i == an and rr[i] < 1e-4 * 5 + rr[0] * .02: V.append(C[i]); S.append((1, .5)); break
                for j in range(lados + 1): a = 2 * math.pi * j / lados; V.append(C[i] + (X * math.cos(a) * achat + Y * math.sin(a)) * rr[i]); S.append((u[i], j / lados))
            Fc = []; q = lados + 1
            for i in range(an):
                for j in range(lados):
                    a = i * q + j; b = a + 1
                    if i == an - 1 and len(V) < (an + 1) * q: Fc.append((a, b, an * q))
                    else: Fc += [(a, b, b + q), (a, b + q, a + q)]
            V = np.array(V) * [e, 1, 1]; Fc = np.array(Fc); Fc = Fc[:, ::-1] if e < 0 else Fc; o = s._d(osso, e); W = None
            if pesos_ossos:
                W = np.zeros((len(V), len(s.ossos))); ids = [s.oi[s._d(x, e)] for x in pesos_ossos]; z = np.array([a for a, _ in S]) * len(ids) - .5; i = np.clip(np.floor(z).astype(int), 0, len(ids) - 1); f = np.clip(z - i, 0, 1); f = np.where(z < 0, 0, f)
                for a in range(len(V)): W[a, ids[i[a]]] += 1 - f[a]; W[a, ids[min(i[a] + 1, len(ids) - 1)]] += f[a]
            s.parte(tipo, V, Fc, S, o, cor, proto=proto, pesos=W, N=normais(V, Fc, solda=True))
    def olho(s, osso, c, r, olhar, m=0, tipo='olho', lados=14, an=6, cima=(0, 1, 0)):
        for e in ((1, -1) if m else (1,)):
            C = np.array(c, F) * [e, 1, 1]; Z = nz(np.array(olhar, F) * [e, 1, 1]); X = nz(np.cross(cima, Z)); Y = np.cross(Z, X); V = [C + Z * r]; S = [(0, 0)]
            for i in range(1, an + 1):
                a = i / an * 1.75
                for j in range(lados): b = 2 * math.pi * j / lados; q = X * math.cos(b) * math.sin(a) + Y * math.sin(b) * math.sin(a) + Z * math.cos(a); V.append(C + q * r); S.append((a * math.cos(b), a * math.sin(b)))
            Fc = [(0, 1 + j, 1 + (j + 1) % lados) for j in range(lados)]
            for i in range(an - 1):
                for j in range(lados): a = 1 + i * lados + j; b = 1 + i * lados + (j + 1) % lados; Fc += [(a, a + lados, b + lados), (a, b + lados, b)]
            V = np.array(V); s.parte(tipo, V, Fc, S, s._d(osso, e), N=nz(V - C), proto=tipo, rnd=0)
    def folha(s, osso, base, dir_, lado, comp, larg, tipo='pena', nl=4, curva=0., proto=None, cor=(1, 1, 1), transl=.3, dupla=True, abre=0., pesos=None, forma=None, torce=0.):
        # cartão curvo (pena, franja, nadadeira): dupla face
        D = nz(dir_); X = nz(np.array(lado, F) - (np.array(lado, F) @ D) * D); Nn = np.cross(X, D); V = []; S = []; Fc = []; p = np.array(base, F); th = 0
        for i in range(nl + 1):
            u = i / nl; w = larg * (forma(u) if forma else 1)
            for j in (-1, 0, 1): V.append(p + X * j * w * .5 + Nn * (-abs(j) * w * .10 + abre)); S.append((u, j * .5 + .5))
            a = curva * (u + .5 / nl); dd = D * math.cos(a) - Nn * math.sin(a); p = p + dd * comp / nl
        for i in range(nl):
            for j in range(2): a = i * 3 + j; Fc += [(a, a + 1, a + 4), (a, a + 4, a + 3)]
        V = np.array(V); Fc = np.array(Fc); N = normais(V, Fc)
        if (N.mean(0) @ Nn) < 0: Fc = Fc[:, ::-1]; N = -N
        s.parte(tipo, V, Fc, S, osso, cor, transl, proto, N=N, pesos=pesos)
        if dupla: s.parte(tipo, V.copy(), Fc[:, ::-1], S, osso, np.array(cor) * .92, transl, proto and proto + '#', N=-N, pesos=pesos, rnd=s.partes[-1]['rnd'])
    def grade(s, tipo, G, W=None, osso=None, cor=(1, 1, 1), transl=0., dupla=False, proto=None, S=None, esp=0.):
        # G (n,m,3): folha em grade; W (n,m,ossos)
        n, m, _ = G.shape; V = G.reshape(-1, 3); S = np.stack(np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing='ij'), -1).reshape(-1, 2) if S is None else S.reshape(-1, 2); Fc = []
        for i in range(n - 1):
            for j in range(m - 1): a = i * m + j; Fc += [(a, a + 1, a + m + 1), (a, a + m + 1, a + m)]
        Fc = np.array(Fc); N = normais(V, Fc); W = None if W is None else W.reshape(-1, len(s.ossos)); ar = np.linalg.norm(np.cross(V[Fc[:, 1]] - V[Fc[:, 0]], V[Fc[:, 2]] - V[Fc[:, 0]]), axis=1) > 1e-10; Fc = Fc[ar]
        s.parte(tipo, V + N * esp, Fc, S, osso, cor, transl, proto, N=N, pesos=W)
        if dupla: s.parte(tipo, V - N * esp, Fc[:, ::-1], S, osso, cor, transl, proto and proto + '#', N=-N, pesos=W, rnd=s.partes[-1]['rnd'])
    def cristal(s, osso, base, dir_, comp, r, lados=6, giro=0., achat=1., cor=(1, 1, 1), tipo='cristal', seed=0, proto=None, corpo=.68, W=None):
        g = np.random.default_rng(seed); D = nz(dir_); X = nz(np.cross(D, v(.31, .2, .93) if abs(D[2]) < .9 else v(1, 0, 0))); Y = np.cross(D, X); A = giro + np.arange(lados) * 2 * math.pi / lados + g.uniform(-.18, .18, lados); rr = r * g.uniform(.8, 1.12, lados); base = np.array(base, F); ap = base + D * comp + (X * g.uniform(-.3, .3) + Y * g.uniform(-.3, .3)) * r; hs = comp * corpo * g.uniform(.82, 1.12, lados); V = []; S = []; Fc = []; N = []
        an = [X * math.cos(a) * achat + Y * math.sin(a) for a in A]
        for j in range(lados):
            k = (j + 1) % lados; q = [base + an[j] * rr[j] * .8, base + an[k] * rr[k] * .8, base + D * hs[k] + an[k] * rr[k], base + D * hs[j] + an[j] * rr[j], ap]; n1 = nz(np.cross(q[1] - q[0], q[2] - q[0])); n2 = nz(np.cross(q[2] - q[3], ap - q[3])); b = len(V); V += q[:4] + [q[3], q[2], ap]; u = (j / lados, (j + 1) / lados); S += [(0, u[0]), (0, u[1]), (hs[k] / comp, u[1]), (hs[j] / comp, u[0]), (hs[j] / comp, u[0]), (hs[k] / comp, u[1]), (1, (u[0] + u[1]) / 2)]; N += [n1] * 4 + [n2] * 3; Fc += [(b, b + 1, b + 2), (b, b + 2, b + 3), (b + 4, b + 5, b + 6)]
        s.parte(tipo, V, Fc, S, osso, cor, N=np.array(N), proto=proto, pesos=W)

    # ----- montar, assar e gravar -----
    def montar(s, tex=1024, pad=3, normal_tex=None, chart=None):
        import xatlas
        t0 = time.time(); W = s.pesos(s.LV); W = suavizar(W, s.LV, s.LF, 4); N = s.LN; dens = s.densidade(s.LV) if s.densidade else np.ones(len(s.LV)); L = [dict(tipo='', V=s.LV, F=s.LF, S=np.zeros((len(s.LV), 2)), W=W, N=N, cor=np.tile([1, 1, 1, 0.], (len(s.LV), 1)), proto=None, rnd=0)] + s.partes
        # corpo: separa regiões por densidade de textura
        at = xatlas.Atlas(); ent = []; fd = dens[s.LF].mean(1); q = np.round(np.log2(fd) * 2) / 2
        for u in np.unique(q): f = s.LF[q == u]; vi, inv = np.unique(f, return_inverse=True); ent.append((0, vi, inv.reshape(-1, 3), 2. ** u))
        pr = {}
        for i, p in enumerate(L[1:], 1):
            if p['proto'] and p['proto'] in pr: continue
            if p['proto']: pr[p['proto']] = len(ent)
            else: pr[i] = len(ent)
            ent.append((i, np.arange(len(p['V'])), p['F'], (p.get('dens') or getattr(s, 'dens_partes', {}).get(p['tipo'], 1.))))
        for i, vi, f, k in ent: at.add_mesh((L[i]['V'][vi] * k).astype(np.float32), f.astype(np.uint32), L[i]['N'][vi].astype(np.float32))
        co = xatlas.ChartOptions(); po = xatlas.PackOptions(); co.max_iterations = 3; co.max_cost = 6.; co.normal_deviation_weight = 1.2; co.straightness_weight = 3.; co.normal_seam_weight = 1.
        for a, b in (chart or {}).items(): setattr(co, a, b)
        po.padding = pad; po.resolution = tex; po.bilinear = True; po.bruteForce = False
        # procura a densidade que cabe em 1 folha
        at.generate(co, po)
        if at.atlas_count > 1 or max(at.width, at.height) > tex * 1.02:
            pass
        w, h = at.width, at.height; esc = max(w, h); VS = []; FS = []; UV = []; ID = []; b0 = 0; mapa = {}
        for e, (i, vi, f, k) in enumerate(ent): vm, idx, uv = at.get_mesh(e) if not hasattr(at, '__getitem__') else at[e]; mapa[e] = (vm, idx, uv * [w / esc, h / esc] if uv.max() <= 1.001 else uv / esc)
        def junta(i, e):
            nonlocal b0
            ent_i, vi, f, k = ent[e]; vm, idx, uv = mapa[e]; o = vi[vm]; q = L[i]; a0, b0_, c0 = (q['V'][o[idx[:, z]]] for z in range(3)); idx = idx[:, ::-1] if (np.cross(b0_ - a0, c0 - a0) * q['N'][o[idx[:, 0]]]).sum() < 0 else idx; ID.append(np.stack([np.full(len(o), i), o], 1)); FS.append(idx.astype(np.int64) + b0); UV.append(uv); b0 += len(o)
        for e in range(len(ent)):
            if ent[e][0] == 0: junta(0, e)
        for i, p in enumerate(L[1:], 1): junta(i, pr[p['proto']] if p['proto'] else pr[i])
        ID = np.concatenate(ID); s.UV = np.concatenate(UV); s.F = np.concatenate(FS); pega = lambda c: np.concatenate([np.asarray(p[c]) for p in L])[np.cumsum([0] + [len(p['V']) for p in L])[ID[:, 0]] + ID[:, 1]]
        s.V = pega('V'); s.N = nz(pega('N')); s.W = pega('W'); s.C = pega('cor'); s.S = pega('S'); s.parteV = ID[:, 0]; s.L = L; s.tex = tex; s.util = at.get_utilization(0)
        print(' montado', len(s.F), 'tri', len(s.V), 'vert', at.chart_count, 'cartas', at.atlas_count, 'folhas', w, h, f'uso {s.util:.2f} {time.time() - t0:.1f}s', flush=True)
    def assar(s, pele, pecas, raio_ao=.25, dirs=14):
        """pele(p,n,m,s)->dict(cor,asp,brilho) ; pele.relevo(p,n,m)->altura em metros ; pecas[tipo](s,t,p,rnd)->(cor,asp,brilho,altura,alfa)"""
        t0 = time.time(); n = s.tex; prim_tri = np.zeros(len(s.F), bool)  # só os protótipos pintam
        vistos = set(); pt = s.parteV[s.F[:, 0]]
        for i, p in enumerate(s.L):
            ch = p['proto'] or i
            if ch in vistos: continue
            vistos.add(ch); prim_tri |= pt == i
        FF = s.F[prim_tri]; T, B = _raster(s.UV, FF, n); ys, xs = np.nonzero(T >= 0); f = FF[T[ys, xs]]; b = B[ys, xs].astype(F); I = lambda A: (A[f] * b[..., None]).sum(1); P = I(s.V); N = nz(I(s.N)); S = I(s.S); part = s.parteV[f[:, 0]]
        # base tangente idêntica à do three.js (perturbNormal2Arb)
        e1 = s.V[f[:, 1]] - s.V[f[:, 0]]; e2 = s.V[f[:, 2]] - s.V[f[:, 0]]; d1 = s.UV[f[:, 1]] - s.UV[f[:, 0]]; d2 = s.UV[f[:, 2]] - s.UV[f[:, 0]]; g_n = np.cross(e1, e2); a2 = np.maximum((g_n ** 2).sum(1, keepdims=True), 1e-24)
        gb = lambda w1, w2: (np.cross(e2, N) * w1[:, None] + np.cross(N, e1) * w2[:, None]) / np.sqrt(a2) * 1.  # gradiente projetado
        TT = gb(d1[:, 0], d2[:, 0]); BB = gb(d1[:, 1], d2[:, 1])  # v para baixo na imagem = v do glTF; three usa vNormalMapUv direto
        m = np.maximum((TT ** 2).sum(1), (BB ** 2).sum(1)) ** .5 + 1e-20; TT /= m[:, None]; BB /= m[:, None]
        col = np.zeros((len(P), 3)); asp = np.full(len(P), .8); bri = np.zeros(len(P)); alf = np.ones(len(P)); alvo = N.copy(); cav = np.ones(len(P)); org = part == 0
        if org.any():
            q = P[org]; nl = N[org]; pq, ns = _projvol(q, s.vol, s.vo, s.h, 3, s.h * 3); ms = s.mascaras_rapidas(pq); e = s.h * .12 if not hasattr(s, 'eps') else s.eps; ref = np.where(np.abs(ns[:, 1:2]) < .9, [[0, 1, 0]], [[1, 0, 0]]); t = nz(np.cross(ref, ns)); bt = np.cross(ns, t); rel = pele.relevo
            h0 = rel(pq, ns, ms); h1 = rel(pq + t * e, ns, ms); h2 = rel(pq + bt * e, ns, ms); dn = ns - np.clip((h1 - h0) / e, -2.5, 2.5)[:, None] * t - np.clip((h2 - h0) / e, -2.5, 2.5)[:, None] * bt; alvo[org] = nz(dn); r = pele(pq, ns, ms); col[org] = r['cor']; asp[org] = r['asp']; bri[org] = r['brilho']; cav[org] = r.get('cav', 1.)
            print(f'  pele {time.time() - t0:.1f}s', flush=True)
        # AO pelo campo
        g = np.random.default_rng(3); z = g.normal(size=(dirs, 3)); z = nz(z); ao = np.ones(len(P)); passo = 1; ao[:] = _aovol(P + N * s.h * .3, N, s.vol, s.vo, s.h, raio_ao, z)
        AOi = np.ones((n, n), np.float32); AOi[ys, xs] = ao; mk = np.zeros((n, n), np.float32); mk[ys, xs] = 1; AOi = ndi.gaussian_filter(AOi * mk, 1.2) / np.maximum(ndi.gaussian_filter(mk, 1.2), 1e-4); ao = AOi[ys, xs]; print(f'  oclusão {time.time() - t0:.1f}s', flush=True)
        for i in np.unique(part[~org]):
            k = part == i; p = s.L[i]; fn = pecas[p['tipo']]; S_ = S[k]; ds = 1e-3; r = fn(S_[:, 0], S_[:, 1], P[k], p['rnd']); hs = fn(S_[:, 0] + ds, S_[:, 1], P[k], p['rnd'])[3]; ht = fn(S_[:, 0], S_[:, 1] + ds, P[k], p['rnd'])[3]
            dhs = (np.broadcast_to(hs, len(S_)) - r[3]) / ds; dht = (np.broadcast_to(ht, len(S_)) - r[3]) / ds; fk = f[k]; Sa = s.S[fk]; E1 = e1[k]; E2 = e2[k]; Nk = N[k]; GN = g_n[k]; A2 = a2[k]
            grd = lambda j: (np.cross(E2, GN) * (Sa[:, 1, j] - Sa[:, 0, j])[:, None] + np.cross(GN, E1) * (Sa[:, 2, j] - Sa[:, 0, j])[:, None]) / A2
            G_ = grd(0) * dhs[:, None] + grd(1) * dht[:, None]; l = np.linalg.norm(G_, axis=1, keepdims=True); G_ *= np.minimum(1, 2.2 / np.maximum(l, 1e-9)); alvo[k] = nz(Nk - G_); col[k] = r[0]; asp[k] = r[1]; bri[k] = r[2]; alf[k] = r[4]
        # resolve n.x*T + n.y*B + n.z*N = alvo
        M = np.stack([TT, BB, N], 2); det = np.linalg.det(M); M[np.abs(det) < 1e-6] = np.eye(3); nt = np.linalg.solve(M, alvo[..., None])[..., 0]; nt = nz(nt); nt[:, 2] = np.maximum(nt[:, 2], .12); nt = nz(nt)
        def img(A, fundo):
            a = np.zeros((n, n) + A.shape[1:], np.float32); a[ys, xs] = A; vz = np.ones((n, n), bool); vz[ys, xs] = 0; d, ix = ndi.distance_transform_edt(vz, return_indices=True); r = a[ix[0], ix[1]]; r[d > 24] = fundo; return r
        srgb = np.where(col < .0031308, col * 12.92, 1.055 * np.clip(col, 0, 1) ** (1 / 2.4) - .055); s.I = dict(cor=img(np.concatenate([np.clip(srgb, 0, 1), alf[:, None]], 1), 0.), normal=img(nt * .5 + .5, np.array([.5, .5, 1])), orm=img(np.stack([np.clip(ao * cav, 0, 1), np.clip(asp, .04, 1), np.clip(bri, 0, 1)], 1), 1.)); s.alfa = bool((alf < .5).any()); print(f'  assado {time.time() - t0:.1f}s', flush=True)
    def gravar(s, q_cor=80, q_nor=84, orm=None, normal=None):
        from PIL import Image
        os.makedirs(f'{SCR}/bruto', exist_ok=True); im = {}
        for k, a in s.I.items():
            A = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); A.convert('RGB').save(f'{SCR}/bruto/{s.id}_{k}.png')
            if k == 'cor' and not s.alfa: A = A.convert('RGB')
            t = (orm if k == 'orm' else normal if k == 'normal' else None) or s.tex
            if t != s.tex: A = A.resize((t, t), Image.LANCZOS if k != 'cor' else Image.BICUBIC)
            b = io.BytesIO(); A.save(b, 'WEBP', quality={'cor': q_cor, 'normal': q_nor, 'orm': 78}[k], method=6, **({'alpha_quality': 60} if s.alfa and k == 'cor' else {})); im[k] = b.getvalue()
        glb(f'{SCR}/bruto/{s.id}.glb', s, im); os.system(f'node {R}/ferramentas/feras_b_empacotar.mjs {SCR}/bruto/{s.id}.glb {R}/assets/feras/monstros/{s.id}.glb'); print(' imagens KB', {k: len(b) // 1024 for k, b in im.items()})
        json.dump(dict(ossos=[[a, b, [round(float(x), 5) for x in c]] for a, b, c in s.ossos], **s.meta), open(f'{R}/assets/feras/monstros/{s.id}.json', 'w'), separators=(',', ':'))

def _vol_sinal(V, F_): a, b, c = V[F_[:, 0]], V[F_[:, 1]], V[F_[:, 2]]; return (a * np.cross(b, c)).sum()
def normais(V, F_, solda=False):
    n = np.cross(V[F_[:, 1]] - V[F_[:, 0]], V[F_[:, 2]] - V[F_[:, 0]]); N = np.zeros_like(V)
    for i in range(3): np.add.at(N, F_[:, i], n)
    if solda:
        _, inv = np.unique(np.round(V, 6), axis=0, return_inverse=True); inv = inv.ravel(); M = np.zeros((inv.max() + 1, 3)); np.add.at(M, inv, N); N = M[inv]
    return nz(N)
def suavizar(W, V, F_, it):
    import scipy.sparse as sp
    E = np.concatenate([F_[:, [0, 1]], F_[:, [1, 2]], F_[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); A = sp.coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (len(V), len(V))).tocsr(); A.data[:] = 1; A = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    for _ in range(it): W = .5 * W + .5 * (A @ W)
    return W
def decimar(V, F_, alvo, foco=None):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('m'); me.from_pydata(V.tolist(), [], F_.tolist()); ob = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, alvo / len(F_))
    if foco is not None:
        g = ob.vertex_groups.new(name='g'); w = np.clip(1 - foco(V), 0, 1); b = np.round(w * 20).astype(int)
        for i in np.unique(b): g.add(np.nonzero(b == i)[0].tolist(), i / 20, 'REPLACE')
        md.vertex_group = 'g'; md.vertex_group_factor = 1.
    d = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); d.calc_loop_triangles(); v_ = np.empty(len(d.vertices) * 3); d.vertices.foreach_get('co', v_); f = np.empty(len(d.loop_triangles) * 3, np.int32); d.loop_triangles.foreach_get('vertices', f); return v_.reshape(-1, 3), f.reshape(-1, 3).astype(np.int64)

def glb(cam, s, im):
    b = bytearray(); bv = []; ac = []
    def add(a, comp, tipo, alvo=None, mm=False, norm=False):
        while len(b) % 4: b.append(0)
        d = a.tobytes(); bv.append(dict(buffer=0, byteOffset=len(b), byteLength=len(d), **({'target': alvo} if alvo else {}))); b.extend(d); q = dict(bufferView=len(bv) - 1, componentType=comp, count=len(a), type=tipo)
        if mm: q['min'] = a.min(0).tolist(); q['max'] = a.max(0).tolist()
        if norm: q['normalized'] = True
        ac.append(q); return len(ac) - 1
    o4 = np.argsort(-s.W, 1)[:, :4]; w4 = np.take_along_axis(s.W, o4, 1); w4[w4 < .02] = 0; w4 /= w4.sum(1, keepdims=True); w8 = np.floor(w4 * 255 + .5).astype(int); w8[:, 0] += 255 - w8.sum(1); o4[w8 == 0] = 0
    at = dict(POSITION=add(s.V.astype('<f4'), 5126, 'VEC3', 34962, True), NORMAL=add(s.N.astype('<f4'), 5126, 'VEC3', 34962), TEXCOORD_0=add(s.UV.astype('<f4'), 5126, 'VEC2', 34962), COLOR_0=add((np.clip(s.C, 0, 1) * 255 + .5).astype('u1'), 5121, 'VEC4', 34962, norm=True), JOINTS_0=add(o4.astype('u1'), 5121, 'VEC4', 34962), WEIGHTS_0=add(w8.astype('u1'), 5121, 'VEC4', 34962, norm=True)); idx = add(s.F.astype('<u4').ravel(), 5125, 'SCALAR', 34963)
    nos = []; 
    for n, p, c in s.ossos: q = s.ossos[s.oi[p]][2] if p else np.zeros(3); nos.append(dict(name=n, translation=(c - q).tolist()))
    for i, (n, p, c) in enumerate(s.ossos):
        if p: nos[s.oi[p]].setdefault('children', []).append(i)
    ib = np.tile(np.eye(4, dtype='<f4'), (len(s.ossos), 1, 1))
    for i, (n, p, c) in enumerate(s.ossos): ib[i, 3, :3] = -c
    ibm = add(ib.reshape(-1, 16), 5126, 'MAT4'); nos.append(dict(name='malha', mesh=0, skin=0)); raiz = [i for i, o in enumerate(s.ossos) if not o[1]]; ims = []
    for k in ('cor', 'normal', 'orm'):
        while len(b) % 4: b.append(0)
        bv.append(dict(buffer=0, byteOffset=len(b), byteLength=len(im[k]))); b.extend(im[k]); ims.append(dict(bufferView=len(bv) - 1, mimeType='image/webp', name=k))
    J = dict(asset=dict(version='2.0', generator='feras_b'), extensionsUsed=['EXT_texture_webp'], extensionsRequired=['EXT_texture_webp'], scene=0, scenes=[dict(nodes=raiz + [len(nos) - 1])], nodes=nos, skins=[dict(joints=list(range(len(s.ossos))), inverseBindMatrices=ibm, skeleton=raiz[0])], meshes=[dict(name='lod0', primitives=[dict(attributes=at, indices=idx, material=0)])], materials=[dict(name=s.id, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicRoughnessTexture=dict(index=2), metallicFactor=0), normalTexture=dict(index=1), occlusionTexture=dict(index=2))], textures=[dict(extensions=dict(EXT_texture_webp=dict(source=i))) for i in range(3)], images=ims, buffers=[dict(byteLength=len(b))], bufferViews=bv, accessors=ac)
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); b += b'\0' * (-len(b) % 4)
    with open(cam, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(b)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(b), b'BIN\0') + bytes(b))
