// Física simples e rápida: caixas giradas em Y, rampas e cilindros numa grade. Serve para andar, escalar, câmera e IA.
const CEL = 16;
export class Fisica {
  constructor(terreno) { this.t = terreno; this.g = new Map(); this.n = 0; this._m = 0; }
  _ins(c) { c.id = ++this.n; c.m = 0; const R = c.R; c.cel = []; for (let i = Math.floor((c.x - R) / CEL); i <= Math.floor((c.x + R) / CEL); i++)for (let j = Math.floor((c.z - R) / CEL); j <= Math.floor((c.z + R) / CEL); j++) { const k = i * 65536 + j; let a = this.g.get(k); if (!a) this.g.set(k, a = []); a.push(c); c.cel.push(k); } return c; }
  // x,y,z = CENTRO DA BASE; l largura(x) a altura(y) p profundidade(z); ry giro. o: {solo:'pedra', escala:true, fantasma(só pisa), dados}
  caixa(x, y, z, l, a, p, ry = 0, o = {}) { return this._ins({ t: 0, x, y, z, hx: l / 2, h: a, hz: p / 2, ry, c: Math.cos(ry), s: Math.sin(ry), R: Math.hypot(l, p) / 2, solo: 'pedra', escala: true, ...o }); }
  // rampa/escada: topo sobe de y (em -z local) até y+a (em +z local)
  rampa(x, y, z, l, a, p, ry = 0, o = {}) { const c = this.caixa(x, y, z, l, a, p, ry, { escala: false, ...o, t: 1 }); return c; }
  cilindro(x, y, z, r, a, o = {}) { return this._ins({ t: 2, x, y, z, r, h: a, R: r, solo: 'madeira', escala: false, ...o }); }
  tirar(c) { for (const k of c.cel) { const a = this.g.get(k), i = a.indexOf(c); if (i >= 0) a.splice(i, 1); } }
  perto(x, z, r, f) { const m = ++this._m; for (let i = Math.floor((x - r) / CEL); i <= Math.floor((x + r) / CEL); i++)for (let j = Math.floor((z - r) / CEL); j <= Math.floor((z + r) / CEL); j++) { const a = this.g.get(i * 65536 + j); if (a) for (const c of a) if (c.m !== m) { c.m = m; if ((c.x - x) ** 2 + (c.z - z) ** 2 < (c.R + r) ** 2) f(c); } } }
  loc(c, x, z) { x -= c.x; z -= c.z; return [x * c.c - z * c.s, x * c.s + z * c.c]; } // mundo -> local
  mun(c, lx, lz) { return [c.x + lx * c.c + lz * c.s, c.z - lx * c.s + lz * c.c]; }
  topo(c, lz) { return c.t === 1 ? c.y + c.h * Math.min(1, Math.max(0, (lz + c.hz) / (2 * c.hz))) : c.y + c.h; }
  // superfície mais alta até y+degrau. devolve {y, solo, corpo}
  chao(x, z, y = 1e9, degrau = .5, r = .12) {
    let b = this.t ? this.t.altura(x, z) : -1e9, s = null, c0 = null; if (b > y + degrau + 6 && y < -100) b = -1e9;
    this.perto(x, z, r, c => { let t; if (c.t === 2) { if (Math.hypot(x - c.x, z - c.z) > c.r + r) return; t = c.y + c.h; } else { const [a, d] = this.loc(c, x, z); if (Math.abs(a) > c.hx + r || Math.abs(d) > c.hz + r) return; t = this.topo(c, d); } if (t <= y + degrau && t > b) { b = t; s = c.solo; c0 = c; } });
    return { y: b, solo: s || (this.t?.solo?.(x, z) ?? 'grama'), corpo: c0 };
  }
  // empurra um cilindro (p nos pés) para fora dos sólidos; devolve lista de {corpo,nx,nz}
  empurrar(p, raio = .32, alt = 1.8, degrau = .5) {
    const H = []; for (let k = 0; k < 2; k++) this.perto(p.x, p.z, raio, c => {
      if (c.fantasma || p.y + alt <= c.y || p.y >= c.y + c.h) return;
      if (c.t === 2) { if (p.y + degrau >= c.y + c.h) return; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1e-5, f = c.r + raio - d; if (f > 0) { p.x += dx / d * f; p.z += dz / d * f; H.push({ corpo: c, nx: dx / d, nz: dz / d }); } return; }
      const [a, d] = this.loc(c, p.x, p.z); if (p.y + degrau >= this.topo(c, d)) return; const qx = Math.max(-c.hx, Math.min(c.hx, a)), qz = Math.max(-c.hz, Math.min(c.hz, d)); let nx = a - qx, nz = d - qz, l = Math.hypot(nx, nz), f;
      if (l > 1e-6) { if (l >= raio) return; nx /= l; nz /= l; f = raio - l; } else { const ex = c.hx - Math.abs(a), ez = c.hz - Math.abs(d); if (ex < ez) { nx = Math.sign(a) || 1; nz = 0; f = ex + raio; } else { nx = 0; nz = Math.sign(d) || 1; f = ez + raio; } }
      const wx = nx * c.c + nz * c.s, wz = -nx * c.s + nz * c.c; p.x += wx * f; p.z += wz * f; H.push({ corpo: c, nx: wx, nz: wz });
    }); return H;
  }
  // teto mais baixo acima de y
  teto(x, z, y) { let b = 1e9; this.perto(x, z, .1, c => { if (c.y < y + .3 || c.fantasma) return; if (c.t === 2) { if (Math.hypot(x - c.x, z - c.z) > c.r) return; } else { const [a, d] = this.loc(c, x, z); if (Math.abs(a) > c.hx || Math.abs(d) > c.hz) return; } if (c.y < b) b = c.y; }); return b; }
  // raio contra sólidos e terreno. o,d: {x,y,z} (d normalizado). devolve null ou {dist,x,y,z,nx,ny,nz,corpo}
  raio(o, d, max = 50, semTerreno = false) {
    let T = max, hit = null; const mx = o.x + d.x * max / 2, mz = o.z + d.z * max / 2;
    this.perto(mx, mz, Math.hypot(d.x, d.z) * max / 2 + .1, c => {
      if (c.fantasma) return; let ox, oz, dx, dz, X = c.hx, Z = c.hz; if (c.t === 2) { ox = o.x - c.x; oz = o.z - c.z; dx = d.x; dz = d.z; const A = dx * dx + dz * dz, B = ox * dx + oz * dz, C = ox * ox + oz * oz - c.r * c.r, q = B * B - A * C; if (q < 0 || A < 1e-9) return; const t = (-B - Math.sqrt(q)) / A, y = o.y + d.y * t; if (t > 0 && t < T && y > c.y && y < c.y + c.h) { T = t; hit = { nx: (ox + dx * t) / c.r, ny: 0, nz: (oz + dz * t) / c.r, corpo: c }; } return; }
      [ox, oz] = this.loc(c, o.x, o.z); dx = d.x * c.c - d.z * c.s; dz = d.x * c.s + d.z * c.c; let t0 = 0, t1 = T, n = null; for (const [p, v, a, b, k] of [[ox, dx, -X, X, 0], [o.y, d.y, c.y, c.y + c.h, 1], [oz, dz, -Z, Z, 2]]) { if (Math.abs(v) < 1e-9) { if (p < a || p > b) return; continue; } let u = (a - p) / v, w = (b - p) / v, s = -1; if (u > w) { [u, w] = [w, u]; s = 1; } if (u > t0) { t0 = u; n = [k, s]; } if (w < t1) t1 = w; if (t0 > t1) return; }
      if (!n) return; if (c.t === 1) { for (let t = t0; t < t1; t += .1) { if (o.y + d.y * t < this.topo(c, oz + dz * t)) { if (t < T) { T = t; hit = { nx: 0, ny: 1, nz: 0, corpo: c }; } return; } } return; }
      if (t0 < T) { T = t0; const l = [0, 0, 0]; l[n[0]] = n[1]; hit = { nx: l[0] * c.c + l[2] * c.s, ny: l[1], nz: -l[0] * c.s + l[2] * c.c, corpo: c }; }
    });
    if (this.t && !semTerreno && o.y > -100) { let p = 0; for (let t = .25; t < T; t += Math.max(.25, t * .03)) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < this.t.altura(x, z)) { let a = p, b = t; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; o.y + d.y * m < this.t.altura(o.x + d.x * m, o.z + d.z * m) ? b = m : a = m; } if (b < T) { T = b; hit = { nx: 0, ny: 1, nz: 0, corpo: null, terreno: true }; } break; } p = t; } }
    return hit && { ...hit, dist: T, x: o.x + d.x * T, y: o.y + d.y * T, z: o.z + d.z * T };
  }
  visao(a, b) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz) || 1; return !this.raio(a, { x: dx / l, y: dy / l, z: dz / l }, l - .3); }
}
