// Detalhes do mundo de Feralume: pedras e penhascos, ruínas medievais, marcos, acampamentos, carroças, cercas, troncos,
// fogueiras e baús. Distribuição determinística por região, tudo instanciado, colisores na Física.
// Uso: const det = new Detalhes({cena,terreno,q,fisica}); await det.carregar(prog); det.atualizar(dt,camera,foco)
// Opcional: det.ligarFlora(flora) impede árvores dentro das ruínas e acampamentos. Listas públicas: det.pois, det.baus, det.fogueiras, det.bocas
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { LUGARES } from '../mapa.js';
import { pecas, GLB, materiais } from './detalhes_pecas.js';
import { segredos, ligarSegredos } from './detalhes_segredos.js';
import { Vida } from './detalhes_vida.js';

const PROPS = new URL('../../assets/mundo/construcoes_b/props/', import.meta.url).href;
const BL = 128; // lado do bloco de desenho (m)
const DIST = { gigante: 900, estrutura: 520, medio: 260, pequeno: 130 };
const acaso = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const semente = (i, j, k) => (Math.imul(i + 1009, 73856093) ^ Math.imul(j + 1013, 19349663) ^ Math.imul(k, 83492791)) | 0;
// tom das pedras por região
const TOM = { campina: [1, .98, .93], floresta: [.82, .86, .74], picos: [.86, .9, .98], brasas: [.34, .34, .38], deserto: [1.3, 1.04, .74], pantano: [.66, .72, .6], costa: [1.08, 1.04, .98] };
// que lugar especial nasce em cada região (peso)
const SITIOS = {
  campina: { ruina: 3, torre: 1.2, acampamento: 2, carroca: 1.5, circulo: .8, lenhador: 1.2, rochedo: 1.5, estatua: .6 },
  floresta: { ruina: 2.5, torre: .6, acampamento: 1.5, carroca: .5, circulo: 1.8, lenhador: 2.5, rochedo: 1.5, estatua: .8 },
  picos: { ruina: 1, torre: 1.5, acampamento: 1, carroca: .5, circulo: 1, rochedo: 4, estatua: .4 },
  brasas: { ruina: 1, torre: .8, rochedo: .8, estatua: .3, basalto: 3, obsidiana: 2.2, cratera: 2.6, ossada: 1.4, cinzas: 1.6 },
  deserto: { ruina: 1.8, caravana: 1.5, carroca: .7, circulo: .3, rochedo: .6, estatua: .7, ossada: 1.8, agulhas: 2.8, soterrado: 1.4 },
  pantano: { ruina: 3, torre: 1, acampamento: .6, circulo: 1.5, lenhador: .8, rochedo: .6, estatua: 1 },
  costa: { ruina: 1.5, torre: 1.5, acampamento: 2, carroca: 1, rochedo: 3, lenhador: .5 },
};
const NOMES = { ruina: 'Ruínas', torre: 'Torre caída', acampamento: 'Acampamento', carroca: 'Carroça abandonada', circulo: 'Círculo de pedras', lenhador: 'Clareira do lenhador', rochedo: 'Rochedo', estatua: 'Estátua antiga', colosso: 'Colosso antigo', arco: 'Arco dos Antigos', ossada: 'Ossada de fera', agulhas: 'Agulhas de arenito', caravana: 'Pouso de caravana', soterrado: 'Cabeça soterrada', basalto: 'Colunas de basalto', obsidiana: 'Espinhos de vidro', cratera: 'Boca de fogo', cinzas: 'Altar das cinzas', leviata: 'Ossos do Leviatã' };
// marcos grandes, vistos de longe
const MARCOS = [['colosso', 40, 330], ['arco', 130, 20], ['colosso', -640, 80], ['arco', -1180, 420], ['colosso', 830, 250], ['arco', 1180, -40], ['colosso', -250, -720], ['arco', 620, -1050], ['colosso', -720, 880], ['arco', 420, 1100], ['arco', -90, -430], ['colosso', 700, -430], ['leviata', 1000, 520], ['leviata', 1150, -950]];

