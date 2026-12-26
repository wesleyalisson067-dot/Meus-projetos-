// Leitura da geometria para o parkour (só matemática sobre Fisica; sem three, sem estado do jogador, roda em node).
// Convenção: n = normal da face apontando PARA FORA da parede; quem escala olha para -n; t = (nz,-nx) é a DIREITA de quem escala.
const EPS = 1e-4;
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const G = 14.5; // gravidade do jogo: um pouco acima da real para o salto ter peso e resposta
const _o = { x: 0, y: 0, z: 0 }, _d = { x: 0, y: 0, z: 0 };
export function raio(F, x, y, z, dx, dy, dz, max, semTerreno = true) { _o.x = x; _o.y = y; _o.z = z; _d.x = dx; _d.y = dy; _d.z = dz; return F.raio(_o, _d, max, semTerreno); }
const dentro = (F, c, x, z, r = 0) => { if (c.t === 2) return Math.hypot(x - c.x, z - c.z) <= c.r + r; const X = x - c.x, Z = z - c.z; return Math.abs(X * c.c - Z * c.s) <= c.hx + r && Math.abs(X * c.s + Z * c.c) <= c.hz + r; };
const topoEm = (F, c, x, z) => c.t === 1 ? F.topo(c, (x - c.x) * c.s + (z - c.z) * c.c) : c.y + c.h;
const escalavel_ = h => !!h && !!h.corpo && h.corpo.escala && h.corpo.t !== 1 && Math.abs(h.ny) < .3 && !h.corpo.barra;
export const escalavel = escalavel_;
// topo contínuo da parede que passa por (x,z) a partir da altura y, somando blocos empilhados
export function topoEmpilhado(F, x, z, y) {
  let t = y, c0 = null; for (let n = 0; n < 24; n++) { let b = t, q = null; F.perto(x, z, .05, c => { if (c.fantasma || !dentro(F, c, x, z)) return; const tp = topoEm(F, c, x, z); if (c.y <= t + .08 && tp > b + EPS) { b = tp; q = c; } }); if (!q) break; t = b; c0 = q; } return { y: t, corpo: c0 };
}
// vão livre acima de y em (x,z)
export function folga(F, x, z, y, r = .1) { let b = 99; F.perto(x, z, r, c => { if (c.fantasma || !dentro(F, c, x, z, r) || topoEm(F, c, x, z) <= y + .08) return; const f = Math.max(0, c.y - y); if (f < b) b = f; }); return b; }
// um corpo de raio r e altura h cabe com os pés em (x,y,z)?
export function cabe(F, x, y, z, r = .28, h = 1.7) {
  let ok = true; F.perto(x, z, r, c => {
    if (!ok || c.fantasma || c.y >= y + h || topoEm(F, c, x, z) <= y + .12) return; if (c.t === 2) { if (Math.hypot(x - c.x, z - c.z) < c.r + r - .02) ok = false; return; }
    const X = x - c.x, Z = z - c.z, a = X * c.c - Z * c.s, d = X * c.s + Z * c.c, ex = Math.max(0, Math.abs(a) - c.hx), ez = Math.max(0, Math.abs(d) - c.hz); if (ex * ex + ez * ez < (r - .02) ** 2) ok = false;
  }); return ok && !(F.t && F.t.altura(x, z) > y + .6);
}
/* varredura à frente: acha o primeiro obstáculo na direção (dx,dz) e mede topo, espessura e o que há depois.
   → {dist,x,z,nx,nz,corpo,topo,altura,espessura,depois,folga,escala,base} ou null */
