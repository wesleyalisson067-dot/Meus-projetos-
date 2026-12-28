// Criaturas que a fauna solta por bioma: o Cinzargo (lagarto de lava) e duas originais de Feralume.
//   Penedo: javali crescido com casco de pedra e veios de cobre em brasa (deserto, picos).
//   Galhaluz: cervo pálido de galhada acesa, com cogumelos-lume no lombo (floresta, pântano).
// Mesmos campos de feras/especies.js, mais base (modelo), monstro, nivelBase (ficha de INIMIGOS), max e hab.
import * as THREE from 'three';
import { Fera } from './fera.js';
import { ESPECIES } from './especies.js';
import * as M from './monstros/especies.js';

export const CRIATURAS = {
  lagarto_lava: { nome: 'Cinzargo', rpg: 'lagarto', monstro: true, escala: 1.4, temperamento: 'bravo', grupo: [1, 2], max: 3, montavel: false,
    ia: { vida: 110, dano: 16, andar: 1, correr: 4.8, visao: 16, audicao: 14 }, regioes: { brasas: 6 },
    saque: [['carne_crua', 2, 3, 1], ['escama', 2, 4, 1], ['cinza_viva', 1, 1, .4], ['obsidiana', 1, 2, .35], ['essencia_fogo', 1, 1, .2]] },
  penedo: { nome: 'Penedo', rpg: 'javali', base: 'javali', temperamento: 'bravo', grupo: [1, 2], max: 3, escala: 1.55, tom: '#ffffff', cor: [1.9, 1.7, 1.5], hab: 'investida', montavel: false,
    ia: { vida: 180, dano: 22, andar: .8, correr: 6, visao: 11, audicao: 9 }, regioes: { deserto: 2.5, picos: 1.5, brasas: 1 },
    saque: [['carne_crua', 2, 3, 1], ['couro', 1, 2, .9], ['ferro', 1, 3, .7], ['obsidiana', 1, 2, .5], ['cobre', 1, 1, .4]] },
  galhaluz: { nome: 'Galhaluz', rpg: 'cervo', base: 'cervo', temperamento: 'presa', grupo: [1, 3], max: 3, escala: 1.15, tom: '#ffffff', cor: [1.5, 2.5, 3.1], montavel: false,
    ia: { vida: 80, dano: 0, andar: 1.1, correr: 9.8, visao: 30, audicao: 20 }, regioes: { floresta: 1.6, pantano: 1.8, picos: .4 },
    saque: [['carne_crua', 2, 3, 1], ['couro', 1, 2, 1], ['cogumelo_lume', 1, 3, .85], ['essencia_luz', 1, 1, .3]] },
};
export const TODAS = { ...ESPECIES, ...CRIATURAS };

export async function carregar(id) {
  const C = CRIATURAS[id]; if (C.monstro) return M.carregar([id]);
  return Fera.carregar([C.base]);
}

// ---------- enfeites presos aos ossos ----------
const brilho = (cor, forca) => new THREE.MeshStandardMaterial({ color: '#10141a', emissive: cor, emissiveIntensity: forca, roughness: .35, flatShading: true });
let MATS, GEOS;
const materiais = () => MATS ||= { pedra: new THREE.MeshStandardMaterial({ color: '#6f645a', roughness: .95, flatShading: true }), cobre: brilho('#ff7a22', 1.6), luz: brilho('#6fe8ff', 1.8), talo: new THREE.MeshStandardMaterial({ color: '#d9d2bd', roughness: .8 }) };
const geometrias = () => GEOS ||= (() => {
  const rocha = new THREE.IcosahedronGeometry(1, 1), p = rocha.getAttribute('position'), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(.8 + .35 * Math.abs(Math.sin(v.x * 12.9 + v.y * 78.2 + v.z * 37.7))); p.setXYZ(i, v.x, v.y, v.z); }
  rocha.computeVertexNormals();
  return { rocha, ponta: new THREE.ConeGeometry(1, 1, 5).translate(0, .5, 0), chapeu: new THREE.SphereGeometry(1, 8, 5, 0, 6.283, 0, 1.7), talo: new THREE.CylinderGeometry(.6, 1, 1, 5).translate(0, .5, 0) };
})();

// pontos da malha no repouso, para assentar os enfeites na superfície (uma vez por espécie)
const amostras = new Map();
function pontos(f, id) {
  if (amostras.has(id)) return amostras.get(id);
  f.g.updateMatrixWorld(true); const corpo = [], galho = [];
  for (const nome of ['corpo0', 'pelo']) {
    const m = f.parte[nome]; if (!m) continue; m.skeleton.update(); const n = m.geometry.getAttribute('position').count, c = m.geometry.getAttribute('color'), usado = new Set(m.geometry.index.array);
    for (let i = 0; i < n; i++) { if (!usado.has(i)) continue; const v = m.getVertexPosition(i, new THREE.Vector3()); (nome === 'corpo0' && c && c.getY(i) > .5 ? galho : corpo).push(v); }
  }
  const r = { corpo, galho }; amostras.set(id, r); return r;
}
const topo = (L, x, z, d = .07) => { let y = -1; for (const v of L) if (Math.abs(v.x - x) < d && Math.abs(v.z - z) < d && v.y > y) y = v.y; return y; };

