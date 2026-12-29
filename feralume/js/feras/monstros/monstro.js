// Monstro: corpo, material e movimento procedural das feras de js/feras/monstros. Mesma interface de Fera (CONTRATO.md).
// Todos os ossos têm giro identidade no repouso, então a rotação local já está nos eixos do bicho (+z frente, +x esquerda).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, BASE = new URL('../../../assets/feras/monstros/', import.meta.url).href;
const lim = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, suave = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, amort = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), volta = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
const _a = new V3, _b = new V3, _c = new V3, _d = new V3, _e = new V3, _n = new V3, _q = new Q4, _r = new Q4, _s = new Q4, _u = new Q4, _E = new THREE.Euler(0, 0, 0, 'YXZ'), EX = new V3(1, 0, 0), EY = new V3(0, 1, 0), EZ = new V3(0, 0, 1), _m = new THREE.Matrix4;

// ---------- canais de pose (usados por poses, ataques e estados) ----------
export const CANAIS = ['x', 'y', 'z', 'cx', 'cy', 'cz', 'col', 'colY', 'px', 'py', 'hx', 'hy', 'hz', 'boca', 'kx', 'ky', 'brasa', 'ling', 'esp', 'pal', 'asa', 'ab', 'at', 'pin', 'pinY', 'garra', 'tr', 'solta', 'erg', 'vib', ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap(i => ['p' + i + 'x', 'p' + i + 'y', 'p' + i + 'z'])];
const NC = CANAIS.length, CI = Object.fromEntries(CANAIS.map((n, i) => [n, i])), P0 = CI.p0x;
const EASE = { s: t => t * t * (3 - 2 * t), i: t => t * t * t, o: t => 1 - (1 - t) ** 3, l: t => t, x: t => 1 - (1 - t) * (1 - t) * (1 - 2.4 * t) };
// trilha: [[t, {canal:valor}, curva?], ...] -> vetores por canal
export function trilha(ch) {
  const r = []; ch = [[0, {}], ...ch];
  for (const n of new Set(ch.flatMap(k => Object.keys(k[1])))) { if (!(n in CI)) throw Error('canal ' + n); const t = [], v = [], e = []; for (const [T, o, c] of ch) if (n in o || T === 0) { t.push(T); v.push(o[n] || 0); e.push(EASE[c || 's']); } r.push({ c: CI[n], t, v, e }); }
  return r;
}
function amostra(tr, t, out, w) { for (const k of tr) { const T = k.t, n = T.length; let i = 0; while (i < n - 1 && t >= T[i + 1]) i++; out[k.c] += w * (i >= n - 1 ? k.v[n - 1] : mix(k.v[i], k.v[i + 1], k.e[i + 1]((t - T[i]) / (T[i + 1] - T[i])))); } }