export class Detalhes {
  constructor({ cena, terreno, q, fisica }) {
    Object.assign(this, { cena, terreno, q: q || {}, fisica });
    this.g = new THREE.Group(); this.g.name = 'detalhes'; cena?.add(this.g);
    this.k = { baixa: .45, media: .7, alta: 1 }[this.q.nivel] || .7;
    this.pois = []; this.baus = []; this.fogueiras = []; this.bocas = []; // bocas de fogo (dano de calor, se o líder quiser)
    this.blocos = new Map(); this.protos = {}; this._occ = new Map();
    this._cp = new THREE.Vector3(1e9, 0, 0); this._cd = new THREE.Vector3(); this._d = new THREE.Vector3(); this._f = new THREE.Frustum(); this._pm = new THREE.Matrix4(); this._s = new THREE.Sphere();
    this._m = new THREE.Matrix4(); this._qq = new THREE.Quaternion(); this._e = new THREE.Euler(); this._v = new THREE.Vector3(); this._es = new THREE.Vector3(); this._n = new THREE.Vector3();
    this.t = 0; this.pronto = false;
  }
  async carregar(prog = () => { }) {
    const mats = this.mats = await materiais(this.q); prog(.3);
    Object.assign(this.protos, pecas(mats));
    const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); let n = 0;
    await Promise.all(Object.entries(GLB).map(async ([nome, o]) => {
      try { this.protos[nome] = await this._glb(gl, nome, o); } catch (e) { console.warn('detalhes: sem', nome, e.message); }
      prog(.3 + .4 * ++n / Object.keys(GLB).length);
    }));
    const passo = () => new Promise(r => setTimeout(r));
    this._marcos(); this._sitios(); prog(.8); await passo();
    this._estradas(); segredos(this); prog(.88); await passo();
    this._natureza(); prog(.94); await passo();
    this._malhas(); this._chamas(); this.vida = new Vida(this); this.pronto = true; prog(1); return this;
  }
  async _glb(gl, nome, o) {
    const g = (await gl.loadAsync(PROPS + nome + '.glb')).scene; g.updateMatrixWorld(true); const partes = [];
    g.traverse(m => {
      if (!m.isMesh) return; const geo = new THREE.BufferGeometry();
      for (const [k, a] of Object.entries(m.geometry.attributes)) { // tira a quantização antes de aplicar a matriz
        if (k === 'color') continue; const v = new Float32Array(a.count * a.itemSize);
        for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) v[i * a.itemSize + c] = a.getComponent(i, c);
        geo.setAttribute(k, new THREE.BufferAttribute(v, a.itemSize));
      }
      geo.setIndex(m.geometry.index); geo.applyMatrix4(m.matrixWorld);
      const mat = m.material; mat.vertexColors = false; if (o.cobre !== false) this.mats.cobrir(mat, o.tipo || 'pedra'); partes.push({ geo, mat });
    });
    const bb = new THREE.Box3(); for (const p of partes) { p.geo.computeBoundingBox(); bb.union(p.geo.boundingBox); }
    const c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3());
    for (const p of partes) { p.geo.translate(-c.x, -bb.min.y, -c.z); p.geo.computeBoundingSphere(); }
    const col = o.col ? [[0, 0, 0, s.x * o.col[0], s.y * o.col[1], s.z * o.col[2]]] : [];
    return { partes, col, classe: o.classe, solo: o.solo || 'pedra', tam: s };
  }
  // ---------- colocação ----------
  _livre(x, z, r = 0, folga = 1.25) { // fora de lugares, estradas, água, lava e outros sítios
    const t = this.terreno; if (Math.abs(x) > 1960 || Math.abs(z) > 1960) return false;
    for (const l of LUGARES) if ((x - l.x) ** 2 + (z - l.z) ** 2 < (l.r * folga + r) ** 2) return false;
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI / 4, px = i < 8 ? x + Math.cos(a) * r : x, pz = i < 8 ? z + Math.sin(a) * r : z;
      if (t.estrada(px, pz) > .05) return false; const h = t.altura(px, pz); if (t.agua(px, pz) > h - .35 || h < .5 || t.lava?.(px, pz)) return false;
    }
    return !this.ocupado(x, z, r);
  }
  _plano(x, z, r, max) { const t = this.terreno; let a = t.altura(x, z), b = a; for (let i = 0; i < 8; i++) { const h = t.altura(x + Math.cos(i * .785) * r, z + Math.sin(i * .785) * r); if (h < a) a = h; if (h > b) b = h; } return b - a < max; }
  reservar(x, z, r) { const o = [x, z, r]; for (let i = Math.floor((x - r) / 32); i <= Math.floor((x + r) / 32); i++) for (let j = Math.floor((z - r) / 32); j <= Math.floor((z + r) / 32); j++) { const k = i * 4096 + j; let a = this._occ.get(k); if (!a) this._occ.set(k, a = []); a.push(o); } }
  ocupado(x, z, r = 0) { const i0 = Math.floor((x - r) / 32), i1 = Math.floor((x + r) / 32), j0 = Math.floor((z - r) / 32), j1 = Math.floor((z + r) / 32); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = this._occ.get(i * 4096 + j); if (a) for (const o of a) if ((x - o[0]) ** 2 + (z - o[1]) ** 2 < (o[2] + r) ** 2) return true; } return false; }
  // põe uma peça. y omitido = chão. o: {e, ex,ey,ez, rx, rz, cor, afunda, semColisor}
  _poe(nome, x, z, ry = 0, o = {}) {
    const P = this.protos[nome]; if (!P) return null; const t = this.terreno, e = o.e || 1, ex = e * (o.ex || 1), ey = e * (o.ey || 1), ez = e * (o.ez || 1);
    const y = o.y ?? t.altura(x, z) - (o.afunda || 0);
    const m = new THREE.Matrix4().compose(this._v.set(x, y, z), this._qq.setFromEuler(this._e.set(o.rx || 0, ry, o.rz || 0, 'YXZ')), this._es.set(ex, ey, ez));
    const i = Math.floor(x / BL), j = Math.floor(z / BL), k = i * 4096 + j; let b = this.blocos.get(k); if (!b) this.blocos.set(k, b = { x: (i + .5) * BL, z: (j + .5) * BL, y0: y, y1: y, it: [] });
    b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y + P.tam.y * ey);
    const reg = t.bioma?.(x, z) || 'campina', tom = o.cor || (P.solo === 'pedra' ? TOM[reg] : [1, 1, 1]), v = .9 + .2 * ((x * 7.31 + z * 3.17) % 1 + 1) % 1;
    b.it.push({ P, m, c: [tom[0] * v, tom[1] * v, tom[2] * v] });
    if (this.fisica && !o.semColisor) { const c = Math.cos(ry), s = Math.sin(ry); for (const [lx, ly, lz, l, a, p, r = 0] of P.col) { const X = lx * ex, Z = lz * ez; if (a * ey < .35) continue; this.fisica.caixa(x + X * c + Z * s, y + ly * ey, z - X * s + Z * c, l * ex, a * ey, p * ez, ry + r, { solo: P.solo, escala: a * ey > .9, dados: { detalhe: nome } }); } }
    return { x, y, z };
  }
  // peça em coordenadas locais de um sítio
  _em(S, nome, lx, lz, ry = 0, o = {}) { const c = Math.cos(S.ry), s = Math.sin(S.ry); return this._poe(nome, S.x + lx * c + lz * s, S.z - lx * s + lz * c, S.ry + ry, o); }
  _bau(S, lx, lz, ry = 0) { const p = this._em(S, 'bau', lx, lz, ry, { e: 1.25 }); if (p) this.baus.push({ id: 'det_bau_' + this.baus.length, ...p, ry: S.ry + ry, sitio: S.tipo }); }
  _fogo(S, lx, lz) { const p = this._em(S, 'fogueira', lx, lz, 0, { e: 1.15, afunda: .04 }); if (p) this.fogueiras.push({ x: p.x, y: p.y + .15, z: p.z }); }
  _sitio(tipo, x, z, r, rnd) {
    const S = { tipo, x, z, r, ry: rnd() * 6.283 }; this.reservar(x, z, r); this['_s_' + tipo](S, rnd);
    this.pois.push({ id: tipo + '_' + this.pois.length, tipo, nome: NOMES[tipo], x, y: this.terreno.altura(x, z), z, r, regiao: this.terreno.bioma?.(x, z) });
  }
  _s_ruina(S, r) {
    const L = 5.6;
    this._em(S, 'arco', 0, L, 0, { afunda: .15 });
    this._em(S, r() < .5 ? 'muro_a' : 'muro_b', -L - .1, L - 3.4, Math.PI / 2, { afunda: .25 });
    this._em(S, 'muro_b', -L - .1, -2.6, Math.PI / 2, { afunda: .4 });
    this._em(S, 'muro_a', -2.4, -L, 0, { afunda: .25 });
    this._em(S, 'muro_janela', 3.2, -L, Math.PI, { afunda: .25 });
    this._em(S, r() < .5 ? 'muro_b' : 'muro_a', L + .1, -.6, -Math.PI / 2, { afunda: .3 });
    this._em(S, 'coluna', -2.2, .6, 0, { afunda: .1 }); this._em(S, r() < .5 ? 'coluna' : 'coluna_quebrada', 2.2, .6, 0, { afunda: .1 });
    this._em(S, 'coluna_caida', 2.8, 3.1, r() * 3, { afunda: .1 });
    for (let i = 0; i < 5; i++) this._em(S, 'escombros', (r() - .5) * 15, (r() - .5) * 15, r() * 6, { afunda: .1, e: .6 + r() * .8 });
    if (r() < .75) this._bau(S, -3.8, -4.2, .5);
    if (r() < .5) this._em(S, 'estatua', 0, -4, 0, { e: 1.5, afunda: .1 });
  }
  _s_torre(S, r) {
    this._em(S, 'torre', 0, 0, 0, { afunda: .5, e: .9 + r() * .35 });
    this._em(S, 'muro_b', 6.6, -1, .15, { afunda: .4 }); this._em(S, 'muro_a', -7.2, 1.5, -.2, { afunda: .8 });
    for (let i = 0; i < 8; i++) { const a = r() * 6.3, d = 4.6 + r() * 4; this._em(S, 'escombros', Math.cos(a) * d, Math.sin(a) * d, r() * 6, { afunda: .1, e: .7 + r() }); }
    this._bau(S, .6, -.8, 2.6);
  }
  _s_acampamento(S, r) {
    this._fogo(S, 0, 0);
    this._em(S, 'barraca', -3.6, -.6, Math.PI / 2 + .15, { afunda: .05 }); this._em(S, r() < .6 ? 'barraca' : 'toldo', .8, -4, .1, { afunda: .05 });
    this._em(S, 'banco_tronco', 1.7, .2, Math.PI / 2 + .2); this._em(S, 'banco_tronco', -.3, 1.8, .1);
    this._em(S, 'barril', 3.3, -2.4, r() * 6); this._em(S, 'barril', 3.9, -1.7, r() * 6); this._em(S, 'caixote', 3.2, -1.3, r(), { e: 1.2 }); this._em(S, 'caixote', -2.8, -3.6, r() * 3, { e: 1.4 });
    this._em(S, 'cesto', 2.6, -2.8, r() * 6, { e: 1.5 }); this._em(S, 'lenha', -2.9, 3, .7); this._em(S, 'toco', 3.4, 2.6, r() * 6, { e: .8 }); this._em(S, 'machado', 3.4, 2.6, 1, { y: this.terreno.altura(S.x, S.z) + .5, rz: 2.5, e: 1.1, semColisor: true });
    this._em(S, 'estandarte', 4.6, .8, -1.2);
    if (r() < .5) this._bau(S, -1.6, -3.4, .2);
  }
  _s_carroca(S, r) {
    this._em(S, r() < .5 ? 'carroca' : 'carroca_quebrada', 0, 0, 0, { afunda: .03 });
    for (let i = 0; i < 4; i++) this._em(S, r() < .5 ? 'caixote' : 'barril', 1.8 + r() * 2.5, (r() - .5) * 5, r() * 6, { e: 1.1, rz: r() < .3 ? .9 : 0 });
    this._em(S, 'cesto', -1.7, 1.3, r() * 6, { e: 1.5 }); if (r() < .35) this._bau(S, -2, -.8, 1.4); if (r() < .4) this._fogo(S, -3.5, 2);
  }
  _s_circulo(S, r) {
    const n = 7 + (r() * 3 | 0);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283; if (r() < .12) { this._em(S, 'monolito', Math.cos(a) * 6.4, Math.sin(a) * 6.4, -a, { rz: 1.45, afunda: .1, e: .8 }); continue; } this._em(S, 'monolito', Math.cos(a) * 6.4, Math.sin(a) * 6.4, Math.PI / 2 - a, { e: .75 + r() * .5, afunda: .3, rz: (r() - .5) * .18 }); }
    this._em(S, 'obelisco', 0, 0, 0, { afunda: .1, e: .85 }); this._em(S, 'altar', 0, 2.2, 0, { afunda: .1 }); if (r() < .5) this._bau(S, 0, -1.8, 0);
  }
  _s_lenhador(S, r) {
    for (let i = 0; i < 6; i++) this._em(S, 'toco', (r() - .5) * 12, (r() - .5) * 12, r() * 6, { e: .6 + r() * .6, afunda: .1 });
    this._em(S, 'tronco', 2, 2, r() * 3, { e: 1.3, afunda: .08 }); this._em(S, 'tronco', -3, -1, r() * 3, { e: 1.1, afunda: .08 });
    this._em(S, 'lenha', -1, 3.2, r() * 3); this._em(S, 'lenha', .9, 3.6, r() * 3); this._em(S, 'carroca', 3.8, -3, r() * 6, { afunda: .03 }); this._em(S, 'raizes', -4, 3, r() * 6, { afunda: .15 });
  }
  _s_rochedo(S, r) {
    this._em(S, 'penhasco', 0, 0, 0, { e: 1.2 + r() * 1.4, afunda: 1.4, ey: 1 + r() * .7 });
    this._em(S, 'penhasco', (r() - .5) * 7, 4 + r() * 3, 2 + r() * 2, { e: .7 + r() * .7, afunda: 1.2 });
    for (let i = 0; i < 9; i++) { const a = r() * 6.3, d = 7 + r() * 9, e = .5 + r() * r() * 2.4; this._em(S, ['rocha_a', 'rocha_d', 'rocha_e', 'rocha_b'][r() * 4 | 0], Math.cos(a) * d, Math.sin(a) * d, r() * 6, { e, afunda: .25 * e }); }
  }
  _s_estatua(S, r) {
    this._em(S, 'pedestal', 0, 0, 0, { afunda: .2 }); this._em(S, 'estatua', 0, 0, 0, { e: 2.1, y: this.terreno.altura(S.x, S.z) + 1.15 });
    for (const [a, b] of [[-3.4, -3], [3.4, -3], [-3.4, 3], [3.4, 3]]) this._em(S, r() < .5 ? 'coluna' : 'coluna_quebrada', a, b, 0, { afunda: .15 });
    for (let i = 0; i < 4; i++) this._em(S, 'escombros', (r() - .5) * 10, (r() - .5) * 10, r() * 6, { afunda: .1 });
    if (r() < .4) this._bau(S, 0, -2.3, Math.PI);
  }
  _s_colosso(S, r) {
    this._em(S, 'pedestal', 0, 0, 0, { e: 3.4, afunda: 1 }); this._em(S, 'estatua', 0, 0, 0, { e: 7.5, y: this.terreno.altura(S.x, S.z) + 3.5, cor: [1.15, 1.1, .98] });
    const t = this.terreno, h0 = t.altura(S.x, S.z), c = Math.cos(S.ry), s = Math.sin(S.ry);
    for (let i = -1; i <= 1; i += 2) for (let j = 0; j < 3; j++) { const nome = r() < .6 ? 'coluna' : 'coluna_quebrada', lx = i * 8, lz = 6 + j * 5; if (Math.abs(t.altura(S.x + lx * c + lz * s, S.z - lx * s + lz * c) - h0) < 2.5) this._em(S, nome, lx, lz, 0, { e: 1.6, afunda: .6 }); }
    for (let i = 0; i < 10; i++) this._em(S, 'escombros', (r() - .5) * 22, (r() - .5) * 22, r() * 6, { afunda: .2, e: 1 + r() * 1.5 });
    this._bau(S, 0, 5, 0);
  }
  _s_arco(S, r) {
    this._em(S, 'arco', 0, 0, 0, { e: 2.8, afunda: .6 });
    for (const i of [-1, 1]) { this._em(S, 'muro_b', i * 10.5, 0, 0, { e: 1.5, afunda: .8 }); this._em(S, 'monolito', i * 6, 7, 0, { e: 1.3, afunda: .4 }); }
    for (let i = 0; i < 8; i++) this._em(S, 'escombros', (r() - .5) * 20, (r() - .5) * 14, r() * 6, { afunda: .2, e: 1 + r() });
    this._em(S, 'coluna_caida', 4, -5, r() * 3, { e: 1.5, afunda: .2 });
  }
  _ossos(S, r, n, raio) { for (let i = 0; i < n; i++) { const a = r() * 6.3, d = raio * (.55 + r() * .6); this._em(S, 'cranio', Math.cos(a) * d, Math.sin(a) * d, r() * 6, { e: .6 + r() * .6, afunda: .08 }); } }
  _s_ossada(S, r) { this._em(S, 'ossada', 0, 0, 0, { e: .95 + r() * .4, afunda: .25 }); this._ossos(S, r, 3, 8); if (r() < .5) this._bau(S, .2, .6, r() * 3); }
  _s_leviata(S, r) {
    this._em(S, 'ossada', 0, 0, 0, { e: 2.9, afunda: .9 }); this._ossos(S, r, 6, 19);
    for (const i of [-1, 1]) for (let j = 0; j < 2; j++) this._em(S, S.x > 0 && S.z < -600 ? 'obsidiana' : 'agulha_baixa', i * (11 + j * 3), -8 + j * 14, r() * 6, { e: 1 + r() * .6, afunda: .5 });
    this._bau(S, 0, 1, 0);
  }
  _s_agulhas(S, r) {
    this._em(S, 'agulha', 0, 0, 0, { e: 1.1 + r() * .5, afunda: .5 });
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + r() * .6, d = 4.5 + r() * 5; this._em(S, r() < .45 ? 'agulha' : 'agulha_baixa', Math.cos(a) * d, Math.sin(a) * d, r() * 6, { e: .5 + r() * .5, afunda: .4 }); }
    for (let i = 0; i < 6; i++) { const e = .4 + r(); this._em(S, 'rocha_d', (r() - .5) * 18, (r() - .5) * 18, r() * 6, { e, afunda: .25 * e }); }
  }
  _s_caravana(S, r) {
    this._fogo(S, 0, 0);
    this._em(S, 'toldo', 0, -4, 0); this._em(S, 'toldo', -4.2, .2, Math.PI / 2); this._em(S, 'barraca', 4.3, -.5, -Math.PI / 2, { e: 1.2 }); this._em(S, 'carroca', 3, 4.2, .9, { afunda: .03 });
    for (let i = 0; i < 11; i++) this._em(S, ['anfora', 'vaso', 'vaso_pintado', 'cesto'][r() * 4 | 0], (i < 6 ? -2.6 : 2) + r() * 1.8, -3.6 + r() * 2, r() * 6, { e: 1.4 + r() * .5 });
    this._em(S, 'banco_tronco', 1.8, .3, Math.PI / 2); this._em(S, 'estandarte', -2, 4, .4); this._em(S, 'caixote', 1.4, 4, r(), { e: 1.3 }); if (r() < .6) this._bau(S, -3.2, -2.8, .7);
  }
  _s_soterrado(S, r) { // um gigante de pedra afundado na areia
    const P = this.protos.estatua, e = 6, chao = this.terreno.altura(S.x, S.z);
    if (P) this._em(S, 'estatua', 0, 0, 0, { e, y: chao - P.tam.y * e * .66, rz: .2 + r() * .15, rx: -.1 });
    this._em(S, 'obelisco', -6, 3, r(), { rz: .35, afunda: .8, e: 1.2 }); this._em(S, 'coluna_caida', 5, 4, r() * 3, { e: 1.7, afunda: .35 });
    for (let i = 0; i < 4; i++) this._em(S, r() < .5 ? 'coluna' : 'coluna_quebrada', -4.5 + i * 3, -6, 0, { e: 1.4, afunda: .8 + r() * 2 });
    for (let i = 0; i < 9; i++) this._em(S, 'escombros', (r() - .5) * 18, (r() - .5) * 18, r() * 6, { afunda: .2, e: .8 + r() });
    this._bau(S, 0, 4.5, 0);
  }
  _s_basalto(S, r) {
    this._em(S, 'basalto', 0, 0, 0, { e: 1 + r() * .5, afunda: .2 });
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * .5, d = 3.8 + r() * 5; this._em(S, r() < .25 ? 'basalto' : 'basalto_baixo', Math.cos(a) * d, Math.sin(a) * d, r() * 6, { e: .6 + r() * .5, afunda: .25 }); }
    for (let i = 0; i < 3; i++) this._em(S, 'cristais', (r() - .5) * 12, (r() - .5) * 12, r() * 6, { e: .8 + r() * .7, afunda: .05 });
  }
  _s_obsidiana(S, r) {
    this._em(S, 'obsidiana', 0, 0, 0, { e: 1.6 + r() * .6, afunda: .3 });
    for (let i = 0; i < 7; i++) { const a = i * .9, d = 3.5 + r() * 5; this._em(S, r() < .65 ? 'obsidiana' : 'cristais', Math.cos(a) * d, Math.sin(a) * d, r() * 6, { e: .6 + r() * .7, afunda: .15 }); }
    if (r() < .5) this._bau(S, 2.2, 1.6, 2);
  }
  _boca(S, lx, lz, e) { const p = this._em(S, 'cratera', lx, lz, 0, { e, afunda: .06 }); if (p) this.bocas.push({ x: p.x, y: p.y + .1, z: p.z, r: 1.65 * e, s: 1.8 * e }); }
  _s_cratera(S, r) {
    this._boca(S, 0, 0, 1.2 + r() * .4);
    if (r() < .6) this._boca(S, 6 + r() * 2, 3, .6);
    for (let i = 0; i < 8; i++) { const a = i * .8 + r() * .4, d = 4.5 + r() * 5; this._em(S, ['basalto_baixo', 'obsidiana', 'cristais', 'rocha_e'][r() * 4 | 0], Math.cos(a) * d, Math.sin(a) * d, r() * 6, { e: .6 + r() * .6, afunda: .2 }); }
  }
  _s_cinzas(S, r) {
    this._em(S, 'altar', 0, 0, 0, { e: 1.5, afunda: .1 }); this._em(S, 'cranio', 0, 0, 0, { e: .55, y: this.terreno.altura(S.x, S.z) + 1.2 });
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; this._em(S, 'estaca', Math.cos(a) * 5.2, Math.sin(a) * 5.2, -a + Math.PI / 2 + Math.PI, { e: .9 + r() * .4, afunda: .1 }); }
    this._boca(S, 0, 3.4, .55); this._boca(S, 0, -3.4, .55); this._ossos(S, r, 4, 6); this._bau(S, 2.4, 0, -Math.PI / 2);
  }
  _marcos() {
    MARCOS.forEach(([tipo, x0, z0], k) => {
      const r = acaso(9000 + k);
      for (let i = 0; i < 400; i++) { const d = i * .8, a = i * 2.4, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d; if (this._livre(x, z, 13, 1.15) && this._plano(x, z, 11, 3.5)) { this._sitio(tipo, x, z, 14, r); break; } }
    });
  }
  _sitios() {
    const G = 175, n = Math.floor(1950 / G);
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
      const r = acaso(semente(i, j, 1));
      for (let t = 0; t < 14; t++) {
        const x = (i + .08 + .84 * r()) * G, z = (j + .08 + .84 * r()) * G, reg = this.terreno.bioma?.(x, z) || 'campina', P = SITIOS[reg] || SITIOS.campina;
        if (!this._livre(x, z, 9) || !this._plano(x, z, 7.5, 2)) continue;
        let s = 0; for (const k in P) s += P[k]; s *= r(); let tipo; for (tipo in P) { s -= P[tipo]; if (s <= 0) break; }
        this._sitio(tipo, x, z, tipo === 'rochedo' || tipo === 'ossada' ? 12 : 9, r); break;
      }
    }
    // segunda passada: deserto e brasas são abertos e vazios, pedem mais coisa para achar
    const H = 115, m = Math.floor(1950 / H);
    for (let i = -m; i < m; i++) for (let j = -m; j < m; j++) {
      const r = acaso(semente(i, j, 3));
      for (let t = 0; t < 6; t++) {
        const x = (i + .1 + .8 * r()) * H, z = (j + .1 + .8 * r()) * H, reg = this.terreno.bioma?.(x, z);
        if (reg !== 'deserto' && reg !== 'brasas') break;
        if (!this._livre(x, z, 9) || !this._plano(x, z, 7.5, 2.6)) continue;
        const L = reg === 'deserto' ? ['agulhas', 'ossada', 'agulhas', 'ruina'] : ['basalto', 'cratera', 'obsidiana', 'basalto', 'ossada'];
        this._sitio(L[r() * L.length | 0], x, z, 10, r); break;
      }
    }
  }
  _estradas() { // cercas, placas, marcos de légua e carroças na beira
    const t = this.terreno, pts = new Map(), r = acaso(424242);
    for (let z = -1940; z < 1940; z += 6) for (let x = -1940; x < 1940; x += 6) {
      if (t.estrada(x, z) < .8) continue; const k = Math.floor(x / 34) * 4096 + Math.floor(z / 34); if (!pts.has(k)) pts.set(k, [x, z]);
    }
    let n = 0;
    for (const [x, z] of pts.values()) {
      let dx = 1, dz = 0, melhor = -1; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI, c = Math.cos(a), s = Math.sin(a); let v = 0; for (const d of [-14, -9, -5, 5, 9, 14]) v += t.estrada(x + c * d, z + s * d); if (v > melhor) { melhor = v; dx = c; dz = s; } }
      const lado = r() < .5 ? -1 : 1, nx = -dz * lado, nz = dx * lado; let d = 2; while (d < 14 && t.estrada(x + nx * d, z + nz * d) > .03) d += .5; if (d >= 14) continue;
      const bx = x + nx * (d + 1), bz = z + nz * (d + 1), ry = Math.atan2(-dz, dx), q = r(); n++;
      if (q < .34) { // cerca ao longo da estrada
        for (let i = -3; i < 4; i++) { const px = bx + dx * i * 3, pz = bz + dz * i * 3; if (this._livre(px, pz, .4, 1.02) && this._plano(px, pz, 1.5, 1.3)) this._poe(r() < .12 ? 'cerca_quebrada' : 'cerca', px, pz, ry, { afunda: .08 }); }
      } else if (q < .46) { if (this._livre(bx, bz, .5, 1.02)) this._poe('placa', bx, bz, ry + (r() - .5) * .5, { afunda: .1 }); }
      else if (q < .68) { if (this._livre(bx, bz, .5, 1.02)) this._poe('marco', bx, bz, ry, { afunda: .12 }); }
      else if (q < .75) { const px = bx + nx * 2.5, pz = bz + nz * 2.5; if (this._livre(px, pz, 4) && this._plano(px, pz, 3, 1)) this._sitio('carroca', px, pz, 5, r); }
      else if (q < .92) { const px = bx + nx, pz = bz + nz; if (this._livre(px, pz, 2)) { const e = .7 + r(); this._poe(r() < .5 ? 'rocha_d' : 'rocha_e', px, pz, r() * 6, { e, afunda: .3 * e }); } }
    }
    this.nEstrada = n;
  }
  _natureza() { // afloramentos, matacões e penhascos nas encostas
    const t = this.terreno, G = 54, n = Math.floor(1960 / G), R = ['rocha_a', 'rocha_d', 'rocha_e', 'rocha_b'];
    const chance = { campina: .2, floresta: .26, picos: .72, brasas: .62, deserto: .34, pantano: .16, costa: .46 };
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
      const r = acaso(semente(i, j, 7)), x = (i + r()) * G, z = (j + r()) * G, reg = t.bioma?.(x, z) || 'campina';
      t.normal(x, z, this._n); const enc = this._n.y;
      if (enc < .86 && enc > .45 && r() < (reg === 'picos' || reg === 'brasas' ? .7 : .35)) { // penhasco encravado, de costas para o morro
        if (!this._livre(x, z, 9)) continue; const e = 1.4 + r() * r() * 2.6, ry = Math.atan2(this._n.x, this._n.z) + (r() - .5) * .5, h = t.altura(x, z);
        const baixo = Math.min(h, t.altura(x + Math.sin(ry) * 2 * e, z + Math.cos(ry) * 2 * e));
        this._poe('penhasco', x, z, ry, { e, y: baixo - .8 * e, ey: 1 + r() * .6 }); this.reservar(x, z, 4 * e); continue;
      }
      if (r() > chance[reg] || !this._livre(x, z, 4)) continue;
      const propria = reg === 'brasas' ? ['basalto_baixo', 'obsidiana', 'cristais', 'basalto', 'basalto_baixo'] : reg === 'deserto' ? ['agulha_baixa', 'cranio', 'agulha'] : null;
      if (propria && r() < (reg === 'brasas' ? .7 : .5)) { const nome = propria[r() * propria.length | 0], e = .6 + r() * .9; this._poe(nome, x, z, r() * 6.3, { e, afunda: (nome === 'cranio' ? .08 : .3) * e }); this.reservar(x, z, 3 * e); continue; }
      const big = 1.3 + r() * r() * 3.8; this._poe(R[r() * 3 | 0], x, z, r() * 6.3, { e: big, afunda: .3 * big, rz: (r() - .5) * .25 });
      const m = 2 + r() * 4 | 0;
      for (let k = 0; k < m; k++) { const a = r() * 6.3, d = big + 1 + r() * 4, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, e = .35 + r() * big * .4; if (t.estrada(px, pz) < .05 && !(t.agua(px, pz) > t.altura(px, pz))) this._poe(R[r() * 4 | 0], px, pz, r() * 6.3, { e, afunda: .25 * e }); }
      this.reservar(x, z, big + 1);
      if ((reg === 'floresta' || reg === 'pantano') && r() < .5) { const px = x + 6, pz = z + 3; if (this._livre(px, pz, 2.5)) this._poe(r() < .6 ? 'tronco' : 'raizes', px, pz, r() * 6.3, { e: 1 + r() * .6, afunda: .12 }); }
    }
  }
  // ---------- desenho ----------
  _malhas() {
    const tot = new Map(); for (const b of this.blocos.values()) for (const it of b.it) tot.set(it.P, (tot.get(it.P) || 0) + 1);
    const branco = new Float32Array([1, 1, 1]);
    for (const [P, n] of tot) {
      P.n = 0; P.malhas = P.partes.map(p => { const m = new THREE.InstancedMesh(p.geo, p.mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < n; i++) m.instanceColor.array.set(branco, i * 3); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = P.classe !== 'pequeno' && (this.q.nivel !== 'baixa' || P.classe === 'gigante' || P.classe === 'estrutura' || Math.max(P.tam.x, P.tam.y, P.tam.z) > 2.5); m.receiveShadow = true; this.g.add(m); return m; });
    }
    this.usados = [...tot.keys()];
    for (const b of this.blocos.values()) { b.r = Math.hypot(BL * .5 + 20, BL * .5 + 20, (b.y1 - b.y0) / 2); b.cy = (b.y0 + b.y1) / 2; }
  }
  _chamas() { // fogo animado (dois planos em cruz) + poucas luzes que seguem as fogueiras mais próximas
    const g = new THREE.BufferGeometry(), P = [], U = [], I = [];
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, c = Math.cos(a) * .42, s = Math.sin(a) * .42, o = k * 4; P.push(-c, 0, -s, c, 0, s, -c, 1.25, -s, c, 1.25, s); U.push(0, 0, 1, 0, 0, 1, 1, 1); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    this.uT = { value: 0 };
    const m = new THREE.ShaderMaterial({
      uniforms: { uT: this.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vU;varying float vF;void main(){vU=uv;vF=instanceMatrix[3].x*1.7+instanceMatrix[3].z;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float uT;varying vec2 vU;varying float vF;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 p=vU;float t=uT+vF;float r=n(vec2(p.x*4.,p.y*3.-t*3.2))*.65+n(vec2(p.x*9.,p.y*7.-t*6.))*.35;float x=abs(p.x-.5+(r-.5)*.25*p.y)*2.;
float a=smoothstep(0.,.35,(1.-p.y)*(1.-x*x)-r*.55+.12)*smoothstep(0.,.08,p.y);vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.78,.25),smoothstep(.25,.9,a*(1.-p.y)));gl_FragColor=vec4(c*a*1.5,a);
#include <colorspace_fragment>
}`,
    });
    const f = this.chama = new THREE.InstancedMesh(g, m, Math.max(1, this.fogueiras.length + this.bocas.length)); f.count = 0; f.frustumCulled = false; this.g.add(f);
    this.luzes = Array.from({ length: { baixa: 0, media: 1, alta: 2 }[this.q.nivel] ?? 1 }, () => { const l = new THREE.PointLight('#ff8a3a', 0, 14, 1.6); this.g.add(l); return l; });
  }
  // remonta as listas visíveis (chamado quando a câmera anda ou gira)
  _monta(camera) {
    const p = camera.position; this._f.setFromProjectionMatrix(this._pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const P of this.usados) P.n = 0;
    for (const b of this.blocos.values()) {
      const d = Math.hypot(b.x - p.x, b.z - p.z) - BL * .7; if (d > DIST.gigante * this.k) continue;
      this._s.center.set(b.x, b.cy, b.z); this._s.radius = b.r; const vis = this._f.intersectsSphere(this._s), perto = d < (this.q.distSombra || 70);
      if (!vis && !perto) continue;
      for (const { P, m, c } of b.it) {
        const e = m.elements, lim = DIST[P.classe] * this.k * Math.max(1, Math.min(2.2, e[5] * .7)), dx = e[12] - p.x, dz = e[14] - p.z; if (dx * dx + dz * dz > lim * lim) continue;
        const i = P.n++; for (const im of P.malhas) { im.instanceMatrix.array.set(e, i * 16); im.instanceColor.array.set(c, i * 3); }
      }
    }
    for (const P of this.usados) for (const im of P.malhas) { im.count = P.n; im.visible = P.n > 0; if (!P.n) continue; const a = im.instanceMatrix, k = im.instanceColor; a.clearUpdateRanges(); a.addUpdateRange(0, P.n * 16); a.needsUpdate = true; k.clearUpdateRanges(); k.addUpdateRange(0, P.n * 3); k.needsUpdate = true; }
    // fogueiras
    const perto = this.fogueiras.concat(this.bocas).map(f => [Math.hypot(f.x - p.x, f.z - p.z), f]).filter(a => a[0] < 220).sort((a, b) => a[0] - b[0]); let n = 0;
    for (const [, f] of perto) { const s = f.s || 1; this._m.makeScale(s, s * .8, s).setPosition(f.x, f.y, f.z); this.chama.setMatrixAt(n++, this._m); }
    this.chama.count = n; this.chama.instanceMatrix.needsUpdate = true; this._perto = perto;
  }
  atualizar(dt, camera, foco) {
    if (!this.pronto) return; const f = foco || camera.position, dentro = f.x > 2300 || f.y < -100; this.g.visible = !dentro; if (dentro) return;
    this._queimar(dt); this.vida?.atualizar(dt, camera, f, this._jogo?.ceu?.noite || 0); this.t += dt; this.uT.value = this.t % 600; camera.updateMatrixWorld(); camera.getWorldDirection(this._d);
    if (this._cp.distanceToSquared(camera.position) > 9 || this._d.dot(this._cd) < .995) { this._cp.copy(camera.position); this._cd.copy(this._d); this._monta(camera); }
    for (let i = 0; i < this.luzes.length; i++) { const l = this.luzes[i], a = this._perto?.[i]; if (a && a[0] < 60) { l.position.set(a[1].x, a[1].y + .7, a[1].z); l.intensity = 14 * (.85 + .1 * Math.sin(this.t * 11 + i) + .08 * Math.sin(this.t * 23)); } else l.intensity = 0; }
  }
  // chame depois de carregar os dois: tira árvores e capim de dentro dos sítios
  ligarFlora(flora) {
    const antes = flora._ocupado.bind(flora); flora._ocupado = (x, z, f = 1) => antes(x, z, f) || this.ocupado(x, z, f > 1 ? 1.5 : 0);
    for (const b of flora.blocos.values()) flora._solta(b); flora.blocos.clear(); flora._fc = [1e9, 1e9]; flora._cx0 = undefined; flora._sujo = true;
  }
  // liga ao jogo: abrir baú (botão da tela e tecla) e queimadura nas bocas de fogo. Chame uma vez, depois da história.
  ligarJogo(J, regras) {
    const perto = () => { const b = this.bauPerto(J.jogador.pos, 1.9); return b && !regras.e.baus.includes(b.id) ? b : null; };
    (J.interacoes ||= []).push(() => { const b = J.jogador.vivo && perto(); return b ? { texto: 'Abrir o baú', nome: '', x: b.x, y: b.y, z: b.z } : null; });
    // entra por dentro de historia.interagir: jogo.js redefine jogador.aoInteragir depois desta chamada, e chama a história primeiro
    const abrir = () => { const b = J.jogador.vivo && perto(); if (!b) return false; b.aberto = true; regras.abrirBau(b.id, b.tabela || 'bau_comum', regras.e.nivel); return true; };
    const H = J.historia, antes = H.interagir;
    H.interagir = () => antes() || abrir();
    this._jogo = J; this._tq = 0;
    ligarSegredos(this, J, regras);
  }
  _queimar(dt) {
    const j = this._jogo?.jogador; if (!j?.vivo || (this._tq -= dt) > 0) return; const p = j.pos;
    if (this.bocas.some(b => (b.x - p.x) ** 2 + (b.z - p.z) ** 2 < b.r * b.r && Math.abs(b.y - p.y) < 1.2)) { this._tq = .6; j.receberDano({ dano: 8, tipo: 'magia', elem: 'fogo', forca: .2, inaparavel: true }); }
  }
  // baú fechado mais perto de p
  bauPerto(p, r = 2) { return this.baus.find(b => !b.aberto && (b.x - p.x) ** 2 + (b.z - p.z) ** 2 < r * r && Math.abs(b.y - p.y) < 2.5) || null; }
}