function enfeite(f, osso, geo, mat, pos, esc, giro = [0, 0, 0]) {
  const i = f.ix[osso], m = new THREE.Mesh(geo, mat); m.position.copy(pos).sub(f.rp[i]); m.scale.set(...esc); m.rotation.set(...giro); m.castShadow = true; f.b[i].add(m); return m;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function vestirPenedo(f) {
  const G = geometrias(), T = materiais(), A = pontos(f, 'penedo'), zT = f.rp[f.ix.torax].z, zR = f.rp[f.ix.rabo1].z, zC = f.rp[f.ix.cabeca].z;
  const comp = zT - zR; // placas de pedra do quadril à cernelha
  for (let k = 0; k < 5; k++) {
    const u = k / 4, z = zR + comp * (.12 + u * 1.05), y = topo(A.corpo, 0, z), osso = u > .55 ? 'torax' : f.pai[f.ix.torax] >= 0 ? f.b[f.pai[f.ix.torax]].name : 'torax', s = .13 + Math.sin(u * 2.6) * .07;
    enfeite(f, osso, G.rocha, T.pedra, V(0, y - .04, z), [s * 1.15, s * .65, s], [k, k * 2.1, 0]);
    enfeite(f, osso, G.ponta, T.pedra, V(0, y + s * .35, z), [s * .38, s * 1.5, s * .38], [-.45, 0, 0]);
    for (const l of [-1, 1]) { const x = l * s * 1.05, yl = topo(A.corpo, x, z, .08); if (yl < 0) continue; enfeite(f, osso, G.rocha, T.pedra, V(x, yl - .05, z + .02), [s * .7, s * .45, s * .8], [0, k + l, -l * .5]); enfeite(f, osso, G.ponta, T.cobre, V(x * .62, yl + .01, z - .05), [.022, .1 + s * .3, .022], [-.3, 0, -l * .45]); }
  }
  const yc = topo(A.corpo, 0, zC + .06); enfeite(f, 'cabeca', G.rocha, T.pedra, V(0, yc - .03, zC + .06), [.11, .06, .14]);
  for (const l of [-1, 1]) enfeite(f, 'cabeca', G.ponta, T.cobre, V(l * .07, yc - .02, zC + .1), [.025, .17, .025], [.5, 0, -l * .6]);
}

function vestirGalhaluz(f) {
  const G = geometrias(), T = materiais(), A = pontos(f, 'galhaluz'), zT = f.rp[f.ix.torax].z, zR = f.rp[f.ix.rabo1].z;
  for (const l of [-1, 1]) { // cristais nas pontas altas da galhada
    const P = A.galho.filter(v => v.x * l > .02).sort((a, b) => b.y - a.y), sel = [];
    for (const v of P) { if (sel.every(s => s.distanceTo(v) > .11)) sel.push(v); if (sel.length === 5) break; }
    sel.forEach((v, i) => { const c = enfeite(f, 'cabeca', G.ponta, T.luz, v.clone().add(V(0, -.03, 0)), [.028, .17 - i * .018, .028], [-.15, 0, -l * (.15 + i * .18)]); c.castShadow = false; });
  }
  const osso = f.pai[f.ix.torax] >= 0 ? f.b[f.pai[f.ix.torax]].name : 'torax';
  [[.05, .2, .08], [-.07, .34, .065], [.02, .5, .11], [.09, .68, .06], [-.05, .8, .09], [-.02, 1.0, .07], [.08, .98, .05]].forEach(([x, u, r], i) => {
    const z = zR + (zT - zR) * u, y = topo(A.corpo, x, z); if (y < 0) return; const b = u > .6 ? 'torax' : osso, h = r * 1.5;
    enfeite(f, b, G.talo, T.talo, V(x, y - .03, z), [r * .35, h, r * .35], [0, 0, -x * 2]);
    enfeite(f, b, G.chapeu, T.luz, V(x + x * h * 2, y - .03 + h, z), [r, r * .7, r], [0, i, -x * 2]).castShadow = false;
  });
}

// corpo (interface de Fera) de uma criatura já carregada
export function criarCorpo(id, { escala = 1, seed = 1, q } = {}) {
  const C = CRIATURAS[id];
  if (C.monstro) { const f = M.criar(id, { q, seed, escala: escala * C.escala, estagio: 1 }); for (const a of f.ataques) { a.mult = (a.dano || C.ia.dano) / C.ia.dano; a.alcance *= C.escala; } return f; }
  const f = new Fera(C.base, { seed, tom: C.tom, escala: escala * C.escala });
  for (const m of f.mats) if (m.map && !m.alphaTest && m.roughness !== .12) m.color.multiply(new THREE.Color().setRGB(...C.cor));
  else if (m.alphaTest) m.color.multiply(new THREE.Color().setRGB(...C.cor));
  (id === 'penedo' ? vestirPenedo : vestirGalhaluz)(f);
  for (const a of f.ataques) a.mult = (a.dano || 13) / 13;
  return f;
}