const ALT = [.6, 1.05, 1.6, 2.2];
export function sondar(F, p, dx, dz, alcance = 1.2, e = 1) {
  let m = null; for (const a of ALT) { const h = raio(F, p.x, p.y + a * e, p.z, dx, 0, dz, alcance); if (h && h.corpo.t !== 1 && !h.corpo.barra && Math.abs(h.ny) < .3 && !(h.corpo.t === 2 && h.corpo.r < .22) && (!m || h.dist < m.dist - .04)) { m = h; m.base = a * e; } }
  if (!m || m.nx * dx + m.nz * dz > -.35) return null; const ix = m.x - m.nx * .1, iz = m.z - m.nz * .1, tp = topoEmpilhado(F, ix, iz, m.y); let esp = 0, dep = null;
  for (let s = .25; s <= 2.6; s += .2) { const y = F.chao(m.x - m.nx * s, m.z - m.nz * s, tp.y, .12, .02).y; if (y < tp.y - .45) { esp = s; dep = y; break; } } if (!esp) { esp = 99; dep = tp.y; }
  return { dist: m.dist, x: m.x, y: m.y, z: m.z, nx: m.nx, nz: m.nz, corpo: m.corpo, base: m.base, topo: tp.y, altura: tp.y - p.y, espessura: esp, depois: dep, folga: folga(F, ix, iz, tp.y, .04), escala: escalavel(m) };
}
// borda agarrável à frente com topo entre y0 e y1 → {x,y,z (quina), nx,nz,corpo,podeSubir}
export function bordaPerto(F, x, z, dx, dz, y0, y1, alcance = .8, rCorpo = .28, altC = 1.7) {
  let b = null; for (let i = 0; i < 4; i++) {
    const y = y0 + (y1 - y0) * (i / 3) - (i === 3 ? .04 : 0), h = raio(F, x, y, z, dx, 0, dz, alcance); if (!h || h.corpo.t === 1 || Math.abs(h.ny) > .3 || h.corpo.barra || h.corpo.semBorda || (h.corpo.t === 2 && h.corpo.r < .3)) continue;
    const tp = topoEmpilhado(F, h.x - h.nx * .06, h.z - h.nz * .06, y); if (tp.y < y0 || tp.y > y1 || (b && tp.y <= b.y) || folga(F, h.x - h.nx * .06, h.z - h.nz * .06, tp.y, .02) < .16) continue; b = { x: h.x, y: tp.y, z: h.z, nx: h.nx, nz: h.nz, corpo: h.corpo, dist: h.dist };
  } if (b) b.podeSubir = emPe(F, b, rCorpo, altC); return b;
}
// dá para ficar em pé (ou agachado) logo depois da quina? devolve o y do piso ou null
export function emPe(F, b, r = .28, h = 1.7) { const px = b.x - b.nx * (r + .12), pz = b.z - b.nz * (r + .12), c = F.chao(px, pz, b.y, .15, .02).y; if (c >= b.y - .5) return cabe(F, px, c, pz, r, h); const qx = b.x - b.nx * .12, qz = b.z - b.nz * .12; return F.chao(qx, qz, b.y, .1, .02).y > b.y - .1 && cabe(F, qx, b.y, qz, .1, h); }
// vindo de cima: a borda abaixo dos pés na direção (dx,dz), para descer pendurado
export function bordaAbaixo(F, p, dx, dz) {
  for (const s of [.45, .75, 1.05, 1.4]) { const x = p.x + dx * s, z = p.z + dz * s; if (F.chao(x, z, p.y, .1, .02).y > p.y - .9) continue; for (const q of [.25, .6]) { const h = raio(F, x, p.y - q, z, -dx, 0, -dz, s + .3); if (h && h.corpo.t !== 1 && Math.abs(h.ny) < .3) { const tp = topoEmpilhado(F, h.x - h.nx * .06, h.z - h.nz * .06, p.y - q); if (Math.abs(tp.y - p.y) < .5) return { x: h.x, y: tp.y, z: h.z, nx: h.nx, nz: h.nz, corpo: h.corpo, podeSubir: true }; } } return null; } return null;
}
// ---------- pegas: grade irregular e determinística na superfície (mesma parede → mesmas pegas, sempre)
const hash = (a, b, c) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const GX = .34, GY = .38;
export function faceDe(h) { const c = h.corpo; return c && c.t === 2 ? { nx: h.nx, nz: h.nz, cil: c, d: 0, k: c.id } : { nx: h.nx, nz: h.nz, cil: null, d: h.nx * h.x + h.nz * h.z, k: Math.round(Math.atan2(h.nx, h.nz) * 20) + Math.round((h.nx * h.x + h.nz * h.z) * 4) * 131 }; }
export const uDe = (f, x, z) => f.cil ? Math.atan2(x - f.cil.x, z - f.cil.z) * f.cil.r : x * f.nz - z * f.nx;
export function pontoFace(f, u, y, o) { if (f.cil) { const a = u / f.cil.r; o.nx = Math.sin(a); o.nz = Math.cos(a); o.x = f.cil.x + o.nx * f.cil.r; o.z = f.cil.z + o.nz * f.cil.r; } else { o.nx = f.nx; o.nz = f.nz; o.x = f.nx * f.d + f.nz * u; o.z = f.nz * f.d - f.nx * u; } o.y = y; return o; }
// pega mais próxima do ponto ideal (u,y)
export function pega(f, u, y, o) { const i0 = Math.round(u / GX), j0 = Math.round(y / GY); let m = 1e9; for (let i = i0 - 1; i <= i0 + 1; i++)for (let j = j0 - 1; j <= j0 + 1; j++) { const U = i * GX + (hash(i, j, f.k) - .5) * .2, Y = j * GY + (hash(j, i, f.k + 7) - .5) * .22, d = (U - u) ** 2 + (Y - y) ** 2; if (d < m) { m = d; o.u = U; o.y = Y; } } return o; }
/* Quatro membros que se revezam entre as pegas. me/md = mãos, pe/pd = pés.
   Cada membro: {x,y,z,nx,nz (posição atual no mundo), solto (sem apoio), movendo 0..1} */
