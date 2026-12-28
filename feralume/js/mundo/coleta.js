// Coleta: lenha, veios de minério e plantas espalhados pelo mundo, e fogueiras de acampamento (fabricação).
//   const coleta = ligarColeta(J);            // depois de ligarHistoria e de detalhes.ligarJogo
//   coleta.atualizar(dt, J.jogador.pos);      // a cada quadro (fora de pausa)
// Posições fixas (sorteadas pela célula do mapa). O que foi colhido volta depois de VOLTA segundos de jogo (salvo em regras.e.coletados).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LUGARES } from '../mapa.js';
import { ITENS, IDENTIDADE } from '../rpg/itens.js';

const CEL = 40, RAIO = 2, VOLTA = 900, CAP = 90, FUNDO = 2500;
const pintar = (g, cor) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(cor), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
const em = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
const sorteio = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// ---- modelos
const pedra = (cor, veio, pontudo) => () => {
  const r = sorteio(7), P = [em(pintar(new THREE.DodecahedronGeometry(.5), cor), 0, .24, 0, .3, .5, 0, 1.15, .75, 1), em(pintar(new THREE.DodecahedronGeometry(.3), cor), .48, .12, .15, 1, 2, 0), em(pintar(new THREE.DodecahedronGeometry(.22), cor), -.42, .08, -.2, 2, 1, 1)];
  for (let i = 0; i < 9; i++) { const a = i * 2.4, k = .15 + r() * .28; P.push(em(pintar(pontudo ? new THREE.ConeGeometry(.08, .34 + r() * .2, 5) : new THREE.OctahedronGeometry(.09 + r() * .06), veio), Math.cos(a) * k, .42 + r() * .2 - k * .4, Math.sin(a) * k, Math.sin(a) * .6, a, -Math.cos(a) * .6)); }
  return mergeGeometries(P);
};
const lenha = () => {
  const P = [], tora = (x, y, z, ry, c = 1.2) => { P.push(em(pintar(new THREE.CylinderGeometry(.13, .15, c, 8, 1, true), '#5a3d26'), x, y, z, 0, ry, Math.PI / 2)); for (const s of [-1, 1]) P.push(em(pintar(new THREE.CircleGeometry(s < 0 ? .13 : .15, 8), '#c9a06a'), x - s * Math.cos(ry) * c / 2, y, z + s * Math.sin(ry) * c / 2, 0, ry - s * Math.PI / 2)); };
  tora(0, .14, .15, 0); tora(0, .14, -.17, .06); tora(.02, .38, -.01, -.05, 1.05);
  P.push(em(pintar(new THREE.CylinderGeometry(.2, .26, .42, 9), '#4a3120'), .85, .2, .2), em(pintar(new THREE.BoxGeometry(.05, .55, .05), '#8a6038'), .86, .63, .2, 0, 0, -.5), em(pintar(new THREE.BoxGeometry(.24, .15, .04), '#b9c0c6'), .72, .42, .2, 0, 0, -.5));
  return mergeGeometries(P);
};
const erva = () => {
  const r = sorteio(3), P = [];
  for (let i = 0; i < 22; i++) { const a = i * 2.4, k = .04 + r() * .3, h = .25 + r() * .3; P.push(em(pintar(new THREE.ConeGeometry(.06, h, 4), r() < .5 ? '#5f8f3a' : '#7fae48'), Math.cos(a) * k, h / 2, Math.sin(a) * k, Math.sin(a) * k * 1.4, 0, -Math.cos(a) * k * 1.4, 1, 1, .35)); }
  for (let i = 0; i < 7; i++) { const a = i * 2.1; P.push(em(pintar(new THREE.OctahedronGeometry(.055), '#d6a8f0'), Math.cos(a) * .18, .42 + r() * .14, Math.sin(a) * .18)); }
  return mergeGeometries(P);
};
const cogumelo = () => {
  const P = [];
  for (const [x, z, h, s] of [[0, 0, .34, 1], [.24, .1, .22, .7], [-.18, .18, .18, .6], [.05, -.24, .14, .5]]) P.push(em(pintar(new THREE.CylinderGeometry(.035 * s, .05 * s, h, 6), '#e6dfc8'), x, h / 2, z), em(pintar(new THREE.SphereGeometry(.14 * s, 9, 5, 0, 7, 0, 1.6), '#4fd8c0'), x, h - .02, z));
  return mergeGeometries(P);
};
const penas = () => {
  const P = [em(pintar(new THREE.TorusGeometry(.26, .08, 5, 11), '#6e5232'), 0, .08, 0, Math.PI / 2)];
  for (let i = 0; i < 6; i++) { const a = i * 1.1; P.push(em(pintar(new THREE.ConeGeometry(.07, .5, 4), i % 2 ? '#e8e4da' : '#8e98a6'), Math.cos(a) * .22, .2, Math.sin(a) * .22, 1.15, -a, 0, 1, 1, .15)); }
  return mergeGeometries(P);
};
// tipo: item, verbo, quantidade, modelo, brilho do sinal
const T = (item, texto, nome, min, max, geo, sinal, emissivo = 0, extra = null) => ({ item, texto, nome, min, max, geo, sinal, emissivo, extra });
export const TIPOS = {
  lenha: T('madeira', 'Cortar lenha', 'Lenha caída', 2, 3, lenha, '#ffd9a0'),
  ferro: T('ferro', 'Minerar', 'Veio de ferro', 1, 3, pedra('#77716a', '#c05a30'), '#ff9a5c', .12),
  cobre: T('cobre', 'Minerar', 'Veio de cobre', 1, 2, pedra('#9a8466', '#35c2a0'), '#5cf0c8', .18),
  obsidiana: T('obsidiana', 'Minerar', 'Obsidiana', 1, 2, pedra('#3a3436', '#3b2352', true), '#b080ff', .2),
  cinza: T('cinza_viva', 'Recolher', 'Cinza viva', 1, 2, pedra('#514a48', '#ff6a20'), '#ff7020', .7),
  sal: T('sal', 'Minerar', 'Sal de pedra', 2, 4, pedra('#a79c8c', '#f4f1ea', true), '#ffffff', .15),
  erva: T('erva_amarga', 'Colher', 'Erva amarga', 1, 3, erva, '#d6a8f0', .08),
  cogumelo: T('cogumelo_lume', 'Colher', 'Cogumelo-lume', 1, 2, cogumelo, '#60ffe0', .5),
  penas: T('pena', 'Recolher', 'Ninho caído', 2, 3, penas, '#e8f0ff', .05, 'madeira'),
};
// por região: [tipo, peso]
export const REGIAO = {
  campina: [['lenha', 3], ['erva', 3], ['ferro', 2], ['penas', 1.5], ['sal', .6]],
  floresta: [['lenha', 3.5], ['erva', 2.5], ['cogumelo', 2], ['penas', 1]],
  picos: [['ferro', 4], ['sal', 1.5], ['penas', 1.5], ['lenha', 1]],
  brasas: [['obsidiana', 3], ['cinza', 2.5], ['ferro', 2]],
  deserto: [['cobre', 3], ['sal', 3], ['ferro', 1], ['erva', .5]],
  pantano: [['cogumelo', 3], ['erva', 3], ['lenha', 2]],
  costa: [['sal', 3], ['lenha', 2], ['penas', 1.5], ['ferro', 1]],
};

