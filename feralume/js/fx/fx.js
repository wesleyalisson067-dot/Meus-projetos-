// Efeitos: partículas em lote (2 desenhos), faíscas em riscos, rastro de arma, sangue moderado, poeira, flechas e poderes de lume.
// new Fx({ cena, camera, q, fisica, J }); a cada quadro fx.atualizar(dt) (dt do jogo, depois de J.combate.atualizar).
import * as THREE from 'three';
import { cadaHostil } from '../combate.js';
import { PODERES } from '../rpg/classes.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const rnd = (a, b) => a + Math.random() * (b - a);
const COR = {}, cor = h => h?.isColor ? h : (COR[h] ||= new THREE.Color(h));
const ELEM = { vento: '#bfe8df', raio: '#b9d4ff', fogo: '#ff7a24', agua: '#7cc6ff', sombra: '#8a55c8', luz: '#ffe39a', fisico: '#d8c6a0' };
const SOLO = { grama: '#7d7a55', terra: '#8a6c4c', pedra: '#9a958c', areia: '#c7ab76', neve: '#eef3f8', lama: '#4f3d2b', cinza: '#77716c', madeira: '#8c6b45', agua: '#cfe4ef' };
const TRAS = V(-1, 0, 0); // a ponta da flecha de gente/armas.js aponta para -x
const a1 = V(), a2 = V(), a3 = V(), a4 = V();

// ---------- partículas: um THREE.Points por modo de mistura, buffers fixos
class Lote {
  constructor(cena, n, aditivo) {
    this.n = n; this.i = 0; this.P = []; for (let i = 0; i < n; i++) this.P.push({ t: 1, v: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, at: 0, s: 0, s2: 0, a: 1 });
    const g = this.geo = new THREE.BufferGeometry(), at = (nome, k) => { const b = new THREE.BufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(nome, b); return b; };
    this.pos = at('position', 3); this.cor = at('aCor', 4); this.tam = at('aTam', 1);
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uEsc: { value: 600 } },
      vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec4 aCor; attribute float aTam; uniform float uEsc; varying vec4 vC;
        void main(){ vC=aCor; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=min(160.,aTam*uEsc/max(.1,-mv.z));
        #include <logdepthbuf_vertex>\n }`,
      fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying vec4 vC;
        void main(){
        #include <logdepthbuf_fragment>\n float d=length(gl_PointCoord-.5)*2.; float a=vC.a*smoothstep(1.,${aditivo ? '0.' : '.35'},d); if(a<.01)discard; gl_FragColor=vec4(vC.rgb,a);
        #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }`,
    });
    const m = this.m = new THREE.Points(g, this.mat); m.frustumCulled = false; m.renderOrder = 5; cena.add(m); this.vivos = 0;
  }
  nova(x, y, z, vx, vy, vz, vida, s, s2, c, a = 1, g = 0, at = 0) {
    const k = this.i; this.i = (k + 1) % this.n; const p = this.P[k];
    p.t = 0; p.v = vida; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = s; p.s2 = s2; p.a = a; p.g = g; p.at = at;
    this.cor.array.set([c.r, c.g, c.b, 0], k * 4); this.vivos = Math.max(this.vivos, vida);
  }
  atualizar(dt, esc) {
    this.mat.uniforms.uEsc.value = esc; if (this.vivos <= 0) { this.m.visible = false; return; } this.m.visible = true; this.vivos -= dt;
    const P = this.pos.array, C = this.cor.array, T = this.tam.array;
    for (let i = 0; i < this.n; i++) {
      const p = this.P[i]; if (p.t >= p.v) { T[i] = 0; C[i * 4 + 3] = 0; continue; }
      p.t += dt; const k = cl(p.t / p.v), f = Math.exp(-p.at * dt); p.vx *= f; p.vz *= f; p.vy = p.vy * f - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; T[i] = p.s + (p.s2 - p.s) * k; C[i * 4 + 3] = p.a * Math.min(1, p.t * 30) * (1 - k * k);
    }
    this.pos.needsUpdate = this.cor.needsUpdate = this.tam.needsUpdate = true;
  }
}

// ---------- riscos (faíscas, raios, chuva de flechas): um LineSegments aditivo
class Riscos {
  constructor(cena, n) {
    this.n = n; this.i = 0; this.P = []; for (let i = 0; i < n; i++) this.P.push({ t: 1, v: 0, p: V(), d: V(), g: 0, c: null, len: 0, fixo: null });
    const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage); this.cor = new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('color', this.cor);
    this.m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.m.frustumCulled = false; this.m.renderOrder = 5; cena.add(this.m);
  }
  novo(p, d, vida, c, len = .04, g = 0, fim = null) { const k = this.P[this.i]; this.i = (this.i + 1) % this.n; k.t = 0; k.v = vida; k.p.copy(p); k.d.copy(d); k.c = c; k.len = len; k.g = g; k.fixo = fim ? (k.f ||= V()).copy(fim) : null; }
  atualizar(dt) {
    const P = this.pos.array, C = this.cor.array; let algum = false;
    for (let i = 0; i < this.n; i++) {
      const k = this.P[i], o = i * 6; if (k.t >= k.v) { P.fill(0, o, o + 6); continue; }
      k.t += dt; algum = true; const f = Math.max(0, 1 - k.t / k.v) * 2;
      if (!k.fixo) { k.d.y -= k.g * dt; k.p.addScaledVector(k.d, dt); }
      P[o] = k.p.x; P[o + 1] = k.p.y; P[o + 2] = k.p.z; const e = k.fixo || a4.copy(k.p).addScaledVector(k.d, -k.len); P[o + 3] = e.x; P[o + 4] = e.y; P[o + 5] = e.z;
      for (let j = 0; j < 6; j += 3) { C[o + j] = k.c.r * f; C[o + j + 1] = k.c.g * f; C[o + j + 2] = k.c.b * f; }
    }
    this.m.visible = algum; this.pos.needsUpdate = this.cor.needsUpdate = true;
  }
}