const IDE = { me: [-.25, 1.72], md: [.25, 1.72], pe: [-.17, .34], pd: [.17, .34] }, ORDEM = ['md', 'pe', 'me', 'pd'];
export class Membros {
  constructor() { for (const k of ORDEM) this[k] = { x: 0, y: 0, z: 0, nx: 0, nz: 1, u: 0, h: 0, solto: false, movendo: 0, t: 1, dx: 0, dy: 0, dz: 0, de: { x: 0, y: 0, z: 0 }, al: { u: 0, y: 0 } }; this.vez = 0; this.pulso = 1; }
  _alvo(F, f, k, u, y, L, bordaY) { const m = this[k], mao = k[0] === 'm'; if (bordaY !== null && mao) { L.al.u = Math.round(u / .16) * .16; L.al.y = bordaY; } else pega(f, u, y, L.al); pontoFace(f, L.al.u, L.al.y, m._p ||= {}); const q = m._p; if (bordaY !== null && mao) { m.solto = false; return q; } let h = raio(F, q.x + q.nx * .3, q.y, q.z + q.nz * .3, -q.nx, 0, -q.nz, .5); if (!h) { L.al.u = u; L.al.y = y; pontoFace(f, u, y, q); h = raio(F, q.x + q.nx * .3, y, q.z + q.nz * .3, -q.nx, 0, -q.nz, .5); } m.solto = !h; if (!h) { q.x += q.nx * .12; q.z += q.nz * .12; } return q; }
  // põe os quatro nas pegas de uma vez (ao agarrar). suave: anima de onde estavam
  prender(F, f, p, e = 1, bordaY = null, suave = false) { const u = uDe(f, p.x, p.z); for (const k of ORDEM) { const m = this[k], q = this._alvo(F, f, k, u + IDE[k][0] * e, p.y + IDE[k][1] * e, m, bordaY); m.de.x = suave ? m.x : q.x; m.de.y = suave ? m.y : q.y; m.de.z = suave ? m.z : q.z; m.dx = q.x; m.dy = q.y; m.dz = q.z; m.nx = q.nx; m.nz = q.nz; m.t = suave ? 0 : 1; if (!suave) { m.x = q.x; m.y = q.y; m.z = q.z; } m.u = m.al.u; m.h = m.al.y; } }
  // vx (direita) e vy: velocidade desejada, para adiantar a próxima pega
  atualizar(dt, F, f, p, vx, vy, e = 1, bordaY = null) {
    const u = uDe(f, p.x, p.z), v = Math.hypot(vx, vy), dur = cl(.3 - v * .06, .13, .3); let mov = 0;
    for (const k of ORDEM) { const m = this[k]; if (m.t < 1) { m.t = Math.min(1, m.t + dt / dur); const s = m.t * m.t * (3 - 2 * m.t), a = Math.sin(m.t * Math.PI) * .1 * e; m.x = m.de.x + (m.dx - m.de.x) * s + m.nx * a; m.y = m.de.y + (m.dy - m.de.y) * s; m.z = m.de.z + (m.dz - m.de.z) * s + m.nz * a; m.movendo = 1 - Math.abs(m.t * 2 - 1); mov = Math.max(mov, m.movendo); } else m.movendo = 0; }
    for (let i = 0; i < 4; i++) { const k = ORDEM[(this.vez + i) % 4], m = this[k]; if (m.t < 1) continue; const par = k[0], outro = this[par + (k[1] === 'e' ? 'd' : 'e')]; if (outro.t < .8) continue; const L = v > .05 ? .2 * e / v : 0, U = u + IDE[k][0] * e + vx * L, Y = (bordaY !== null && par === 'm' ? bordaY : p.y + IDE[k][1] * e + vy * L); let du = U - m.u; if (f.cil) { const C = Math.PI * 2 * f.cil.r; du -= Math.round(du / C) * C; } const lim = (v > .05 ? .24 : .4) * e; if (du * du + (Y - m.h) ** 2 < lim * lim) continue; const q = this._alvo(F, f, k, U, Y, m, bordaY); m.de.x = m.x; m.de.y = m.y; m.de.z = m.z; m.dx = q.x; m.dy = q.y; m.dz = q.z; m.nx = q.nx; m.nz = q.nz; m.t = 0; m.u = m.al.u; m.h = m.al.y; this.vez = (ORDEM.indexOf(k) + 1) % 4; break; }
    this.pulso = .62 + .6 * mov; return this; // o corpo sobe em impulsos, no ritmo das mãos
  }
}
/* move quem escala. p = pés; r = distância corpo-parede; e = escala do corpo. Devolve evento:
   null | {ev:'borda',b} | {ev:'quina',face,x,y,z,externa} | {ev:'chao',y} | {ev:'beiral',b} | {ev:'fim'} e move p */
