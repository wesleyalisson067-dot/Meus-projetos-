// Vegetação e rochas de Feralume: distribuição determinística por blocos de 60 m, 3 níveis de detalhe com esmaecer, impostores numa só chamada,
// tapete de capim lido na placa de vídeo, colisores na Física. Uso: new Flora({cena,terreno,q,fisica}); await carregar(prog); atualizar(dt,camera,foco,vento)
import * as THREE from 'three';
import { REGIOES, LUGARES } from '../mapa.js';
import { U, BASE, material, profundidade, carregarTexturas, carregarMalhas, instancia } from './flora_mat.js';
const L = 60, S = 12, N = 256; // bloco (m), números por instância, lado do mapa do capim (m)
const h1 = (a, b, c) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const rv = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h1(i, j, s) * (1 - u) + h1(i + 1, j, s) * u) * (1 - v) + (h1(i, j + 1, s) * (1 - u) + h1(i + 1, j + 1, s) * u) * v; };
const ruido = (x, z, e, s) => rv(x / e, z / e, s) * .65 + rv(x / e * 2.3, z / e * 2.3, s + 9) * .35;
const pas = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const RI = REGIOES.map(r => r.id);
// árvores por região: [espécie, peso, escala mín, máx]; d(n, h) = chance por célula de 6 m (n: ruído de bosque)
const ARV = {
  campina: { d: n => .012 + .56 * pas(.50, .64, n), e: [['carvalho1', 3, .7, 1.2], ['carvalho2', 3, .6, 1.2], ['betula', 3, .6, 1.15], ['abeto2', .35, .45, 1]], ny: .84 },
  floresta: { d: n => .33 + .24 * pas(.4, .7, n), e: [['antiga1', 1.1, .75, 1.1], ['antiga2', 1.1, .75, 1.15], ['carvalho1', 1.6, .8, 1.25], ['carvalho2', 1.4, .6, 1.1], ['betula', 1, .7, 1.15], ['abeto1', 1.3, .7, 1.4], ['abeto2', .7, .3, .9]], ny: .76 },
  picos: { d: (n, h) => (.05 + .5 * pas(.42, .62, n)) * (1 - pas(270, 390, h)), e: [['abeto1', 5, .55, 1.2], ['abeto2', 5, .35, 1.2], ['seca', .5, .6, 1]], ny: .74 },
  brasas: { d: n => .07 + .3 * pas(.45, .66, n), e: [['queimada1', 5, .7, 1.2], ['queimada2', 4, .6, 1.3]], ny: .8 },
  deserto: { d: n => .012 + .13 * pas(.46, .68, n), e: [['quiver1', 3, .7, 1.2], ['quiver2', 3, .6, 1.2], ['cacto', 4, .6, 1.2]], ny: .86 },
  pantano: { d: n => .07 + .27 * pas(.4, .62, n), e: [['pantano1', 5, .7, 1.2], ['pantano2', 5, .75, 1.3], ['seca', 1.2, .6, 1.05]], ny: .8 },
  costa: { d: n => .018 + .36 * pas(.48, .64, n), e: [['pinho', 6, .7, 1.25], ['carvalho2', .5, .5, .8]], ny: .8 },
};
// sub-bosque por célula de 3 m: [tipo, chance, escala mín, máx, o ruído ajuda?]
const SUB = {
  campina: [['rocha_musgo2_0', .003, .3, 1.1, 0], ['rocha_musgo2_1', .003, .3, 1.2, 0], ['tronco', .0012, .6, 1.1, 1], ['toco', .0008, .7, 1.1, 1], ['arbusto', .034, .5, 1.15, 1], ['moita', .030, .5, 1.1, 1], ['samambaia0', .02, .6, 1.1, 1], ['folhagem', .05, .7, 1.3, 0], ['urtiga', .03, .7, 1.1, 1]],
  floresta: [['raiz', .004, .5, .85, 0], ['tronco', .007, .7, 1.4, 0], ['toco', .006, .7, 1.4, 0], ['rocha_musgo1_0', .005, .3, 1.3, 0], ['rocha_musgo1_1', .005, .3, 1.3, 0], ['rocha_musgo1_2', .005, .3, 1.2, 0], ['arbusto', .022, .5, 1, 0], ['moita', .028, .5, 1.05, 0], ['samambaia0', .26, .6, 1.5, 0], ['samambaia1', .24, .6, 1.5, 0], ['folhagem', .10, .8, 1.5, 0], ['urtiga', .05, .7, 1.2, 0]],
  picos: [['rocha_musgo2_2', .006, .4, 1.3, 0], ['rocha_musgo2_0', .006, .4, 1.4, 0], ['arbusto_seco', .022, .5, 1, 0], ['toco', .003, .6, 1, 1], ['tronco', .003, .6, 1.1, 1], ['moita', .012, .4, .8, 1]],
  brasas: [['rocha_fragua_0', .022, .2, 1, 0], ['tronco', .008, .5, 1, 1], ['toco', .009, .6, 1.1, 1], ['arbusto_seco', .075, .5, 1.2, 0]],
  deserto: [['rocha_deserto_0', .012, .2, 1, 0], ['tronco', .0015, .4, .8, 0], ['arbusto_seco', .055, .5, 1.2, 1], ['arbusto_cinza', .032, .5, 1.1, 1]],
  oasis: [['samambaia1', .1, .6, 1.2, 0], ['folhagem', .18, .8, 1.4, 0], ['moita', .08, .5, 1, 0], ['arbusto', .05, .5, 1, 0]],
  pantano: [['tronco', .007, .6, 1.2, 0], ['raiz', .004, .5, .8, 0], ['toco', .003, .7, 1.2, 0], ['rocha_musgo1_0', .003, .4, 1, 0], ['samambaia0', .08, .7, 1.3, 0], ['samambaia1', .05, .7, 1.2, 0], ['folhagem', .08, .8, 1.5, 0], ['moita', .03, .6, 1.1, 0]],
  costa: [['rocha_costa_0', .004, .2, .8, 0], ['tronco', .001, .5, 1, 1], ['arbusto', .026, .5, 1.05, 1], ['arbusto_cinza', .024, .5, 1, 1], ['moita', .022, .5, 1, 1], ['folhagem', .03, .7, 1.2, 0]],
};
const PEDRA = { campina: ['rocha_musgo2_0', .004], floresta: ['rocha_musgo1_1', .012], picos: ['rocha_musgo2_2', .035], brasas: ['rocha_fragua_0', .035], deserto: ['rocha_deserto_0', .014], pantano: ['rocha_musgo1_0', .003], costa: ['rocha_costa_0', .016] };
const RAIO = { carvalho1: .5, carvalho2: .42, betula: .2, antiga1: 1.9, antiga2: 1.5, abeto1: .3, abeto2: .24, pinho: .3, queimada1: .4, queimada2: .45, seca: .3, palmeira: .26, cacto: .3, pantano1: .85, pantano2: .9, quiver1: .45, quiver2: .5 };
const ESCONDE = { moita: .95, arbusto: .8, arbusto_cinza: .7, junco: .9, samambaia0: .75, samambaia1: .7, urtiga: .5 };
const DENS = { grama: 1, grama_seca: .9, folhas: .7, terra: .34, lama: .5, areia: .10, cinza: .12, neve: .04, seixos: .06, rocha: .04, arenito: .04, basalto: .02 };
class Lote { // malha instanciada de um modelo num LOD
  constructor(fl, lod, mat, sombra) { this.fl = fl; this.n = 0; this.cap = 0; this.lod = lod; this.m = new THREE.Mesh(new THREE.BufferGeometry(), mat); this.m.frustumCulled = false; this.m.visible = false; this.m.matrixAutoUpdate = false; this.sombra = sombra; fl.g.add(this.m); if (sombra) { this.m.castShadow = true; this.m.customDepthMaterial = fl.mProf; } this.m.receiveShadow = true; }
  cabe(k) { if (k <= this.cap) return; this.cap = Math.ceil(k * 1.5) + 16; const v = this.a; this.a = new Float32Array(this.cap * S); if (v) this.a.set(v.subarray(0, this.n * S)); this.buf = new THREE.InstancedInterleavedBuffer(this.a, S); this.buf.setUsage(THREE.DynamicDrawUsage); this.m.geometry.dispose(); this.m.geometry = this.lod.monta(this.buf); }
  zera() { this.n = 0; }
  copia(a, o, ent, sai) { if (this.n >= this.cap) this.cabe(this.n + 1); const d = this.a, k = this.n++ * S; for (let i = 0; i < S; i++) d[k + i] = a[o + i]; d[k + 8] = ent; d[k + 9] = sai; }
  fecha() { const v = this.n > 0; this.m.visible = v; if (v) { this.m.geometry.instanceCount = this.n; this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * S); this.buf.needsUpdate = true; } }
}
export class Flora {
  constructor({ cena, terreno, q, fisica, renderer }) {
    Object.assign(this, { cena, terreno, q, fisica }); this.renderer = renderer; this.g = new THREE.Group(); this.g.name = 'flora'; cena.add(this.g); this.blocos = new Map(); this.livres = []; this._w = new Float32Array(7); this._n = new THREE.Vector3(); this._cp = new THREE.Vector3(1e9, 0, 0); this._cy = 9; this._fila = []; this._fc = [1e9, 1e9]; this.pronto = false;
    const v = { baixa: [8, 30, .45], media: [12, 46, .7], alta: [18, 80, 1] }[q.nivel] || [20, 70, .8]; this.D0 = v[0]; this.D1 = v[1]; this.kSub = v[2]; this.longe = Math.min(q.distArvores || 600, 1600); this.raioSub = q.nivel === 'baixa' ? 60 : q.nivel === 'media' ? 85 : 120;
  }
  async carregar(prog = () => { }) {
    const J = this.J = await (await fetch(BASE + 'flora.json')).json(); let f = 0; const T = J.camadas.length + 3, um = () => prog(++f / T); await carregarMalhas(J); um();
    const tam = await carregarTexturas(J, this.q, um, this.renderer); this.id = {}; J.mods.forEach((m, i) => { this.id[m.n] = i; }); this.nA = J.arvores;
    material.ex = { uLad: { value: Array.from({ length: 24 }, (_, i) => J.mods[i]?.imp || 1) } }; this.mat = material('malha', tam); this.mProf = profundidade(tam); this.mImp = material('imp', tam); this.mCap = material('capim', tam);
    const baixa = this.q.nivel === 'baixa'; this.lotes = J.mods.map((m, i) => { const arv = i < this.nA, r = m.lods.map((l, k) => new Lote(this, l, this.mat, !arv && !baixa && k === 0 && !/regia|lotus|folhagem/.test(m.n))); if (arv) { r.s = new Lote(this, m.lods[1], this.mat, true); r.s.m.receiveShadow = false; const M = r.s.m; M.onBeforeRender = () => { M.geometry.instanceCount = 0; }; M.onBeforeShadow = () => { M.geometry.instanceCount = r.s.n; }; } return r; });
    const quad = { monta: b => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, -.5, 1, 0, .5, 1, 0]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); g.setIndex([0, 1, 2, 1, 3, 2]); instancia(g, b); return g; } };
    this.imp = new Lote(this, quad, this.mImp, false); this.imp.cabe(3000); this._capim(); prog(1);
    // as texturas não ficam mais na memória: se o celular derrubar o contexto gráfico, recarregar (o jogo é salvo)
    this.renderer?.domElement.addEventListener('webglcontextrestored', () => location.reload());
    this.pronto = true; return this;
  }
  // área sem plantas (chame antes ou depois de carregar)
  livre(x, z, r) { this.livres.push([x, z, r]); for (const b of this.blocos.values()) if (Math.abs(b.x + L / 2 - x) < L + r && Math.abs(b.z + L / 2 - z) < L + r) { this._solta(b); this.blocos.delete(b.k); } this._fc[0] = 1e9; this._sujo = true; this._cx0 = undefined; }
  _ocupado(x, z, f = 1) { for (const l of LUGARES) { const d = l.r * f; if (Math.abs(x - l.x) < d && Math.abs(z - l.z) < d && (x - l.x) ** 2 + (z - l.z) ** 2 < d * d) return true; } for (const l of this.livres) if ((x - l[0]) ** 2 + (z - l[1]) ** 2 < l[2] * l[2]) return true; return false; }
  _regiao(x, z, h) { const w = this.terreno.pesos(x, z, this._w); let s = 0, m = 0; for (let i = 0; i < 7; i++) s += w[i] ** 3; h *= s; for (let i = 0; i < 7; i++) { h -= w[i] ** 3; if (h <= 0) return RI[i]; if (w[i] > w[m]) m = i; } return RI[m]; }
  _poe(b, tipo, x, y, z, e, yaw, tom, rnd, neve, flex) { const i = this.id[tipo]; (b.t[i] ||= []).push(x, y, z, e, yaw, i, tom, rnd, 0, 0, neve, flex); }
  _base(x, z, r) { const t = this.terreno; let a = 1e9, b = -1e9; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h = t.altura(x + i * r, z + j * r); if (h < a) a = h; if (h > b) b = h; } this._desn = b - a; return a; } // chão mais baixo em volta: nada flutua em barranco
  // bosques coloridos: 1 dourado, 2 ferrugem, 3 florido (vai somado ao musgo em 'tom': tipo * 2)
  _tinta(reg, tipo, x, z, k) { if (!/carvalho|betula/.test(tipo) || reg !== 'campina' && reg !== 'floresta') return 0; const n = ruido(x, z, 150, 77), g = reg === 'campina' ? .60 : .64; if (n > g) return k < .16 ? 0 : tipo === 'betula' || k < .62 ? 1 : 2; if (n < 1 - g - .02) return k < .72 && tipo !== 'carvalho1' ? 3 : 0; return k > .965 ? 1 : 0; }
  _oasis(x, z) { return ruido(x, z, 120, 88) > .73; } // bolsões verdes no deserto
  _neve(reg, y) { return reg === 'picos' ? pas(130, 215, y) : pas(230, 300, y) * .8; }
  _gera(b) { // árvores e pedras grandes do bloco
    const t = this.terreno, n = this._n, i0 = b.i * 10, j0 = b.j * 10; let arv = [];
    for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) {
      const a = i0 + i, c = j0 + j, r = h1(a, c, 1), x = (a + .1 + .8 * h1(a, c, 2)) * 6, z = (c + .1 + .8 * h1(a, c, 3)) * 6; if (Math.abs(x) > 1985 || Math.abs(z) > 1985) continue; const reg = this._regiao(x, z, h1(a, c, 4)), A = ARV[reg], bo = ruido(x, z, 95, 5); let ped = false, ch = A.d(bo, 0); 
      const oa = reg === 'deserto' && (t.umidade?.(x, z) > .45 || this._oasis(x, z)); if (oa) ch += .2; if (r > ch * .999) { if (r < 1 - PEDRA[reg][1]) continue; ped = true; }
      const y = t.altura(x, z); if (!ped && r > A.d(bo, y) + (oa ? .2 : 0)) continue; if (t.estrada(x, z) > .06 || this._ocupado(x, z, 1.12)) continue; const ag = t.agua(x, z); if (ag > y && !(reg === 'pantano' && ag - y < .5) || t.lava?.(x, z)) continue; t.normal(x, z, n); if (n.y < (ped ? .7 : A.ny)) continue; const mt = t.material?.(x, z); if (!ped && (/rocha|basalto|arenito/.test(mt) && h1(a, c, 8) > .12 || mt === 'areia' && reg !== 'deserto' && h1(a, c, 8) > .1)) continue;
      const yaw = h1(a, c, 6) * 6.283, k = h1(a, c, 7), rn = h1(a, c, 9), ne = this._neve(reg, y);
      if (ped) { const e = 1.3 + 2.4 * k * k, yb = this._base(x, z, e * .8); if (this._desn > e * 1.5) continue; this._poe(b, PEDRA[reg][0], x, Math.min(y - .22 * e, yb + .1 * e), z, e, yaw, 0, rn, ne * .9, 0); continue; }
      let E = A.e, s = 0, o; if (oa) E = [['palmeira', 1, .75, 1.25]]; else if (reg === 'costa' && y < 7 && h1(a, c, 10) < .3) E = [['palmeira', 1, .7, 1.2]]; const bet = pas(.45, .6, ruido(x, z, 60, 12)); for (o of E) s += o[0] === 'betula' ? o[1] * (.1 + 2 * bet) : o[1]; s *= h1(a, c, 11); for (o of E) { s -= o[0] === 'betula' ? o[1] * (.1 + 2 * bet) : o[1]; if (s <= 0) break; }
      if (o[0].startsWith('antiga')) { if (a % 3 || c % 3) o = ['carvalho1', 1, .8, 1.3]; } const e = o[2] + (o[3] - o[2]) * k; arv.push([x, z]);
      this._poe(b, o[0], x, Math.min(y, this._base(x, z, (RAIO[o[0]] || .3) * e * 1.25)) - .1, z, e, yaw, (reg === 'floresta' ? .6 + .35 * rn : reg === 'pantano' ? .5 : rn * .45) + 2 * this._tinta(reg, o[0], x, z, h1(a, c, 13)), rn, ne, /cacto|quiver/.test(o[0]) ? .15 : 1);
    }
    b.arv = arv; b.imp = null;
  }
  _geraSub(b) { // plantas baixas, troncos e pedras miúdas
    b.sub = true; const t = this.terreno, n = this._n, i0 = b.i * 20, j0 = b.j * 20;
    for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) {
      const a = i0 + i, c = j0 + j, x = (a + h1(a, c, 21)) * 3, z = (c + h1(a, c, 22)) * 3; if (Math.abs(x) > 1985 || Math.abs(z) > 1985) continue; const reg = this._regiao(x, z, h1(a, c, 23)); let r = h1(a, c, 24); const bo = ruido(x, z, 95, 5), man = pas(.35, .7, ruido(x, z, 17, 30)), k = h1(a, c, 25), yaw = h1(a, c, 26) * 6.283, rn = h1(a, c, 27); let y;
      const ag = t.agua(x, z); if (ag > -1e3) { y = t.altura(x, z); const pr = ag - y; if (pr > -.3 && (reg === 'pantano' || reg === 'campina' || reg === 'floresta')) { const ju = ruido(x, z, 22, 40); if (pr < .55 && ju > .52 && r < .75) { this._poe(b, 'junco', x, y - .05, z, .7 + .55 * k, yaw, 0, rn, 0, 1); if (k > .4) this._poe(b, 'junco', x + 1.1, t.altura(x + 1.1, z + .6) - .05, z + .6, .6 + .5 * rn, yaw + 1, 0, k, 0, 1); } else if (reg === 'pantano' && pr > .12 && ju < .47 && r < .6) { const f = (t.corrente?.(x, z, this._co ||= {}), 1); this._poe(b, k > .72 ? 'lotus' : 'regia', x, ag + .015, z, .45 + .75 * rn, yaw, 0, k, 0, 0); if (rn > .4) this._poe(b, 'regia', x + 1.2 * rn, ag + .012, z - .9 * k, .35 + .4 * k, yaw + 2, 0, rn, 0, 0); } } if (pr > 0) continue; }
      let S_ = null; for (const o of SUB[reg === 'deserto' && this._oasis(x, z) ? 'oasis' : reg]) { r -= o[1] * (o[4] ? .4 + 2.2 * pas(.5, .65, bo) : 1) * (/samam|folha|urt|arb|moi/.test(o[0]) ? (.25 + 1.6 * man) * this.kSub : 1); if (r <= 0) { S_ = o; break; } } if (!S_ || t.estrada(x, z) > .15 || this._ocupado(x, z, .98)) continue;
      y ??= t.altura(x, z); if (t.lava?.(x, z)) continue; t.normal(x, z, n); const ro = S_[0].startsWith('rocha'); if (n.y < (ro ? .62 : .78)) continue; const mt = t.material?.(x, z); if (!ro && /rocha|basalto|arenito|neve/.test(mt) && k > .15) continue; const e = S_[2] + (S_[3] - S_[2]) * k * (ro ? k : 1);
      if (ro || /tronco|toco|raiz/.test(S_[0])) { const yb = this._base(x, z, (ro ? .8 : S_[0] === 'tronco' ? 1.3 : .5) * e); if (this._desn > (ro ? 1.3 : .7) * e) continue; y = ro ? Math.min(y, yb + .25 * e) : S_[0] === 'tronco' ? y : yb; }
      this._poe(b, S_[0], x, y - (ro ? .16 * e : /tronco/.test(S_[0]) ? .1 : .04), z, e, yaw, 0, rn, this._neve(reg, y) * .9, 1);
    }
  }
  _colide(b, liga) {
    if (!this.fisica || !!b.col === liga) return; if (!liga) { for (const c of b.col) this.fisica.tirar(c); b.col = null; return; } b.col = []; const F = this.fisica;
    for (const i in b.t) { const n = this.J.mods[i].n, a = b.t[i], ra = RAIO[n]; for (let o = 0; o < a.length; o += S) { const e = a[o + 3], x = a[o], y = a[o + 1], z = a[o + 2]; if (ra) b.col.push(F.cilindro(x, y - .5, z, ra * e, this.J.mods[i].lods[0].h * e * .8, { solo: 'madeira', dados: { flora: n } })); else if (n.startsWith('rocha') && e > .45) { const l = this.J.mods[i].lods[0], c = l.r * e * 1.12; b.col.push(F.caixa(x, y - .5, z, c, l.h * e * .82 + .5, c, a[o + 4], { solo: 'pedra', escala: true, dados: { flora: n } })); } else if (n === 'tronco') b.col.push(F.caixa(x, y - .2, z, 5 * e, .95 * e, .8 * e, a[o + 4], { solo: 'madeira', escala: true })); else if (n === 'toco') b.col.push(F.cilindro(x, y, z, .5 * e, .55 * e)); } }
  }
  _solta(b) { this._colide(b, false); }
  _congela(b) { // listas -> vetores; impostores em ordem aleatória para rarear ao longe
    const im = []; for (const i in b.t) if (i < this.nA) { const a = b.t[i], f = this._fator(i); for (let o = 0; o < a.length; o += S) { const d = this.D1 * f; a[o + 8] = d; a[o + 9] = this._alcance(a[o + 7]); im.push(a.slice(o, o + S)); } } im.sort((p, q) => p[7] - q[7]); b.imp = new Float32Array(im.length * S); im.forEach((v, k) => b.imp.set(v, k * S)); b.nImp = im.length; b.nF = [.3, .55, .8].map(k => { let n = 0; while (n < im.length && im[n][7] < k) n++; return n; });
  }
  _alcance(r) { return Math.min(this.longe, r < .3 ? 1e4 : r < .55 ? 780 : r < .8 ? 500 : 330); } // cada árvore some sozinha, aos poucos, sem blocos piscando
  _fator(i) { return (this._fa ||= this.J.mods.map(m => m.n.startsWith('antiga') ? 1.7 : /pantano|carvalho/.test(m.n) ? 1.1 : /betula|queim|seca|quiver|cacto/.test(m.n) ? .85 : 1))[i]; }
  // esconderijo: capim alto, moita, junco, samambaia grande
  mato(x, z) {
    const bi = Math.floor(x / L), bj = Math.floor(z / L); for (let j = bj - 1; j <= bj + 1; j++) for (let i = bi - 1; i <= bi + 1; i++) { const b = this.blocos.get(i * 4096 + j); if (!b?.t || x < b.x - 2 || x > b.x + L + 2 || z < b.z - 2 || z > b.z + L + 2) continue; for (const n in ESCONDE) { const a = b.t[this.id[n]]; if (a) for (let o = 0; o < a.length; o += S) { const r = ESCONDE[n] * a[o + 3] + .25; if ((a[o] - x) ** 2 + (a[o + 2] - z) ** 2 < r * r) return true; } } }
    if (!this.mk) return false; const v = [0, 0, 0, 0]; this._celula(Math.round(x), Math.round(z), v, 0); return v[0] > 170 && v[1] > 145;
  }
  // ---------- capim ----------
  _capim() {
    this.dg = this.q.distGrama || 60; U.uDG.value = this.dg; const kg = Math.sqrt(this.q.grama ?? 1); this.alt = new Float32Array(N * N).fill(-1e4); this.mk = new Uint8Array(N * N * 4); const tx = (d, f, t) => { const x = new THREE.DataTexture(d, N, N, f, t); x.minFilter = x.magFilter = THREE.NearestFilter; x.needsUpdate = true; return x; }; U.tH.value = tx(this.alt, THREE.RedFormat, THREE.FloatType); U.tM.value = tx(this.mk, THREE.RGBAFormat, THREE.UnsignedByteType);
    const faz = (n, seg, larg, alt, s) => { const g = new THREE.InstancedBufferGeometry(), P = [], A = [], B = [], I = []; for (let i = 0; i < n; i++) { const x = h1(i, 1, s) * 2, z = (i + h1(i, 2, s)) / n * 2, a = h1(i, 3, s) * 6.283, w = larg * (.8 + .4 * h1(i, 4, s)), o = P.length / 3, cu = .1 + .5 * h1(i, 5, s); for (let k = 0; k <= seg; k++) for (const u of [-.5, .5]) { P.push(u, k / seg, 0); A.push(x, z, a, w); B.push(alt, cu, 0, 0); } for (let k = 0; k < seg; k++) I.push(o + 2 * k, o + 2 * k + 1, o + 2 * k + 2, o + 2 * k + 1, o + 2 * k + 3, o + 2 * k + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('cA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('cB', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9); return g; };
    const c = k => Math.max(3, Math.round(k * kg)); this.anel = [[faz(c(44), 2, .82, .5, 51), 0, 13], [faz(c(25), 1, 1.05, .52, 52), 13, 36], [faz(c(12), 1, 1.75, .56, 53), 36, 200]].map(([g, a, b]) => { const n = Math.ceil(Math.PI * Math.min(b, this.dg) ** 2 / 4) + 200, at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', at); g.instanceCount = 0; const m = new THREE.Mesh(g, this.mCap); m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; this.g.add(m); return { g, at, a, b, m, n }; });
  }
  _celula(x, z, v, o) { // v: densidade, altura, ladrilho+flor*8, chance de flor
    const t = this.terreno; v[o] = v[o + 1] = v[o + 2] = v[o + 3] = 0; const es = t.estrada(x, z); if (es > .45) return; const y = t.altura(x, z), ag = t.agua(x, z), r = h1(x, z, 60), reg = this._regiao(x, z, h1(x, z, 61)), pr = ag - y; if (pr > .02 && !(reg === 'pantano' && pr < .3) || t.lava?.(x, z)) return; const mt = t.material?.(x, z) || 'grama'; let d = DENS[mt] ?? .5; if (d <= .05 && r > .2) return; if (this._ocupado(x, z, .8)) return;
    const m1 = ruido(x, z, 14, 62), m2 = ruido(x, z, 46, 63), alto = pas(.60, .70, ruido(x, z, 27, 64)); let la = 0, h = .7 + .6 * m1, fl = 0, ft = 0; const f = ruido(x, z, 19, 65), fk = Math.floor(ruido(x, z, 38, 66) * 7.99);
    if (reg === 'campina') { la = r < .55 ? 0 : 1; if (mt === 'grama_seca' && m2 > .5 && r > .45) la = 3; h += alto * .75; fl = .06 + .5 * pas(.5, .66, f); ft = [0, 1, 2, 3, 4, 6, 9, 8][r < .75 ? fk : Math.floor(h1(x, z, 67) * 8)]; }
    else if (reg === 'floresta') { la = r < .75 ? 2 : 0; h *= .72; d *= .6 + .8 * m1; fl = .18 + .22 * m2; ft = [10, 11, 13, 15, 12, 15, 7, 9][Math.floor(h1(x, z, 67) * 8)]; }
    else if (reg === 'picos') { la = r < .7 ? 7 : 3; h *= .7; d *= .6 * (1 - pas(170, 250, y)); fl = .06; ft = r < .5 ? 2 : 7; }
    else if (reg === 'brasas') { la = r < .5 ? 6 : 3; h *= .7; d *= .3 + .6 * pas(.5, .65, m2); }
    else if (reg === 'deserto') { la = r < .75 ? 4 : 3; h *= .8; d *= .3 + 1.4 * pas(.5, .7, m2); fl = .05; ft = r < .5 ? 0 : 14; }
    else if (reg === 'pantano') { la = r < .45 ? 5 : 2; h = la === 5 ? 1.1 + .7 * m1 : h; d = Math.max(d, .5); fl = .07; ft = [15, 13, 10, 9][Math.floor(r * 3.99)]; }
    else { const ar = mt === 'areia'; la = ar || r < .35 ? 4 : r < .8 ? 0 : 3; h = ar ? 1.25 : h; if (ar) d = .75 * pas(.45, .62, m1) * pas(1.2, 2.6, y); fl = ar ? .02 : .12; ft = r < .5 ? 2 : 6; }
    if (reg === 'deserto' && this._oasis(x, z)) { la = 0; h = 1.1 + .4 * m1; d = .8; fl = .2; ft = r < .5 ? 0 : 6; } else if (reg === 'deserto' || reg === 'brasas') d = Math.max(d, .38 * pas(.56, .72, m2));
    d *= 1 - pas(.08, .45, es); if (es > .05) h *= .6; v[o] = Math.min(255, d * 255); v[o + 1] = Math.min(255, h * 100); v[o + 2] = la + ft * 8; v[o + 3] = Math.min(255, fl * 255);
  }
  _mapaCapim(cx, cz) { // atualiza só as células novas em volta
    const R = Math.min(126, Math.ceil(this.dg) + 6), ox = this._cx0, oz = this._cz0; if (ox !== undefined && Math.abs(cx - ox) < 4 && Math.abs(cz - oz) < 4) return; const t = this.terreno; for (let z = cz - R; z <= cz + R; z++) for (let x = cx - R; x <= cx + R; x++) { if (ox !== undefined && x >= ox - R && x <= ox + R && z >= oz - R && z <= oz + R) { x = Math.min(ox + R, cx + R); continue; } const k = (z & 255) * N + (x & 255); this.alt[k] = t.altura(x, z); this._celula(x, z, this.mk, k * 4); }
    this._cx0 = cx; this._cz0 = cz; U.tH.value.needsUpdate = U.tM.value.needsUpdate = true;
  }
  _aneis(px, pz, fx, fz, cos) {
    const R = Math.min(this.dg, 120), i0 = Math.floor((px - R) / 2), i1 = Math.floor((px + R) / 2), j0 = Math.floor((pz - R) / 2), j1 = Math.floor((pz + R) / 2), A = this.anel; for (const a of A) a.k = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = i * 2, z = j * 2, dx = x + 1 - px, dz = z + 1 - pz, d = Math.sqrt(dx * dx + dz * dz); if (d > R) continue; if (d > 5 && (dx * fx + dz * fz) < cos * d - 2.5) continue; const K = (z + 1 & 255) * N + (x + 1 & 255), m = this.mk; if (!m[K * 4] && !m[((z & 255) * N + (x & 255)) * 4] && !m[((z + 2 & 255) * N + (x + 2 & 255)) * 4]) continue; const a = d < 13 ? A[0] : d < 36 ? A[1] : A[2]; if (a.k >= a.n) continue; const q = a.at.array, o = a.k++ * 4; q[o] = x; q[o + 1] = z; }
    for (const a of A) { a.m.visible = a.k > 0; a.g.instanceCount = a.k; a.at.clearUpdateRanges(); a.at.addUpdateRange(0, a.k * 4); a.at.needsUpdate = true; }
  }
  // ---------- quadro ----------
  _pede(px, pz) { // fila de blocos por distância
    if (Math.hypot(px - this._fc[0], pz - this._fc[1]) < 25 && !this._refila) return; this._refila = false; this._fc = [px, pz]; const R = this.longe + 40, F = this._fila; F.length = 0; for (let i = Math.floor((px - R) / L); i <= Math.floor((px + R) / L); i++) for (let j = Math.floor((pz - R) / L); j <= Math.floor((pz + R) / L); j++) { const d = Math.hypot(i * L + 30 - px, j * L + 30 - pz); if (d < R && Math.abs(i * L + 30) < 2030 && Math.abs(j * L + 30) < 2030 && !this.blocos.has(i * 4096 + j)) F.push([d, i, j]); } F.sort((a, b) => b[0] - a[0]);
    for (const [k, b] of this.blocos) if (Math.hypot(b.x + 30 - px, b.z + 30 - pz) > R + 120) { this._solta(b); this.blocos.delete(k); }
  }
  atualizar(dt, camera, foco, vento) {
    if (!this.pronto) return; const p = camera.position, f = foco || p, dentro = f.x > 2300 || f.y < -100; this.g.visible = !dentro; if (dentro) return; if (vento) U.uV.value.copy(vento); U.uT.value = (U.uT.value + dt) % 3600; U.uCam.value.copy(p); U.uPe.value.set(f.x, f.y, f.z, 1.05); if (foco === p || foco === camera.position) U.uPe.value.y = -1e4; U.uChuva.value = this.terreno.chuva || 0;
    const ini = Math.hypot(p.x - this._cp.x, p.z - this._cp.z) > 200; this._pede(p.x, p.z); const t0 = performance.now(), F = this._fila, uma = () => { const [, i, j] = F.pop(), b = { i, j, x: i * L, z: j * L, k: i * 4096 + j, t: {} }; this._gera(b); this._congela(b); this.blocos.set(b.k, b); novo = true; }; let novo = false;
    if (ini) while (F.length && F[F.length - 1][0] < 260) uma();
    // plantas baixas e colisores perto têm prioridade sobre blocos distantes: aparelho lento não fica com chão pelado nem árvore atravessável
    let fez = 0; for (; ;) { let m = this.raioSub + 45, s = null; for (let i = Math.floor((p.x - this.raioSub) / L); i <= Math.floor((p.x + this.raioSub) / L); i++) for (let j = Math.floor((p.z - this.raioSub) / L); j <= Math.floor((p.z + this.raioSub) / L); j++) { const b = this.blocos.get(i * 4096 + j); if (!b || b.sub) continue; const d = Math.hypot(b.x + 30 - p.x, b.z + 30 - p.z); if (d < m) { m = d; s = b; } } if (!s) break; this._geraSub(s); novo = true; fez++; if (!ini) break; }
    while (!ini && F.length && (!fez || F[F.length - 1][0] < 150 || performance.now() - t0 < 2.5)) { uma(); fez++; if (performance.now() - t0 > 2.5) break; }
    if (this.fisica && ((this._tc = (this._tc || 0) - dt) < 0 || ini)) { this._tc = .4; for (const b of this.blocos.values()) { const d = Math.hypot(b.x + 30 - f.x, b.z + 30 - f.z); if (d < 100 && b.sub) this._colide(b, true); else if (d > 135) this._colide(b, false); } }
    if (novo) this._sujo = true; const e = camera.matrixWorld.elements; camera.updateMatrixWorld(); let fx = -e[8], fz = -e[10]; const lh = Math.hypot(fx, fz); const yaw = Math.atan2(fx, fz), meio = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect), dy = Math.abs(Math.atan2(Math.sin(yaw - this._cy), Math.cos(yaw - this._cy))), ab = Math.abs(e[9]); this._tr = (this._tr || 0) + dt;
    const cx = Math.round(p.x), cz = Math.round(p.z); this._mapaCapim(cx, cz); if (!(ini || dy > .14 || Math.hypot(p.x - this._cp.x, p.z - this._cp.z) > 2 || this._sujo && this._tr > .15)) return;
    this._sujo = false; this._tr = 0; this._cp.copy(p); this._cy = yaw; fx /= lh || 1; fz /= lh || 1; const ang = lh < .5 ? Math.PI : Math.min(Math.PI, Math.atan(Math.tan(meio) / Math.max(.3, lh)) + .24), cos = Math.cos(ang); this._monta(p.x, p.z, fx, fz, cos); this._aneis(p.x, p.z, fx, fz, cos);
  }
  _monta(px, pz, fx, fz, cos) {
    const { D0, D1, longe, lotes, nA, imp, raioSub } = this, ds = (this.q.distSombra || 70) * .6 + (this.q.nivel === 'baixa' ? 3 : 12); for (const l of lotes) { for (const k of l) k.zera(); l.s?.zera(); } imp.zera();
    for (const b of this.blocos.values()) {
      const bx = b.x + 30 - px, bz = b.z + 30 - pz, d = Math.hypot(bx, bz); if (d > longe + 45) continue; const vis = d < 75 || bx * fx + bz * fz > cos * d - 48; if (!vis && d > ds + 45) continue; const perto = d - 45 < D1 * 1.7 * 1.2; // copas gigantes entram antes
      if (!perto && vis) { const n = d > 825 ? b.nF[0] : d > 545 ? b.nF[1] : d > 375 ? b.nF[2] : b.nImp; if (n) { imp.cabe(imp.n + n); imp.a.set(b.imp.subarray(0, n * S), imp.n * S); imp.n += n; } }
      for (const i in b.t) {
        const a = b.t[i], A = i < nA, l = lotes[i], fa = A ? this._fator(i) : 1; if (A && !perto) continue; if (!A && d > 330) continue; const ro = !A && l[0].lod.h * 1 && this.J.mods[i].n.startsWith('rocha');
        for (let o = 0; o < a.length; o += S) {
          const dx = a[o] - px, dz = a[o + 2] - pz, D = Math.sqrt(dx * dx + dz * dz), v = D < 9 || dx * fx + dz * fz > cos * D - (A ? 7 * fa : 2.5);
          if (A) { if (D < ds) l.s.copia(a, o, 0, 1e6); if (!v) continue; const e = Math.max(.6, a[o + 3]), d0 = D0 * fa * e, d1 = a[o + 8]; if (D < d0) l[0].copia(a, o, 0, d0); if (D > d0 * .88 && D < d1) l[1].copia(a, o, d0, d1); if (D > d1 * .88) { imp.copia(a, o, d1, a[o + 9]); } }
          else if (v) { const e = a[o + 3], m = ro ? Math.min(320, 40 + e * 95) : l.length < 2 ? raioSub : Math.min(raioSub, 45 + e * 45), m0 = l.length < 2 ? m : (ro ? 13 + 9 * e : 15 + 8 * e) * (D0 / 28); if (D < m0) l[0].copia(a, o, 0, m0); if (l[1] && D > m0 * .88 && D < m) l[1].copia(a, o, m0, m); }
        }
      }
    }
    for (const l of lotes) { for (const k of l) k.fecha(); l.s?.fecha(); } imp.fecha();
  }
}