// ---------- rastro de arma: fita entre base e ponta nas últimas amostras
const NR = 14, VIDA_R = .16;
class Rastro {
  constructor(cena) {
    this.a = []; const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(NR * 6), 3).setUsage(THREE.DynamicDrawUsage); this.cor = new THREE.BufferAttribute(new Float32Array(NR * 8), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('color', this.cor); const idx = []; for (let i = 0; i < NR - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } g.setIndex(idx); this.geo = g;
    this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); this.m.frustumCulled = false; this.m.visible = false; cena.add(this.m); this.c = cor('#dfe8f2'); this.fim = true;
  }
  amostra(b, p, c) { if (this.fim) { this.a.length = 0; this.fim = false; } this.c = c; const u = this.a.length >= NR ? this.a.pop() : { b: V(), p: V() }; u.b.copy(b).lerp(p, .25); u.p.copy(p); u.t = 0; this.a.unshift(u); }
  atualizar(dt) {
    const a = this.a; for (const u of a) u.t += dt; while (a.length && a[a.length - 1].t > VIDA_R) a.pop();
    this.m.visible = a.length > 1; if (!this.m.visible) return; const P = this.pos.array, C = this.cor.array, c = this.c;
    for (let i = 0; i < NR; i++) { const u = a[Math.min(i, a.length - 1)], f = Math.max(0, 1 - u.t / VIDA_R) * (1 - i / NR); P.set([u.b.x, u.b.y, u.b.z, u.p.x, u.p.y, u.p.z], i * 6); C.set([c.r, c.g, c.b, 0, c.r, c.g, c.b, f * .55], i * 8); }
    this.pos.needsUpdate = this.cor.needsUpdate = true; this.geo.setDrawRange(0, (a.length - 1) * 6);
  }
}

// ---------- formas reaproveitadas no chão e no ar (anéis, marcas, domo)
class Formas {
  constructor(cena) { this.cena = cena; this.vivas = []; this.livres = {}; this.geos = { anel: new THREE.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2), disco: new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), domo: new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), pico: new THREE.ConeGeometry(.22, 1, 5).translate(0, .5, 0), bola: new THREE.IcosahedronGeometry(1, 1) }; }
  // passo(mesh, k 0..1, dt)
  nova(tipo, c, vida, passo, op = {}) {
    const chave = tipo + (op.solido ? 's' : 'a'); let m = this.livres[chave]?.pop(); if (!m) { m = new THREE.Mesh(this.geos[tipo], new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: op.solido ? THREE.NormalBlending : THREE.AdditiveBlending })); this.cena.add(m); }
    m.visible = true; m.material.color.copy(c); m.material.opacity = 1; m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); const f = { m, chave, t: 0, vida, passo }; this.vivas.push(f); passo(m, 0, 0); return f;
  }
  atualizar(dt) { for (let i = this.vivas.length - 1; i >= 0; i--) { const f = this.vivas[i]; f.t += dt; if (f.t >= f.vida) { f.m.visible = false; (this.livres[f.chave] ||= []).push(f.m); this.vivas.splice(i, 1); } else f.passo(f.m, f.t / f.vida, dt); } }
}

const NF = 24;
export class Fx {
  constructor({ cena, camera, q = {}, fisica = null, J = null }) {
    Object.assign(this, { cena, camera, q, fisica, _J: J }); this.k = q.particulas ?? 1; const n = Math.round(700 * Math.max(.4, this.k));
    this.luz = new Lote(cena, n, true); this.po = new Lote(cena, n, false); this.riscos = new Riscos(cena, Math.round(220 * Math.max(.5, this.k))); this.formas = new Formas(cena);
    this.rastros = new Map(); this.cd = {}; this.duplo = {}; this._lig = null; this.parado = 0; this.acoes = []; this.marcas = []; this.domos = []; this.tPasso = new WeakMap(); this.malha = null; this.pedraGeo = null;
    this.flechas = []; for (let i = 0; i < NF; i++) this.flechas.push({ p: V(), v: V(), viva: false, cravada: false, t: 0, op: null, m: null, tipo: '' }); this.iF = 0;
    import('../gente/armas.js').then(A => A.malhaFlecha()).then(m => this.malha = m).catch(e => console.warn('fx flecha', e.message));
  }
  get J() { return this._J || globalThis.J || {}; }
  qtd(n) { return Math.max(1, Math.round(n * this.k)); }
  // jato de partículas num lote: dir opcional, abre = espalhamento
  jato(lote, p, c, n, { v = 2, abre = 1, dir = null, vida = .5, s = .08, s2 = .02, a = 1, g = 0, at = 1, raio = 0, sobe = 0 } = {}) {
    const C = cor(c); for (let i = this.qtd(n); i > 0; i--) {
      let x = rnd(-1, 1), y = rnd(-1, 1), z = rnd(-1, 1); const l = Math.hypot(x, y, z) || 1, u = v * rnd(.35, 1) / l; x *= u * abre; y *= u * abre; z *= u * abre; if (dir) { x += dir.x * v * .8; y += (dir.y || 0) * v * .8; z += dir.z * v * .8; }
      lote.nova(p.x + rnd(-raio, raio), p.y + rnd(-raio, raio) * .3, p.z + rnd(-raio, raio), x, y + sobe, z, vida * rnd(.6, 1.2), s * rnd(.7, 1.3), s2, C, a, g, at);
    }
  }
  faiscas(p, dir, c, n, v = 6) { const C = cor(c); for (let i = this.qtd(n); i > 0; i--) { a1.set(rnd(-1, 1), rnd(-.4, 1), rnd(-1, 1)).normalize().multiplyScalar(v * rnd(.4, 1)); if (dir) { a1.x -= dir.x * v * .35; a1.y -= (dir.y || 0) * v * .35; a1.z -= dir.z * v * .35; } /* o golpe manda dir {x,z}, sem y */ this.riscos.novo(p, a1, rnd(.12, .34), C, .035, 12); } }
  clarao(p, c, tam, vida = .1) { this.luz.nova(p.x, p.y, p.z, 0, 0, 0, vida, tam, tam * 1.4, cor(c), .9); }
  anel(p, c, r, vida = .45) { this.formas.nova('anel', cor(c), vida, (m, k) => { m.position.set(p.x, p.y + .08, p.z); const e = .2 + r * (1 - (1 - k) ** 3); m.scale.set(e, 1, e); m.material.opacity = (1 - k) * .8; }); }
  chao(x, z, y) { return this.J.fisica?.chao?.(x, z, y + 1.5, .5).y ?? this.fisica?.chao?.(x, z, y + 1.5, .5).y ?? y; }
  tremer(k) { this.J.camera3?.tremer?.(k); }