export function moverParede(F, f, p, vx, vy, dt, e = 1, r = .36, maos = 1.95) {
  const escalavel = f.livre ? h => !!h && h.corpo?.t === 2 : escalavel_; // livre: naga enroscada em coluna ou tronco
  const tx = f.nz, tz = -f.nx, s = Math.sign(vx), yc = p.y + 1.1 * e; let nx = p.x + tx * vx * dt, nz = p.z + tz * vx * dt, ny = p.y + vy * dt;
  if (s) { // quina interna
    const h = raio(F, p.x, yc, p.z, tx * s, 0, tz * s, r + .06); if (h && Math.abs(h.ny) < .3) { if (escalavel(h) && h.nx * f.nx + h.nz * f.nz < .8) return { ev: 'quina', face: faceDe(h), x: h.x + h.nx * r, y: p.y, z: h.z + h.nz * r, externa: false }; nx = p.x; nz = p.z; }
    else if (!escalavel(raio(F, nx + tx * s * .12, yc, nz + tz * s * .12, -f.nx, 0, -f.nz, r + .4)) && !escalavel(raio(F, nx + tx * s * .12, p.y + .5 * e, nz + tz * s * .12, -f.nx, 0, -f.nz, r + .4))) { // acabou a face: quina externa
      const ox = nx + tx * s * .75 - f.nx * (r + .4), oz = nz + tz * s * .75 - f.nz * (r + .4), q = raio(F, ox, yc, oz, -tx * s, 0, -tz * s, 1.2); if (escalavel(q)) { const X = q.x + q.nx * r, Z = q.z + q.nz * r; if (cabe(F, X, p.y + .3, Z, .2, 1.2 * e)) return { ev: 'quina', face: faceDe(q), x: X, y: p.y, z: Z, externa: true }; } nx = p.x; nz = p.z; }
  }
  if (vy > 0) { // teto ou beiral
    const h = raio(F, nx, p.y + 1.5 * e, nz, 0, 1, 0, .55 * e); if (h && h.corpo) { const c = h.corpo, y = c.y + Math.min(.12, c.h / 2), q = raio(F, nx + f.nx * 1.5, y, nz + f.nz * 1.5, -f.nx, 0, -f.nz, 1.6); if (q && Math.abs(q.ny) < .3) { const tp = topoEmpilhado(F, q.x - q.nx * .06, q.z - q.nz * .06, y); if (tp.y - p.y < 3 * e && tp.y > p.y + .8) { const b = { x: q.x, y: tp.y, z: q.z, nx: q.nx, nz: q.nz, corpo: q.corpo }; b.podeSubir = emPe(F, b); return { ev: 'beiral', b }; } } ny = p.y; }
  }
  if (vy < 0) { const c = F.chao(nx, nz, p.y, .1).y; if (ny <= c + .02) { p.x = nx; p.z = nz; p.y = c; return { ev: 'chao', y: c }; } if (!escalavel(raio(F, nx, ny + .9 * e, nz, -f.nx, 0, -f.nz, r + .5))) ny = p.y; }
  const h = raio(F, nx, ny + 1.1 * e, nz, -f.nx, 0, -f.nz, r + .6) || raio(F, nx, ny + .5 * e, nz, -f.nx, 0, -f.nz, r + .6); if (!escalavel(h)) return vx || vy ? { ev: 'fim' } : null;
  if (f.cil) { f.nx = h.nx; f.nz = h.nz; } else if (Math.abs(h.nx * f.nx + h.nz * f.nz - 1) > 1e-3 || h.corpo.t === 2 || Math.abs(h.nx * h.x + h.nz * h.z - f.d) > .01) Object.assign(f, faceDe(h));
  p.x = h.x + h.nx * r; p.z = h.z + h.nz * r; p.y = ny;
  if (vy >= 0) { const tp = topoEmpilhado(F, h.x - h.nx * .06, h.z - h.nz * .06, h.y); if (tp.y - p.y <= maos + .04 && folga(F, h.x - h.nx * .06, h.z - h.nz * .06, tp.y, .02) > .16) { const b = { x: h.x, y: tp.y, z: h.z, nx: h.nx, nz: h.nz, corpo: h.corpo }; b.podeSubir = emPe(F, b); return { ev: 'borda', b }; } }
  return null;
}
// anda pendurado na borda para o lado. b é atualizado no lugar. devolve null | {ev:'quina',b,externa} | {ev:'fim'}
export function moverBorda(F, b, passo, s, r = .36) {
  const tx = b.nz * s, tz = -b.nx * s, y = b.y - .06, ox = b.x + b.nx * r, oz = b.z + b.nz * r; let h = raio(F, ox, y, oz, tx, 0, tz, r + .05);
  const novo = (q, ext) => { const tp = topoEmpilhado(F, q.x - q.nx * .06, q.z - q.nz * .06, y); if (Math.abs(tp.y - b.y) > .4 || folga(F, q.x - q.nx * .06, q.z - q.nz * .06, tp.y, .02) < .16) return null; const o = { x: q.x, y: tp.y, z: q.z, nx: q.nx, nz: q.nz, corpo: q.corpo }; o.podeSubir = emPe(F, o); return ext === undefined ? o : { ev: 'quina', b: o, externa: ext }; };
  if (h && h.corpo.t !== 1 && Math.abs(h.ny) < .3) { const q = novo(h, false); if (q) { q.b.x += b.nx * r; q.b.z += b.nz * r; const k = raio(F, q.b.x + q.b.nx * r, y, q.b.z + q.b.nz * r, -q.b.nx, 0, -q.b.nz, r + .2); if (k) { q.b.x = k.x; q.b.z = k.z; } return q; } return { ev: 'fim' }; }
  h = raio(F, ox + tx * passo, y, oz + tz * passo, -b.nx, 0, -b.nz, r + .3); const adiante = raio(F, ox + tx * (passo + .14), y, oz + tz * (passo + .14), -b.nx, 0, -b.nz, r + .3);
  if (h && adiante) { const o = novo(h); if (!o) return { ev: 'fim' }; Object.assign(b, o); return null; }
  const q = raio(F, ox + tx * .9 - b.nx * (r + .35), y, oz + tz * .9 - b.nz * (r + .35), -tx, 0, -tz, 1.4); if (q && Math.abs(q.ny) < .3) { const k = novo(q, true); if (k) return k; } return { ev: 'fim' };
}
// ---------- saltos: arco balístico exato entre dois pontos
export function arco(D, dh, g = G, folgaY = .45, vMax = 99, Hmax = 1.25) { // se faltar velocidade, sobe mais (até Hmax) para ganhar tempo de voo
  let H = Math.max(folgaY + D * .07, dh + .4), vy, T; for (; ;) { vy = Math.sqrt(2 * g * H); T = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * g * dh))) / g; if (D / T <= vMax || H >= Hmax) break; H = Math.min(Hmax, H + .12); } return { vy, T, vh: D / T, H }; }