// ---------- material ----------
export const COMUM = { uTempo: { value: 0 } };
function material(id, tx, d, dec) {
  const m = new THREE.MeshStandardMaterial({ map: tx.cor, normalMap: tx.normal, roughnessMap: tx.orm, aoMap: tx.orm, metalness: d.metal || 0, roughness: 1, side: THREE.FrontSide }); if (d.recorte) m.alphaTest = .45; m.aoMapIntensity = 1;
  const u = m.userData.u = { uTempo: COMUM.uTempo, uBrilho: { value: 1 }, uB1: { value: new THREE.Color(d.brasa?.[0] || '#ff3a08') }, uB2: { value: new THREE.Color(d.brasa?.[1] || '#ffd070') }, uDano: { value: 0 }, uDis: { value: 0 }, uTom: { value: new THREE.Color(1, 1, 1) }, uResp: { value: 0 }, uRC: { value: new THREE.Vector4(...(d.resp || [0, 0, 0, 1])) }, uDec: { value: dec }, uBorda: { value: new THREE.Color(d.borda || '#8fa6c8').multiplyScalar(d.bordaK ?? .1) }, uInv: { value: 0 }, uVib: { value: 0 }, uTrans: { value: d.transl ?? 1 }, uMolhado: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aCor; varying vec4 vAc; varying vec3 vRp; uniform float uResp,uTempo,uVib; uniform vec4 uRC,uDec;`).replace('#include <begin_vertex>', `#include <begin_vertex>
vAc=aCor; vRp=position*uDec.w+uDec.xyz; {float k=max(0.,1.-distance(vRp,uRC.xyz)/uRC.w);k=k*k*(3.-2.*k);transformed+=normalize(objectNormal)*(uResp*k+uVib*sin(uTempo*70.+vRp.z*9.)*.0004*uRC.w)/uDec.w;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vAc; varying vec3 vRp; uniform float uTempo,uBrilho,uDano,uDis,uInv,uTrans,uMolhado; uniform vec3 uB1,uB2,uTom,uBorda; uniform vec4 uDec;
float fbH(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float fbN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(fbH(i),fbH(i+vec3(1,0,0)),f.x),mix(fbH(i+vec3(0,1,0)),fbH(i+vec3(1,1,0)),f.x),f.y),mix(mix(fbH(i+vec3(0,0,1)),fbH(i+vec3(1,0,1)),f.x),mix(fbH(i+vec3(0,1,1)),fbH(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
diffuseColor.rgb*=vAc.rgb*uTom; float fbDi=0.; if(uDis>0.){float n=fbN(vRp*7.)*.65+fbN(vRp*21.)*.35;float k=uDis*1.15-.05;if(n<k)discard;fbDi=smoothstep(.09,0.,n-k);}
if(uInv>0.){float h=fbH(floor(gl_FragCoord.xyz));if(h<uInv*.88)discard;}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness; vec4 fbT=texture2D(roughnessMap,vRoughnessMapUv); roughnessFactor*=mix(fbT.g,fbT.g*.35,uMolhado);`)
      .replace('#include <emissivemap_fragment>', `{float b=fbT.b;b=max(0.,b-.03)*1.03;float pu=.82+.18*sin(uTempo*2.1+vRp.z*3.+fbN(vRp*4.)*6.);vec3 bc=mix(uB1,uB2,smoothstep(.45,1.,b));totalEmissiveRadiance+=bc*b*b*uBrilho*pu*3.4;}
{float f=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);totalEmissiveRadiance+=uBorda*f*diffuseColor.rgb*2.+uDano*(vec3(1.,.16,.07)*(.25+f)); totalEmissiveRadiance+=fbDi*mix(uB1,uB2,fbDi)*4.;}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{float tr=vAc.a*uTrans; if(tr>0.){vec3 L=directionalLights[0].direction;float b=max(0.,dot(-normal,L))*.75+.25*pow(max(0.,dot(normalize(vViewPosition),-L)),4.);reflectedLight.directDiffuse+=diffuseColor.rgb*sqrt(diffuseColor.rgb+.001)*directionalLights[0].color*b*tr*.6;}}
#endif`);
  }; m.customProgramCacheKey = () => 'feras_b2' + (d.recorte ? 1 : 0); return m;
}

// ---------- carregamento ----------
const cache = new Map; let gl;
export function carregarModelo(id) {
  if (!cache.has(id)) cache.set(id, (async () => {
    gl ||= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); const [g, meta] = await Promise.all([gl.loadAsync(BASE + id + '.glb'), fetch(BASE + id + '.json').then(r => r.json())]), ms = []; g.scene.traverse(o => { if (o.isSkinnedMesh) ms.push(o); });
    ms.sort((a, b) => b.geometry.index.count - a.geometry.index.count); const mt = ms[0].material, inv = ms[0].skeleton.boneInverses, nomes = ms[0].skeleton.bones.map(b => b.name), geo = ms.map(o => { const x = o.geometry; x.setAttribute('aCor', x.getAttribute('color')); x.deleteAttribute('color'); return x; });
    if (nomes.some((n, i) => n !== THREE.PropertyBinding.sanitizeNodeName(meta.ossos[i][0]))) throw Error('ossos fora de ordem em ' + id);
    const r = meta.ossos[0][2], e = inv[0].elements, tx = { cor: mt.map, normal: mt.normalMap, orm: mt.roughnessMap }; for (const t of Object.values(tx)) t.anisotropy = 4;
    return { id, meta, inv, geo, tx, dec: new THREE.Vector4(e[12] + r[0], e[13] + r[1], e[14] + r[2], e[0]) };
  })()); return cache.get(id);
}
const prontos = new Map;
export async function carregar(ids) { await Promise.all(ids.map(async i => prontos.set(i, await carregarModelo(i)))); }

// ---------- criatura ----------
export class Monstro {
  static DEF = {}; static carregar = carregar;
  constructor(id, { q, escala = 1, seed = 1, estagio } = {}) {
    const def = Monstro.DEF[id]; estagio ??= def.estagioPadrao || 0; const md = prontos.get(def.modelo || id); if (!md) throw Error('carregue antes: ' + id);
    Object.assign(this, { id, def, md, q, seed, g: new THREE.Group, tipo: def.tipo, nome: def.nome }); this.g.name = 'fera_' + id; let s = (seed * 2654435761) >>> 0 || 1; this.rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    const O = md.meta.ossos, n = O.length; this.n = n; this.ix = {}; O.forEach((o, i) => this.ix[o[0]] = i); this.pai = O.map(o => o[1] ? this.ix[o[1]] : -1); this.rp = O.map(o => new V3(...o[2])); this.off = O.map((o, i) => this.pai[i] < 0 ? this.rp[i].clone() : this.rp[i].clone().sub(this.rp[this.pai[i]]));
    this.lq = O.map(() => new Q4); this.mq = O.map(() => new Q4); this.mp = O.map(() => new V3); this.ls = new Float32Array(n).fill(1); this.fixo = new Uint8Array(n);
    this.b = O.map(o => { const b = new THREE.Bone; b.name = o[0]; return b; }); O.forEach((o, i) => (this.pai[i] < 0 ? this.g : this.b[this.pai[i]]).add(this.b[i])); this.esq = new THREE.Skeleton(this.b, md.inv);
    this.mat = material(id, md.tx, def, md.dec); this.u = this.mat.userData.u; this.malhas = md.geo.map((x, i) => { const m = new THREE.SkinnedMesh(x, this.mat); m.bindMode = 'detached'; m.bind(this.esq, new THREE.Matrix4); m.castShadow = m.receiveShadow = true; m.visible = !i; const R = md.meta.alcance || md.meta.altura * 3; m.boundingSphere = new THREE.Sphere(new V3(0, md.meta.altura * .5, 0), R); this.g.add(m); return m; });
    // 'attached' normal: o esqueleto está dentro de g
    for (const m of this.malhas) m.bindMode = 'attached';
    const no = (osso, p) => { const o = new THREE.Object3D, i = this.ix[osso]; o.position.set(...p).sub(this.rp[i]); this.b[i].add(o); return o; };
    this.boca = no(def.ossoBoca || 'cabeca', md.meta.boca || [0, 0, 0]); this.sela = def.sela ? no(def.sela[0], def.sela[1]) : null;
    this.P = new Float32Array(NC); this.Pa = new Float32Array(NC); this.t = this.rnd() * 50; this.vel = new V3; this.v = 0; this.giro = 0; this.fase = this.rnd(); this.alt = 0; this.altV = 0; this.pit = 0; this.rol = 0; this.acel = 0; this.olh = { y: 0, x: 0, ay: 0, ax: 0, t: 0 }; this.imp = { y: 0, vy: 0, x: 0, vx: 0, z: 0, vz: 0 }; this.furia = 0; this.furiaAlvo = 0; this.voo = 0; this.tm = -1; this.pisca = 2 + this.rnd() * 3; this.ryA = null; this.dan = 0; this.atq = null; this.nivel = 0; this.batida = 0;
    this.pernas = (def.pernas || []).map((L, i) => this._perna(L, i)); this.cauda = this._cadeia(def.cauda); this.pesc = (def.pescoco || []).map(x => this.ix[x]); this.cab = this.ix[def.cabeca || 'cabeca']; this.col = (def.coluna || []).map(x => this.ix[x]);
    this.ataques = Object.entries(def.ataques).map(([nome, a]) => ({ nome, alcance: a.alcance, arco: a.arco > 7 ? a.arco * Math.PI / 180 : a.arco, tempo: a.tempo, dano: a.dano, tipo: a.tipo, dur: a.dur, ar: !!a.ar, avanco: a.avanco || 0 })); this.estagio(estagio, escala); if (def.iniciar) def.iniciar(this);
  }
  estagio(n, escala = this.escBase || 1) { // evolução: tamanho, tom, brasa, tamanho de chifres e espinhos
    this.escBase = escala; const E = this.def.estagios, e = E ? E[lim(n, 0, E.length - 1)] : {}; this.nEst = n; this.est = e; this.esc = escala * (e.escala || 1) * (this.def.escala || 1); this.g.scale.setScalar(this.esc); this.raio = this.md.meta.raio * this.esc; this.altura = this.md.meta.altura * this.esc; this.u.uTom.value.set(e.tom || '#ffffff'); if (e.brasa) { this.u.uB1.value.set(e.brasa[0]); this.u.uB2.value.set(e.brasa[1]); } this.brBase = e.brilho ?? 1; this.escOsso = Object.entries(e.ossos || {}).map(([k, x]) => [this.ix[k], x]).filter(x => x[0] !== undefined); this.nomeEstagio = e.nome || this.nome; for (const L of this.pernas) L.ini = 0; return this;
  }
  _perna(L, i) {
    const [a, b, c] = L.ossos.map(x => this.ix[x]), d = L.dedos ? this.ix[L.dedos] : -1, A = this.rp[a], B = this.rp[b], C = this.rp[c], ab = B.clone().sub(A), bc = C.clone().sub(B), ac = C.clone().sub(A), n = ab.clone().cross(ac); if (n.length() < 1e-4 * ab.length() * ac.length() || L.polo) { n.copy(ab).cross(new V3(...(L.polo || [0, 0, 1]))).multiplyScalar(-1); } n.normalize();
    const pe = new V3(...(L.pe || [C.x, 0, C.z])); return { ...L, i, a, b, c, d, l1: ab.length(), l2: bc.length(), ac, n, al: ab.angleTo(ac), ga: ac.angleTo(bc), casa: pe, sub: C.clone().sub(pe), mundo: new V3, de: new V3, para: new V3, alvo: new V3, voo: false, s: 0, ini: 0, dur: .3, off: L.fase || 0, chao: 0, rola: 0, ordem: i };
  }
  _cadeia(c) { return c ? { o: c.map(x => this.ix[x]), y: new Float32Array(c.length), x: new Float32Array(c.length), vy: new Float32Array(c.length), vx: new Float32Array(c.length) } : null; }
  atacar(nome, { aoAcertar, vel = 1 } = {}) {
    if (this.tm >= 0) return null; const a = this.def.ataques[nome] || this.def.ataques[nome = Object.keys(this.def.ataques)[0]]; if (this.atq && this.atq.t < this.atq.a.dur * .8 && !this.atq.a.fraco) return null; a.tr ||= trilha(a.chaves); a.golpes ||= [a.tempo];
    this.atq = { nome, a, t: 0, vel, cb: aoAcertar, prox: 0, info: this.ataques.find(x => x.nome === nome) }; return this.atq.info;
  }
  efeito(n, k = 1) { if (n === 'dano') { this.dan = Math.max(this.dan, k); } else if (n === 'dissolver') this.u.uDis.value = k; else if (n === 'invisivel') this.u.uInv.value = k; else if (n === 'furia') this.furiaAlvo = k; else if (n === 'molhado') this.u.uMolhado.value = k; }
  lod(n) { this.nivel = n; this.malhas[0].visible = n === 0; if (this.malhas[1]) this.malhas[1].visible = n === 1; else if (n === 1) this.malhas[0].visible = true; if (this.extras) for (const e of this.extras) if (n > 1) e.visible = false; }
  dispose() { this.mat.dispose(); this.esq.dispose(); this.g.removeFromParent(); this.extras?.forEach(e => { e.geometry.dispose(); e.material.dispose(); }); }

  mundoDe(p, o) { const c = this.cr, s = this.sr, e = this.esc, g = this.g.position; return o.set(g.x + (p.x * c + p.z * s) * e, g.y + p.y * e, g.z + (p.z * c - p.x * s) * e); }
  localDe(p, o) { const c = this.cr, s = this.sr, e = 1 / this.esc, g = this.g.position, x = p.x - g.x, z = p.z - g.z; return o.set((x * c - z * s) * e, (p.y - g.y) * e, (z * c + x * s) * e); }

  // ---------- quadro ----------
  atualizar(dt, o = {}) {
    dt = Math.min(dt, .066); if (this.nivel > 1 && !this.def.sempre) { return; } const g = this.g, P = this.P, D = this.def, M = D.marcha || {}; this.t += dt; this.ry = g.rotation.y; this.cr = Math.cos(this.ry); this.sr = Math.sin(this.ry); const chao = this.chao = o.chao || (() => 0);
    if (this.ryA === null) this.ryA = this.ry; const dr = volta(this.ry - this.ryA); this.ryA = this.ry; this.giro = amort(this.giro, o.giro ?? dr / Math.max(dt, .001), 8, dt); this.dr = dr;
    if (typeof o.vel === 'number') this.vel.set(this.sr * o.vel, 0, this.cr * o.vel); else if (o.vel) this.vel.copy(o.vel); else this.vel.set(0, 0, 0);
    const vf = this.vel.x * this.sr + this.vel.z * this.cr; this.acel = amort(this.acel, (vf - this.v) / Math.max(dt, .001), 6, dt); this.v = vf; const v = this.v / this.esc, av = Math.hypot(this.vel.x, this.vel.z) / this.esc; this.vn = v; this.av = av;
    if (o.dano) { const k = typeof o.dano === 'number' ? o.dano : 1; this.dan = Math.max(this.dan, k); this.imp.vx -= 3.2 * k; this.imp.vy += (this.rnd() - .5) * 5 * k; this.imp.vz += (this.rnd() - .5) * 4 * k; }
    if (o.furia !== undefined) this.furiaAlvo = +o.furia; if (typeof o.ataque === 'string' && o.ataque !== this.atq?.nome) this.atacar(o.ataque, { aoAcertar: o.aoAcertar }); this.furia = amort(this.furia, this.furiaAlvo, 2, dt); this.voo = amort(this.voo, o.voando ? 1 : 0, o.voando ? 5 : 3.5, dt); this.dan = Math.max(0, this.dan - dt * 3.2);
    if (o.morto && this.tm < 0) { this.tm = 0; this.atq = null; } else if (!o.morto && this.tm >= 0) { this.tm = -1; for (const L of this.pernas) L.ini = 0; } if (this.tm >= 0) this.tm += dt; const vivo = this.tm < 0 ? 1 : 0;
    for (const k of ['x', 'y', 'z']) { const I = this.imp; I['v' + k] += (-I[k] * 90 - I['v' + k] * 11) * dt; I[k] += I['v' + k] * dt; }
    // ----- pose: base + fúria + ataque + morte
    P.fill(0); D.base && amostraFixa(D.base, P, 1); if (this.voo > .01) D.voo && amostraFixa(D.voo, P, this.voo); if (this.furia > .01) D.furia && amostraFixa(D.furia, P, this.furia);
    const A = this.atq; if (A) { A.t += dt * A.vel; amostra(A.a.tr, A.t, P, 1); while (A.prox < A.a.golpes.length && A.t >= A.a.golpes[A.prox]) { A.prox++; A.cb?.(A.info, A.prox); A.a.fx?.(this, A.prox); } if (A.t >= A.a.dur) this.atq = null; }
    if (!vivo) { D.morte.tr ||= trilha(D.morte.chaves); amostra(D.morte.tr, this.tm, P, 1); }
    // respiração, batimento da brasa, pálpebra
    const rs = (D.ritmo || .28) * (1 + av * .35 + this.furia * .8), rb = Math.sin(this.respF = (this.respF || 0) + dt * rs * 6.283); this.resp = rb * vivo; this.u.uResp.value = (rb * .5 + .5) * (D.respK || .012) * vivo * (1 + Math.min(1, av * .3)); this.pisca -= dt; if (this.pisca < -.16) this.pisca = 1.5 + this.rnd() * 5; const pk = this.pisca < 0 ? Math.sin(-this.pisca / .16 * Math.PI) : 0; P[CI.pal] = Math.max(P[CI.pal], pk * vivo, this.dan * .8);
    this.u.uBrilho.value = (this.brBase * (.85 + .15 * rb + this.furia * .9) + P[CI.brasa]) * (vivo || Math.max(0, 1 - this.tm / 2.5)); this.u.uDano.value = this.dan * .9; this.u.uVib.value = P[CI.vib];
    for (let i = 0; i < this.n; i++) { this.lq[i].identity(); this.fixo[i] = 0; this.ls[i] = 1; } for (const [i, k] of this.escOsso) this.ls[i] = k;
    this.passo(dt, av, vivo); this.corpo(dt, v, av, vivo); D.antes?.(this, dt, o); this.pescoco(dt, o, vivo); this._cauda(dt, av, vivo); D.asa && this._asas(dt, v, av); this.fk(); this.chaoCauda(); this.ik(); this.gravar(); D.depois?.(this, dt, o);
  }
  gira(i, x, y, z) { if (i !== undefined && i >= 0) this.lq[i].multiply(_q.setFromEuler(_E.set(x, y, z))); }
  corpo(dt, v, av, vivo) {
    const P = this.P, D = this.def, M = D.marcha || {}, R = 0, f = this.fase * 6.283, e = 1 / this.esc, k = Math.min(1, av / (M.trote || 2)), co = this.correndo || 0;
    // chão médio sob as patas: altura, inclinação e rolagem
    let h = 0, hf = 0, nf = 0, ht = 0, nt = 0, he = 0, hd = 0, ne = 0, nd = 0, zf = 0, zt = 0, xe = 0; const g = this.g.position; for (const L of this.pernas) { const y = (L.chao - g.y) * e; h += y; if (L.casa.z > 0) { hf += y; nf++; zf += L.casa.z; } else { ht += y; nt++; zt += L.casa.z; } if (L.casa.x > 0) { he += y; ne++; xe += L.casa.x; } else { hd += y; nd++; } }
    const nL = this.pernas.length || 1, vo = 1 - this.voo; h = h / nL * vo; const ip = nf && nt ? -Math.atan2(hf / nf - ht / nt, zf / nf - zt / nt) * vo : 0, ir = ne && nd ? Math.atan2(he / ne - hd / nd, 2 * xe / ne) * vo : 0;
    this.altV += ((h - this.alt) * 160 - this.altV * 22) * dt; this.alt += this.altV * dt; this.pit = amort(this.pit, ip * (M.inclina ?? .9) + lim(-this.acel * .012, -.09, .09) * vivo, 7, dt); this.rol = amort(this.rol, ir * .7 + lim(-this.giro * av * .035, -.22, .22) * vo * vivo, 6, dt);
    const bob = (M.bob || .02) * k * vo, bx = Math.sin(f * 2 + 1.1) * bob, gal = co * (M.galope || 0) * vo;
    this.raizP ||= new V3; this.raizP.copy(this.rp[0]); this.raizP.x += P[CI.x] + Math.sin(f) * (M.gingado || .01) * k * vo; this.raizP.y += this.alt + P[CI.y] + bx + Math.sin(f) * gal * .28 + this.resp * (D.respY || .004) + this.imp.y * .02 - (1 - k) * (M.abaixa || 0); this.raizP.z += P[CI.z] - this.imp.x * -.05;
    this.gira(0, this.pit + P[CI.cx] + Math.cos(f) * gal * .22 + this.imp.x * .12, P[CI.cy] + Math.sin(f) * (M.torce || 0) * k, this.rol + P[CI.cz] + this.imp.z * .12 + Math.sin(f) * (M.rola || .02) * k * vo);
    const nC = this.col.length, on = (M.onda || 0) * k * vo, vir = lim(this.giro * .16, -.4, .4) * vivo; for (let i = 0; i < nC; i++) this.gira(this.col[i], (P[CI.col] - Math.cos(f) * gal * .35) / nC + this.resp * .006, (P[CI.colY] + vir) / nC + Math.sin(f - i * .9) * on - Math.sin(f) * (M.torce || 0) * k * (i ? 0 : 1), -Math.sin(f) * (M.rola || .02) * k * vo / nC);
  }
  pescoco(dt, o, vivo) {
    const P = this.P, D = this.def, O = this.olh, n = this.pesc.length; O.t -= dt; let ay, ax;
    if (o.olhar && vivo) { this.localDe(o.olhar, _a); const c = this.mp[this.cab]; ay = Math.atan2(_a.x - c.x, _a.z - (this.rp[this.pesc[0] ?? this.cab].z)); ax = -Math.atan2(_a.y - c.y, Math.max(.3, Math.hypot(_a.x - c.x, _a.z - c.z))); if (Math.abs(ay) > 2.4) ay = 0; }
    else { if (O.t < 0) { O.t = .8 + this.rnd() * 3.4; O.ay = (this.rnd() - .5) * 1.1 * vivo; O.ax = (this.rnd() - .55) * .35 * vivo; } ay = O.ay * (this.av > 1 ? .25 : 1) + this.giro * .22 * vivo; ax = O.ax; }
    const Ly = D.giroCab || 1.1; O.y = amort(O.y, lim(ay, -Ly, Ly), o.olhar ? 7 : 3.5, dt); O.x = amort(O.x, lim(ax, -.7, .6), o.olhar ? 7 : 3.5, dt); const f = this.fase * 6.283, k = Math.min(1, this.av / 2), est = -(this.pit * .75) - Math.sin(f * 2 + .4) * .018 * k, livre = this.atq ? .45 : 1, pn = n ? .62 : 0;
    for (let i = 0; i < n; i++) this.gira(this.pesc[i], (P[CI.px] + (O.x * pn + est * .5) * livre) / n + this.resp * .008, (P[CI.py] + O.y * pn * livre + this.imp.y * .25) / n - Math.sin(f - 1.6) * (D.marcha?.onda || 0) * k * .7, 0);
    this.gira(this.cab, P[CI.hx] + (O.x * (1 - pn) + est * .5) * livre + this.imp.x * -.1, P[CI.hy] + O.y * (1 - pn) * livre + this.imp.y * .2, P[CI.hz] - O.y * .12);
    const bo = Math.max(0, P[CI.boca] + this.furia * .05 + (this.resp * .5 + .5) * .03 * (1 + Math.min(this.av * .4, 1))); this.boc = amort(this.boc ?? bo, bo, 30, dt); D.mandibula !== 0 && this.gira(this.ix.mandibula, this.boc - (D.fechada || .2), 0, 0); const lg = D.lingua; if (lg) for (let i = 0; i < lg.length; i++) this.gira(this.ix[lg[i]], -.05 * Math.sin(this.t * 2.3 + i) - this.boc * .22 + P[CI.ling] * .1, Math.sin(this.t * 1.7 + i * .8) * .05, 0);
    const pl = P[CI.pal], gp = D.palpebra || 1.45; for (const s of ['_e', '_d']) { const i = this.ix['palpebra' + s]; if (i !== undefined) this.gira(i, pl * gp, 0, 0); } if (D.espinhos) for (const [nm, r, e] of D.espinhos) { const i = this.ix[nm]; this.gira(i, r * (P[CI.esp] + this.furia * .6), 0, 0); this.ls[i] *= 1 + e * (P[CI.esp] + this.furia * .4); }
  }
  _cauda(dt, av, vivo) {
    const C = this.cauda; if (!C) return; const P = this.P, D = this.def, K = D.caudaK || {}, n = C.o.length, f = this.fase * 6.283, k = Math.min(1, av / 2), rig = K.rig || 38, am = K.am || 7, ond = K.onda ?? .10, sub = dt / 2;
    for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) { const w = (i + 1) / n, alvoY = P[CI.ky] / n * (1 + w) + Math.sin(f - 1.2 - i * (K.fase || .62)) * ond * k * (.5 + w) + Math.sin(this.t * (K.lento || .9) - i * .55) * (K.ocio ?? .05) * (1 - k * .7) * vivo * (.4 + w) - lim(this.giro * .10, -.25, .25) / n * 3, alvoX = P[CI.kx] / n + (K.cai || 0) / n + Math.sin(this.t * .7 - i * .5) * .012 * vivo; C.vy[i] += ((alvoY - C.y[i]) * rig * (1.2 - w * .5) - C.vy[i] * am) * sub; C.vx[i] += ((alvoX - C.x[i]) * rig * 1.3 - C.vx[i] * am * 1.2) * sub; C.y[i] = lim(C.y[i] + C.vy[i] * sub - this.dr * .5 * (K.arr ?? .7) / n * (.4 + w), -.8, .8); C.x[i] += C.vx[i] * sub; }
    for (let i = 0; i < n; i++) this.gira(C.o[i], C.x[i], C.y[i], 0);
  }
  chaoCauda() { // a cauda encosta no chão em vez de atravessar
    const C = this.cauda, K = this.def.caudaK || {}; if (!C || K.semChao || this.voo > .5) return; const n = C.o.length, e = 1 / this.esc, gy = this.g.position.y;
    for (let i = 0; i < n - 1; i++) { const a = C.o[i], b = C.o[i + 1], pa = this.mp[a]; _a.copy(this.off[b]).applyQuaternion(this.mq[a]).add(pa); this.mundoDe(_a, _b); const r = mix(K.r0 || .1, K.r1 || .02, (i + 1) / (n - 1)), y = (this.chao(_b.x, _b.z) - gy) * e + r; if (_a.y < y) { const L = this.off[b].length(), s0 = lim((_a.y - pa.y) / L, -1, 1), s1 = lim((y - pa.y) / L, -1, 1), hz = Math.hypot(_a.x - pa.x, _a.z - pa.z) || 1; _q.setFromAxisAngle(_c.set((_a.z - pa.z) / hz, 0, -(_a.x - pa.x) / hz), -(Math.asin(s1) - Math.asin(s0))); this.mq[a].premultiply(_q); this.loc(a); this.fk(i + 1 < n ? b : 0); } }
  }
  loc(i) { const p = this.pai[i]; if (p < 0) this.lq[i].copy(this.mq[i]); else this.lq[i].copy(this.mq[p]).conjugate().multiply(this.mq[i]); }
  fk(de = 0) { // ossos estão em ordem pai antes de filho
    for (let i = de; i < this.n; i++) { const p = this.pai[i]; if (p < 0) { this.mq[i].copy(this.lq[i]); this.mp[i].copy(i === 0 ? this.raizP : this.rp[i]); } else { this.mq[i].copy(this.mq[p]).multiply(this.lq[i]); this.mp[i].copy(this.off[i]).multiplyScalar(this.ls[p]).applyQuaternion(this.mq[p]).add(this.mp[p]); } }
  }
  // ---------- patas ----------
  passo(dt, av, vivo) {
    const M = this.def.marcha || {}, Ls = this.pernas; if (!Ls.length) return; const chao = this.chao, e = this.esc, co = this.correndo = amort(this.correndo || 0, M.corre && av > M.corre ? 1 : 0, 4, dt), giroV = Math.abs(this.giro) * (M.raioGiro || .4), vt = av + giroV * .6, mov = vt > .06 && vivo && this.voo < .5, pas = (M.passo || .8) * (1 + Math.min(2.2, av * (M.alonga || .22))), duty = lim((M.apoio || .68) - av * .03, .36, .85), fr = mov ? Math.max(vt / pas, M.fmin || .35) : 0; this.fase = (this.fase + fr * dt) % 1; const durV = mov ? (1 - duty) / fr : .28;
    let noAr = 0; for (const L of Ls) if (L.voo) noAr++;
    for (const L of Ls) {
      this.mundoDe(L.casa, _a); const cy = chao(_a.x, _a.z); if (!L.ini) { L.ini = 1; L.mundo.set(_a.x, cy, _a.z); L.voo = false; L.chao = cy; L.phA = 0; }
      const off = mix(L.fase, L.corre ?? L.fase, co), ph = (this.fase + off) % 1; _b.copy(_a); const dif = Math.hypot(L.mundo.x - _a.x, L.mundo.z - _a.z) / e;
      if (!L.voo && this.voo < .5 && vivo) { const sai = mov && ph >= duty && (L.phA < duty || L.phA > ph), erro = dif > (M.folga || .16) * (mov ? 3.4 : 1) && noAr < Ls.length / 2 - (mov ? 0 : 1); if (sai || erro) { L.voo = true; L.s = 0; L.de.copy(L.mundo); L.dur = lim(sai ? durV : .26, .1, .55); noAr++; } } L.phA = ph;
      if (L.voo) {
        L.s = Math.min(1, L.s + dt / L.dur); const apo = mov ? duty / Math.max(fr, .01) * .5 : 0, rest = (1 - L.s) * L.dur + apo; const w = this.giro * rest, cx = _a.x - this.g.position.x, cz = _a.z - this.g.position.z; L.para.set(_a.x + this.vel.x * apo + cz * lim(w, -.6, .6) * .7, 0, _a.z + this.vel.z * apo - cx * lim(w, -.6, .6) * .7); L.para.y = chao(L.para.x, L.para.z);
        const s = L.s, h = s * s * (3 - 2 * s), hh = (M.levanta || .14) * e * (1 + Math.min(1.2, av * .12)); L.mundo.lerpVectors(L.de, L.para, h); L.mundo.y = mix(L.de.y, L.para.y, h) + Math.sin(Math.PI * Math.pow(s, .8)) * hh + Math.max(0, chao(L.mundo.x, L.mundo.z) - mix(L.de.y, L.para.y, h)); L.rola = Math.sin(Math.PI * Math.min(1, s * 1.5)) * (M.rolaPe || .7) * (1 - s) - Math.max(0, s - .7) * .5; if (L.s >= 1) { L.voo = false; L.mundo.copy(L.para); L.chao = L.para.y; if (av > .5) { this.altV -= (M.impacto || .12) * Math.min(1.5, av * .3); } this.aoPisar?.(L.mundo, Math.min(1, .3 + av * .1), L.i); } L.chao = mix(L.chao, L.para.y, s);
      } else { L.mundo.y = L.chao = chao(L.mundo.x, L.mundo.z); const fim = mov ? suave(duty - .22, duty, ph) : 0; L.rola = amort(L.rola, fim * .45 * (M.rolaPe ?? .7), 18, dt); if (dif > (M.folga || .16) * 9) L.ini = 0; }
    }
  }
  ik() {
    const P = this.P, sol = lim(P[CI.solta] + this.voo, 0, 1); const e = 1 / this.esc;
    for (const L of this.pernas) {
      const k = P0 + L.i * 3, { a, b, c, d } = L, pp = this.pai[a]; const A = this.mp[a]; this.localDe(L.mundo, _a); if (L.i < 8) { _a.x += P[k]; _a.y += P[k + 1]; _a.z += P[k + 2]; }
      // pé solto acompanha o corpo (voo, morte)
      _b.copy(L.casa); const qp = this.mq[pp]; if (sol > 0) { const tk = L.solto; _c.copy(L.casa).add(L.sub).sub(this.rp[pp]); if (tk) { _c.x += tk[0] * Math.sign(L.casa.x) * sol; _c.y += tk[1] * sol; _c.z += tk[2] * sol; } _c.applyQuaternion(qp).add(this.mp[pp]); }
      const rola = L.rola * (L.voo ? 1 : 1) * (1 - sol); _q.setFromAxisAngle(EX, rola); _d.copy(L.sub).applyQuaternion(_q); _a.add(_d); if (sol > 0) _a.lerp(_c, sol); const T = _a; if (sol > .02 && this.voo < .5) { this.mundoDe(T, _b); const gy = (this.chao(_b.x, _b.z) - this.g.position.y) * e + Math.min(L.sub.y, .1); if (T.y < gy) T.y = gy; }
      _e.copy(T).sub(A); let D = _e.length(); const mx = (L.l1 + L.l2) * .999, mn = Math.abs(L.l1 - L.l2) * 1.02 + .001; if (D > mx) { _e.multiplyScalar(mx / D); D = mx; } if (D < mn) { D = mn; } const al = Math.acos(lim((L.l1 * L.l1 + D * D - L.l2 * L.l2) / (2 * L.l1 * D), -1, 1)), ga = Math.acos(lim((L.l2 * L.l2 + D * D - L.l1 * L.l1) / (2 * L.l2 * D), -1, 1));
      // coxa giratória (aracnídeos): o plano da perna aponta para o pé
      _b.copy(L.ac).applyQuaternion(qp); _s.setFromUnitVectors(_b.normalize(), _c.copy(_e).normalize()); if (L.plano) { const y0 = Math.atan2(L.ac.x, L.ac.z), qi = _u.copy(qp).conjugate(); _d.copy(_e).applyQuaternion(qi); const y1 = Math.atan2(_d.x, _d.z); _r.setFromAxisAngle(EY, volta(y1 - y0)); _r.premultiply(qp); _b.copy(L.ac).applyQuaternion(_r).normalize(); _s.setFromUnitVectors(_b, _c).multiply(_r); } else _s.multiply(qp);
      _n.copy(L.n).applyQuaternion(_s); this.mq[a].setFromAxisAngle(_n, -(al - L.al)).multiply(_s); this.mq[b].setFromAxisAngle(_n, ga - L.ga).multiply(_s); this.loc(a); this.mp[b].copy(this.off[b]).applyQuaternion(this.mq[a]).add(A); this.loc(b); this.mp[c].copy(this.off[c]).applyQuaternion(this.mq[b]).add(this.mp[b]);
      if (L.peSolto) { this.lq[c].identity(); this.mq[c].copy(this.mq[b]); } else { _r.setFromAxisAngle(EX, rola + (L.voo ? 0 : 0)); const yw = (L.abrePe || 0) * 0; _E.set(this.pit * .9, yw, this.rol * .6); _u.setFromEuler(_E); _u.multiply(_r); if (sol > 0) { _r.setFromAxisAngle(EX, (L.peVoo ?? .9)); _r.premultiply(this.mq[b]); _u.slerp(_r, sol * .8); } const ga_ = P[CI.garra]; this.mq[c].copy(_u); this.loc(c); if (d >= 0) { this.lq[d].setFromAxisAngle(EX, -Math.max(0, rola) * .8 * (1 - sol) + sol * .5); } }
      this.fk(Math.min(b, c) + 1 > 0 ? c + 1 : 0);
    }
  }
  _asas(dt, v, av) {
    const D = this.def.asa, P = this.P, vo = this.voo, ab = lim(vo + P[CI.asa], 0, 1.15), sub = Math.max(0, this.vel.y || 0) / this.esc, plan = vo * suave(4, 9, av) * suave(.5, -1, this.vel.y / this.esc) * (.5 + .5 * Math.sin(this.t * .43)); this.batida += dt * (D.freq || 1) * (1 + sub * .08) * mix(1, .25, plan) * 6.283; const f = this.batida, amp = vo * mix(1, .16, plan), b1 = Math.sin(f) + .25 * Math.sin(2 * f), sob = Math.max(0, Math.cos(f)); this.batK = Math.cos(f) * amp; if (vo > .3) this.raizP.y -= Math.sin(f - .5) * amp * (D.sobe || .08);
    if (!D.prep) { D.prep = []; const Z = new V3, bas = (d, n) => { const y = new V3(...n), z = new V3(...d).normalize(); Z.crossVectors(y, z).normalize(); return new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Z.clone(), new V3().crossVectors(z, Z), z)); };
      for (const [nome, ate, dir, nor, bat, atraso, fecha] of D.ossos) { const i = this.ix[nome + '_e'], r = this.rp[this.ix[ate + '_e']].clone().sub(this.rp[this.ix[(ate === nome ? nome.replace(/b$/, 'a') : nome) + '_e']]), ql = bas(dir, nor || [1, .25, 0]).multiply(bas([r.x, r.y, r.z], [0, 1, 0]).conjugate()); D.prep.push({ nome, bat, atraso, fecha, qm: ql, pai: (() => { for (let p = this.pai[i]; p >= 0; p = this.pai[p]) { const x = D.prep.find(x => this.ix[x.nome + '_e'] === p); if (x) return x; } })() }); } for (const x of D.prep) x.ql = x.pai ? x.pai.qm.clone().conjugate().multiply(x.qm) : x.qm.clone(); }
    for (const s of [1, -1]) for (const w of D.prep) { const i = this.ix[w.nome + (s > 0 ? '_e' : '_d')]; if (i === undefined) continue; const at = w.atraso || 0, fl = Math.sin(f - at) + .25 * Math.sin(2 * (f - at)); _q.copy(w.ql); if (s < 0) { _q.y *= -1; _q.z *= -1; } _r.identity(); this.lq[i].copy(_q).slerp(_r, w.fecha ? suave(0, 1, ab) : suave(0, .9, ab));
      const an = (fl * amp + P[CI.ab]) * (w.bat || 0) + (w.bat && !w.pai ? (D.diedro || 0) * vo : 0), fo = sob * (w.fecha || 0) * amp; this.lq[i].premultiply(_r.setFromEuler(_E.set((w.bat ? P[CI.at] * .5 - Math.cos(f) * amp * .16 : 0) * (w.pai ? .4 : 1), s * fo, s * an, 'YXZ'))); if (!w.bat) this.lq[i].multiply(_r.setFromAxisAngle(EZ, s * Math.sin(this.t * 1.7 + i) * .012)); }
    _E.order = 'YXZ';
  }
  gravar() { for (let i = 0; i < this.n; i++) { const b = this.b[i], p = this.pai[i]; b.quaternion.copy(this.lq[i]); if (p < 0) b.position.copy(i ? this.rp[i] : this.raizP); else b.position.copy(this.off[i]); if (this.ls[i] !== 1 || b.scale.x !== 1) b.scale.setScalar(this.ls[i]); } }
}
const fixas = new WeakMap; function amostraFixa(o, P, w) { let a = fixas.get(o); if (!a) fixas.set(o, a = Object.entries(o).map(([k, v]) => { if (!(k in CI)) throw Error('canal ' + k); return [CI[k], v]; })); for (const [i, v] of a) P[i] += v * w; }
export { CI, lim, mix, suave, amort, volta };
export const relogio = dt => { COMUM.uTempo.value += dt; };