  // ---------- combate
  rastro(chave, base, ponta, c) { let r = this.rastros.get(chave); if (!r) this.rastros.set(chave, r = new Rastro(this.cena)); r.amostra(base, ponta, cor(c || '#dfe8f2')); }
  fimRastro(chave) { const r = this.rastros.get(chave); if (r) r.fim = true; }
  impacto(p, dir, { tipo = 'carne', forca = .6, cor: c } = {}) {
    const f = .6 + forca * .5;
    if (tipo === 'metal') { this.clarao(p, '#fff0c8', .55 * f); this.faiscas(p, dir, '#ffc56a', 16 * f, 5.5 * f); this.jato(this.luz, p, '#ffd9a0', 6, { v: 1.5, s: .05, vida: .25 }); }
    else if (tipo === 'pedra') { this.faiscas(p, dir, '#ffd9a0', 4 * f, 3); this.jato(this.po, p, SOLO.pedra, 10 * f, { v: 1.6 * f, s: .09, s2: .26, a: .6, vida: .6, g: 1.5, at: 3 }); }
    else if (tipo === 'madeira') { this.jato(this.po, p, '#a47c4c', 16 * f, { v: 3 * f, s: .06, s2: .04, vida: .6, g: 9, at: .6 }); this.jato(this.po, p, '#8c6b45', 5, { v: 1, s: .12, s2: .35, a: .5, at: 3 }); }
    else if (tipo === 'magia') { const C = c || '#ffe39a'; this.clarao(p, C, .7 * f, .16); this.jato(this.luz, p, C, 18 * f, { v: 3.5 * f, s: .11, vida: .45, at: 3 }); }
    else { this.clarao(p, '#ffe9d6', .3 * f, .07); this.jato(this.po, p, '#cdbfae', 3, { v: .8, s: .07, s2: .2, a: .35, vida: .3 }); }
  }
  sangue(p, dir, forca = .6) {
    const f = .5 + Math.min(1.6, forca) * .5; this.jato(this.po, p, '#6e0b0b', 9 * f, { v: 1.8 * f, abre: .6, dir: dir && a2.set(dir.x, .25, dir.z), s: .045, s2: .025, vida: .45, g: 9, at: 1 });
    this.jato(this.po, p, '#7a1410', 2, { v: .4, s: .1, s2: .24, a: .4, vida: .25 });
    if (forca > .5 && Math.random() < .6) { // respingo no chão, some sozinho
      const x = p.x + (dir?.x || 0) * rnd(.4, .9), z = p.z + (dir?.z || 0) * rnd(.4, .9), y = this.chao(x, z, p.y - 1); if (p.y - y > 2.6) return; const r = rnd(.1, .2) * f;
      if (this.marcas.length >= 16) this.marcas.shift().t = 99; this.marcas.push(this.formas.nova('disco', cor('#3d0505'), 14, (m, k) => { m.position.set(x, y + .025, z); m.scale.set(r, 1, r * .7); m.rotation.y = r * 40; m.material.opacity = .65 * Math.min(1, (1 - k) * 3); }, { solido: true }));
    }
  }
  poeira(p, solo = 'terra', forca = 1) {
    if (solo === 'agua') return this.respingo(p, forca * .5); const f = cl(forca, .15, 2); this.jato(this.po, a3.set(p.x, p.y + .06, p.z), SOLO[solo] || SOLO.terra, 3 + 9 * f, { v: .5 + f * .9, raio: .15 * f, s: .12 * (.6 + f * .5), s2: .3 + f * .4, a: solo === 'pedra' ? .28 : .42, vida: .5 + f * .3, g: -.15, sobe: .15, at: 3 });
  }
  respingo(p, forca = 1) { this.jato(this.po, p, '#d6ecf5', 22 * forca, { v: 1.6 * forca, sobe: 2.2 * forca, s: .06, s2: .03, a: .8, vida: .7, g: 9, at: .4, raio: .2 }); this.anel(p, '#6f93a5', 1.4 * forca, .7); }
  telegrafo(p, { raio = 2, tempo = .8 } = {}) { const c = p.clone?.() || V(p.x, p.y, p.z); this.formas.nova('anel', cor('#d8321e'), tempo, (m, k) => { m.position.set(c.x, c.y + .05, c.z); m.scale.set(raio, 1, raio); m.material.opacity = .15 + k * .45; }); }
  dissolver(p) { this.jato(this.luz, a3.set(p.x, p.y + .9, p.z), '#9fd8d0', 40, { v: .5, raio: .35, s: .07, vida: 1.4, sobe: .8, at: 1 }); }
  ambiente() {} // o ambiente por região fica por conta do céu e do clima
  fogo(p, escala = 1) {
    let t = 0; const h = { pos: V(p.x, p.y, p.z), parado: false, parar() { this.parado = true; } };
    this.acoes.push(dt => { t += dt; if (t > .06) { t = 0; if (this.camera.position.distanceToSquared(h.pos) < 1600) { this.jato(this.luz, h.pos, Math.random() < .5 ? '#ff8a2a' : '#ffc04a', 2, { v: .25, raio: .12 * escala, s: .24 * escala, s2: .04, vida: .55, sobe: .9 * escala }); if (Math.random() < .3) this.jato(this.po, a3.copy(h.pos).setY(h.pos.y + .7 * escala), '#3a3532', 1, { v: .2, s: .2 * escala, s2: .6 * escala, a: .25, vida: 1.6, sobe: .6 }); } } return !h.parado; });
    return h;
  }