function arcoLivre(F, p, dx, dz, D, a, alt, g) { for (let i = 1; i < 6; i++) { const t = a.T * i / 6, x = p.x + dx * a.vh * t, z = p.z + dz * a.vh * t, y = p.y + a.vy * t - g * t * t / 2; if (!cabe(F, x, y + .15, z, .16, alt)) return false; } return true; }
const LEQUE = [0, .16, -.16, .34, -.34, .55, -.55];
/* melhor pouso na direção pedida. op: {vMax, subida (quanto acima pode pousar), queda, maos (alcance para agarrar), alt, borda:bool, barras:[]}
   → {tipo:'pouso'|'borda'|'barra', x,y,z, vx,vy,vz,T, b?, barra?, viga?} */
export function melhorPouso(F, p, dx, dz, op = {}) {
  const { vMax = 6.6, subida = 1, queda = 7, maos = 1.95, alt = 1.5, agarra = true, barras = null, g = G, min = 1.5, soViga = false } = op; let m = null, M = -1e9; const y0 = p.y;
  const prop = (tipo, x, y, z, nota, ex) => { const X = x - p.x, Z = z - p.z, D = Math.hypot(X, Z), a = arco(D, y - y0, g, .45, vMax, subida * 1.25); if (a.vh > vMax || nota <= M) return; const ux = X / (D || 1), uz = Z / (D || 1); if (!arcoLivre(F, p, ux, uz, D, a, alt, g)) return; M = nota; m = { tipo, x, y, z, vx: ux * a.vh, vy: a.vy, vz: uz * a.vh, T: a.T, ...ex }; };
  for (const an of LEQUE) {
    const c = Math.cos(an), s = Math.sin(an), ex = dx * c + dz * s, ez = -dx * s + dz * c; let vao = false, ant = null;
    for (let d = .5; d <= 9; d += .3) { const x = p.x + ex * d, z = p.z + ez * d, q = F.chao(x, z, y0 + subida, 0, .03), h = q.y - y0; if (h < -.9) { if (h < -queda || !q.corpo) vao = true; else if (!vao) vao = true; } if (d < min || !vao) { ant = h; continue; }
      if (h > -queda && h <= subida && (q.corpo || h > -queda * .6) && (ant === null || h > ant + .5 || h > -.9)) { // entrou numa superfície: pisa um pouco para dentro
        let pd = .1; for (; pd < .5; pd += .1) { const w = F.chao(p.x + ex * (d + pd), p.z + ez * (d + pd), y0 + subida, 0, .03).y; if (Math.abs(w - q.y) > .3) break; } const L = d + Math.max(.05, pd - .12) * (pd >= .5 ? 1 : .5), X = p.x + ex * L, Z = p.z + ez * L; if (cabe(F, X, q.y, Z, .2, alt)) prop('pouso', X, q.y, Z, 10 - Math.abs(an) * 9 - d * .35 + Math.min(0, h) * .45 + (pd < .5 ? 1 : 0), { corpo: q.corpo, viga: viga(q.corpo) }); break; }
      ant = h; }
    if (agarra && Math.abs(an) < .4) { const h = raio(F, p.x, y0 + 1.5, p.z, ex, 0, ez, 6.5) || raio(F, p.x, y0 + .4, p.z, ex, 0, ez, 6.5); if (h && h.corpo && h.corpo.t !== 1 && Math.abs(h.ny) < .3 && h.dist > 1.2) { const tp = topoEmpilhado(F, h.x - h.nx * .06, h.z - h.nz * .06, h.y), py = tp.y - maos; if (py - y0 < .95 && py - y0 > -queda) { const b = { x: h.x, y: tp.y, z: h.z, nx: h.nx, nz: h.nz, corpo: h.corpo }; b.podeSubir = emPe(F, b); prop('borda', h.x + h.nx * .36, py, h.z + h.nz * .36, 7.5 - Math.abs(an) * 9 - h.dist * .35, { b }); } } }
  }
  if (barras) for (const q of barras) { const X = q.x - p.x, Z = q.z - p.z, D = Math.hypot(X, Z); if (D < 1 || D > 7 || (X * dx + Z * dz) / D < .8) continue; prop('barra', q.x, q.y - maos, q.z, 11 - D * .3, { barra: q }); }
  return m;
}
// viga estreita? devolve o eixo {x,z} (unitário) e o centro, ou null
export function viga(c) { if (!c || c.t !== 0 || c.barra) return null; const lx = c.hx < c.hz, a = lx ? c.hx : c.hz, L = lx ? c.hz : c.hx; if (a > .24 || L < .8) return null; return lx ? { x: c.s, z: c.c, cx: c.x, cz: c.z, L } : { x: c.c, z: -c.s, cx: c.x, cz: c.z, L }; }
/* ponto de salto de fé: monte de feno registrado ou água funda abaixo. fenos: [{x,y,z,r?}] → {tipo:'feno'|'agua',x,y,z,feno,vx,vy,vz,T} */
export function saltoDeFe(F, p, dx, dz, fenos, quedaMin = 4.5, vMax = 6.5) {
  let m = null, M = -1e9; const av = (tipo, x, y, z, nota, feno) => { const X = x - p.x, Z = z - p.z, D = Math.hypot(X, Z), dh = y - p.y, vy = 5.2, T = (vy + Math.sqrt(vy * vy - 2 * G * dh)) / G, vh = D / T; if (vh > vMax || nota <= M) return; const u = 1 / (D || 1); for (let i = 1; i < 10; i++) { const t = T * i / 11; if (!cabe(F, p.x + X * i / 11, p.y + vy * t - G * t * t / 2, p.z + Z * i / 11, .2, 1.2)) return; } M = nota; m = { tipo, x, y, z, feno, vx: X * u * vh, vy, vz: Z * u * vh, T }; };
  for (const f of fenos || []) { const X = f.x - p.x, Z = f.z - p.z, D = Math.hypot(X, Z); if (p.y - f.y < quedaMin || D > 14 || D < .8 || (X * dx + Z * dz) / D < .72) continue; av('feno', f.x, f.y + .5, f.z, 20 + (X * dx + Z * dz) / D * 6 - D * .2, f); }
  if (F.t?.agua) for (let d = 2; d < 10; d += 1) { const x = p.x + dx * d, z = p.z + dz * d, a = F.t.agua(x, z), c = F.chao(x, z, a + .5, 0, .1).y; if (a > -1e8 && p.y - a >= quedaMin && a - c > 1.8) av('agua', x, a, z, 10 - Math.abs(d - 4.5), null); }
  return m;
}
// inclinação do terreno em (x,z): devolve a normal em o
export function normalChao(F, x, z, o, e = .45) { const t = F.t; if (!t) { o.x = o.z = 0; o.y = 1; return o; } const X = t.altura(x - e, z) - t.altura(x + e, z), Z = t.altura(x, z - e) - t.altura(x, z + e), l = Math.hypot(X, 2 * e, Z); o.x = X / l; o.y = 2 * e / l; o.z = Z / l; return o; }