export class Coleta {
  constructor(J) {
    this.J = J; this.cels = new Map(); this.chave = null; this.t = 0; this.nos = []; this.g = new THREE.Group(); this.g.name = 'coleta'; J.cena.add(this.g); this.malhas = {};
    const m = new THREE.Matrix4(); this._m = m; this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(); this._y = new THREE.Vector3(0, 1, 0);
    for (const [id, d] of Object.entries(TIPOS)) {
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: id === 'obsidiana' ? .25 : .85, side: THREE.DoubleSide });
      if (d.emissivo) { mat.emissive.set(d.sinal); mat.emissiveIntensity = d.emissivo * .5; }
      const im = this.malhas[id] = new THREE.InstancedMesh(d.geo(), mat, CAP); im.count = 0; im.frustumCulled = false; im.castShadow = J.q?.nivel !== 'baixa'; im.receiveShadow = true; this.g.add(im);
    }
    // cintilação que marca o que dá para colher
    this.sinal = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.07), new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending }), CAP * 3);
    this.sinal.count = 0; this.sinal.frustumCulled = false; this.g.add(this.sinal);
  }
  // ---------- onde nasce
  serve(x, z) {
    const T = this.J.terreno; if (Math.abs(x) > 1950 || Math.abs(z) > 1950) return false; for (const l of LUGARES) if (Math.hypot(l.x - x, l.z - z) < l.r + 4) return false;
    const h = T.altura(x, z); if (h < .3 || T.agua?.(x, z) > h - .2 || T.lava?.(x, z) || T.estrada?.(x, z) > .15 || this.J.detalhes?.ocupado?.(x, z, 1)) return false;
    return Math.abs(T.altura(x + 1, z) - T.altura(x - 1, z)) < 1.2 && Math.abs(T.altura(x, z + 1) - T.altura(x, z - 1)) < 1.2;
  }
  celula(i, j) {
    const k = i + ',' + j; let c = this.cels.get(k); if (c) return c;
    const r = sorteio(Math.imul(i + 911, 73856093) ^ Math.imul(j + 577, 19349663)), L = REGIAO[this.J.terreno.bioma((i + .5) * CEL, (j + .5) * CEL)] || REGIAO.campina, soma = L.reduce((a, b) => a + b[1], 0); c = [];
    const n = 2 + (r() * 3 | 0);
    for (let q = 0; q < n; q++) {
      let s = r() * soma, tipo = L[0][0]; for (const [t, p] of L) if ((s -= p) <= 0) { tipo = t; break; }
      for (let v = 0; v < 6; v++) { const x = (i + r()) * CEL, z = (j + r()) * CEL; if (this.serve(x, z)) { c.push({ id: `${k},${q}`, tipo, x, z, y: this.J.terreno.altura(x, z), ry: r() * 6.28, e: 1.2 + r() * .35 }); break; } }
    }
    this.cels.set(k, c); return c;
  }
  // há um nó aqui? (tira o capim alto em volta, para ele aparecer)
  ocupa(x, z, r = 1.3) { return this.celula(Math.floor(x / CEL), Math.floor(z / CEL)).some(n => (n.x - x) ** 2 + (n.z - z) ** 2 < r * r); }
  ligarFlora(flora) {
    const antes = flora._ocupado.bind(flora); flora._ocupado = (x, z, f = 1) => antes(x, z, f) || this.ocupa(x, z);
    for (const b of flora.blocos.values()) flora._solta(b); flora.blocos.clear(); flora._fc = [1e9, 1e9]; flora._cx0 = undefined; flora._sujo = true;
  }
  disponivel(n) { const e = this.J.regras?.e; return !!e && !(e.coletados?.[n.id] > e.stats.tempo); }
  povoar(p) {
    const ci = Math.floor(p.x / CEL), cj = Math.floor(p.z / CEL); this.nos = [];
    for (let i = ci - RAIO; i <= ci + RAIO; i++) for (let j = cj - RAIO; j <= cj + RAIO; j++) this.nos.push(...this.celula(i, j));
    if (this.cels.size > 400) this.cels.clear();
    this.redesenhar();
  }
  redesenhar() {
    const n = {}; for (const id in this.malhas) n[id] = 0;
    for (const o of this.nos) {
      const im = this.malhas[o.tipo]; if (!this.disponivel(o) || n[o.tipo] >= CAP) continue;
      this._m.compose(this._v.set(o.x, o.y - .03, o.z), this._q.setFromAxisAngle(this._y, o.ry), this._s.setScalar(o.e)); im.setMatrixAt(n[o.tipo]++, this._m);
    }
    for (const id in this.malhas) { this.malhas[id].count = n[id]; this.malhas[id].instanceMatrix.needsUpdate = true; }
  }
  // ---------- interagir
  perto(P, r = 1.8) { let m = null, M = r; for (const o of this.nos) { const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < M && Math.abs(o.y - P.y) < 2.2 && this.disponivel(o)) { M = d; m = o; } } return m; }
  fogueira(P) { return this.J.detalhes?.fogueiras?.find(f => Math.hypot(f.x - P.x, f.z - P.z) < 2.6 && Math.abs(f.y - P.y) < 2) || null; }
  acao() {
    const jg = this.J.jogador; if (!jg?.vivo || jg.montaria || jg.emCombate || jg.pos.x > FUNDO) return null;
    const o = this.perto(jg.pos); if (o) { const d = TIPOS[o.tipo]; return { texto: d.texto, nome: d.nome, icone: d.item === 'madeira' ? 'ferramenta' : /erva|cogumelo/.test(d.item) ? 'erva' : 'interagir', x: o.x, y: o.y - .8, z: o.z, fazer: () => this.colher(o) }; }
    const f = this.fogueira(jg.pos); if (f) return { texto: 'Acampar', nome: 'Fogueira', icone: 'interagir', x: f.x, y: f.y - .5, z: f.z, fazer: () => this.J.ui.forja('acampamento') };
    return null;
  }
  interagir() { const a = this.acao(); if (!a) return false; a.fazer(); return true; }
  colher(o) {
    const { J } = this, R = J.regras, e = R.e, d = TIPOS[o.tipo]; if (!this.disponivel(o)) return null;
    e.coletados ||= {}; for (const k in e.coletados) if (e.coletados[k] <= e.stats.tempo) delete e.coletados[k]; e.coletados[o.id] = e.stats.tempo + VOLTA;
    J.jogador.tocar?.(['colher', 'abrir_bau'], { camada: 'corpo' }); J.som?.tocar?.('coletar', { pos: J.jogador.pos });
    const itens = [R.criarItem(d.item, { qtd: d.min + Math.floor(Math.random() * (d.max - d.min + 1)) })];
    if (d.extra) itens.push(R.criarItem(d.extra, { qtd: 1 }));
    R.receber({ ouro: 0, itens }); R.avisar('saque', { ouro: 0, itens, pos: J.jogador.pos }); for (const x of itens) R.emitir('pegou', { alvo: x.id, qtd: x.qtd, jaTem: true });
    this.redesenhar(); return itens;
  }
  atualizar(dt, p) {
    const dentro = p.x > FUNDO; this.g.visible = !dentro; if (dentro || !this.J.regras?.e) return; this.t += dt;
    const k = Math.floor(p.x / CEL) + ',' + Math.floor(p.z / CEL); if (k !== this.chave) { this.chave = k; this.povoar(p); this.tVolta = 0; }
    else if ((this.tVolta += dt) > 20) { this.tVolta = 0; this.redesenhar(); }
    let n = 0; const s = this.sinal;
    for (const o of this.nos) {
      if (Math.abs(o.x - p.x) > 28 || Math.abs(o.z - p.z) > 28 || !this.disponivel(o)) continue; const d = TIPOS[o.tipo];
      for (let i = 0; i < 3 && n < CAP * 3; i++) { const f = (this.t * .45 + i / 3 + o.ry) % 1, a = o.ry + i * 2.1; this._m.compose(this._v.set(o.x + Math.cos(a) * .3, o.y + .35 + f * .8, o.z + Math.sin(a) * .3), this._q.setFromAxisAngle(this._y, this.t * 2), this._s.set(.6, 1.4, .6).multiplyScalar(Math.sin(f * Math.PI))); s.setMatrixAt(n, this._m); s.setColorAt(n++, new THREE.Color(d.sinal)); }
    }
    s.count = n; s.instanceMatrix.needsUpdate = true; if (s.instanceColor) s.instanceColor.needsUpdate = true;
  }
}

export function ligarColeta(J) {
  const c = J.coleta = new Coleta(J);
  if (J.flora) c.ligarFlora(J.flora);
  (J.interacoes ||= []).push(() => c.acao());
  const H = J.historia, antes = H.interagir; H.interagir = () => antes() || c.interagir();
  // item com história: anuncia na primeira vez
  J.regras.em('item', ({ id }) => { const h = IDENTIDADE[id], m = J.regras.e?.marcas; if (h && m && !m['visto_' + id]) { m['visto_' + id] = true; J.ui?.anuncio?.(ITENS[id].nome, h.titulo); } });
  return c;
}