  // ---------- flechas e projéteis. op {dono, aoAcertar(ent,ponto), aoParar(ponto,hit), magia, pedra, elem}
  flecha(o, d, vel, op = {}) {
    const f = this.flechas[this.iF]; this.iF = (this.iF + 1) % NF; f.p.copy(o); f.v.copy(d).normalize().multiplyScalar(vel); f.viva = true; f.cravada = false; f.t = 0; f.op = op;
    const tipo = op.magia ? 'magia' : op.pedra ? 'pedra' : 'flecha'; if (f.tipo !== tipo) { if (f.m) this.cena.remove(f.m); f.m = null; f.tipo = tipo; } if (f.m) f.m.visible = false; return f;
  }
  _voar(dt) {
    const F = this.J.fisica || this.fisica;
    for (const f of this.flechas) {
      if (f.viva) {
        f.t += dt; if (f.t > 8) f.viva = false; const n = Math.max(1, Math.ceil(f.v.length() * dt / .6)), h = dt / n, mago = f.tipo === 'magia', time = f.op.dono?.time ?? 'jogador';
        for (let i = 0; i < n && f.viva; i++) {
          if (!mago) { f.v.multiplyScalar(1 - .0022 * f.v.length() * h); f.v.y -= 9.81 * h; }
          const L = f.v.length() * h; a1.copy(f.v).normalize(); const q = F?.raio(f.p, a1, L); let m = q ? q.dist : L, al = null;
          cadaHostil(this.J, time, e => { if (e === f.op.dono) return; const X = e.pos.x - f.p.x, Z = e.pos.z - f.p.z, t = cl(X * a1.x + Z * a1.z, 0, m), y = f.p.y + a1.y * t; if (Math.hypot(X - a1.x * t, Z - a1.z * t) < (e.raio || .35) * .95 && y > e.pos.y && y < e.pos.y + (e.altura || 1.8) * 1.02) { m = t; al = e; } });
          f.p.addScaledVector(a1, m);
          const domo = time !== 'jogador' && this.domos.find(d => d.p.distanceTo(f.p) < d.r);
          if (domo) { f.viva = false; this.impacto(f.p, a1, { tipo: 'magia', cor: ELEM.luz, forca: .3 }); }
          else if (al) { f.viva = false; if (mago) this.impacto(f.p, a1, { tipo: 'magia', cor: '#a070e0' }); f.op.aoAcertar?.(al, f.p.clone()); }
          else if (q) { f.viva = false; f.cravada = !mago && f.tipo !== 'pedra'; f.t = 0; f.op.aoParar?.(f.p, q); this.impacto(f.p, a1, { tipo: mago ? 'magia' : q.corpo?.solo === 'madeira' ? 'madeira' : 'pedra', forca: .3, cor: '#a070e0' }); }
        }
        if (mago && f.viva) this.jato(this.luz, f.p, '#a070e0', 3, { v: .4, s: .2, s2: .02, vida: .28 });
      } else if (f.cravada && (f.t += dt) > 30) f.cravada = false;
      const ver = (f.viva && f.tipo !== 'magia') || f.cravada;
      if (!f.m) {
        if (!ver) continue;
        if (f.tipo === 'pedra') f.m = new THREE.Mesh(this.pedraGeo ||= new THREE.DodecahedronGeometry(.11), new THREE.MeshStandardMaterial({ color: '#77716a', roughness: 1 })); else if (this.malha) f.m = this.malha.clone(); else continue;
        f.m.frustumCulled = false; this.cena.add(f.m);
      }
      f.m.visible = ver; if (!ver) continue; a1.copy(f.v).normalize();
      if (f.tipo === 'pedra') { f.m.position.copy(f.p); f.m.rotation.x += dt * 9; } else { f.m.quaternion.setFromUnitVectors(TRAS, a1); f.m.position.copy(f.p).addScaledVector(a1, f.cravada ? -.64 : -.74); if (f.viva && f.v.lengthSq() > 200) this.riscos.novo(a2.copy(f.p).addScaledVector(a1, -.7), a3.set(0, 0, 0), .07, cor('#4a4a44'), 0, 0, a4.copy(a2).addScaledVector(a1, -.9)); }
    }
  }

  // ---------- ligação com o jogador: recarga dos poderes, segunda chance e passivas contínuas (sem mexer no jogo.js)
  _ligar(dt) {
    const J = this.J, j = J.jogador, R = J.regras; if (!j || !R?.e) return; const agora = () => J.combate?.t || 0;
    if (this._lig !== j) { this._lig = j; R.em?.('torre', d => J.ui?.aviso?.(d.texto));
      j.podePoder = q => { if (agora() >= (this.cd[q.id] || 0)) return true; J.ui?.aviso?.(`Recarregando: ${Math.ceil(this.cd[q.id] - agora())} s`); return false; }; }
    if (j.mitigar && j.mitigar !== this._mit) { const base = j.mitigar; this._mit = j.mitigar = (d, i) => { const v = base(d, i); if (v * 1.15 < j.vida || agora() < (this.cd._segunda || 0) || !R.tem('segunda_chance')) return v; this.cd._segunda = agora() + 90; j.vida = j.vidaMax * .3 + 1; J.ui?.aviso?.('Ainda não.'); return 1; }; }
    // Xamã (Raiz Funda): parado por 2 s, a terra devolve vida
    this.parado = R.e.classe === 'xama' && j.vivo && j.estado === 'chao' && (j.velH || 0) < .2 ? this.parado + dt : 0; if (this.parado > 2) j.vida = Math.min(j.vidaMax, j.vida + j.vidaMax * .012 * dt);
  }
  _recarga(id) { const R = this.J.regras, P = R?.e && R.poder(id); if (!P) return; if (R.tem('poder_duplo') && !this.duplo[id]) { this.duplo[id] = true; return; } this.duplo[id] = false; this.cd[id] = (this.J.combate?.t || 0) + P.recarga; }
  // para a tela: os 4 botões com a recarga (1 acabou de usar, 0 pronto)
  hudPoderes() { const j = this.J.jogador, t = this.J.combate?.t || 0; return (j?.poderes || []).map(q => { if (!q) return null; const seg = Math.max(0, (this.cd[q.id] || 0) - t); return { id: q.id, nome: q.nome, recarga: q.recarga ? Math.min(1, seg / q.recarga) : 0, seg: Math.ceil(seg), pode: j.energia >= (q.custo || 0) }; }); }
  // Lança de Raio: segurar o botão carrega (mais dano e mais larga), soltar dispara
  _lanca(I, C, de, d, dono, acerta, k) {
    const o = de.clone(), fim = o.clone().addScaledVector(d, I.alcance), q = (this.J.fisica || this.fisica)?.raio(o, d, I.alcance); if (q) fim.set(q.x, q.y, q.z);
    this._raio(o, fim, C); this._raio(o, fim, '#ffffff'); if (k > .7) { this._raio(o, fim, C); this.clarao(o, C, 1.6, .2); }
    const L = o.distanceTo(fim), meio = e => V(e.pos.x, e.pos.y + (e.altura || 1.8) * .55, e.pos.z);
    cadaHostil(this.J, dono?.time ?? 'jogador', e => { const m = meio(e).sub(o), t = m.dot(d); if (t > 0 && t < L + .5 && m.addScaledVector(d, -t).length() < I.raio * (.3 + .5 * k) + (e.raio || .35)) { this._raio(meio(e), meio(e).add(V(0, 1.2, 0)), C); acerta(e, .65 + .75 * k); } });
    this.faiscas(fim, d, C, 10 + 20 * k, 7); this.tremer(.2 + .3 * k);
  }
  // Salto Quebra-Chão: o corpo sobe em arco e cai no ponto
  _saltar(dono, ate, fim) {
    const de = dono.pos.clone(), F = this.J.fisica || this.fisica, T = .5; let t = 0;
    this.acoes.push(dt => { if (dono.vivo === false) return false; t += dt; const k = Math.min(1, t / T);
      dono.pos.x = de.x + (ate.x - de.x) * k; dono.pos.z = de.z + (ate.z - de.z) * k; F?.empurrar?.(dono.pos, dono.raio || .35, 1.6, .5); dono.pos.y = de.y + (ate.y - de.y) * k + 12 * k * (1 - k);
      dono.velY = 0; dono.pico = k < 1 ? dono.pos.y : ate.y; dono.invenc = Math.max(dono.invenc || 0, .15); if (k < 1) return true; dono.pos.y = this.chao(dono.pos.x, dono.pos.z, ate.y); fim(dono.pos.clone()); return false; });
  }

