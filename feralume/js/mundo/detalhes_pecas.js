// Peças dos detalhes do mundo: materiais com musgo/neve e modelos feitos por código (pedra a pedra, tábua a tábua).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const TEX = new URL('../../assets/mundo/construcoes_b/tex/', import.meta.url).href;
// modelos prontos (Poly Haven CC0). col = fração da caixa usada no colisor
export const GLB = {
  penhasco: { classe: 'gigante', col: [.82, .9, .62] }, rocha_a: { classe: 'medio', col: [.75, .85, .75] }, rocha_b: { classe: 'medio', col: [.7, .8, .7] },
  rocha_d: { classe: 'medio', col: [.72, .85, .72] }, rocha_e: { classe: 'medio', col: [.72, .85, .72] }, estatua: { classe: 'estrutura', col: [.7, 1, .7] },
  bau: { classe: 'pequeno', col: [1, 1, 1], solo: 'madeira', cobre: false }, barril: { classe: 'pequeno', col: [.9, 1, .9], solo: 'madeira', cobre: false }, caixote: { classe: 'pequeno', col: [1, 1, 1], solo: 'madeira', cobre: false },
  cesto: { classe: 'pequeno', solo: 'madeira', cobre: false },
  anfora: { classe: 'pequeno', col: [.8, 1, .8], solo: 'madeira', cobre: false }, vaso: { classe: 'pequeno', solo: 'madeira', cobre: false }, vaso_pintado: { classe: 'pequeno', solo: 'madeira', cobre: false }, fogueira: { classe: 'medio' }, machado: { classe: 'pequeno', solo: 'madeira', cobre: false },
  tronco: { classe: 'medio', col: [.95, .8, .7], solo: 'madeira', tipo: 'madeira' }, toco: { classe: 'medio', col: [.6, .8, .6], solo: 'madeira', tipo: 'madeira' }, raizes: { classe: 'medio', solo: 'madeira', tipo: 'madeira' },
};
// musgo nas faces de cima (regiões úmidas), neve no alto dos picos, pé escurecido
function cobrir(mat, tipo = 'pedra') {
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 dP,dN;').replace('#include <fog_vertex>', `#include <fog_vertex>
{vec4 p=vec4(transformed,1.);vec3 n=objectNormal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
dP=(modelMatrix*p).xyz;dN=mat3(modelMatrix)*n;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 dP,dN;
float dh(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
float dr(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec3 n=normalize(dN);if(!gl_FrontFacing)n=-n;float a=dr(dP*1.3),b=dr(dP*5.1),c=dr(dP*.23);
float seco=smoothstep(500.,850.,dP.x)*smoothstep(-700.,-350.,dP.z);float frio=(1.-smoothstep(200.,600.,dP.x))*(1.-smoothstep(-800.,-500.,dP.z));
float cinza=smoothstep(550.,800.,dP.x)*(1.-smoothstep(-700.,-450.,dP.z));
diffuseColor.rgb*=.8+.4*c;
float mu=smoothstep(.62,.95,n.y*.55+a*.55+b*.2)*(1.-seco)*(1.-cinza)*(1.-smoothstep(110.,190.,dP.y))*${tipo === 'pano' ? '.0' : '1.'};
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.045,.072,.016),vec3(.14,.16,.045),b),mu*.85);
float ne=frio*smoothstep(130.,215.,dP.y)*smoothstep(.3,.75,n.y+(a-.5)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),ne);}`);
  };
  mat.customProgramCacheKey = () => 'detalhe_' + tipo; return mat;
}
export async function materiais(q = {}) {
  const L = new THREE.TextureLoader(), tex = async (u, cor) => { const t = await L.loadAsync(TEX + u + '.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = q.anis || 4; if (cor) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const um = async (nome, o = {}, tipo) => { const [map, normalMap] = await Promise.all([tex(nome + '_c', true), tex(nome + '_n')]); return cobrir(new THREE.MeshStandardMaterial({ map, normalMap, roughness: .95, vertexColors: true, ...o }), tipo); };
  const [pedra, rocha, madeira, viga, pano, ferro] = await Promise.all([um('pedra'), um('rocha'), um('tabua', {}, 'madeira'), um('viga', {}, 'madeira'), um('linho', { side: THREE.DoubleSide }, 'pano'), um('ferro', { metalness: .6, roughness: .6 }, 'pano')]);
  const runa = new THREE.MeshStandardMaterial({ color: '#10302c', emissive: '#46e0c0', emissiveIntensity: 1.7, roughness: .5, vertexColors: true });
  // deserto e brasas: osso, basalto, obsidiana (vidro negro) e cristal em brasa
  const liso = (o, tipo) => cobrir(new THREE.MeshStandardMaterial({ vertexColors: true, normalMap: rocha.normalMap, ...o }), tipo);
  const osso = liso({ color: '#d9cba8', roughness: .8 }, 'pano'), basalto = liso({ color: '#4b4650', roughness: .62, flatShading: true }, 'pedra');
  const obsidiana = liso({ color: '#2c2038', roughness: .14, metalness: .45, flatShading: true }, 'pano');
  const brasa = new THREE.MeshStandardMaterial({ color: '#3a0d02', emissive: '#ff5a10', emissiveIntensity: 2.1, roughness: .4, vertexColors: true, flatShading: true });
  const lume = new THREE.MeshStandardMaterial({ color: '#0d3446', emissive: '#35c8e8', emissiveIntensity: 1.3, roughness: .25, vertexColors: true, flatShading: true }); // cristal de lume: cavernas e passagens
  return { pedra, rocha, madeira, viga, pano, ferro, runa, osso, basalto, obsidiana, brasa, lume, cobrir };
}

// ---------- construtor ----------
let _s = 1; const al = () => (_s = _s * 16807 % 2147483647) / 2147483647, v = (a, b) => a + (b - a) * al();
class Peca {
  constructor() { this.m = {}; this.col = []; }
  // geometria g (centrada) com giro e posição; uv projetado em metros; cor = brilho por pedaço
  add(mat, g, x, y, z, rx = 0, ry = 0, rz = 0, cor = null, tam = 2) {
    if (g.index) g = g.toNonIndexed();
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), ou = al(), ov = al(), veio = mat === 'madeira' || mat === 'viga';
    let ext = [0, 0, 0]; g.computeBoundingBox(); g.boundingBox.getSize(_v).toArray(ext);
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), e = ax > ay && ax > az ? [2, 1] : ay > az ? [0, 2] : [0, 1];
      let a = p.getComponent(i, e[0]), b = p.getComponent(i, e[1]); if (veio && ext[e[0]] > ext[e[1]]) [a, b] = [b, a];
      uv[i * 2] = a / tam + ou; uv[i * 2 + 1] = b / tam + ov;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const k = cor || (c => [c, c, c])(v(.78, 1.12)), C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) C.set(k, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.applyMatrix4(_m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _um)); (this.m[mat] ||= []).push(g); return this;
  }
  // bloco de pedra com quinas tortas (y = centro da base)
  pedra(x, y, z, l, a, p, ry = 0, rx = 0, rz = 0, mat = 'pedra') {
    const g = new THREE.BoxGeometry(l, a, p), P = g.attributes.position, j = Math.min(l, a, p) * .11, d = new Map();
    for (let i = 0; i < P.count; i++) { const k = (P.getX(i) > 0) + ',' + (P.getY(i) > 0) + ',' + (P.getZ(i) > 0); let o = d.get(k); if (!o) d.set(k, o = [v(-j, j), v(-j, j), v(-j, j)]); P.setXYZ(i, P.getX(i) + o[0], P.getY(i) + o[1], P.getZ(i) + o[2]); }
    g.computeVertexNormals(); return this.add(mat, g, x, y + a / 2, z, rx, ry, rz);
  }
  tabua(x, y, z, l, a, p, rx = 0, ry = 0, rz = 0, mat = 'madeira', cor) { return this.add(mat, new THREE.BoxGeometry(l, a, p), x, y, z, rx, ry, rz, cor, 1.5); }
  pau(x, y, z, r, c, rx = 0, ry = 0, rz = 0, mat = 'viga', lados = 7) { return this.add(mat, new THREE.CylinderGeometry(r * .85, r, c, lados), x, y, z, rx, ry, rz, null, 1.1); }
  caixa(x, y, z, l, a, p, ry = 0) { this.col.push([x, y, z, l, a, p, ry]); return this; }
  fim(classe, solo = 'pedra') {
    const partes = [], bb = new THREE.Box3();
    for (const [k, l] of Object.entries(this.m)) { const geo = mergeGeometries(l); geo.computeBoundingSphere(); geo.computeBoundingBox(); bb.union(geo.boundingBox); partes.push({ geo, mat: M[k] }); }
    return { partes, col: this.col, classe, solo, tam: bb.getSize(new THREE.Vector3()) };
  }
}
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _um = new THREE.Vector3(1, 1, 1);
let M;
// muro de alvenaria quebrado: alturas(u 0..1) dá a silhueta; furo(x,y) abre janelas
function muro(P, comp, esp, alt, furo = () => false) {
  const h = .42; let y = 0;
  for (let f = 0; y < 5.5; f++, y += h) {
    let x = -comp / 2 - (f % 2) * .3;
    while (x < comp / 2) { const l = v(.55, 1.05), a = Math.max(x, -comp / 2), b = Math.min(x + l, comp / 2), cx = (a + b) / 2; x += l; if (b - a < .2) continue; if (y + h * .5 > alt(cx / comp + .5) || furo(cx, y + h / 2)) continue; P.pedra(cx, y, v(-.03, .03), b - a - .025, h - .02, esp * v(.9, 1.06), v(-.02, .02)); }
  }
}
export function pecas(mats) {
  M = mats; _s = 1234567; const R = {};
  const serra = pts => u => { const n = pts.length - 1, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i; return pts[i] * (1 - f) + pts[i + 1] * f + v(-.25, .25); };
  let P = new Peca(); muro(P, 6, .7, serra([3.4, 3.1, 1.9, 2.4, 1.1, .7])); P.caixa(-1.5, 0, 0, 3, 2.6, .75).caixa(1.5, 0, 0, 3, 1.3, .75); R.muro_a = P.fim('estrutura');
  P = new Peca(); muro(P, 6, .7, serra([.6, 1.6, 1.2, 2.2, 1.0, .5])); P.caixa(0, 0, 0, 5.6, 1.3, .75); R.muro_b = P.fim('estrutura');
  P = new Peca(); muro(P, 6, .72, serra([2.2, 3.9, 4.3, 3.6, 3.9, 1.6]), (x, y) => Math.abs(x + .2) < .55 && y > 1.2 && y < 2.55 - Math.abs(x + .2) * .5); P.pedra(-.2, 1.04, 0, 1.4, .18, .86); P.caixa(0, 0, 0, 5.8, 3.4, .78); R.muro_janela = P.fim('estrutura');
  // arco: dois pilares e aduelas em ponta
  P = new Peca(); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) P.pedra(s * 1.75 + v(-.03, .03), i * .45, 0, i % 2 ? .82 : .9, .43, i % 2 ? .9 : .82); P.pedra(s * 1.75, 2.7, 0, 1.05, .2, 1.05); P.caixa(s * 1.75, 0, 0, .9, 2.9, .9); }
  for (const s of [-1, 1]) { const n = s < 0 ? 8 : 6; for (let i = 0; i < n; i++) { const a = (i + .5) / 8 * 1.16, cx = -s * .75, r = 2.45; P.pedra(cx + s * Math.cos(a) * r, 2.9 + Math.sin(a) * r - .24, 0, .62, .34, .78, 0, 0, s * a); } }
  P.pedra(-2.6, 2.9, 0, .7, .5, .75); P.pedra(2.5, 0, .5, .7, .4, .6, .4); P.pedra(.8, 0, -.6, .6, .35, .5, 1.1, 0, .2); R.arco = P.fim('estrutura');
  // torre redonda arrombada
  P = new Peca(); { const r = 3.4, n = 26, h = .46; const topo = a => 2.6 + 3.4 * Math.max(0, Math.sin(a * .5 + .3)) + Math.sin(a * 5) * .35;
    for (let f = 0; f < 15; f++) for (let i = 0; i < n; i++) { const a = (i + (f % 2) * .5) / n * 6.2832; if (f * h > topo(a) + v(-.3, .3)) continue; if (Math.abs(a - 1.571) < .24 && f < 5) continue; if (f > 6 && f < 10 && i % 7 === 3) continue; P.pedra(Math.cos(a) * r, f * h, Math.sin(a) * r, .8 * v(.92, 1.03), h - .02, .66, Math.PI / 2 - a); }
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 6.2832; if (Math.abs(a - 1.571) < .3) continue; P.caixa(Math.cos(a) * r, 0, Math.sin(a) * r, 1.85, Math.min(6.4, topo(a)), .7, Math.PI / 2 - a); } } R.torre = P.fim('estrutura');
  const coluna = (n, cap) => { const P = new Peca(); P.pedra(0, 0, 0, 1.05, .32, 1.05); let y = .32; for (let i = 0; i < n; i++) { P.add('pedra', new THREE.CylinderGeometry(.34 - i * .006, .35 - i * .006, .56, 10), v(-.02, .02), y + .28, v(-.02, .02), 0, v(0, 6), 0); y += .57; } if (cap) { P.pedra(0, y, 0, .82, .16, .82); P.pedra(0, y + .16, 0, 1.08, .26, 1.08); } else P.pedra(.05, y - .05, 0, .42, .3, .5, v(0, 3), .3, .25); P.caixa(0, 0, 0, .8, y + .4, .8); return P; };
  R.coluna = coluna(6, true).fim('estrutura'); R.coluna_quebrada = coluna(3, false).fim('estrutura');
  P = new Peca(); { let x = -1.9; for (let i = 0; i < 6; i++) { P.add('pedra', new THREE.CylinderGeometry(.33, .33, .56, 10), x, .3, v(-.25, .25), v(-.06, .06), v(-.2, .2), Math.PI / 2); x += v(.6, .8); } P.pedra(x + .25, 0, .2, .5, .85, .9, .2, 0, .25); P.caixa(0, 0, 0, 4.2, .6, .8); } R.coluna_caida = P.fim('medio');
  P = new Peca(); for (let i = 0; i < 16; i++) { const a = v(0, 6.3), d = v(0, 1.3), s = v(.25, .7) * (1.3 - d * .5); P.pedra(Math.cos(a) * d, Math.max(0, .45 - d * .5) * al(), Math.sin(a) * d, s * 1.4, s * .7, s, v(0, 3), v(-.4, .4), v(-.4, .4)); } R.escombros = P.fim('medio');
  // monolito, obelisco com runas, altar, marco, pedestal
  const lasca = (l, a, p, seg) => { const g = new THREE.BoxGeometry(l, a, p, 3, seg, 2), A = g.attributes.position, d = new Map(); for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), k = x.toFixed(2) + y.toFixed(2) + z.toFixed(2); let o = d.get(k); if (!o) { const u = y / a + .5, t = 1 - .38 * u * u; d.set(k, o = [x * t + v(-.07, .07), y + (u > .99 ? v(-.3, .12) : 0), z * t + v(-.07, .07)]); } A.setXYZ(i, ...o); } g.computeVertexNormals(); return g; };
  P = new Peca(); P.add('rocha', lasca(1.15, 3, .62, 5), 0, 1.5, 0, 0, 0, 0, [.95, .95, .95], 2.4); P.caixa(0, 0, 0, 1, 2.9, .6); R.monolito = P.fim('estrutura');
  P = new Peca(); P.pedra(0, 0, 0, 1.9, .3, 1.9); P.pedra(0, .3, 0, 1.45, .3, 1.45); { const g = new THREE.CylinderGeometry(.34, .55, 3.4, 4, 1); P.add('pedra', g, 0, 2.3, 0, 0, Math.PI / 4, 0, [1, 1, 1]); P.add('pedra', new THREE.ConeGeometry(.36, .6, 4), 0, 4.3, 0, 0, Math.PI / 4, 0, [1.1, 1.1, 1.1]); }
  for (let f = 0; f < 4; f++) for (let i = 0; i < 4; i++) { const a = f * Math.PI / 2, y = 1.2 + i * .55, d = .395 - (y - .6) * .045; P.add('runa', new THREE.BoxGeometry(v(.08, .2), v(.05, .22), .03), Math.sin(a) * d, y, Math.cos(a) * d, 0, a, v(-.8, .8), [1, 1, 1]); } P.caixa(0, 0, 0, 1.4, 4, 1.4); R.obelisco = P.fim('estrutura');
  P = new Peca(); P.pedra(-.6, 0, 0, .35, .7, .7); P.pedra(.6, 0, 0, .35, .7, .7); P.pedra(0, .7, 0, 2, .22, 1.05); P.add('runa', new THREE.TorusGeometry(.26, .025, 5, 20), 0, .93, 0, Math.PI / 2, 0, 0, [1, 1, 1]); P.caixa(0, 0, 0, 1.9, .9, 1); R.altar = P.fim('medio');
  P = new Peca(); P.add('rocha', lasca(.5, 1.05, .28, 3), 0, .5, 0, 0, 0, 0, [1.15, 1.15, 1.15], 1.6); P.pedra(0, 0, 0, .7, .14, .5); P.caixa(0, 0, 0, .5, 1, .3); R.marco = P.fim('pequeno');
  P = new Peca(); P.pedra(0, 0, 0, 2.2, .4, 2.2); P.pedra(0, .4, 0, 1.6, .55, 1.6); P.pedra(0, .95, 0, 1.85, .22, 1.85); P.caixa(0, 0, 0, 2.1, 1.15, 2.1); R.pedestal = P.fim('estrutura');
  // cercas e placas
  const cerca = quebrada => { const P = new Peca(); for (const x of [-1.5, 0]) { P.pau(x, .55, 0, .085, 1.25, v(-.05, .05), 0, v(-.06, .06)); P.add('viga', new THREE.ConeGeometry(.085, .12, 7), x, 1.23, 0, 0, 0, 0); } for (const y of [.5, .95]) for (const x of [-.75, .75]) { if (quebrada && x > 0 && y > .6) continue; const caida = quebrada && x > 0; P.tabua(x, caida ? .18 : y + v(-.04, .04), .07, 1.62, .1, .05, 0, caida ? .3 : 0, caida ? -.22 : v(-.035, .035)); } P.caixa(0, 0, 0, 3, 1.1, .2); return P.fim('pequeno', 'madeira'); };
  R.cerca = cerca(false); R.cerca_quebrada = cerca(true);
  P = new Peca(); P.pau(0, 1.15, 0, .09, 2.4); for (const [y, s, a] of [[2.15, 1, .15], [1.78, -1, -.35]]) { P.tabua(s * .42, y, 0, .85, .26, .06, 0, a * s, v(-.06, .06)); P.tabua(s * (.42 + .44 * Math.cos(a)), y, -.44 * Math.sin(a), .18, .18, .058, 0, a * s, Math.PI / 4); } P.pedra(.12, 0, .1, .3, .18, .26, 1); P.pedra(-.14, 0, -.06, .24, .14, .3, 2); P.caixa(0, 0, 0, .2, 2.3, .2); R.placa = P.fim('pequeno', 'madeira');
  // carroça
  const roda = (P, x, y, z, rx = 0, rz = 0) => { const eu = new THREE.Euler(rx, 0, rz), p = (a, b, c) => new THREE.Vector3(a, b, c).applyEuler(eu); const aro = new THREE.TorusGeometry(.62, .065, 6, 20); aro.rotateY(Math.PI / 2); P.add('viga', aro, x, y, z, rx, 0, rz); const f = new THREE.TorusGeometry(.69, .022, 5, 20); f.rotateY(Math.PI / 2); P.add('ferro', f, x, y, z, rx, 0, rz, [.6, .55, .5]); for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(.06, 1.2, .07); g.rotateX(i * Math.PI / 4); P.add('madeira', g, x, y, z, rx, 0, rz); } const c = new THREE.CylinderGeometry(.13, .13, .24, 9); c.rotateZ(Math.PI / 2); P.add('viga', c, x, y, z, rx, 0, rz); };
  const carroca = quebrada => { const P = new Peca(), inc = quebrada ? .17 : 0, baixa = quebrada ? -.2 : 0, y = .82 + baixa;
    for (let i = 0; i < 6; i++) P.tabua(-.55 + i * .22, y - .55 * 0 + (quebrada ? (-.55 + i * .22) * inc : 0), 0, .2, .07, 2.4, 0, 0, inc);
    for (const s of [-1, 1]) { const yy = y + (quebrada ? s * .66 * inc : 0); for (let k = 0; k < 2; k++) if (!(quebrada && s < 0 && k)) P.tabua(s * .68, yy + .19 + k * .22, 0, .06, .17, 2.4, 0, 0, inc); for (const z of [-1.15, 0, 1.15]) P.tabua(s * .72, yy + .2, z, .08, .62, .09, 0, 0, inc); P.pau(s * .42, y - .2, 1.95, .05, 1.8, Math.PI / 2 + (quebrada ? .3 : .24), 0, 0); }
    P.tabua(0, y + .24, -1.19, 1.35, .42, .06, 0, 0, inc); P.pau(0, .68 + baixa, -.25, .07, 1.7, 0, 0, Math.PI / 2 + inc);
    roda(P, .86, .68, -.25); if (quebrada) roda(P, -1.55, .09, .55, .3, Math.PI / 2); else roda(P, -.86, .68, -.25);
    for (let i = 0; i < 3; i++) { const g = new THREE.SphereGeometry(.27, 9, 7); g.scale(1, .72, 1.25); P.add('pano', g, v(-.3, .3), y + .2 + (i === 2 ? .25 : 0), -.8 + i * .45, 0, v(0, 3), 0, [.95, .8, .55], 1); }
    P.caixa(0, 0, -.2, 1.6, 1.35 + baixa, 2.4); return P.fim('medio', 'madeira'); };
  R.carroca = carroca(false); R.carroca_quebrada = carroca(true);
  // acampamento: barraca, toldo, banco, lenha, estandarte
  const lona = (pts, seg = 6) => { const P = [], n = []; for (let i = 0; i < seg; i++) for (let j = 0; j < seg; j++) { const f = (u, w) => { const a = [0, 1, 2].map(k => (pts[0][k] * (1 - u) + pts[1][k] * u) * (1 - w) + (pts[3][k] * (1 - u) + pts[2][k] * u) * w); a[1] -= .09 * Math.sin(u * Math.PI) * Math.sin(w * Math.PI); return a; }, u0 = i / seg, u1 = (i + 1) / seg, w0 = j / seg, w1 = (j + 1) / seg; P.push(...f(u0, w0), ...f(u1, w0), ...f(u1, w1), ...f(u0, w0), ...f(u1, w1), ...f(u0, w1)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
  P = new Peca(); { const t = [.95, .8, .55], h = 1.75, l = 1.35, c = 1.2;
    for (const s of [-1, 1]) P.add('pano', lona([[s * l, 0, -c], [s * l, 0, c], [0, h, c], [0, h, -c]]), 0, 0, 0, 0, 0, 0, t, 1.2);
    P.add('pano', lona([[-l, 0, -c], [l, 0, -c], [0, h, -c], [0, h, -c]], 3), 0, 0, 0, 0, 0, 0, [.75, .62, .42], 1.2);
    for (const s of [-1, 1]) P.add('pano', lona([[s * l, 0, c], [s * .85, 0, c + .25], [0, h, c], [0, h, c]], 3), 0, 0, 0, 0, 0, 0, [.62, .24, .18], 1.2);
    for (const z of [-c, c]) P.pau(0, h / 2, z, .05, h + .1); P.pau(0, h, 0, .045, 2.7, Math.PI / 2);
    for (const s of [-1, 1]) for (const z of [-c, c]) P.pau(s * (l + .15), .08, z, .03, .3, 0, 0, s * .5);
    P.tabua(0, .05, -.1, 1.2, .08, 1.9, 0, 0, 0, 'pano', [.45, .3, .22]); P.caixa(0, 0, -.1, 2.2, 1.6, 2.3); } R.barraca = P.fim('medio', 'madeira');
  P = new Peca(); P.add('pano', lona([[-1.4, 2.05, .9], [1.4, 2.05, .9], [1.4, 1.35, -1], [-1.4, 1.35, -1]]), 0, 0, 0, 0, 0, 0, [.5, .55, .35], 1.2); for (const x of [-1.35, 1.35]) { P.pau(x, 1.05, .9, .055, 2.15); P.pau(x, .7, -1, .055, 1.45); P.caixa(x, 0, .9, .15, 2, .15).caixa(x, 0, -1, .15, 1.4, .15); } P.tabua(.2, .5, -.3, 1.6, .08, .7); for (const x of [-.5, .9]) P.tabua(x, .25, -.3, .1, .5, .6); R.toldo = P.fim('medio', 'madeira');
  P = new Peca(); P.pau(0, .3, 0, .2, 1.8, 0, 0, Math.PI / 2, 'viga', 10); for (const x of [-.6, .6]) P.pedra(x, 0, 0, .25, .14, .42); P.caixa(0, 0, 0, 1.8, .5, .4); R.banco_tronco = P.fim('pequeno', 'madeira');
  P = new Peca(); for (let f = 0; f < 3; f++) for (let i = 0; i < 5 - f; i++) P.pau(-.5 + i * .25 + f * .125, .12 + f * .215, v(-.05, .05), v(.1, .125), v(.95, 1.15), Math.PI / 2, 0, 0); for (const x of [-.68, .68]) P.pau(x, .4, 0, .045, .85); P.caixa(0, 0, 0, 1.4, .7, 1.05); R.lenha = P.fim('pequeno', 'madeira');
  P = new Peca(); P.pau(0, 1.6, 0, .055, 3.3); P.tabua(.38, 3.05, 0, .85, .07, .07); P.add('pano', lona([[.08, 1.9, .02], [.72, 2.05, .1], [.74, 3.02, 0], [.06, 3.02, 0]], 5), 0, 0, 0, 0, 0, 0, [.6, .16, .13], 1); P.add('ferro', new THREE.ConeGeometry(.07, .24, 6), 0, 3.37, 0, 0, 0, 0, [.8, .7, .5]); P.pedra(0, 0, 0, .4, .2, .4); P.caixa(0, 0, 0, .15, 3, .15); R.estandarte = P.fim('medio', 'madeira');
  _desertoEBrasas(R, lasca);
  return R;
}
// tubo que afina de r0 a r1 ao longo dos pontos (ossos, chifres)
function curva(pts, r0, r1, seg = 10, lados = 6) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, seg, 1, lados), A = g.attributes.position, q = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, o); const r = r0 + (r1 - r0) * i / seg; for (let j = 0; j <= lados; j++) { const k = i * (lados + 1) + j; q.fromBufferAttribute(A, k).sub(o).multiplyScalar(r).add(o); A.setXYZ(k, q.x, q.y, q.z); } }
  return g;
}
const bola = (rx, ry, rz, a = 10, b = 8) => { const g = new THREE.SphereGeometry(1, a, b); g.scale(rx, ry, rz); return g; };
const OSSO = () => { const c = v(.85, 1.08); return [c, c * .97, c * .92]; };
function osso(P, x, y, z, c, ry, r = .07) { const dx = Math.cos(ry) * c / 2, dz = Math.sin(ry) * c / 2; P.add('osso', curva([[x - dx, y, z - dz], [x, y + .03, z], [x + dx, y, z + dz]], r, r * .8, 4), 0, 0, 0, 0, 0, 0, OSSO()); for (const s of [-1, 1]) P.add('osso', bola(r * 1.7, r * 1.3, r * 1.7, 6, 5), x + s * dx, y, z + s * dz, 0, 0, 0, OSSO()); }
// crânio de fera com chifres, olhando para +z. s = tamanho (1 ≈ 1,6 m)
function cranio(P, x, y, z, s, chifres = true) {
  const put = (g, c = OSSO()) => { g.scale(s, s, s); P.add('osso', g, x, y, z, 0, 0, 0, c); };
  let g = bola(.52, .42, .55); g.translate(0, .55, 0); put(g);
  g = new THREE.CylinderGeometry(.17, .38, 1.05, 7); g.rotateX(Math.PI / 2 + .18); g.scale(1, .8, 1); g.translate(0, .42, .82); put(g);
  for (const l of [-1, 1]) {
    g = bola(.15, .13, .09, 8, 6); g.translate(l * .27, .62, .47); put(g, [.06, .04, .03]);
    g = bola(.19, .08, .22, 8, 6); g.translate(l * .27, .76, .38); put(g);
    put(curva([[l * .34, .22, .1], [l * .28, .08, .7], [l * .08, .08, 1.3]], .1, .05, 8));
    for (let i = 0; i < 4; i++) { g = new THREE.ConeGeometry(.04, .2, 5); g.rotateX(Math.PI); g.translate(l * (.2 - i * .025), .24 - i * .02, .72 + i * .18); put(g); }
    if (chifres) put(curva([[l * .38, .8, -.1], [l * .95, 1.05, -.3], [l * 1.25, 1.55, -.05], [l * 1.1, 2.0, .45]], .17, .015, 14, 7), [.6, .5, .38]);
  }
}
function _desertoEBrasas(R, lasca) {
  // esqueleto de um bicho enorme: espinha, costelas, crânio e rabo
  let P = new Peca(); { const alt = z => 2.5 - (z + .5) * (z + .5) * .055, cauda = z => Math.min(1, Math.max(0, (z + 5.6) / 3.2));
    for (let i = 0; i < 22; i++) { const z = -5.4 + i * .42, y = Math.max(.12, alt(z) * cauda(z)), k = 1 - Math.abs(z) * .08; P.add('osso', bola(.24 * k, .2 * k, .17, 8, 6), v(-.05, .05), y, z, 0, 0, 0, OSSO()); P.add('osso', new THREE.ConeGeometry(.09 * k, .55 * k, 5), 0, y + .3 * k, z - .05, -.35, 0, 0, OSSO()); }
    for (let i = 0; i < 7; i++) { const z = -2.2 + i * .72, h = alt(z), w = 2.05 - Math.abs(i - 3) * .2; for (const s of [-1, 1]) { if (i === 5 && s > 0) { osso(P, 2.6, .1, z + .4, 1.6, v(0, 3), .09); continue; } P.add('osso', curva([[s * .12, h, z], [s * w * .75, h + .12, z - .05], [s * w, h * .55, z - .18], [s * w * .82, -.15, z - .42]], .14, .045, 14), 0, 0, 0, 0, 0, 0, OSSO()); } }
    P.add('osso', curva([-5.4, -4, -2.6, -1.2, .2, 1.6, 2.8, 3.8].map(z => [0, Math.max(.1, alt(z) * cauda(z)) - .04, z]), .06, .13, 28), 0, 0, 0, 0, 0, 0, OSSO()); cranio(P, 0, .0, 4.3, 1.35); for (let i = 0; i < 5; i++) osso(P, v(-3, 3), .08, v(-5, 3), v(.6, 1.3), v(0, 3));
    P.caixa(0, 0, 5.1, 1.5, 1.3, 2.3).caixa(0, 0, -5, .8, .7, 1.4); } R.ossada = P.fim('estrutura', 'madeira');
  P = new Peca(); cranio(P, 0, -.05, 0, .7); for (let i = 0; i < 6; i++) osso(P, v(-1.6, 1.6), .06, v(-1.6, 1.2), v(.4, .9), v(0, 3), .05); R.cranio = P.fim('medio', 'madeira');
  P = new Peca(); P.pau(0, 1.15, 0, .085, 2.4, 0, 0, v(-.05, .05)); cranio(P, 0, 2.05, .02, .42); P.pau(0, 1.75, 0, .035, .9, 0, 0, Math.PI / 2); for (const s of [-1, 1]) { P.add('pano', new THREE.BoxGeometry(.13, .55, .02), s * .34, 1.45, 0, 0, 0, s * .1, [.6, .14, .1]); osso(P, s * .35, .07, .25, .6, s * .9, .05); } P.caixa(0, 0, 0, .2, 2.4, .2); R.estaca = P.fim('medio', 'madeira');
  // agulha de arenito: camadas coloridas, cintura fina e chapéu de pedra
  const CAM = [[1.25, .98, .76], [.95, .62, .45], [1.35, 1.14, .86], [1.05, .74, .5]];
  const agulha = perfil => { const P = new Peca(); let y = 0; const h = .62;
    for (let i = 0; i < perfil.length - 1; i++) { const r0 = perfil[i], r1 = perfil[i + 1], g = new THREE.CylinderGeometry(r1, r0, h, 11, 1), A = g.attributes.position, d = new Map(); for (let k = 0; k < A.count; k++) { const key = A.getX(k).toFixed(2) + ',' + A.getY(k).toFixed(2) + ',' + A.getZ(k).toFixed(2); let f = d.get(key); if (!f) d.set(key, f = v(.82, 1.16)); A.setXYZ(k, A.getX(k) * f, A.getY(k), A.getZ(k) * f); } g.computeVertexNormals(); P.add('rocha', g, v(-.1, .1), y + h / 2, v(-.1, .1), 0, v(0, 6), 0, CAM[i % 4], 2.6); y += h * .97; }
    P.caixa(0, 0, 0, perfil[0] * 1.3, y, perfil[0] * 1.3); return P.fim('estrutura'); };
  R.agulha = agulha([2.1, 1.8, 1.6, 1.62, 1.4, 1.22, 1.25, 1.08, .98, 1.02, .86, 1.2, 1.3, .6]);
  R.agulha_baixa = agulha([1.9, 1.6, 1.38, 1.15, 1.02, 1.28, 1.25, .5]);
  // colunas de basalto: prismas de seis lados, mais altos no meio
  const basalto = (raio, alto) => { const P = new Peca(), d = .62; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const x = (i + (j & 1) * .5) * d, z = j * d * .87, r = Math.hypot(x, z); if (r > raio || al() < .1) continue; const h = Math.max(.3, alto * (1 - .75 * r / raio) * v(.65, 1.15)); P.add('basalto', new THREE.CylinderGeometry(.34, .35, h, 6), x, h / 2 - .1, z, v(-.03, .03), 0, v(-.03, .03)); } P.caixa(0, 0, 0, raio * 1.1, alto * .7, raio * 1.1); P.caixa(0, 0, 0, raio * 1.8, alto * .25, raio * 1.8); return P; };
  R.basalto = basalto(2.6, 4.6).fim('estrutura'); R.basalto_baixo = basalto(1.6, 1.7).fim('medio');
  P = new Peca(); { P.add('obsidiana', new THREE.ConeGeometry(.55, 3.8, 5), 0, 1.75, 0, .08, v(0, 3), -.07, [1, 1, 1]); for (let i = 0; i < 7; i++) { const a = i * .9 + v(-.2, .2), d = v(.45, 1.1), h = v(.8, 2.3); P.add('obsidiana', new THREE.ConeGeometry(h * .14, h, 4 + (i & 1)), Math.cos(a) * d, h * .42, Math.sin(a) * d, Math.sin(a) * .45, v(0, 3), -Math.cos(a) * .45, [1, 1, 1]); } P.caixa(0, 0, 0, 1.2, 2.6, 1.2); } R.obsidiana = P.fim('medio');
  const cristal = (r, h, x, z, rx = 0, rz = 0, mat = 'brasa') => { const g = new THREE.OctahedronGeometry(1); g.scale(r, h, r); P.add(mat, g, x, h * .7, z, rx, v(0, 3), rz, [1, 1, 1]); };
  P = new Peca(); cristal(.2, .85, 0, 0); for (let i = 0; i < 5; i++) { const a = i * 1.26, h = v(.25, .55); cristal(h * .25, h, Math.cos(a) * .45, Math.sin(a) * .45, Math.sin(a) * .6, -Math.cos(a) * .6); } for (let i = 0; i < 6; i++) P.pedra(Math.cos(i) * .65, -.05, Math.sin(i) * .65, v(.3, .6), v(.15, .35), v(.3, .6), v(0, 3), v(-.3, .3), v(-.3, .3), 'basalto'); P.caixa(0, 0, 0, .8, 1, .8); R.cristais = P.fim('medio');
  P = new Peca(); cristal(.2, .85, 0, 0, 0, 0, 'lume'); for (let i = 0; i < 4; i++) { const a = i * 1.6, h = .25 + .08 * i; cristal(h * .25, h, Math.cos(a) * .42, Math.sin(a) * .42, Math.sin(a) * .6, -Math.cos(a) * .6, 'lume'); } R.cristal_lume = P.fim('medio');
  // boca de fogo: poça de lava com crosta e anel de pedras
  P = new Peca(); { const g = new THREE.CircleGeometry(1.65, 14); g.rotateX(-Math.PI / 2); P.add('brasa', g, 0, .14, 0, 0, 0, 0, [1, 1, 1]); for (let i = 0; i < 9; i++) { const a = v(0, 6.3), d = v(.2, 1.4); P.pedra(Math.cos(a) * d, .05, Math.sin(a) * d, v(.25, .7), .14, v(.2, .55), v(0, 3), 0, 0, 'basalto'); } for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; P.pedra(Math.cos(a) * 1.95, -.15, Math.sin(a) * 1.95, v(.6, .95), v(.45, .95), v(.55, .8), -a + Math.PI / 2, v(-.25, .25), v(-.25, .25), 'basalto'); } P.caixa(0, 0, 0, 3.4, .5, 3.4); } R.cratera = P.fim('medio');
}

