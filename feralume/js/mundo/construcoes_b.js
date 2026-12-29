import { registrarTronco } from './troncos.js';
// Construções B: lugares habitados. registrar(ctx) põe ctx.lugares[id] = async ctx => ({grupo, pontos, atualizar}).
// Cada lugar nasce como silhueta + colisores; a malha completa é erguida num obreiro quando o jogador chega perto e some ao longe.
import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { LUGARES } from '../mapa.js'; import { LUG, levantar, alturas } from './lugar_lista.js'; import { CELD } from './lugar_base.js'; import * as MT from './lugar_mat.js';
const BASE = new URL('../../assets/mundo/construcoes_b/', import.meta.url).href, PLANOS = new Set(['calcada', 'laje', 'terra']);
let W, nW = 0; const esp = new Map(); let falhou = false;
function noObreiro(a) { // cai para a linha principal se o navegador não aceitar
  if (falhou || typeof Worker === 'undefined') return levantar(a);
  if (!W) { W = new Worker(new URL('./lugar_obreiro.js', import.meta.url), { type: 'module' }); W.onmessage = e => { const { n, r, erro } = e.data, p = esp.get(n); esp.delete(n); erro ? p.erro(erro) : p.ok(r); }; W.onerror = e => { falhou = true; for (const p of esp.values()) levantar(p.a).then(p.ok, p.erro); esp.clear(); e.preventDefault?.(); }; }
  return new Promise((ok, erro) => { esp.set(++nW, { ok, erro, a }); W.postMessage({ n: nW, a }); });
}
let PD; const propsDados = () => PD ||= fetch(BASE + 'props/props.json').then(r => r.json());
const GL = new Map(); let ldr; function modelo(id) { ldr ||= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); let p = GL.get(id); if (!p) GL.set(id, p = ldr.loadAsync(BASE + 'props/' + id + '.glb').then(g => { const l = []; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) { o.geometry.morphAttributes = {}; o.geometry.morphTargetsRelative = false; } if (o.isMesh) l.push({ g: o.geometry, m: o.material, mx: o.matrixWorld.clone() }); }); return l; })); return p; }
// ponto de loja do cenário -> loja de js/rpg/economia.js (sem id ela não abre)
const LOJA_DE = { 'refugio:geral': 'refugio', 'valdouro:armas': 'ferreiro', 'valdouro:roupas': 'alfaiate', 'valdouro:taverna': 'taverna', 'valdouro:geral': 'mercado', 'chacais:amuletos': 'chacais', 'porto:taverna': 'porto', 'porto:peixes': 'botica', 'elfos:arcos_pocoes': 'elfos', 'anoes:armas_armaduras': 'anoes', 'satiros:pocoes': 'satiros', 'centauros:caca': 'centauros', 'nagas:pocoes_perolas': 'nagas', 'minotauros:armas_pesadas': 'minotauros' };
export class LugarB {
  constructor(L, ctx) { this.L = L; this.ctx = ctx; this.I = LUG[L.id]; this.grupo = new THREE.Group(); this.grupo.name = 'lugar_' + L.id; this.estado = 0; this.pontos = []; this.q = ctx.q || { nivel: 'alta', tex: 1024 }; this.perto = L.r + (this.q.nivel === 'baixa' ? 130 : 210); this.amb = MT.ambiente(L, this.I.tema); this._v = new THREE.Vector3(); }
  async iniciar() {
    const { L, ctx } = this, t = ctx.terreno, y0 = t?.altura ? t.altura(L.x, L.z) : L.y; this.y0 = Number.isFinite(y0) ? y0 : L.y; this.grupo.position.set(L.x, this.y0, L.z); this.amb.uY0.value = this.y0; this.grupo.updateMatrixWorld(true);
    this.props = await propsDados(); this.h = t?.altura ? alturas(L, this.y0, (x, z) => t.altura(x, z)) : null; const O = await levantar(this.arg('dados'));
    for (const [x, y, z, r, h] of O.troncos || []) registrarTronco(x + L.x, y + this.y0, z + L.z, r, h); // a câmera não entra na casca
    if (ctx.fisica) for (const [t, x, y, z, ...r] of O.cols) { const o = r[r.length - 1]; ctx.fisica[t](x + L.x, y + this.y0, z + L.z, ...r.slice(0, -1), { ...o, dados: { lugar: L.id, ...(o.dados || {}) } }); }
    for (const p of O.pontos) { const loja = p.tipo === 'loja' && LOJA_DE[L.id + ':' + p.dados.tipo]; this.pontos.push({ ...p, dados: loja ? { ...p.dados, id: loja } : p.dados, x: p.x + L.x, y: p.y + this.y0, z: p.z + L.z }); } this.nCols = O.cols.length;
    const b = O.S, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.P.slice(0, b.n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(b.N.slice(0, b.n * 4), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(b.C.slice(0, b.n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(b.I.slice(0, b.i), 1)); g.computeBoundingSphere();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: 2 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb*1.7;'); }; m.customProgramCacheKey = () => 'lugSil'; this.sil = new THREE.Mesh(g, m); this.sil.castShadow = false; this.sil.receiveShadow = false; this.grupo.add(this.sil); return this;
  }
  arg(modo) { return { L: this.L, modo, props: this.props, q: this.q.nivel, h: this.h }; }
  async erguer() {
    if (this.estado) return this._p; this.estado = 1; return this._p = (async () => {
      const s = await noObreiro(this.arg('malha')); const g = new THREE.Group(), A = this.amb; this.soltos = [];
      if (this.L.id === 'elfos') for (let i = 0; i < s.vol.d.length; i += 4) s.vol.d[i] = Math.max(s.vol.d[i], 140); const vt = MT.volumeTex(s.vol); A.uVol.value = vt; A.uVs.value = s.vol.v; A.uVo.value.set(this.L.x + s.vol.o[0], this.y0 + s.vol.o[1], this.L.z + s.vol.o[2]); A.uVt.value.set(1 / (s.vol.n[0] * s.vol.v), 1 / (s.vol.n[1] * s.vol.v), 1 / (s.vol.n[2] * s.vol.v)); this.vt = vt; let tri = 0; const mats = {}; this.dets = [];
      await Promise.all(Object.entries(s.M).map(async ([k, d]) => {
        const [k0, cel] = k.split('^')[0].split('~'), nome = k0.replace(/_piso$/, ''), m = await (mats[k0] ||= k0.endsWith('_piso') ? MT.materialPiso(nome, A) : MT.material(nome, A)); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(d.P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(d.N, 4, true)); q.setAttribute('uv', new THREE.BufferAttribute(d.U, 2)); q.setAttribute('color', new THREE.BufferAttribute(d.C, 4, true)); q.setIndex(new THREE.BufferAttribute(d.I, 1)); q.computeBoundingSphere(); tri += d.I.length / 3;
        const o = new THREE.Mesh(q, m); o.name = k; o.receiveShadow = true; o.castShadow = !k.endsWith('_piso') && nome !== 'agua' && nome !== 'brasa'; if (nome === 'agua') o.renderOrder = 2; g.add(o); this.soltos.push(q); if (d.perto && k.includes('^')) (this.longe ||= []).push([o, d.perto, d.I.length]); if (cel) { const [i, j] = cel.split('_').map(v => (+v + .5) * CELD); this.dets.push([o, i, j]); o.visible = false; }
      }));
      for (const k in mats) this.soltos.push(await mats[k]);
      const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
      await Promise.all(Object.entries(s.props).map(async ([id, d]) => { let pcs; try { pcs = await modelo(id); } catch (e) { console.warn('modelo', id, e); return; } const D = this.props[id], n = d.length / 10, cen = new THREE.Matrix4().makeTranslation(-D.cx, -D.y, -D.cz);
        for (const pc of pcs) { const m = pc.m.clone(); MT.vestir(m, A, { prop: 1 }); if (m.map) m.map.anisotropy = 4; m.side = pc.m.alphaTest || pc.m.transparent ? 2 : pc.m.side; if (m.transparent) { m.transparent = false; m.alphaTest = .5; } const o = new THREE.InstancedMesh(pc.g, m, n); for (let i = 0; i < n; i++) { const k = i * 10; E.set(d[k + 5], d[k + 3], d[k + 6]); Q.setFromEuler(E); P.set(d[k], d[k + 1], d[k + 2]); S.setScalar(d[k + 4]); M.compose(P, Q, S).multiply(cen).multiply(pc.mx); o.setMatrixAt(i, M); C.setRGB(d[k + 7], d[k + 8], d[k + 9]); o.setColorAt(i, C); } o.computeBoundingSphere(); o.name = 'prop_' + id; o.castShadow = D.a * d[4] > .45; o.receiveShadow = true; tri += n * pc.g.index.count / 3; g.add(o); this.soltos.push(m, o); o.frustumCulled = false; const am = D.a * d[4]; (this.miudos ||= []).push({ o, n, M: o.instanceMatrix.array.slice(), C: o.instanceColor.array.slice(), r: (am > 5 ? 1e9 : am > 1.5 ? 90 : am > .4 ? 42 : 22) * (this.q.nivel === 'baixa' ? .55 : 1) }); } }));
      if (s.chamas.length + s.halos.length) { const o = MT.malhaFogo(s.chamas, s.halos); g.add(o); this.soltos.push(o.geometry, o.material); tri += 2 * (s.chamas.length + s.halos.length) / 6; } if (s.fumos.length) { const o = MT.malhaFumo(s.fumos); g.add(o); this.soltos.push(o.geometry, o.material); }
      this.tri = tri | 0; this.cheio = g; if (this.estado !== 1) { this.derrubar(); return; } this.grupo.add(g); g.updateMatrixWorld(true); g.traverse(o => { o.matrixAutoUpdate = false; }); this.sil.visible = false; this.estado = 2; this._fx = this._fz = 1e9;
    })().catch(e => { console.error('lugar', this.L.id, e); this.estado = 3; });
  }
  derrubar() { if (this.cheio) { this.grupo.remove(this.cheio); for (const o of this.soltos) { if (o.isMaterial) for (const k of ['map', 'normalMap', 'roughnessMap']) if (o[k]?.userData?.k) MT.soltar(o[k]); o.dispose?.(); } this.vt.dispose(); this.cheio = null; this.miudos = this.longe = null; } this.sil.visible = true; this.estado = 0; }
  // mostra só as peças pequenas próximas (x,z locais)
  recortar(x, z) {
    const R = this.q.nivel === 'baixa' ? 22 : 34; for (const [o, i, j] of this.dets) o.visible = Math.max(Math.abs(x - i), Math.abs(z - j)) < R + CELD / 2;
    for (const [o, p, t] of this.longe || []) { const s = o.geometry.boundingSphere; o.geometry.setDrawRange(0, Math.hypot(x - s.center.x, z - s.center.z) < s.radius * (this.q.nivel === 'baixa' ? .5 : 1) ? t : p); }
    for (const m of this.miudos || []) { const a = m.o.instanceMatrix.array, c = m.o.instanceColor.array; let k = 0; for (let i = 0; i < m.n; i++) { const p = i * 16; if (m.r < 1e8 && Math.hypot(m.M[p + 12] - x, m.M[p + 14] - z) > m.r) continue; if (k !== i || m.c !== m.n) { for (let q = 0; q < 16; q++) a[k * 16 + q] = m.M[p + q]; for (let q = 0; q < 3; q++) c[k * 3 + q] = m.C[i * 3 + q]; } k++; } if (k !== m.c || k < m.n) { m.o.instanceMatrix.needsUpdate = m.o.instanceColor.needsUpdate = true; } m.c = m.o.count = k; m.o.visible = k > 0; }
  }
  atualizar(dt, foco) {
    if (!foco) return; const d = Math.hypot(foco.x - this.L.x, foco.z - this.L.z); if (d < this.perto && !this.estado) this.erguer(); else if (d > this.perto + 90 && this.estado === 2) this.derrubar();
if (this.estado === 2 && Math.hypot(foco.x - (this._fx ?? 1e9), foco.z - this._fz) > 5) { this._fx = foco.x; this._fz = foco.z; this.recortar(foco.x - this.L.x, foco.z - this.L.z); }
  }
  // luz assada num ponto do mundo {ceu, fogo, noite} de 0 a 1 (para escurecer/iluminar personagens dentro de casas)
  luzEm(x, y, z) { const v = this.vt?.image; if (!v || this.estado !== 2) return null; const A = this.amb, i = (x - A.uVo.value.x) / A.uVs.value | 0, j = (y - A.uVo.value.y) / A.uVs.value | 0, k = (z - A.uVo.value.z) / A.uVs.value | 0; if (i < 0 || j < 0 || k < 0 || i >= v.width || k >= v.height || j >= v.depth) return null; const q = ((j * v.height + k) * v.width + i) * 4; return { ceu: v.data[q] / 255, fogo: v.data[q + 1] / 110, noite: v.data[q + 2] / 110 }; }
}
let ult = -1; // relógio comum, uma vez por quadro mesmo com vários lugares
export function relogio(dt, ceu) { const n = performance.now(); if (n - ult < 2) return; ult = n; const G = MT.G, t = G.uT.value += dt; G.uFogo.value = .88 + .12 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + .06 * Math.sin(t * 23); if (ceu) { G.uNoite.value = ceu.noite ?? 0; const ch = /chuva|tempestade/.test(ceu.clima || '') ? 1 : 0; G.uMolha.value += (ch - G.uMolha.value) * Math.min(1, dt * .15); if (ceu.vento) G.uVento.value.copy(ceu.vento).clampLength(.4, 3); } }
export const lugaresB = {};
export function registrar(ctx) { MT.ajustar(ctx.q, ctx.renderer); ctx.lugares ||= {}; for (const L of LUGARES) if (LUG[L.id]) ctx.lugares[L.id] = async (c = ctx) => { const l = await new LugarB(L, { ...ctx, ...c }).iniciar(); lugaresB[L.id] = l; return { grupo: l.grupo, pontos: l.pontos, atualizar: (dt, foco, ceu) => { relogio(dt, ceu); l.atualizar(dt, foco); }, lugar: l }; }; }
export function luzEm(x, y, z) { for (const k in lugaresB) { const l = lugaresB[k]; if (l.estado === 2 && Math.hypot(x - l.L.x, z - l.L.z) < l.L.r * 1.2) return l.luzEm(x, y, z); } return null; }