  // ---------- poderes de lume. op {pos, dir, alvo, cor, dono, aoAcertar(ent, fatia)}
  _perto(p, r, dono, fn, max = 12) { let n = 0; cadaHostil(this.J, dono?.time ?? 'jogador', e => { if (n < max && e !== dono && !e.domada && (e.time !== 'neutro' || e.fera) && Math.abs(e.pos.y - p.y) < 3.5 && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < r + (e.raio || .35)) { n++; fn(e); } }); }
  _empurrar(e, x, z, v) { if (!e.vel) return; const l = Math.hypot(x, z) || 1; e.vel.x += x / l * v; e.vel.z += z / l * v; }
  _atordoar(e, s) { e.atordoado = Math.max(e.atordoado || 0, s); e.atacando = null; }
  // agenda: passo(t, dt) roda até dur
  _durar(dur, passo) { let t = 0; this.acoes.push(dt => { t += dt; passo(t, dt); return t < dur; }); }
  _depois(s, fn) { let t = 0; this.acoes.push(dt => { if ((t += dt) < s) return true; fn(); return false; }); }
  _raio(a, b, c) { let ant = a.clone(); const C = cor(c); for (let i = 1; i <= 7; i++) { const p = a.clone().lerp(b, i / 7); if (i < 7) p.add(a1.set(rnd(-.3, .3), rnd(-.3, .3), rnd(-.3, .3))); this.riscos.novo(ant, a2.set(0, 0, 0), .22, C, 0, 0, p); this.luz.nova(p.x, p.y, p.z, 0, 0, 0, .18, .3, .05, C, .7); ant = p; } }
  magia(nome, { pos, dir, alvo = null, cor: c, dono = null, aoAcertar = null } = {}) {
    const I = PODERES[nome] || { elem: 'luz', raio: 3, alcance: 12 }, C = c || ELEM[I.elem] || ELEM.luz, o = pos.clone(), d = dir.clone().normalize(), R = I.raio || 3;
    const pes = dono?.pos ? dono.pos.clone() : o.clone().setY(o.y - 1.2), h = V(d.x, 0, d.z).normalize();
    const ponto = alvo?.pos ? alvo.pos.clone() : pes.clone().addScaledVector(h, Math.min(I.alcance || 10, 8)); if (!alvo) ponto.y = this.chao(ponto.x, ponto.z, pes.y);
    const acerta = (e, k = 1) => aoAcertar?.(e, k), eu = !!dono && dono === this.J.jogador, meio = e => V(e.pos.x, e.pos.y + (e.altura || 1.8) * .55, e.pos.z);
    if (eu) this._recarga(nome);
    this.clarao(o, C, .8, .18); this.jato(this.luz, o, C, 14, { v: 2.5, s: .09, vida: .35, at: 3 });
    // área que bate várias vezes
    const zona = (centro, r, dur, golpes, visual, cada) => { let prox = .1; this._durar(dur, (t, dt) => { visual?.(centro, t, dt); if (t >= prox) { prox += dur / golpes; this._perto(centro, r, dono, e => { acerta(e, 1 / golpes); cada?.(e); }); } }); };
    const varios = (n, r) => { const L = []; if (alvo) L.push(alvo); this._perto(ponto, r, dono, e => { if (!L.includes(e)) L.push(e); }); return L.slice(0, n); };
    switch (nome) {
      case 'tornado': { const vel = h.clone().multiplyScalar(3.2), cen = pes.clone().addScaledVector(h, 2);
        zona(cen, R * .6, I.dur, I.golpes, (p, t, dt) => { p.addScaledVector(vel, dt); p.y = this.chao(p.x, p.z, p.y); for (let i = this.qtd(14); i > 0; i--) { const y = rnd(0, 4), a = t * 11 + rnd(0, 6.28), r = .25 + y * .35; this.po.nova(p.x + Math.cos(a) * r, p.y + y, p.z + Math.sin(a) * r, -Math.sin(a) * r * 6, 1, Math.cos(a) * r * 6, .35, .4, .75, cor(i % 3 ? '#cfddd6' : '#8a7a62'), .7); } if (Math.random() < .5) this.jato(this.luz, a3.set(p.x, p.y + rnd(.3, 3), p.z), C, 1, { v: 1, raio: .8, s: .08 }); }, e => this._empurrar(e, cen.x - e.pos.x, cen.z - e.pos.z, 4)); break; }
      case 'lanca_raio': { const i = eu ? (dono.poderes || []).findIndex(q => (q?.id || q) === nome) : -1, segura = () => i >= 0 && !!dono.seg?.['poder' + (i + 1)];
        let t = .42; const solta = () => { const k = cl(t / I.carrega), de = o.clone(), dr = d.clone(); if (eu) { de.set(dono.pos.x + Math.sin(dono.ry) * .6, dono.pos.y + (dono.altura || 1.8) * .72, dono.pos.z + Math.cos(dono.ry) * .6); if (alvo?.vida > 0) dr.copy(meio(alvo)).sub(de).normalize(); else dr.set(Math.sin(dono.ry), 0, Math.cos(dono.ry)); } this._lanca(I, C, de, dr, dono, acerta, k); };
        if (!segura()) { solta(); break; }
        this.acoes.push(dt => { t += dt; if (dono.vivo === false) return false; if (segura() && t < 2) { const k = cl(t / I.carrega); this.jato(this.luz, a3.set(dono.pos.x + Math.sin(dono.ry) * .6, dono.pos.y + 1.3, dono.pos.z + Math.cos(dono.ry) * .6), C, 1 + 3 * k, { v: .5 + k, raio: .2 * k, s: .06 + .1 * k, vida: .2 }); return true; } solta(); return false; }); break; }
      case 'meteoro': { const p = ponto.clone(), ini = p.clone().add(V(-6, 18, -4)), T = I.atraso; this.telegrafo(p, { raio: R * .8, tempo: T });
        const pedra = this.formas.nova('bola', cor('#ff9a3a'), T, (m, k) => { m.position.lerpVectors(ini, p, k * k); m.scale.setScalar(.55); m.rotation.set(k * 9, k * 7, 0); });
        this._durar(T, () => this.jato(this.luz, pedra.m.position, '#ff6a1a', 5, { v: 1, raio: .3, s: .7, s2: .1, vida: .35 }));
        this._depois(T, () => { this.clarao(a3.copy(p).setY(p.y + 1), '#ffb050', 6, .25); this.anel(p, C, R, .6); this.jato(this.luz, p, C, 60, { v: 9, sobe: 3, s: .28, vida: .8, g: 6 }); this.jato(this.po, p, '#4a423c', 30, { v: 4, sobe: 1.5, s: .5, s2: 1.6, a: .55, vida: 1.6, at: 2 }); this.tremer(.8); this._perto(p, R, dono, e => { acerta(e); this._empurrar(e, e.pos.x - p.x, e.pos.z - p.z, 6); }); }); break; }
      case 'estacas_gelo': { const vistos = new Set(); for (let i = 1; i <= 9; i++) this._depois(i * .06, () => { const s = I.alcance * i / 9, p = pes.clone().addScaledVector(h, s); p.y = this.chao(p.x, p.z, pes.y);
          for (let j = 0; j < 3; j++) { const x = p.x + rnd(-.6, .6), z = p.z + rnd(-.6, .6), alt = rnd(.6, 1.3), tx = rnd(-.35, .35), tz = rnd(-.35, .35); this.formas.nova('pico', cor('#bfe6ff'), 1.6, (m, k) => { m.position.set(x, p.y - .05, z); m.rotation.set(tx, 0, tz); const e = Math.min(1, k * 14) * Math.min(1, (1 - k) * 4); m.scale.set(1, alt * e + .001, 1); m.material.opacity = .85; }, { solido: true }); }
          this.jato(this.po, p, '#e4f4ff', 5, { v: 1.5, s: .08, s2: .25, a: .6, vida: .5, g: 3 });
          this._perto(p, R * .45, dono, e => { if (!vistos.has(e)) { vistos.add(e); acerta(e); this._atordoar(e, 1.6); } }); }); break; }
      case 'onda': { const vistos = new Set(), lado = V(h.z, 0, -h.x), dur = I.alcance / 13; this._durar(dur, t => { const p = pes.clone().addScaledVector(h, 1 + t * 13); p.y = this.chao(p.x, p.z, p.y);
          for (let i = this.qtd(14); i > 0; i--) { const s = rnd(-R * .6, R * .6); this.po.nova(p.x + lado.x * s, p.y + rnd(0, 1.2), p.z + lado.z * s, h.x * 5, rnd(0, 2), h.z * 5, .35, .35, .15, cor(i % 4 ? C : '#e8f6ff'), .7, 7); }
          this._perto(p, R * .6, dono, e => { if (!vistos.has(e)) { vistos.add(e); acerta(e); this._empurrar(e, h.x, h.z, I.empurra); this._atordoar(e, .8); } }); }); break; }
      case 'passo_sombrio': { const some = p => { this.jato(this.po, p, '#1c1026', 24, { v: 1.4, raio: .35, s: .3, s2: .7, a: .8, vida: .6, at: 3 }); this.jato(this.luz, p, C, 14, { v: 2, raio: .3, s: .08 }); };
        some(a3.copy(pes).setY(pes.y + 1).clone()); const e = alvo; const destino = e?.pos ? e.pos.clone().add(V(-Math.sin(e.ry || 0), 0, -Math.cos(e.ry || 0)).multiplyScalar((e.raio || .35) + .8)) : pes.clone().addScaledVector(h, 6);
        const F = this.J.fisica || this.fisica, de = pes.clone().setY(pes.y + 1), ate = destino.clone().setY((e?.pos?.y ?? pes.y) + 1); if (F && !F.visao(de, ate)) break; // parede no caminho: não atravessa
        destino.y = this.chao(destino.x, destino.z, e?.pos?.y ?? pes.y);
        if (dono?.pos) { dono.pos.copy(destino); if (e?.pos) dono.ry = Math.atan2(e.pos.x - destino.x, e.pos.z - destino.z); } some(destino.clone().setY(destino.y + 1)); if (e) { acerta(e); this._atordoar(e, .6); } break; }
      case 'correntes': { for (const e of varios(I.max, R)) { acerta(e); this._durar(I.prende, (t) => { if (e.vivo === false) return; this._atordoar(e, .15); e.vel?.set?.(0, e.vel.y, 0); if ((t * 12 | 0) % 2) for (let i = 0; i < 3; i++) { const a = i * 2.1, b = a3.set(e.pos.x + Math.cos(a) * 1.2, e.pos.y + .05, e.pos.z + Math.sin(a) * 1.2); this.riscos.novo(b, a2.set(0, 0, 0), .1, cor(C), 0, 0, meio(e)); if (Math.random() < .3) this.luz.nova(e.pos.x + Math.cos(a) * .6, e.pos.y + rnd(.2, 1), e.pos.z + Math.sin(a) * .6, 0, 0, 0, .25, .12, .03, cor(C), .8); } }); } break; }
      case 'domo_luz': { const domo = { p: pes.clone(), r: R }; this.domos.push(domo); if (eu) this._durar(I.dur, () => { if (Math.hypot(dono.pos.x - domo.p.x, dono.pos.z - domo.p.z) < R) this.J.regras?.proteger('domo', I.protege); }); this.formas.nova('domo', cor(C), I.dur, (m, k) => { m.position.copy(pes); const e = R * Math.min(1, .3 + k * 20); m.scale.setScalar(e); m.material.opacity = .07 * Math.min(1, (1 - k) * 6) * (1 + .2 * Math.sin(k * 60)); });
        this.anel(pes, C, R, .5); this._durar(I.dur, () => { if (Math.random() < .5) { const a = rnd(0, 6.28); this.luz.nova(pes.x + Math.cos(a) * R, pes.y + .1, pes.z + Math.sin(a) * R, 0, .8, 0, 1, .09, .02, cor(C), .9); } }); this._depois(I.dur, () => this.domos.splice(this.domos.indexOf(domo), 1)); break; }
      case 'cura': { if (dono?.vidaMax) dono.vida = Math.min(dono.vidaMax, dono.vida + dono.vidaMax * I.cura); this.anel(pes, C, R, .7); this._durar(1.2, () => this.jato(this.luz, a3.copy(dono?.pos || pes).setY((dono?.pos || pes).y + .3), '#c8ffb0', 2, { v: .2, raio: .5, s: .1, vida: .8, sobe: 1.4 })); break; }
      case 'grito': { for (let i = 0; i < 3; i++) this._depois(i * .1, () => this.anel(a3.copy(pes).setY(pes.y + .5 + i * .4).clone(), C, R, .5)); this.tremer(.4); this._perto(pes, R, dono, e => { acerta(e); this._atordoar(e, I.atordoa); }); if (eu && I.bonus) this.J.regras?.efeito({ id: 'grito', efeito: I.bonus, resta: I.dur }); break; }
      case 'salto_quebra_chao': { const bate = p => { this.anel(p, C, R, .5); this.anel(p, '#8a6c4c', R * .7, .7); this.jato(this.po, p, SOLO.terra, 50, { v: 6, raio: .6, sobe: 2.5, s: .16, s2: .5, a: .8, vida: 1, g: 9 });
        for (let i = 0; i < 10; i++) { const a = i * .628, r = R * rnd(.35, .8), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = this.chao(x, z, p.y); this.formas.nova('pico', cor('#6f6457'), 1.3, (m, k) => { m.position.set(x, y - .05, z); m.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); m.scale.set(1.5, .7 * Math.min(1, k * 12) * Math.min(1, (1 - k) * 4) + .001, 1.5); }, { solido: true }); }
        this.tremer(.7); this._perto(p, R, dono, e => { acerta(e); this._atordoar(e, 1.2); this._empurrar(e, e.pos.x - p.x, e.pos.z - p.z, 5); }); };
        if (!eu) { bate(ponto); break; }
        const p = ponto.clone(), X = p.x - pes.x, Z = p.z - pes.z, D = Math.hypot(X, Z); if (alvo?.pos && D > 1) p.set(pes.x + X * (1 - 1 / D), p.y, pes.z + Z * (1 - 1 / D));
        const F = this.J.fisica || this.fisica; if (D > (I.alcance || 12) + 1 || Math.abs(p.y - pes.y) > 2.5 || F?.visao && !F.visao(pes.clone().setY(pes.y + 1), p.clone().setY(p.y + 1))) p.copy(pes); // longe ou atrás de parede: salta no lugar
        this._saltar(dono, p, bate); break; }
      case 'chuva_flechas': { const p = ponto.clone(); this.telegrafo(p, { raio: R, tempo: .5 }); zona(p, R, I.dur, I.golpes, () => { for (let i = this.qtd(4); i > 0; i--) { const a = rnd(0, 6.28), r = R * Math.sqrt(Math.random()), de = a3.set(p.x + Math.cos(a) * r - 1.5, p.y + 9, p.z + Math.sin(a) * r); this.riscos.novo(de, a2.set(4, -24, 0), .37, cor('#cbb48a'), .045); } if (Math.random() < .4) this.poeira(a3.set(p.x + rnd(-R, R) * .7, p.y, p.z + rnd(-R, R) * .7), 'terra', .2); }); break; }
      case 'corvos': { const p = ponto.clone(); zona(p, R, I.dur, I.golpes, (q, t) => { if (alvo?.vivo !== false && alvo?.pos) q.copy(alvo.pos); for (let i = 0; i < this.qtd(9); i++) { const a = t * (3 + i % 3) + i * 1.7, r = .7 + (i % 4) * .5, x = q.x + Math.cos(a) * r, y = q.y + 1 + Math.sin(t * 5 + i) * .6 + (i % 3) * .3, z = q.z + Math.sin(a) * r; this.po.nova(x, y, z, 0, 0, 0, .07, .42, .36, cor('#120d16'), 1); const s = Math.sin(t * 22 + i) * .18; for (const l of [-1, 1]) this.po.nova(x + Math.cos(a) * .17 * l, y + s, z + Math.sin(a) * .17 * l, 0, 0, 0, .07, .26, .2, cor('#1d1524'), 1); } }); break; }
      case 'raizes': { const p = ponto.clone(), pegos = varios(6, R).filter(e => Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < R + 1); this.anel(p, '#6e8a3a', R, .7); this.jato(this.po, p, '#4a6428', 30, { v: 2.5, raio: R * .6, sobe: 1, s: .12, s2: .2, vida: .9, g: 4 });
        for (let i = 0; i < 14; i++) { const e = pegos[i % (pegos.length || 1)], a = i * 2.4, r = e ? (e.raio || .35) + .15 : R * rnd(.2, .9), x = (e?.pos.x ?? p.x) + Math.cos(a) * r, z = (e?.pos.z ?? p.z) + Math.sin(a) * r, y = this.chao(x, z, p.y); this.formas.nova('pico', cor('#4b3822'), I.prende, (m, k) => { m.position.set(x, y - .05, z); m.rotation.set(-Math.sin(a) * .5, 0, Math.cos(a) * .5); m.scale.set(.6, rnd(1, 1.02) * Math.min(1, k * 16) * Math.min(1, (1 - k) * 6) + .001, .6); }, { solido: true }); }
        for (const e of pegos) { acerta(e); this._durar(I.prende, () => { this._atordoar(e, .15); e.vel?.set?.(0, e.vel.y, 0); }); } break; }
      case 'marca_cacador': { let e = alvo; if (!e) { let md = 1e9; cadaHostil(this.J, dono?.time ?? 'jogador', x => { const X = x.pos.x - pes.x, Z = x.pos.z - pes.z, D = Math.hypot(X, Z); if (D < I.alcance && D < md && (x.time !== 'neutro' || x.fera) && !x.domada && X * h.x + Z * h.z > 0) { md = D; e = x; } }, 1); } if (!e) break; e.marcado = I.dur; e.vulneravel = I.vulneravel;
        const sinal = new THREE.Mesh(new THREE.OctahedronGeometry(.16), new THREE.MeshBasicMaterial({ color: '#ff5a30', depthTest: false, transparent: true, fog: false })); sinal.renderOrder = 999; this.cena.add(sinal); // visível através da parede
        this._durar(I.dur, (t, dt) => { e.marcado = e.vivo === false ? 0 : Math.max(0, I.dur - t); sinal.visible = e.marcado > 0; sinal.position.set(e.pos.x, e.pos.y + (e.altura || 1.8) + .4 + Math.sin(t * 4) * .06, e.pos.z); sinal.rotation.y = t * 3; if (t + dt >= I.dur) { this.cena.remove(sinal); sinal.geometry.dispose(); sinal.material.dispose(); e.marcado = e.vulneravel = 0; } }); break; }
      case 'nova_fogo': { this.anel(pes, C, R, .5); this.anel(pes, '#ffd060', R * .75, .4); for (let i = this.qtd(90); i > 0; i--) { const a = rnd(0, 6.28), v = R * rnd(2.2, 3); this.luz.nova(pes.x, pes.y + rnd(.3, 1.1), pes.z, Math.cos(a) * v, rnd(0, 1.5), Math.sin(a) * v, rnd(.3, .55), .42, .08, cor(i % 3 ? C : '#ffc040'), .9, -1, 2.4); }
        this.tremer(.45); this._perto(pes, R, dono, e => { acerta(e); this._empurrar(e, e.pos.x - pes.x, e.pos.z - pes.z, I.empurra * 2); }); break; }
      case 'raio_cadeia': { const vistos = new Set(); let de = o.clone(), e = alvo; if (!e) this._perto(pes, I.alcance, dono, x => e ||= x); if (!e) { this._raio(o, o.clone().addScaledVector(d, 5), C); break; }
        const salto = k => { const m = meio(e); this._raio(de, m, C); this.jato(this.luz, m, C, 12, { v: 3, s: .1 }); vistos.add(e); acerta(e, (1 - I.perde) ** k); this._atordoar(e, .4); de = m; if (k + 1 >= I.saltos) return; let prox = null, md = 1e9; this._perto(e.pos.clone(), R, dono, x => { const dd = x.pos.distanceTo(e.pos); if (!vistos.has(x) && dd < md) { md = dd; prox = x; } }); if (prox) { e = prox; this._depois(.09, () => salto(k + 1)); } }; salto(0); break; }
      case 'lobo_espectral': { // vulto de lume em forma de quadrúpede que corre até o inimigo e morde
        const p = pes.clone().addScaledVector(h, 1.2); let e = alvo, morde = .5, ry = Math.atan2(h.x, h.z), golpes = 12;
        const CORPO = [[0, .72, -.35, .34], [0, .74, 0, .36], [0, .78, .32, .4], [0, 1.0, .62, .28], [0, .96, .82, .16], [-.09, 1.2, .56, .1], [.09, 1.2, .56, .1], [0, .82, -.65, .18], [0, .95, -.85, .14]];
        this._durar(I.dur, (t, dt) => { if (!e || e.vivo === false || e.vida <= 0) { e = null; this._perto(dono?.pos || pes, I.alcance, dono, x => e ||= x, 1); }
          const g = e?.pos || dono?.pos || pes, X = g.x - p.x, Z = g.z - p.z, D = Math.hypot(X, Z), perto = e ? (e.raio || .35) + .7 : 1.8; if (D > .1) ry = Math.atan2(X, Z); const anda = D > perto; if (anda) { const s = Math.min(8 * dt, D - perto); p.x += X / D * s; p.z += Z / D * s; } p.y = this.chao(p.x, p.z, p.y);
          if (e && !anda && (morde -= dt) <= 0) { morde = I.dur / golpes; acerta(e, 1 / golpes); this.jato(this.luz, meio(e), C, 10, { v: 2.5, s: .09 }); }
          const s = Math.sin(ry), c = Math.cos(ry), P = (x, y, z, r) => this.luz.nova(p.x + c * x + s * z, p.y + y, p.z - s * x + c * z, 0, .1, 0, .09, r, r * .7, cor(C), .55);
          for (const b of CORPO) P(...b); const passo = anda ? Math.sin(t * 16) * .25 : 0; for (const [x, z, f] of [[-.16, .34, 1], [.16, .34, -1], [-.16, -.38, -1], [.16, -.38, 1]]) { P(x, .45, z + passo * f * .5, .16); P(x, .15, z + passo * f, .13); } P(-.07, 1.05, .8, .06); P(.07, 1.05, .8, .06); }); break; }
      default: if (alvo) { this.impacto(meio(alvo), d, { tipo: 'magia', cor: C }); acerta(alvo); }
    }
  }

  // poeira dos passos de quem corre perto da câmera
  _passos(dt) {
    const J = this.J, um = e => {
      if (!e?.pos || e.vivo === false) return; let u = this.tPasso.get(e); if (!u) return void this.tPasso.set(e, { p: e.pos.clone(), t: 0 });
      const dx = e.pos.x - u.p.x, dz = e.pos.z - u.p.z, v = Math.hypot(dx, dz) / dt, dy = Math.abs(e.pos.y - u.p.y) / dt; u.p.copy(e.pos); u.t -= dt;
      if (v < 3.4 || v > 30 || dy > 4 || u.t > 0 || (e === J.jogador && !['chao', 'investida', 'montado'].includes(e.estado)) || this.camera.position.distanceToSquared(e.pos) > 900) return;
      u.t = .3; const solo = e.solo || J.terreno?.solo?.(e.pos.x, e.pos.z) || 'terra'; if (solo === 'agua') this.respingo(e.pos, .3); else this.poeira(e.pos, solo, solo === 'pedra' || solo === 'madeira' ? .15 : cl(v / 14, .2, .6));
    };
    um(J.jogador); for (const e of J.inimigos || []) um(e); for (const e of J.feras || []) um(e);
  }
  atualizar(dt) {
    if (!(dt > 0)) return;
    this._ligar(dt); this._passos(dt); const L = this.acoes; this.acoes = []; for (const a of L) if (a(dt)) this.acoes.push(a); // ações novas criadas aqui dentro entram na lista nova
    this._voar(dt); this.formas.atualizar(dt); for (const r of this.rastros.values()) r.atualizar(dt); this.riscos.atualizar(dt);
    const alt = this.J.renderer?.domElement?.height || 540, esc = alt / (2 * Math.tan((this.camera.fov || 58) * Math.PI / 360)); this.luz.atualizar(dt, esc); this.po.atualizar(dt, esc);
  }
}
