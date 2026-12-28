// Pelo dos povos: material com paleta (base, marca, claro, pele, boca) + camadas de fios instanciadas (uma chamada só) e malhas rígidas em ossos.
import * as THREE from 'three';
import { gz } from './corpo.js';
const BASE = new URL('../../assets/povos/', import.meta.url).href, TA = { float32: Float32Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array, int8: Int8Array };
export const suav = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const PC = new Map(); export function peca(id) { if (!PC.has(id)) PC.set(id, gz(BASE + id + '.peca.gz').then(b => { const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, r = { ...h.extra }; for (const k in h.blocos) { const [a, c, t] = h.blocos[k]; r[k] = new TA[t](b, o + a, c); } return r; })); return PC.get(id); }
const TX = new Map(); export function textura(id) { if (!TX.has(id)) TX.set(id, new THREE.TextureLoader().loadAsync(BASE + id + '.webp').then(t => { t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; t.flipY = true; return t; })); return TX.get(id); }
let FIO; // R altura do fio, G cor sorteada, B mancha larga
export function texFios() {
  if (FIO) return FIO; const N = 256, C = 44, d = new Uint8Array(N * N * 4); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, cx = [], cy = [], al = [], co = []; for (let i = 0; i < C * C; i++) { cx.push(r()); cy.push(r()); al.push(.35 + .65 * r()); co.push(r()); }
  const G = [...Array(64)].map(r); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * C, v = y / N * C, iu = u | 0, iv = v | 0; let m = 0, c = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const k = ((iv + j + C) % C) * C + (iu + i + C) % C, a = u - iu - i - cx[k], b = v - iv - j - cy[k], h = al[k] * (1 - Math.sqrt(a * a + b * b) * 1.25); if (h > m) { m = h; c = co[k]; } } const p = x / N * 8, q = y / N * 8, ip = p | 0, iq = q | 0, f = p - ip, g = q - iq, w = (a, b) => G[(b % 8) * 8 + a % 8], z = (w(ip, iq) * (1 - f) + w(ip + 1, iq) * f) * (1 - g) + (w(ip, iq + 1) * (1 - f) + w(ip + 1, iq + 1) * f) * g; d.set([m * 255, c * 255, z * 255, 255], (y * N + x) * 4); }
  FIO = new THREE.DataTexture(d, N, N); FIO.wrapS = FIO.wrapT = THREE.RepeatWrapping; FIO.magFilter = THREE.LinearFilter; FIO.minFilter = THREE.LinearMipmapLinearFilter; FIO.generateMipmaps = true; FIO.anisotropy = 4; FIO.needsUpdate = true; return FIO;
}
/* op: {paleta:{base,marca,claro,pele,boca} (Color), masc, normal (texturas) | sem masc usa atributo aMasc, dens fios por uv, comp (fator do comprimento), fio: camadas?, escama} */
export function materialPelo(op) {
  const u = op.u ||= { tMasc: { value: op.masc || null }, tFio: { value: texFios() }, uDens: { value: op.dens || 20 }, uComp: { value: op.comp ?? 1 }, uVento: { value: new THREE.Vector3() }, uRalo: { value: op.ralo || 0 }, ...Object.fromEntries(['base', 'marca', 'claro', 'pele', 'boca'].map(k => ['c_' + k, { value: op.paleta[k] }])) };
  const faz = casca => { const m = new THREE.MeshStandardMaterial({ roughness: .78, normalMap: op.normal || null }); if (op.lados) m.side = 2; m.userData.u = u; m.defines = { USE_UV: '' }; const T = !!op.masc, Q = !!op.normal; m.customProgramCacheKey = () => 'pelo3' + casca + T + Q; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aPelo; ${T ? '' : 'attribute vec3 aMasc;'} ${casca ? 'attribute float aCam;' : ''} uniform float uComp; uniform vec3 uVento; varying vec3 vMascA; varying float vCam,vL,vBo;`).replace('#include <begin_vertex>', `#include <begin_vertex>
 float L=max(aPelo.w,0.)*.04*uComp; vBo=step(aPelo.w,-.5); vL=L; vMascA=${T ? 'vec3(0.)' : 'aMasc'}; ${casca ? 'vCam=aCam; transformed+=normal*(L*aCam*.62+.0006)+(aPelo.xyz*.85+uVento)*L*aCam*aCam;' : 'vCam=0.; transformed+=normal*' + (T ? '0.' : '.0008') + ';'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tMasc,tFio; uniform vec3 c_base,c_marca,c_claro,c_pele,c_boca; uniform float uDens,uRalo; varying vec3 vMascA; varying float vCam,vL,vBo; float gAO,gRug;`).replace('#include <map_fragment>', `
 vec4 fi=texture2D(tFio,vUv*uDens), fg=texture2D(tFio,vUv*uDens*.11); { float perto=1.-smoothstep(1.4,4.,length(fwidth(vUv*uDens))*44.); fi.g=mix(.5,fi.g,perto); fi.r=mix(mix(.42,.74,smoothstep(.006,.022,vL)),fi.r,perto); float tu=texture2D(tFio,vUv*uDens*.23+.37).r; fi.r*=mix(1.,.62+.75*tu,smoothstep(.007,.022,vL)); } ${casca ? 'float falta=min(uRalo,1.)*step(uRalo,1.5)*(1.-smoothstep(0.,.016,vL)); if(vL<.0008||fi.r<max(vCam*.92+.04,falta*(.55+.35*fg.b))) discard;' : ''}
 vec3 mk=${T ? 'texture2D(tMasc,vUv).rgb' : 'vMascA'}; if(vBo>.02){ mk=mix(mk,vec3(0.,1.,1.),smoothstep(.02,.4,vBo)); } float bc=min(mk.g,mk.b); if(uRalo>.5&&mk.b<.4&&vL<(uRalo<1.5?.021:.0017)*(fi.r*.6+fg.b*.8)) discard; mk.g=clamp(mk.g+(fi.g-.5)*.45*mk.g*(1.-mk.g)*4.,0.,1.); mk.r=clamp(mk.r+(fi.g-.5)*.6*mk.r*(1.-mk.r)*4.,0.,1.);
 vec3 cor=mix(mix(c_base,c_marca,mk.r),c_claro,mk.g*(1.-mk.b)); float pelo=1.-mk.b, lon=smoothstep(.001,.008,vL);
 cor*=mix(1.,(.80+.40*fi.g)*(.90+.20*fg.b),pelo); cor*=mix(1.,${casca ? '.42+.78*vCam' : 'mix(.92+.16*fi.r,.42,lon)'},pelo);
 cor=mix(cor,mix(c_pele*(.8+.4*fg.b),c_boca*(.7+.5*fg.b),smoothstep(.4,.7,bc)),mk.b);
 gRug=mix(.74,mix(.42,.28,bc),mk.b); gAO=1.; diffuseColor.rgb=cor;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRug;');
    if (Q) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `{ vec3 mt=texture2D(normalMap,vNormalMapUv).xyz; gAO=mt.z; vec3 mN=vec3(mt.xy*2.-1.,0.); mN.z=sqrt(max(.05,1.-dot(mN.xy,mN.xy))); normal=normalize(tbn*mN); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
 float ao2=mix(.35,1.,gAO); reflectedLight.indirectDiffuse*=ao2; reflectedLight.indirectSpecular*=ao2*ao2; reflectedLight.directDiffuse*=mix(.6,1.,gAO);
 { float bor=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.); reflectedLight.indirectDiffuse+=diffuseColor.rgb*bor*.5*(1.-mk.b); }`);
  }; return m; };
  return { base: faz(0), casca: faz(1), u };
}
export function instancias(geo, idx, n) { // camadas instanciadas do mesmo vértice
  const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(idx, 1)); const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = (i + 1) / n; g.setAttribute('aCam', new THREE.InstancedBufferAttribute(a, 1)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 4); return g;
}
export function pele(geo, mat, esq, sombra = true) { const m = new THREE.SkinnedMesh(geo, mat); m.bind(esq.skel, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = sombra; m.receiveShadow = true; return m; }
// ---- construtor de malhas rígidas com cor por vértice, presas a ossos por índice
export class Rigido {
  constructor() { this.p = []; this.c = []; this.b = []; this.i = []; this.r = []; }
  get n() { return this.p.length / 3; }
  v(x, y, z, c, osso, rug = .5) { this.p.push(x, y, z); this.c.push(c.r, c.g, c.b); this.b.push(osso); this.r.push(rug); return this.n - 1; }
  tubo(an, seg) { for (let a = 0; a < an.length - 1; a++) for (let k = 0; k < seg; k++) { const p = an[a] + k, q = an[a] + (k + 1) % seg, r = an[a + 1] + k, s = an[a + 1] + (k + 1) % seg; this.i.push(p, q, s, p, s, r); } }
  /* pontos: [{p:Vector3,r,cor,rx?}] ao longo da curva; rel(a,t) relevo do raio */
  chifre(P, osso, seg = 12, rel, rug = .45) {
    const an = [], T = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3(), q = new THREE.Vector3(); U.set(0, 0, 1); P.forEach((k, i) => { T.copy(P[Math.min(P.length - 1, i + 1)].p).sub(P[Math.max(0, i - 1)].p).normalize(); U.addScaledVector(T, -U.dot(T)).normalize(); W.crossVectors(T, U); an.push(this.n); for (let a = 0; a < seg; a++) { const g = a / seg * Math.PI * 2, rr = k.r * (rel ? rel(g, i / (P.length - 1), i) : 1); q.copy(k.p).addScaledVector(U, Math.cos(g) * rr * (k.ax || 1)).addScaledVector(W, Math.sin(g) * rr); this.v(q.x, q.y, q.z, k.cor, osso, rug); } }); this.tubo(an, seg); const L = P.at(-1), f = this.v(L.p.x, L.p.y, L.p.z, L.cor, osso, rug), b = an.at(-1); for (let a = 0; a < seg; a++) this.i.push(b + a, b + (a + 1) % seg, f);
  }
  geo() {
    const g = new THREE.BufferGeometry(), n = this.n, si = new Uint16Array(n * 4), sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const b = this.b[i]; if (typeof b === 'number') { si[i * 4] = b; sw[i * 4] = 255; } else { si[i * 4] = b[0]; si[i * 4 + 1] = b[1]; sw[i * 4] = 255 * (1 - b[2]); sw[i * 4 + 1] = 255 - sw[i * 4]; } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aRug', new THREE.Float32BufferAttribute(this.r, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(this.i); g.computeVertexNormals(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 4); return g;
  }
}
export function materialRigido() { // chifre, casco, garra, dente
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: 2 }); m.customProgramCacheKey = () => 'rigido2'; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRug; varying float vRug; varying vec3 vPo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRug=aRug; vPo=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRug; varying vec3 vPo; float hz(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));} float nz(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hz(i),hz(i+vec3(1,0,0)),f.x),mix(hz(i+vec3(0,1,0)),hz(i+vec3(1,1,0)),f.x),f.y),mix(mix(hz(i+vec3(0,0,1)),hz(i+vec3(1,0,1)),f.x),mix(hz(i+vec3(0,1,1)),hz(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <color_fragment>', '#include <color_fragment>\n float n1=nz(vPo*170.),n2=nz(vPo*vec3(620.,90.,620.)); diffuseColor.rgb*=.70+.42*n1+.22*n2;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vRug+(n2-.5)*.25,.08,1.);'); }; return m;
}
export const cor = h => new THREE.Color(h);
